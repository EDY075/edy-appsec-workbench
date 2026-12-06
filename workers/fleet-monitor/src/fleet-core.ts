/**
 * Lógica pura do monitor público de frota AppSec & Uptime (`edy-appsec-fleet`).
 * Contém exclusivamente URLs e metadados de projetos PÚBLICOS da conta EDY075.
 */

export type FleetServiceBindingKey =
  | 'SVC_EDY_PORTFOLIO'
  | 'SVC_OPENBOT_COLMEIA'
  | 'SVC_EDY_GAMES'
  | 'SVC_EDY_ENERGY'
  | 'SVC_EDY_WORKBENCH'
  | 'SVC_EDY_WAR_ROOM'

export interface PublicSiteDefinition {
  id: string
  name: string
  repo: string
  url: string
  platform: 'Cloudflare Workers' | 'Cloudflare Pages' | 'GitHub Pages'
  managedHeaders: boolean
  serviceBinding?: FleetServiceBindingKey
}

export const SECURITY_HEADERS = [
  'content-security-policy',
  'strict-transport-security',
  'x-frame-options',
  'x-content-type-options',
  'referrer-policy',
  'permissions-policy',
] as const

export type SecurityHeaderName = (typeof SECURITY_HEADERS)[number]

export interface SecurityHeaderEvaluation {
  score: number
  max: number
  present: SecurityHeaderName[]
  missing: SecurityHeaderName[]
  values: Partial<Record<SecurityHeaderName, string>>
}

export interface SiteProbeResult {
  id: string
  name: string
  repo: string
  url: string
  finalUrl: string
  platform: PublicSiteDefinition['platform']
  managedHeaders: boolean
  ok: boolean
  status: number
  latencyMs: number
  headers: SecurityHeaderEvaluation
  checkedAt: string
  error?: string
}

export interface PublicRepoSummary {
  name: string
  fullName: string
  url: string
  homepage: string
  language: string
  fork: boolean
  archived: boolean
  stars: number
  pushedAt: string
  updatedAt: string
  topics: string[]
  visibility: 'public'
}

export interface FleetHistoryPoint {
  checkedAt: string
  score: number
  sitesUp: number
  sitesTotal: number
  managedHeadersFull: number
  managedSitesTotal: number
  avgLatencyMs: number
  publicReposCount: number
}

export interface FleetSnapshot {
  version: string
  mode: 'public'
  owner: string
  checkedAt: string
  score: number
  summary: {
    sitesUp: number
    sitesTotal: number
    managedHeadersFull: number
    managedSitesTotal: number
    avgLatencyMs: number
    publicReposTotal: number
    publicReposOwn: number
    publicReposForks: number
  }
  sites: SiteProbeResult[]
  repos: PublicRepoSummary[]
}

export type AlertTransitionKind =
  | 'SITE_DOWN'
  | 'SITE_RECOVERED'
  | 'HEADERS_DEGRADED'
  | 'HEADERS_RECOVERED'

export interface AlertTransition {
  siteId: string
  siteName: string
  url: string
  kind: AlertTransitionKind
  detail: string
}

export type AlertStateMap = Record<
  string,
  {
    ok: boolean
    headerScore: number
  }
>

