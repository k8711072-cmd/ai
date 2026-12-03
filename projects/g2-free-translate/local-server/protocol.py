"""JSON message helpers for the free-translate WebSocket protocol."""

from __future__ import annotations

import json
from typing import Any

SPEAK_TARGETS = frozenset({"en", "hi", "vi", "th"})
MODES = frozenset({"listen", "speak"})


def parse_client_message(raw: str | bytes) -> dict[str, Any]:
    if isinstance(raw, bytes):
        raw = raw.decode("utf-8")
    data = json.loads(raw)
    if not isinstance(data, dict) or "type" not in data:
        raise ValueError("message must be a JSON object with type")
    return data


def validate_config(msg: dict[str, Any]) -> dict[str, Any]:
    mode = str(msg.get("mode", "listen")).lower()
    if mode not in MODES:
        raise ValueError(f"invalid mode: {mode}")
    speak_target = str(msg.get("speak_target", "en")).lower()
    if speak_target not in SPEAK_TARGETS:
        raise ValueError(f"invalid speak_target: {speak_target}")
    return {"type": "config", "mode": mode, "speak_target": speak_target}


def make_final(
    *,
    source_text: str,
    source_lang: str,
    caption_zh: str,
    tts_text: str,
    tts_lang: str,
    degraded: bool = False,
) -> str:
    return json.dumps(
        {
            "type": "final",
            "source_text": source_text,
            "source_lang": source_lang,
            "caption_zh": caption_zh,
            "tts_text": tts_text,
            "tts_lang": tts_lang,
            "degraded": degraded,
        },
        ensure_ascii=False,
    )


def make_partial(text: str, lang: str = "") -> str:
    return json.dumps(
        {"type": "partial", "text": text, "lang": lang},
        ensure_ascii=False,
    )


def make_error(message: str) -> str:
    return json.dumps({"type": "error", "message": message}, ensure_ascii=False)


def make_ready(info: dict[str, Any]) -> str:
    return json.dumps({"type": "ready", **info}, ensure_ascii=False)
