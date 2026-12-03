"""faster-whisper ASR wrapper with optional stub for tests."""

from __future__ import annotations

import io
import wave
from dataclasses import dataclass
from typing import Protocol


@dataclass
class AsrResult:
    text: str
    language: str


class AsrEngine(Protocol):
    def transcribe(self, pcm16le_16k: bytes) -> AsrResult: ...

    def translate_to_english(self, pcm16le_16k: bytes) -> AsrResult: ...


def pcm_to_wav_bytes(pcm16le_16k: bytes, sample_rate: int = 16000) -> bytes:
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(pcm16le_16k)
    return buf.getvalue()


class StubAsr:
    """Deterministic ASR for unit tests (no model download)."""

    def __init__(self, text: str = "hello", language: str = "en") -> None:
        self.text = text
        self.language = language

    def transcribe(self, pcm16le_16k: bytes) -> AsrResult:
        _ = pcm16le_16k
        return AsrResult(text=self.text, language=self.language)

    def translate_to_english(self, pcm16le_16k: bytes) -> AsrResult:
        _ = pcm16le_16k
        return AsrResult(text=self.text if self.language == "en" else f"EN:{self.text}", language="en")


class FasterWhisperAsr:
    def __init__(self, model_size: str = "small", device: str = "auto", compute_type: str = "auto") -> None:
        from faster_whisper import WhisperModel

        if device == "auto":
            device = "cpu"
        if compute_type == "auto":
            compute_type = "int8" if device == "cpu" else "float16"
        self._model = WhisperModel(model_size, device=device, compute_type=compute_type)

    def _run(self, pcm16le_16k: bytes, task: str) -> AsrResult:
        import tempfile
        import os

        wav = pcm_to_wav_bytes(pcm16le_16k)
        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
            tmp.write(wav)
            path = tmp.name
        try:
            segments, info = self._model.transcribe(path, task=task, vad_filter=True)
            text = "".join(seg.text for seg in segments).strip()
            lang = getattr(info, "language", None) or "unknown"
            return AsrResult(text=text, language=lang)
        finally:
            try:
                os.unlink(path)
            except OSError:
                pass

    def transcribe(self, pcm16le_16k: bytes) -> AsrResult:
        return self._run(pcm16le_16k, task="transcribe")

    def translate_to_english(self, pcm16le_16k: bytes) -> AsrResult:
        return self._run(pcm16le_16k, task="translate")
