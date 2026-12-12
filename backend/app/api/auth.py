from __future__ import annotations

from fastapi import APIRouter, HTTPException
from app.models.schemas import LoginRequest, OnboardingUpdate, UserProfile
from app.services.storage import (
    delete_user_session_data,
    get_or_create_user,
    get_user_by_id,
    update_user_onboarding,
)

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/login", response_model=UserProfile)
def login(payload: LoginRequest) -> UserProfile:
    if "@" not in payload.email:
        raise HTTPException(status_code=400, detail="Please enter a valid college email address.")
    return get_or_create_user(payload)


@router.get("/users/{user_id}", response_model=UserProfile)
def get_profile(user_id: str) -> UserProfile:
    user = get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.put("/users/{user_id}/onboarding", response_model=UserProfile)
def save_onboarding(user_id: str, payload: OnboardingUpdate) -> UserProfile:
    updated = update_user_onboarding(user_id, payload)
    if not updated:
        raise HTTPException(status_code=404, detail="User not found")
    return updated


@router.delete("/users/{user_id}/data")
def delete_my_data(user_id: str) -> dict:
    deleted_count = delete_user_session_data(user_id)
    return {
        "status": "deleted",
        "deleted_reports": deleted_count,
        "message": "Your practice transcripts, metrics, and reports have been permanently removed under DPDP Act 2023.",
    }
