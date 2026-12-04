"""WebSocket server: G2/Hub PCM in → caption / TTS text out."""

from __future__ import annotations

import argparse
import asyncio
import base64
import json
import logging
from typing import Any

import websockets
from websockets.asyncio.server import ServerConnection

from asr import FasterWhisperAsr, StubAsr
from mt import PassthroughTranslator, build_translator
from pipeline import TranslatePipeline
from protocol import (
    make_error,
    make_final,
    make_partial,
    make_ready,
    parse_client_message,
    validate_config,
)
from vad import UtteranceCollector

log = logging.getLogger("g2-free-translate")


class Session:
    def __init__(self, pipeline: TranslatePipeline) -> None:
        self.pipeline = pipeline
        self.mode = "listen"
        self.speak_target = "en"
        self.vad = UtteranceCollector()
        self._busy = False

    def apply_config(self, msg: dict[str, Any]) -> None:
        cfg = validate_config(msg)
        self.mode = cfg["mode"]
        self.speak_target = cfg["speak_target"]
        self.vad.reset()

    async def on_pcm(self, ws: ServerConnection, pcm: bytes) -> None:
        if self._busy:
            return
        utterance = self.vad.push(pcm)
        if utterance:
            await self._process(ws, utterance)

    async def on_flush(self, ws: ServerConnection) -> None:
        utterance = self.vad.flush()
        if utterance:
            await self._process(ws, utterance)

    async def _process(self, ws: ServerConnection, pcm: bytes) -> None:
        self._busy = True
        try:
            await ws.send(make_partial("…", ""))
            if self.mode == "speak":
                out = await asyncio.to_thread(self.pipeline.process_speak, pcm, self.speak_target)
            else:
                out = await asyncio.to_thread(self.pipeline.process_listen, pcm)
            if not out:
                return
            await ws.send(
                make_final(
                    source_text=out.source_text,
                    source_lang=out.source_lang,
                    caption_zh=out.caption_zh,
                    tts_text=out.tts_text,
                    tts_lang=out.tts_lang,
                    degraded=out.degraded,
                )
            )
        except Exception as exc:  # noqa: BLE001
            log.exception("process failed")
            await ws.send(make_error(str(exc)))
        finally:
            self._busy = False


async def handler(ws: ServerConnection, pipeline: TranslatePipeline) -> None:
    session = Session(pipeline)
    await ws.send(
        make_ready(
            {
                "modes": ["listen", "speak"],
                "speak_targets": ["en", "hi", "vi", "th"],
                "sample_rate": 16000,
            }
        )
    )
    async for message in ws:
        try:
            if isinstance(message, bytes):
                await session.on_pcm(ws, message)
                continue
            msg = parse_client_message(message)
            mtype = msg["type"]
            if mtype == "config":
                session.apply_config(msg)
                await ws.send(json.dumps({"type": "config_ack", "mode": session.mode, "speak_target": session.speak_target}))
            elif mtype == "audio":
                b64 = msg.get("pcm_b64") or msg.get("pcm")
                if not b64:
                    raise ValueError("audio message missing pcm_b64")
                await session.on_pcm(ws, base64.b64decode(b64))
            elif mtype == "flush":
                await session.on_flush(ws)
            elif mtype == "ping":
                await ws.send(json.dumps({"type": "pong"}))
            else:
                await ws.send(make_error(f"unknown type: {mtype}"))
        except Exception as exc:  # noqa: BLE001
            await ws.send(make_error(str(exc)))


def build_pipeline(args: argparse.Namespace) -> TranslatePipeline:
    if args.stub:
        asr = StubAsr(text="How much does this cost?", language="en")
        mt = PassthroughTranslator()
    else:
        asr = FasterWhisperAsr(model_size=args.model, device=args.device, compute_type=args.compute_type)
        mt = build_translator(prefer_nllb=not args.no_nllb)
    return TranslatePipeline(asr, mt)


def main() -> None:
    parser = argparse.ArgumentParser(description="G2 free-translate local server")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--model", default="small", help="faster-whisper model size")
    parser.add_argument("--device", default="auto")
    parser.add_argument("--compute-type", default="auto")
    parser.add_argument("--stub", action="store_true", help="no model download (tests/demo)")
    parser.add_argument("--no-nllb", action="store_true", help="skip optional NLLB MT")
    args = parser.parse_args()

    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    pipeline = build_pipeline(args)

    async def _serve() -> None:
        async with websockets.serve(lambda ws: handler(ws, pipeline), args.host, args.port, max_size=8_000_000):
            log.info("listening on ws://%s:%s stub=%s model=%s", args.host, args.port, args.stub, args.model)
            await asyncio.Future()

    asyncio.run(_serve())


if __name__ == "__main__":
    main()
