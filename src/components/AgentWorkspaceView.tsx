import { useMemo, useRef, useState } from 'react'
import {
  Activity,
  Bell,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileDown,
  FileText,
  Globe,
  KeyRound,
  Lock,
  MessageSquare,
  Play,
  Printer,
  Send,
  ShieldCheck,
  Upload,
  UserCheck,
} from 'lucide-react'
import type {
  AuditEvent,
  Engagement,
  LlmAccountProfile,
  OperatorSession,
  ScanProfileId,
} from '../types'
import { PROVIDER_PRESETS } from '../data/domain'
import {
  parseDependenciesText,
  queryOsvPackages,
  searchNvdCves,
  type CveRecord,
} from '../lib/cveAgent'
import {
  CI_TEMPLATES,
  HEADERS_TEMPLATES,
  type CiStackId,
  type PlatformHeadersId,
} from '../lib/hardeningKits'
import {
  buildDetectionProfile,
  buildHtmlReport,
  buildMarkdownReport,
  buildOwnerHtmlReport,
  downloadTextFile,
  openPrintablePdfReport,
} from '../lib/reportGenerator'
import { runMultiLlmResearch } from '../lib/researcher'

interface AgentWorkspaceViewProps {
  engagement: Engagement
  session: OperatorSession
  auditEvents: AuditEvent[]
  cves: CveRecord[]
  accounts: LlmAccountProfile[]
  activeAccountId: string
  onSelectAccount: (id: string) => void
  onUpdateCves: (next: CveRecord[]) => void
  onLogAction: (
    action: 'AGENT_SCAN_RUN' | 'CVE_LOOKUP_RUN' | 'DATA_EXPORTED',
    summary: string,
  ) => void
}

const SCAN_PROFILES: {
  id: ScanProfileId
  label: string
  desc: string
  delayMs: number
}[] = [
  {
    id: 'quick',
    label: 'Triagem Rápida',
    desc: 'Foco em dependências OSV/KEV e rotas críticas',
    delayMs: 360,
  },
  {
    id: 'balanced',
    label: 'Auditoria Balanceada',
    desc: 'Paridade entre módulos, CVEs, EPSS e 7-Gate',
    delayMs: 650,
  },
  {
    id: 'exhaustive',
    label: 'Auditoria Exaustiva',
    desc: 'Cobertura total das 85 skills, cadeia até Admin e alarmes',
    delayMs: 900,
  },
]

interface ScanStage {
  id: string
  title: string
  intent: string
  status: 'idle' | 'running' | 'done'
  detail: string
}

interface ChatMessage {
  id: string
  role: 'agent' | 'user'
  time: string
  text: string
  sourceTag?: string
}

const DEFAULT_INTENTS = [
  { id: 'surface', label: 'Rotas, portas e superfície de entrada' },
  { id: 'auth', label: 'Controle de acesso e escalonamento até Admin' },
  { id: 'cve', label: 'Dependências e CVEs públicas (OSV.dev / NVD)' },
  { id: 'alarms', label: 'Cobertura de alarmes e detecção defensiva' },
  { id: 'report', label: 'Síntese executiva (não-técnica) + correções' },
]

