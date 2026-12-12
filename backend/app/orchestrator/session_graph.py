from __future__ import annotations

import json
import uuid
from datetime import datetime, timezone
from app.agents.coach import generate_coach_report
from app.agents.interviewer import decide_next_step
from app.core.database import get_connection
from app.models.schemas import (
    CoachReport,
    CreateSessionRequest,
    InterviewerNextResponse,
    SessionRecord,
    TurnSubmission,
)
from app.services.storage import get_rubric_weights, get_user_by_id, load_question_bank, save_report


def create_session(req: CreateSessionRequest) -> SessionRecord:
    bank = load_question_bank()
    role_key = "communication_round" if req.mode == "communication" else req.target_role
    pool = bank["roles"].get(role_key, bank["roles"]["hr_round"])["questions"]
    selected = pool[: req.question_count]

    session_id = f"ses-{uuid.uuid4().hex[:10]}"
    now = datetime.now(timezone.utc).isoformat()

    conn = get_connection()
    conn.execute(
        """
        INSERT INTO sessions
        (session_id, user_id, mode, target_role, state, audio_only, consent_json, questions_json, current_question_index, followups_used, created_at)
        VALUES (?, ?, ?, ?, 'interviewing', ?, ?, ?, 0, 0, ?)
        """,
        (
            session_id,
            req.user_id,
            req.mode,
            role_key,
            1 if req.consent.audio_only_mode else 0,
            req.consent.model_dump_json(),
            json.dumps(selected),
            now,
        ),
    )
    conn.commit()
    conn.close()

    return SessionRecord(
        session_id=session_id,
        user_id=req.user_id,
        mode=req.mode,
        target_role=role_key,
        state="interviewing",
        audio_only=req.consent.audio_only_mode,
        questions=selected,
        current_question_index=0,
        turns_completed=0,
        created_at=now,
    )


def get_session(session_id: str) -> SessionRecord | None:
    conn = get_connection()
    row = conn.execute("SELECT * FROM sessions WHERE session_id = ?", (session_id,)).fetchone()
    if not row:
        conn.close()
        return None
    turns_count = conn.execute("SELECT COUNT(*) FROM turns WHERE session_id = ?", (session_id,)).fetchone()[0]
    conn.close()
    return SessionRecord(
        session_id=row["session_id"],
        user_id=row["user_id"],
        mode=row["mode"],
        target_role=row["target_role"],
        state=row["state"],
        audio_only=bool(row["audio_only"]),
        questions=json.loads(row["questions_json"]),
        current_question_index=row["current_question_index"],
        turns_completed=turns_count,
        created_at=row["created_at"],
    )


def submit_turn_and_advance(session_id: str, turn: TurnSubmission) -> InterviewerNextResponse:
    conn = get_connection()
    row = conn.execute("SELECT * FROM sessions WHERE session_id = ?", (session_id,)).fetchone()
    if not row:
        conn.close()
        raise ValueError("Session not found")

    questions = json.loads(row["questions_json"])
    idx = row["current_question_index"]
    followups_used = row["followups_used"]
    now = datetime.now(timezone.utc).isoformat()

    conn.execute(
        """
        INSERT INTO turns (session_id, question_id, question_text, transcript, duration_seconds, payload_json, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        """,
        (session_id, turn.question_id, turn.question_text, turn.transcript, turn.duration_seconds, turn.model_dump_json(), now),
    )

    decision = decide_next_step(
        mode=row["mode"],
        questions=questions,
        current_index=idx,
        last_transcript=turn.transcript,
        followups_used_on_current=followups_used,
    )

    if decision.action == "follow_up":
        conn.execute("UPDATE sessions SET followups_used = followups_used + 1 WHERE session_id = ?", (session_id,))
    elif decision.action == "next_question":
        conn.execute(
            "UPDATE sessions SET current_question_index = current_question_index + 1, followups_used = 0 WHERE session_id = ?",
            (session_id,),
        )
    else:
        conn.execute("UPDATE sessions SET state = 'ready_for_report' WHERE session_id = ?", (session_id,))

    conn.commit()
    conn.close()
    return decision


def finalize_session_report(session_id: str) -> CoachReport:
    conn = get_connection()
    ses = conn.execute("SELECT * FROM sessions WHERE session_id = ?", (session_id,)).fetchone()
    if not ses:
        conn.close()
        raise ValueError("Session not found")

    turn_rows = conn.execute("SELECT payload_json FROM turns WHERE session_id = ? ORDER BY id ASC", (session_id,)).fetchall()
    conn.execute("UPDATE sessions SET state = 'reported' WHERE session_id = ?", (session_id,))
    conn.commit()
    conn.close()

    turns = [TurnSubmission.model_validate_json(r["payload_json"]) for r in turn_rows]
    user = get_user_by_id(ses["user_id"])
    dept_weights = get_rubric_weights(user.department) if user else None

    report = generate_coach_report(
        session_id=session_id,
        user_id=ses["user_id"],
        mode=ses["mode"],
        target_role=ses["target_role"],
        turns=turns,
        department_weights=dept_weights,
    )
    save_report(report)
    return report
