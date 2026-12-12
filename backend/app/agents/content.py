from __future__ import annotations

import re
from app.models.schemas import ContentAnalysisResult, TurnSubmission
from app.services.scoring import clamp_score, score_to_level


def _detect_star(text: str) -> dict[str, bool]:
    lower = text.lower()
    return {
        "Situation": any(k in lower for k in ["when", "during", "semester", "project", "team", "college", "lab", "internship"]),
        "Task": any(k in lower for k in ["goal", "needed", "had to", "responsible", "assigned", "deadline", "problem"]),
        "Action": any(k in lower for k in ["i built", "i wrote", "i spoke", "i tested", "i suggested", "i created", "i fixed", "we split", "i talked", "i analyzed"]),
        "Result": any(k in lower for k in ["result", "finally", "worked", "improved", "learned", "completed", "on time", "reduced", "percent", "%"]),
    }


def _rewrite_preserving_facts(turns: list[TurnSubmission]) -> str:
    """
    Rewrites the student's strongest answer using ONLY facts present in their transcript.
    Never fabricates companies, metrics, or experiences.
    """
    best_turn = max(turns, key=lambda t: len(t.transcript.split()), default=None)
    if not best_turn or not best_turn.transcript.strip():
        return "Once you record a full response, InterviewIQ will polish your exact words into a crisp STAR-structured sample answer."

    raw = re.sub(r"\b(um+|uh+|like|basically|actually)\b,?\s*", "", best_turn.transcript, flags=re.IGNORECASE)
    raw = re.sub(r"\s+", " ", raw).strip()
    sentences = [s.strip() for s in re.split(r"[.!?]+", raw) if len(s.strip()) > 3]

    if len(sentences) == 1:
        core = sentences[0].rstrip(".")
        return (
            f"Context & Action: {core}. "
            "Outcome & Reflection: To make this complete in an interview, close with one concrete outcome from that experience and what it taught you."
        )

    opening = sentences[0].rstrip(".")
    middle = "; ".join(s.rstrip(".") for s in sentences[1:-1]) if len(sentences) > 2 else ""
    closing = sentences[-1].rstrip(".")

    parts = [f"Situation & Goal: {opening}."]
    if middle:
        parts.append(f"Action I took: {middle}.")
    parts.append(f"Result & Takeaway: {closing}.")
    return " ".join(parts)


def analyze_content(turns: list[TurnSubmission]) -> ContentAnalysisResult:
    combined = " ".join(t.transcript.strip() for t in turns if t.transcript.strip())
    words = re.findall(r"[A-Za-z0-9']+", combined)
    word_count = len(words)

    star = _detect_star(combined)
    star_hits = sum(1 for v in star.values() if v)
    has_numbers = bool(re.search(r"\b\d+(%|x|ms|s|hr|hrs|hours|days|weeks|students|users)?\b", combined.lower()))
    has_examples = any(k in combined.lower() for k in ["for example", "for instance", "in my", "during my", "one time"])

    avg_words = word_count / max(1, len(turns))
    if avg_words < 28:
        length_assessment = "too_short"
    elif avg_words > 190:
        length_assessment = "too_long"
    else:
        length_assessment = "well_paced"

    answered_prompt = word_count >= 12
    score = 62.0
    score += star_hits * 6.5
    if has_numbers or has_examples:
        score += 8.0
    if length_assessment == "well_paced":
        score += 6.0
    elif length_assessment == "too_short":
        score -= 12.0
    else:
        score -= 5.0

    final_score = clamp_score(score)
    level = score_to_level(final_score)
    missing_star = [k for k, v in star.items() if not v]
    star_note = "all 4 STAR parts covered" if not missing_star else f"missing {', '.join(missing_star)} detail(s)"
    evidence_line = (
        f"Average {round(avg_words)} words per answer ({length_assessment.replace('_', ' ')}), "
        f"with {star_note} and {'specific examples/numbers included' if (has_numbers or has_examples) else 'room for concrete specifics'}."
    )

    return ContentAnalysisResult(
        answered_prompt=answered_prompt,
        star_breakdown=star,
        has_specifics_or_numbers=has_numbers or has_examples,
        length_assessment=length_assessment,
        rewritten_sample_answer=_rewrite_preserving_facts(turns),
        score=final_score,
        level=level,
        evidence_line=evidence_line,
    )
