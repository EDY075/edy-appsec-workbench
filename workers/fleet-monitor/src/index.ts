import {
  PUBLIC_MONITORED_SITES,
  computeFleetScore,
  detectAlertTransitions,
  evaluateSecurityHeaders,
  renderFlatSquareBadge,
  validatePublicProbeUrl,
  type AlertStateMap,
  type AlertTransition,
  type FleetHistoryPoint,
  type FleetSnapshot,
  type PublicRepoSummary,
  type PublicSiteDefinition,
  type SiteProbeResult,
} from './fleet-core'

interface FleetOptionalSecrets {
  TELEGRAM_BOT_TOKEN?: string
  TELEGRAM_CHAT_ID?: string
  ALERT_WEBHOOK_URL?: string
  FLEET_ADMIN_KEY?: string
  GITHUB_TOKEN?: string
}

type RuntimeEnv = Env & FleetOptionalSecrets

const KV_KEY_LATEST = 'fleet:latest'
const KV_KEY_HISTORY = 'fleet:history'
const KV_KEY_ALERTS = 'fleet:alert-state'
const KV_KEY_RATELIMIT = 'ratelimit:check'
const MAX_HISTORY_POINTS = 48
const STALE_MS = 45 * 60 * 1000

const WORKER_SECURITY_HEADERS: Record<string, string> = {
  'Content-Security-Policy': "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
}

function getCorsHeaders(request: Request, env: RuntimeEnv, allowAnyOrigin = false): Record<string, string> {
  if (allowAnyOrigin) {
    return {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
    }
  }
  const origin = request.headers.get('Origin') || ''
  const allowed = (env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  if (!origin) return {}
  if (allowed.includes(origin)) {
    return {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-Fleet-Admin-Key',
      Vary: 'Origin',
    }
  }
  return {}
}

function jsonResponse(
  request: Request,
  env: RuntimeEnv,
  data: unknown,
  status = 200,
  extraHeaders: Record<string, string> = {},
  cacheControl = 'no-store',
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': cacheControl,
      Vary: 'Origin',
      ...WORKER_SECURITY_HEADERS,
      ...getCorsHeaders(request, env, false),
      ...extraHeaders,
    },
  })
}

function matchesIfNoneMatch(request: Request, etag: string): boolean {
  const header = request.headers.get('If-None-Match')
  if (!header) return false
  return header
    .split(',')
    .map((part) => part.trim())
    .includes(etag)
}

function notModifiedResponse(
  request: Request,
  env: RuntimeEnv,
  etag: string,
  cacheControl: string,
): Response {
  return new Response(null, {
    status: 304,
    headers: {
      ETag: etag,
      'Cache-Control': cacheControl,
      Vary: 'Origin',
      ...WORKER_SECURITY_HEADERS,
      ...getCorsHeaders(request, env, false),
    },
  })
}

function svgResponse(svg: string): Response {
  return new Response(svg, {
    status: 200,
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
      'Access-Control-Allow-Origin': '*',
      ...WORKER_SECURITY_HEADERS,
    },
  })
}

async function constantTimeEquals(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder()
  const ab = enc.encode(a)
  const bb = enc.encode(b)
  if (ab.byteLength !== bb.byteLength) return false
  // SubtleCrypto.timingSafeEqual está disponível no runtime do Cloudflare Workers.
  const subtle = crypto.subtle as SubtleCrypto & {
    timingSafeEqual(a: ArrayBufferView, b: ArrayBufferView): boolean
  }
  return subtle.timingSafeEqual(ab, bb)
}

async function fetchViaBindingOrNetwork(
  env: RuntimeEnv,
  targetUrl: string,
  bindingKey?: PublicSiteDefinition['serviceBinding'],
  userAgent = 'EDY-AppSec-Fleet/1.0',
): Promise<Response> {
  const init: RequestInit = {
    method: 'GET',
    redirect: 'follow',
    signal: AbortSignal.timeout(8000),
    headers: { 'User-Agent': userAgent },
  }
  if (bindingKey) {
    const svc = env[bindingKey]
    if (svc && typeof svc.fetch === 'function') {
      return svc.fetch(new Request(targetUrl, init))
    }
  }
  return fetch(targetUrl, init)
}

