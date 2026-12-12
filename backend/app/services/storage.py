from __future__ import annotations

import json
import uuid
from datetime import datetime, timezone
from pathlib import Path
from app.core.config import get_settings
from app.core.database import get_connection
from app.models.schemas import (
    CoachReport,
    LoginRequest,
    OnboardingUpdate,
    QuestionCreateRequest,
    RubricWeightsUpdate,
    TurnSubmission,
    UserProfile,
)


def load_question_bank() -> dict:
    path = Path(get_settings().question_bank_path)
    with path.open("r", encoding="utf-8") as f:
        return json.load(f)


def save_question_bank(data: dict) -> None:
    path = Path(get_settings().question_bank_path)
    with path.open("w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)


def get_or_create_user(req: LoginRequest) -> UserProfile:
    conn = get_connection()
    cur = conn.cursor()
    row = cur.execute("SELECT * FROM users WHERE email = ?", (req.email.lower(),)).fetchone()
    if row:
        conn.close()
        return UserProfile(**dict(row))

    uid = f"usr-{uuid.uuid4().hex[:8]}"
    derived_name = req.name or req.email.split("@")[0].replace(".", " ").title()
    dept = "Computer Science"
    if req.course and "ece" in req.course.lower():
        dept = "Electronics & ECE"
    elif req.course and "mech" in req.course.lower():
        dept = "Mechanical Engineering"

    cur.execute(
        """
        INSERT INTO users
        (id, email, name, role, college, department, course, batch, target_role, language_comfort, streak_days)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            uid,
            req.email.lower(),
            derived_name,
            req.role,
            "RV Institute of Technology",
            dept,
            req.course or "B.Tech CSE",
            req.batch or "2027",
            req.target_role,
            req.language_comfort or "comfortable_with_hints",
            1,
        ),
    )
    conn.commit()
    row = cur.execute("SELECT * FROM users WHERE id = ?", (uid,)).fetchone()
    conn.close()
    return UserProfile(**dict(row))


def get_user_by_id(user_id: str) -> UserProfile | None:
    conn = get_connection()
    row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    conn.close()
    return UserProfile(**dict(row)) if row else None


def update_user_onboarding(user_id: str, payload: OnboardingUpdate) -> UserProfile | None:
    conn = get_connection()
    cur = conn.cursor()
    existing = cur.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    if not existing:
        conn.close()
        return None
    cur.execute(
        """
        UPDATE users
        SET name = COALESCE(?, name),
            course = ?,
            department = COALESCE(?, department),
            batch = ?,
            target_role = ?,
            language_comfort = ?
        WHERE id = ?
        """,
        (
            payload.name,
            payload.course,
            payload.department,
            payload.batch,
            payload.target_role,
            payload.language_comfort,
            user_id,
        ),
    )
    conn.commit()
    row = cur.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    conn.close()
    return UserProfile(**dict(row))


def get_rubric_weights(department: str) -> dict[str, int]:
    conn = get_connection()
    row = conn.execute("SELECT * FROM rubric_weights WHERE department = ?", (department,)).fetchone()
    if not row:
        row = conn.execute("SELECT * FROM rubric_weights LIMIT 1").fetchone()
    conn.close()
    if not row:
        return {"content_weight": 25, "english_weight": 20, "delivery_weight": 20, "body_weight": 20, "confidence_weight": 15}
    return {
        "content_weight": row["content_weight"],
        "english_weight": row["english_weight"],
        "delivery_weight": row["delivery_weight"],
        "body_weight": row["body_weight"],
        "confidence_weight": row["confidence_weight"],
    }


def upsert_rubric_weights(payload: RubricWeightsUpdate) -> dict[str, int]:
    conn = get_connection()
    conn.execute(
        """
        INSERT INTO rubric_weights (department, content_weight, english_weight, delivery_weight, body_weight, confidence_weight)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(department) DO UPDATE SET
            content_weight=excluded.content_weight,
            english_weight=excluded.english_weight,
            delivery_weight=excluded.delivery_weight,
            body_weight=excluded.body_weight,
            confidence_weight=excluded.confidence_weight
        """,
        (
            payload.department,
            payload.content_weight,
            payload.english_weight,
            payload.delivery_weight,
            payload.body_weight,
            payload.confidence_weight,
        ),
    )
    conn.commit()
    conn.close()
    return get_rubric_weights(payload.department)


def save_report(report: CoachReport) -> None:
    conn = get_connection()
    conn.execute(
        """
        INSERT INTO reports (report_id, session_id, user_id, mode, target_role, overall_score, overall_level, report_json, flagged, flag_reason, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, NULL, ?)
        """,
        (
            report.report_id,
            report.session_id,
            report.user_id,
            report.mode,
            report.target_role,
            report.overall_score,
            report.overall_level,
            report.model_dump_json(),
            report.created_at,
        ),
    )
    conn.execute("UPDATE users SET streak_days = streak_days + 1 WHERE id = ?", (report.user_id,))
    conn.commit()
    conn.close()


def get_report(report_id: str) -> CoachReport | None:
    conn = get_connection()
    row = conn.execute("SELECT * FROM reports WHERE report_id = ?", (report_id,)).fetchone()
    conn.close()
    if not row:
        return None
    rep = CoachReport.model_validate_json(row["report_json"])
    rep.flagged = bool(row["flagged"])
    rep.flag_reason = row["flag_reason"]
    return rep


def list_user_reports(user_id: str) -> list[CoachReport]:
    conn = get_connection()
    rows = conn.execute(
        "SELECT * FROM reports WHERE user_id = ? ORDER BY created_at ASC",
        (user_id,),
    ).fetchall()
    conn.close()
    out: list[CoachReport] = []
    for row in rows:
        rep = CoachReport.model_validate_json(row["report_json"])
        rep.flagged = bool(row["flagged"])
        rep.flag_reason = row["flag_reason"]
        out.append(rep)
    return out


def delete_user_session_data(user_id: str) -> int:
    conn = get_connection()
    cur = conn.cursor()
    session_ids = [r[0] for r in cur.execute("SELECT session_id FROM sessions WHERE user_id = ?", (user_id,)).fetchall()]
    for sid in session_ids:
        cur.execute("DELETE FROM turns WHERE session_id = ?", (sid,))
    deleted_reports = cur.execute("DELETE FROM reports WHERE user_id = ?", (user_id,)).rowcount
    cur.execute("DELETE FROM sessions WHERE user_id = ?", (user_id,))
    conn.commit()
    conn.close()
    return deleted_reports


def add_question_to_bank(payload: QuestionCreateRequest) -> dict:
    bank = load_question_bank()
    role_block = bank["roles"][payload.role]
    new_q = {
        "id": f"{payload.role[:3]}-{uuid.uuid4().hex[:5]}",
        "difficulty": payload.difficulty,
        "type": payload.type,
        "prompt": payload.prompt,
        "follow_up_cues": payload.follow_up_cues or ["What was the most important result of that action?"],
        "expected_elements": ["context", "action", "outcome"],
    }
    role_block["questions"].append(new_q)
    save_question_bank(bank)
    return new_q
