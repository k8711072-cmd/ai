/**
 * Minimal Beeper Client API helper for Phase 1+ scaffolding.
 * Intentionally has no mock fallback — empty credentials fail loudly.
 */

export type BeeperAccount = Record<string, unknown>
export type BeeperChat = {
  id?: string
  chatID?: string
  title?: string
  name?: string
  [k: string]: unknown
}
export type BeeperMessage = Record<string, unknown>

export class BeeperClient {
  constructor(
    private baseUrl: string,
    private token: string,
  ) {
    this.baseUrl = baseUrl.replace(/\/$/, '')
  }

  setEndpoint(baseUrl: string, token: string): void {
    this.baseUrl = baseUrl.replace(/\/$/, '')
    this.token = token
  }

  ready(): boolean {
    return Boolean(this.baseUrl && this.token)
  }

  private async api<T>(path: string, init?: RequestInit): Promise<T> {
    if (!this.ready()) {
      throw new Error('Beeper endpoint not configured')
    }
    const res = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${this.token}`,
        Accept: 'application/json',
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        ...(init?.headers || {}),
      },
    })
    const text = await res.text()
    let data: unknown = null
    try {
      data = text ? JSON.parse(text) : null
    } catch {
      data = { raw: text }
    }
    if (!res.ok) {
      throw new Error(`Beeper HTTP ${res.status}: ${text.slice(0, 200)}`)
    }
    return data as T
  }

  info(): Promise<unknown> {
    return this.api('/v1/info')
  }

  accounts(): Promise<BeeperAccount[] | { accounts?: BeeperAccount[]; data?: BeeperAccount[] }> {
    return this.api('/v1/accounts')
  }

  chats(): Promise<BeeperChat[] | { items?: BeeperChat[]; data?: BeeperChat[] }> {
    return this.api('/v1/chats')
  }

  messages(
    chatId: string,
  ): Promise<BeeperMessage[] | { messages?: BeeperMessage[]; items?: BeeperMessage[] }> {
    return this.api(`/v1/chats/${encodeURIComponent(chatId)}/messages`)
  }

  sendText(chatId: string, text: string, idempotencyKey: string): Promise<unknown> {
    return this.api(`/v1/chats/${encodeURIComponent(chatId)}/messages`, {
      method: 'POST',
      body: JSON.stringify({ text, idempotencyKey }),
    })
  }
}

export function normalizeAccounts(
  payload: BeeperAccount[] | { accounts?: BeeperAccount[]; data?: BeeperAccount[] },
): BeeperAccount[] {
  if (Array.isArray(payload)) return payload
  return payload.accounts || payload.data || []
}

/** Match LINE by network/bridge/id fields only — never full-JSON substring (avoids "Caroline"/"online"). */
export function isLineAccount(account: BeeperAccount): boolean {
  const fields = [
    account.network,
    account.networkID,
    account.networkId,
    account.networkName,
    account.bridge,
    account.bridgeID,
    account.bridgeId,
    account.bridgeType,
    account.type,
    account.protocol,
    account.id,
    account.accountID,
    account.accountId,
  ]
  return fields.some((v) => {
    if (v == null) return false
    const s = String(v).toLowerCase()
    if (s === 'line' || s === 'sh-line') return true
    if (s.startsWith('line:') || s.startsWith('line_') || s.startsWith('line-')) return true
    if (s.includes('bridgev2/line') || s.includes('/line/') || s.endsWith('/line')) return true
    return /(?:^|[/:_-])line(?:$|[/:_-])/.test(s)
  })
}

export function hasLineAccount(accounts: BeeperAccount[]): boolean {
  return accounts.some(isLineAccount)
}
