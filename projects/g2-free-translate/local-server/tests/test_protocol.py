import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import pytest

from protocol import make_final, parse_client_message, validate_config


def test_validate_config_defaults():
    cfg = validate_config({"type": "config"})
    assert cfg["mode"] == "listen"
    assert cfg["speak_target"] == "en"


def test_validate_config_speak_vi():
    cfg = validate_config({"type": "config", "mode": "speak", "speak_target": "vi"})
    assert cfg["mode"] == "speak"
    assert cfg["speak_target"] == "vi"


def test_validate_config_rejects_bad_target():
    with pytest.raises(ValueError):
        validate_config({"type": "config", "speak_target": "ja"})


def test_make_final_roundtrip():
    raw = make_final(
        source_text="hello",
        source_lang="en",
        caption_zh="你好",
        tts_text="",
        tts_lang="",
        degraded=False,
    )
    data = json.loads(raw)
    assert data["type"] == "final"
    assert data["caption_zh"] == "你好"


def test_parse_client_message():
    msg = parse_client_message('{"type":"flush"}')
    assert msg["type"] == "flush"
