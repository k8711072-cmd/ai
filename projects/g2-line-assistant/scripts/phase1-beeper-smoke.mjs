#!/usr/bin/env node
/**
 * Phase 1 Beeper Client API smoke — real HTTP only.
 * No mock chats. Exits non-zero when credentials or LINE account are missing.
 *
 * Usage:
 *   BEEPER_BASE_URL=https://host BEEPER_ACCESS_TOKEN=... \
 *     node scripts/phase1-beeper-smoke.mjs --dry-run
 *   ... node scripts/phase1-beeper-smoke.mjs --send
 */

import { writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, '..')

function usage(code = 1) {
  console.error(`Usage: phase1-beeper-smoke.mjs --dry-run | --send
Env:
  BEEPER_BASE_URL       Beeper Server base URL (required)
  BEEPER_ACCESS_TOKEN   Bearer token (required)
  PHASE1_CHAT_QUERY     chat title substring or chat id (required for --send; optional dry-run)
  PHASE1_SEND_TEXT      text to send on --send (required for --send)`)
  process.exit(code)
}

const args = new Set(process.argv.slice(2))
if (args.has('-h') || args.has('--help') || args.size === 0) usage(args.size === 0 ? 1 : 0)
const dryRun = args.has('--dry-run')
const doSend = args.has('--send')
if (dryRun === doSend) {
  console.error('Specify exactly one of --dry-run or --send')
  usage(1)
}

const base = (process.env.BEEPER_BASE_URL || '').replace(/\/$/, '')
const token = process.env.BEEPER_ACCESS_TOKEN || ''
const chatQuery = (process.env.PHASE1_CHAT_QUERY || '').trim()
const sendText = (process.env.PHASE1_SEND_TEXT || '').trim()

if (!base || !token) {
  console.error('FAIL: BEEPER_BASE_URL and BEEPER_ACCESS_TOKEN are required. Refusing mock mode.')
  process.exit(2)
}
if (doSend && (!chatQuery || !sendText)) {
  console.error('FAIL: --send requires PHASE1_CHAT_QUERY and PHASE1_SEND_TEXT')
  process.exit(2)
}

async function api(path, { method = 'GET', body } = {}) {
  const url = `${base}${path}`
  const res = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await res.text()
  let data
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = { raw: text }
  }
  if (!res.ok) {
    const err = new Error(`HTTP ${res.status} ${method} ${path}`)
    err.detail = data
    throw err
  }
  return data
}

function pushAccountToken(out, value, depth = 0) {
  if (value == null || depth > 3) return
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    out.push(String(value).toLowerCase())
    return
  }
  if (Array.isArray(value)) {
    for (const item of value) pushAccountToken(out, item, depth + 1)
    return
  }
  if (typeof value === 'object') {
    for (const key of ['id', 'type', 'provider', 'network', 'name', 'bridgeType', 'protocol']) {
      if (key in value) pushAccountToken(out, value[key], depth + 1)
    }
  }
}

function accountIdentityTokens(account) {
  const out = []
  if (!account || typeof account !== 'object') return out
  for (const key of [
    'network',
    'networkID',
    'networkId',
    'networkName',
    'bridge',
    'bridgeID',
    'bridgeId',
    'bridgeType',
    'type',
    'protocol',
    'id',
    'accountID',
    'accountId',
  ]) {
    pushAccountToken(out, account[key])
  }
  return out
}

function tokenLooksLikeLine(s) {
  if (s === 'line' || s === 'sh-line') return true
  if (
    s.startsWith('line:') ||
    s.startsWith('line_') ||
    s.startsWith('line-') ||
    s.startsWith('line.')
  ) {
    return true
  }
  if (s.includes('bridgev2/line') || s.includes('/line/') || s.endsWith('/line')) return true
  // Allow dotted ids like line.user; do not match arbitrary JSON (Caroline/online).
  return /(?:^|[/:_.-])line(?:$|[/:_.-])/.test(s)
}

/** Match LINE by network/bridge/id tokens only — never full-JSON substring. */
function looksLikeLine(account) {
  return accountIdentityTokens(account).some(tokenLooksLikeLine)
}

function chatListFrom(payload) {
  return Array.isArray(payload) ? payload : payload?.items || payload?.data || payload?.chats || []
}

function chatIdsOf(chat) {
  return [chat?.id, chat?.chatID, chat?.chatId, chat?.localChatID, chat?.localChatId]
    .filter((v) => v != null && String(v).length > 0)
    .map(String)
}

function chatIdOf(chat) {
  return chatIdsOf(chat)[0]
}

