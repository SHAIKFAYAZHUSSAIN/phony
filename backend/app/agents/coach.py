from __future__ import annotations

import uuid
from datetime import datetime, timezone
from app.agents.body import analyze_body_language
from app.agents.content import analyze_content
from app.agents.language import analyze_language
from app.agents.speech import analyze_speech
from app.core.config import get_settings
from app.models.schemas import (
    CoachReport,
    PracticePlanDay,
    SessionMode,
    TargetRole,
    TimestampedMoment,
    TurnSubmission,
    WeightedAreaScore,
)
from app.services.scoring import DEFAULT_DEPARTMENT_WEIGHTS, clamp_score, score_to_level


def generate_coach_report(
    session_id: str,
    user_id: str,
    mode: SessionMode,
    target_role: TargetRole,
    turns: list[TurnSubmission],
    department_weights: dict[str, int] | None = None,
) -> CoachReport:
    settings = get_settings()
    weights = department_weights or DEFAULT_DEPARTMENT_WEIGHTS["Computer Science"]

    speech = analyze_speech(turns)
    language = analyze_language(turns)
    content = analyze_content(turns)
    body = analyze_body_language(turns)

    # Confidence & structure (combined signals: steady pace + STAR completeness + eye contact)
    star_ratio = sum(1 for v in content.star_breakdown.values() if v) / 4.0
    confidence_raw = (
        speech.score * 0.35
        + (55 + star_ratio * 38) * 0.35
        + body.score * 0.30
    )
    confidence_score = clamp_score(confidence_raw)
    confidence_level = score_to_level(confidence_score)
    confidence_evidence = (
        f"Combined from speaking steadiness ({speech.wpm} WPM), "
        f"{int(star_ratio * 4)}/4 STAR elements, and presence signals."
    )

    area_scores = [
        WeightedAreaScore(
            area="Content and relevance",
            weight_pct=weights["content_weight"],
            score=content.score,
            level=content.level,
            measured_by="Content Agent",
            evidence_line=content.evidence_line,
        ),
        WeightedAreaScore(
            area="English (grammar, vocabulary)",
            weight_pct=weights["english_weight"],
            score=language.score,
            level=language.level,
            measured_by="Language Agent",
            evidence_line=language.evidence_line,
        ),
        WeightedAreaScore(
            area="Fluency and delivery",
            weight_pct=weights["delivery_weight"],
            score=speech.score,
            level=speech.level,
            measured_by="Speech Agent",
            evidence_line=speech.evidence_line,
        ),
        WeightedAreaScore(
            area="Body language and presence",
            weight_pct=weights["body_weight"],
            score=body.score,
            level=body.level,
            measured_by="Body Language Agent",
            evidence_line=body.evidence_line,
        ),
        WeightedAreaScore(
            area="Confidence and structure",
            weight_pct=weights["confidence_weight"],
            score=confidence_score,
            level=confidence_level,
            measured_by="Combined signals",
            evidence_line=confidence_evidence,
        ),
    ]

    total_weight = sum(a.weight_pct for a in area_scores) or 100
    overall_score = round(sum(a.score * a.weight_pct for a in area_scores) / total_weight, 1)
    overall_level = score_to_level(overall_score)

    # Top 3 strengths
    strengths: list[str] = []
    if 105 <= speech.wpm <= 155:
        strengths.append(f"Natural speaking pace ({speech.wpm} WPM), easy for a panel to follow.")
    if speech.filler_count <= 2:
        strengths.append("Minimal filler words kept your explanations crisp and clear.")
    if content.star_breakdown.get("Action") and content.star_breakdown.get("Result"):
        strengths.append("You connected your own actions directly to an outcome.")
    if body.camera_enabled and body.eye_contact_pct >= 62:
        strengths.append(f"Attentive camera eye contact ({body.eye_contact_pct}%) projected engagement.")
    if not language.grammar_corrections:
        strengths.append("Clean sentence grammar with no common placement-round slips.")
    while len(strengths) < 3:
        fallbacks = [
            "You stayed calm and completed every prompt without rushing off the question.",
            "Your vocabulary communicated your ideas clearly without over-complicating.",
            "Consistent participation builds measurable comfort week over week.",
        ]
        for fb in fallbacks:
            if fb not in strengths:
                strengths.append(fb)
                if len(strengths) == 3:
                    break

    # Top 3 actionable fixes
    fixes: list[str] = []
    if speech.filler_count > 2:
        top_f = max(speech.filler_breakdown, key=speech.filler_breakdown.get)
        fixes.append(f"Pause silently for half a second instead of saying '{top_f}' ({speech.filler_count} fillers spotted).")
    if not content.star_breakdown.get("Result") or not content.has_specifics_or_numbers:
        fixes.append("Close each story with one concrete result or number (time saved, grade, users, or test result).")
    if language.grammar_corrections:
        c0 = language.grammar_corrections[0]
        fixes.append(f"Tighten phrasing: say '{c0.corrected}' instead of '{c0.original}'.")
    if body.camera_enabled and body.eye_contact_pct < 58:
        fixes.append(f"Eye contact averaged {body.eye_contact_pct}%; look at the camera lens on your opening and final sentence.")
    if content.length_assessment == "too_short":
        fixes.append("Expand short answers to 45–60 seconds by adding one specific example from a lab or project.")
    while len(fixes) < 3:
        fallbacks = [
            "Record a 60-second 'Tell me about yourself' warm-up before your next session.",
            "Vary pitch slightly on your key takeaway sentence so important points stand out.",
            "Keep a 1-line STAR checklist beside your screen during Practice mode.",
        ]
        for fb in fallbacks:
            if fb not in fixes:
                fixes.append(fb)
                if len(fixes) == 3:
                    break

    # Timestamped moments from turns
    moments: list[TimestampedMoment] = []
    elapsed = 0
    for idx, t in enumerate(turns, start=1):
        mm = int(elapsed // 60)
        ss = int(elapsed % 60)
        label = f"{mm:02d}:{ss:02d}"
        words_t = len(t.transcript.split())
        if words_t < 22:
            moments.append(
                TimestampedMoment(
                    timestamp_label=label,
                    turn_index=idx,
                    category="content",
                    observation=f"Answer {idx} was brief ({words_t} words).",
                    suggestion="Add the specific action you took and what changed as a result.",
                )
            )
        elif t.body_metrics.camera_enabled and t.body_metrics.eye_contact_pct < 55:
            moments.append(
                TimestampedMoment(
                    timestamp_label=label,
                    turn_index=idx,
                    category="body",
                    observation=f"Gaze drifted away from the lens during answer {idx} ({round(t.body_metrics.eye_contact_pct)}% eye contact).",
                    suggestion="Place a small sticky dot next to your webcam as an anchor point.",
                )
            )
        else:
            moments.append(
                TimestampedMoment(
                    timestamp_label=label,
                    turn_index=idx,
                    category="strength",
                    observation=f"Steady response on question {idx} ({words_t} words in {round(t.duration_seconds)}s).",
                    suggestion="Keep this pacing and reinforce your opening sentence with your key takeaway.",
                )
            )
        elapsed += t.duration_seconds

    seven_day_plan = [
        PracticePlanDay(day=1, focus="60s Self-Intro", exercise="Record 'Tell me about yourself' twice in Practice mode focusing on steady 125 WPM.", duration_min=10),
        PracticePlanDay(day=2, focus="Filler Reduction", exercise="Answer 3 HR questions replacing 'um/like' with a 1-second silent breath.", duration_min=12),
        PracticePlanDay(day=3, focus="STAR Storytelling", exercise="Write bullet points (S-T-A-R) for 2 college projects using only real metrics.", duration_min=15),
        PracticePlanDay(day=4, focus="Eye Contact & Posture", exercise="Run a 3-question camera check keeping gaze on the lens for opening & closing lines.", duration_min=10),
        PracticePlanDay(day=5, focus="Grammar Polish", exercise="Read aloud 5 corrected sentences from today's Language card until they feel natural.", duration_min=10),
        PracticePlanDay(day=6, focus="Follow-Up Agility", exercise="Try Communication Round situational prompts without notes.", duration_min=15),
        PracticePlanDay(day=7, focus="Timed Mock Check", exercise="Complete a 5-question timed Mock Interview and compare your trend line.", duration_min=20),
    ]

    encouraging_line = (
        "You showed up and completed a real practice session—every round like this takes the edge off placement day."
        if mode == "practice"
        else "Solid mock round completed. Two focused habits this week will noticeably lift your next score."
    )

    return CoachReport(
        report_id=f"rep-{uuid.uuid4().hex[:10]}",
        session_id=session_id,
        user_id=user_id,
        mode=mode,
        target_role=target_role,
        created_at=datetime.now(timezone.utc).isoformat(),
        overall_score=overall_score,
        overall_level=overall_level,
        rubric_version=settings.rubric_version,
        prompt_version=settings.prompt_version,
        area_scores=area_scores,
        top_strengths=strengths[:3],
        top_fixes=fixes[:3],
        timestamped_moments=moments,
        rewritten_sample_answer=content.rewritten_sample_answer,
        seven_day_plan=seven_day_plan,
        encouraging_line=encouraging_line,
        speech_summary=speech,
        language_summary=language,
        content_summary=content,
        body_summary=body,
    )
