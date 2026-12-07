# 可複製給 GPT 的提示

## 短版（Oracle + Beeper Server）

```
請用繁體中文當逐步教練。我要在 Oracle Cloud Always Free 上安裝 Beeper Server（headless），讓 Beeper Free 已連結的個人 LINE 可經 Client API 讀寫。額外月費必須 NT$0。

硬限制：
- 不要叫我開付費 VPS、Chesly Plus、付費 AI、LINE Bot
- 不要用 Render/Railway 當長駐（會休眠）
- 不要建議超額會自動轉付費的方案
- Oracle 只用 Always Free；創不了機器就停，不要開付費 shape
- Ampere 是 aarch64：優先 beeper CLI `setup --server --install`，不要假設只有 x86 docker

請每次只給一步，等我回「完成」再下一步。
先從：Oracle 註冊後如何設預算告警，再建立一台 Always Free Ubuntu，並 SSH 進去。

參考：
https://github.com/beeper/cli
https://github.com/beeper/cli/blob/main/packages/cli/docs/setup.md
https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm
https://help.beeper.com/chat-networks/line-getting-started-guide
```

## 長版（含 Beeper LINE + Phase 1 驗證）

見對話中先前提供的完整提示；或專案根需求 + `phase1-host-setup.md` + `phase1-verification.md`。
