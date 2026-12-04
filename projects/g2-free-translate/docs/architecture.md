# 架構決策與反例（團隊內部）

**等級：** L2／L3　**主責：** 實作代理　**查詢日決策鎖定：** 2026-12-03

## 已鎖定決策（不再問使用者）

1. 全免費：本機 faster-whisper + 可選 NLLB；TTS 用 iOS 系統音。
2. Speak 預設輸出英文；設定可選 `en|hi|vi|th`。
3. 半雙工，不實作全雙工 AEC。
4. 官方 Even Hub SDK only；不採 OpenEvenSdk／韌體破解。
5. Whisper 預設 `small`（CPU）；可用 `--model` 升級。
6. 翻譯缺失時降級：眼鏡顯示 `原文 / EN: ...`，不阻擋管道。

## 最大失敗模式

1. 手機與電腦不在同一 Wi‑Fi／AP isolation → WebSocket 連不上。
2. Hub `network` whitelist 未含 LAN IP → 正式包被擋。
3. CPU 過慢 → 字幕延遲 >5s，對話不可用。
4. iOS WebView 首次 TTS 被擋 → 需一次點擊解鎖 AudioContext。
5. 印地／越／泰系統 TTS 音質或缺聲 → Speak 僅英文可靠。
6. 鎖定螢幕／背景 → 官方文件衝突，本 MVP 不保證。
7. 台語：本版 Speak 以國語為主；台語列後續。

## 最快煙測（無 G2）

1. `pytest`：協定、VAD、半雙工狀態機。
2. 本機對 mic 或 wav：Whisper 出字。
3. Hub 模擬器：短按切模式、假 PCM 送伺服器。

## 隱私

音訊預設不上公有雲；僅 LAN。勿把 API key 寫進 `.ehpk`（本專案本來就無雲端 key）。
