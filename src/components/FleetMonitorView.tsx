import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Globe,
  Lock,
  RefreshCw,
  Search,
  Server,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react'
import type {
  FleetHistoryPoint,
  FleetProbeResponse,
  FleetSecurityHeaderName,
  FleetSnapshot,
  PrivateFleetSnapshot,
} from '../types'
import type { Translations } from '../i18n/translations'
import {
  buildBadgeSnippets,
  DEFAULT_FLEET_API_BASE,
  fetchPrivateLocalFleet,
  fetchPublicFleet,
  fetchPublicHistory,
  FleetApiError,
  probeLiveUrl,
  triggerLiveFleetCheck,
} from '../lib/fleetClient'
import { parseImportedAuditJson } from '../lib/fleetClient'

interface FleetMonitorViewProps {
  t: Translations
  onLogCheck: (summary: string) => void
}

const HEADER_SHORT_LABELS: Record<FleetSecurityHeaderName, string> = {
  'content-security-policy': 'CSP',
  'strict-transport-security': 'HSTS',
  'x-frame-options': 'XFO',
  'x-content-type-options': 'XCTO',
  'referrer-policy': 'RP',
  'permissions-policy': 'PP',
}

const ALL_HEADERS: FleetSecurityHeaderName[] = [
  'content-security-policy',
  'strict-transport-security',
  'x-frame-options',
  'x-content-type-options',
  'referrer-policy',
  'permissions-policy',
]

