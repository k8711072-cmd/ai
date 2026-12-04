"""Machine translation backends. NLLB is optional (CC-BY-NC for personal use)."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Protocol

# NLLB language codes
LANG_TO_NLLB = {
    "en": "eng_Latn",
    "zh": "zho_Hant",
    "zh-tw": "zho_Hant",
    "zh-cn": "zho_Hans",
    "hi": "hin_Deva",
    "vi": "vie_Latn",
    "th": "tha_Thai",
    "ja": "jpn_Jpan",
    "ko": "kor_Hang",
    "fr": "fra_Latn",
    "de": "deu_Latn",
    "es": "spa_Latn",
    "id": "ind_Latn",
    "ms": "zsm_Latn",
    "yue": "yue_Hant",
}


@dataclass
class MtResult:
    text: str
    degraded: bool = False
    backend: str = "none"


class Translator(Protocol):
    def translate(self, text: str, source_lang: str, target_lang: str) -> MtResult: ...


class PassthroughTranslator:
    """Fallback: no MT model. Build a degraded bilingual caption."""

    def translate(self, text: str, source_lang: str, target_lang: str) -> MtResult:
        src = (source_lang or "?").lower()
        tgt = (target_lang or "?").lower()
        if src.split("-")[0] == tgt.split("-")[0] or not text.strip():
            return MtResult(text=text, degraded=False, backend="passthrough")
        if tgt in {"zh", "zh-tw"}:
            return MtResult(
                text=f"{text}\n(EN/原文；請安裝 transformers 以啟用繁中翻譯)",
                degraded=True,
                backend="passthrough",
            )
        return MtResult(text=text, degraded=True, backend="passthrough")


class NllbTranslator:
    def __init__(self, model_id: str = "facebook/nllb-200-distilled-600M") -> None:
        import torch
        from transformers import AutoModelForSeq2SeqLM, AutoTokenizer

        self._torch = torch
        self.tokenizer = AutoTokenizer.from_pretrained(model_id)
        self.model = AutoModelForSeq2SeqLM.from_pretrained(model_id)
        self.model.eval()
        if torch.cuda.is_available():
            self.model.to("cuda")

    def _code(self, lang: str) -> str:
        key = (lang or "en").lower()
        if key not in LANG_TO_NLLB:
            # Whisper may return "zh" etc.
            key = key.split("-")[0]
        if key not in LANG_TO_NLLB:
            raise ValueError(f"unsupported MT language: {lang}")
        return LANG_TO_NLLB[key]

    def translate(self, text: str, source_lang: str, target_lang: str) -> MtResult:
        if not text.strip():
            return MtResult(text="", degraded=False, backend="nllb")
        src = self._code(source_lang)
        tgt = self._code(target_lang)
        if src == tgt:
            return MtResult(text=text, degraded=False, backend="nllb")
        self.tokenizer.src_lang = src
        inputs = self.tokenizer(text, return_tensors="pt")
        if next(self.model.parameters()).is_cuda:
            inputs = {k: v.cuda() for k, v in inputs.items()}
        bos = self.tokenizer.convert_tokens_to_ids(tgt)
        with self._torch.inference_mode():
            out = self.model.generate(**inputs, forced_bos_token_id=bos, max_new_tokens=256)
        decoded = self.tokenizer.batch_decode(out, skip_special_tokens=True)[0].strip()
        return MtResult(text=decoded or text, degraded=False, backend="nllb")


def build_translator(prefer_nllb: bool = True) -> Translator:
    if not prefer_nllb:
        return PassthroughTranslator()
    try:
        return NllbTranslator()
    except Exception as exc:  # noqa: BLE001 — optional dependency
        print(f"[mt] NLLB unavailable ({exc}); using passthrough degraded captions")
        return PassthroughTranslator()
