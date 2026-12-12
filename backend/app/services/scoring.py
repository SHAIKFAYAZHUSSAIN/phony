from __future__ import annotations

from app.models.schemas import ScoreLevel


DEFAULT_DEPARTMENT_WEIGHTS: dict[str, dict[str, int]] = {
    "Computer Science": {
        "content_weight": 25,
        "english_weight": 20,
        "delivery_weight": 20,
        "body_weight": 20,
        "confidence_weight": 15,
    },
    "Electronics & ECE": {
        "content_weight": 30,
        "english_weight": 20,
        "delivery_weight": 20,
        "body_weight": 15,
        "confidence_weight": 15,
    },
    "Mechanical Engineering": {
        "content_weight": 30,
        "english_weight": 15,
        "delivery_weight": 20,
        "body_weight": 20,
        "confidence_weight": 15,
    },
    "Management & Sales": {
        "content_weight": 20,
        "english_weight": 20,
        "delivery_weight": 25,
        "body_weight": 20,
        "confidence_weight": 15,
    },
}


def score_to_level(score: float) -> ScoreLevel:
    if score >= 82:
        return "Excellent"
    if score >= 68:
        return "Good"
    if score >= 52:
        return "Developing"
    return "Needs work"


def clamp_score(val: float) -> float:
    return round(max(15.0, min(98.0, val)), 1)
