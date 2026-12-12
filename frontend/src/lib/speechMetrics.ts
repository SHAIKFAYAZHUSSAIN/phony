const FILLER_REGEXES: { label: string; regex: RegExp }[] = [
  { label: 'um', regex: /\bum+\b/gi },
  { label: 'uh', regex: /\buh+\b/gi },
  { label: 'like', regex: /\blike\b/gi },
  { label: 'basically', regex: /\bbasically\b/gi },
  { label: 'actually', regex: /\bactually\b/gi },
  { label: 'you know', regex: /\byou know\b/gi },
];

export interface LiveSpeechSnapshot {
  wordCount: number;
  wpm: number;
  fillerCount: number;
  fillerBreakdown: Record<string, number>;
  paceStatus: 'slow' | 'ideal' | 'fast' | 'idle';
}

export function computeLiveSpeechMetrics(transcript: string, elapsedSeconds: number): LiveSpeechSnapshot {
  const words = transcript.trim().match(/[A-Za-z0-9']+/g) || [];
  const wordCount = words.length;
  const safeSeconds = Math.max(1, elapsedSeconds);
  const wpm = wordCount === 0 ? 0 : Math.round((wordCount / safeSeconds) * 60);

  const fillerBreakdown: Record<string, number> = {};
  let fillerCount = 0;
  for (const { label, regex } of FILLER_REGEXES) {
    const matches = transcript.match(regex);
    if (matches && matches.length > 0) {
      fillerBreakdown[label] = matches.length;
      fillerCount += matches.length;
    }
  }

  let paceStatus: LiveSpeechSnapshot['paceStatus'] = 'idle';
  if (wordCount >= 6) {
    if (wpm < 105) paceStatus = 'slow';
    else if (wpm > 155) paceStatus = 'fast';
    else paceStatus = 'ideal';
  }

  return { wordCount, wpm, fillerCount, fillerBreakdown, paceStatus };
}
