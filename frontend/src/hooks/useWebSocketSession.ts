import { useEffect, useRef, useState } from 'react';
import { computeLiveSpeechMetrics } from '../lib/speechMetrics';

interface LiveCoachingUpdate {
  wordCount: number;
  liveWpm: number;
  fillerCount: number;
  liveNudge: string;
  wsConnected: boolean;
}

export function useWebSocketSession(
  sessionId: string | null,
  transcript: string,
  elapsedSeconds: number,
  eyeContactPct: number
): LiveCoachingUpdate {
  const wsRef = useRef<WebSocket | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [wsData, setWsData] = useState<Omit<LiveCoachingUpdate, 'wsConnected'> | null>(null);

  useEffect(() => {
    if (!sessionId) return;
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws/session/${sessionId}`;

    try {
      const ws = new WebSocket(wsUrl);
      ws.onopen = () => setWsConnected(true);
      ws.onclose = () => setWsConnected(false);
      ws.onerror = () => setWsConnected(false);
      ws.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data);
          setWsData({
            wordCount: parsed.word_count,
            liveWpm: parsed.live_wpm,
            fillerCount: parsed.filler_count,
            liveNudge: parsed.live_nudge,
          });
        } catch {
          // ignore malformed messages
        }
      };
      wsRef.current = ws;
      return () => {
        ws.close();
      };
    } catch {
      return;
    }
  }, [sessionId]);

  useEffect(() => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(
        JSON.stringify({
          transcript,
          elapsed_seconds: elapsedSeconds,
          eye_contact_pct: eyeContactPct,
        })
      );
    }
  }, [transcript, elapsedSeconds, eyeContactPct]);

  if (wsConnected && wsData) {
    return { ...wsData, wsConnected: true };
  }

  const local = computeLiveSpeechMetrics(transcript, elapsedSeconds);
  let liveNudge = 'Speak naturally—InterviewIQ tracks pace and eye contact privately.';
  if (local.paceStatus === 'fast') liveNudge = 'Slightly fast—aim for a calm 110–150 WPM.';
  else if (local.fillerCount >= 3) liveNudge = 'Try a 1-second silent pause instead of filler words.';
  else if (eyeContactPct > 0 && eyeContactPct < 52) liveNudge = 'Glance toward the camera lens on your key point.';

  return {
    wordCount: local.wordCount,
    liveWpm: local.wpm,
    fillerCount: local.fillerCount,
    liveNudge,
    wsConnected: false,
  };
}