function peopleListFrom(value) {
  if (Array.isArray(value)) return value
  if (value && typeof value === 'object') {
    if (Array.isArray(value.items)) return value.items
    if (Array.isArray(value.data)) return value.data
    if (Array.isArray(value.participants)) return value.participants
  }
  return []
}

function chatMatchBlob(chat) {
  const parts = [chat?.title, chat?.name, chat?.displayName]
  const people = [
    ...peopleListFrom(chat?.participants),
    ...peopleListFrom(chat?.members),
    ...peopleListFrom(chat?.people),
  ]
  for (const p of people) {
    if (typeof p === 'string' || typeof p === 'number') parts.push(p)
    else if (p && typeof p === 'object') {
      parts.push(p.name, p.displayName, p.fullName, p.id)
    }
  }
  return parts
    .filter((v) => v != null && String(v).length > 0)
    .map((v) => String(v).toLowerCase())
    .join('\n')
}

function pickChat(chats, query) {
  const list = chatListFrom(chats)
  if (!query) return { list, match: null }
  const exact = list.find((c) => chatIdsOf(c).includes(query))
  if (exact) return { list, match: exact }
  const q = query.toLowerCase()
  const matches = list.filter((c) => chatMatchBlob(c).includes(q))
  if (matches.length === 1) return { list, match: matches[0] }
  if (matches.length > 1) {
    return { list, match: null, error: `ambiguous chat query (${matches.length} matches)`, matches }
  }
  // Never accept a sole search row just because the API returned one hit.
  return { list, match: null, error: 'no chat matched PHASE1_CHAT_QUERY' }
}

async function resolveChat(query) {
  if (!query) {
    const listed = await api('/v1/chats')
    return pickChat(listed, null)
  }

  // 1) Direct fetch by local or canonical id. Beeper may return a different canonical id.
  try {
    const chat = await api(`/v1/chats/${encodeURIComponent(query)}`)
    if (chat && typeof chat === 'object' && chatIdOf(chat)) {
      return { list: [chat], match: chat }
    }
  } catch {
    // 404 / not an id — continue
  }

  // 2) Title/participant search. If search returns hits, never fall through to a looser inbox match.
  let searchList = null
  try {
    const searched = await api(`/v1/chats/search?query=${encodeURIComponent(query)}`)
    searchList = chatListFrom(searched)
  } catch {
    searchList = null
  }

  if (searchList && searchList.length > 0) {
    const fromSearch = pickChat(searchList, query)
    if (fromSearch.match || fromSearch.matches) return fromSearch
    return {
      list: searchList,
      match: null,
      error: `search returned ${searchList.length} hit(s) but none uniquely matched id/title/participants for PHASE1_CHAT_QUERY`,
      matches: searchList.slice(0, 10),
    }
  }

  // 3) Inbox list only when search was empty/unavailable
  const listed = await api('/v1/chats')
  return pickChat(listed, query)
}

