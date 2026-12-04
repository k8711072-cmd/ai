# 團隊定點複核紀錄

**日期：** 2026-12-03（Asia/Taipei）  
**主責：** 實作代理　**複核：** 同回合架構反例自檢（子代理呼叫失敗，改文件化複核）

## 反例結論 → 已採納修正

| 風險 | 處置 |
|---|---|
| 無 GPU 延遲過高 | 預設 `small` + `--no-nllb` 可先跑通管道 |
| NLLB 授權 NC | 可選依賴；預設允許 passthrough 降級字幕 |
| LAN whitelist | 提供 `add-lan-whitelist.mjs`；README 標註必做 |
| iOS TTS 手勢鎖 | UI 提供「解鎖手機播音」；失敗有提示 |
| 回授 | Speak 播音前 `audioControl(false)` |
| 鎖定螢幕 | 明確列非目標 |

## 可否證測試（已跑）

- `pytest` 10 passed（protocol／VAD／pipeline stub）
- `npm run typecheck` 通過
- stub server WebSocket ready／config_ack 煙測

## 未解風險

- 實機 G2 BLE 延遲與繁中字形覆蓋未測（需使用者眼鏡）
- faster-whisper 權重下載與真實口音品質未在本環境下載驗證（體積／時間）
- 印地／越／泰系統 TTS 聲線視 iOS 語言包而定
