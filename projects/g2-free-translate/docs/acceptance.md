# 驗收清單（MVP）

## 自動（CI／開發機）

- [ ] `cd local-server && pip install -r requirements.txt && pytest -q`
- [ ] `cd hub-app && npm install && npm run typecheck`

## 有 G2 實機

1. Windows 啟動 `python -m server --host 0.0.0.0 --port 8765 --model small --no-nllb`
2. `npm run dev` + Even App 掃 QR
3. 設定頁填 `ws://<LAN-IP>:8765`，打包前執行 `node scripts/add-lan-whitelist.mjs ws://<LAN-IP>:8765`
4. Listen：對方說英文，眼鏡出現字幕（無 NLLB 時為原文+EN 降級）
5. 短按進 Speak：說國語，點「解鎖手機播音」後自動播英文
6. 播音期間字幕顯示「播放中」，不應把自己喇叭聲再翻一次

## 非目標（本版不驗收）

- 鎖定螢幕／口袋長時運作
- 台語高準確度
- 付費雲端低延遲
