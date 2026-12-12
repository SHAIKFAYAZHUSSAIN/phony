import { useCallback, useEffect, useRef, useState } from 'react';

interface SpeechRecognitionHook {
  supported: boolean;
  listening: boolean;
  transcript: string;
  interimTranscript: string;
  pauseCount: number;
  longestPauseSec: number;
  error: string | null;
  start: () => void;
  stop: () => void;
  reset: () => void;
  setTranscript: (text: string) => void;
}

export function useSpeechRecognition(): SpeechRecognitionHook {
  const SpeechRec =
    typeof window !== 'undefined'
      ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
      : null;

  const supported = Boolean(SpeechRec);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [pauseCount, setPauseCount] = useState(0);
  const [longestPauseSec, setLongestPauseSec] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const recRef = useRef<any>(null);
  const shouldListenRef = useRef(false);
  const lastSpeechTsRef = useRef<number>(Date.now());

  const start = useCallback(() => {
    setError(null);
    if (!SpeechRec) {
      setError('Live speech recognition works best in Chrome or Edge. You can still type or paste your answer below.');
      return;
    }
    try {
      const rec = new SpeechRec();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'en-IN';

      lastSpeechTsRef.current = Date.now();
      shouldListenRef.current = true;

      rec.onresult = (event: any) => {
        const now = Date.now();
        const gapSec = (now - lastSpeechTsRef.current) / 1000;
        if (gapSec >= 1.8 && gapSec < 30) {
          setPauseCount((p) => p + 1);
          setLongestPauseSec((prev) => Math.max(prev, Math.round(gapSec * 10) / 10));
        }
        lastSpeechTsRef.current = now;

        let finalAdded = '';
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const piece = event.results[i][0]?.transcript || '';
          if (event.results[i].isFinal) {
            finalAdded += piece + ' ';
          } else {
            interim += piece;
          }
        }
        if (finalAdded) {
          setTranscript((prev) => (prev ? `${prev.trim()} ${finalAdded.trim()}` : finalAdded.trim()));
        }
        setInterimTranscript(interim);
      };

      rec.onerror = (ev: any) => {
        if (ev.error === 'not-allowed') {
          setError('Microphone permission was blocked. Enable mic access or type your response.');
          shouldListenRef.current = false;
          setListening(false);
        } else if (ev.error !== 'no-speech') {
          setError(`Speech capture note: ${ev.error}. You can edit the transcript manually anytime.`);
        }
      };

      rec.onend = () => {
        if (shouldListenRef.current) {
          try {
            rec.start();
          } catch {
            setListening(false);
          }
        } else {
          setListening(false);
          setInterimTranscript('');
        }
      };

      recRef.current = rec;
      rec.start();
      setListening(true);
    } catch {
      setError('Could not start browser speech recognition. You can type your response directly.');
    }
  }, [SpeechRec]);

  const stop = useCallback(() => {
    shouldListenRef.current = false;
    setListening(false);
    setInterimTranscript('');
    try {
      recRef.current?.stop();
    } catch {
      // ignore stop errors
    }
  }, []);

  const reset = useCallback(() => {
    setTranscript('');
    setInterimTranscript('');
    setPauseCount(0);
    setLongestPauseSec(0);
    setError(null);
  }, []);

  useEffect(() => {
    return () => {
      shouldListenRef.current = false;
      try {
        recRef.current?.stop();
      } catch {
        // ignore
      }
    };
  }, []);

  return {
    supported,
    listening,
    transcript,
    interimTranscript,
    pauseCount,
    longestPauseSec,
    error,
    start,
    stop,
    reset,
    setTranscript,
  };
}
