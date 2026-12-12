from __future__ import annotations

import json
import httpx
from typing import Optional
from app.core.config import get_settings


def call_claude_json(system_prompt: str, user_prompt: str) -> Optional[dict]:
    """
    Optional Anthropic Claude JSON call.
    Returns None immediately when ANTHROPIC_API_KEY is unset so InterviewIQ
    operates cleanly in zero-cost local mode without failing.
    """
    settings = get_settings()
    if not settings.anthropic_api_key:
        return None

    headers = {
        "x-api-key": settings.anthropic_api_key,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
    }
    payload = {
        "model": settings.anthropic_model,
        "max_tokens": 900,
        "system": system_prompt + " Respond ONLY with valid JSON.",
        "messages": [{"role": "user", "content": user_prompt}],
    }
    try:
        with httpx.Client(timeout=18.0) as client:
            resp = client.post("https://api.anthropic.com/v1/messages", headers=headers, json=payload)
            resp.raise_for_status()
            data = resp.json()
            text = data["content"][0]["text"]
            return json.loads(text)
    except Exception:
        return None