export const PUBLIC_MONITORED_SITES: readonly PublicSiteDefinition[] = [
  {
    id: 'edy-portfolio',
    name: 'EDY Portfolio',
    repo: 'EDY-Portfolio',
    url: 'https://edy-gomes-portfolio-v2.edy-scanurl-family-worker.workers.dev/',
    platform: 'Cloudflare Workers',
    managedHeaders: true,
    serviceBinding: 'SVC_EDY_PORTFOLIO',
  },
  {
    id: 'edy-scanurl-family',
    name: 'EDY ScanURL Family',
    repo: 'edy-scanurl-family',
    url: 'https://edy-scanurl-family.pages.dev/',
    platform: 'Cloudflare Pages',
    managedHeaders: true,
  },
  {
    id: 'openbot-colmeia',
    name: 'OpenBot Colmeia',
    repo: 'openbot-colmeia',
    url: 'https://openbot-colmeia.edy-scanurl-family-worker.workers.dev/?demo=1',
    platform: 'Cloudflare Workers',
    managedHeaders: true,
    serviceBinding: 'SVC_OPENBOT_COLMEIA',
  },
  {
    id: 'edy-games',
    name: 'EDY Games',
    repo: 'edy-games',
    url: 'https://edy-games.edy-scanurl-family-worker.workers.dev/',
    platform: 'Cloudflare Workers',
    managedHeaders: true,
    serviceBinding: 'SVC_EDY_GAMES',
  },
  {
    id: 'edy-energy',
    name: 'EDY Energy',
    repo: 'edy-energy',
    url: 'https://edy-energy.edy-scanurl-family-worker.workers.dev/',
    platform: 'Cloudflare Workers',
    managedHeaders: true,
    serviceBinding: 'SVC_EDY_ENERGY',
  },
  {
    id: 'edy-appsec-workbench',
    name: 'EDY AppSec Workbench',
    repo: 'edy-appsec-workbench',
    url: 'https://edy-appsec-workbench.edy-scanurl-family-worker.workers.dev/',
    platform: 'Cloudflare Workers',
    managedHeaders: true,
    serviceBinding: 'SVC_EDY_WORKBENCH',
  },
  {
    id: 'war-room',
    name: 'WAR ROOM',
    repo: 'WAR_ROOM',
    url: 'https://edy-war-room.edy-scanurl-family-worker.workers.dev/',
    platform: 'Cloudflare Workers',
    managedHeaders: true,
    serviceBinding: 'SVC_EDY_WAR_ROOM',
  },
] as const

/** Avalia os 6 cabeçalhos HTTP essenciais de segurança sem manter strings gigantes. */
export function evaluateSecurityHeaders(
  headerInput: Headers | Record<string, string | undefined>,
): SecurityHeaderEvaluation {
  const present: SecurityHeaderName[] = []
  const missing: SecurityHeaderName[] = []
  const values: Partial<Record<SecurityHeaderName, string>> = {}

  const readHeader = (key: string): string | null => {
    if (headerInput instanceof Headers) {
      return headerInput.get(key)
    }
    for (const [k, v] of Object.entries(headerInput)) {
      if (k.toLowerCase() === key && typeof v === 'string') return v
    }
    return null
  }

  for (const name of SECURITY_HEADERS) {
    const raw = readHeader(name)
    if (raw && raw.trim().length > 0) {
      present.push(name)
      const trimmed = raw.trim()
      values[name] = trimmed.length > 240 ? `${trimmed.slice(0, 237)}...` : trimmed
    } else {
      missing.push(name)
    }
  }

  return {
    score: present.length,
    max: SECURITY_HEADERS.length,
    present,
    missing,
    values,
  }
}

function isBlockedIpv4(host: string): boolean {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host)
  if (!m) return false
  const octets = m.slice(1).map((n) => Number(n))
  if (octets.some((n) => n < 0 || n > 255)) return true
  const [a, b] = octets
  if (a === 0 || a === 10 || a === 127) return true
  if (a === 169 && b === 254) return true
  if (a === 172 && b >= 16 && b <= 31) return true
  if (a === 192 && b === 168) return true
  if (a === 100 && b >= 64 && b <= 127) return true
  if (a >= 224) return true
  return false
}

/**
 * Valida uma URL pública para o Live Probe, bloqueando SSRF, credenciais embutidas,
 * portas arbitrárias, loopback, links locais, metadata IPs e endereços internos.
 */
export function validatePublicProbeUrl(
  rawUrl: string,
): { ok: true; url: URL } | { ok: false; reason: string } {
  const trimmed = rawUrl.trim()
  if (!trimmed || trimmed.length > 512) {
    return { ok: false, reason: 'URL ausente ou excede 512 caracteres.' }
  }

  let parsed: URL
  try {
    parsed = new URL(trimmed)
  } catch {
    return { ok: false, reason: 'Formato de URL inválido.' }
  }

  if (parsed.protocol !== 'https:') {
    return { ok: false, reason: 'Apenas URLs HTTPS públicas são permitidas no Live Probe.' }
  }
  if (parsed.username || parsed.password) {
    return { ok: false, reason: 'Credenciais embutidas na URL não são permitidas.' }
  }
  if (parsed.port && parsed.port !== '443') {
    return { ok: false, reason: 'Portas customizadas são bloqueadas pelo guarda anti-SSRF.' }
  }

  const host = parsed.hostname.toLowerCase().replace(/\.$/, '')
  if (!host || !host.includes('.')) {
    return { ok: false, reason: 'Host público com domínio completo é obrigatório.' }
  }
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.arpa')
  ) {
    return { ok: false, reason: 'Hosts locais ou internos são bloqueados.' }
  }
  if (host.startsWith('[') || host.includes(':')) {
    return { ok: false, reason: 'Endereços IPv6 literais são bloqueados no probe.' }
  }
  if (/^\d+$/.test(host) || /^0x[0-9a-f]+$/i.test(host) || isBlockedIpv4(host)) {
    return { ok: false, reason: 'Endereços IP privados, reservados ou numéricos são bloqueados.' }
  }

  return { ok: true, url: parsed }
}

