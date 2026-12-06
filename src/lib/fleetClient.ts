import type {
  FleetHistoryPoint,
  FleetProbeResponse,
  FleetSnapshot,
  PrivateFleetRepo,
  PrivateFleetSnapshot,
} from '../types'

export const DEFAULT_FLEET_API_BASE =
  import.meta.env.VITE_FLEET_API_URL || 'https://edy-appsec-fleet.edy-scanurl-family-worker.workers.dev'

const STORAGE_PUBLIC_FLEET = 'edy-fleet-public-swr-v1'
const STORAGE_PUBLIC_HISTORY = 'edy-fleet-history-swr-v1'
const PUBLIC_SWR_TTL_MS = 5 * 60 * 1000

let inFlightFleetPromise: Promise<FleetSnapshot> | null = null
let inFlightHistoryPromise: Promise<FleetHistoryPoint[]> | null = null

interface SwrEnvelope<T> {
  savedAt: number
  data: T
}

function readSwrCache<T>(key: string): T | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.sessionStorage.getItem(key)
    if (!raw) return null
    const env = JSON.parse(raw) as SwrEnvelope<T>
    if (!env || typeof env.savedAt !== 'number' || Date.now() - env.savedAt > PUBLIC_SWR_TTL_MS) {
      return null
    }
    return env.data ?? null
  } catch {
    return null
  }
}

function writeSwrCache<T>(key: string, data: T): void {
  if (typeof window === 'undefined') return
  try {
    const env: SwrEnvelope<T> = { savedAt: Date.now(), data }
    window.sessionStorage.setItem(key, JSON.stringify(env))
  } catch {
    // quota ou modo privado restrito
  }
}

export function readCachedPublicFleet(): FleetSnapshot | null {
  return readSwrCache<FleetSnapshot>(STORAGE_PUBLIC_FLEET)
}

export function readCachedPublicHistory(): FleetHistoryPoint[] {
  return readSwrCache<FleetHistoryPoint[]>(STORAGE_PUBLIC_HISTORY) ?? []
}

function getLocalBridgeBase(): string {
  if (import.meta.env.VITE_AUDIT_SERVER_URL) {
    return String(import.meta.env.VITE_AUDIT_SERVER_URL).replace(/\/+$/, '')
  }
  if (typeof window !== 'undefined' && ['127.0.0.1', 'localhost'].includes(window.location.hostname)) {
    return 'http://127.0.0.1:4295'
  }
  return ''
}

export class FleetApiError extends Error {
  status: number
  code?: string

  constructor(message: string, status: number, code?: string) {
    super(message)
    this.name = 'FleetApiError'
    this.status = status
    this.code = code
  }
}

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const text = await res.text()
  let parsed: unknown = null
  try {
    parsed = text ? JSON.parse(text) : null
  } catch {
    throw new FleetApiError(`Resposta inválida do serviço (${res.status}).`, res.status)
  }

  if (!res.ok) {
    const obj = (parsed && typeof parsed === 'object' ? parsed : {}) as Record<string, unknown>
    const errCode = typeof obj.error === 'string' ? obj.error : undefined
    const msg =
      typeof obj.message === 'string'
        ? obj.message
        : errCode || `Falha HTTP ${res.status} ao consultar o monitor de frota.`
    throw new FleetApiError(msg, res.status, errCode)
  }

  return parsed as T
}

export async function fetchPublicFleet(baseUrl = DEFAULT_FLEET_API_BASE): Promise<FleetSnapshot> {
  if (inFlightFleetPromise) return inFlightFleetPromise
  inFlightFleetPromise = (async () => {
    const res = await fetch(`${baseUrl.replace(/\/+$/, '')}/api/fleet`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    })
    const snapshot = await parseJsonResponse<FleetSnapshot>(res)
    writeSwrCache(STORAGE_PUBLIC_FLEET, snapshot)
    return snapshot
  })().finally(() => {
    inFlightFleetPromise = null
  })
  return inFlightFleetPromise
}