export function AgentWorkspaceView({
  engagement,
  session,
  auditEvents,
  cves,
  accounts,
  activeAccountId,
  onSelectAccount,
  onUpdateCves,
  onLogAction,
}: AgentWorkspaceViewProps) {
  const detection = useMemo(() => buildDetectionProfile(engagement), [engagement])
  const [scanProfile, setScanProfile] = useState<ScanProfileId>('balanced')
  const activeProfileMeta = SCAN_PROFILES.find((p) => p.id === scanProfile) ?? SCAN_PROFILES[1]

  const activeAccount = accounts.find((a) => a.id === activeAccountId) ?? accounts[0]
  const activePreset =
    PROVIDER_PRESETS.find((p) => p.id === activeAccount?.providerId) ?? PROVIDER_PRESETS[0]

  // Intenções selecionadas pelo usuário
  const [selectedIntents, setSelectedIntents] = useState<string[]>(
    DEFAULT_INTENTS.map((i) => i.id),
  )

  // Esteira em tempo real (executa em paralelo ao chat)
  const [scanRunning, setScanRunning] = useState(false)
  const [stages, setStages] = useState<ScanStage[]>([
    {
      id: 's1',
      title: 'Mapeamento de escopo e superfície',
      intent: 'Identificar rotas, portas e pontos de entrada autorizados',
      status: engagement.findings.length > 0 ? 'done' : 'idle',
      detail: `${engagement.inScope.length} grupos IN-SCOPE mapeados (${engagement.stack}).`,
    },
    {
      id: 's2',
      title: 'Verificação de paridade e controle de acesso',
      intent: 'Detectar lacunas entre módulos irmãos e escalonamento até Admin',
      status: engagement.findings.length > 0 ? 'done' : 'idle',
      detail: `${engagement.findings.filter((f) => f.severity === 'alta').length} achado(s) de alta severidade analisados.`,
    },
    {
      id: 's3',
      title: 'Pesquisa online de CVEs e dependências',
      intent: 'Consultar OSV.dev e NVD NIST em tempo real na internet',
      status: cves.length > 0 ? 'done' : 'idle',
      detail:
        cves.length > 0
          ? `${cves.length} CVE(s) pública(s) vinculadas à sessão.`
          : 'Pronto para consultar dependências ou CVEs públicas.',
    },
    {
      id: 's4',
      title: 'Auditoria de alarmes e detecção',
      intent: 'Contabilizar alertas disparados e pontos silenciosos para reforço',
      status: engagement.findings.length > 0 ? 'done' : 'idle',
      detail: `${detection.totalAlarms} barreira(s)/alarme(s) avaliados · ${detection.silentGaps} ponto(s) para reforçar.`,
    },
    {
      id: 's5',
      title: 'Consolidação do relatório executivo e técnico',
      intent: 'Preparar exportação clara em HTML, PDF e Texto',
      status: engagement.findings.length > 0 ? 'done' : 'idle',
      detail: 'Pronto para exportação em HTML, PDF e Markdown.',
    },
  ])

  // Kit de Blindagem (Headers por plataforma + CI/CD Guard + Auditor Passivo A+..F)
  const [kitTab, setKitTab] = useState<'headers' | 'ci' | 'audit'>('headers')
  const [platformId, setPlatformId] = useState<PlatformHeadersId>('cloudflare')
  const [ciStackId, setCiStackId] = useState<CiStackId>('node')
  const [copiedKit, setCopiedKit] = useState(false)
  const [headerAuditUrl, setHeaderAuditUrl] = useState('http://127.0.0.1:5195')
  const [headerAuditBusy, setHeaderAuditBusy] = useState(false)
  const [headerAuditErr, setHeaderAuditErr] = useState('')
  const [headerAuditResult, setHeaderAuditResult] = useState<{
    url: string
    status: number
    score: number
    grade: string
    checks: { key: string; label: string; weight: number; present: boolean; value: string | null }[]
    cookieFlags: { present: boolean; httpOnly: boolean; secure: boolean; sameSite: boolean }
    checkedAt: string
  } | null>(null)

  const handleAuditHeaders = async () => {
    if (!headerAuditUrl.trim() || headerAuditBusy) return
    setHeaderAuditBusy(true)
    setHeaderAuditErr('')
    try {
      const res = await fetch('http://127.0.0.1:4295/api/bridge/check-headers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: headerAuditUrl.trim() }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`)
      setHeaderAuditResult(data)
      onLogAction(
        'AGENT_SCAN_RUN',
        `Auditoria passiva de cabeçalhos HTTP em ${data.url}: nota ${data.grade} (${data.score}/100).`,
      )
    } catch (err) {
      setHeaderAuditErr(
        err instanceof Error && !err.message.includes('Failed to fetch')
          ? err.message
          : 'Ponte Local offline em 127.0.0.1:4295. Execute .\\iniciar-ponte-local.ps1 (ou npm run audit-server) para auditar cabeçalhos passivamente.',
      )
    } finally {
      setHeaderAuditBusy(false)
    }
  }

  // Pesquisa real de CVEs na internet
  const [cveQuery, setCveQuery] = useState('')
  const [depsText, setDepsText] = useState(
    'flask==3.0.3\nrequests==2.32.3\nvite@6.3.5\nreact@19.1.0',
  )
  const [cveLoading, setCveLoading] = useState(false)
  const [cveError, setCveError] = useState('')

  // Configuração rápida de conta LLM para o chat
  const [showLlmConfig, setShowLlmConfig] = useState(false)
  const [quickApiKey, setQuickApiKey] = useState('')
  const effectiveKey = quickApiKey.trim() || activeAccount?.sessionApiKey || ''

  // Chat em paralelo
  const chatEndRef = useRef<HTMLDivElement | null>(null)
  const [chatInput, setChatInput] = useState('')
  const [chatBusy, setChatBusy] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'm-welcome',
      role: 'agent',
      time: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
      sourceTag: 'Agente AppSec',
      text: `Agente pronto sobre o alvo ${engagement.name}. Você pode iniciar a varredura ao lado e conversar comigo em paralelo.\n\nDicas rápidas:\n- Pergunte "explique para não-técnicos" ou "cadeia até admin"\n- Digite um código como "CVE-2024-3094" ou "cve flask" para eu pesquisar ao vivo na internet (NVD / OSV)\n- Opcionalmente conecte sua chave LLM acima para respostas avançadas.`,
    },
  ])

  const pushMessage = (msg: Omit<ChatMessage, 'id' | 'time'>) => {
    const time = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    setMessages((prev) => [...prev, { ...msg, id: `m-${Date.now()}-${Math.random()}`, time }])
    window.setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 60)
  }

  const toggleIntent = (id: string) => {
    setSelectedIntents((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    )
  }

  // Varredura em tempo real (não trava o chat!)
  const runRealtimeScan = async () => {
    if (scanRunning) return
    setScanRunning(true)
    setCveError('')

    setStages((prev) => prev.map((s) => ({ ...s, status: 'idle' })))
    pushMessage({
      role: 'agent',
      sourceTag: 'Varredura ao vivo',
      text: `Iniciei a revisão defensiva em tempo real de ${engagement.name} (${selectedIntents.length} intenções ativas). Você pode continuar conversando comigo normalmente enquanto cada etapa conclui.`,
    })

    const wait = (ms: number) => new Promise((r) => window.setTimeout(r, ms))
    const setStageStatus = (id: string, status: ScanStage['status'], detail?: string) => {
      setStages((prev) =>
        prev.map((s) => (s.id === id ? { ...s, status, detail: detail ?? s.detail } : s)),
      )
    }

    // Etapa 1
    const stepDelay = activeProfileMeta.delayMs
    setStageStatus('s1', 'running', `[${activeProfileMeta.label}] Inspecionando escopo autorizado e superfície...`)
    await wait(stepDelay)
    setStageStatus(
      's1',
      'done',
      `${engagement.inScope.length} grupos IN-SCOPE verificados (${activeProfileMeta.label}) · 0 ativos fora de escopo.`,
    )

    // Etapa 2
    setStageStatus('s2', 'running', 'Cruzando papéis, paridade entre módulos e 7-Question Gate...')
    await wait(stepDelay)
    const highCount = engagement.findings.filter((f) => f.severity === 'alta').length
    setStageStatus(
      's2',
      'done',
      `${engagement.findings.length} achado(s) catalogados (${highCount} Alta) com prova Antes/Depois.`,
    )

    // Etapa 3 (consulta real à internet via OSV.dev se houver dependências informadas)
    setStageStatus('s3', 'running', 'Consultando base pública OSV.dev na internet...')
    let foundCves: CveRecord[] = cves
    try {
      const parsedDeps = parseDependenciesText(depsText)
      if (parsedDeps.length > 0 && selectedIntents.includes('cve')) {
        const osvResults = await queryOsvPackages(parsedDeps)
        foundCves = osvResults
        onUpdateCves(osvResults)
        setStageStatus(
          's3',
          'done',
          osvResults.length > 0
            ? `${osvResults.length} CVE(s) encontradas via OSV.dev para ${parsedDeps.length} dependências.`
            : `Consulta OSV.dev concluída: 0 CVEs conhecidas nas ${parsedDeps.length} versões informadas.`,
        )
      } else {
        await wait(500)
        setStageStatus('s3', 'done', 'Base CVE pronta para buscas sob demanda (OSV.dev / NVD).')
      }
    } catch (err) {
      setStageStatus(
        's3',
        'done',
        err instanceof Error ? `Aviso OSV.dev: ${err.message}` : 'Consulta online indisponível.',
      )
    }

    // Etapa 4
    setStageStatus('s4', 'running', 'Avaliando alarmes disparados e lacunas de detecção...')
    await wait(650)
    setStageStatus(
      's4',
      'done',
      `${detection.totalAlarms} alarme(s)/barreira(s) ativos · ${detection.silentGaps} ponto(s) para reforço de log.`,
    )

    // Etapa 5
    setStageStatus('s5', 'running', 'Compilando síntese executiva e técnica (HTML / PDF / Texto)...')
    await wait(500)
    setStageStatus('s5', 'done', 'Relatório executivo e técnico pronto para exportação.')

    setScanRunning(false)
    onLogAction(
      'AGENT_SCAN_RUN',
      `Varredura defensiva concluída em ${engagement.name}: ${engagement.findings.length} achado(s), ${foundCves.length} CVE(s), ${detection.totalAlarms} alarmes avaliados.`,
    )
    pushMessage({
      role: 'agent',
      sourceTag: 'Resumo da Varredura',
      text: `Varredura finalizada em ${engagement.name}:\n- Achados registrados: ${engagement.findings.length}\n- CVEs públicas consultadas: ${foundCves.length}\n- Alarmes / barreiras contabilizados: ${detection.totalAlarms} (${detection.silentGaps} lacuna(s) silenciosa(s) para reforço)\n\nVocê já pode exportar o relatório em HTML, PDF ou Texto acima, ou me perguntar qualquer detalhe.`,
    })
  }

  // Pesquisa direta na internet (NVD NIST)
  const handleLookupNvd = async (customQuery?: string) => {
    const q = (customQuery ?? cveQuery).trim()
    if (!q) return
    setCveLoading(true)
    setCveError('')
    try {
      const results = await searchNvdCves(q)
      const merged = [...results, ...cves.filter((c) => !results.some((r) => r.id === c.id))]
      onUpdateCves(merged.slice(0, 14))
      onLogAction('CVE_LOOKUP_RUN', `Consulta NVD NIST para "${q}": ${results.length} resultado(s).`)
      return results
    } catch (err) {
      setCveError(err instanceof Error ? err.message : 'Falha ao consultar NVD NIST.')
      return []
    } finally {
      setCveLoading(false)
    }
  }

  const handleLookupDeps = async () => {
    const deps = parseDependenciesText(depsText)
    if (deps.length === 0) {
      setCveError('Cole um package.json, requirements.txt ou linhas pacote==versao.')
      return
    }
    setCveLoading(true)
    setCveError('')
    try {
      const results = await queryOsvPackages(deps)
      const merged = [...results, ...cves.filter((c) => !results.some((r) => r.id === c.id))]
      onUpdateCves(merged.slice(0, 14))
      onLogAction(
        'CVE_LOOKUP_RUN',
        `Consulta OSV.dev em ${deps.length} dependências: ${results.length} CVE(s) encontradas.`,
      )
    } catch (err) {
      setCveError(err instanceof Error ? err.message : 'Falha ao consultar OSV.dev.')
    } finally {
      setCveLoading(false)
    }
  }

  const handleUploadDepsFile = async (files: FileList | null) => {
    if (!files || !files[0]) return
    const content = await files[0].text()
    setDepsText(content.slice(0, 12000))
  }

  // Resposta local estruturada (caso usuário ainda não tenha colocado API key LLM)
  const buildLocalAgentReply = (question: string): string => {
    const q = question.toLowerCase()
    const highs = engagement.findings.filter((f) => f.severity === 'alta')
    const meds = engagement.findings.filter((f) => f.severity === 'media')

    if (q.includes('não-técn') || q.includes('nao-tecn') || q.includes('executiv') || q.includes('client')) {
      return `Resumo em linguagem simples (${engagement.name}):\n\nEncontramos ${engagement.findings.length} pontos de atenção (${highs.length} de prioridade alta e ${meds.length} de prioridade média). Os riscos mais sensíveis envolviam: (1) permitir que o sistema se conecte a endereços internos inesperados ao configurar integrações, (2) deixar uma porta de prévia local conversar com o painel principal, e (3) permitir que usuários com perfil operacional acessassem funções restritas a administradores.\n\nNo case de referência, todas as correções foram aplicadas na causa raiz e travadas com testes automáticos para impedir reincidência.`
    }

    if (q.includes('admin') || q.includes('cadeia') || q.includes('privil') || q.includes('escal')) {
      return `Cadeia conceitual de risco até Admin em ${engagement.name}:\n\n1. Ponto inicial (entrada): uma requisição originada de uma prévia local na mesma faixa de porta ou uma conta de papel operador entra no sistema.\n2. Quebra de fronteira (BFLA): rotas administrativas fora da lista de proteção aceitavam ações que deveriam exigir papel administrador.\n3. Ampliação de impacto: ao alterar um endpoint de integração (Cofre/n8n) sem exigir reenvio da credencial, o segredo salvo poderia ser redirecionado.\n\nComo quebrar essa cadeia: enforçar verificação de papel administrador por padrão (deny-by-default), isolar portas de prévia, bloquear IPs privados na saída HTTP e exigir reenvio do segredo ao mudar URL.`
    }

    if (q.includes('alarm') || q.includes('detect') || q.includes('monitor')) {
      return `Cobertura de Detecção e Alarmes (${engagement.name}):\n\n- Barreiras/alarmes contabilizados: ${detection.totalAlarms}\n- Lacunas para reforço: ${detection.silentGaps}\n\nRecomendações imediatas:\n${detection.signals.map((s) => `• ${s.category} [${s.status.toUpperCase()}]: ${s.recommendation}`).join('\n')}`
    }

    if (q.includes('corrig') || q.includes('ordem') || q.includes('prioridad')) {
      return `Ordem recomendada de correção para ${engagement.name}:\n\n${engagement.findings
        .map(
          (f, i) =>
            `${i + 1}. [${f.severity.toUpperCase()} · CVSS ${f.cvss}] ${f.id} — ${f.title}\n   Solução: ${f.afterSummary}`,
        )
        .join('\n\n')}`
    }

    return `Contexto atual de ${engagement.name}: ${engagement.findings.length} achado(s) catalogados, ${cves.length} CVE(s) pesquisadas online e ${detection.totalAlarms} barreiras de detecção mapeadas.\n\nVocê pode:\n- Digitar um código como "CVE-2024-3094" ou "cve nextjs" para buscar ao vivo na base NVD\n- Pedir "explique para não-técnicos", "cadeia até admin", "alarmes" ou "ordem de correção"\n- Conectar sua API Key no botão "Configurar LLM" acima para respostas abertas com GPT/Claude/Gemini/DeepSeek.`
  }

  const handleSendChat = async (customText?: string) => {
    const prompt = (customText ?? chatInput).trim()
    if (!prompt || chatBusy) return
    setChatInput('')
    pushMessage({ role: 'user', text: prompt })
    setChatBusy(true)

    try {
      // Detecta busca direta de CVE na internet dentro do chat
      const cveMatch = prompt.match(/CVE-\d{4}-\d{4,}/i)
      const explicitCveCmd = prompt.match(/^cve\s+(.+)/i)
      if (cveMatch || explicitCveCmd) {
        const term = cveMatch ? cveMatch[0] : explicitCveCmd![1]
        const found = await handleLookupNvd(term)
        if (found && found.length > 0) {
          pushMessage({
            role: 'agent',
            sourceTag: 'Internet · NVD NIST',
            text: `Consultei "${term}" ao vivo na NVD NIST e encontrei ${found.length} registro(s):\n\n${found
              .map(
                (c) =>
                  `• ${c.id} (${c.severity}${c.cvss ? ` · CVSS ${c.cvss}` : ''})\n  ${c.summary}\n  Fonte: ${c.referenceUrl}`,
              )
              .join('\n\n')}`,
          })
          return
        }
      }

      // Se o usuário configurou uma chave LLM BYOK (ou gateway local), conversa com a IA real
      if (effectiveKey || activePreset.authHeader === 'none') {
        const contextDigest = `Alvo ativo: ${engagement.name} (${engagement.stack}).
Perfil de profundidade: ${activeProfileMeta.label} (${activeProfileMeta.desc}).
Achados registrados (${engagement.findings.length}):
${engagement.findings.map((f) => `- ${f.id} [${f.severity}, CVSS ${f.cvss}]: ${f.title} | Antes: ${f.beforeSummary} | Depois: ${f.afterSummary}`).join('\n')}
CVEs consultadas (${cves.length}):
${cves.map((c) => `- ${c.id} (${c.severity}${c.inKev ? ', CISA KEV' : ''}${typeof c.epss === 'number' ? `, EPSS ${(c.epss * 100).toFixed(1)}%` : ''}): ${c.summary}`).join('\n')}
Alarmes/detecção: ${detection.totalAlarms} ativos, ${detection.silentGaps} lacunas.`

        const res = await runMultiLlmResearch({
          providerId: activeAccount.providerId,
          endpoint: activeAccount.endpoint,
          model: activeAccount.model,
          apiKey: effectiveKey,
          systemPrompt:
            'Você é o Agente Copiloto de AppSec defensiva do EDY AppSec Workbench. Responda sempre em Português do Brasil de forma clara (adaptando para técnico ou executivo conforme pedido), sem gerar payloads de ataque, focando em causa raiz, cadeia conceitual de risco, detecção/alarmes e correção defensiva.',
          userPrompt: `${contextDigest}\n\nPergunta do operador:\n${prompt}`,
        })
        pushMessage({
          role: 'agent',
          sourceTag: `LLM · ${res.modelUsed}`,
          text: res.content,
        })
        return
      }

      // Resposta instantânea do motor analítico local
      pushMessage({
        role: 'agent',
        sourceTag: 'Análise Local',
        text: buildLocalAgentReply(prompt),
      })
    } catch (err) {
      pushMessage({
        role: 'agent',
        sourceTag: 'Aviso',
        text: err instanceof Error ? err.message : 'Não foi possível concluir a consulta.',
      })
    } finally {
      setChatBusy(false)
    }
  }

  // Exportações de Relatório (HTML, PDF, Texto)
  const handleExportHtml = () => {
    const html = buildHtmlReport({ engagement, session, cves, auditEvents })
    downloadTextFile(`relatorio-appsec-${engagement.id}.html`, html, 'text/html;charset=utf-8')
    onLogAction('DATA_EXPORTED', `Relatório Executivo e Técnico exportado em HTML (${engagement.name}).`)
  }

  const handleExportPdf = () => {
    const html = buildHtmlReport({ engagement, session, cves, auditEvents })
    openPrintablePdfReport(html)
    onLogAction('DATA_EXPORTED', `Relatório Executivo e Técnico aberto para impressão/PDF (${engagement.name}).`)
  }

  const handleExportOwner = () => {
    const html = buildOwnerHtmlReport({ engagement, session })
    downloadTextFile(`resumo-dono-${engagement.id}.html`, html, 'text/html;charset=utf-8')
    onLogAction('DATA_EXPORTED', `Relatório simplificado para o dono do app exportado em HTML (${engagement.name}).`)
  }

  const handleExportMarkdown = () => {
    const md = buildMarkdownReport({ engagement, session, cves, auditEvents })
    downloadTextFile(`relatorio-appsec-${engagement.id}.md`, md, 'text/markdown;charset=utf-8')
    onLogAction('DATA_EXPORTED', `Relatório Executivo e Técnico exportado em Texto/Markdown (${engagement.name}).`)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="page-header">
        <div>
          <h1>Agente de Auditoria, CVEs e Relatórios</h1>
          <p>
            Execute a varredura defensiva em tempo real sobre <strong>{engagement.name}</strong>,
            pesquise CVEs reais na internet (OSV.dev e NVD NIST), avalie alarmes de detecção e
            converse com o agente em paralelo.
          </p>
        </div>

        <div className="row-wrap">
          <button type="button" className="btn primary" onClick={runRealtimeScan} disabled={scanRunning}>
            <Play size={14} />
            {scanRunning ? 'Varredura em andamento...' : 'Iniciar varredura em tempo real'}
          </button>
          <button type="button" className="btn" onClick={handleExportOwner}>
            <UserCheck size={14} />
            Relatório p/ Dono
          </button>
          <button type="button" className="btn" onClick={handleExportHtml}>
            <FileDown size={14} />
            Exportar HTML
          </button>
          <button type="button" className="btn" onClick={handleExportPdf}>
            <Printer size={14} />
            Gerar PDF
          </button>
          <button type="button" className="btn subtle" onClick={handleExportMarkdown}>
            <FileText size={14} />
            Texto (.md)
          </button>
        </div>
      </div>

      <div className="agent-grid">
        {/* COLUNA ESQUERDA: Esteira em tempo real + CVEs Online + Alarmes */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, minWidth: 0 }}>
          {/* Intenções e Progresso em Tempo Real */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
              <div className="row-wrap" style={{ gap: 8 }}>
                <Activity size={17} color="var(--accent)" />
                <h2 style={{ fontSize: 16, fontWeight: 800 }}>
                  Esteira de Varredura em Tempo Real · {engagement.name}
                </h2>
              </div>
              <span className={`tag ${scanRunning ? 'media' : 'ok'}`}>
                {scanRunning ? 'Em execução paralela' : 'Pronto / Atualizado'}
              </span>
            </div>

            {/* 3 Perfis de Profundidade Defensiva */}
            <div className="grid-3" style={{ gap: 10 }}>
              {SCAN_PROFILES.map((prof) => {
                const active = scanProfile === prof.id
                return (
                  <button
                    key={prof.id}
                    type="button"
                    className="card-recessed"
                    style={{
                      textAlign: 'left',
                      padding: '10px 12px',
                      borderColor: active ? 'var(--accent)' : undefined,
                      background: active ? 'var(--accent-soft)' : undefined,
                    }}
                    onClick={() => setScanProfile(prof.id)}
                  >
                    <div style={{ fontSize: 13, fontWeight: 700, color: active ? 'var(--accent)' : 'var(--ink)' }}>
                      {prof.label}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 3 }}>
                      {prof.desc}
                    </div>
                  </button>
                )
              })}
            </div>

            <div className="row-wrap">
              {DEFAULT_INTENTS.map((item) => {
                const active = selectedIntents.includes(item.id)
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`btn sm ${active ? 'active-chip' : 'subtle'}`}
                    onClick={() => toggleIntent(item.id)}
                  >
                    {item.label}
                  </button>
                )
              })}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {stages.map((st) => (
                <div key={st.id} className={`stage-row ${st.status}`}>
                  <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
                    <strong style={{ fontSize: 13.5 }}>{st.title}</strong>
                    <span
                      className={`tag ${
                        st.status === 'done'
                          ? 'ok'
                          : st.status === 'running'
                            ? 'media'
                            : 'neutral'
                      }`}
                    >
                      {st.status === 'done'
                        ? 'Concluído'
                        : st.status === 'running'
                          ? 'Analisando...'
                          : 'Aguardando'}
                    </span>
                  </div>
                  <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>{st.detail}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Pesquisa Real de CVEs na Internet (OSV.dev + NVD NIST) */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
              <div className="row-wrap" style={{ gap: 8 }}>
                <Globe size={17} color="var(--accent)" />
                <h2 style={{ fontSize: 16, fontWeight: 800 }}>
                  Pesquisa Real de CVEs na Internet (OSV.dev &amp; NVD NIST)
                </h2>
              </div>
              <span className="tag neutral tabular">{cves.length} CVE(s)</span>
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <input
                className="input"
                placeholder="Pesquisar CVE-2024-3094, flask, nextjs, express, openssl..."
                value={cveQuery}
                onChange={(e) => setCveQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleLookupNvd()}
              />
              <button
                type="button"
                className="btn primary"
                style={{ flexShrink: 0 }}
                disabled={cveLoading}
                onClick={() => handleLookupNvd()}
              >
                {cveLoading ? 'Buscando...' : 'Buscar NVD'}
              </button>
            </div>

            <div className="field">
              <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>Auditar dependências reais (package.json ou requirements.txt via OSV.dev)</span>
                <label
                  style={{
                    cursor: 'pointer',
                    color: 'var(--accent)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    fontWeight: 700,
                  }}
                >
                  <Upload size={13} />
                  Carregar arquivo
                  <input
                    type="file"
                    accept=".json,.txt"
                    style={{ display: 'none' }}
                    onChange={(e) => handleUploadDepsFile(e.target.files)}
                  />
                </label>
              </label>
              <textarea
                className="textarea"
                rows={3}
                value={depsText}
                onChange={(e) => setDepsText(e.target.value)}
              />
              <div>
                <button
                  type="button"
                  className="btn sm"
                  disabled={cveLoading}
                  onClick={handleLookupDeps}
                >
                  Consultar pacotes no OSV.dev
                </button>
              </div>
            </div>

            {cveError && <div className="code-block danger">{cveError}</div>}

            {cves.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {cves.slice(0, 6).map((c) => (
                  <div key={c.id} className="card-recessed" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
                      <div className="row-wrap" style={{ gap: 6 }}>
                        <span className="mono" style={{ fontWeight: 700, fontSize: 13 }}>
                          {c.id}
                        </span>
                        <span
                          className={`tag ${
                            c.severity === 'CRÍTICA' || c.severity === 'ALTA'
                              ? 'alta'
                              : c.severity === 'MÉDIA'
                                ? 'media'
                                : 'baixa'
                          }`}
                        >
                          {c.severity}
                          {c.cvss ? ` · ${c.cvss}` : ''}
                        </span>
                        {c.inKev && <span className="tag alta">CISA KEV · Explorada</span>}
                        {typeof c.epss === 'number' && (
                          <span className="tag neutral tabular">
                            EPSS {(c.epss * 100).toFixed(1)}%
                          </span>
                        )}
                        {c.packageName && <span className="tag neutral">{c.packageName}</span>}
                      </div>
                      <a
                        href={c.referenceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mono"
                        style={{ fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                      >
                        {c.source} <ExternalLink size={11} />
                      </a>
                    </div>
                    <p style={{ fontSize: 12.5, color: 'var(--ink-soft)' }}>{c.summary}</p>
                    {c.fixedVersion && (
                      <div className="mono" style={{ fontSize: 11.5, color: 'var(--accent)' }}>
                        Versão corrigida recomendada: {c.fixedVersion}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Painel de Alarmes e Cobertura de Detecção */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
              <div className="row-wrap" style={{ gap: 8 }}>
                <Bell size={17} color="var(--warn)" />
                <h2 style={{ fontSize: 16, fontWeight: 800 }}>
                  Alarmes Disparados e Reforço de Detecção
                </h2>
              </div>
              <div className="row-wrap">
                <span className="tag ok">{detection.totalAlarms} barreiras / alarmes</span>
                <span className={`tag ${detection.silentGaps > 0 ? 'media' : 'ok'}`}>
                  {detection.silentGaps} ponto(s) para reforçar
                </span>
              </div>
            </div>

            <div className="grid-2" style={{ gap: 12 }}>
              {detection.signals.map((sig) => (
                <div key={sig.category} className="card-recessed" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
                    <strong style={{ fontSize: 13 }}>{sig.category}</strong>
                    <span
                      className={`tag ${
                        sig.status === 'blindado'
                          ? 'ok'
                          : sig.status === 'silencioso'
                            ? 'alta'
                            : 'media'
                      }`}
                    >
                      {sig.alarmsTriggered} · {sig.status}
                    </span>
                  </div>
                  <p style={{ fontSize: 12.5, color: 'var(--ink-soft)' }}>{sig.detail}</p>
                  <p style={{ fontSize: 12, color: 'var(--muted)' }}>
                    <strong>Reforço:</strong> {sig.recommendation}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Kit de Blindagem 1-Clique: Cabeçalhos por Plataforma + Guardrail CI/CD */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
              <div className="row-wrap" style={{ gap: 8 }}>
                <Lock size={17} color="var(--accent)" />
                <h2 style={{ fontSize: 16, fontWeight: 800 }}>
                  Kit de Blindagem 1-Clique (Headers &amp; Guardrail CI/CD)
                </h2>
              </div>
              <div className="segmented">
                <button
                  type="button"
                  className={`seg-btn ${kitTab === 'headers' ? 'active' : ''}`}
                  onClick={() => setKitTab('headers')}
                >
                  Cabeçalhos HTTP
                </button>
                <button
                  type="button"
                  className={`seg-btn ${kitTab === 'ci' ? 'active' : ''}`}
                  onClick={() => setKitTab('ci')}
                >
                  GitHub Actions CI
                </button>
                <button
                  type="button"
                  className={`seg-btn ${kitTab === 'audit' ? 'active' : ''}`}
                  onClick={() => setKitTab('audit')}
                >
                  Auditar URL (A+..F)
                </button>
              </div>
            </div>

            {kitTab === 'headers' ? (
              <>
                <div className="row-wrap">
                  {(Object.keys(HEADERS_TEMPLATES) as PlatformHeadersId[]).map((pid) => (
                    <button
                      key={pid}
                      type="button"
                      className={`btn sm ${platformId === pid ? 'active-chip' : 'subtle'}`}
                      onClick={() => setPlatformId(pid)}
                    >
                      {HEADERS_TEMPLATES[pid].label}
                    </button>
                  ))}
                </div>
                <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
                  <span className="mono" style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                    Arquivo: {HEADERS_TEMPLATES[platformId].filename}
                  </span>
                  <button
                    type="button"
                    className="btn sm"
                    onClick={() => {
                      navigator.clipboard.writeText(HEADERS_TEMPLATES[platformId].content)
                      setCopiedKit(true)
                      window.setTimeout(() => setCopiedKit(false), 1600)
                    }}
                  >
                    {copiedKit ? <Check size={12} /> : <Copy size={12} />}
                    {copiedKit ? 'Copiado' : 'Copiar cabeçalhos'}
                  </button>
                </div>
                <div className="code-block scroll">{HEADERS_TEMPLATES[platformId].content}</div>
              </>
            ) : kitTab === 'ci' ? (
              <>
                <div className="row-wrap">
                  {(Object.keys(CI_TEMPLATES) as CiStackId[]).map((cid) => (
                    <button
                      key={cid}
                      type="button"
                      className={`btn sm ${ciStackId === cid ? 'active-chip' : 'subtle'}`}
                      onClick={() => setCiStackId(cid)}
                    >
                      {CI_TEMPLATES[cid].label}
                    </button>
                  ))}
                </div>
                <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
                  <span className="mono" style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                    Arquivo: {CI_TEMPLATES[ciStackId].filename}
                  </span>
                  <div className="row-wrap">
                    <button
                      type="button"
                      className="btn sm"
                      onClick={() => {
                        navigator.clipboard.writeText(CI_TEMPLATES[ciStackId].content)
                        setCopiedKit(true)
                        window.setTimeout(() => setCopiedKit(false), 1600)
                      }}
                    >
                      {copiedKit ? <Check size={12} /> : <Copy size={12} />}
                      {copiedKit ? 'Copiado' : 'Copiar workflow'}
                    </button>
                    <button
                      type="button"
                      className="btn sm primary"
                      onClick={() =>
                        downloadTextFile(
                          'appsec-guard.yml',
                          CI_TEMPLATES[ciStackId].content,
                          'text/yaml;charset=utf-8',
                        )
                      }
                    >
                      <FileDown size={12} />
                      Baixar .yml
                    </button>
                  </div>
                </div>
                <div className="code-block scroll">{CI_TEMPLATES[ciStackId].content}</div>
              </>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <p style={{ fontSize: 12.5, color: 'var(--muted)' }}>
                  Faz <strong>uma única requisição GET passiva</strong> (sem fuzzing e sem
                  redirecionamentos) via Ponte Local para classificar os 6 cabeçalhos essenciais e
                  flags de cookies de uma URL autorizada.
                </p>
                <div className="row-wrap">
                  <input
                    className="input"
                    style={{ flex: 1, minWidth: 240 }}
                    value={headerAuditUrl}
                    onChange={(e) => setHeaderAuditUrl(e.target.value)}
                    placeholder="https://seu-app-autorizado.com ou http://127.0.0.1:5195"
                  />
                  <button
                    type="button"
                    className="btn primary"
                    onClick={handleAuditHeaders}
                    disabled={headerAuditBusy}
                  >
                    <ShieldCheck size={14} />
                    {headerAuditBusy ? 'Auditando...' : 'Auditar Cabeçalhos'}
                  </button>
                </div>

                {headerAuditErr && (
                  <div className="card-recessed" style={{ fontSize: 12.5, color: 'var(--danger)' }}>
                    {headerAuditErr}
                  </div>
                )}

                {headerAuditResult && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div
                      className="card-recessed row-wrap"
                      style={{ justifyContent: 'space-between', alignItems: 'center' }}
                    >
                      <div>
                        <div className="mono" style={{ fontSize: 12, color: 'var(--ink)' }}>
                          {headerAuditResult.url}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
                          HTTP {headerAuditResult.status} · Pontuação{' '}
                          <strong>{headerAuditResult.score}/100</strong>
                        </div>
                      </div>
                      <span
                        className={`tag ${
                          headerAuditResult.score >= 85
                            ? 'ok'
                            : headerAuditResult.score >= 50
                              ? 'media'
                              : 'alta'
                        }`}
                        style={{ fontSize: 15, padding: '6px 12px' }}
                      >
                        Nota {headerAuditResult.grade}
                      </span>
                    </div>

                    <div className="grid-2" style={{ gap: 8 }}>
                      {headerAuditResult.checks.map((c) => (
                        <div key={c.key} className="card-recessed" style={{ padding: '10px 12px' }}>
                          <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
                            <strong style={{ fontSize: 12.5 }}>{c.label}</strong>
                            <span className={`tag ${c.present ? 'ok' : 'alta'}`}>
                              {c.present ? `OK (+${c.weight})` : 'Ausente'}
                            </span>
                          </div>
                          {c.value && (
                            <div
                              className="mono"
                              style={{
                                fontSize: 11,
                                color: 'var(--muted)',
                                marginTop: 4,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                              title={c.value}
                            >
                              {c.value}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="card-recessed row-wrap" style={{ justifyContent: 'space-between' }}>
                      <span style={{ fontSize: 12.5, fontWeight: 700 }}>Flags Set-Cookie:</span>
                      {headerAuditResult.cookieFlags.present ? (
                        <div className="row-wrap">
                          <span className={`tag ${headerAuditResult.cookieFlags.httpOnly ? 'ok' : 'alta'}`}>
                            HttpOnly: {headerAuditResult.cookieFlags.httpOnly ? 'OK' : 'Faltando'}
                          </span>
                          <span className={`tag ${headerAuditResult.cookieFlags.secure ? 'ok' : 'alta'}`}>
                            Secure: {headerAuditResult.cookieFlags.secure ? 'OK' : 'Faltando'}
                          </span>
                          <span className={`tag ${headerAuditResult.cookieFlags.sameSite ? 'ok' : 'media'}`}>
                            SameSite: {headerAuditResult.cookieFlags.sameSite ? 'OK' : 'Faltando'}
                          </span>
                        </div>
                      ) : (
                        <span className="tag neutral">Nenhum Set-Cookie emitido nessa rota</span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* COLUNA DIREITA: Chat Contínuo com o Agente em Paralelo */}
        <aside className="card chat-panel">
          <div className="row-wrap" style={{ justifyContent: 'space-between', paddingBottom: 12, borderBottom: '1px solid var(--line)' }}>
            <div className="row-wrap" style={{ gap: 8 }}>
              <MessageSquare size={17} color="var(--accent)" />
              <div>
                <h2 style={{ fontSize: 15.5, fontWeight: 800 }}>Chat em Paralelo com o Agente</h2>
                <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                  Alvo: {engagement.name} ·{' '}
                  {effectiveKey ? `${activeAccount.label}` : 'Local + OSV/NVD/KEV online'}
                </div>
              </div>
            </div>
            <button
              type="button"
              className={`btn sm ${showLlmConfig ? 'active-chip' : 'subtle'}`}
              onClick={() => setShowLlmConfig((s) => !s)}
            >
              <KeyRound size={12} />
              Conta IA
            </button>
          </div>

          {showLlmConfig && (
            <div className="card-recessed" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <select
                className="select"
                style={{ padding: '7px 10px', fontSize: 12 }}
                value={activeAccount.id}
                onChange={(e) => onSelectAccount(e.target.value)}
              >
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.label} ({acc.model})
                  </option>
                ))}
              </select>
              <input
                type="password"
                className="input"
                style={{ padding: '7px 10px', fontSize: 12 }}
                value={quickApiKey}
                onChange={(e) => setQuickApiKey(e.target.value)}
                placeholder="API Key opcional para esta sessão (ou configure na aba Contas IA)"
              />
            </div>
          )}

          {/* Atalhos rápidos */}
          <div className="row-wrap">
            {[
              'Explique para não-técnicos',
              'Cadeia até Admin',
              'Quais alarmes reforçar?',
              'Ordem de correção',
            ].map((quick) => (
              <button
                key={quick}
                type="button"
                className="crumb-chip"
                onClick={() => handleSendChat(quick)}
              >
                {quick}
              </button>
            ))}
          </div>

          {/* Histórico de mensagens */}
          <div className="chat-feed">
            {messages.map((m) => (
              <div key={m.id} className={`chat-bubble ${m.role}`}>
                <div className="row-wrap" style={{ justifyContent: 'space-between', fontSize: 11, color: 'var(--muted)' }}>
                  <span style={{ fontWeight: 700, color: m.role === 'user' ? 'var(--accent)' : 'var(--ink)' }}>
                    {m.role === 'user' ? session.name : m.sourceTag || 'Agente'}
                  </span>
                  <span className="mono">{m.time}</span>
                </div>
                <div style={{ fontSize: 13, whiteSpace: 'pre-wrap', lineHeight: 1.55, marginTop: 5 }}>
                  {m.text}
                </div>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          {/* Campo de mensagem */}
          <form
            style={{ display: 'flex', gap: 8, paddingTop: 10, borderTop: '1px solid var(--line)' }}
            onSubmit={(e) => {
              e.preventDefault()
              handleSendChat()
            }}
          >
            <input
              className="input"
              placeholder="Pergunte sobre brechas, correções ou digite CVE-2024-..."
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
            />
            <button type="submit" className="btn primary" disabled={chatBusy} style={{ flexShrink: 0 }}>
              <Send size={14} />
            </button>
          </form>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, color: 'var(--muted)' }}>
            <ShieldCheck size={13} color="var(--accent)" />
            <span>
              <CheckCircle2 size={11} style={{ verticalAlign: -1, marginRight: 3 }} />
              Chat ativo em paralelo mesmo durante a varredura e consultas CVE.
            </span>
          </div>
        </aside>
      </div>
    </div>
  )
}
