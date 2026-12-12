import type { BodyLandmarkSummary } from '../types/interviewiq';

export interface LiveBodyFrame {
  eyeContactNow: boolean;
  eyeContactPct: number;
  headTiltDeg: number;
  shoulderAlignmentPct: number;
  smileActive: boolean;
  lightingQuality: 'good' | 'dim' | 'bright';
  mode: 'mediapipe' | 'canvas_fallback' | 'audio_only';
  landmarksCount: number;
}

/**
 * Pure landmark-to-metric math.
 * Converts MediaPipe normalized face landmarks into privacy-preserving numbers
 * so raw video frames never leave the student's browser.
 */
export function computeMetricsFromFaceLandmarks(
  landmarks: { x: number; y: number; z?: number }[],
  prevNose?: { x: number; y: number }
): {
  eyeContactNow: boolean;
  headTiltDeg: number;
  shoulderAlignmentPct: number;
  smileActive: boolean;
  fidgetDelta: number;
  nose: { x: number; y: number };
} {
  // Key MediaPipe FaceMesh indices:
  // Nose tip: 1, Left eye outer: 33, Right eye outer: 263, Left mouth: 61, Right mouth: 291
  const nose = landmarks[1] || { x: 0.5, y: 0.5 };
  const leftEye = landmarks[33] || { x: 0.42, y: 0.42 };
  const rightEye = landmarks[263] || { x: 0.58, y: 0.42 };
  const leftMouth = landmarks[61] || { x: 0.44, y: 0.62 };
  const rightMouth = landmarks[291] || { x: 0.56, y: 0.62 };

  const dxEye = rightEye.x - leftEye.x;
  const dyEye = rightEye.y - leftEye.y;
  const headTiltDeg = Math.abs((Math.atan2(dyEye, Math.max(0.01, dxEye)) * 180) / Math.PI);

  // Face horizontal centering & vertical gaze proxy
  const eyeCenterX = (leftEye.x + rightEye.x) / 2;
  const horizontalOffset = Math.abs(nose.x - eyeCenterX);
  const frameCenterOffset = Math.abs(nose.x - 0.5);
  const eyeContactNow = horizontalOffset < 0.035 && frameCenterOffset < 0.22 && headTiltDeg < 14;

  // Shoulder/head balance approximation from head tilt & vertical alignment
  const shoulderAlignmentPct = Math.max(45, Math.min(98, Math.round(96 - headTiltDeg * 2.2)));

  // Smile width ratio relative to inter-ocular distance
  const mouthWidth = Math.hypot(rightMouth.x - leftMouth.x, rightMouth.y - leftMouth.y);
  const eyeSpan = Math.hypot(dxEye, dyEye);
  const smileActive = mouthWidth / Math.max(0.01, eyeSpan) > 0.56;

  const fidgetDelta = prevNose ? Math.hypot(nose.x - prevNose.x, nose.y - prevNose.y) : 0;

  return {
    eyeContactNow,
    headTiltDeg: Math.round(headTiltDeg * 10) / 10,
    shoulderAlignmentPct,
    smileActive,
    fidgetDelta,
    nose: { x: nose.x, y: nose.y },
  };
}

export function summarizeBodySamples(
  samples: LiveBodyFrame[],
  fidgetEvents: number,
  cameraEnabled: boolean
): BodyLandmarkSummary {
  if (!cameraEnabled || samples.length === 0) {
    return {
      eye_contact_pct: 0,
      head_tilt_avg_deg: 0,
      nodding_count: 0,
      shoulder_alignment_pct: 75,
      smile_frequency_pct: 0,
      fidget_events: 0,
      expression_stability_pct: 75,
      camera_enabled: false,
    };
  }

  const eyeHits = samples.filter((s) => s.eyeContactNow).length;
  const smileHits = samples.filter((s) => s.smileActive).length;
  const avgTilt = samples.reduce((acc, s) => acc + s.headTiltDeg, 0) / samples.length;
  const avgShoulder = samples.reduce((acc, s) => acc + s.shoulderAlignmentPct, 0) / samples.length;

  return {
    eye_contact_pct: Math.round((eyeHits / samples.length) * 100),
    head_tilt_avg_deg: Math.round(avgTilt * 10) / 10,
    nodding_count: Math.max(1, Math.round(samples.length / 18)),
    shoulder_alignment_pct: Math.round(avgShoulder),
    smile_frequency_pct: Math.round((smileHits / samples.length) * 100),
    fidget_events: fidgetEvents,
    expression_stability_pct: Math.max(55, Math.min(95, Math.round(88 - fidgetEvents * 2.5))),
    camera_enabled: true,
  };
}
