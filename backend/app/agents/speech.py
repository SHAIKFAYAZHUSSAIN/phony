from __future__ import annotations

import re
from app.models.schemas import SpeechAnalysisResult, TurnSubmission
from app.services.scoring import clamp_score, score_to_level

FILLER_PATTERNS: dict[str, str] = {
    "um": r"\bum+\b",
    "uh": r"\buh+\b",
    "like": r"\blike\b",
    "basically": r"\bbasically\b",
    "actually": r"\bactually\b",
    "you know": r"\byou know\b",
    "sort of": r"\bsort of\b",
    "kind of": r"\bkind of\b",
}


def analyze_speech(turns: list[TurnSubmission]) -> SpeechAnalysisResult:
    combined = " ".join(t.transcript.strip() for t in turns if t.transcript.strip())
    words = re.findall(r"[A-Za-z0-9']+", combined)
    word_count = len(words)
    total_duration = max(1.0, sum(t.duration_seconds for t in turns))
    wpm = round((word_count / total_duration) * 60.0, 1)

    lowered = combined.lower()
    filler_breakdown: dict[str, int] = {}
    total_fillers = 0
    for label, pattern in FILLER_PATTERNS.items():
        hits = len(re.findall(pattern, lowered))
        if hits > 0:
            filler_breakdown[label] = hits
            total_fillers += hits

    pause_count = sum(t.pause_count for t in turns)
    longest_pause = max((t.longest_pause_sec for t in turns), default=0.0)
    avg_vol_var = sum(t.volume_variation for t in turns) / max(1, len(turns))
    avg_pitch_var = sum(t.pitch_variation for t in turns) / max(1, len(turns))

    low_conf: list[str] = []
    for t in turns:
        for w in t.low_confidence_words:
            if w not in low_conf:
                low_conf.append(w)

    # Speaking-time ratio approximates active speech vs pause time
    estimated_pause_sec = min(total_duration * 0.65, pause_count * 1.1)
    speaking_time_ratio = round(max(0.25, (total_duration - estimated_pause_sec) / total_duration), 2)

    # Scoring grounded in WPM (ideal 110-150), filler rate, pauses, and vocal energy
    score = 84.0
    if word_count < 15:
        score -= 22
    if wpm < 90:
        score -= min(18, (90 - wpm) * 0.35)
    elif wpm > 165:
        score -= min(16, (wpm - 165) * 0.3)
    elif 110 <= wpm <= 150:
        score += 6

    filler_per_100 = (total_fillers / max(1, word_count)) * 100
    if filler_per_100 > 8:
        score -= 18
    elif filler_per_100 > 4:
        score -= 9
    elif filler_per_100 <= 2 and word_count >= 25:
        score += 4

    if longest_pause > 4.0:
        score -= 6
    if avg_vol_var >= 0.45 and avg_pitch_var >= 0.45:
        score += 3

    final_score = clamp_score(score)
    level = score_to_level(final_score)

    pace_note = (
        "within the ideal 110–150 WPM range"
        if 110 <= wpm <= 150
        else ("a bit fast" if wpm > 150 else "a little slow")
    )
    evidence_line = (
        f"Spoke {word_count} words at {wpm} WPM ({pace_note}), with {total_fillers} filler word(s) "
        f"and {pause_count} pause(s)."
    )

    return SpeechAnalysisResult(
        word_count=word_count,
        wpm=wpm,
        filler_count=total_fillers,
        filler_breakdown=filler_breakdown,
        pause_count=pause_count,
        longest_pause_sec=round(longest_pause, 1),
        speaking_time_ratio=speaking_time_ratio,
        volume_variation=round(avg_vol_var, 2),
        pitch_variation=round(avg_pitch_var, 2),
        low_confidence_words=low_conf[:8],
        score=final_score,
        level=level,
        evidence_line=evidence_line,
    )
