from __future__ import annotations

import json
import re
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from app.agents.speech import FILLER_PATTERNS

router = APIRouter(tags=["ws"])


@router.websocket("/ws/session/{session_id}")
async def session_live_ws(websocket: WebSocket, session_id: str) -> None:
    """
    Receives partial transcripts and browser MediaPipe landmark summaries.
    Streams live coaching nudges (WPM, filler count, eye contact cue) without storing raw video.
    """
    await websocket.accept()
    try:
        while True:
            raw = await websocket.receive_text()
            data = json.loads(raw)
            transcript = data.get("transcript", "")
            elapsed_sec = max(1.0, float(data.get("elapsed_seconds", 1.0)))
            eye_contact_pct = float(data.get("eye_contact_pct", 75.0))

            words = re.findall(r"[A-Za-z0-9']+", transcript)
            wpm = round((len(words) / elapsed_sec) * 60.0, 1)
            lowered = transcript.lower()
            fillers = sum(len(re.findall(pat, lowered)) for pat in FILLER_PATTERNS.values())

            nudge = "Steady pace and clear framing."
            if eye_contact_pct < 52:
                nudge = "Look toward the camera lens when emphasizing your key point."
            elif wpm > 165 and len(words) > 15:
                nudge = "Slow down slightly—aim for 110–150 WPM."
            elif fillers >= 3:
                nudge = "Try a short silent pause instead of filler words."

            await websocket.send_json(
                {
                    "session_id": session_id,
                    "word_count": len(words),
                    "live_wpm": wpm,
                    "filler_count": fillers,
                    "eye_contact_pct": round(eye_contact_pct, 1),
                    "live_nudge": nudge,
                }
            )
    except WebSocketDisconnect:
        return
