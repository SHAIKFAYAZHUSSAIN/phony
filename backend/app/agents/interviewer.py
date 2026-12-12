from __future__ import annotations

from app.models.schemas import InterviewerNextResponse, SessionMode
from app.services.llm import call_claude_json


def decide_next_step(
    mode: SessionMode,
    questions: list[dict],
    current_index: int,
    last_transcript: str,
    followups_used_on_current: int,
) -> InterviewerNextResponse:
    tone = "friendly" if mode == "practice" else "neutral"
    words = len(last_transcript.strip().split())
    current_q = questions[current_index] if current_index < len(questions) else None

    # Optional live Claude follow-up when API key is configured
    if current_q and words > 0:
        llm_res = call_claude_json(
            system_prompt=(
                f"You are InterviewIQ's interviewer in {mode} mode. "
                "Decide whether to ask 1 concise follow-up based on the student's answer or move to the next question. "
                "Return JSON: {\"action\": \"follow_up\"|\"next_question\", \"message\": \"...\", \"hint\": \"...\"}."
            ),
            user_prompt=(
                f"Current question: {current_q['prompt']}\n"
                f"Student answer ({words} words): {last_transcript}\n"
                f"Follow-ups already asked on this question: {followups_used_on_current}"
            ),
        )
        if llm_res and llm_res.get("action") in ("follow_up", "next_question"):
            if llm_res["action"] == "follow_up" and followups_used_on_current < 1:
                return InterviewerNextResponse(
                    action="follow_up",
                    tone=tone,
                    message=llm_res["message"],
                    hint=llm_res.get("hint") if mode == "practice" else None,
                    question_id=current_q["id"],
                )

    # Deterministic, context-aware follow-up logic
    if current_q and followups_used_on_current == 0:
        cues = current_q.get("follow_up_cues", [])
        if words < 22 and cues:
            hint = "Take 20–30 seconds to share one concrete example or result." if mode == "practice" else None
            return InterviewerNextResponse(
                action="follow_up",
                tone=tone,
                message=f"Thanks for starting that—could you go a little deeper? {cues[0]}",
                hint=hint,
                question_id=current_q["id"],
            )
        if ("project" in last_transcript.lower() or "team" in last_transcript.lower()) and cues and current_index == 0:
            return InterviewerNextResponse(
                action="follow_up",
                tone=tone,
                message=cues[0],
                hint="Focus on what you personally built or decided." if mode == "practice" else None,
                question_id=current_q["id"],
            )

    next_idx = current_index + 1
    if next_idx < len(questions):
        nq = questions[next_idx]
        lead_in = (
            "Good effort—let's try the next question at a comfortable pace."
            if mode == "practice"
            else "Thank you. Moving to the next question:"
        )
        return InterviewerNextResponse(
            action="next_question",
            tone=tone,
            message=f"{lead_in} {nq['prompt']}",
            hint="Aim for Situation, Action, and Result in about 45–60 seconds." if mode == "practice" else None,
            question_id=nq["id"],
        )

    return InterviewerNextResponse(
        action="complete",
        tone="friendly",
        message="That wraps up all questions for this session. Generating your personalized coaching report now.",
        hint=None,
        question_id=None,
    )
