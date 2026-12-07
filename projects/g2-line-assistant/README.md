# G2 LINE Assistant（免費獨立運作）

Even G2 + iPhone 14 Pro Max 查看／語音回覆**個人 LINE**，日常不依賴家中電腦，額外月費目標 **NT$0**。

> 獨立專案。不得修改 `projects/g2-free-translate/`。

## 現況（2026-12-07）

| 階段 | 狀態 |
|---|---|
| Phase 0 免費架構調查 | **完成**（見 `docs/phase0-feasibility.md`） |
| Phase 1 個人 LINE 收發驗證 | **建置手冊就緒**；實帳待你完成 Beeper LINE + Always Free（見下方） |
| Phase 2–6 | 未開始（Phase 1 通過後才推進） |

**建議候選架構：** 方案 B′ — Beeper Free（1 個 LINE）雲端橋 + 免費雲端上的 Beeper Server（Client API）+ Even Hub 外掛本機語音。

**已排除：** LINE Bot／Messaging API、Chesly Plus、付費 AI API、依賴家中電腦常開的 Desktop API 路徑、未經授權的個人帳號協定逆向。

## 你現在要做（Phase 1）

1. 讀 [`docs/phase1-host-setup.md`](docs/phase1-host-setup.md)（或把 [`docs/gpt-prompts.md`](docs/gpt-prompts.md) 短版貼給 GPT 逐步帶練）。  
2. iPhone：Beeper Free 連結個人 LINE。  
3. Oracle Always Free + 零計費防護（[`docs/zero-billing-guards.md`](docs/zero-billing-guards.md)）。  
4. 主機裝 Beeper Server → HTTPS → 跑 `scripts/phase1-beeper-smoke.mjs`。  
5. Hub 打包前把 Server origin 寫進 whitelist：  
   `cd hub-app && node scripts/add-beeper-whitelist.mjs https://你的主機`  
6. 用回報格式貼回（**不要**貼完整 token）。

```bash
bash scripts/zero-billing-preflight.sh
```

## 目錄

- `docs/` — Phase 0／1、主機建置、零計費、GPT 提示、架構、驗收
- `hub-app/` — Even Hub 外掛骨架（沿用翻譯器顯示／收音模式，不含假聊天室）
- `scripts/` — Phase 1 真實 API 煙測、零計費 preflight
- `phase1/` — 驗收紀錄範本

## 強制條件摘要

見根需求：NT$0、個人 LINE、G2+iPhone 日常使用、鎖屏口袋、跨網路、電腦僅初次建置。

## 沿用既有 G2 Free Translate

可重用模組來源：`projects/g2-free-translate/`（分支 `cursor/g2-free-translate-52f1`）

| 能力 | 來源 |
|---|---|
| 眼鏡顯示容器 | `hub-app/src/display.ts` |
| 鏡腿短按／雙擊 | `hub-app/src/main.ts` |
| PCM 麥克風 | `bridge.audioControl` + `AudioInputSource.Glasses` |
| WebSocket 重連 | `hub-app/src/client.ts` |
| Hub 打包設定 | `hub-app/app.json`、whitelist 腳本 |

**差異：** 本專案 ASR 目標改為 **iPhone 本機**（非 Windows LAN 伺服器）；首版不做跨語言翻譯。

## 快速連結

- [Phase 0 可行性](docs/phase0-feasibility.md)
- [Phase 1 主機建置](docs/phase1-host-setup.md)
- [Phase 1 驗證步驟](docs/phase1-verification.md)
- [零計費防護](docs/zero-billing-guards.md)
- [GPT 可複製提示](docs/gpt-prompts.md)
- [架構決策](docs/architecture.md)
- [驗收清單](docs/acceptance.md)
