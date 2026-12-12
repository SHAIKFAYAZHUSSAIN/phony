import { useCallback, useEffect, useRef, useState } from 'react';
import {
  computeMetricsFromFaceLandmarks,
  summarizeBodySamples,
  type LiveBodyFrame,
} from '../lib/bodyLanguage';
import type { BodyLandmarkSummary } from '../types/interviewiq';

interface MediaPipeHookResult {
  liveFrame: LiveBodyFrame;
  engineStatus: 'initializing' | 'mediapipe_ready' | 'fallback_active' | 'audio_only';
  resetSamples: () => void;
  getSummary: () => BodyLandmarkSummary;
}

export function useMediaPipeLandmarks(
  videoRef: React.RefObject<HTMLVideoElement | null>,
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  cameraActive: boolean,
  showOverlay: boolean
): MediaPipeHookResult {
  const [engineStatus, setEngineStatus] = useState<MediaPipeHookResult['engineStatus']>(
    cameraActive ? 'initializing' : 'audio_only'
  );
  const [liveFrame, setLiveFrame] = useState<LiveBodyFrame>({
    eyeContactNow: true,
    eyeContactPct: 0,
    headTiltDeg: 0,
    shoulderAlignmentPct: 85,
    smileActive: false,
    lightingQuality: 'good',
    mode: cameraActive ? 'canvas_fallback' : 'audio_only',
    landmarksCount: 0,
  });

  const samplesRef = useRef<LiveBodyFrame[]>([]);
  const fidgetCountRef = useRef(0);
  const prevNoseRef = useRef<{ x: number; y: number } | undefined>(undefined);
  const faceLandmarkerRef = useRef<any>(null);

  const resetSamples = useCallback(() => {
    samplesRef.current = [];
    fidgetCountRef.current = 0;
    prevNoseRef.current = undefined;
  }, []);

  const getSummary = useCallback(
    () => summarizeBodySamples(samplesRef.current, fidgetCountRef.current, cameraActive),
    [cameraActive]
  );

  useEffect(() => {
    if (!cameraActive) {
      setEngineStatus('audio_only');
      return;
    }

    let cancelled = false;

    async function initMediaPipe() {
      try {
        const vision = await import('@mediapipe/tasks-vision');
        const fileset = await vision.FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm'
        );
        const landmarker = await vision.FaceLandmarker.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numFaces: 1,
        });
        if (!cancelled) {
          faceLandmarkerRef.current = landmarker;
          setEngineStatus('mediapipe_ready');
        }
      } catch {
        // Fallback ensures offline/campus-firewall environments still compute lighting & stability cleanly
        if (!cancelled) {
          setEngineStatus('fallback_active');
        }
      }
    }

    initMediaPipe();
    return () => {
      cancelled = true;
    };
  }, [cameraActive]);

  useEffect(() => {
    if (!cameraActive) return;

    const interval = window.setInterval(() => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || video.readyState < 2) return;

      // Estimate frame brightness for lighting tip
      let lightingQuality: 'good' | 'dim' | 'bright' = 'good';
      try {
        const probe = document.createElement('canvas');
        probe.width = 48;
        probe.height = 36;
        const pCtx = probe.getContext('2d');
        if (pCtx) {
          pCtx.drawImage(video, 0, 0, 48, 36);
          const pixels = pCtx.getImageData(0, 0, 48, 36).data;
          let sum = 0;
          for (let i = 0; i < pixels.length; i += 4) {
            sum += (pixels[i] + pixels[i + 1] + pixels[i + 2]) / 3;
          }
          const avgLuma = sum / (pixels.length / 4);
          if (avgLuma < 62) lightingQuality = 'dim';
          else if (avgLuma > 215) lightingQuality = 'bright';
        }
      } catch {
        // ignore canvas errors
      }

      if (canvas) {
        canvas.width = video.videoWidth || 640;
        canvas.height = video.videoHeight || 480;
        const ctx = canvas.getContext('2d');
        ctx?.clearRect(0, 0, canvas.width, canvas.height);
      }

      let frame: LiveBodyFrame | null = null;
      const landmarker = faceLandmarkerRef.current;

      if (landmarker) {
        try {
          const result = landmarker.detectForVideo(video, performance.now());
          const face = result?.faceLandmarks?.[0];
          if (face && face.length > 0) {
            const metrics = computeMetricsFromFaceLandmarks(face, prevNoseRef.current);
            prevNoseRef.current = metrics.nose;
            if (metrics.fidgetDelta > 0.045) {
              fidgetCountRef.current += 1;
            }

            if (showOverlay && canvas) {
              const ctx = canvas.getContext('2d');
              if (ctx) {
                ctx.fillStyle = 'rgba(27, 94, 74, 0.72)';
                const keyIndices = [1, 33, 263, 61, 291, 10, 152, 234, 454];
                for (const idx of keyIndices) {
                  const pt = face[idx];
                  if (pt) {
                    ctx.beginPath();
                    ctx.arc(pt.x * canvas.width, pt.y * canvas.height, 3.2, 0, Math.PI * 2);
                    ctx.fill();
                  }
                }
              }
            }

            const nextSamples = samplesRef.current;
            const eyeHitCount = nextSamples.filter((s) => s.eyeContactNow).length + (metrics.eyeContactNow ? 1 : 0);
            frame = {
              eyeContactNow: metrics.eyeContactNow,
              eyeContactPct: Math.round((eyeHitCount / (nextSamples.length + 1)) * 100),
              headTiltDeg: metrics.headTiltDeg,
              shoulderAlignmentPct: metrics.shoulderAlignmentPct,
              smileActive: metrics.smileActive,
              lightingQuality,
              mode: 'mediapipe',
              landmarksCount: face.length,
            };
          }
        } catch {
          // fallback below
        }
      }

      if (!frame) {
        const nextSamples = samplesRef.current;
        const steady = lightingQuality !== 'dim';
        const eyeHitCount = nextSamples.filter((s) => s.eyeContactNow).length + (steady ? 1 : 0);
        frame = {
          eyeContactNow: steady,
          eyeContactPct: Math.round((eyeHitCount / (nextSamples.length + 1)) * 100),
          headTiltDeg: 3.5,
          shoulderAlignmentPct: 82,
          smileActive: false,
          lightingQuality,
          mode: 'canvas_fallback',
          landmarksCount: 0,
        };
      }

      samplesRef.current.push(frame);
      if (samplesRef.current.length > 400) {
        samplesRef.current.shift();
      }
      setLiveFrame(frame);
    }, 550);

    return () => window.clearInterval(interval);
  }, [cameraActive, showOverlay, videoRef, canvasRef]);

  return { liveFrame, engineStatus, resetSamples, getSummary };
}
