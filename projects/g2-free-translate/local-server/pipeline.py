"""Listen / Speak utterance pipeline."""

from __future__ import annotations

from dataclasses import dataclass

from asr import AsrEngine
from mt import Translator


@dataclass
class PipelineOutput:
    source_text: str
    source_lang: str
    caption_zh: str
    tts_text: str
    tts_lang: str
    degraded: bool


class TranslatePipeline:
    def __init__(self, asr: AsrEngine, mt: Translator) -> None:
        self.asr = asr
        self.mt = mt

    def process_listen(self, pcm: bytes) -> PipelineOutput | None:
        asr = self.asr.transcribe(pcm)
        if not asr.text.strip():
            return None
        en = self.asr.translate_to_english(pcm)
        zh = self.mt.translate(asr.text, asr.language, "zh-tw")
        caption = zh.text
        if zh.degraded and en.text:
            caption = f"{asr.text}\nEN: {en.text}"
            degraded = True
        else:
            degraded = zh.degraded
        return PipelineOutput(
            source_text=asr.text,
            source_lang=asr.language,
            caption_zh=caption,
            tts_text="",
            tts_lang="",
            degraded=degraded,
        )

    def process_speak(self, pcm: bytes, speak_target: str = "en") -> PipelineOutput | None:
        asr = self.asr.transcribe(pcm)
        if not asr.text.strip():
            return None
        # Prefer English path via Whisper translate when target is en.
        if speak_target == "en":
            en = self.asr.translate_to_english(pcm)
            tts_text = en.text or asr.text
            degraded = False
        else:
            mt = self.mt.translate(asr.text, asr.language, speak_target)
            tts_text = mt.text
            degraded = mt.degraded
            if degraded:
                en = self.asr.translate_to_english(pcm)
                tts_text = en.text or asr.text
                speak_target = "en"
        return PipelineOutput(
            source_text=asr.text,
            source_lang=asr.language,
            caption_zh=asr.text,
            tts_text=tts_text,
            tts_lang=speak_target,
            degraded=degraded,
        )