async function probeSite(env: RuntimeEnv, site: PublicSiteDefinition): Promise<SiteProbeResult> {
  const started = Date.now()
  const checkedAt = new Date().toISOString()
  try {
    const resp = await fetchViaBindingOrNetwork(env, site.url, site.serviceBinding)
    const latencyMs = Date.now() - started
    const headers = evaluateSecurityHeaders(resp.headers)
    await resp.body?.cancel()
    return {
      id: site.id,
      name: site.name,
      repo: site.repo,
      url: site.url,
      finalUrl: resp.url || site.url,
      platform: site.platform,
      managedHeaders: site.managedHeaders,
      ok: resp.status >= 200 && resp.status < 400,
      status: resp.status,
      latencyMs,
      headers,
      checkedAt,
    }
  } catch (err) {
    return {
      id: site.id,
      name: site.name,
      repo: site.repo,
      url: site.url,
      finalUrl: site.url,
      platform: site.platform,
      managedHeaders: site.managedHeaders,
      ok: false,
      status: 0,
      latencyMs: Date.now() - started,
      headers: evaluateSecurityHeaders({}),
      checkedAt,
      error: err instanceof Error ? err.message.slice(0, 120) : 'Fetch failed',
    }
  }
}

interface GitHubApiRepo {
  name: string
  full_name: string
  html_url: string
  homepage?: string | null
  language?: string | null
  fork?: boolean
  archived?: boolean
  private?: boolean
  stargazers_count?: number
  pushed_at?: string | null
  updated_at?: string | null
  topics?: string[]
}

async function fetchPublicRepos(env: RuntimeEnv): Promise<PublicRepoSummary[]> {
  const owner = env.GITHUB_OWNER || 'EDY075'
  const apiUrl = `https://api.github.com/users/${encodeURIComponent(owner)}/repos?type=owner&sort=pushed&per_page=100`
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'EDY-AppSec-Fleet/1.0',
  }
  if (env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${env.GITHUB_TOKEN}`
  }

  try {
    const resp = await fetch(apiUrl, {
      method: 'GET',
      headers,
      signal: AbortSignal.timeout(9000),
    })
    if (!resp.ok) {
      await resp.body?.cancel()
      console.error(JSON.stringify({ event: 'github_fetch_failed', status: resp.status }))
      return []
    }
    const raw = (await resp.json()) as GitHubApiRepo[]
    if (!Array.isArray(raw)) return []
    // Defesa em profundidade: filtrar estritamente `private === false`.
    return raw
      .filter((r) => r && r.private === false)
      .map((r) => ({
        name: r.name,
        fullName: r.full_name,
        url: r.html_url,
        homepage: (r.homepage || '').trim(),
        language: r.language || 'Markdown / Docs',
        fork: Boolean(r.fork),
        archived: Boolean(r.archived),
        stars: Number(r.stargazers_count || 0),
        pushedAt: r.pushed_at || '',
        updatedAt: r.updated_at || '',
        topics: Array.isArray(r.topics) ? r.topics.slice(0, 6) : [],
        visibility: 'public' as const,
      }))
  } catch (err) {
    console.error(
      JSON.stringify({
        event: 'github_fetch_error',
        error: err instanceof Error ? err.message : String(err),
      }),
    )
    return []
  }
}

async function dispatchNotifications(
  env: RuntimeEnv,
  transitions: AlertTransition[],
  snapshot: FleetSnapshot,
): Promise<void> {
  if (transitions.length === 0) return

  const lines = transitions.map((t) => `• [${t.kind}] ${t.siteName}: ${t.detail} (${t.url})`)
  const text = `🛡️ EDY AppSec Fleet — Alerta de Frota (Score ${snapshot.score}/100)\n\n${lines.join('\n')}`

  if (env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID) {
    try {
      const tgResp = await fetch(
        `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: env.TELEGRAM_CHAT_ID,
            text,
            disable_web_page_preview: true,
          }),
          signal: AbortSignal.timeout(7000),
        },
      )
      await tgResp.body?.cancel()
    } catch (err) {
      console.error(
        JSON.stringify({
          event: 'telegram_notify_error',
          error: err instanceof Error ? err.message : String(err),
        }),
      )
    }
  }

  if (env.ALERT_WEBHOOK_URL) {
    try {
      const whResp = await fetch(env.ALERT_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: 'edy-appsec-fleet',
          checkedAt: snapshot.checkedAt,
          score: snapshot.score,
          transitions,
        }),
        signal: AbortSignal.timeout(7000),
      })
      await whResp.body?.cancel()
    } catch (err) {
      console.error(
        JSON.stringify({
          event: 'webhook_notify_error',
          error: err instanceof Error ? err.message : String(err),
        }),
      )
    }
  }
}