async function main() {
  const report = {
    at: new Date().toISOString(),
    mode: dryRun ? 'dry-run' : 'send',
    baseUrlHost: (() => {
      try {
        return new URL(base).host
      } catch {
        return '(invalid BASE_URL)'
      }
    })(),
    steps: [],
  }

  let info
  try {
    info = await api('/v1/info')
    report.steps.push({ step: 'info', ok: true, sample: info })
  } catch (e) {
    report.steps.push({ step: 'info', ok: false, error: String(e.message), detail: e.detail })
    fail(report, 'Cannot reach Beeper Server /v1/info')
  }

  let accounts
  try {
    accounts = await api('/v1/accounts')
    report.steps.push({ step: 'accounts', ok: true, accounts })
  } catch (e) {
    report.steps.push({ step: 'accounts', ok: false, error: String(e.message), detail: e.detail })
    fail(report, 'GET /v1/accounts failed')
  }

  const accountList = Array.isArray(accounts) ? accounts : accounts?.accounts || accounts?.data || []
  const lineAccounts = accountList.filter(looksLikeLine)
  if (lineAccounts.length === 0) {
    report.steps.push({
      step: 'line-account',
      ok: false,
      error: 'No LINE account on this Beeper Server. Connect LINE in Beeper Free first.',
    })
    fail(report, 'LINE account missing')
  }
  report.steps.push({ step: 'line-account', ok: true, count: lineAccounts.length })

  let picked
  try {
    picked = await resolveChat(chatQuery)
    report.steps.push({
      step: 'chats',
      ok: !picked.error,
      total: picked.list.length,
      matchId: picked.match ? chatIdOf(picked.match) : null,
      matchTitle: picked.match?.title || picked.match?.name || null,
      error: picked.error || null,
      ambiguous: picked.matches?.map((c) => ({ id: chatIdOf(c), title: c.title || c.name })) || undefined,
    })
  } catch (e) {
    report.steps.push({ step: 'chats', ok: false, error: String(e.message), detail: e.detail })
    fail(report, 'GET chats failed')
  }
  if (picked.error) fail(report, picked.error)

  if (!picked.match) {
    report.steps.push({
      step: 'read-messages',
      ok: true,
      skipped: true,
      note: 'No PHASE1_CHAT_QUERY — listed chats only. Re-run with query to read/send.',
      chatSample: picked.list.slice(0, 10).map((c) => ({
        id: chatIdOf(c),
        title: c.title || c.name || null,
      })),
    })
    writeReport(report)
    console.log(JSON.stringify(report, null, 2))
    console.log('OK dry-run (accounts + chat list). Set PHASE1_CHAT_QUERY to read a room.')
    return
  }

  const cid = encodeURIComponent(String(chatIdOf(picked.match)))
  let messages
  try {
    messages = await api(`/v1/chats/${cid}/messages`)
    const list = Array.isArray(messages) ? messages : messages?.messages || messages?.items || messages?.data || []
    report.steps.push({
      step: 'read-messages',
      ok: true,
      count: list.length,
      latest: list.slice(0, 3).map(summarizeMessage),
    })
    if (list.length === 0) {
      report.steps.push({
        step: 'read-messages-nonempty',
        ok: false,
        error: 'Chat opened but message list empty — send a real LINE message into this room, then retry.',
      })
      fail(report, 'No messages to prove live sync')
    }
  } catch (e) {
    report.steps.push({ step: 'read-messages', ok: false, error: String(e.message), detail: e.detail })
    fail(report, 'GET messages failed')
  }

  if (dryRun) {
    writeReport(report)
    console.log(JSON.stringify(report, null, 2))
    console.log('OK dry-run. Review latest messages, then run --send with PHASE1_SEND_TEXT.')
    return
  }

  const idempotencyKey = `phase1-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  let sent
  try {
    sent = await api(`/v1/chats/${cid}/messages`, {
      method: 'POST',
      body: {
        text: sendText,
        idempotencyKey,
      },
    })
    report.steps.push({
      step: 'send',
      ok: true,
      idempotencyKey,
      result: summarizeSendResult(sent),
    })
  } catch (e) {
    report.steps.push({
      step: 'send',
      ok: false,
      idempotencyKey,
      error: String(e.message),
      detail: e.detail,
    })
    fail(report, 'POST message failed')
  }

  report.humanFollowUp = [
    'Ask the recipient to confirm the sender is your personal LINE account (not a bot/OA).',
    'Paste confirmation into phase1/RESULT.md — do not paste access tokens.',
    'Repeat dry-run with home PC offline and iPhone on cellular.',
  ]

  writeReport(report)
  console.log(JSON.stringify(report, null, 2))
  console.log('OK send API accepted. Awaiting human recipient confirmation.')
}

function summarizeMessage(m) {
  if (!m || typeof m !== 'object') return m
  return {
    id:
      m.id ||
      m.messageID ||
      m.messageId ||
      m.pendingMessageID ||
      m.pendingMessageId ||
      null,
    chatID: m.chatID || m.chatId || null,
    text: m.text || m.body || m.content?.text || null,
    sender: m.senderName || m.sender || m.author || null,
    timestamp: m.timestamp || m.createdAt || m.date || null,
  }
}

function summarizeSendResult(sent) {
  const summary = summarizeMessage(sent)
  if (summary && typeof summary === 'object' && (summary.id || summary.chatID || summary.text)) {
    return summary
  }
  if (sent && typeof sent === 'object') {
    return {
      id: null,
      chatID: sent.chatID || sent.chatId || null,
      pendingMessageID: sent.pendingMessageID || sent.pendingMessageId || null,
      rawKeys: Object.keys(sent),
    }
  }
  return sent
}

function writeReport(report) {
  const dir = join(root, 'phase1')
  mkdirSync(dir, { recursive: true })
  const out = join(dir, 'last-run.json')
  writeFileSync(out, JSON.stringify(report, null, 2))
  console.error(`Wrote ${out}`)
}

function fail(report, reason) {
  report.ok = false
  report.failedReason = reason
  writeReport(report)
  console.error(JSON.stringify(report, null, 2))
  console.error(`FAIL: ${reason}`)
  process.exit(1)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
