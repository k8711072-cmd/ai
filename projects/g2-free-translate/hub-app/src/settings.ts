export type SpeakTarget = 'en' | 'hi' | 'vi' | 'th'
export type Mode = 'listen' | 'speak'

export type Settings = {
  serverUrl: string
  speakTarget: SpeakTarget
}

const KEY = 'g2-free-translate-settings'

const DEFAULTS: Settings = {
  serverUrl: 'ws://127.0.0.1:8765',
  speakTarget: 'en',
}

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return { ...DEFAULTS }
    const parsed = JSON.parse(raw) as Partial<Settings>
    return {
      serverUrl: parsed.serverUrl?.trim() || DEFAULTS.serverUrl,
      speakTarget: (parsed.speakTarget as SpeakTarget) || DEFAULTS.speakTarget,
    }
  } catch {
    return { ...DEFAULTS }
  }
}

export function saveSettings(settings: Settings): void {
  localStorage.setItem(KEY, JSON.stringify(settings))
}
