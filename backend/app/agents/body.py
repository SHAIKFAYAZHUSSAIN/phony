from __future__ import annotations

from app.models.schemas import BodyLanguageCoachingResult, TurnSubmission
from app.services.scoring import clamp_score, score_to_level


def analyze_body_language(turns: list[TurnSubmission]) -> BodyLanguageCoachingResult:
    """
    Translates on-device MediaPipe landmark summaries into behavioural coaching hints.
    Never judges looks, attractiveness, or skin tone. Supports audio-only fallback cleanly.
    """
    cam_turns = [t for t in turns if t.body_metrics.camera_enabled]
    if not cam_turns:
        return BodyLanguageCoachingResult(
            camera_enabled=False,
            eye_contact_pct=0.0,
            posture_score=75.0,
            expression_stability_pct=75.0,
            coaching_hints=[
                "Audio-only session completed—your score is unaffected by camera absence.",
                "When you feel ready, try a short practice round with camera on to check eye contact with the lens.",
            ],
            score=75.0,
            level="Good",
            evidence_line="Audio-only mode selected; body language graded neutrally so focus stays on voice and clarity.",
        )

    avg_eye = sum(t.body_metrics.eye_contact_pct for t in cam_turns) / len(cam_turns)
    avg_shoulder = sum(t.body_metrics.shoulder_alignment_pct for t in cam_turns) / len(cam_turns)
    avg_tilt = sum(t.body_metrics.head_tilt_avg_deg for t in cam_turns) / len(cam_turns)
    avg_smile = sum(t.body_metrics.smile_frequency_pct for t in cam_turns) / len(cam_turns)
    avg_stability = sum(t.body_metrics.expression_stability_pct for t in cam_turns) / len(cam_turns)
    total_fidget = sum(t.body_metrics.fidget_events for t in cam_turns)

    hints: list[str] = []
    if avg_eye < 58:
        away_pct = round(100 - avg_eye)
        hints.append(
            f"You looked away from the camera about {away_pct}% of the time; try looking right at the lens when starting and finishing each answer."
        )
    else:
        hints.append(f"Steady camera eye contact ({round(avg_eye)}%), which makes your delivery feel attentive.")

    if avg_shoulder < 70 or avg_tilt > 12:
        hints.append("Sit upright with shoulders level and laptop camera at eye height so you appear relaxed and engaged.")
    else:
        hints.append("Posture and head alignment stayed balanced throughout your answers.")

    if total_fidget >= 5:
        hints.append("Noticeable hand/face fidgeting detected; resting your hands lightly on the desk can keep focus on your words.")
    if avg_smile < 15:
        hints.append("Adding a brief, natural smile during your greeting helps lower tension for both you and the interviewer.")

    posture_score = clamp_score(avg_shoulder * 0.75 + max(0, 25 - avg_tilt))
    overall = clamp_score(avg_eye * 0.42 + posture_score * 0.33 + avg_stability * 0.25 - min(8, total_fidget * 1.2))
    level = score_to_level(overall)
    evidence_line = (
        f"On-device landmarks showed {round(avg_eye)}% camera eye contact, "
        f"{round(avg_shoulder)}% upright shoulder alignment, and {total_fidget} fidget event(s)."
    )

    return BodyLanguageCoachingResult(
        camera_enabled=True,
        eye_contact_pct=round(avg_eye, 1),
        posture_score=round(posture_score, 1),
        expression_stability_pct=round(avg_stability, 1),
        coaching_hints=hints[:3],
        score=overall,
        level=level,
        evidence_line=evidence_line,
    )
