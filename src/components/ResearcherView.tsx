import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Check,
  CheckCircle2,
  Copy,
  FileCode2,
  KeyRound,
  Play,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Wifi,
} from 'lucide-react'
import type { Engagement, LlmAccountProfile, ProviderId, SkillIndexItem } from '../types'
import type { Translations } from '../i18n/translations'
import { PROVIDER_PRESETS } from '../data/domain'
import {
  buildAuthorizedPrompt,
  fetchLocalBridgeStatus,
  runWithAccountRotation,
  testProviderConnection,
  type BridgeStatus,
} from '../lib/researcher'

interface ResearcherViewProps {
  t: Translations
  engagement: Engagement
  selectedSkills: SkillIndexItem[]
  accounts: LlmAccountProfile[]
  activeAccountId: string
  onChangeAccounts: (next: LlmAccountProfile[]) => void
  onSelectAccount: (id: string) => void
  onRemoveSkill: (skillId: string) => void
  onOpenCatalog: () => void
  onOpenEngagements: () => void
  onLogResearch: (providerName: string, model: string, skillCount: number) => void
  onLogPromptCopy: () => void
}

export function ResearcherView({
  t,
  engagement,
  selectedSkills,
  accounts,
  activeAccountId,
  onChangeAccounts,
  onSelectAccount,
  onRemoveSkill,
  onOpenCatalog,
  onOpenEngagements,
  onLogResearch,
  onLogPromptCopy,
}: ResearcherViewProps) {
  const activeAccount = accounts.find((a) => a.id === activeAccountId) ?? accounts[0]
  const preset =
    PROVIDER_PRESETS.find((p) => p.id === activeAccount?.providerId) ?? PROVIDER_PRESETS[0]

  const [showAddAccount, setShowAddAccount] = useState(false)
  const [newLabel, setNewLabel] = useState('')
  const [newProviderId, setNewProviderId] = useState<ProviderId>('openrouter')
  const [newRole, setNewRole] = useState<LlmAccountProfile['role']>('both')
  const [testingId, setTestingId] = useState('')
  const [autoRotate, setAutoRotate] = useState(true)
  const [rotationNotice, setRotationNotice] = useState('')
  const [bridge, setBridge] = useState<BridgeStatus | null>(null)
  const [syncingBridge, setSyncingBridge] = useState(false)
  const lastCodexFp = useRef<string | null>(null)

  const syncLocalBridge = async () => {
    setSyncingBridge(true)
    const status = await fetchLocalBridgeStatus()
    setBridge(status)
    if (status?.cliSessions.codex.sessionFingerprint) {
      const fp = status.cliSessions.codex.sessionFingerprint
      if (lastCodexFp.current && lastCodexFp.current !== fp) {
        setRotationNotice(
          `Troca de conta no Codex CLI detectada automaticamente (sessão ${fp}) — limites redefinidos sem reiniciar o painel.`,
        )
        onChangeAccounts(
          accounts.map((a) =>
            a.providerId === 'openai' || a.providerId === 'opencode'
              ? { ...a, lastStatus: 'ok', lastMessage: `Sessão Codex renovada (${fp})` }
              : a,
          ),
        )
      }
      lastCodexFp.current = fp
    }
    setSyncingBridge(false)
  }

  // Polling discreto da Ponte Local (a cada 8s) para detectar automaticamente troca de conta no Codex CLI
  useEffect(() => {
    syncLocalBridge()
    const id = window.setInterval(syncLocalBridge, 8000)
    return () => window.clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const [focusGoal, setFocusGoal] = useState(
    'Auditar rotas críticas, lacunas de paridade entre módulos irmãos e propor correções defensivas com testes de regressão.',
  )
  const [codeContext, setCodeContext] = useState('')
  const [uploadedFiles, setUploadedFiles] = useState<string[]>([])

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<{
    content: string
    modelUsed: string
    usage?: string
  } | null>(null)
  const [copiedPrompt, setCopiedPrompt] = useState(false)

  const updateActiveAccount = (patch: Partial<LlmAccountProfile>) => {
    onChangeAccounts(
      accounts.map((acc) => (acc.id === activeAccount.id ? { ...acc, ...patch } : acc)),
    )
  }

  const handleSwitchProvider = (nextId: ProviderId) => {
    const nextPreset = PROVIDER_PRESETS.find((p) => p.id === nextId) ?? PROVIDER_PRESETS[0]
    updateActiveAccount({
      providerId: nextId,
      endpoint: nextPreset.endpoint,
      model: nextPreset.defaultModel,
      lastStatus: 'idle',
      lastMessage: undefined,
    })
    setError('')
  }

  const handleAddAccount = (e: React.FormEvent) => {
    e.preventDefault()
    const p = PROVIDER_PRESETS.find((x) => x.id === newProviderId) ?? PROVIDER_PRESETS[0]
    const created: LlmAccountProfile = {
      id: `acc-${Date.now()}`,
      label: newLabel.trim() || `${p.name} (${accounts.length + 1})`,
      providerId: p.id,
      endpoint: p.endpoint,
      model: p.defaultModel,
      role: newRole,
      sessionApiKey: '',
      lastStatus: 'idle',
    }
    onChangeAccounts([...accounts, created])
    onSelectAccount(created.id)
    setNewLabel('')
    setShowAddAccount(false)
  }

  const handleRemoveAccount = (id: string) => {
    if (accounts.length <= 1) return
    const remaining = accounts.filter((a) => a.id !== id)
    onChangeAccounts(remaining)
    if (activeAccountId === id) onSelectAccount(remaining[0].id)
  }

  const handleTestAccount = async (acc: LlmAccountProfile) => {
    setTestingId(acc.id)
    const res = await testProviderConnection({
      providerId: acc.providerId,
      endpoint: acc.endpoint,
      model: acc.model,
      apiKey: acc.sessionApiKey,
    })
    onChangeAccounts(
      accounts.map((item) =>
        item.id === acc.id
          ? {
              ...item,
              lastStatus: res.ok ? 'ok' : 'error',
              lastLatencyMs: res.latencyMs,
              lastMessage: res.message,
            }
          : item,
      ),
    )
    setTestingId('')
  }

  const promptPreview = useMemo(
    () =>
      buildAuthorizedPrompt({
        engagement,
        selectedSkills,
        focusGoal,
        codeContext,
      }),
    [engagement, selectedSkills, focusGoal, codeContext],
  )

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    const chunks: string[] = []
    const names: string[] = []
    for (const file of Array.from(files).slice(0, 6)) {
      const text = await file.text()
      names.push(file.name)
      chunks.push(`// ===== FILE: ${file.name} =====\n${text.slice(0, 5000)}`)
    }
    setUploadedFiles((prev) => [...new Set([...prev, ...names])])
    setCodeContext((prev) => [prev.trim(), ...chunks].filter(Boolean).join('\n\n'))
  }

  const handleCopyPrompt = () => {
    navigator.clipboard.writeText(promptPreview)
    setCopiedPrompt(true)
    onLogPromptCopy()
    window.setTimeout(() => setCopiedPrompt(false), 1800)
  }

  const handleRun = async () => {
    if (!engagement.authorizedExplicitly) {
      setError(t.researcher.blockedBanner)
      return
    }
    if (preset.authHeader !== 'none' && !activeAccount.sessionApiKey.trim()) {
      setError(t.researcher.apiKeyPlaceholderBearer)
      return
    }
    setLoading(true)
    setError('')
    setRotationNotice('')
    try {
      const res = await runWithAccountRotation({
        accounts,
        primaryId: activeAccount.id,
        autoRotate,
        systemPrompt:
          'You are a senior defensive AppSec engineer. Operate strictly on authorized targets, enforce the 7-Question Gate, and never fabricate unsupported vulnerabilities.',
        userPrompt: promptPreview,
        onRotated: (from, to) => {
          setRotationNotice(`Limite (429) detectado em "${from}" — rotacionado automaticamente para "${to}".`)
        },
      })
      setResult(res)
      onLogResearch(res.accountUsed, res.modelUsed, selectedSkills.length)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed.')
    } finally {
      setLoading(false)
    }
  }

  const cloudPresets = PROVIDER_PRESETS.filter((p) => p.category === 'cloud')
  const localPresets = PROVIDER_PRESETS.filter((p) => p.category === 'local')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="page-header">
        <div>
          <h1>Central de Contas IA e Prompt Studio</h1>
          <p>
            Cadastre e teste suas conexões ({PROVIDER_PRESETS.length} provedores entre Nuvem e
            Gateways Locais como OpenRouter, OpenAI/Codex, Gemini, Claude, Groq, DeepSeek, Mistral,
            xAI, OpenCode, Ollama e LM Studio) com chaves mantidas somente em memória da sessão.
          </p>
        </div>
        <button type="button" className="btn primary" onClick={() => setShowAddAccount((s) => !s)}>
          <Plus size={14} />
          Adicionar conta / agente IA
        </button>
      </div>

      {/* Ponte Local Automática + Rotação de Contas (429) */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
          <div>
            <strong style={{ fontSize: 15 }}>
              Ponte Local Automática (Codex / Gemini / Ollama) &amp; Rotação de Contas (429)
            </strong>
            <p style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 3 }}>
              Quando a ponte local está ligada (<code>.\iniciar-ponte-local.ps1</code>), o painel
              detecta automaticamente quando você troca de conta no Codex CLI e renova o status sem
              precisar reiniciar. Em caso de limite (HTTP 429), alterna automaticamente para a próxima
              conta cadastrada.
            </p>
          </div>
          <div className="row-wrap">
            <button
              type="button"
              className={`btn sm ${autoRotate ? 'active-chip' : 'subtle'}`}
              onClick={() => setAutoRotate((v) => !v)}
            >
              Rotação 429: {autoRotate ? 'Ativa' : 'Desligada'}
            </button>
            <button
              type="button"
              className="btn sm"
              onClick={syncLocalBridge}
              disabled={syncingBridge}
            >
              <RefreshCw size={13} />
              {syncingBridge ? 'Sincronizando...' : 'Sincronizar sessões locais'}
            </button>
          </div>
        </div>

        <div className="row-wrap">
          <span className={`tag ${bridge ? 'ok' : 'neutral'}`}>
            Ponte local (127.0.0.1:4295): {bridge ? 'Conectada' : 'Offline — rode .\\iniciar-ponte-local.ps1'}
          </span>
          <span className={`tag ${bridge?.cliSessions.codex.detected ? 'ok' : 'neutral'}`}>
            Codex CLI: {bridge?.cliSessions.codex.detected ? `Sessão ${bridge.cliSessions.codex.sessionFingerprint}` : 'Aguardando ponte'}
          </span>
          <span className={`tag ${bridge?.cliSessions.gemini.detected ? 'ok' : 'neutral'}`}>
            Gemini CLI: {bridge?.cliSessions.gemini.detected ? 'Detectado' : 'Aguardando ponte'}
          </span>
          <span className={`tag ${bridge?.localGateways.ollama.online ? 'ok' : 'neutral'}`}>
            Ollama: {bridge?.localGateways.ollama.online ? `${bridge.localGateways.ollama.models.length} modelos` : 'Offline'}
          </span>
          <span className={`tag ${bridge?.localGateways.opencode.online ? 'ok' : 'neutral'}`}>
            OpenCode / 9Router: {bridge?.localGateways.opencode.online ? 'Online' : 'Offline'}
          </span>
        </div>

        {rotationNotice && (
          <div className="code-block" style={{ fontSize: 12 }}>
            {rotationNotice}
          </div>
        )}
      </div>

      {/* Formulário de nova conta IA */}
      {showAddAccount && (
        <form className="card" onSubmit={handleAddAccount} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <strong style={{ fontSize: 15 }}>Nova conta de IA / agente</strong>
          <div className="grid-3">
            <div className="field">
              <label>Nome da conta (ex.: OpenRouter Pessoal, Codex Local)</label>
              <input
                className="input"
                placeholder="Ex.: Meu Gemini Studio"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
              />
            </div>
            <div className="field">
              <label>Provedor</label>
              <select
                className="select"
                value={newProviderId}
                onChange={(e) => setNewProviderId(e.target.value as ProviderId)}
              >
                <optgroup label="Nuvem (API)">
                  {cloudPresets.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Local / Gateway CLI">
                  {localPresets.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>
            <div className="field">
              <label>Uso principal no painel</label>
              <select
                className="select"
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as LlmAccountProfile['role'])}
              >
                <option value="both">Auditoria + Chat em paralelo</option>
                <option value="audit">Somente Auditoria Técnica</option>
                <option value="chat">Somente Chat Executivo</option>
              </select>
            </div>
          </div>
          <div className="row-wrap">
            <button type="submit" className="btn primary sm">
              Criar conta
            </button>
            <button type="button" className="btn subtle sm" onClick={() => setShowAddAccount(false)}>
              Cancelar
            </button>
          </div>
        </form>
      )}

      {/* Lista de contas configuradas */}
      <div className="grid-3">
        {accounts.map((acc) => {
          const accPreset = PROVIDER_PRESETS.find((p) => p.id === acc.providerId)
          const isCurrent = acc.id === activeAccount.id
          return (
            <div
              key={acc.id}
              className="card"
              style={{
                padding: '14px 16px',
                cursor: 'pointer',
                borderColor: isCurrent ? 'var(--accent)' : undefined,
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
              onClick={() => onSelectAccount(acc.id)}
            >
              <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
                <strong style={{ fontSize: 14 }}>{acc.label}</strong>
                <span className={`tag ${acc.lastStatus === 'ok' ? 'ok' : acc.lastStatus === 'error' ? 'alta' : 'neutral'}`}>
                  {acc.lastStatus === 'ok'
                    ? `${acc.lastLatencyMs}ms`
                    : acc.lastStatus === 'error'
                      ? 'Erro'
                      : accPreset?.category === 'local'
                        ? 'Local'
                        : 'Cloud'}
                </span>
              </div>
              <div className="mono" style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                {accPreset?.name} · {acc.model}
              </div>
              <div className="row-wrap" style={{ justifyContent: 'space-between', marginTop: 4 }}>
                <button
                  type="button"
                  className="btn subtle sm"
                  disabled={testingId === acc.id}
                  onClick={(e) => {
                    e.stopPropagation()
                    handleTestAccount(acc)
                  }}
                >
                  <Wifi size={12} />
                  {testingId === acc.id ? 'Testando...' : 'Testar'}
                </button>
                {accounts.length > 1 && (
                  <button
                    type="button"
                    className="btn subtle sm"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleRemoveAccount(acc.id)
                    }}
                    aria-label="Remover conta"
                  >
                    <Trash2 size={12} />
                  </button>
                )}
              </div>
              {acc.lastMessage && (
                <div style={{ fontSize: 11.5, color: acc.lastStatus === 'ok' ? 'var(--accent)' : 'var(--danger)' }}>
                  {acc.lastStatus === 'ok' && <CheckCircle2 size={11} style={{ marginRight: 4, verticalAlign: -1 }} />}
                  {acc.lastMessage}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {!engagement.authorizedExplicitly && (
        <div
          className="card"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 14,
            flexWrap: 'wrap',
            borderColor: 'var(--danger-line)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ShieldAlert size={18} color="var(--danger)" />
            <span style={{ fontSize: 13.5 }}>{t.researcher.blockedBanner}</span>
          </div>
          <button type="button" className="btn sm" onClick={onOpenEngagements}>
            {t.researcher.reviewAuthBtn}
          </button>
        </div>
      )}

      <div className="split-2">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
              <h2 style={{ fontSize: 15.5, fontWeight: 700 }}>
                Configuração da conta ativa: {activeAccount.label}
              </h2>
              <span className="tag neutral">{preset.category === 'local' ? 'Gateway Local' : 'Cloud API'}</span>
            </div>

            <div className="row-wrap">
              {PROVIDER_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`btn sm ${activeAccount.providerId === p.id ? 'active-chip' : 'subtle'}`}
                  onClick={() => handleSwitchProvider(p.id)}
                >
                  {p.name}
                </button>
              ))}
            </div>

            <p style={{ fontSize: 12.5, color: 'var(--muted)' }}>{preset.note}</p>

            <div className="grid-2">
              <div className="field">
                <label>{t.researcher.endpointLabel}</label>
                <input
                  className="input"
                  value={activeAccount.endpoint}
                  onChange={(e) => updateActiveAccount({ endpoint: e.target.value })}
                />
              </div>
              <div className="field">
                <label>{t.researcher.modelLabel}</label>
                <input
                  className="input"
                  value={activeAccount.model}
                  onChange={(e) => updateActiveAccount({ model: e.target.value })}
                  list="model-hints"
                />
                <datalist id="model-hints">
                  {preset.modelsHint.map((m) => (
                    <option key={m} value={m} />
                  ))}
                </datalist>
              </div>
            </div>

            <div className="field">
              <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <KeyRound size={12} />
                {t.researcher.apiKeyLabel}
              </label>
              <input
                type="password"
                className="input"
                autoComplete="off"
                placeholder={
                  preset.authHeader === 'none'
                    ? t.researcher.apiKeyPlaceholderOptional
                    : t.researcher.apiKeyPlaceholderBearer
                }
                value={activeAccount.sessionApiKey}
                onChange={(e) => updateActiveAccount({ sessionApiKey: e.target.value })}
              />
            </div>
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontSize: 15.5, fontWeight: 700 }}>
                {t.researcher.step2Title} ({selectedSkills.length})
              </h2>
              <button type="button" className="btn subtle sm" onClick={onOpenCatalog}>
                {t.researcher.editCatalogBtn}
              </button>
            </div>

            <div className="crumb-row">
              {selectedSkills.length > 0 ? (
                selectedSkills.map((sk) => (
                  <button
                    key={sk.id}
                    type="button"
                    className="crumb-chip"
                    onClick={() => onRemoveSkill(sk.id)}
                  >
                    {sk.id} ×
                  </button>
                ))
              ) : (
                <span style={{ fontSize: 12.5, color: 'var(--muted)' }}>
                  {t.researcher.defaultSkillsNote}
                </span>
              )}
            </div>

            <div className="field">
              <label>{t.researcher.goalLabel}</label>
              <input className="input" value={focusGoal} onChange={(e) => setFocusGoal(e.target.value)} />
            </div>

            <div className="field">
              <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>{t.researcher.codeLabel}</span>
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
                  <FileCode2 size={13} />
                  {t.researcher.uploadFiles}
                  <input
                    type="file"
                    multiple
                    style={{ display: 'none' }}
                    onChange={(e) => handleFileUpload(e.target.files)}
                  />
                </label>
              </label>
              {uploadedFiles.length > 0 && (
                <div className="mono" style={{ fontSize: 11.5, color: 'var(--accent)' }}>
                  {t.researcher.loadedFiles} {uploadedFiles.join(', ')}
                </div>
              )}
              <textarea
                className="textarea"
                rows={6}
                placeholder={t.researcher.codePlaceholder}
                value={codeContext}
                onChange={(e) => setCodeContext(e.target.value)}
              />
            </div>

            {error && <div className="code-block danger">{error}</div>}

            <div className="row-wrap">
              <button
                type="button"
                className="btn primary"
                disabled={loading || !engagement.authorizedExplicitly}
                onClick={handleRun}
              >
                <Play size={14} />
                {loading ? t.researcher.runningBtn : `${t.researcher.runBtn} ${activeAccount.label}`}
              </button>
              <button type="button" className="btn" onClick={handleCopyPrompt}>
                {copiedPrompt ? <Check size={14} /> : <Copy size={14} />}
                {copiedPrompt ? t.catalog.copied : t.researcher.copyPromptBtn}
              </button>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontSize: 15, fontWeight: 700 }}>{t.researcher.promptStudioTitle}</h2>
              <button type="button" className="btn subtle sm" onClick={handleCopyPrompt}>
                {copiedPrompt ? t.catalog.copied : t.researcher.copyAll}
              </button>
            </div>
            <div className="code-block scroll">{promptPreview}</div>
          </div>

          {result && (
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
                <span className="tag ok">
                  {t.researcher.responseBadge} {result.modelUsed}
                </span>
                {result.usage && (
                  <span className="mono" style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                    {result.usage}
                  </span>
                )}
              </div>
              <div className="code-block scroll" style={{ maxHeight: 520 }}>
                {result.content}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
