import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity,
  BookOpen,
  Bot,
  Check,
  ChevronDown,
  FolderGit2,
  GitFork,
  LogOut,
  PanelLeft,
  Search,
  ShieldCheck,
  Sparkles,
  Verified,
} from 'lucide-react'
import catalogIndex from './data/catalog.index.json'
import { REFERENCE_ENGAGEMENT } from './data/domain'
import { LOCALES, THEMES, TRANSLATIONS } from './i18n/translations'
import {
  appendAuditEvent,
  checkForensicServer,
  clearStoredSession,
  fetchAuditEvents,
  loadStoredSession,
  signInOperator,
} from './lib/auditAuth'
import type { CveRecord } from './lib/cveAgent'
import { prefetchPublicFleet } from './lib/fleetClient'
import type { CustomFlowItem } from './lib/workflowGraph'
import type {
  AuditEvent,
  CommandIndexItem,
  Engagement,
  Finding,
  LlmAccountProfile,
  Locale,
  OperatorRole,
  OperatorSession,
  SkillIndexItem,
  TabId,
  ThemeId,
} from './types'
import { LoginView } from './components/LoginView'

const CommandPalette = lazy(() =>
  import('./components/CommandPalette').then((m) => ({ default: m.CommandPalette })),
)

const TAB_PREFETCHERS: Partial<Record<TabId, () => void>> = {
  overview: () => {
    void import('./components/EngagementsView')
  },
  fleet: () => {
    void import('./components/FleetMonitorView')
    prefetchPublicFleet()
  },
  workflow: () => {
    void import('./components/WorkflowMapView')
  },
  agent: () => {
    void import('./components/AgentWorkspaceView')
  },
  catalog: () => {
    void import('./components/CatalogView')
  },
  researcher: () => {
    void import('./components/ResearcherView')
  },
  gate: () => {
    void import('./components/GateValidatorView')
  },
  audit: () => {
    void import('./components/AuditTrailView')
  },
}

const EngagementsView = lazy(() =>
  import('./components/EngagementsView').then((m) => ({ default: m.EngagementsView })),
)
const FleetMonitorView = lazy(() =>
  import('./components/FleetMonitorView').then((m) => ({ default: m.FleetMonitorView })),
)
const WorkflowMapView = lazy(() =>
  import('./components/WorkflowMapView').then((m) => ({ default: m.WorkflowMapView })),
)
const AgentWorkspaceView = lazy(() =>
  import('./components/AgentWorkspaceView').then((m) => ({ default: m.AgentWorkspaceView })),
)
const CatalogView = lazy(() =>
  import('./components/CatalogView').then((m) => ({ default: m.CatalogView })),
)
const ResearcherView = lazy(() =>
  import('./components/ResearcherView').then((m) => ({ default: m.ResearcherView })),
)
const GateValidatorView = lazy(() =>
  import('./components/GateValidatorView').then((m) => ({ default: m.GateValidatorView })),
)
const AuditTrailView = lazy(() =>
  import('./components/AuditTrailView').then((m) => ({ default: m.AuditTrailView })),
)

const STORAGE_ENGAGEMENTS = 'edy-appsec-engagements-v2'
const STORAGE_CUSTOM_NODES = 'edy-appsec-flow-custom-v2'
const STORAGE_ACCOUNTS = 'edy-appsec-llm-accounts-v1'
const STORAGE_THEME = 'edy-appsec-theme-v2'
const STORAGE_LOCALE = 'edy-appsec-locale-v2'
const STORAGE_LOCAL_LOGOUT = 'edy-appsec-local-signed-out'

const DEFAULT_ACCOUNTS: LlmAccountProfile[] = [
  {
    id: 'acc-openrouter',
    label: 'OpenRouter Principal',
    providerId: 'openrouter',
    endpoint: 'https://openrouter.ai/api/v1/chat/completions',
    model: 'openai/gpt-4.1-mini',
    role: 'both',
    sessionApiKey: '',
    lastStatus: 'idle',
  },
  {
    id: 'acc-openai-codex',
    label: 'OpenAI / Codex API',
    providerId: 'openai',
    endpoint: 'https://api.openai.com/v1/chat/completions',
    model: 'gpt-4.1',
    role: 'audit',
    sessionApiKey: '',
    lastStatus: 'idle',
  },
  {
    id: 'acc-gemini',
    label: 'Google Gemini Studio',
    providerId: 'gemini',
    endpoint: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    model: 'gemini-2.5-flash',
    role: 'chat',
    sessionApiKey: '',
    lastStatus: 'idle',
  },
]

