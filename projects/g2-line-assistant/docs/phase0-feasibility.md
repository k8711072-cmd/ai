# Phase 0：免費架構可行性調查

**調查日：** 2026-12-07（Asia/Taipei）  
**等級：** L3（架構／帳號／零費用邊界）  
**主責：** 本代理（唯讀調查 + 文件／腳本；不啟用付費）  
**不可動項：** `projects/g2-free-translate/`、任何付費訂閱、正式 LINE 寫入（本階段）

## 結論（先講）

| 方案 | 對強制條件 | 裁決 |
|---|---|---|
| **A** iPhone 本機獨立個人 LINE | **不符合** | 官方無個人聊天收發 API；Even Hub 外掛無法合法登入個人 LINE |
| **B** Beeper Server 免費雲端 | **有條件可行** | Beeper Free 含 1 個 LINE；需常駐免費主機跑 Server；Desktop 常開路徑淘汰 |
| **C** 自架 Matrix + LINE bridge | **備援** | 可行但更重；同樣需要真正 Always Free 主機；Chrome Extension 工作階段衝突 |

**優先採用：B′（修正後的 B）**

```text
LINE 個人帳號
  └─（一次授權）Beeper Free 雲端 LINE 橋（Beeper Cloud）
        └─ Beeper Server（免費雲端常駐，暴露 Client API :23373）
              └─ HTTPS（免費憑證／反代）
                    └─ Even Hub 外掛（iPhone WebView）
                          ├─ 列表／讀取／確認後送出
                          └─ G2 麥克風 → 本機 ASR → 繁中確認
```

日常：家中電腦可關機。電腦只用於初次建置與 `.ehpk` 打包。

---

## 強制條件對照

| 條件 | A | B′ | C |
|---|---|---|---|
| 額外月費 NT$0 | — | 需嚴格卡控主機額度 | 同左 |
| 不用 Chesly Plus | ✓ | ✓ | ✓ |
| 不用付費 AI API | ✓ | ✓ | ✓ |
| 不用付費 VPS | — | 僅 Always Free／同等 | 同左 |
| 不用到期轉付費試用 | — | Oracle 註冊需卡，Always Free 本身可長期 $0（需配額／告警） | 同左 |
| 家中電腦不必常開 | ✗（若走 Desktop API） | ✓（Server 在雲端） | ✓ |
| 不依賴家中 Wi‑Fi／NAS | ✗ 若本機橋 | ✓ | ✓ |
| 4G／5G／異地 Wi‑Fi | ✗ 無合法本機 LINE API | ✓（雲端 API） | ✓ |
| 日常僅 G2 + iPhone | ✗ | ✓（外掛 + 手機網） | ✓ |
| 鎖屏口袋可用 | 未知／高風險 | 需真機測 | 同左 |
| 個人 LINE 非 Bot | ✗ 官方僅 Bot | ✓ Beeper 副裝置 | ✓ bridge 副裝置 |
| 電腦僅初次建置 | ✗ | ✓ | ✓ |

---

## 方案 A：iPhone 本機獨立運作

### 官方事實

