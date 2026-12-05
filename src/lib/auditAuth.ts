import type { AuditAction, AuditEvent, OperatorRole, OperatorSession } from '../types'

const STORAGE_SESSION = 'edy-appsec-session-v2'
const STORAGE_AUDIT = 'edy-appsec-audit-chain-v2'
const STORAGE_CRED_HASH = 'edy-appsec-operator-cred-v2'
const SERVER_BASE = import.meta.env.VITE_AUDIT_SERVER_URL || ''

// Fallback SHA-256 puro caso o app seja aberto via IP LAN sem HTTPS (onde crypto.subtle é restrito)
function sha256Fallback(ascii: string): string {
  const rightRotate = (value: number, amount: number) =>
    (value >>> amount) | (value << (32 - amount))
  const mathPow = Math.pow
  const maxWord = mathPow(2, 32)
  let result = ''
  const words: number[] = []
  const asciiBitLength = ascii.length * 8
  const hash: number[] = []
  const k: number[] = []
  let primeCounter = 0
  const isComposite: Record<number, number> = {}
  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate
      hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0
      k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0
    }
  }
  let padded = ascii + '\x80'
  while ((padded.length % 64) - 56) padded += '\x00'
  for (let i = 0; i < padded.length; i++) {
    const j = padded.charCodeAt(i)
    words[i >> 2] |= j << (((3 - i) % 4) * 8)
  }
  words[words.length] = (asciiBitLength / maxWord) | 0
  words[words.length] = asciiBitLength | 0
  for (let j = 0; j < words.length; ) {
    const w = words.slice(j, (j += 16))
    const oldHash = hash.slice(0)
    for (let i = 0; i < 64; i++) {
      const w15 = w[i - 15]
      const w2 = w[i - 2]
      const a = hash[0]
      const e = hash[4]
      const temp1 =
        hash[7] +
        (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
        ((e & hash[5]) ^ (~e & hash[6])) +
        k[i] +
        (w[i] =
          i < 16
            ? w[i]
            : (w[i - 16] +
                (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                w[i - 7] +
                (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
              0)
      const temp2 =
        (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
        ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]))
      hash.unshift((temp1 + temp2) | 0)
      hash[4] = (hash[4] + temp1) | 0
      hash.pop()
    }
    for (let i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0
  }
  for (let i = 0; i < 8; i++) {
    for (let j = 3; j + 1; j--) {
      const b = (hash[i] >> (j * 8)) & 255
      result += (b < 16 ? '0' : '') + b.toString(16)
    }
  }
  return result
}

async function sha256Hex(payload: string): Promise<string> {
  if (window.crypto?.subtle) {
    const bytes = new TextEncoder().encode(payload)
    const digest = await window.crypto.subtle.digest('SHA-256', bytes)
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
  }
  return sha256Fallback(unescape(encodeURIComponent(payload)))
}

async function derivePasswordHash(password: string, salt: string): Promise<string> {
  if (window.crypto?.subtle) {
    const keyMaterial = await window.crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(password),
      'PBKDF2',
      false,
      ['deriveBits'],
    )
    const bits = await window.crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: new TextEncoder().encode(`edy-appsec:${salt.toLowerCase()}`),
        iterations: 60000,
        hash: 'SHA-256',
      },
      keyMaterial,
      256,
    )
    return Array.from(new Uint8Array(bits))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
  }
  return sha256Fallback(`edy-appsec:${salt.toLowerCase()}:${password}`)
}

export async function checkForensicServer(): Promise<boolean> {
  if (!SERVER_BASE) return false
  try {
    const res = await fetch(`${SERVER_BASE}/api/audit/health`, {
      credentials: 'include',
    })
    return res.ok
  } catch {
    return false
  }
}

export function loadStoredSession(): OperatorSession | null {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_SESSION)
    if (!raw) return null
    const parsed = JSON.parse(raw) as OperatorSession
    if (parsed && parsed.email && parsed.consentAccepted) return parsed
  } catch {
    // ignore
  }
  return null
}

export function clearStoredSession(): void {
  try {
    window.sessionStorage.removeItem(STORAGE_SESSION)
  } catch {
    // ignore
  }
}

