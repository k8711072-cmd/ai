# Phase 1：個人 LINE 收發驗證

**目標：** 在符合強制條件的候選架構上，對**單一測試聊天室**讀一則真實訊息，確認後送出一則指定文字；收件端確認發送者為個人 LINE。  
**不做：** 完整聊天 UI、語音、假聊天室／mock 成功。

## 前置（需本人操作）

逐步圖文級說明見 **[`phase1-host-setup.md`](phase1-host-setup.md)**；零計費見 **[`zero-billing-guards.md`](zero-billing-guards.md)**。

1. 安裝 **Beeper**（iOS 即可）並註冊 **Beeper Free**（勿開 Plus）。  
2. 依 [LINE Getting Started](https://help.beeper.com/chat-networks/line-getting-started-guide)：手機 LINE 開啟 Allow login → Beeper 新增 LINE（QR 建議）。  
3. 同意並建立 **Oracle Always Free**（或經核准的同等 NT$0 常駐主機）：  
   - 設定預算告警 = 0 超出通知  
   - **不要**升級付費 shape；額度不足則停止  
4. 在主機安裝 Beeper Server：  
   ```sh
   # 範例（以官方 CLI 為準；架構以主機 CPU 為準）
   beeper setup --server --install --email <你的Beeper信箱>
   beeper verify recovery-key -t server --key "<recovery>"   # 或由其他已登入裝置核准
   beeper targets enable server
   ```
5. 確認 `beeper accounts list`（或 API `GET /v1/accounts`）可見 **line**。  
6. 以 TLS 反代暴露 API（僅自己可連；強密碼／token）。記錄 `BASE_URL`。  
7. 跑 `bash scripts/zero-billing-preflight.sh`（本機宣告檢查）。

## 本機腳本（開發機／雲端代理，無 mock）

環境變數（**勿提交**）：

```bash
export BEEPER_BASE_URL="https://your-server.example"
export BEEPER_ACCESS_TOKEN="..."   # 或使用 CLI 已授權 session
export PHASE1_CHAT_QUERY="測試好友顯示名稱或 chat id"
export PHASE1_SEND_TEXT="G2-LINE-ASSISTANT Phase1 $(date -u +%Y%m%dT%H%M%SZ)"
```

執行：

```bash
cd projects/g2-line-assistant
node scripts/phase1-beeper-smoke.mjs --dry-run   # 只讀：列出帳號、找聊天室、列最近訊息
# 人工確認收件人與訊息內容後：
node scripts/phase1-beeper-smoke.mjs --send
```

成功條件（腳本與人工雙確認）：

| # | 檢查 | 證據 |
|---|---|---|
| 1 | `GET /v1/accounts` 含 LINE | 腳本 JSON 輸出 |
| 2 | 找到單一測試聊天室 | chat id／標題 |
| 3 | `GET .../messages` 讀到至少一則**真實**進來的訊息 | 訊息 id／摘要寫入 `phase1/RESULT.md` |
| 4 | `--send` 後 API 回傳成功 | message id |
| 5 | 收件端 LINE App 顯示發送者為**你的個人帳號** | 截圖或文字紀錄（本人提供） |
| 6 | 家中電腦關機、iPhone 用 4G／5G 再跑一次讀取 | 紀錄網路類型 |

失敗時：**禁止**改用 Bot／mock 標記通過。改記錄錯誤碼與官方限制，回退評估方案 C 或回報不可行原因。

## 明確不做（本階段）

- Even Hub UI 完整列表  
- Whisper／語音  
- 大量同步歷史  
- 自動回覆

## 阻斷狀態（2026-12-07）

雲端代理環境**沒有**使用者的 Beeper token、LINE 授權與 Always Free 主機。  
因此 Phase 1 **建置手冊與腳本已就緒、實帳驗證未執行**。完成前置後用 `phase1-host-setup.md` 第 6 節回報格式貼回（仍勿貼完整 token）。
