import os
import tempfile
from pathlib import Path
import pytest
from fastapi import HTTPException

_tmp_db = Path(tempfile.gettempdir()) / "interviewiq_test.db"
if _tmp_db.exists():
    _tmp_db.unlink()
os.environ["DATABASE_PATH"] = str(_tmp_db)

from app.main import app  # noqa: E402
from app.core.database import init_db  # noqa: E402
from app.api.auth import delete_my_data, login  # noqa: E402
from app.api.sessions import finish_session, start_session, submit_turn  # noqa: E402
from app.api.reports import flag_report, read_report  # noqa: E402
from app.api.faculty import export_batch_csv, faculty_analytics  # noqa: E402
from app.agents.content import analyze_content  # noqa: E402
from app.agents.body import analyze_body_language  # noqa: E402
from app.models.schemas import (  # noqa: E402
    BodyLandmarkSummary,
    ConsentPayload,
    CreateSessionRequest,
    FlagReportRequest,
    LoginRequest,
    TurnSubmission,
)


@pytest.fixture(scope="module", autouse=True)
def setup_db():
    init_db()


def test_app_routes_registered():
    paths = {route.path for route in app.routes}
    assert "/api/health" in paths
    assert "/api/sessions" in paths
    assert "/api/faculty/analytics" in paths
    assert "/ws/session/{session_id}" in paths


def test_consent_required_for_session():
    with pytest.raises(HTTPException) as exc:
        start_session(
            CreateSessionRequest(
                user_id="stu-ananya",
                mode="practice",
                target_role="hr_round",
                question_count=2,
                consent=ConsentPayload(accepted_notice=False, audio_only_mode=False),
            )
        )
    assert exc.value.status_code == 400


def test_end_to_end_session_and_report():
    user = login(LoginRequest(email="test.student@rvit.edu.in", role="student", course="B.Tech CSE"))
    ses = start_session(
        CreateSessionRequest(
            user_id=user.id,
            mode="practice",
            target_role="software",
            question_count=2,
            consent=ConsentPayload(accepted_notice=True, audio_only_mode=False),
        )
    )
    assert len(ses.questions) == 2

    q0 = ses.questions[0]
    next_step = submit_turn(
        ses.session_id,
        TurnSubmission(
            question_id=q0["id"],
            question_text=q0["prompt"],
            transcript="During my fifth semester project, I built a student attendance tracker using React and SQLite. When queries got slow for 300 records, I added an index and reduced load time by 40 percent.",
            duration_seconds=38,
            pause_count=2,
            longest_pause_sec=1.1,
            body_metrics=BodyLandmarkSummary(
                eye_contact_pct=76,
                shoulder_alignment_pct=85,
                fidget_events=1,
                camera_enabled=True,
            ),
        ),
    )
    assert next_step.action in ("follow_up", "next_question")

    report = finish_session(ses.session_id)
    assert 15 <= report.overall_score <= 98
    assert len(report.area_scores) == 5
    assert len(report.seven_day_plan) == 7
    assert "React" in report.rewritten_sample_answer or "attendance" in report.rewritten_sample_answer

    flag_res = flag_report(report.report_id, FlagReportRequest(reason="Rubric check needed on follow-up scoring"))
    assert flag_res["status"] == "flagged"
    fetched = read_report(report.report_id)
    assert fetched.flagged is True

    del_res = delete_my_data(user.id)
    assert del_res["deleted_reports"] == 1


def test_audio_only_body_language_neutral():
    turn = TurnSubmission(
        question_id="hr-01",
        question_text="Tell me about yourself.",
        transcript="I am a final year mechanical engineering student passionate about CAD automation and testing.",
        duration_seconds=20,
        body_metrics=BodyLandmarkSummary(camera_enabled=False, eye_contact_pct=0),
    )
    body = analyze_body_language([turn])
    assert body.camera_enabled is False
    assert body.score == 75.0


def test_content_does_not_invent_facts():
    turn = TurnSubmission(
        question_id="hr-01",
        question_text="Tell me about a project.",
        transcript="I built a solar lamp prototype for my hostel room using a 5V panel.",
        duration_seconds=18,
    )
    content = analyze_content([turn])
    assert "Google" not in content.rewritten_sample_answer
    assert "solar lamp" in content.rewritten_sample_answer


def test_faculty_analytics_and_csv():
    data = faculty_analytics()
    assert data["summary"]["total_students"] >= 4
    csv_resp = export_batch_csv()
    assert csv_resp.status_code == 200
