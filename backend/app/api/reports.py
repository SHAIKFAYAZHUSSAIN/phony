from __future__ import annotations

from fastapi import APIRouter, HTTPException
from app.core.database import get_connection
from app.models.schemas import CoachReport, FlagReportRequest
from app.services.storage import get_report, list_user_reports

router = APIRouter(prefix="/api/reports", tags=["reports"])


@router.get("/user/{user_id}", response_model=list[CoachReport])
def get_user_history(user_id: str) -> list[CoachReport]:
    return list_user_reports(user_id)


@router.get("/{report_id}", response_model=CoachReport)
def read_report(report_id: str) -> CoachReport:
    rep = get_report(report_id)
    if not rep:
        raise HTTPException(status_code=404, detail="Report not found")
    return rep


@router.post("/{report_id}/flag")
def flag_report(report_id: str, payload: FlagReportRequest) -> dict:
    conn = get_connection()
    cur = conn.cursor()
    updated = cur.execute(
        "UPDATE reports SET flagged = 1, flag_reason = ? WHERE report_id = ?",
        (payload.reason, report_id),
    ).rowcount
    conn.commit()
    conn.close()
    if updated == 0:
        raise HTTPException(status_code=404, detail="Report not found")
    return {"status": "flagged", "report_id": report_id, "reason": payload.reason}
