from __future__ import annotations

import uuid
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from app.core.database import get_connection
from app.models.schemas import AdminBatchCreate, QuestionCreateRequest, UserRole
from app.services.storage import add_question_to_bank, load_question_bank

router = APIRouter(prefix="/api/admin", tags=["admin"])


class RoleUpdate(BaseModel):
    role: UserRole


@router.get("/overview")
def admin_overview() -> dict:
    conn = get_connection()
    batches = [dict(r) for r in conn.execute("SELECT * FROM batches").fetchall()]
    users = [dict(r) for r in conn.execute("SELECT id, email, name, role, college, department, batch FROM users").fetchall()]
    conn.close()
    bank = load_question_bank()
    return {
        "college": "RV Institute of Technology",
        "batches": batches,
        "users": users,
        "question_bank": bank,
    }


@router.post("/batches")
def create_batch(payload: AdminBatchCreate) -> dict:
    bid = f"batch-{uuid.uuid4().hex[:6]}"
    conn = get_connection()
    conn.execute(
        "INSERT INTO batches (id, college, department, batch_name, student_count) VALUES (?, ?, ?, ?, ?)",
        (bid, payload.college, payload.department, payload.batch_name, payload.student_count),
    )
    conn.commit()
    conn.close()
    return {"id": bid, **payload.model_dump()}


@router.post("/questions")
def create_question(payload: QuestionCreateRequest) -> dict:
    return add_question_to_bank(payload)


@router.patch("/users/{user_id}/role")
def update_user_role(user_id: str, payload: RoleUpdate) -> dict:
    conn = get_connection()
    updated = conn.execute("UPDATE users SET role = ? WHERE id = ?", (payload.role, user_id)).rowcount
    conn.commit()
    conn.close()
    if updated == 0:
        raise HTTPException(status_code=404, detail="User not found")
    return {"user_id": user_id, "role": payload.role}