export async function fetchPublicHistory(
  baseUrl = DEFAULT_FLEET_API_BASE,
): Promise<FleetHistoryPoint[]> {
  if (inFlightHistoryPromise) return inFlightHistoryPromise
  inFlightHistoryPromise = (async () => {
    const res = await fetch(`${baseUrl.replace(/\/+$/, '')}/api/history`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    })
    const data = await parseJsonResponse<{ history?: FleetHistoryPoint[] }>(res)
    const list = Array.isArray(data.history) ? data.history : []
    writeSwrCache(STORAGE_PUBLIC_HISTORY, list)
    return list
  })().finally(() => {
    inFlightHistoryPromise = null
  })
  return inFlightHistoryPromise
}

export function prefetchPublicFleet(baseUrl = DEFAULT_FLEET_API_BASE): void {
  if (!readCachedPublicFleet()) {
    void fetchPublicFleet(baseUrl).catch(() => {})
  }
  if (readCachedPublicHistory().length === 0) {
    void fetchPublicHistory(baseUrl).catch(() => {})
  }
}

export async function triggerLiveFleetCheck(
  baseUrl = DEFAULT_FLEET_API_BASE,
  adminKey?: string,
): Promise<FleetSnapshot> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (adminKey && adminKey.trim()) {
    headers['X-Fleet-Admin-Key'] = adminKey.trim()
  }
  const res = await fetch(`${baseUrl.replace(/\/+$/, '')}/api/check`, {
    method: 'POST',
    headers,
  })
  const snapshot = await parseJsonResponse<FleetSnapshot>(res)
  writeSwrCache(STORAGE_PUBLIC_FLEET, snapshot)
  return snapshot
}

export async function probeLiveUrl(
  targetUrl: string,
  baseUrl = DEFAULT_FLEET_API_BASE,
): Promise<FleetProbeResponse> {
  const url = `${baseUrl.replace(/\/+$/, '')}/api/probe?url=${encodeURIComponent(targetUrl.trim())}`
  const res = await fetch(url, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  })
  return parseJsonResponse<FleetProbeResponse>(res)
}

export async function fetchPrivateLocalFleet(): Promise<PrivateFleetSnapshot> {
  const bridge = getLocalBridgeBase()
  if (!bridge) {
    throw new FleetApiError(
      'Ponte Local indisponível fora de localhost/127.0.0.1. Inicie node server/audit-server.mjs localmente ou importe o JSON em memória.',
      400,
      'BRIDGE_LOCAL_ONLY',
    )
  }
  const res = await fetch(`${bridge}/api/fleet/private`, {
    method: 'GET',
    credentials: 'include',
    headers: { Accept: 'application/json' },
  })
  return parseJsonResponse<PrivateFleetSnapshot>(res)
}

function normalizePrivateRepoRecord(raw: unknown): PrivateFleetRepo | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  const name = typeof r.name === 'string' ? r.name : typeof r.repo === 'string' ? r.repo : ''
  if (!name) return null
  const fullName = typeof r.fullName === 'string' ? r.fullName : `EDY075/${name}`
  const isPrivate =
    r.visibility === 'private' || r.isPrivate === true || r.private === true
  const rawLive = r.live && typeof r.live === 'object' ? (r.live as Record<string, unknown>) : null

  return {
    name,
    fullName,
    visibility: isPrivate ? 'private' : 'public',
    fork: Boolean(r.fork ?? r.isFork),
    archived: Boolean(r.archived ?? r.isArchived),
    language: typeof r.language === 'string' && r.language ? r.language : 'N/A',
    homepage: typeof r.homepage === 'string' ? r.homepage : typeof r.homepageUrl === 'string' ? r.homepageUrl : '',
    pushedAt: typeof r.pushedAt === 'string' ? r.pushedAt : '',
    dependabotAlerts:
      typeof r.dependabotAlerts === 'number'
        ? r.dependabotAlerts
        : typeof r.openAlerts === 'number'
          ? r.openAlerts
          : null,
    live: rawLive
      ? {
          url: typeof rawLive.url === 'string' ? rawLive.url : '',
          status: typeof rawLive.status === 'number' ? rawLive.status : 0,
          ok: Boolean(rawLive.ok),
          latencyMs: typeof rawLive.latencyMs === 'number' ? rawLive.latencyMs : 0,
          headersScore: typeof rawLive.headersScore === 'number' ? rawLive.headersScore : 0,
          headersMissing: Array.isArray(rawLive.headersMissing)
            ? rawLive.headersMissing.map((x) => String(x))
            : [],
        }
      : null,
  }
}

