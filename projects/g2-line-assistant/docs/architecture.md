# 架構決策（G2 LINE Assistant）

**鎖定日：** 2026-12-07  
**等級：** L3 → 執行時降為 L2（Phase 1 煙測）

## 已鎖定

1. **個人 LINE** 僅經 **Beeper Free 副裝置／雲端橋**（或失敗後的自架 `beeper/line`），禁用 Messaging API／Bot。  
2. **日常 API 入口** = 雲端 **Beeper Server** Client API（非家中 Desktop）。  
3. **語音** 目標本機；禁止付費 ASR／翻譯 API。  
4. **獨立目錄** `projects/g2-line-assistant/`；不改翻譯器。  
5. **費用**：額外必要服務月費 NT$0；超額停止，不自動升級。  
6. **傳送** 必須人工確認（眼鏡 UI）後才 `POST` 訊息；帶 idempotency key 防重送。

## 資料流（目標）

```text
[Even G2]
  mic PCM / 鏡腿事件
       │ BLE
[iPhone Even App WebView = Hub 外掛]
  ├─ UI 狀態 + bridgeLocalStorage
  ├─ ASR（Transformers.js Whisper 或免費備援）+ OpenCC
  └─ HTTPS → Beeper Server /v1/*
              ├─ accounts / chats / messages
              └─ send（確認後）
                    │
              Beeper Cloud LINE bridge
                    │
              LINE 個人帳號（副裝置）
```

## 不可動項

- 使用者未同意前：不建立付費資源、不連正式帳號大量寫入。  
- 不提交 token／recovery key／`.env`。  
- 不破壞 `projects/g2-free-translate/`。

## 安全底線

- Client API 僅經 TLS + 短效 token；禁止把 Bearer 寫進公開 repo。  
- Hub `network.whitelist` 只允許已知 Server 主機。  
- 外掛不存聊天全文到第三方；本機 storage 僅設定與草稿。  
- Beeper／LINE 禁止自動化濫發；僅人工確認的單則測試與日常手勢送訊。
