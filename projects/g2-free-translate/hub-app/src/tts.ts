/** iOS / WebView system TTS. Requires one user gesture to unlock. */

let unlocked = false

export function unlockTts(): void {
  try {
    const u = new SpeechSynthesisUtterance(' ')
    u.volume = 0
    speechSynthesis.speak(u)
    speechSynthesis.cancel()
    unlocked = true
  } catch {
    unlocked = false
  }
}

export function isTtsUnlocked(): boolean {
  return unlocked
}

export function speakText(text: string, lang: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (!text.trim()) {
      resolve()
      return
    }
    if (!('speechSynthesis' in window)) {
      reject(new Error('speechSynthesis not available'))
      return
    }
    speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = mapLang(lang)
    u.onend = () => resolve()
    u.onerror = () => reject(new Error('TTS error'))
    speechSynthesis.speak(u)
  })
}

function mapLang(code: string): string {
  switch (code) {
    case 'hi':
      return 'hi-IN'
    case 'vi':
      return 'vi-VN'
    case 'th':
      return 'th-TH'
    case 'zh':
    case 'zh-tw':
      return 'zh-TW'
    default:
      return 'en-US'
  }
}
