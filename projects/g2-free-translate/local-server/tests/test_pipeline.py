import array
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from asr import StubAsr
from mt import PassthroughTranslator
from pipeline import TranslatePipeline


def _pcm(ms: int = 200) -> bytes:
    n = 16 * ms
    return array.array("h", [0] * n).tobytes()


def test_listen_degraded_caption():
    pipe = TranslatePipeline(StubAsr("How much?", "en"), PassthroughTranslator())
    out = pipe.process_listen(_pcm())
    assert out is not None
    assert "How much?" in out.caption_zh
    assert out.degraded is True


def test_speak_english_target():
    pipe = TranslatePipeline(StubAsr("這個多少錢", "zh"), PassthroughTranslator())
    out = pipe.process_speak(_pcm(), speak_target="en")
    assert out is not None
    assert out.tts_lang == "en"
    assert out.tts_text
