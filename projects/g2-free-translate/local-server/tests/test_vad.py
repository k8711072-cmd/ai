import array
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from vad import UtteranceCollector, pcm16le_rms


def _tone(rms_level: int, samples: int = 1600) -> bytes:
    buf = array.array("h", [rms_level] * samples)
    return buf.tobytes()


def test_rms_silence():
    assert pcm16le_rms(_tone(0)) == 0.0


def test_utterance_ends_after_silence():
    vad = UtteranceCollector(rms_threshold=100, silence_ms=50, min_speech_ms=50, max_utterance_ms=5000)
    assert vad.push(_tone(1000)) is None  # speech starts
    time.sleep(0.08)
    out = vad.push(_tone(0))  # silence after speech
    assert out is not None
    assert len(out) > 0


def test_flush_without_speech_returns_none():
    vad = UtteranceCollector()
    assert vad.flush() is None
