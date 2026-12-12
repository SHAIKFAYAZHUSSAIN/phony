from __future__ import annotations

from fastapi import APIRouter, HTTPException
from app.models.schemas import (
    CoachReport,
    CreateSessionRequest,
    InterviewerNextResponse,
    SessionRecord,
    TurnSubmission,
)
from app.orchestrator.session_graph import (
    create_session,
    finalize_session_report,
    get_session,
    submit_turn_and_advance,
)
from app.services.storage import load_question_bank

router = APIRouter(prefix="/api/sessions", tags=["sessions"])


@router.get("/question-bank")
def get_question_bank() -> dict:
    return load_question_bank()


@router.post("", response_model=SessionRecord)
def start_session(payload: CreateSessionRequest) -> SessionRecord:
    if not payload.consent.accepted_notice:
        raise HTTPException(status_code=400, detail="Explicit consent is required before starting a session.")
    return create_session(payload)


@router.get("/{session_id}", response_model=SessionRecord)
def read_session(session_id: str) -> SessionRecord:
    ses = get_session(session_id)
    if not ses:
        raise HTTPException(status_code=404, detail="Session not found")
    return ses


@router.post("/{session_id}/turn", response_model=InterviewerNextResponse)
def submit_turn(session_id: str, payload: TurnSubmission) -> InterviewerNextResponse:
    try:
        return submit_turn_and_advance(session_id, payload)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.post("/{session_id}/finish", response_model=CoachReport)
def finish_session(session_id: str) -> CoachReport:
    try:
        return finalize_session_report(session_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
