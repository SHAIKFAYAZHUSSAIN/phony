from __future__ import annotations

import csv
import io
from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from app.core.database import get_connection
from app.models.schemas import CoachReport, RubricWeightsUpdate
from app.services.storage import upsert_rubric_weights

router = APIRouter(prefix="/api/faculty", tags=["faculty"])


@router.get("/analytics")
def faculty_analytics() -> dict:
    conn = get_connection()
    users = {r["id"]: dict(r) for r in conn.execute("SELECT * FROM users WHERE role = 'student'").fetchall()}
    report_rows = conn.execute("SELECT * FROM reports ORDER BY created_at DESC").fetchall()
    batches = [dict(r) for r in conn.execute("SELECT * FROM batches").fetchall()]
    rubrics = [dict(r) for r in conn.execute("SELECT * FROM rubric_weights").fetchall()]
    conn.close()

    area_totals: dict[str, list[float]] = {}
    student_latest: dict[str, dict] = {}
    flagged_reports: list[dict] = []
    all_scores: list[float] = []

    for row in report_rows:
        rep = CoachReport.model_validate_json(row["report_json"])
        all_scores.append(rep.overall_score)
        for area in rep.area_scores:
            area_totals.setdefault(area.area, []).append(area.score)

        u = users.get(rep.user_id)
        if rep.user_id not in student_latest and u:
            weakest = min(rep.area_scores, key=lambda a: a.score)
            student_latest[rep.user_id] = {
                "user_id": u["id"],
                "name": u["name"],
                "email": u["email"],
                "department": u["department"],
                "batch": u["batch"],
                "sessions_completed": sum(1 for r in report_rows if r["user_id"] == u["id"]),
                "latest_score": rep.overall_score,
                "latest_level": rep.overall_level,
                "weakest_area": weakest.area,
                "streak_days": u["streak_days"],
                "latest_report_id": rep.report_id,
            }

        if row["flagged"]:
            flagged_reports.append(
                {
                    "report_id": rep.report_id,
                    "student_name": u["name"] if u else rep.user_id,
                    "overall_score": rep.overall_score,
                    "flag_reason": row["flag_reason"],
                    "created_at": rep.created_at,
                }
            )

    area_averages = [
        {"area": area, "avg_score": round(sum(vals) / len(vals), 1)}
        for area, vals in area_totals.items()
    ]
    students_list = list(student_latest.values())
    students_needing_help = sorted([s for s in students_list if s["latest_score"] < 72], key=lambda x: x["latest_score"])

    return {
        "summary": {
            "total_students": len(users),
            "total_sessions": len(report_rows),
            "batch_avg_score": round(sum(all_scores) / max(1, len(all_scores)), 1),
            "flagged_count": len(flagged_reports),
            "adoption_rate_pct": round((len(student_latest) / max(1, len(users))) * 100, 1),
        },
        "area_averages": area_averages,
        "students": students_list,
        "students_needing_help": students_needing_help,
        "flagged_reports": flagged_reports,
        "batches": batches,
        "rubrics": rubrics,
    }


@router.get("/rubrics")
def list_rubrics() -> list[dict]:
    conn = get_connection()
    rows = [dict(r) for r in conn.execute("SELECT * FROM rubric_weights").fetchall()]
    conn.close()
    return rows


@router.put("/rubrics")
def update_rubric(payload: RubricWeightsUpdate) -> dict:
    updated = upsert_rubric_weights(payload)
    return {"department": payload.department, **updated}


@router.get("/export/csv")
def export_batch_csv() -> StreamingResponse:
    data = faculty_analytics()
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Student Name", "Email", "Department", "Batch", "Sessions", "Latest Score", "Level", "Weakest Area"])
    for s in data["students"]:
        writer.writerow([
            s["name"],
            s["email"],
            s["department"],
            s["batch"],
            s["sessions_completed"],
            s["latest_score"],
            s["latest_level"],
            s["weakest_area"],
        ])
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=interviewiq_batch_report.csv"},
    )