export function parseImportedAuditJson(rawText: string): PrivateFleetSnapshot {
  const parsed = JSON.parse(rawText) as unknown
  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
    const obj = parsed as Record<string, unknown>
    if (Array.isArray(obj.repos)) {
      const repos = obj.repos.map(normalizePrivateRepoRecord).filter((x): x is PrivateFleetRepo => x !== null)
      return {
        mode: 'private-local',
        checkedAt: typeof obj.checkedAt === 'string' ? obj.checkedAt : new Date().toISOString(),
        total: repos.length,
        privateCount: repos.filter((r) => r.visibility === 'private').length,
        publicCount: repos.filter((r) => r.visibility === 'public').length,
        repos,
      }
    }
    if (Array.isArray(obj.repositories)) {
      const repos = obj.repositories
        .map(normalizePrivateRepoRecord)
        .filter((x): x is PrivateFleetRepo => x !== null)
      return {
        mode: 'private-local',
        checkedAt: typeof obj.generatedAt === 'string' ? obj.generatedAt : new Date().toISOString(),
        total: repos.length,
        privateCount: repos.filter((r) => r.visibility === 'private').length,
        publicCount: repos.filter((r) => r.visibility === 'public').length,
        repos,
      }
    }
  }

  if (Array.isArray(parsed)) {
    const repos = parsed.map(normalizePrivateRepoRecord).filter((x): x is PrivateFleetRepo => x !== null)
    if (repos.length > 0) {
      return {
        mode: 'private-local',
        checkedAt: new Date().toISOString(),
        total: repos.length,
        privateCount: repos.filter((r) => r.visibility === 'private').length,
        publicCount: repos.filter((r) => r.visibility === 'public').length,
        repos,
      }
    }
  }

  throw new Error('Formato de JSON não reconhecido para inventário privado.')
}

export interface FleetBadgeSnippet {
  id: string
  label: string
  imageUrl: string
  markdown: string
}

export function buildBadgeSnippets(baseUrl = DEFAULT_FLEET_API_BASE): FleetBadgeSnippet[] {
  const clean = baseUrl.replace(/\/+$/, '')
  const workbenchUrl = 'https://edy-appsec-workbench.edy-scanurl-family-worker.workers.dev/?tab=fleet'
  return [
    {
      id: 'fleet',
      label: 'Score Geral da Frota',
      imageUrl: `${clean}/badge/fleet.svg`,
      markdown: `[![EDY AppSec Fleet](${clean}/badge/fleet.svg)](${workbenchUrl})`,
    },
    {
      id: 'headers',
      label: 'Headers 6/6 em Workers',
      imageUrl: `${clean}/badge/headers.svg`,
      markdown: `[![Security Headers](${clean}/badge/headers.svg)](${workbenchUrl})`,
    },
    {
      id: 'uptime',
      label: 'Uptime Público Ao Vivo',
      imageUrl: `${clean}/badge/uptime.svg`,
      markdown: `[![Fleet Uptime](${clean}/badge/uptime.svg)](${workbenchUrl})`,
    },
    {
      id: 'portfolio',
      label: 'Badge por Site (EDY Portfolio)',
      imageUrl: `${clean}/badge/site.svg?id=edy-portfolio`,
      markdown: `[![EDY Portfolio Status](${clean}/badge/site.svg?id=edy-portfolio)](${workbenchUrl})`,
    },
  ]
}