function loadInitialAccounts(): LlmAccountProfile[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_ACCOUNTS)
    if (raw) {
      const parsed = JSON.parse(raw) as Array<Omit<LlmAccountProfile, 'sessionApiKey'>>
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((a) => ({ ...a, sessionApiKey: '', lastStatus: 'idle' }))
      }
    }
  } catch {
    // ignore
  }
  return DEFAULT_ACCOUNTS
}

const SKILLS = catalogIndex.skills as SkillIndexItem[]
const COMMANDS = catalogIndex.commands as CommandIndexItem[]
const VALID_TABS: TabId[] = ['overview', 'fleet', 'workflow', 'agent', 'catalog', 'researcher', 'gate', 'audit']
const VALID_THEMES: ThemeId[] = ['linen', 'obsidian', 'slate', 'espresso']
const VALID_LOCALES: Locale[] = ['pt-BR', 'en', 'es']

function isLocalEnvironment(): boolean {
  return ['127.0.0.1', 'localhost'].includes(window.location.hostname)
}

function getInitialTheme(): ThemeId {
  const q = new URLSearchParams(window.location.search).get('theme') as ThemeId | null
  if (q && VALID_THEMES.includes(q)) return q
  const saved = window.localStorage.getItem(STORAGE_THEME) as ThemeId | null
  return saved && VALID_THEMES.includes(saved) ? saved : 'linen'
}

function getInitialLocale(): Locale {
  const q = new URLSearchParams(window.location.search).get('lang') as Locale | null
  if (q && VALID_LOCALES.includes(q)) return q
  const saved = window.localStorage.getItem(STORAGE_LOCALE) as Locale | null
  return saved && VALID_LOCALES.includes(saved) ? saved : 'pt-BR'
}

function getInitialTab(): TabId {
  const q = new URLSearchParams(window.location.search).get('tab') as TabId | null
  return q && VALID_TABS.includes(q) ? q : 'overview'
}

function loadInitialEngagements(): Engagement[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_ENGAGEMENTS)
    if (raw) {
      const parsed = JSON.parse(raw) as Engagement[]
      if (Array.isArray(parsed) && parsed.length > 0) {
        const hasRef = parsed.some((e) => e.id === REFERENCE_ENGAGEMENT.id)
        return hasRef ? parsed : [REFERENCE_ENGAGEMENT, ...parsed]
      }
    }
  } catch {
    // ignore
  }
  return [REFERENCE_ENGAGEMENT]
}

function loadCustomNodes(): Record<string, CustomFlowItem[]> {
  try {
    const raw = window.localStorage.getItem(STORAGE_CUSTOM_NODES)
    if (raw) return JSON.parse(raw) as Record<string, CustomFlowItem[]>
  } catch {
    // ignore
  }
  return {}
}

function getInitialSession(): OperatorSession | null {
  const stored = loadStoredSession()
  if (stored) return stored
  const params = new URLSearchParams(window.location.search)
  const explicitlyLoggedOut = window.sessionStorage.getItem(STORAGE_LOCAL_LOGOUT) === '1'
  if (explicitlyLoggedOut || params.get('login') === '1') {
    return null
  }
  if (isLocalEnvironment()) {
    return {
      id: 'op-local-edy',
      name: 'Edmilson Gomes',
      email: 'edmilson@edy-security.local',
      role: 'admin',
      signedAt: new Date().toISOString(),
      consentAccepted: true,
      mode: 'local-demo',
      clientInfo: 'Sessão local automática',
    }
  }
  return {
    id: 'op-public-demo',
    name: 'Edmilson Gomes',
    email: 'demo@edy-appsec.public',
    role: 'auditor',
    signedAt: new Date().toISOString(),
    consentAccepted: true,
    mode: 'local-demo',
    clientInfo: 'Sessão demo pública automática',
  }
}

