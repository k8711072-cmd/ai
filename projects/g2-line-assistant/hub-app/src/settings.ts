export type Settings = {
  /** Beeper Server Client API base, e.g. https://beeper.example.com */
  baseUrl: string
  /** Bearer token — stored only in host localStorage; never commit. */
  accessToken: string
}

const KEY = 'g2-line-assistant-settings'

const DEFAULTS: Settings = {
  baseUrl: '',
  accessToken: '',
}

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return { ...DEFAULTS }
    const parsed = JSON.parse(raw) as Partial<Settings>
    return {
      baseUrl: parsed.baseUrl?.trim() || '',
      accessToken: parsed.accessToken?.trim() || '',
    }
  } catch {
    return { ...DEFAULTS }
  }
}

export function saveSettings(settings: Settings): void {
  localStorage.setItem(
    KEY,
    JSON.stringify({
      baseUrl: settings.baseUrl.trim().replace(/\/$/, ''),
      accessToken: settings.accessToken.trim(),
    }),
  )
}

export function settingsReady(s: Settings): boolean {
  return Boolean(s.baseUrl && s.accessToken)
}
