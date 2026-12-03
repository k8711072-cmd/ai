"""Lightweight RMS + silence VAD for utterance segmentation."""

from __future__ import annotations

import array
import time


def pcm16le_rms(pcm: bytes) -> float:
    if len(pcm) < 2:
        return 0.0
    # Ensure even length
    n = len(pcm) // 2
    samples = array.array("h")
    samples.frombytes(pcm[: n * 2])
    if not samples:
        return 0.0
    acc = 0.0
    for s in samples:
        acc += float(s) * float(s)
    return (acc / len(samples)) ** 0.5


class UtteranceCollector:
    """Collect PCM until speech ends (silence after speech)."""

    def __init__(
        self,
        *,
        sample_rate: int = 16000,
        rms_threshold: float = 500.0,
        silence_ms: int = 700,
        min_speech_ms: int = 300,
        max_utterance_ms: int = 12000,
    ) -> None:
        self.sample_rate = sample_rate
        self.rms_threshold = rms_threshold
        self.silence_ms = silence_ms
        self.min_speech_ms = min_speech_ms
        self.max_utterance_ms = max_utterance_ms
        self._buf = bytearray()
        self._speech_seen = False
        self._last_voice_at: float | None = None
        self._started_at: float | None = None

    def reset(self) -> None:
        self._buf.clear()
        self._speech_seen = False
        self._last_voice_at = None
        self._started_at = None

    def push(self, pcm: bytes) -> bytes | None:
        """Append PCM. Return completed utterance bytes, or None."""
        now = time.monotonic()
        if self._started_at is None:
            self._started_at = now
        self._buf.extend(pcm)

        rms = pcm16le_rms(pcm)
        if rms >= self.rms_threshold:
            self._speech_seen = True
            self._last_voice_at = now

        elapsed_ms = (now - self._started_at) * 1000.0
        if elapsed_ms >= self.max_utterance_ms and self._speech_seen:
            return self._take()

        if self._speech_seen and self._last_voice_at is not None:
            silent_ms = (now - self._last_voice_at) * 1000.0
            speech_ms = len(self._buf) / 2 / self.sample_rate * 1000.0
            if silent_ms >= self.silence_ms and speech_ms >= self.min_speech_ms:
                return self._take()
        return None

    def flush(self) -> bytes | None:
        if self._speech_seen and len(self._buf) > 0:
            return self._take()
        self.reset()
        return None

    def _take(self) -> bytes:
        data = bytes(self._buf)
        self.reset()
        return data