export function loadLocalAuditChain(): AuditEvent[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_AUDIT)
    if (!raw) return []
    const parsed = JSON.parse(raw) as AuditEvent[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function saveLocalAuditChain(events: AuditEvent[]): void {
  try {
    window.localStorage.setItem(STORAGE_AUDIT, JSON.stringify(events))
  } catch {
    // ignore
  }
}

function canonicalEventPayload(ev: Omit<AuditEvent, 'hash'>): string {
  return JSON.stringify([
    ev.seq,
    ev.timestamp,
    ev.actorName,
    ev.actorEmail,
    ev.actorRole,
    ev.action,
    ev.targetName,
    ev.summary,
    ev.mode,
    ev.ip || '',
    ev.prevHash,
  ])
}

export async function verifyAuditChain(
  events: AuditEvent[],
): Promise<{ valid: boolean; brokenSeq?: number }> {
  let expectedPrev = 'GENESIS'
  for (let i = 0; i < events.length; i++) {
    const ev = events[i]
    if (ev.prevHash !== expectedPrev) {
      return { valid: false, brokenSeq: ev.seq }
    }
    const { hash, ...rest } = ev
    const recomputed = await sha256Hex(canonicalEventPayload(rest))
    if (recomputed !== hash) {
      return { valid: false, brokenSeq: ev.seq }
    }
    expectedPrev = hash
  }
  return { valid: true }
}

export async function fetchAuditEvents(): Promise<AuditEvent[]> {
  if (SERVER_BASE) {
    try {
      const res = await fetch(`${SERVER_BASE}/api/audit/events`, {
        credentials: 'include',
      })
      if (res.ok) {
        const data = (await res.json()) as { events: AuditEvent[] }
        if (Array.isArray(data.events)) return data.events
      }
    } catch {
      // fallback local
    }
  }
  return loadLocalAuditChain()
}

export async function appendAuditEvent(params: {
  session: OperatorSession
  action: AuditAction
  targetName: string
  summary: string
}): Promise<AuditEvent[]> {
  if (params.session.mode === 'server' && SERVER_BASE) {
    try {
      const res = await fetch(`${SERVER_BASE}/api/audit/events`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: params.action,
          targetName: params.targetName,
          summary: params.summary,
        }),
      })
      if (res.ok) {
        return fetchAuditEvents()
      }
    } catch {
      // fallback local
    }
  }

  const current = loadLocalAuditChain()
  const last = current[current.length - 1]
  const base: Omit<AuditEvent, 'hash'> = {
    seq: (last?.seq ?? 0) + 1,
    timestamp: new Date().toISOString(),
    actorName: params.session.name,
    actorEmail: params.session.email,
    actorRole: params.session.role,
    action: params.action,
    targetName: params.targetName,
    summary: params.summary,
    mode: 'local-demo',
    ip: 'local-browser',
    prevHash: last ? last.hash : 'GENESIS',
  }
  const hash = await sha256Hex(canonicalEventPayload(base))
  const next = [...current, { ...base, hash }]
  saveLocalAuditChain(next)
  return next
}

export async function signInOperator(input: {
  name: string
  email: string
  password: string
  role: OperatorRole
  consentAccepted: boolean
}): Promise<{ session: OperatorSession; events: AuditEvent[] }> {
  const cleanName = input.name.trim()
  const cleanEmail = input.email.trim().toLowerCase()

  // Tenta autenticar no servidor forense quando configurado
  if (SERVER_BASE) {
    try {
      const res = await fetch(`${SERVER_BASE}/api/audit/login`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
          password: input.password,
          role: input.role,
          consentAccepted: input.consentAccepted,
        }),
      })
      if (res.ok) {
        const data = (await res.json()) as { session: OperatorSession }
        window.sessionStorage.setItem(STORAGE_SESSION, JSON.stringify(data.session))
        const events = await fetchAuditEvents()
        return { session: data.session, events }
      }
    } catch {
      // segue para modo local
    }
  }

  // Modo Local/Demo com derivação PBKDF2 real no cliente
  const derived = await derivePasswordHash(input.password, cleanEmail)
  const storedRaw = window.localStorage.getItem(STORAGE_CRED_HASH)
  const credMap: Record<string, string> = storedRaw ? JSON.parse(storedRaw) : {}
  if (credMap[cleanEmail] && credMap[cleanEmail] !== derived) {
    throw new Error('INVALID_PASSWORD')
  }
  credMap[cleanEmail] = derived
  window.localStorage.setItem(STORAGE_CRED_HASH, JSON.stringify(credMap))

  const session: OperatorSession = {
    id: `op-${derived.slice(0, 10)}`,
    name: cleanName,
    email: cleanEmail,
    role: input.role,
    signedAt: new Date().toISOString(),
    consentAccepted: input.consentAccepted,
    mode: 'local-demo',
    clientInfo: navigator.userAgent.slice(0, 120),
  }
  window.sessionStorage.setItem(STORAGE_SESSION, JSON.stringify(session))

  const events = await appendAuditEvent({
    session,
    action: 'AUTH_LOGIN',
    targetName: 'EDY AppSec Workbench',
    summary: `Sessão assinada (${input.role}) com aceite explícito do Termo de Uso Autorizado.`,
  })

  return { session, events }
}

function escapeCsvCell(val: string): string {
  const trimmed = val.replace(/\r?\n/g, ' ')
  const neutralized = /^[\s]*[=+\-@\t\r]/.test(trimmed) ? `'${trimmed}` : trimmed
  return `"${neutralized.replace(/"/g, '""')}"`
}

export function exportAuditAsCsv(events: AuditEvent[]): void {
  const headers = [
    'seq',
    'timestamp_utc',
    'actor_name',
    'actor_email',
    'actor_role',
    'action',
    'target',
    'summary',
    'mode',
    'ip',
    'prev_hash',
    'sha256_hash',
  ]
  const rows = events.map((e) =>
    [
      String(e.seq),
      e.timestamp,
      e.actorName,
      e.actorEmail,
      e.actorRole,
      e.action,
      e.targetName,
      e.summary,
      e.mode,
      e.ip || '',
      e.prevHash,
      e.hash,
    ]
      .map(escapeCsvCell)
      .join(','),
  )
  const csv = [headers.join(','), ...rows].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `edy-appsec-forensic-log-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

export function exportAuditAsJson(events: AuditEvent[], chainValid: boolean): void {
  const payload = {
    exportedAt: new Date().toISOString(),
    integrityVerified: chainValid,
    totalEvents: events.length,
    events,
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `edy-appsec-forensic-log-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(url)
}