async function collectAndPersistFleet(
  env: RuntimeEnv,
  source: 'cron' | 'api-check' | 'auto-refresh',
): Promise<{ snapshot: FleetSnapshot; history: FleetHistoryPoint[]; transitions: AlertTransition[] }> {
  const [sites, freshRepos] = await Promise.all([
    Promise.all(PUBLIC_MONITORED_SITES.map((s) => probeSite(env, s))),
    fetchPublicRepos(env),
  ])

  const previousSnapshot = await env.FLEET_KV.get<FleetSnapshot>(KV_KEY_LATEST, 'json')
  const repos = freshRepos.length > 0 ? freshRepos : previousSnapshot?.repos ?? []

  const checkedAt = new Date().toISOString()
  const managedSites = sites.filter((s) => s.managedHeaders)
  const sitesUp = sites.filter((s) => s.ok).length
  const managedHeadersFull = managedSites.filter((s) => s.headers.score === s.headers.max).length
  const avgLatencyMs =
    sites.length > 0
      ? Math.round(sites.reduce((acc, s) => acc + s.latencyMs, 0) / sites.length)
      : 0
  const publicReposForks = repos.filter((r) => r.fork).length
  const publicReposOwn = repos.length - publicReposForks
  const score = computeFleetScore(sites, repos)

  const snapshot: FleetSnapshot = {
    version: '1.0.0',
    mode: 'public',
    owner: env.GITHUB_OWNER || 'EDY075',
    checkedAt,
    score,
    summary: {
      sitesUp,
      sitesTotal: sites.length,
      managedHeadersFull,
      managedSitesTotal: managedSites.length,
      avgLatencyMs,
      publicReposTotal: repos.length,
      publicReposOwn,
      publicReposForks,
    },
    sites,
    repos,
  }

  const point: FleetHistoryPoint = {
    checkedAt,
    score,
    sitesUp,
    sitesTotal: sites.length,
    managedHeadersFull,
    managedSitesTotal: managedSites.length,
    avgLatencyMs,
    publicReposCount: repos.length,
  }

  const prevHistory = (await env.FLEET_KV.get<FleetHistoryPoint[]>(KV_KEY_HISTORY, 'json')) ?? []
  const history = [...prevHistory, point].slice(-MAX_HISTORY_POINTS)

  const prevAlerts = (await env.FLEET_KV.get<AlertStateMap>(KV_KEY_ALERTS, 'json')) ?? {}
  const { transitions, nextState } = detectAlertTransitions(prevAlerts, sites)

  await Promise.all([
    env.FLEET_KV.put(KV_KEY_LATEST, JSON.stringify(snapshot)),
    env.FLEET_KV.put(KV_KEY_HISTORY, JSON.stringify(history)),
    env.FLEET_KV.put(KV_KEY_ALERTS, JSON.stringify(nextState)),
  ])

  if (transitions.length > 0) {
    await dispatchNotifications(env, transitions, snapshot)
  }

  console.log(
    JSON.stringify({
      event: 'fleet_collected',
      source,
      score,
      sitesUp,
      sitesTotal: sites.length,
      managedHeadersFull,
      publicReposTotal: repos.length,
      transitionsCount: transitions.length,
    }),
  )

  return { snapshot, history, transitions }
}

