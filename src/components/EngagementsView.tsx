import { useState } from 'react'
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  FileDown,
  FileText,
  FolderSearch,
  GitBranch,
  Plus,
  Printer,
  ShieldCheck,
  Upload,
  UserCheck,
} from 'lucide-react'
import type { Engagement, EngagementType, Finding, Severity } from '../types'
import type { Translations } from '../i18n/translations'
import { detectStackFromManifest } from '../lib/hardeningKits'
import { parseScannerReport } from '../lib/scannerImport'

interface EngagementsViewProps {
  t: Translations
  engagements: Engagement[]
  activeEngagement: Engagement
  onSelectEngagement: (id: string) => void
  onCreateEngagement: (engagement: Engagement, suggestedSkills?: string[]) => void
  onUpdateFinding: (findingId: string, patch: Partial<Finding>) => void
  onImportFindings: (findings: Finding[], sourceLabel: string) => void
  onExportWorkspaceSnapshot: () => void
  onImportWorkspaceSnapshot: (rawJson: string) => void
  onExportEngagement: () => void
  onExportHtmlReport: () => void
  onExportPdfReport: () => void
  onExportTextReport: () => void
  onExportOwnerReport: () => void
  onOpenWorkflowMap: () => void
  onOpenAgent: () => void
}

export function EngagementsView({
  t,
  engagements,
  activeEngagement,
  onSelectEngagement,
  onCreateEngagement,
  onUpdateFinding,
  onImportFindings,
  onExportWorkspaceSnapshot,
  onImportWorkspaceSnapshot,
  onExportEngagement,
  onExportHtmlReport,
  onExportPdfReport,
  onExportTextReport,
  onExportOwnerReport,
  onOpenWorkflowMap,
  onOpenAgent,
}: EngagementsViewProps) {
  const [expandedFinding, setExpandedFinding] = useState<string>('VULN-01')
  const [sevFilter, setSevFilter] = useState<'todas' | Severity>('todas')
  const [showNewForm, setShowNewForm] = useState<boolean>(false)
  const [retestProofDraft, setRetestProofDraft] = useState<Record<string, string>>({})
  const [detectedSkills, setDetectedSkills] = useState<string[]>([])
  const [manifestNotice, setManifestNotice] = useState('')
  const [localRepoPath, setLocalRepoPath] = useState('')
  const [scanningLocal, setScanningLocal] = useState(false)
  const [importNotice, setImportNotice] = useState('')

  const [name, setName] = useState('')
  const [repoUrl, setRepoUrl] = useState('')
  const [stack, setStack] = useState('')
  const [type, setType] = useState<EngagementType>('Repositório próprio (GitHub / Local)')
  const [ownerDeclaration, setOwnerDeclaration] = useState('')
  const [inScopeText, setInScopeText] = useState('backend/*\nfrontend/src/*')
  const [outScopeText, setOutScopeText] = useState('Third-party production APIs\nExternal credentials')
  const [rateLimit, setRateLimit] = useState('Local isolated environment')
  const [authorizedExplicitly, setAuthorizedExplicitly] = useState(false)

  const filteredFindings = activeEngagement.findings.filter((f) =>
    sevFilter === 'todas' ? true : f.severity === sevFilter,
  )

  const altaCount = activeEngagement.findings.filter((f) => f.severity === 'alta').length
  const mediaCount = activeEngagement.findings.filter((f) => f.severity === 'media').length
  const baixaCount = activeEngagement.findings.filter((f) => f.severity === 'baixa').length

  const handleScanLocalFolder = async () => {
    if (!localRepoPath.trim()) return
    setScanningLocal(true)
    setManifestNotice('')
    try {
      const base = import.meta.env.VITE_AUDIT_SERVER_URL || 'http://127.0.0.1:4295'
      const res = await fetch(`${base}/api/bridge/scan-repo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ repoPath: localRepoPath.trim() }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`)
      setName(data.name || '')
      setRepoUrl(data.repoPath || localRepoPath.trim())
      setStack(data.stack || '')
      setInScopeText((data.inScope || ['src/*']).join('\n'))
      setManifestNotice(
        `Pasta mapeada pela Ponte Local: ${data.totalFiles} arquivos · ${data.routes?.length ?? 0} rotas detectadas · CI=${data.highlights?.hasCi ? 'Sim' : 'Não'} · Headers=${data.highlights?.hasHeaders ? 'Sim' : 'Não'}.`,
      )
    } catch (err) {
      setManifestNotice(
        err instanceof Error
          ? `Ponte Local offline ou erro: ${err.message} (inicie com .\\iniciar-ponte-local.ps1)`
          : 'Erro ao mapear pasta local.',
      )
    } finally {
      setScanningLocal(false)
    }
  }

  const handleImportScannerFile = async (files: FileList | null) => {
    if (!files || !files[0]) return
    try {
      const text = await files[0].text()
      const parsed = parseScannerReport(text, activeEngagement.findings.length)
      if (parsed.findings.length === 0) {
        setImportNotice(`${parsed.format} lido com 0 vulnerabilidades reportadas.`)
        return
      }
      onImportFindings(parsed.findings, parsed.format)
      setImportNotice(
        `Importados ${parsed.findings.length} candidato(s) de ${parsed.format} (total bruto: ${parsed.totalRaw}) em triagem para ${activeEngagement.name}.`,
      )
    } catch (err) {
      setImportNotice(err instanceof Error ? err.message : 'Falha ao importar relatório do scanner.')
    }
  }

  const handleRestoreSnapshot = async (files: FileList | null) => {
    if (!files || !files[0]) return
    try {
      const text = await files[0].text()
      onImportWorkspaceSnapshot(text)
      setImportNotice('Snapshot completo do workspace restaurado com sucesso.')
    } catch (err) {
      setImportNotice(err instanceof Error ? err.message : 'Arquivo de snapshot inválido.')
    }
  }

  const handleDetectManifest = async (files: FileList | null) => {
    if (!files || !files[0]) return
    const file = files[0]
    const raw = await file.text()
    const detected = detectStackFromManifest(file.name, raw)
    setStack(detected.stackSummary)
    setInScopeText(detected.inScopeHint.join('\n'))
    setDetectedSkills(detected.recommendedSkills)
    setManifestNotice(
      `Detectado via ${file.name}: ${detected.stackSummary} · ${detected.recommendedSkills.length} skills sugeridas automaticamente.`,
    )
  }

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    const slug = name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
    const created: Engagement = {
      id: `${slug || 'target'}-${Date.now()}`,
      name: name.trim(),
      repoUrl: repoUrl.trim(),
      stack: stack.trim() || 'Stack',
      type,
      ownerDeclaration: ownerDeclaration.trim() || t.overview.fieldAuthCheck,
      authorizedExplicitly,
      authorizedAt: new Date().toISOString().slice(0, 10),
      inScope: inScopeText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      outOfScope: outScopeText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      rateLimit: rateLimit.trim(),
      findings: [],
    }
    onCreateEngagement(created, detectedSkills.length > 0 ? detectedSkills : undefined)
    setShowNewForm(false)
    setName('')
    setRepoUrl('')
    setStack('')
    setOwnerDeclaration('')
    setAuthorizedExplicitly(false)
    setDetectedSkills([])
    setManifestNotice('')
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div className="page-header">
        <div>
          <h1>{t.overview.title}</h1>
          <p>{t.overview.subtitle}</p>
        </div>
        <div className="row-wrap">
          <button type="button" className="btn primary" onClick={() => setShowNewForm((s) => !s)}>
            <Plus size={14} />
            {t.overview.newTarget}
          </button>
          <button type="button" className="btn" onClick={onExportOwnerReport}>
            <UserCheck size={14} />
            Relatório p/ Dono
          </button>
          <button type="button" className="btn" onClick={onExportHtmlReport}>
            <FileDown size={14} />
            HTML
          </button>
          <button type="button" className="btn" onClick={onExportPdfReport}>
            <Printer size={14} />
            PDF
          </button>
          <button type="button" className="btn subtle" onClick={onExportTextReport}>
            <FileText size={14} />
            Texto (.md)
          </button>
          <button type="button" className="btn subtle" onClick={onExportEngagement}>
            <Download size={14} />
            JSON
          </button>
          <label className="btn subtle" style={{ cursor: 'pointer' }}>
            <Upload size={14} />
            Importar SARIF / Audit
            <input
              type="file"
              accept=".sarif,.json"
              style={{ display: 'none' }}
              onChange={(e) => handleImportScannerFile(e.target.files)}
            />
          </label>
          <button type="button" className="btn subtle" onClick={onExportWorkspaceSnapshot}>
            Backup Workspace
          </button>
          <label className="btn subtle" style={{ cursor: 'pointer' }}>
            Restaurar
            <input
              type="file"
              accept=".json"
              style={{ display: 'none' }}
              onChange={(e) => handleRestoreSnapshot(e.target.files)}
            />
          </label>
        </div>
      </div>

      {importNotice && (
        <div className="code-block" style={{ fontSize: 12.5 }}>
          {importNotice}
        </div>
      )}

      {/* Seletor rápido de projetos cadastrados */}
      <div className="row-wrap">
        {engagements.map((eng) => (
          <button
            key={eng.id}
            type="button"
            className={`btn sm ${eng.id === activeEngagement.id ? 'active-chip' : 'subtle'}`}
            onClick={() => onSelectEngagement(eng.id)}
          >
            {eng.name}
            <span className="mono tabular" style={{ opacity: 0.78 }}>
              ({eng.findings.length})
            </span>
          </button>
        ))}
      </div>

      {/* Formulário de novo alvo */}
      {showNewForm && (
        <form className="card" onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
            <div>
              <h2 style={{ fontSize: 18, fontWeight: 800 }}>{t.overview.formTitle}</h2>
              <p style={{ fontSize: 13, color: 'var(--muted)', marginTop: 4 }}>{t.overview.formDesc}</p>
            </div>
            <label className="btn sm" style={{ cursor: 'pointer' }}>
              <Upload size={13} />
              Detectar stack via package.json / requirements.txt
              <input
                type="file"
                accept=".json,.txt"
                style={{ display: 'none' }}
                onChange={(e) => handleDetectManifest(e.target.files)}
              />
            </label>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              className="input"
              placeholder="Ou informe caminho de pasta local para mapear via Ponte (ex.: C:\projetos\meu-app)"
              value={localRepoPath}
              onChange={(e) => setLocalRepoPath(e.target.value)}
            />
            <button
              type="button"
              className="btn"
              style={{ flexShrink: 0 }}
              disabled={scanningLocal}
              onClick={handleScanLocalFolder}
            >
              <FolderSearch size={14} />
              {scanningLocal ? 'Mapeando...' : 'Mapear Pasta'}
            </button>
          </div>
          {manifestNotice && (
            <div className="code-block" style={{ fontSize: 12 }}>
              {manifestNotice}
            </div>
          )}
          <div className="grid-3">
            <div className="field">
              <label>{t.overview.fieldName}</label>
              <input className="input" required value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="field">
              <label>{t.overview.fieldRepo}</label>
              <input className="input" value={repoUrl} onChange={(e) => setRepoUrl(e.target.value)} />
            </div>
            <div className="field">
              <label>{t.overview.fieldStack}</label>
              <input className="input" value={stack} onChange={(e) => setStack(e.target.value)} />
            </div>
          </div>
          <div className="grid-2">
            <div className="field">
              <label>{t.overview.fieldType}</label>
              <select
                className="select"
                value={type}
                onChange={(e) => setType(e.target.value as EngagementType)}
              >
                <option value="Repositório próprio (GitHub / Local)">Repositório próprio (GitHub / Local)</option>
                <option value="Pentest com RoE assinada">Pentest / RoE</option>
                <option value="Bug Bounty (in-scope)">Bug Bounty (in-scope)</option>
                <option value="Laboratório / Treinamento">Lab / Training</option>
              </select>
            </div>
            <div className="field">
              <label>{t.overview.fieldRate}</label>
              <input className="input" value={rateLimit} onChange={(e) => setRateLimit(e.target.value)} />
            </div>
          </div>
          <div className="field">
            <label>{t.overview.fieldOwner}</label>
            <input className="input" value={ownerDeclaration} onChange={(e) => setOwnerDeclaration(e.target.value)} />
          </div>
          <div className="grid-2">
            <div className="field">
              <label>{t.overview.fieldInScope}</label>
              <textarea className="textarea" rows={3} value={inScopeText} onChange={(e) => setInScopeText(e.target.value)} />
            </div>
            <div className="field">
              <label>{t.overview.fieldOutScope}</label>
              <textarea className="textarea" rows={3} value={outScopeText} onChange={(e) => setOutScopeText(e.target.value)} />
            </div>
          </div>
          <label className="consent-box">
            <input
              type="checkbox"
              checked={authorizedExplicitly}
              onChange={(e) => setAuthorizedExplicitly(e.target.checked)}
            />
            <span>{t.overview.fieldAuthCheck}</span>
          </label>
          <div className="row-wrap">
            <button type="submit" className="btn primary">{t.overview.createBtn}</button>
            <button type="button" className="btn subtle" onClick={() => setShowNewForm(false)}>{t.overview.cancelBtn}</button>
          </div>
        </form>
      )}

      {/* Métricas do alvo */}
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-val danger">{altaCount}</div>
          <div className="stat-label">{t.overview.highLabel}</div>
        </div>
        <div className="stat-card">
          <div className="stat-val warn">{mediaCount}</div>
          <div className="stat-label">{t.overview.mediumLabel}</div>
        </div>
        <div className="stat-card">
          <div className="stat-val info">{baixaCount}</div>
          <div className="stat-label">{t.overview.lowLabel}</div>
        </div>
        <div className="stat-card">
          <div className="stat-val accent">
            {activeEngagement.isReferenceCase ? '109/109' : activeEngagement.findings.length}
          </div>
          <div className="stat-label">
            {activeEngagement.isReferenceCase ? 'Pytest OK' : t.overview.findingsTitle}
          </div>
        </div>
      </div>

      {/* Cartão Principal do Alvo + Captura Real */}
      <div className="split-2">
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
            <span className={`tag ${activeEngagement.authorizedExplicitly ? 'ok' : 'alta'}`}>
              <ShieldCheck size={12} />
              {activeEngagement.authorizedExplicitly
                ? `${t.overview.authorizedBadge} · ${activeEngagement.authorizedAt}`
                : t.overview.pendingBadge}
            </span>
            {activeEngagement.commitFix && (
              <span className="tag neutral">
                <GitBranch size={12} />
                {activeEngagement.branchFix} · {activeEngagement.commitFix}
              </span>
            )}
          </div>

          <div>
            <h2 style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.02em' }}>
              {activeEngagement.name}
            </h2>
            <p className="mono" style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
              {activeEngagement.stack}
            </p>
          </div>

          <p style={{ fontSize: 13.5, color: 'var(--ink-soft)' }}>
            {activeEngagement.ownerDeclaration}
          </p>

          <div className="grid-2" style={{ gap: 12 }}>
            <div className="code-block">
              <strong>{t.overview.inScope}</strong>
              {'\n'}
              {activeEngagement.inScope.map((i) => `· ${i}`).join('\n')}
            </div>
            <div className="code-block danger">
              <strong>{t.overview.outScope}</strong>
              {'\n'}
              {activeEngagement.outOfScope.map((o) => `× ${o}`).join('\n')}
            </div>
          </div>

          {activeEngagement.testsSummary && (
            <div className="code-block">
              {activeEngagement.testsSummary}
              {activeEngagement.scannerSummary ? `\n${activeEngagement.scannerSummary}` : ''}
            </div>
          )}

          <div className="row-wrap" style={{ paddingTop: 4 }}>
            <button type="button" className="btn primary" onClick={onOpenWorkflowMap}>
              {t.overview.nextStepWorkflow}
            </button>
            <button type="button" className="btn" onClick={onOpenAgent}>
              {t.nav.agent.title}
            </button>
          </div>
        </div>

        {activeEngagement.isReferenceCase && (
          <div className="ui-shot">
            <div
              style={{
                padding: '10px 14px',
                borderBottom: '1px solid var(--line)',
                fontSize: 12,
                fontWeight: 600,
                color: 'var(--muted)',
              }}
            >
              {t.overview.uiCaptureCaption}
            </div>
            <img
              src="/media/edy-crm-ui.jpg"
              alt={t.overview.uiCaptureCaption}
              loading="eager"
              decoding="sync"
            />
          </div>
        )}
      </div>

      {/* Ledger Antes e Depois */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="page-header" style={{ paddingBottom: 12 }}>
          <div>
            <h2 style={{ fontSize: 21, fontWeight: 800, letterSpacing: '-0.02em' }}>
              {t.overview.findingsTitle}
            </h2>
            <p>{t.overview.findingsSubtitle}</p>
          </div>
          <div className="row-wrap">
            {(['todas', 'alta', 'media', 'baixa'] as const).map((sev) => (
              <button
                key={sev}
                type="button"
                className={`btn sm ${sevFilter === sev ? 'active-chip' : 'subtle'}`}
                onClick={() => setSevFilter(sev)}
              >
                {sev === 'todas'
                  ? `${t.overview.allFilter} (${activeEngagement.findings.length})`
                  : sev === 'alta'
                    ? t.overview.highFilter
                    : sev === 'media'
                      ? t.overview.mediumFilter
                      : t.overview.lowFilter}
              </button>
            ))}
          </div>
        </div>

        {filteredFindings.length === 0 ? (
          <div className="card">
            <p style={{ fontSize: 13.5, color: 'var(--muted)' }}>{t.overview.emptyFindings}</p>
          </div>
        ) : (
          <div className="ledger">
            {filteredFindings.map((f) => {
              const isOpen = expandedFinding === f.id
              return (
                <div key={f.id} className="ledger-card">
                  <button
                    type="button"
                    className="ledger-trigger"
                    onClick={() => setExpandedFinding(isOpen ? '' : f.id)}
                  >
                    <span className={`tag ${f.severity}`}>
                      {f.id} · {f.cvss}
                    </span>
                    <div>
                      <div style={{ fontSize: 14.5, fontWeight: 700, color: 'var(--ink)' }}>
                        {f.title}
                      </div>
                      <div className="mono" style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 3 }}>
                        {f.category} · {f.modules.join(', ')}
                      </div>
                    </div>
                    <div className="row-wrap">
                      <span className="tag ok">
                        <CheckCircle2 size={11} />
                        {f.status}
                      </span>
                      {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </div>
                  </button>

                  {isOpen && (
                    <div className="ledger-body">
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                        <strong style={{ fontSize: 12.5, color: 'var(--danger)' }}>
                          {t.overview.beforeLabel}
                        </strong>
                        <p style={{ fontSize: 13.5, color: 'var(--ink-soft)' }}>{f.beforeSummary}</p>
                        <div className="code-block danger">{f.beforeProof}</div>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                        <strong style={{ fontSize: 12.5, color: 'var(--accent)' }}>
                          {t.overview.afterLabel}
                        </strong>
                        <p style={{ fontSize: 13.5, color: 'var(--ink-soft)' }}>{f.afterSummary}</p>
                        <div className="code-block">{f.afterProof}</div>

                        {/* Ciclo de Re-teste (Antes x Depois) */}
                        <div
                          className="card-recessed"
                          style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 }}
                        >
                          <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
                            <strong style={{ fontSize: 12 }}>Status de Re-teste pós-patch</strong>
                            <div className="segmented">
                              {(
                                [
                                  { id: 'validado', label: 'Validado' },
                                  { id: 'em_triagem', label: 'Em correção' },
                                  { id: 'corrigido', label: 'Corrigido' },
                                ] as const
                              ).map((st) => (
                                <button
                                  key={st.id}
                                  type="button"
                                  className={`seg-btn ${f.status === st.id ? 'active' : ''}`}
                                  onClick={() => onUpdateFinding(f.id, { status: st.id })}
                                >
                                  {st.label}
                                </button>
                              ))}
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <input
                              className="input"
                              style={{ padding: '6px 10px', fontSize: 12 }}
                              placeholder="Registrar commit / resultado do teste de regressão pós-correção..."
                              value={retestProofDraft[f.id] ?? ''}
                              onChange={(e) =>
                                setRetestProofDraft((prev) => ({ ...prev, [f.id]: e.target.value }))
                              }
                            />
                            <button
                              type="button"
                              className="btn sm primary"
                              style={{ flexShrink: 0 }}
                              onClick={() => {
                                const note = (retestProofDraft[f.id] ?? '').trim()
                                if (!note) return
                                onUpdateFinding(f.id, {
                                  status: 'corrigido',
                                  afterProof: `${f.afterProof}\n[Re-teste ${new Date().toISOString().slice(0, 10)}] ${note}`,
                                })
                                setRetestProofDraft((prev) => ({ ...prev, [f.id]: '' }))
                              }}
                            >
                              Registrar
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
