import type { SpeakTarget } from './settings'

export function mountSettingsUi(opts: {
  initialUrl: string
  initialTarget: SpeakTarget
  onSave: (url: string, target: SpeakTarget) => void
  onUnlockAudio: () => void
}): { setStatus: (text: string) => void } {
  const urlEl = document.getElementById('serverUrl') as HTMLInputElement
  const targetEl = document.getElementById('speakTarget') as HTMLSelectElement
  const saveBtn = document.getElementById('saveBtn') as HTMLButtonElement
  const unlockBtn = document.getElementById('unlockAudioBtn') as HTMLButtonElement
  const statusEl = document.getElementById('status') as HTMLDivElement

  urlEl.value = opts.initialUrl
  targetEl.value = opts.initialTarget

  saveBtn.addEventListener('click', () => {
    opts.onSave(urlEl.value.trim(), targetEl.value as SpeakTarget)
  })
  unlockBtn.addEventListener('click', () => opts.onUnlockAudio())

  return {
    setStatus(text: string) {
      statusEl.textContent = text
    },
  }
}