const GROUP_LABELS: Record<Locale, [string, string, string]> = {
  'pt-BR': ['Exploração', 'Inteligência & IA', 'Validação & Provas'],
  en: ['Exploration', 'Intelligence & AI', 'Validation & Proofs'],
  es: ['Exploración', 'Inteligencia e IA', 'Validación y Pruebas'],
}

export function App() {
  const [theme, setTheme] = useState<ThemeId>(getInitialTheme)
  const [themeMenuOpen, setThemeMenuOpen] = useState(false)
  const themeMenuRef = useRef<HTMLDivElement | null>(null)

  const [locale, setLocale] = useState<Locale>(getInitialLocale)
  const [activeTab, setActiveTab] = useState<TabId>(getInitialTab)
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() => window.innerWidth > 960)
  const [paletteOpen, setPaletteOpen] = useState<boolean>(false)
  const [serverOnline, setServerOnline] = useState<boolean>(false)

  const [session, setSession] = useState<OperatorSession | null>(getInitialSession)
  const [auditEvents, setAuditEvents] = useState<AuditEvent[]>([])

  const [engagements, setEngagements] = useState<Engagement[]>(loadInitialEngagements)
  const [activeEngagementId, setActiveEngagementId] = useState<string>(REFERENCE_ENGAGEMENT.id)
  const [selectedSkillIds, setSelectedSkillIds] = useState<string[]>([
    'bb-methodology',
    'hunt-ssrf',
    'hunt-auth-bypass',
    'hunt-file-upload',
    'triage-validation',
  ])
  const [customNodesByEng, setCustomNodesByEng] =
    useState<Record<string, CustomFlowItem[]>>(loadCustomNodes)
  const [cvesByEng, setCvesByEng] = useState<Record<string, CveRecord[]>>({})
  const [accounts, setAccounts] = useState<LlmAccountProfile[]>(loadInitialAccounts)
  const [activeAccountId, setActiveAccountId] = useState<string>(() => loadInitialAccounts()[0].id)

  // Persiste apenas metadados das contas LLM (NUNCA salva sessionApiKey em localStorage)
  useEffect(() => {
    try {
      const safeMeta = accounts.map(({ sessionApiKey: _omit, lastStatus: _s, lastLatencyMs: _l, lastMessage: _m, ...rest }) => rest)
      window.localStorage.setItem(STORAGE_ACCOUNTS, JSON.stringify(safeMeta))
    } catch {
      // ignore
    }
  }, [accounts])

  const t = TRANSLATIONS[locale]
  const currentThemeMeta = THEMES.find((th) => th.id === theme) ?? THEMES[0]

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    window.localStorage.setItem(STORAGE_THEME, theme)
  }, [theme])

  useEffect(() => {
    document.documentElement.lang = locale
    window.localStorage.setItem(STORAGE_LOCALE, locale)
  }, [locale])

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (themeMenuRef.current && !themeMenuRef.current.contains(e.target as Node)) {
        setThemeMenuOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((open) => !open)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onDocClick)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  useEffect(() => {
    checkForensicServer().then(setServerOnline)
    fetchAuditEvents().then(setAuditEvents)
  }, [])

  // Carrega cases privados SOMENTE em ambiente local (via middleware dev /__local-private-cases.json, fora do Git e fora do dist/)
  useEffect(() => {
    if (!isLocalEnvironment()) return
    fetch('/__local-private-cases.json')
      .then((r) => (r.ok ? r.json() : []))
      .then((privateCases: Engagement[]) => {
        if (!Array.isArray(privateCases) || privateCases.length === 0) return
        setEngagements((prev) => {
          const existingIds = new Set(prev.map((e) => e.id))
          const missing = privateCases.filter((c) => !existingIds.has(c.id))
          return missing.length > 0 ? [...prev, ...missing] : prev
        })
      })
      .catch(() => {
        // em modo estático/build o endpoint não existe e segue normalmente apenas com EDY-CRM
      })
  }, [])

  useEffect(() => {
    if (isLocalEnvironment() && session && auditEvents.length === 0) {
      appendAuditEvent({
        session,
        action: 'AUTH_LOGIN',
        targetName: 'EDY AppSec Workbench',
        summary: 'Sessão local iniciada (admin) com Termo de Uso Autorizado ativo.',
      })
        .then(setAuditEvents)
        .catch(() => {})
    }
  }, [session, auditEvents.length])

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_ENGAGEMENTS, JSON.stringify(engagements))
    } catch {
      // ignore
    }
  }, [engagements])

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_CUSTOM_NODES, JSON.stringify(customNodesByEng))
    } catch {
      // ignore
    }
  }, [customNodesByEng])

  const activeEngagement = useMemo(
    () => engagements.find((e) => e.id === activeEngagementId) ?? engagements[0],
    [engagements, activeEngagementId],
  )

  const activeCves = cvesByEng[activeEngagement.id] ?? []

  const selectedSkills = useMemo(
    () => SKILLS.filter((s) => selectedSkillIds.includes(s.id)),
    [selectedSkillIds],
  )

  const recordAudit = async (
    action: AuditEvent['action'],
    targetName: string,
    summary: string,
  ) => {
    if (!session) return
    const next = await appendAuditEvent({ session, action, targetName, summary })
    setAuditEvents(next)
  }

  const handleLogin = async (data: {
    name: string
    email: string
    password: string
    role: OperatorRole
    consentAccepted: boolean
  }) => {
    window.sessionStorage.removeItem(STORAGE_LOCAL_LOGOUT)
    const { session: s, events } = await signInOperator(data)
    setSession(s)
    setAuditEvents(events)
  }

  const handleLogout = async () => {
    if (session) {
      const next = await appendAuditEvent({
        session,
        action: 'AUTH_LOGOUT',
        targetName: activeEngagement.name,
        summary: 'Sessão encerrada pelo operador.',
      })
      setAuditEvents(next)
    }
    window.sessionStorage.setItem(STORAGE_LOCAL_LOGOUT, '1')
    clearStoredSession()
    setSession(null)
  }

  const toggleSkill = (skillId: string) => {
    setSelectedSkillIds((prev) =>
      prev.includes(skillId) ? prev.filter((id) => id !== skillId) : [...prev, skillId],
    )
  }

  const ensureSkillSelected = (skillId: string) => {
    setSelectedSkillIds((prev) => (prev.includes(skillId) ? prev : [...prev, skillId]))
  }

  const handleCreateEngagement = (eng: Engagement, suggestedSkills?: string[]) => {
    setEngagements((prev) => [eng, ...prev])
    setActiveEngagementId(eng.id)
    if (suggestedSkills && suggestedSkills.length > 0) {
      setSelectedSkillIds(suggestedSkills)
    }
    recordAudit(
      eng.authorizedExplicitly ? 'TARGET_AUTHORIZED' : 'TARGET_CREATED',
      eng.name,
      `Alvo cadastrado (${eng.type}) · autorização explícita: ${eng.authorizedExplicitly ? 'SIM' : 'PENDENTE'}.`,
    )
  }

  const handleUpdateFinding = (findingId: string, patch: Partial<Finding>) => {
    setEngagements((prev) =>
      prev.map((eng) =>
        eng.id === activeEngagement.id
          ? {
              ...eng,
              findings: eng.findings.map((f) => (f.id === findingId ? { ...f, ...patch } : f)),
            }
          : eng,
      ),
    )
    recordAudit(
      'FINDING_VALIDATED',
      activeEngagement.name,
      `Re-teste atualizado em ${findingId}: status=${patch.status || 'atualizado'}.`,
    )
  }

  const handleExportOwnerReport = async () => {
    if (!session) return
    const { buildOwnerHtmlReport, downloadTextFile } = await import('./lib/reportGenerator')
    const html = buildOwnerHtmlReport({ engagement: activeEngagement, session })
    downloadTextFile(`resumo-dono-${activeEngagement.id}.html`, html, 'text/html;charset=utf-8')
    recordAudit(
      'DATA_EXPORTED',
      activeEngagement.name,
      'Relatório simplificado para o dono do aplicativo exportado em HTML.',
    )
  }

  const handleImportFindings = (imported: Finding[], sourceLabel: string) => {
    if (!imported.length) return
    setEngagements((prev) =>
      prev.map((eng) => {
        if (eng.id !== activeEngagement.id) return eng
        const existingIds = new Set(eng.findings.map((f) => f.id))
        const deduped = imported.map((f, idx) =>
          existingIds.has(f.id) ? { ...f, id: `${f.id}-${Date.now().toString().slice(-3)}${idx}` } : f,
        )
        return { ...eng, findings: [...eng.findings, ...deduped] }
      }),
    )
    recordAudit(
      'FINDING_VALIDATED',
      activeEngagement.name,
      `${imported.length} achado(s) importados de ${sourceLabel}.`,
    )
  }

  const handleExportWorkspaceSnapshot = async () => {
    const { downloadTextFile } = await import('./lib/reportGenerator')
    const snapshot = {
      schema: 'edy-appsec-workspace-v1',
      exportedAt: new Date().toISOString(),
      engagements,
      customNodesByEng,
      selectedSkillIds,
    }
    const stamp = new Date().toISOString().slice(0, 10)
    downloadTextFile(
      `edy-appsec-workspace-${stamp}.json`,
      JSON.stringify(snapshot, null, 2),
      'application/json;charset=utf-8',
    )
    recordAudit(
      'DATA_EXPORTED',
      activeEngagement.name,
      `Backup completo do workspace exportado (${engagements.length} alvos, sem chaves de API).`,
    )
  }

  const handleImportWorkspaceSnapshot = (rawJson: string) => {
    const parsed = JSON.parse(rawJson) as {
      engagements?: Engagement[]
      customNodesByEng?: Record<string, CustomFlowItem[]>
      selectedSkillIds?: string[]
    }
    if (!parsed || !Array.isArray(parsed.engagements) || parsed.engagements.length === 0) {
      throw new Error('Arquivo JSON inválido: esperado backup do EDY AppSec Workbench.')
    }
    setEngagements((prev) => {
      const byId = new Map<string, Engagement>()
      for (const e of prev) byId.set(e.id, e)
      for (const incoming of parsed.engagements!) {
        if (incoming && incoming.id && incoming.name) {
          byId.set(incoming.id, incoming)
        }
      }
      return [...byId.values()]
    })
    if (parsed.customNodesByEng && typeof parsed.customNodesByEng === 'object') {
      setCustomNodesByEng((prev) => ({ ...prev, ...parsed.customNodesByEng }))
    }
    if (Array.isArray(parsed.selectedSkillIds) && parsed.selectedSkillIds.length > 0) {
      setSelectedSkillIds(parsed.selectedSkillIds)
    }
    recordAudit(
      'TARGET_CREATED',
      activeEngagement.name,
      `Backup do workspace restaurado com ${parsed.engagements.length} alvo(s).`,
    )
  }

  const handleExportEngagement = () => {
    const blob = new Blob([JSON.stringify(activeEngagement, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `auditoria-${activeEngagement.id}.json`
    a.click()
    URL.revokeObjectURL(url)
    recordAudit('DATA_EXPORTED', activeEngagement.name, 'Exportação do dossiê em JSON.')
  }

  const handleExportHtmlReport = async () => {
    if (!session) return
    const { buildHtmlReport, downloadTextFile } = await import('./lib/reportGenerator')
    const html = buildHtmlReport({
      engagement: activeEngagement,
      session,
      cves: activeCves,
      auditEvents,
    })
    downloadTextFile(`relatorio-appsec-${activeEngagement.id}.html`, html, 'text/html;charset=utf-8')
    recordAudit('DATA_EXPORTED', activeEngagement.name, 'Relatório executivo e técnico exportado em HTML.')
  }

  const handleExportPdfReport = async () => {
    if (!session) return
    const { buildHtmlReport, openPrintablePdfReport } = await import('./lib/reportGenerator')
    const html = buildHtmlReport({
      engagement: activeEngagement,
      session,
      cves: activeCves,
      auditEvents,
    })
    openPrintablePdfReport(html)
    recordAudit('DATA_EXPORTED', activeEngagement.name, 'Relatório executivo e técnico gerado para PDF.')
  }

  const handleExportTextReport = async () => {
    if (!session) return
    const { buildMarkdownReport, downloadTextFile } = await import('./lib/reportGenerator')
    const md = buildMarkdownReport({
      engagement: activeEngagement,
      session,
      cves: activeCves,
      auditEvents,
    })
    downloadTextFile(`relatorio-appsec-${activeEngagement.id}.md`, md, 'text/markdown;charset=utf-8')
    recordAudit('DATA_EXPORTED', activeEngagement.name, 'Relatório executivo e técnico exportado em Markdown.')
  }

  const handleSaveFinding = (finding: Finding) => {
    setEngagements((prev) =>
      prev.map((eng) =>
        eng.id === activeEngagement.id
          ? { ...eng, findings: [...eng.findings, finding] }
          : eng,
      ),
    )
    recordAudit(
      'FINDING_VALIDATED',
      activeEngagement.name,
      `${finding.id} (${finding.severity.toUpperCase()} · CVSS ${finding.cvss}) — ${finding.title}`,
    )
  }

  const handleAddCustomNode = (item: CustomFlowItem) => {
    setCustomNodesByEng((prev) => ({
      ...prev,
      [activeEngagement.id]: [...(prev[activeEngagement.id] ?? []), item],
    }))
    recordAudit(
      'FLOW_NODE_ADDED',
      activeEngagement.name,
      `Nó (${item.kind}) adicionado ao mapa: ${item.title}`,
    )
  }

  if (!session) {
    return (
      <LoginView
        t={t}
        locale={locale}
        theme={theme}
        serverOnline={serverOnline}
        onChangeLocale={setLocale}
        onChangeTheme={setTheme}
        onSubmit={handleLogin}
      />
    )
  }

  const [g1, g2, g3] = GROUP_LABELS[locale]

  const navGroups: {
    label: string
    items: { id: TabId; badge?: string; icon: typeof FolderGit2 }[]
  }[] = [
    {
      label: g1,
      items: [
        { id: 'overview', badge: String(engagements.length), icon: FolderGit2 },
        { id: 'fleet', badge: 'Live', icon: Activity },
        { id: 'workflow', badge: String(activeEngagement.findings.length), icon: GitFork },
      ],
    },
    {
      label: g2,
      items: [
        { id: 'agent', badge: activeCves.length > 0 ? `${activeCves.length} CVE` : 'Live', icon: Bot },
        { id: 'catalog', badge: `${SKILLS.length}+${COMMANDS.length}`, icon: BookOpen },
        { id: 'researcher', badge: String(selectedSkillIds.length), icon: Sparkles },
      ],
    },
    {
      label: g3,
      items: [
        { id: 'gate', badge: '7Q', icon: Verified },
        { id: 'audit', badge: String(auditEvents.length), icon: ShieldCheck },
      ],
    },
  ]

  const switchTab = (tab: TabId) => {
    setActiveTab(tab)
    if (window.innerWidth <= 960) setSidebarOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="app-frame">
      <header className="topbar">
        <div className="topbar-left">
          <button
            type="button"
            className="btn subtle sm"
            onClick={() => setSidebarOpen((o) => !o)}
            title={t.topbar.toggleSidebar}
            aria-label={t.topbar.toggleSidebar}
          >
            <PanelLeft size={16} />
          </button>

          <div className="brand-mark">
            <div className="brand-emblem">EA</div>
            <span className="brand-name">{t.appName}</span>
          </div>

          <div className="target-select-wrap">
            <span>{t.topbar.activeTarget}:</span>
            <select
              className="target-select"
              value={activeEngagement.id}
              onChange={(e) => setActiveEngagementId(e.target.value)}
              aria-label={t.topbar.activeTarget}
            >
              {engagements.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="topbar-right">
          <button
            type="button"
            className="btn subtle sm"
            onClick={() => setPaletteOpen(true)}
            title="Busca rápida (Ctrl+K)"
            aria-label="Abrir paleta de comandos (Ctrl+K)"
          >
            <Search size={13} />
            <span className="mono" style={{ fontSize: 11 }}>Ctrl+K</span>
          </button>

          {/* Seletor de 3 Idiomas */}
          <div className="segmented" role="group" aria-label={t.topbar.language}>
            {LOCALES.map((loc) => (
              <button
                key={loc.id}
                type="button"
                className={`seg-btn ${locale === loc.id ? 'active' : ''}`}
                onClick={() => setLocale(loc.id)}
                title={loc.label}
              >
                {loc.short}
              </button>
            ))}
          </div>

          {/* Dropdown elegante de Temas (com amostra + nome do tema) */}
          <div className="theme-dropdown" ref={themeMenuRef}>
            <button
              type="button"
              className="theme-trigger"
              onClick={() => setThemeMenuOpen((o) => !o)}
              aria-expanded={themeMenuOpen}
            >
              <span
                className="theme-swatch-pair"
                style={{ background: currentThemeMeta.swatchBg }}
              >
                <span
                  className="theme-swatch-core"
                  style={{ background: currentThemeMeta.swatchAccent }}
                />
              </span>
              <span>{currentThemeMeta.labels[locale]}</span>
              <ChevronDown size={13} color="var(--muted)" />
            </button>

            {themeMenuOpen && (
              <div className="theme-menu" role="menu">
                {THEMES.map((th) => (
                  <button
                    key={th.id}
                    type="button"
                    role="menuitem"
                    className={`theme-option ${theme === th.id ? 'active' : ''}`}
                    onClick={() => {
                      setTheme(th.id)
                      setThemeMenuOpen(false)
                    }}
                  >
                    <span className="row-wrap" style={{ gap: 8 }}>
                      <span
                        className="theme-swatch-pair"
                        style={{ background: th.swatchBg }}
                      >
                        <span
                          className="theme-swatch-core"
                          style={{ background: th.swatchAccent }}
                        />
                      </span>
                      <span>{th.labels[locale]}</span>
                    </span>
                    {theme === th.id && <Check size={14} />}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="operator-pill">
            <ShieldCheck size={14} color="var(--accent)" />
            <strong>{session.name}</strong>
          </div>

          <button
            type="button"
            className="btn subtle sm"
            onClick={handleLogout}
            title={t.topbar.logout}
            aria-label={t.topbar.logout}
          >
            <LogOut size={14} />
          </button>
        </div>
      </header>

      <div className={`workspace-grid ${sidebarOpen ? '' : 'sidebar-collapsed'}`}>
        {sidebarOpen && (
          <aside className="sidebar">
            <nav className="nav-stack" aria-label="Menu principal">
              {navGroups.map((group) => (
                <div key={group.label} className="nav-group">
                  <div className="nav-group-label">{group.label}</div>
                  {group.items.map(({ id, badge, icon: Icon }) => {
                    const item = t.nav[id]
                    return (
                      <button
                        key={id}
                        type="button"
                        className={`nav-card ${activeTab === id ? 'active' : ''}`}
                        onClick={() => switchTab(id)}
                        onMouseEnter={() => TAB_PREFETCHERS[id]?.()}
                        onFocus={() => TAB_PREFETCHERS[id]?.()}
                      >
                        <span className="nav-icon-wrap">
                          <Icon size={16} />
                        </span>
                        <span className="nav-text">
                          <span className="nav-title-row">
                            <span className="nav-title">{item.title}</span>
                            {badge && <span className="nav-badge tabular">{badge}</span>}
                          </span>
                          <span className="nav-hint">{item.hint}</span>
                        </span>
                      </button>
                    )
                  })}
                </div>
              ))}
            </nav>

            <div className="sidebar-footer">
              <div className="mode-indicator">
                <span className="mode-dot" />
                {session.mode === 'server' ? t.topbar.serverMode : t.topbar.localDemoMode}
              </div>
              <div>
                <strong>{session.name}</strong> · {t.roles[session.role]}
              </div>
              <div className="mono" style={{ fontSize: 10.5, color: 'var(--muted)' }}>
                Claude-BugHunter · {catalogIndex.sourceCommit}
              </div>
            </div>
          </aside>
        )}

        <main className="content-area">
          <Suspense
            fallback={
              <div className="card view-skeleton" aria-busy="true" aria-label="Carregando módulo">
                <div className="fleet-skeleton-bar" style={{ width: '36%', height: 22 }} />
                <div className="fleet-skeleton-bar" style={{ width: '64%', height: 14 }} />
                <div className="fleet-skeleton-grid">
                  <div className="fleet-skeleton-box" />
                  <div className="fleet-skeleton-box" />
                  <div className="fleet-skeleton-box" />
                </div>
              </div>
            }
          >
            {activeTab === 'overview' && (
              <EngagementsView
                t={t}
                engagements={engagements}
                activeEngagement={activeEngagement}
                onSelectEngagement={setActiveEngagementId}
                onCreateEngagement={handleCreateEngagement}
                onUpdateFinding={handleUpdateFinding}
                onImportFindings={handleImportFindings}
                onExportWorkspaceSnapshot={handleExportWorkspaceSnapshot}
                onImportWorkspaceSnapshot={handleImportWorkspaceSnapshot}
                onExportEngagement={handleExportEngagement}
                onExportHtmlReport={handleExportHtmlReport}
                onExportPdfReport={handleExportPdfReport}
                onExportTextReport={handleExportTextReport}
                onExportOwnerReport={handleExportOwnerReport}
                onOpenWorkflowMap={() => switchTab('workflow')}
                onOpenAgent={() => switchTab('agent')}
              />
            )}

            {activeTab === 'fleet' && (
              <FleetMonitorView
                t={t}
                onLogCheck={(summary) =>
                  recordAudit('FLEET_CHECK_RUN', 'EDY Fleet Monitor', summary)
                }
              />
            )}

            {activeTab === 'workflow' && (
              <WorkflowMapView
                t={t}
                engagement={activeEngagement}
                selectedSkills={selectedSkills}
                customItems={customNodesByEng[activeEngagement.id] ?? []}
                onAddCustomItem={handleAddCustomNode}
                onSelectSkillForResearch={ensureSkillSelected}
                onNavigateTab={(tab) => switchTab(tab)}
              />
            )}

            {activeTab === 'agent' && (
              <AgentWorkspaceView
                engagement={activeEngagement}
                session={session}
                auditEvents={auditEvents}
                cves={activeCves}
                accounts={accounts}
                activeAccountId={activeAccountId}
                onSelectAccount={setActiveAccountId}
                onUpdateCves={(next) =>
                  setCvesByEng((prev) => ({ ...prev, [activeEngagement.id]: next }))
                }
                onLogAction={(action, summary) =>
                  recordAudit(action, activeEngagement.name, summary)
                }
              />
            )}

            {activeTab === 'catalog' && (
              <CatalogView
                t={t}
                skills={SKILLS}
                commands={COMMANDS}
                selectedSkillIds={selectedSkillIds}
                onToggleSkill={toggleSkill}
                onGoToResearcher={() => switchTab('researcher')}
              />
            )}

            {activeTab === 'researcher' && (
              <ResearcherView
                t={t}
                engagement={activeEngagement}
                selectedSkills={selectedSkills}
                accounts={accounts}
                activeAccountId={activeAccountId}
                onChangeAccounts={setAccounts}
                onSelectAccount={setActiveAccountId}
                onRemoveSkill={toggleSkill}
                onOpenCatalog={() => switchTab('catalog')}
                onOpenEngagements={() => switchTab('overview')}
                onLogResearch={(prov, mod, count) =>
                  recordAudit(
                    'LLM_RESEARCH_RUN',
                    activeEngagement.name,
                    `Análise executada via ${prov} (${mod}) com ${count} skill(s).`,
                  )
                }
                onLogPromptCopy={() =>
                  recordAudit(
                    'PROMPT_COPIED',
                    activeEngagement.name,
                    `Prompt estruturado copiado para Codex/Claude com ${selectedSkillIds.length} skill(s).`,
                  )
                }
              />
            )}

            {activeTab === 'gate' && (
              <GateValidatorView
                t={t}
                engagement={activeEngagement}
                onSaveFinding={handleSaveFinding}
                onOpenWorkflowMap={() => switchTab('workflow')}
              />
            )}

            {activeTab === 'audit' && (
              <AuditTrailView
                t={t}
                session={session}
                events={auditEvents}
                skillsCount={SKILLS.length}
                commandsCount={COMMANDS.length}
                sourceCommit={catalogIndex.sourceCommit}
                onLogExport={(fmt) =>
                  recordAudit(
                    'DATA_EXPORTED',
                    activeEngagement.name,
                    `Pacote de provas forenses SHA-256 exportado em ${fmt}.`,
                  )
                }
              />
            )}
          </Suspense>
        </main>
      </div>

      {paletteOpen && (
        <Suspense fallback={null}>
          <CommandPalette
            open={paletteOpen}
            onClose={() => setPaletteOpen(false)}
            t={t}
            locale={locale}
            engagements={engagements}
            skills={SKILLS}
            onSelectTab={switchTab}
            onSelectEngagement={setActiveEngagementId}
            onSelectTheme={setTheme}
            onSelectLocale={setLocale}
            onPickSkill={ensureSkillSelected}
          />
        </Suspense>
      )}
    </div>
  )
}

export default App
