import type { Mode, SpeakTarget } from './settings'

export type ServerFinal = {
  type: 'final'
  source_text: string
  source_lang: string
  caption_zh: string
  tts_text: string
  tts_lang: string
  degraded?: boolean
}

export type ServerMessage =
  | { type: 'ready'; modes?: string[]; speak_targets?: string[] }
  | { type: 'config_ack'; mode: string; speak_target: string }
  | { type: 'partial'; text: string; lang?: string }
  | ServerFinal
  | { type: 'error'; message: string }
  | { type: 'pong' }

type Handlers = {
  onMessage: (msg: ServerMessage) => void
  onStatus: (status: string) => void
}

export class LocalServerClient {
  private ws: WebSocket | null = null
  private url = ''
  private mode: Mode = 'listen'
  private speakTarget: SpeakTarget = 'en'
  private handlers: Handlers
  private reconnectTimer: number | null = null

  constructor(handlers: Handlers) {
    this.handlers = handlers
  }

  connect(url: string, mode: Mode, speakTarget: SpeakTarget): void {
    this.url = url
    this.mode = mode
    this.speakTarget = speakTarget
    this.close()
    this.handlers.onStatus(`連線中 ${url}`)
    const ws = new WebSocket(url)
    this.ws = ws
    ws.binaryType = 'arraybuffer'
    ws.onopen = () => {
      this.handlers.onStatus('已連線本機伺服器')
      this.sendConfig()
    }
    ws.onclose = () => {
      this.handlers.onStatus('連線中斷，3 秒後重試…')
      this.scheduleReconnect()
    }
    ws.onerror = () => {
      this.handlers.onStatus('WebSocket 錯誤（檢查 Wi‑Fi／whitelist／伺服器）')
    }
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(String(ev.data)) as ServerMessage
        this.handlers.onMessage(msg)
      } catch {
        this.handlers.onStatus('無法解析伺服器訊息')
      }
    }
  }

  setMode(mode: Mode): void {
    this.mode = mode
    this.sendConfig()
  }

  setSpeakTarget(speakTarget: SpeakTarget): void {
    this.speakTarget = speakTarget
    this.sendConfig()
  }

  sendPcm(pcm: Uint8Array): void {
    const ws = this.ws
    if (!ws || ws.readyState !== WebSocket.OPEN) return
    // Prefer binary frames (lower overhead than base64 JSON).
    ws.send(pcm)
  }

  flush(): void {
    this.sendJson({ type: 'flush' })
  }

  close(): void {
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
    if (this.ws) {
      this.ws.onclose = null
      this.ws.close()
      this.ws = null
    }
  }

  private sendConfig(): void {
    this.sendJson({ type: 'config', mode: this.mode, speak_target: this.speakTarget })
  }

  private sendJson(obj: unknown): void {
    const ws = this.ws
    if (!ws || ws.readyState !== WebSocket.OPEN) return
    ws.send(JSON.stringify(obj))
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer !== null) return
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null
      if (this.url) this.connect(this.url, this.mode, this.speakTarget)
    }, 3000)
  }
}