async function getLatestOrRefresh(env: RuntimeEnv): Promise<FleetSnapshot> {
  const cached = await env.FLEET_KV.get<FleetSnapshot>(KV_KEY_LATEST, 'json')
  if (cached && cached.checkedAt) {
    const age = Date.now() - Date.parse(cached.checkedAt)
    if (!Number.isNaN(age) && age < STALE_MS) {
      return cached
    }
  }
  const { snapshot } = await collectAndPersistFleet(env, 'auto-refresh')
  return snapshot
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const runtimeEnv = env as RuntimeEnv
    const url = new URL(request.url)

    if (request.method === 'OPTIONS') {
      const isBadge = url.pathname.startsWith('/badge/')
      return new Response(null, {
        status: 204,
        headers: {
          ...WORKER_SECURITY_HEADERS,
          ...getCorsHeaders(request, runtimeEnv, isBadge),
        },
      })
    }

    if (request.method === 'GET' && (url.pathname === '/' || url.pathname === '/api/health')) {
      return jsonResponse(request, runtimeEnv, {
        service: 'edy-appsec-fleet',
        status: 'ok',
        mode: 'public-zero-leak',
        owner: runtimeEnv.GITHUB_OWNER || 'EDY075',
        endpoints: [
          '/api/health',
          '/api/fleet',
          '/api/history',
          'POST /api/check',
          '/api/probe?url=https://...',
          '/badge/fleet.svg',
          '/badge/headers.svg',
          '/badge/uptime.svg',
          '/badge/site.svg?id=edy-portfolio',
        ],
      })
    }

    if (request.method === 'GET' && url.pathname === '/api/fleet') {
      const snapshot = await getLatestOrRefresh(runtimeEnv)
      const cacheControl = 'public, max-age=30, stale-while-revalidate=300'
      const etag = `W/"fleet-${snapshot.checkedAt}"`
      if (matchesIfNoneMatch(request, etag)) {
        return notModifiedResponse(request, runtimeEnv, etag, cacheControl)
      }
      return jsonResponse(request, runtimeEnv, snapshot, 200, { ETag: etag }, cacheControl)
    }

    if (request.method === 'GET' && url.pathname === '/api/history') {
      const history =
        (await runtimeEnv.FLEET_KV.get<FleetHistoryPoint[]>(KV_KEY_HISTORY, 'json')) ?? []
      const cacheControl = 'public, max-age=30, stale-while-revalidate=300'
      const lastPoint = history[history.length - 1]?.checkedAt ?? 'empty'
      const etag = `W/"history-${history.length}-${lastPoint}"`
      if (matchesIfNoneMatch(request, etag)) {
        return notModifiedResponse(request, runtimeEnv, etag, cacheControl)
      }
      return jsonResponse(request, runtimeEnv, { history }, 200, { ETag: etag }, cacheControl)
    }

    if (request.method === 'POST' && url.pathname === '/api/check') {
      const providedKey = request.headers.get('X-Fleet-Admin-Key') || ''
      const configuredKey = runtimeEnv.FLEET_ADMIN_KEY || ''
      const isAdmin =
        Boolean(configuredKey && providedKey) &&
        (await constantTimeEquals(providedKey, configuredKey))

      if (!isAdmin) {
        const lastCheck = await runtimeEnv.FLEET_KV.get(KV_KEY_RATELIMIT)
        if (lastCheck) {
          return jsonResponse(
            request,
            runtimeEnv,
            { error: 'RATE_LIMITED', message: 'Aguarde 60s entre re-checagens manuais.' },
            429,
          )
        }
        await runtimeEnv.FLEET_KV.put(KV_KEY_RATELIMIT, new Date().toISOString(), {
          expirationTtl: 60,
        })
      }

      const { snapshot, transitions } = await collectAndPersistFleet(runtimeEnv, 'api-check')
      return jsonResponse(request, runtimeEnv, { ...snapshot, transitions })
    }

    if (request.method === 'GET' && url.pathname === '/api/probe') {
      const targetParam = url.searchParams.get('url') || ''
      const check = validatePublicProbeUrl(targetParam)
      if (!check.ok) {
        return jsonResponse(
          request,
          runtimeEnv,
          { error: 'INVALID_TARGET_URL', message: check.reason },
          400,
        )
      }

      const started = Date.now()
      try {
        const matchedSite = PUBLIC_MONITORED_SITES.find(
          (s) => s.serviceBinding && new URL(s.url).origin === check.url.origin,
        )
        const resp = await fetchViaBindingOrNetwork(
          runtimeEnv,
          check.url.toString(),
          matchedSite?.serviceBinding,
          'EDY-AppSec-Fleet-Probe/1.0',
        )
        const latencyMs = Date.now() - started
        const headers = evaluateSecurityHeaders(resp.headers)
        const finalUrl = resp.url || check.url.toString()
        await resp.body?.cancel()

        const finalValidation = validatePublicProbeUrl(finalUrl)
        if (!finalValidation.ok) {
          return jsonResponse(
            request,
            runtimeEnv,
            { error: 'UNSAFE_REDIRECT', message: finalValidation.reason },
            400,
          )
        }

        return jsonResponse(request, runtimeEnv, {
          url: check.url.toString(),
          finalUrl,
          ok: resp.status >= 200 && resp.status < 400,
          status: resp.status,
          latencyMs,
          headers,
          checkedAt: new Date().toISOString(),
        })
      } catch (err) {
        return jsonResponse(
          request,
          runtimeEnv,
          {
            url: check.url.toString(),
            ok: false,
            status: 0,
            latencyMs: Date.now() - started,
            error: err instanceof Error ? err.message : 'Request failed',
            checkedAt: new Date().toISOString(),
          },
          502,
        )
      }
    }

    if (request.method === 'GET' && url.pathname.startsWith('/badge/')) {
      let cached = await runtimeEnv.FLEET_KV.get<FleetSnapshot>(KV_KEY_LATEST, 'json')
      if (!cached) {
        const collected = await collectAndPersistFleet(runtimeEnv, 'auto-refresh')
        cached = collected.snapshot
      } else {
        const age = Date.now() - Date.parse(cached.checkedAt)
        if (Number.isNaN(age) || age > STALE_MS) {
          ctx.waitUntil(collectAndPersistFleet(runtimeEnv, 'auto-refresh'))
        }
      }

      if (url.pathname === '/badge/fleet.svg') {
        const color = cached.score >= 90 ? '#1e4d3b' : cached.score >= 70 ? '#8c5a18' : '#9c3b31'
        return svgResponse(renderFlatSquareBadge('AppSec Fleet', `${cached.score}/100`, color))
      }

      if (url.pathname === '/badge/headers.svg') {
        const { managedHeadersFull, managedSitesTotal } = cached.summary
        const color = managedHeadersFull === managedSitesTotal ? '#1e4d3b' : '#8c5a18'
        return svgResponse(
          renderFlatSquareBadge('Security Headers', `${managedHeadersFull}/${managedSitesTotal} 6/6`, color),
        )
      }

      if (url.pathname === '/badge/uptime.svg') {
        const { sitesUp, sitesTotal } = cached.summary
        const color = sitesUp === sitesTotal ? '#1e4d3b' : '#9c3b31'
        return svgResponse(
          renderFlatSquareBadge('Sites Online', `${sitesUp}/${sitesTotal} UP`, color),
        )
      }

      if (url.pathname === '/badge/site.svg') {
        const id = url.searchParams.get('id') || ''
        const site = cached.sites.find((s) => s.id === id || s.repo.toLowerCase() === id.toLowerCase())
        if (!site) {
          return svgResponse(renderFlatSquareBadge('Site', 'unknown', '#6f665a'))
        }
        const msg = site.ok
          ? site.managedHeaders
            ? `HTTP ${site.status} · ${site.headers.score}/6`
            : `HTTP ${site.status} · UP`
          : `DOWN (${site.status || 0})`
        const color = !site.ok
          ? '#9c3b31'
          : !site.managedHeaders || site.headers.score === 6
            ? '#1e4d3b'
            : '#8c5a18'
        return svgResponse(renderFlatSquareBadge(site.name, msg, color))
      }
    }

    return jsonResponse(request, runtimeEnv, { error: 'NOT_FOUND' }, 404)
  },

  async scheduled(controller: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    const runtimeEnv = env as RuntimeEnv
    ctx.waitUntil(
      collectAndPersistFleet(runtimeEnv, 'cron').then(() => {
        console.log(
          JSON.stringify({ event: 'cron_completed', scheduledTime: controller.scheduledTime }),
        )
      }),
    )
  },
} satisfies ExportedHandler<Env>
