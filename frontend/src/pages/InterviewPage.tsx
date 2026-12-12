import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Camera,
  CameraOff,
  CheckCircle2,
  Mic,
  MicOff,
  ShieldCheck,
  Volume2,
  VolumeX,
  AlertTriangle,
  ArrowRight,
  Eye,
  Sparkles,
} from 'lucide-react';
import { api } from '../api/client';
import { useMediaPipeLandmarks } from '../hooks/useMediaPipeLandmarks';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { useWebSocketSession } from '../hooks/useWebSocketSession';
import type {
  ConsentPayload,
  InterviewerNextResponse,
  QuestionItem,
  SessionMode,
  SessionRecord,
  TargetRole,
  UserProfile,
} from '../types/interviewiq';

interface InterviewPageProps {
  user: UserProfile | null;
  onQuickGuestLogin: (user: UserProfile) => void;
}

export const InterviewPage: React.FC<InterviewPageProps> = ({ user, onQuickGuestLogin }) => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const isQuickPrototype = searchParams.get('quick') === '1';
  const modeParam = (searchParams.get('mode') as SessionMode) || 'practice';
  const roleParam = (searchParams.get('role') as TargetRole) || user?.target_role || 'hr_round';
  const countParam = Number(searchParams.get('count') || (isQuickPrototype ? 1 : 3));

  const [stage, setStage] = useState<'consent' | 'device_check' | 'studio' | 'generating'>('consent');
  const [consent, setConsent] = useState<ConsentPayload>({
    accepted_notice: false,
    audio_only_mode: false,
    allow_short_audio_replay: false,
    share_with_faculty: true,
  });

  // Media stream & device check
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraOk, setCameraOk] = useState(false);
  const [micOk, setMicOk] = useState(false);
  const [deviceMessage, setDeviceMessage] = useState<string>('Checking camera and microphone permissions...');
  const [micLevel, setMicLevel] = useState(0);
  const [showLandmarkDots, setShowLandmarkDots] = useState(true);
  const [voiceOutputEnabled, setVoiceOutputEnabled] = useState(true);

  // Session state
  const [session, setSession] = useState<SessionRecord | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<QuestionItem | null>(null);
  const [interviewerPrompt, setInterviewerPrompt] = useState<string>('');
  const [practiceHint, setPracticeHint] = useState<string | null>(null);
  const [turnIndex, setTurnIndex] = useState(1);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [isAnswering, setIsAnswering] = useState(false);
  const [submittingTurn, setSubmittingTurn] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const speech = useSpeechRecognition();
  const cameraActive = (stage === 'device_check' || stage === 'studio') && !consent.audio_only_mode && cameraOk;
  const body = useMediaPipeLandmarks(videoRef, canvasRef, cameraActive, showLandmarkDots);
  const liveCoach = useWebSocketSession(
    session?.session_id || null,
    `${speech.transcript} ${speech.interimTranscript}`.trim(),
    Math.max(1, elapsedSec),
    body.liveFrame.eyeContactPct
  );

  // Attach stream to video element whenever stage changes
  useEffect(() => {
    if (videoRef.current && streamRef.current && !consent.audio_only_mode) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [stage, consent.audio_only_mode, cameraOk]);

  // Timer when answering
  useEffect(() => {
    if (!isAnswering) return;
    const t = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [isAnswering]);

  // Cleanup hardware devices on unmount
  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((tr) => tr.stop());
      window.speechSynthesis?.cancel();
    };
  }, []);

  const speakText = (text: string) => {
    if (!voiceOutputEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 0.96;
      utter.lang = 'en-IN';
      window.speechSynthesis.speak(utter);
    } catch {
      // ignore speech synthesis issues
    }
  };

  const runDeviceCheck = async (audioOnly: boolean) => {
    setErrorMsg(null);
    streamRef.current?.getTracks().forEach((tr) => tr.stop());
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: audioOnly ? false : { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
      });
      streamRef.current = stream;
      setMicOk(stream.getAudioTracks().length > 0);
      setCameraOk(!audioOnly && stream.getVideoTracks().length > 0);
      if (videoRef.current && !audioOnly) {
        videoRef.current.srcObject = stream;
      }
      setDeviceMessage(
        audioOnly
          ? 'Microphone ready in Audio-Only mode. Speak a quick sentence to confirm the meter responds.'
          : 'Camera and microphone connected. Check your lighting tip before starting.'
      );

      // Web Audio volume meter
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const src = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        src.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);
        const meterTimer = window.setInterval(() => {
          if (!stream.active) {
            window.clearInterval(meterTimer);
            ctx.close().catch(() => {});
            return;
          }
          analyser.getByteFrequencyData(data);
          const avg = data.reduce((a, b) => a + b, 0) / data.length;
          setMicLevel(Math.min(100, Math.round(avg * 2.2)));
        }, 120);
      }
    } catch {
      // Automatic fallback per Section 11 Failure Handling: continue audio-only or text-ready
      try {
        const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = audioStream;
        setMicOk(true);
        setCameraOk(false);
        setConsent((c) => ({ ...c, audio_only_mode: true }));
        setDeviceMessage('Camera unavailable—automatically switched to Audio-Only mode so you can still practice.');
      } catch {
        setMicOk(false);
        setCameraOk(false);
        setDeviceMessage('Browser blocked camera/mic or no hardware found. You can still complete the session by typing.');
      }
    }
  };

  const handleAcceptConsent = async () => {
    if (!consent.accepted_notice) return;
    setStage('device_check');
    await runDeviceCheck(consent.audio_only_mode);
  };

  const handleStartSession = async () => {
    setErrorMsg(null);
    try {
      let activeUser = user;
      if (!activeUser) {
        activeUser = await api.login({
          email: 'ananya.sharma@rvit.edu.in',
          role: 'student',
          course: 'B.Tech CSE',
        });
        onQuickGuestLogin(activeUser);
      }

      const created = await api.createSession({
        user_id: activeUser.id,
        mode: modeParam,
        target_role: roleParam,
        question_count: Math.max(1, Math.min(15, countParam)),
        consent,
      });

      setSession(created);
      const firstQ = created.questions[0];
      setCurrentQuestion(firstQ);
      setInterviewerPrompt(firstQ.prompt);
      setPracticeHint(
        modeParam === 'practice'
          ? 'Practice tip: Take a breath and structure your answer with Context -> Your Action -> Result.'
          : null
      );
      setTurnIndex(1);
      setStage('studio');
      speakText(firstQ.prompt);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to initialize interview session.');
    }
  };

  const handleToggleRecording = () => {
    if (isAnswering) {
      speech.stop();
      setIsAnswering(false);
    } else {
      body.resetSamples();
      setElapsedSec(0);
      speech.start();
      setIsAnswering(true);
    }
  };

  const handleSubmitAnswer = async () => {
    if (!session || !currentQuestion) return;
    const finalTranscript = `${speech.transcript} ${speech.interimTranscript}`.trim();
    if (!finalTranscript) {
      setErrorMsg('Please speak or type a brief answer before submitting.');
      return;
    }

    setErrorMsg(null);
    speech.stop();
    setIsAnswering(false);
    setSubmittingTurn(true);

    try {
      const next: InterviewerNextResponse = await api.submitTurn(session.session_id, {
        question_id: currentQuestion.id,
        question_text: interviewerPrompt,
        transcript: finalTranscript,
        duration_seconds: Math.max(4, elapsedSec || Math.round(finalTranscript.split(/\s+/).length * 0.5)),
        pause_count: speech.pauseCount,
        longest_pause_sec: speech.longestPauseSec,
        body_metrics: body.getSummary(),
      });

      speech.reset();
      setElapsedSec(0);

      if (next.action === 'complete') {
        setStage('generating');
        const report = await api.finishSession(session.session_id);
        streamRef.current?.getTracks().forEach((tr) => tr.stop());
        navigate(`/report/${report.report_id}`);
        return;
      }

      if (next.action === 'next_question' && next.question_id) {
        const matched = session.questions.find((q) => q.id === next.question_id);
        if (matched) setCurrentQuestion(matched);
      }
      setTurnIndex((n) => n + 1);
      setInterviewerPrompt(next.message);
      setPracticeHint(next.hint || null);
      speakText(next.message);
    } catch (err: any) {
      setErrorMsg(err.message || 'Could not submit response. Check connection and try again.');
    } finally {
      setSubmittingTurn(false);
    }
  };

  const handleFinishEarly = async () => {
    if (!session) return;
    setStage('generating');
    try {
      const pendingText = `${speech.transcript} ${speech.interimTranscript}`.trim();
      if (pendingText && currentQuestion) {
        await api.submitTurn(session.session_id, {
          question_id: currentQuestion.id,
          question_text: interviewerPrompt,
          transcript: pendingText,
          duration_seconds: Math.max(5, elapsedSec || 12),
          pause_count: speech.pauseCount,
          longest_pause_sec: speech.longestPauseSec,
          body_metrics: body.getSummary(),
        });
      }
      const report = await api.finishSession(session.session_id);
      streamRef.current?.getTracks().forEach((tr) => tr.stop());
      navigate(`/report/${report.report_id}`);
    } catch (err: any) {
      setStage('studio');
      setErrorMsg(err.message || 'Could not generate report yet—ensure at least one answer is submitted.');
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:py-8 sm:px-6 lg:px-8">
      {/* Stage 1: Explicit DPDP Act 2023 Consent */}
      {stage === 'consent' && (
        <div className="mx-auto max-w-2xl rounded-2xl border border-borderline bg-white p-5 sm:p-8">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-forest">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>Step 1 · Explicit Consent (DPDP Act 2023)</span>
          </div>
          <h1 className="mt-2 font-display text-2xl sm:text-3xl font-semibold text-ink">
            {isQuickPrototype ? 'Live Mic & Camera Prototype' : 'Before we turn on your camera & mic'}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            InterviewIQ is designed for fear-free practice. Here is exactly how your session data is handled:
          </p>

          <ul className="mt-5 space-y-2.5 rounded-xl bg-stone/60 p-4 text-sm text-ink">
            <li>• <strong>Raw video never leaves your browser.</strong> Face and posture coordinates are calculated locally.</li>
            <li>• <strong>Audio is not retained by default.</strong> Only your text transcript and summary metrics are saved.</li>
            <li>• <strong>Practice only.</strong> Scores are coaching hints and never used for admission or discipline.</li>
            <li>• <strong>You stay in control.</strong> Switch to Audio-Only anytime or delete all data from Progress.</li>
          </ul>

          <div className="mt-6 space-y-3">
            <label className="flex items-start gap-3 rounded-xl border border-borderline p-3.5 cursor-pointer hover:bg-paper">
              <input
                type="checkbox"
                checked={consent.accepted_notice}
                onChange={(e) => setConsent({ ...consent, accepted_notice: e.target.checked })}
                className="mt-1 h-4 w-4 accent-forest"
              />
              <span className="text-sm text-ink">
                I understand and consent to practice with live speech transcription and on-device body-language metrics.
              </span>
            </label>

            <label className="flex items-start gap-3 rounded-xl border border-borderline p-3.5 cursor-pointer hover:bg-paper">
              <input
                type="checkbox"
                checked={consent.audio_only_mode}
                onChange={(e) => setConsent({ ...consent, audio_only_mode: e.target.checked })}
                className="mt-1 h-4 w-4 accent-forest"
              />
              <span className="text-sm text-ink">
                <strong>Practise with Audio Only</strong> — keep my camera off (body language graded neutrally).
              </span>
            </label>
          </div>

          <div className="mt-6 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
            <span className="text-xs text-muted text-center sm:text-left">
              Mode: <strong className="capitalize text-ink">{modeParam}</strong> · Role:{' '}
              <strong className="text-ink">{roleParam.replace('_', ' ')}</strong>
            </span>
            <button
              type="button"
              disabled={!consent.accepted_notice}
              onClick={handleAcceptConsent}
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-forest px-5 py-2.5 text-sm font-semibold text-white hover:bg-forest-dark disabled:opacity-40 transition-colors"
            >
              <span>Continue to Device Check</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Stage 2: Device Check */}
      {stage === 'device_check' && (
        <div className="mx-auto max-w-4xl rounded-2xl border border-borderline bg-white p-6 sm:p-8">
          <div className="text-xs font-semibold uppercase tracking-wider text-forest">
            Step 2 · Camera, Mic, Lighting &amp; Noise Check
          </div>
          <h1 className="mt-1 font-display text-3xl font-semibold text-ink">Quick studio readiness check</h1>
          <p className="mt-1 text-sm text-muted">{deviceMessage}</p>

          <div className="mt-6 grid gap-6 md:grid-cols-12">
            <div className="md:col-span-7">
              <div className="relative aspect-video overflow-hidden rounded-xl border border-borderline bg-ink/95">
                {!consent.audio_only_mode && cameraOk ? (
                  <>
                    <video ref={videoRef} autoPlay playsInline muted className="h-full w-full object-cover -scale-x-100" />
                    <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full -scale-x-100" />
                  </>
                ) : (
                  <div className="flex h-full flex-col items-center justify-center text-center text-white/80 p-6">
                    <CameraOff className="h-8 w-8 mb-2" />
                    <div className="text-sm font-medium">Audio-Only Mode Active</div>
                    <div className="text-xs text-white/60 mt-1">No video capture needed—focus purely on clarity and structure.</div>
                  </div>
                )}
              </div>
            </div>

            <div className="md:col-span-5 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="rounded-xl border border-borderline bg-paper p-3.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-ink">
                    <span>Microphone Input</span>
                    <span className={micOk ? 'text-forest' : 'text-terracotta'}>{micOk ? 'Connected' : 'Fallback Text'}</span>
                  </div>
                  <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-stone">
                    <div className="h-full rounded-full bg-forest transition-all duration-100" style={{ width: `${micLevel}%` }} />
                  </div>
                </div>

                {!consent.audio_only_mode && (
                  <div className="rounded-xl border border-borderline bg-paper p-3.5 text-xs">
                    <div className="font-semibold text-ink">Lighting &amp; Framing Tip</div>
                    <p className="mt-1 text-muted">
                      {body.liveFrame.lightingQuality === 'dim'
                        ? 'Your room looks slightly dim—move closer to a lamp or window for clearer eye-contact tracking.'
                        : 'Lighting looks balanced. Keep your webcam near eye height.'}
                    </p>
                  </div>
                )}

                <div className="rounded-xl border border-borderline bg-paper p-3.5 text-xs">
                  <div className="font-semibold text-ink">On-Device Landmark Engine</div>
                  <p className="mt-1 text-muted">
                    {body.engineStatus === 'mediapipe_ready'
                      ? 'MediaPipe Face Landmarker running locally in browser.'
                      : body.engineStatus === 'audio_only'
                      ? 'Audio-only tracking selected.'
                      : 'Local browser lighting & framing analyzer active.'}
                  </p>
                </div>
              </div>

              {errorMsg && (
                <div className="rounded-lg bg-crimson-soft p-3 text-xs text-crimson-ink">{errorMsg}</div>
              )}

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleStartSession}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-forest px-4 py-3 text-sm font-semibold text-white hover:bg-forest-dark"
                >
                  <span>Enter Interview Studio</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const nextAudio = !consent.audio_only_mode;
                    setConsent({ ...consent, audio_only_mode: nextAudio });
                    runDeviceCheck(nextAudio);
                  }}
                  className="w-full rounded-lg border border-borderline bg-white px-4 py-2 text-xs font-medium text-muted hover:text-ink"
                >
                  {consent.audio_only_mode ? 'Try Enabling Camera' : 'Switch to Audio-Only'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Stage 3: Live Interview Studio */}
      {stage === 'studio' && session && (
        <div className="grid gap-5 lg:gap-6 lg:grid-cols-12">
          {/* Left: Video + Real-Time Signal Strip */}
          <div className="lg:col-span-5 min-w-0 space-y-4">
            <div className="relative aspect-video overflow-hidden rounded-2xl border border-borderline bg-ink">
              {!consent.audio_only_mode && cameraOk ? (
                <>
                  <video ref={videoRef} autoPlay playsInline muted className="h-full w-full object-cover -scale-x-100" />
                  <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full -scale-x-100" />
                </>
              ) : (
                <div className="flex h-full flex-col items-center justify-center text-white/80 p-6 text-center">
                  <Mic className="h-8 w-8 mb-2 text-forest-soft" />
                  <div className="text-sm font-medium">Audio-Only Practice Active</div>
                </div>
              )}

              <div className="absolute top-3 left-3 flex items-center gap-2 rounded-full bg-ink/75 px-3 py-1 text-[11px] font-mono text-white">
                <span className={`h-2 w-2 rounded-full ${isAnswering ? 'bg-terracotta animate-pulse' : 'bg-white/50'}`} />
                <span>{isAnswering ? `REC ${String(Math.floor(elapsedSec / 60)).padStart(2, '0')}:${String(elapsedSec % 60).padStart(2, '0')}` : 'READY'}</span>
              </div>

              {!consent.audio_only_mode && cameraOk && (
                <button
                  type="button"
                  onClick={() => setShowLandmarkDots((v) => !v)}
                  className="absolute bottom-3 right-3 rounded-md bg-ink/75 px-2.5 py-1 text-[11px] text-white hover:bg-ink"
                >
                  {showLandmarkDots ? 'Hide Landmarks' : 'Show Landmarks'}
                </button>
              )}
            </div>

            {/* Live On-Device Telemetry */}
            <div className="rounded-2xl border border-borderline bg-white p-4">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted">
                <span>Live Studio Telemetry</span>
                <span className="font-mono text-[11px] text-forest">
                  {liveCoach.wsConnected ? 'WS Live' : 'Local Live'}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 sm:gap-3 text-center">
                <div className="rounded-xl bg-paper p-2.5 sm:p-3 border border-borderline/60">
                  <div className="font-mono text-lg sm:text-xl font-semibold text-ink">{liveCoach.liveWpm}</div>
                  <div className="text-[10px] sm:text-[11px] text-muted">WPM (110–150)</div>
                </div>
                <div className="rounded-xl bg-paper p-2.5 sm:p-3 border border-borderline/60">
                  <div className="font-mono text-lg sm:text-xl font-semibold text-terracotta">{liveCoach.fillerCount}</div>
                  <div className="text-[10px] sm:text-[11px] text-muted">Filler Words</div>
                </div>
                <div className="rounded-xl bg-paper p-2.5 sm:p-3 border border-borderline/60">
                  <div className="font-mono text-lg sm:text-xl font-semibold text-forest">
                    {consent.audio_only_mode ? 'N/A' : `${body.liveFrame.eyeContactPct}%`}
                  </div>
                  <div className="text-[10px] sm:text-[11px] text-muted flex items-center justify-center gap-1">
                    <Eye className="h-3 w-3 shrink-0" />
                    <span>Eye</span>
                  </div>
                </div>
              </div>

              <div className="mt-3 rounded-lg bg-forest-soft/70 px-3 py-2 text-xs text-forest">
                <strong>Live Cue:</strong> {liveCoach.liveNudge}
              </div>
            </div>
          </div>

          {/* Right: AI Interviewer Prompt + Editable Transcript */}
          <div className="lg:col-span-7 min-w-0 flex flex-col justify-between rounded-2xl border border-borderline bg-white p-5 sm:p-6">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-borderline pb-3">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-forest">
                  <span>Turn {turnIndex}</span>
                  <span>·</span>
                  <span className="capitalize">{session.mode} Mode</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setVoiceOutputEnabled((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-md border border-borderline px-2.5 py-1 text-xs text-muted hover:text-ink"
                  >
                    {voiceOutputEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                    <span>{voiceOutputEnabled ? 'Voice On' : 'Muted'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleFinishEarly}
                    className="rounded-md border border-borderline px-2.5 py-1 text-xs font-medium text-ink hover:bg-stone"
                  >
                    Finish &amp; Get Report
                  </button>
                </div>
              </div>

              <div className="mt-4">
                <div className="text-xs font-medium text-muted">AI Interviewer asks:</div>
                <h2 className="mt-1 font-display text-2xl font-semibold leading-snug text-ink">
                  {interviewerPrompt}
                </h2>
              </div>

              {currentQuestion?.visual_scene === 'library_evening' && (
                <div className="mt-4 overflow-hidden rounded-xl border border-borderline bg-paper p-4">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-muted mb-2">
                    Picture Description Prompt · Campus Library at 7:00 PM
                  </div>
                  <svg
                    viewBox="0 0 560 180"
                    className="w-full h-36 rounded-lg border border-borderline/70 bg-stone"
                    role="img"
                    aria-label="Illustration of a quiet college library at dusk with tall windows, bookshelves, and students studying"
                  >
                    <rect width="560" height="180" fill="#F3EFE8" />
                    {/* Evening sky through tall windows */}
                    <rect x="24" y="16" width="96" height="108" rx="4" fill="#D8E2DC" stroke="#B7C4BC" strokeWidth="2" />
                    <rect x="136" y="16" width="96" height="108" rx="4" fill="#D8E2DC" stroke="#B7C4BC" strokeWidth="2" />
                    <circle cx="88" cy="48" r="14" fill="#E9B872" opacity="0.85" />
                    {/* Bookshelf */}
                    <rect x="260" y="24" width="276" height="96" rx="4" fill="#E4DDD2" stroke="#C8BEB0" strokeWidth="2" />
                    <line x1="260" y1="56" x2="536" y2="56" stroke="#C8BEB0" strokeWidth="2" />
                    <line x1="260" y1="88" x2="536" y2="88" stroke="#C8BEB0" strokeWidth="2" />
                    <rect x="276" y="32" width="12" height="24" fill="#1B5E4A" />
                    <rect x="292" y="35" width="10" height="21" fill="#B85D19" />
                    <rect x="306" y="30" width="14" height="26" fill="#525C65" />
                    <rect x="330" y="64" width="12" height="24" fill="#1B5E4A" />
                    <rect x="346" y="66" width="14" height="22" fill="#9A6700" />
                    {/* Study table & lamps */}
                    <rect x="32" y="138" width="496" height="14" rx="4" fill="#182026" />
                    <rect x="112" y="114" width="44" height="24" rx="3" fill="#FFFFFF" stroke="#525C65" strokeWidth="2" />
                    <circle cx="195" cy="108" r="12" fill="#1B5E4A" />
                    <path d="M180 138 C180 124, 210 124, 210 138" fill="#1B5E4A" />
                    <circle cx="242" cy="108" r="12" fill="#B85D19" />
                    <path d="M227 138 C227 124, 257 124, 257 138" fill="#B85D19" />
                    {/* Student with headphones sketching */}
                    <circle cx="408" cy="106" r="12" fill="#525C65" />
                    <path d="M394 106 A14 14 0 0 1 422 106" fill="none" stroke="#182026" strokeWidth="3" />
                    <path d="M392 138 C392 123, 424 123, 424 138" fill="#525C65" />
                    <rect x="434" y="122" width="38" height="16" rx="2" fill="#FFFFFF" stroke="#525C65" strokeWidth="1.5" />
                  </svg>
                </div>
              )}

              {practiceHint && (
                <div className="mt-3 flex items-start gap-2 rounded-xl border border-forest/20 bg-forest-soft/60 px-3.5 py-2.5 text-xs text-forest">
                  <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{practiceHint}</span>
                </div>
              )}

              {/* Editable Transcript Box (Section 16: allow student to correct STT accent slips) */}
              <div className="mt-5">
                <div className="flex items-center justify-between">
                  <label htmlFor="live-transcript" className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Live Transcript (Editable for accent/STT corrections)
                  </label>
                  <span className="font-mono text-[11px] text-muted">{liveCoach.wordCount} words</span>
                </div>
                <textarea
                  id="live-transcript"
                  rows={6}
                  value={speech.transcript + (speech.interimTranscript ? ` ${speech.interimTranscript}` : '')}
                  onChange={(e) => speech.setTranscript(e.target.value)}
                  placeholder="Click 'Start Speaking' below to transcribe with your microphone, or type/paste your spoken answer here..."
                  className="mt-2 w-full rounded-xl border border-borderline bg-paper p-4 text-sm leading-relaxed text-ink focus:border-forest focus:outline-none"
                />
                {speech.error && (
                  <div className="mt-2 flex items-center gap-1.5 text-xs text-terracotta">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span>{speech.error}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-borderline pt-4">
              <div className="flex items-center gap-2.5 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={handleToggleRecording}
                  className={`inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${
                    isAnswering
                      ? 'bg-terracotta text-white hover:bg-terracotta/90'
                      : 'border border-forest bg-forest-soft text-forest hover:bg-forest hover:text-white'
                  }`}
                >
                  {isAnswering ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                  <span>{isAnswering ? 'Stop Mic' : 'Start Speaking'}</span>
                </button>
              </div>

              <button
                type="button"
                disabled={submittingTurn}
                onClick={handleSubmitAnswer}
                className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-forest px-5 py-2.5 text-sm font-semibold text-white hover:bg-forest-dark disabled:opacity-60"
              >
                <span>{submittingTurn ? 'Analyzing...' : 'Submit Answer'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            {errorMsg && (
              <div className="mt-3 rounded-lg bg-crimson-soft px-3.5 py-2 text-xs text-crimson-ink">{errorMsg}</div>
            )}
          </div>
        </div>
      )}

      {/* Stage 4: Generating Report */}
      {stage === 'generating' && (
        <div className="mx-auto max-w-lg rounded-2xl border border-borderline bg-white p-10 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-forest animate-pulse" />
          <h2 className="mt-4 font-display text-2xl font-semibold text-ink">Building your Coaching Report</h2>
          <p className="mt-2 text-sm text-muted">
            Running Speech, Language, Content (STAR), Body Language, and Coach Agents...
          </p>
        </div>
      )}
    </main>
  );
};
