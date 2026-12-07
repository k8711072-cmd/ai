import { OsEventTypeList, waitForEvenAppBridge } from '@evenrealities/even_hub_sdk'
import { BeeperClient, hasLineAccount, normalizeAccounts } from './beeper'
import { createMainPage, scheduleCaption } from './display'
import { loadSettings, saveSettings, settingsReady } from './settings'
import { mountSettingsUi } from './ui'

/**
 * Phase 0/1 scaffold:
 * - Glasses shell + temple click feedback (reuse translate patterns)
 * - Real Beeper probe only (no mock rooms)
 * Full chat UI / Whisper land in later phases after Phase 1 passes.
 */

const settings = loadSettings()
const client = new BeeperClient(settings.baseUrl, settings.accessToken)

const ui = mountSettingsUi({
  initialBaseUrl: settings.baseUrl,
  initialToken: settings.accessToken,
  onSave: (baseUrl, token) => {
    saveSettings({ baseUrl, accessToken: token })
    client.setEndpoint(baseUrl, token)
    ui.setStatus('已儲存（token 僅存本機）')
    void probe()
  },
  onProbe: () => void probe(),
})

const bridge = await waitForEvenAppBridge()

const shell =
  'G2 LINE\nPhase 0/1\n\n請在手機設定 Beeper Server\n短按：重新探測\n雙擊：系統退出'
const created = await createMainPage(bridge, shell)
if (created !== 0) {
  ui.setStatus(`createStartUpPageContainer failed: ${created}`)
}

async function probe(): Promise<void> {
  if (!client.ready() || !settingsReady(loadSettings())) {
    const msg = '尚未設定 BASE_URL / TOKEN\n無法使用假資料通過 Phase 1'
    ui.setStatus(msg)
    scheduleCaption(bridge, `G2 LINE\n${msg}`)
    return
  }
  ui.setStatus('探測 Beeper…')
  scheduleCaption(bridge, 'G2 LINE\n探測中…')
  try {
    await client.info()
    const accounts = normalizeAccounts(await client.accounts())
    const lineOk = hasLineAccount(accounts)
    const chatsPayload = await client.chats()
    const chats = Array.isArray(chatsPayload)
      ? chatsPayload
      : chatsPayload.items || chatsPayload.data || []
    const summary = lineOk
      ? `LINE OK\n帳號 ${accounts.length}\n聊天室 ${chats.length}\n\nPhase1 請用 scripts 送測`
      : `已連線但無 LINE\n請先在 Beeper Free 連結`
    ui.setStatus(summary.replace(/\n/g, ' | '))
    scheduleCaption(bridge, `G2 LINE\n${summary}`)
  } catch (e) {
    const err = e instanceof Error ? e.message : String(e)
    ui.setStatus(`探測失敗: ${err}`)
    scheduleCaption(bridge, `G2 LINE\n失敗\n${err.slice(0, 160)}`)
  }
}

function eventTypeOf(envelope?: { eventType?: OsEventTypeList }): OsEventTypeList | null {
  if (!envelope) return null
  return envelope.eventType ?? OsEventTypeList.CLICK_EVENT
}

bridge.onEvenHubEvent((event) => {
  const sysType = eventTypeOf(event.sysEvent)
  const textType = eventTypeOf(event.textEvent)

  if (sysType === OsEventTypeList.DOUBLE_CLICK_EVENT || textType === OsEventTypeList.DOUBLE_CLICK_EVENT) {
    void bridge.shutDownPageContainer(1)
    return
  }

  if (sysType === OsEventTypeList.CLICK_EVENT || textType === OsEventTypeList.CLICK_EVENT) {
    void probe()
  }
})

void probe()