function formatShortDate(iso: string): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString(undefined, {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function buildSparklinePoints(
  values: number[],
  width: number,
  height: number,
  padX = 8,
  padY = 10,
): string {
  if (values.length === 0) return ''
  const min = Math.min(...values, 0)
  const max = Math.max(...values, 100)
  const span = Math.max(1, max - min)
  if (values.length === 1) {
    const y = height - padY - ((values[0] - min) / span) * (height - padY * 2)
    return `${padX},${y.toFixed(1)} ${width - padX},${y.toFixed(1)}`
  }
  return values
    .map((v, idx) => {
      const x = padX + (idx / (values.length - 1)) * (width - padX * 2)
      const y = height - padY - ((v - min) / span) * (height - padY * 2)
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
}

export function FleetMonitorView({ t, onLogCheck }: FleetMonitorViewProps) {
  const ft = t.fleet

  const [mode, setMode] = useState<'public' | 'private'>('public')
  const [snapshot, setSnapshot] = useState<FleetSnapshot | null>(null)
  const [history, setHistory] = useState<FleetHistoryPoint[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [checking, setChecking] = useState<boolean>(false)
  const [errorMsg, setErrorMsg] = useState<string>('')
  const [statusNotice, setStatusNotice] = useState<string>('')

  const [expandedSiteIds, setExpandedSiteIds] = useState<Record<string, boolean>>({})
  const [repoFilter, setRepoFilter] = useState<'all' | 'live' | 'own' | 'forks'>('all')
  const [repoQuery, setRepoQuery] = useState<string>('')

  const [probeInput, setProbeInput] = useState<string>('https://edy075.github.io/EDY-Portfolio/')
  const [probing, setProbing] = useState<boolean>(false)
  const [probeError, setProbeError] = useState<string>('')
  const [probeResult, setProbeResult] = useState<FleetProbeResponse | null>(null)

  const [copiedId, setCopiedId] = useState<string>('')

  // Estado estritamente em memória (nunca salvo em localStorage) para Modo Privado Local
  const [privateFleet, setPrivateFleet] = useState<PrivateFleetSnapshot | null>(null)
  const [privateLoading, setPrivateLoading] = useState<boolean>(false)
  const [privateError, setPrivateError] = useState<string>('')
  const [privateFilter, setPrivateFilter] = useState<'all' | 'private' | 'public' | 'alerts'>('all')
  const [privateQuery, setPrivateQuery] = useState<string>('')
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const badgeSnippets = useMemo(() => buildBadgeSnippets(DEFAULT_FLEET_API_BASE), [])

  const loadPublicData = async () => {
    setLoading(true)
    setErrorMsg('')
    try {
      const [fleetRes, histRes] = await Promise.all([
        fetchPublicFleet(DEFAULT_FLEET_API_BASE),
        fetchPublicHistory(DEFAULT_FLEET_API_BASE).catch(() => []),
      ])
      setSnapshot(fleetRes)
      setHistory(histRes)
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPublicData()
  }, [])

  const handleManualCheck = async () => {
    setChecking(true)
    setStatusNotice('')
    setErrorMsg('')
    try {
      const updated = await triggerLiveFleetCheck(DEFAULT_FLEET_API_BASE)
      setSnapshot(updated)
      const hist = await fetchPublicHistory(DEFAULT_FLEET_API_BASE).catch(() => history)
      setHistory(hist)
      const msg = `${updated.score}/100 · ${updated.summary.sitesUp}/${updated.summary.sitesTotal} UP · ${updated.summary.managedHeadersFull}/${updated.summary.managedSitesTotal} 6/6`
      setStatusNotice(msg)
      onLogCheck(`Verificação ao vivo da frota pública concluída (${msg}).`)
    } catch (err) {
      if (err instanceof FleetApiError && err.status === 429) {
        setStatusNotice(ft.rateLimitedNotice)
      } else {
        setErrorMsg(err instanceof Error ? err.message : String(err))
      }
    } finally {
      setChecking(false)
    }
  }

  const handleProbeSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault()
    if (!probeInput.trim()) return
    setProbing(true)
    setProbeError('')
    try {
      const res = await probeLiveUrl(probeInput.trim(), DEFAULT_FLEET_API_BASE)
      setProbeResult(res)
      onLogCheck(`Probe SSRF-safe executado em ${res.finalUrl}: HTTP ${res.status} (${res.headers.score}/${res.headers.max}).`)
    } catch (err) {
      setProbeResult(null)
      setProbeError(err instanceof Error ? err.message : String(err))
    } finally {
      setProbing(false)
    }
  }

  const handleCopySnippet = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedId(id)
      setTimeout(() => setCopiedId((curr) => (curr === id ? '' : curr)), 1800)
    } catch {
      // Fallback silencioso caso o navegador bloqueie clipboard em iframe
    }
  }

  const handleConnectPrivateBridge = async () => {
    setPrivateLoading(true)
    setPrivateError('')
    try {
      const data = await fetchPrivateLocalFleet()
      setPrivateFleet(data)
      onLogCheck(`Inventário privado carregado em memória via Ponte Local (${data.total} repositórios).`)
    } catch (err) {
      setPrivateError(err instanceof Error ? err.message : String(err))
    } finally {
      setPrivateLoading(false)
    }
  }

  const handleImportJsonFile = async (ev: React.ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0]
    ev.target.value = ''
    if (!file) return
    setPrivateError('')
    try {
      const text = await file.text()
      const parsed = parseImportedAuditJson(text)
      setPrivateFleet(parsed)
      onLogCheck(`Inventário privado importado em memória (${parsed.total} repositórios).`)
    } catch (err) {
      setPrivateError(err instanceof Error ? err.message : String(err))
    }
  }

  const filteredPublicRepos = useMemo(() => {
    const list = snapshot?.repos ?? []
    const q = repoQuery.trim().toLowerCase()
    return list.filter((repo) => {
      if (repoFilter === 'live' && !repo.homepage) return false
      if (repoFilter === 'own' && repo.fork) return false
      if (repoFilter === 'forks' && !repo.fork) return false
      if (q) {
        const hay = `${repo.name} ${repo.language} ${repo.topics.join(' ')}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [snapshot, repoFilter, repoQuery])

  const filteredPrivateRepos = useMemo(() => {
    const list = privateFleet?.repos ?? []
    const q = privateQuery.trim().toLowerCase()
    return list.filter((repo) => {
      if (privateFilter === 'private' && repo.visibility !== 'private') return false
      if (privateFilter === 'public' && repo.visibility !== 'public') return false
      if (privateFilter === 'alerts' && !(repo.dependabotAlerts && repo.dependabotAlerts > 0)) {
        return false
      }
      if (q) {
        const hay = `${repo.name} ${repo.language} ${repo.homepage}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [privateFleet, privateFilter, privateQuery])

  const sparkScorePoints = useMemo(
    () => buildSparklinePoints(history.map((h) => h.score), 580, 76),
    [history],
  )
  const sparkLatencyPoints = useMemo(
    () => buildSparklinePoints(history.map((h) => h.avgLatencyMs), 580, 76),
    [history],
  )

  return (
    <div className="fleet-view">
      <div className="page-header">
        <div>
          <h1>{ft.title}</h1>
          <p>{ft.subtitle}</p>
        </div>

        <div className="row-wrap">
          <button
            type="button"
            className={`btn ${mode === 'public' ? 'active-chip' : 'subtle'}`}
            onClick={() => setMode('public')}
          >
            <Globe size={14} />
            {ft.modePublicBtn}
          </button>
          <button
            type="button"
            className={`btn ${mode === 'private' ? 'active-chip' : 'subtle'}`}
            onClick={() => setMode('private')}
          >
            <Lock size={14} />
            {ft.modePrivateBtn}
          </button>
          {mode === 'public' && (
            <button
              type="button"
              className="btn primary"
              onClick={handleManualCheck}
              disabled={checking}
            >
              <RefreshCw size={14} className={checking ? 'spin-icon' : ''} />
              {checking ? ft.checkingBtn : ft.checkNowBtn}
            </button>
          )}
        </div>
      </div>

      {/* Aviso explícito de arquitetura Zero-Vazamento */}
      <div className="fleet-privacy-banner">
        <ShieldCheck size={16} />
        <div>
          <strong>{ft.zeroLeakTitle}:</strong> {ft.zeroLeakBody}
        </div>
      </div>

      {mode === 'public' ? (
        <>
          {errorMsg && (
            <div className="card fleet-alert-card">
              <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
                <span className="row-wrap">
                  <ShieldAlert size={16} />
                  <strong>{errorMsg}</strong>
                </span>
                <button type="button" className="btn sm" onClick={loadPublicData}>
                  {ft.retryBtn}
                </button>
              </div>
            </div>
          )}

          {statusNotice && (
            <div className="card fleet-notice-card">
              <div className="row-wrap">
                <CheckCircle2 size={15} />
                <span>{statusNotice}</span>
              </div>
            </div>
          )}

          {/* KPIs */}
          <div className="stat-grid">
            <div className="stat-card">
              <div className="stat-val accent tabular">
                {snapshot ? `${snapshot.score}/100` : loading ? '...' : '—'}
              </div>
              <div className="stat-label">{ft.kpiScore}</div>
            </div>
            <div className="stat-card">
              <div className="stat-val accent tabular">
                {snapshot ? `${snapshot.summary.sitesUp}/${snapshot.summary.sitesTotal}` : '—'}
              </div>
              <div className="stat-label">{ft.kpiSitesUp}</div>
            </div>
            <div className="stat-card">
              <div className="stat-val accent tabular">
                {snapshot
                  ? `${snapshot.summary.managedHeadersFull}/${snapshot.summary.managedSitesTotal}`
                  : '—'}
              </div>
              <div className="stat-label">{ft.kpiHeadersFull}</div>
            </div>
            <div className="stat-card">
              <div className="stat-val tabular">
                {snapshot ? `${snapshot.summary.avgLatencyMs}ms` : '—'}
              </div>
              <div className="stat-label">{ft.kpiLatency}</div>
            </div>
            <div className="stat-card">
              <div className="stat-val tabular">
                {snapshot ? snapshot.summary.publicReposTotal : '—'}
              </div>
              <div className="stat-label">{ft.kpiPublicRepos}</div>
            </div>
          </div>

          {/* Histórico 24h (Cron Cloudflare Worker) */}
          <section className="card">
            <div className="card-header">
              <div>
                <h2>
                  <Activity size={16} /> {ft.historyTitle}
                </h2>
                <p>{ft.historySubtitle}</p>
              </div>
              <span className="tag neutral tabular">
                {ft.lastCheckLabel}: {snapshot ? formatShortDate(snapshot.checkedAt) : '—'}
              </span>
            </div>

            {history.length === 0 ? (
              <p className="muted-copy">{ft.historyEmpty}</p>
            ) : (
              <div className="fleet-history-grid">
                <div className="fleet-spark-box">
                  <div className="fleet-spark-head">
                    <span>{ft.sparkScoreLabel}</span>
                    <strong className="tabular">
                      {history[history.length - 1]?.score ?? 0}/100
                    </strong>
                  </div>
                  <svg
                    viewBox="0 0 580 76"
                    className="fleet-spark-svg"
                    role="img"
                    aria-label={ft.sparkScoreLabel}
                  >
                    <polyline
                      fill="none"
                      stroke="var(--accent)"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={sparkScorePoints}
                    />
                  </svg>
                </div>

                <div className="fleet-spark-box">
                  <div className="fleet-spark-head">
                    <span>{ft.sparkLatencyLabel}</span>
                    <strong className="tabular">
                      {history[history.length - 1]?.avgLatencyMs ?? 0}ms
                    </strong>
                  </div>
                  <svg
                    viewBox="0 0 580 76"
                    className="fleet-spark-svg"
                    role="img"
                    aria-label={ft.sparkLatencyLabel}
                  >
                    <polyline
                      fill="none"
                      stroke="var(--info)"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={sparkLatencyPoints}
                    />
                  </svg>
                </div>
              </div>
            )}
          </section>

          {/* Sites Públicos Monitorados */}
          <section className="card">
            <div className="card-header">
              <div>
                <h2>
                  <Globe size={16} /> {ft.sitesTitle}
                </h2>
                <p>{ft.sitesSubtitle}</p>
              </div>
              <span className="tag ok">{snapshot?.owner ?? 'EDY075'} · Public Only</span>
            </div>

            <div className="fleet-sites-grid">
              {(snapshot?.sites ?? []).map((site) => {
                const isExpanded = Boolean(expandedSiteIds[site.id])
                return (
                  <article key={site.id} className="fleet-site-card">
                    <div className="fleet-site-top">
                      <div>
                        <div className="fleet-site-name">
                          <strong>{site.name}</strong>
                          <span className="tag neutral">{site.platform}</span>
                        </div>
                        <a
                          href={site.url}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="fleet-site-url"
                        >
                          {site.url}
                          <ExternalLink size={12} />
                        </a>
                      </div>

                      <div className="row-wrap">
                        <span className={`tag ${site.ok ? 'ok' : 'alta'}`}>
                          HTTP {site.status || 'ERR'}
                        </span>
                        <span className="tag neutral tabular">{site.latencyMs}ms</span>
                        <span
                          className={`tag ${
                            site.headers.score >= 6
                              ? 'ok'
                              : site.managedHeaders
                                ? 'alta'
                                : 'baixa'
                          }`}
                        >
                          {site.headers.score}/{site.headers.max}
                        </span>
                      </div>
                    </div>

                    <div className="fleet-header-pills">
                      {ALL_HEADERS.map((hName) => {
                        const present = site.headers.present.includes(hName)
                        return (
                          <span
                            key={hName}
                            className={`fleet-hdr-pill ${present ? 'present' : 'missing'}`}
                            title={hName}
                          >
                            {HEADER_SHORT_LABELS[hName]}
                          </span>
                        )
                      })}
                      {!site.managedHeaders && (
                        <span className="fleet-managed-note">{ft.pagesPlatformNote}</span>
                      )}
                    </div>

                    <div className="fleet-site-footer">
                      <span className="mono muted-copy">{site.repo}</span>
                      <button
                        type="button"
                        className="btn subtle sm"
                        aria-expanded={isExpanded}
                        onClick={() =>
                          setExpandedSiteIds((prev) => ({ ...prev, [site.id]: !prev[site.id] }))
                        }
                      >
                        {isExpanded ? ft.hideHeadersBtn : ft.inspectHeadersBtn}
                      </button>
                    </div>

                    {isExpanded && (
                      <div className="fleet-header-details">
                        {ALL_HEADERS.map((hName) => {
                          const val = site.headers.values[hName]
                          return (
                            <div key={hName} className="fleet-header-row">
                              <span className="mono">{hName}</span>
                              <span className="mono">{val ? val : ft.headerMissingLabel}</span>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </article>
                )
              })}
            </div>
          </section>

          {/* Probe Live URL (SSRF-safe) */}
          <section className="card">
            <div className="card-header">
              <div>
                <h2>
                  <Sparkles size={16} /> {ft.probeTitle}
                </h2>
                <p>{ft.probeSubtitle}</p>
              </div>
              <span className="tag ok">SSRF-Safe Guard</span>
            </div>

            <form className="fleet-probe-form" onSubmit={handleProbeSubmit}>
              <input
                type="url"
                className="input"
                value={probeInput}
                onChange={(e) => setProbeInput(e.target.value)}
                placeholder="https://seu-site-publico.example.com/"
                aria-label={ft.probeInputLabel}
                required
              />
              <button type="submit" className="btn primary" disabled={probing}>
                <Search size={14} />
                {probing ? ft.probingBtn : ft.probeBtn}
              </button>
            </form>

            {probeError && (
              <div className="fleet-probe-error">
                <AlertTriangle size={15} />
                <span>{probeError}</span>
              </div>
            )}

            {probeResult && (
              <div className="fleet-probe-result">
                <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
                  <strong className="mono">{probeResult.finalUrl}</strong>
                  <div className="row-wrap">
                    <span className={`tag ${probeResult.ok ? 'ok' : 'alta'}`}>
                      HTTP {probeResult.status}
                    </span>
                    <span className="tag neutral tabular">{probeResult.latencyMs}ms</span>
                    <span className={`tag ${probeResult.headers.score >= 5 ? 'ok' : 'media'}`}>
                      Headers {probeResult.headers.score}/{probeResult.headers.max}
                    </span>
                  </div>
                </div>
                <div className="fleet-header-pills" style={{ marginTop: 10 }}>
                  {ALL_HEADERS.map((hName) => {
                    const present = probeResult.headers.present.includes(hName)
                    return (
                      <span
                        key={hName}
                        className={`fleet-hdr-pill ${present ? 'present' : 'missing'}`}
                        title={hName}
                      >
                        {HEADER_SHORT_LABELS[hName]}
                      </span>
                    )
                  })}
                </div>
              </div>
            )}
          </section>

          {/* Repositórios Públicos */}
          <section className="card">
            <div className="card-header">
              <div>
                <h2>
                  <Server size={16} /> {ft.reposTitle}
                </h2>
                <p>{ft.reposSubtitle}</p>
              </div>

              <div className="row-wrap">
                {(['all', 'live', 'own', 'forks'] as const).map((fKey) => (
                  <button
                    key={fKey}
                    type="button"
                    className={`btn sm ${repoFilter === fKey ? 'active-chip' : 'subtle'}`}
                    onClick={() => setRepoFilter(fKey)}
                  >
                    {ft.filters[fKey]}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ marginBottom: 14 }}>
              <input
                type="search"
                className="input"
                value={repoQuery}
                onChange={(e) => setRepoQuery(e.target.value)}
                placeholder={ft.searchPlaceholder}
                aria-label={ft.searchPlaceholder}
              />
            </div>

            <div className="fleet-repos-grid">
              {filteredPublicRepos.map((repo) => (
                <article key={repo.fullName} className="fleet-repo-card">
                  <div className="fleet-repo-head">
                    <a
                      href={repo.url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="fleet-repo-name"
                    >
                      {repo.name}
                      <ExternalLink size={12} />
                    </a>
                    <div className="row-wrap">
                      <span className="tag neutral">{repo.language || 'N/A'}</span>
                      {repo.fork && <span className="tag media">Fork</span>}
                      {repo.archived && <span className="tag baixa">Archived</span>}
                    </div>
                  </div>
                  <div className="fleet-repo-meta">
                    <span className="mono">★ {repo.stars}</span>
                    <span>Push: {formatShortDate(repo.pushedAt)}</span>
                    {repo.homepage && (
                      <a
                        href={repo.homepage}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="fleet-live-link"
                      >
                        Live demo <ExternalLink size={11} />
                      </a>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Galeria de Badges SVG + Snippets Markdown */}
          <section className="card">
            <div className="card-header">
              <div>
                <h2>
                  <ShieldCheck size={16} /> {ft.badgesTitle}
                </h2>
                <p>{ft.badgesSubtitle}</p>
              </div>
            </div>

            <div className="fleet-badges-grid">
              {badgeSnippets.map((item) => (
                <div key={item.id} className="fleet-badge-card">
                  <div className="fleet-badge-head">
                    <strong>{item.label}</strong>
                    <button
                      type="button"
                      className="btn sm subtle"
                      onClick={() => handleCopySnippet(item.id, item.markdown)}
                    >
                      {copiedId === item.id ? <Check size={13} /> : <Copy size={13} />}
                      {copiedId === item.id ? ft.copiedBtn : ft.copyMarkdownBtn}
                    </button>
                  </div>
                  <div className="fleet-badge-preview">
                    <img src={item.imageUrl} alt={item.label} loading="lazy" />
                  </div>
                  <pre className="code-block" style={{ fontSize: 11 }}>
                    {item.markdown}
                  </pre>
                </div>
              ))}
            </div>
          </section>
        </>
      ) : (
        /* Modo Privado Local (100% em memória, zero vazamento) */
        <section className="card">
          <div className="card-header">
            <div>
              <h2>
                <Lock size={16} /> {ft.privateTitle}
              </h2>
              <p>{ft.privateSubtitle}</p>
            </div>
            <div className="row-wrap">
              <button
                type="button"
                className="btn primary"
                onClick={handleConnectPrivateBridge}
                disabled={privateLoading}
              >
                <Server size={14} />
                {privateLoading ? ft.connectingBridgeBtn : ft.connectBridgeBtn}
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={14} />
                {ft.importJsonBtn}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                style={{ display: 'none' }}
                onChange={handleImportJsonFile}
              />
            </div>
          </div>

          {privateError && (
            <div className="fleet-probe-error" style={{ marginBottom: 14 }}>
              <ShieldAlert size={15} />
              <span>{privateError}</span>
            </div>
          )}

          {!privateFleet ? (
            <div className="fleet-private-empty">
              <Lock size={28} />
              <h3>{ft.privateEmptyTitle}</h3>
              <p>{ft.privateEmptyBody}</p>
              <pre className="code-block" style={{ maxWidth: 620, width: '100%' }}>
                {'node server/audit-server.mjs\n# Autentique-se na sessão local e clique em "Conectar Ponte Local"'}
              </pre>
            </div>
          ) : (
            <>
              <div className="stat-grid" style={{ marginBottom: 16 }}>
                <div className="stat-card">
                  <div className="stat-val accent tabular">{privateFleet.total}</div>
                  <div className="stat-label">{ft.privateTotal}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-val tabular">{privateFleet.privateCount}</div>
                  <div className="stat-label">{ft.privateCount}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-val accent tabular">{privateFleet.publicCount}</div>
                  <div className="stat-label">{ft.publicCount}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-val tabular">
                    {privateFleet.repos.reduce((acc, r) => acc + (r.dependabotAlerts ?? 0), 0)}
                  </div>
                  <div className="stat-label">{ft.privateAlerts}</div>
                </div>
              </div>

              <div className="row-wrap" style={{ justifyContent: 'space-between', marginBottom: 14 }}>
                <div className="row-wrap">
                  {(['all', 'private', 'public', 'alerts'] as const).map((fKey) => (
                    <button
                      key={fKey}
                      type="button"
                      className={`btn sm ${privateFilter === fKey ? 'active-chip' : 'subtle'}`}
                      onClick={() => setPrivateFilter(fKey)}
                    >
                      {ft.privateFilters[fKey]}
                    </button>
                  ))}
                </div>
                <input
                  type="search"
                  className="input"
                  style={{ maxWidth: 320 }}
                  value={privateQuery}
                  onChange={(e) => setPrivateQuery(e.target.value)}
                  placeholder={ft.searchPlaceholder}
                  aria-label={ft.searchPlaceholder}
                />
              </div>

              <div className="fleet-repos-grid">
                {filteredPrivateRepos.map((repo) => (
                  <article key={repo.fullName} className="fleet-repo-card">
                    <div className="fleet-repo-head">
                      <strong className="fleet-repo-name">{repo.name}</strong>
                      <div className="row-wrap">
                        <span className={`tag ${repo.visibility === 'private' ? 'media' : 'ok'}`}>
                          {repo.visibility === 'private' ? 'Privado' : 'Público'}
                        </span>
                        <span className="tag neutral">{repo.language || 'N/A'}</span>
                      </div>
                    </div>
                    <div className="fleet-repo-meta">
                      <span>Push: {formatShortDate(repo.pushedAt)}</span>
                      {repo.dependabotAlerts !== null && (
                        <span className={`tag ${repo.dependabotAlerts > 0 ? 'alta' : 'ok'}`}>
                          Dependabot: {repo.dependabotAlerts}
                        </span>
                      )}
                      {repo.live && (
                        <span className={`tag ${repo.live.ok ? 'ok' : 'alta'}`}>
                          HTTP {repo.live.status} · {repo.live.headersScore}/6
                        </span>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
        </section>
      )}
    </div>
  )
}
