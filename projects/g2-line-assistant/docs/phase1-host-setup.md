# Phase 1 主機建置：Oracle Always Free + Beeper Server

**目的：** 讓 Beeper Server 24/7 跑在 NT$0 常駐主機上，家中電腦可關機。  
**前提：** 你已同意此路徑；未同意前不要開任何付費 shape。  
**官方 CLI 設定：** https://github.com/beeper/cli/blob/main/packages/cli/docs/setup.md

## 0. 費用紅線（先做）

見 [`zero-billing-guards.md`](zero-billing-guards.md)。摘要：

- 只用 **Always Free** 標籤資源。  
- 設預算告警；額度不足 → **停止並回報**，不自動升級。  
- 不要開 Render／Railway 當 LINE 長駐（會休眠）。  
- 不要用「到期轉付費」試用當長期方案。

## 1. iPhone：Beeper Free + 個人 LINE（可先做，不需主機）

1. App Store 安裝 **Beeper**，註冊／登入，**不要開 Plus**。  
2. 手機 LINE：`首頁 → 設定 → 帳號` → 開啟 **允許登入**（Allow login）。  
3. Beeper iOS：`Settings → Accounts → Add an Account → LINE`。  
4. 建議 **QR**：用 LINE 掃 Beeper 顯示的碼；若要求 PIN，在 LINE 輸入。  
5. 官方說明：[LINE Getting Started](https://help.beeper.com/chat-networks/line-getting-started-guide)  
6. 成功訊號：Beeper 聊天列表出現你的 LINE 好友／群組。

> 這一步把 LINE 掛在 **Beeper Cloud**。之後 Server 登入同一 Beeper 帳號即可看到該 LINE（無需家中 Desktop）。

## 2. 申請 Oracle Always Free（需本人；註冊通常要信用卡）

1. 開 [Oracle Cloud Free Tier](https://www.oracle.com/cloud/free/) 註冊。  
2. **風險說明（必讀）：**  
   - 註冊常要求信用卡與手機驗證。  
   - **Always Free** 資源本身可長期 $0，但若開到非 Always Free／超量，可能產生費用。  
   - 請立刻設 **Budget alert**（建議門檻接近 $0 即通知）。  
3. 建立運算實例時只選 Always Free：  
   - 優先：**VM.Standard.A1.Flex**（Ampere ARM），合計不超過 **2 OCPU / 12 GB**。  
   - 或：**VM.Standard.E2.1.Micro**（AMD，1 GB；較緊，僅作備援）。  
4. 作業系統建議：Ubuntu 22.04／24.04。  
5. 開放安全列表：**22**（SSH，限你的 IP）、之後反代用的 **443**。  
6. 若一直 `Out of host capacity`：換 availability domain 或等待；**不要**為了搶機器去開付費 shape。

### 閒置回收（官方）

Always Free 實例若連續 7 天同時滿足：CPU P95 &lt; 20%、網路 &lt; 20%、（A1）記憶體 &lt; 20%，可能被回收。  
Beeper Server 常駐通常會佔記憶體；仍應定期 SSH 確認行程活著，並在雲端主控台看 Monitoring。

## 3. 主機上安裝 Beeper CLI + Server

SSH 進主機後：

```bash
# 確認架構
uname -m
# aarch64 → Ampere；x86_64 → AMD micro

# 安裝 Node（若用 npm 裝 CLI）或依官方 Homebrew／npm 文件
# 範例：npm 全域 CLI（套件名 beeper-cli，指令名 beeper）
sudo apt update
sudo apt install -y curl ca-certificates
# 依官方最新方式安裝 beeper CLI，例如：
#   npm install -g beeper-cli
# 或：https://github.com/beeper/cli README 的 Install 區

beeper version
```

Headless 安裝 Server（無圖形介面）：

```bash
beeper setup --server --install --email 你的Beeper信箱
# 終端機會請你輸入 email 驗證碼
# 再用已登入的 Beeper 手機 App 核准裝置驗證
# 若沒有其他裝置：beeper verify recovery-key -t server --key "你的復原金鑰"
```

開機自啟：

```bash
beeper targets enable server
sudo loginctl enable-linger "$USER"
beeper targets status
beeper doctor
```

確認 LINE 帳號：

```bash
beeper accounts list --json
# 或
beeper api get /v1/accounts --json
```

應能看到 LINE。若沒有：回 iPhone Beeper 檢查 LINE 是否仍連線，或在 Server 上依 CLI 引導 `beeper accounts add`（僅在 Cloud 帳號未出現時）。

### 架構注意

- 社群 `beeper-server-docker` README 常寫 **x86_64**；Ampere 請優先用官方 **`beeper install server` / `setup --server`**，讓 CLI 下載對應架構。  
- Desktop 有官方 Linux arm64 AppImage；Server 二進位以 CLI 實際安裝結果為準——裝完用 `beeper targets status` 證實。

## 4. 安全暴露 Client API（HTTPS）

Server 預設 `http://127.0.0.1:23373`。不要把未加密 API 裸掛公網。

建議之一（擇一，皆須免費額度內）：

1. **Caddy / nginx + Let’s Encrypt** 反代到 `127.0.0.1:23373`，僅 TLS。  
2. 或 **Cloudflare Tunnel** 指到本機 23373（注意免費方案限制；勿開需付費的 Zero Trust 進階若會扣款）。

取得存取權：

- 用 `beeper` 在可信機器 OAuth／login 後匯出 token，或依 Server 文件產 **Bearer**。  
- 環境變數：`BEEPER_ACCESS_TOKEN`、`BEEPER_BASE_URL=https://你的網域`  
- **禁止**把完整 token 貼到 GitHub／聊天公開區；回報時只貼 host 與遮罩後幾碼。

防火牆：只開 443；SSH 限 IP。

## 5. 跑 Phase 1 煙測

見 [`phase1-verification.md`](phase1-verification.md)。

```bash
export BEEPER_BASE_URL="https://你的網域"
export BEEPER_ACCESS_TOKEN="..."
export PHASE1_CHAT_QUERY="測試好友名稱"   # 或精確 chat id（數字／含 : 的 id 會走 GET /v1/chats/{id}）
export PHASE1_SEND_TEXT="G2-LINE-ASSISTANT Phase1 $(date -u +%Y%m%dT%H%M%SZ)"

cd projects/g2-line-assistant
node scripts/phase1-beeper-smoke.mjs --dry-run
# 人工確認後
node scripts/phase1-beeper-smoke.mjs --send
```

Even Hub 外掛若要從眼鏡探測雲端 API，打包前必須把 **完整 origin** 加入 whitelist（`127.0.0.1` 是手機自己，不是雲端）：

```bash
cd hub-app
node scripts/add-beeper-whitelist.mjs https://你的網域
```

收件端用 LINE App 確認發送者是**你的個人帳號**。  
再測：家中電腦關機 + iPhone 行動網路只跑 `--dry-run` 讀取。

## 6. 完成後回報格式（可貼回 Cursor，勿貼 token）

```text
主機：Oracle A1 / E2.1.Micro / 其他(說明)
架構：aarch64 / x86_64
BASE_URL host：example.com
accounts 含 LINE：是/否
dry-run：通過/失敗（錯誤碼）
send：通過/失敗
收件端確認個人帳號：是/否
電腦關機+行動網路讀取：是/否
月費：NT$0（有無告警）
```

## 失敗時

| 現象 | 動作 |
|---|---|
| Oracle 創不了 Always Free | 等待／換 AD；**不**開付費 |
| Server 裝不上 ARM | 記錄 CLI 錯誤；評估方案 C 或 AMD micro |
| 無 LINE 帳號 | 重做 Beeper iOS LINE 連結 |
| API 401 | token／Remote Access 設定 |
| 想改用 Bot 蒙混 | **禁止** |