/** Calcula pontuação 0-100 ponderando disponibilidade (50 pts), headers gerenciados (35 pts) e inventário público (15 pts). */
export function computeFleetScore(
  sites: SiteProbeResult[],
  repos: PublicRepoSummary[],
): number {
  if (sites.length === 0) return 0
  const upRatio = sites.filter((s) => s.ok).length / sites.length
  const managed = sites.filter((s) => s.managedHeaders)
  const headerRatio =
    managed.length === 0
      ? 1
      : managed.reduce((acc, s) => acc + s.headers.score / s.headers.max, 0) / managed.length
  const repoPoints = repos.length > 0 ? 15 : 10
  return Math.round(upRatio * 50 + headerRatio * 35 + repoPoints)
}

/** Detecta transições de estado entre execuções para evitar repetição de alertas no mesmo incidente. */
export function detectAlertTransitions(
  previous: AlertStateMap,
  sites: SiteProbeResult[],
): { transitions: AlertTransition[]; nextState: AlertStateMap } {
  const transitions: AlertTransition[] = []
  const nextState: AlertStateMap = {}

  for (const site of sites) {
    const prev = previous[site.id]
    nextState[site.id] = { ok: site.ok, headerScore: site.headers.score }
    if (!prev) continue

    if (prev.ok && !site.ok) {
      transitions.push({
        siteId: site.id,
        siteName: site.name,
        url: site.url,
        kind: 'SITE_DOWN',
        detail: `HTTP ${site.status || 0}${site.error ? ` (${site.error})` : ''}`,
      })
    } else if (!prev.ok && site.ok) {
      transitions.push({
        siteId: site.id,
        siteName: site.name,
        url: site.url,
        kind: 'SITE_RECOVERED',
        detail: `HTTP ${site.status} (${site.latencyMs} ms)`,
      })
    }

    if (site.managedHeaders) {
      if (prev.headerScore === 6 && site.headers.score < 6) {
        transitions.push({
          siteId: site.id,
          siteName: site.name,
          url: site.url,
          kind: 'HEADERS_DEGRADED',
          detail: `${site.headers.score}/6 (ausentes: ${site.headers.missing.join(', ')})`,
        })
      } else if (prev.headerScore < 6 && site.headers.score === 6) {
        transitions.push({
          siteId: site.id,
          siteName: site.name,
          url: site.url,
          kind: 'HEADERS_RECOVERED',
          detail: '6/6 cabeçalhos HTTP restaurados',
        })
      }
    }
  }

  return { transitions, nextState }
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** Gera badge SVG estilo flat-square com escape estrito de XML contra XSS. */
export function renderFlatSquareBadge(
  label: string,
  message: string,
  colorHex = '#1e4d3b',
): string {
  const safeLabel = escapeXml(label)
  const safeMsg = escapeXml(message)
  const safeColor = /^#[0-9a-fA-F]{6}$/.test(colorHex) ? colorHex : '#1e4d3b'

  const leftWidth = Math.max(46, Math.round(label.length * 6.9 + 16))
  const rightWidth = Math.max(42, Math.round(message.length * 6.9 + 16))
  const totalWidth = leftWidth + rightWidth
  const leftX = Math.round(leftWidth / 2)
  const rightX = leftWidth + Math.round(rightWidth / 2)

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="20" role="img" aria-label="${safeLabel}: ${safeMsg}">`,
    `<title>${safeLabel}: ${safeMsg}</title>`,
    `<g shape-rendering="crispEdges">`,
    `<rect width="${leftWidth}" height="20" fill="#1d222b"/>`,
    `<rect x="${leftWidth}" width="${rightWidth}" height="20" fill="${safeColor}"/>`,
    `</g>`,
    `<g fill="#ffffff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" text-rendering="geometricPrecision" font-size="11">`,
    `<text x="${leftX}" y="14">${safeLabel}</text>`,
    `<text x="${rightX}" y="14" font-weight="bold">${safeMsg}</text>`,
    `</g>`,
    `</svg>`,
  ].join('')
}
