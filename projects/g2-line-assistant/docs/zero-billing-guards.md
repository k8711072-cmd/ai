# 零計費防護（NT$0）

強制條件：所有**必要**服務額外月費必須為 NT$0。超額時停止並提示，**不得自動升級付費**。

## 允許

| 項目 | 說明 |
|---|---|
| Beeper Free | 1 個 LINE；不要開 Plus／Plus Plus |
| Oracle Always Free 標籤資源 | 在額度內（文件以 Oracle 當日為準） |
| Let’s Encrypt／免費 DNS／免費 Tunnel（不扣款方案） | 僅個人反代 |
| iPhone／G2 既有門號流量 | 不算「額外服務訂閱」 |

## 禁止

| 項目 | 原因 |
|---|---|
| Chesly Plus | 需求禁止 |
| 付費 AI API | 需求禁止 |
| 付費 VPS | 需求禁止 |
| 短期試用到期自動扣款 | 需求禁止 |
| Fly.io 等「超額轉 PAYG 且可能整月計費」 | 自動升級風險 |
| Render／Railway Free 當長駐 Beeper／LINE | 休眠破壞連線 |
| 開超過 Always Free 的 OCI shape「先用再說」 | 可能計費 |

## Oracle 建議設定（本人在 Console 操作）

1. **Budgets**：建立預算，金額設極低（例如接近 0），告警 80%／100%。  
2. **不**把帳號用途理解成「用完 Free 就付費繼續」——本專案規則是停。  
3. 建立實例時確認 Console 顯示 **Always Free-eligible**。  
4. 定期看 Cost Analysis：非 $0 立刻關非必要資源並回報。  
5. A1 閒置回收：保持 Server 行程；必要時看 Monitoring（CPU／網路／記憶體）。

## 執行前檢查腳本

在已 SSH 的主機或本機開發機：

```bash
cd projects/g2-line-assistant
bash scripts/zero-billing-preflight.sh
```

腳本只做**本機／環境自我宣告檢查**，無法代替 Oracle 帳單；通過不代表雲端帳戶一定 $0。

## 違規處理

若發現產生費用：

1. 立即停止付費資源。  
2. 在 `phase1/RESULT.md` 記錄金額與原因。  
3. 未獲使用者同意前，團隊不得再建立任何計費資源。
