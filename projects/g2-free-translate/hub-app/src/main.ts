import {
  AudioInputSource,
  OsEventTypeList,
  waitForEvenAppBridge,
} from '@evenrealities/even_hub_sdk'
import { LocalServerClient, type ServerFinal, type ServerMessage } from './client'
import { createMainPage, scheduleCaption } from './display'
import { loadSettings, saveSettings, type Mode } from './settings'
import { isTtsUnlocked, speakText, unlockTts } from './tts'
import { mountSettingsUi } from './ui'

const settings = loadSettings()
let mode: Mode = 'listen'
let micOn = false
let playing = false

const ui = mountSettingsUi({
  initialUrl: settings.serverUrl,
  initialTarget: settings.speakTarget,
  onSave: (url, target) => {
    saveSettings({ serverUrl: url, speakTarget: target })
    client.setSpeakTarget(target)
    client.connect(url, mode, target)
    renderShell(`已儲存\n模式: ${modeLabel()}\n短按切換 Listen/Speak`)
  },
  onUnlockAudio: () => {
    unlockTts()
    ui.setStatus(isTtsUnlocked() ? '播音已解鎖' : '播音解鎖失敗')
  },
})

const bridge = await waitForEvenAppBridge()

function modeLabel(): string {
  return mode === 'listen' ? 'Listen 聽譯字幕' : 'Speak 我說→手機播音'
}

function renderShell(extra = ''): void {
  const head = mode === 'listen' ? 'LISTEN' : 'SPEAK'
  const body = extra || (mode === 'listen' ? '等待對方說話…' : '請說話，停頓後自動翻譯播放')
  scheduleCaption(bridge, `${head}\n${body}\n\n短按切換 · 雙擊退出`)
}

const created = await createMainPage(
  bridge,
  `LISTEN\n等待對方說話…\n\n短按切換 Speak\n雙擊退出`,
)
if (created !== 0) {
  ui.setStatus(`createStartUpPageContainer failed: ${created}`)
}

const client = new LocalServerClient({
  onStatus: (s) => ui.setStatus(`${modeLabel()}\n${s}`),
  onMessage: (msg) => void onServerMessage(msg),
})

client.connect(settings.serverUrl, mode, settings.speakTarget)

async function setMic(on: boolean): Promise<void> {
  micOn = on
  await bridge.audioControl(on, AudioInputSource.Glasses)
}

async function enterListen(): Promise<void> {
  mode = 'listen'
  playing = false
  client.setMode('listen')
  await setMic(true)
  renderShell()
  ui.setStatus('Listen：字幕模式')
}

async function enterSpeak(): Promise<void> {
  mode = 'speak'
  client.setMode('speak')
  await setMic(true)
  renderShell()
  ui.setStatus('Speak：說完停頓，手機會播翻譯')
}

async function toggleMode(): Promise<void> {
  if (playing) return
  if (mode === 'listen') await enterSpeak()
  else await enterListen()
}

async function onServerMessage(msg: ServerMessage): Promise<void> {
  if (msg.type === 'partial') {
    scheduleCaption(bridge, `${mode === 'listen' ? 'LISTEN' : 'SPEAK'}\n${msg.text}`)
    return
  }
  if (msg.type === 'error') {
    ui.setStatus(`伺服器錯誤: ${msg.message}`)
    return
  }
  if (msg.type === 'final') {
    await handleFinal(msg)
  }
}

async function handleFinal(msg: ServerFinal): Promise<void> {
  if (mode === 'listen') {
    const note = msg.degraded ? '\n(降級字幕)' : ''
    scheduleCaption(bridge, `LISTEN\n${msg.caption_zh}${note}`)
    ui.setStatus(`聽譯完成 [${msg.source_lang}]`)
    return
  }

  // Speak: show source on glasses, play translation on phone.
  scheduleCaption(bridge, `SPEAK\n你說: ${msg.source_text}\n播放中…`)
  if (!msg.tts_text) {
    ui.setStatus('沒有可播放的翻譯')
    return
  }
  playing = true
  await setMic(false)
  try {
    if (!isTtsUnlocked()) unlockTts()
    await speakText(msg.tts_text, msg.tts_lang || 'en')
    ui.setStatus(`已播放 (${msg.tts_lang}): ${msg.tts_text}`)
  } catch (err) {
    ui.setStatus(`播音失敗: ${(err as Error).message}（請先點「解鎖手機播音」）`)
  } finally {
    playing = false
    await setMic(true)
    renderShell('可繼續說話')
  }
}

function eventTypeOf(envelope?: { eventType?: OsEventTypeList }): OsEventTypeList | null {
  if (!envelope) return null
  return envelope.eventType ?? OsEventTypeList.CLICK_EVENT
}

let cleaned = false
function cleanup(): void {
  if (cleaned) return
  cleaned = true
  void bridge.audioControl(false)
  client.close()
  unsubscribe()
}

const unsubscribe = bridge.onEvenHubEvent((event) => {
  const pcm = event.audioEvent?.audioPcm
  if (pcm && micOn && !playing) {
    client.sendPcm(pcm)
  }

  const sysType = eventTypeOf(event.sysEvent)
  const textType = eventTypeOf(event.textEvent)

  if (sysType === OsEventTypeList.DOUBLE_CLICK_EVENT || textType === OsEventTypeList.DOUBLE_CLICK_EVENT) {
    bridge.shutDownPageContainer(1)
    return
  }

  if (sysType === OsEventTypeList.CLICK_EVENT || textType === OsEventTypeList.CLICK_EVENT) {
    void toggleMode()
    return
  }

  if (sysType === OsEventTypeList.SYSTEM_EXIT_EVENT || sysType === OsEventTypeList.ABNORMAL_EXIT_EVENT) {
    cleanup()
  }
})

window.addEventListener('beforeunload', cleanup)
await setMic(true)
ui.setStatus('已啟動 Listen。請確認本機伺服器與 Wi‑Fi。')