1. **LINE Messaging API** 僅服務 **LINE Official Account／Bot**，流程是使用者加官方帳號後由 bot server webhook 回覆。來源：[Messaging API overview](https://developers.line.biz/en/docs/messaging-api/overview/)。**不符合「必須用原本個人帳號」**。
2. **LINE SDK for iOS** 提供 Login／Social／OpenID 個人資料，**不提供**好友聊天室列表、讀私人訊息、以個人身分送訊。來源：[line-sdk-ios-swift](https://github.com/line/line-sdk-ios-swift)。
3. **Even Hub** 外掛跑在 Even App 的 **WKWebView**；眼鏡無應用邏輯，僅顯示與輸入。來源：[Even Hub Overview](https://hub.evenrealities.com/docs/get-started/overview)。SDK **無** LINE 個人連線 API。
4. 需求禁止擷取其他 App 憑證、繞過付費、未授權取得聊天資料 → 排除以逆向協定／修改版 LINE App 作為交付路徑。

### 鎖屏／背景（Even Hub）

官方 [Background & Lifecycle](https://hub.evenrealities.com/docs/build/background-lifecycle)（2026-11-28）：

- iOS：**不要假設** JS、timer、連線在背景／鎖屏後仍運作。
- WebSocket、`audioControl` 收音可能中斷，需在前景恢復時重連／重開。
- Beta 鎖屏檢查：鎖 5 分鐘後重開，驗證狀態與資源恢復——**不是**保證鎖屏期間持續收音與辨識。

社群實測（[necobit/g2-research](https://github.com/necobit/g2-research)、[maticsh Even G2 skill](https://www.skillsdirectory.com/skills/maticsh-even-g2)）指出鎖屏時 timer 被節流、AudioContext 可被中斷；私人 Beta／`.ehpk` 比 QR 預覽較適合日常，但 **30 分鐘／隔夜仍屬真機未知**。

### 裁決

**方案 A 不可作為授權合規的完整架構。**  
即使語音全在本機，**個人 LINE 收發仍無官方入口**。

---

## 方案 B：Beeper Server／Desktop API

### 官方與原始碼事實

| 項目 | 證據 |
|---|---|
| Developer 入口 | [developers.beeper.com](https://developers.beeper.com/) |
| Desktop API 含 LINE、可 list／send | [Desktop API](https://developers.beeper.com/desktop-api/)、[API Reference](https://developers.beeper.com/desktop-api-reference/)：`GET /v1/chats`、`GET /v1/chats/{id}/messages`、`POST /v1/chats/{id}/messages` |
| Desktop API 限制 | **必須 Beeper Desktop 在跑**；預設僅本機。[Desktop API limitations](https://developers.beeper.com/desktop-api/) |
| 遠端暴露 Desktop | 需 Remote Access + 隧道；**Desktop 仍須開著**。[Remote Access](https://developers.beeper.com/desktop-api/advanced/remote-access/) → **違反「家中電腦不必常開」** |
| Headless Server | [beeper/cli](https://github.com/beeper/cli)：`beeper setup --server --install`；無瀏覽器可用 email code；可 `targets enable server` |
| Server 暴露同一 Client API | CLI README：連到 Desktop **或** Server；`api get/post`、chats／messages／send |
| LINE 連線方式 | [LINE Getting Started](https://help.beeper.com/chat-networks/line-getting-started-guide)：以 **副裝置** QR／email 連線；Beeper iOS／Android／Desktop 皆可完成初次連結 |
| Beeper Free | FAQ／訂閱說明：**Free 含 1 個 LINE**；LINE 屬 **Beeper Cloud**（非 On-Device）。[Beeper FAQ](https://www.beeper.com/faq)、Plus FAQ（Cloud-only 網路含 Line） |
| 自架 LINE bridge | [beeper/line](https://github.com/beeper/line)：Matrix bridge；以 Chrome Extension 身分登入；與 LINE Chrome Extension **互斥** |
| 社群 Docker Server | [beeper-server-docker](https://github.com/aorizondo/beeper-server-docker)：Server 看得到帳號內 **雲端橋** 帳號；**需求 x86_64**；約 0.5–1 GB RAM |

### B 的關鍵修正（B′）

1. **淘汰「家中 Desktop + Cloudflare Quick Tunnel」**：違反常開電腦條件。  
2. **採用 Beeper Server 常駐在免費雲端**：初次用 Beeper **手機 App** 把個人 LINE 連到 Beeper Free（雲端橋）；Server 登入同一 Beeper 帳號後即可透過 Client API 讀寫。  
3. **不必自架 sh-line**（除非 Cloud LINE 不可用）；自架 bridge 屬方案 C／B 進階。

### 免費主機現實（2026-12 查核）

| 主機 | 長期 $0？ | 常駐？ | 風險 |
|---|---|---|---|
| **Oracle Always Free** | Always Free 資源標示終身免費（[官方](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm)） | 是 | 註冊需信用卡；Ampere 額度縮為 **2 OCPU／12 GB**；**7 日 CPU+網路+記憶體皆 <20% 可能回收**；常出現 out of capacity |
| Render／Railway Free | 有免費額 | **會休眠** | 不適合需維持 LINE／Beeper 連線的長駐程序 |
| Fly.io Free | 有額度／需卡 | 可設常駐但超額易轉 PAYG | **超額自動計費風險高** → 本專案預設拒絕 |
| 短期試用 VPS | 否 | — | **禁止** |

**預設主機候選：** Oracle Always Free（Ampere 優先；若僅有 AMD micro 1 GB，需實測 Server 能否穩定）。  
**硬性規則：** 配額告警、禁用自動升級付費；額度不足 → **停止並提示**，不自動加購。

### CPU 架構

- 社群 `beeper-server-docker` 寫死 **x86_64**。  
- Beeper **Desktop** 有官方 Linux **arm64** AppImage（nixpkgs／下載 API）。  
- **Beeper Server arm64 二進位是否與 Desktop 同發佈通道：需在選定主機上用 `beeper install server` 實測**（Phase 1 主機煙測項）。若僅 x86，改用 Always Free AMD micro 或自編譯／官方 arm server（若有）。

### 裁決

**B′ 是唯一同時滿足「個人 LINE + 免常開電腦 + 有文件化 API」的路徑。**  
剩餘風險集中在：免費主機取得／回收、Server 架構相容、鎖屏、以及 Beeper／LINE 服務條款下的自動化用量。

---

## 方案 C：免費雲端 LINE–Matrix Bridge

### 組成

- Matrix homeserver（Synapse／Conduit 等）+ [beeper/line](https://github.com/beeper/line) + 輕量 HTTPS 閘道 + 持久化儲存。  
- 或以 Beeper 帳號 + `bbctl` 跑 `sh-line`（自架 bridge 帳號不計入 Beeper 帳號上限——社群文件轉述 Beeper 政策，正式條款仍以 Beeper 為準）。

### 優點／缺點

- **優點：** 不依賴 Beeper Desktop；登入可 QR／email；功能清單含文字收發、群組。  
- **缺點：** 維運重（DB、註冊、升級）；2026-02 登入／E2EE key 變更需重登；與 LINE Chrome Extension **工作階段互斥**；同樣需要 Always Free 級主機；閘道安全責任更大。

### 裁決

**僅在 B′ 的 Beeper Cloud LINE + Server 路徑失敗時啟用。**

---

## 語音：沿用與修正

既有 **G2 Free Translate**（`projects/g2-free-translate/`）實作為：

- Hub 外掛收音 → **Windows LAN** faster-whisper（非 Transformers.js）  
- 明確依賴同 Wi‑Fi → **違反本專案強制條件**

本專案語音目標：

| 項目 | 目標 | 風險證據 |
|---|---|---|
| G2 PCM 收音 | 沿用 `audioControl(Glasses)` | 鎖屏可能中斷（官方 lifecycle） |
| Whisper Base ONNX q8 + Transformers.js | iPhone 本機 | iOS WebKit 上 Whisper／ONNX **已知崩潰／記憶體上限**（Hugging Face issues、Safari／iPhone 實測報導）；**必須真機驗證** |
| OpenCC 臺灣繁體 | 本機轉換 | 可行（純 JS） |
| 付費 ASR（Gemini／OpenAI／Soniox） | **禁止** | — |

若 Transformers.js 在 Even Hub WKWebView 無法穩定：免費備援候選為 **Web Speech API／系統語音辨識**（仍須真機確認 WebView 權限與離線行為），不得改付費雲端 ASR。

---

## 需要真機／帳號才能驗證的項目

1. Beeper Free 連結個人 LINE 後，**收件者看到的發送者是否為個人帳號**（非 Bot）。  
2. Beeper Server 在選定 Always Free 主機上的安裝、重開機後登入持久化、跨日。  
3. Even Hub 外掛經行動網路呼叫遠端 Client API（whitelist／HTTPS）。  
4. 鎖屏 **30s／5m／30m／隔夜**：收音、Whisper、網路請求、重連。  
5. 防重複傳送（網路切換重試）。  
6. Whisper Base q8 在 iPhone 14 Pro Max Even Hub WebView 是否可完成短句國語辨識。

---

## 反例與可否證測試（L3）

| 假設 | 最快反證 |
|---|---|
| 「Even Hub 可直接連個人 LINE」 | 在 SDK／官方文件找不到任何 personal chat API；用 Messaging API 送出的訊息發送者必為官方帳號 |
| 「Desktop API 遠端即可免電腦」 | 官方寫明 API 跑在 Desktop 內且 Desktop 須執行中 |
| 「Render Free 可當 LINE 橋」 | 無流量 15 分鐘休眠 → Beeper／bridge 連線中斷 |
| 「Whisper base 一定能在 iPhone WebView 跑」 | 載入 q8 後短音訊推論；若 WebContent jetsam／無限重載即失敗 |

---

## Phase 0 → Phase 1 交接

- **採納：** B′（Beeper Free Cloud LINE + 免費雲端 Beeper Server + Hub 外掛）。  
- **不採納：** A；家中 Desktop 常開；LINE Bot；付費／易自動扣款主機。  
- **備援：** C（自架 line bridge）。  
- **下一步：** 使用者同意 Oracle Always Free（或同等 NT$0 常駐）與 Beeper／LINE 副裝置授權後，執行 `docs/phase1-verification.md`（真實讀一則、確認後送一則）。  
- **本環境無法代勞：** 使用者 LINE 登入、Beeper 裝置驗證、收件端人工確認、G2／鎖屏實測。
