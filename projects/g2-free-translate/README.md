# G2 Free Translate（全免費半雙工即時翻譯）

Even Realities G2 + iPhone（Even Hub）+ Windows 本機開源模型。

| 模式 | 行為 |
|---|---|
| **Listen**（預設） | 對方說英／印地／越／泰等 → 眼鏡顯示繁中字幕 |
| **Speak** | 你說國語 → iPhone 系統 TTS 播英文（可改 hi／vi／th） |

半雙工：Speak 播音期間關閉麥克風，避免回授。

## 架構

```text
G2 mic PCM 16k
  → Even Hub WebView（hub-app）
  → WebSocket → Windows local-server
  → faster-whisper（ASR）+ 本機翻譯（繁中／目標語）
  → 字幕回眼鏡；Speak 時由 iPhone speechSynthesis 播放
```

**不使用付費 API。** 音訊只在局域網本機處理。

## 目錄

- `local-server/` — Python WebSocket 推理服務
- `hub-app/` — Even Hub Vite + TypeScript 插件
- `docs/` — 架構決策、風險、驗收

## 快速開始（開發機）

### 1. 本機伺服器

```bash
cd local-server
python -m venv .venv
# Windows: .venv\Scripts\activate
source .venv/bin/activate
pip install -r requirements.txt
python -m server --host 0.0.0.0 --port 8765 --model small
```

首次執行會下載 Whisper 權重。翻譯模型採延遲載入；若未安裝 `transformers`，Listen 會降級為「原文 + 英譯」字幕。

### 2. Hub 插件

```bash
cd hub-app
npm install
npm run dev
```

模擬器（可選）：

```bash
npx --yes @evenrealities/evenhub-simulator@latest http://localhost:5173
```

實機：Even App 開發者模式掃描

```bash
npx --yes @evenrealities/evenhub-cli@latest qr --url "http://<你的電腦LAN-IP>:5173"
```

手機設定頁填入 `ws://<LAN-IP>:8765`。`app.json` 的 `network.whitelist` 需包含該位址（見 `hub-app/app.json` 註解）。

## 操作

| 手勢 | 作用 |
|---|---|
| 短按鏡腳 | Listen ↔ Speak |
| 雙擊 | 系統退出確認 |
| 手機設定 | 伺服器 URL、Speak 目標語 |

## 驗證

```bash
cd local-server && python -m pytest -q
cd hub-app && npm run typecheck
```

## 授權注意

- Whisper／faster-whisper：MIT
- NLLB（可選翻譯）：CC-BY-NC-4.0，僅適合個人非商業使用
- 本專案程式碼：見根目錄授權慣例（MIT，除非另註）
