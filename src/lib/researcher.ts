import type { Engagement, LlmAccountProfile, ProviderId, SkillIndexItem } from '../types'

export interface BridgeStatus {
  bridgeOnline: boolean
  checkedAt: string
  cliSessions: {
    codex: { detected: boolean; sessionFingerprint: string | null; updatedAt: string | null }
    gemini: { detected: boolean; sessionFingerprint: string | null; updatedAt: string | null }
  }
  localGateways: {
    ollama: { online: boolean; models: string[] }
    lmstudio: { online: boolean; models: string[] }
    opencode: { online: boolean; models: string[] }
  }
  envDetected: Record<string, boolean>
}

export async function fetchLocalBridgeStatus(): Promise<BridgeStatus | null> {
  const base = import.meta.env.VITE_AUDIT_SERVER_URL || 'http://127.0.0.1:4295'
  try {
    const res = await fetch(`${base}/api/bridge/status`)
    if (!res.ok) return null
    return (await res.json()) as BridgeStatus
  } catch {
    return null
  }
}

export async function runWithAccountRotation(params: {
  accounts: LlmAccountProfile[]
  primaryId: string
  autoRotate: boolean
  systemPrompt: string
  userPrompt: string
  onRotated?: (fromLabel: string, toLabel: string, reason: string) => void
}): Promise<{ content: string; modelUsed: string; accountUsed: string; usage?: string }> {
  const primary = params.accounts.find((a) => a.id === params.primaryId) ?? params.accounts[0]
  const ordered = params.autoRotate
    ? [primary, ...params.accounts.filter((a) => a.id !== primary.id)]
    : [primary]

  let lastError: Error | null = null
  for (let i = 0; i < ordered.length; i++) {
    const acc = ordered[i]
    try {
      const res = await runMultiLlmResearch({
        providerId: acc.providerId,
        endpoint: acc.endpoint,
        model: acc.model,
        apiKey: acc.sessionApiKey,
        systemPrompt: params.systemPrompt,
        userPrompt: params.userPrompt,
      })
      return { ...res, accountUsed: acc.label }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Falha na chamada'
      lastError = new Error(message)
      const isQuotaOrLimit = /HTTP (429|402|503)|rate|quota|limit/i.test(message)
      const next = ordered[i + 1]
      if (params.autoRotate && isQuotaOrLimit && next) {
        params.onRotated?.(acc.label, next.label, message)
        continue
      }
      throw lastError
    }
  }
  throw lastError ?? new Error('Nenhuma conta IA disponível.')
}

export interface PromptBuildInput {
  engagement: Engagement
  selectedSkills: SkillIndexItem[]
  focusGoal: string
  codeContext: string
}

export function buildAuthorizedPrompt({
  engagement,
  selectedSkills,
  focusGoal,
  codeContext,
}: PromptBuildInput): string {
  const skillNames =
    selectedSkills.length > 0
      ? selectedSkills.map((s) => `\`${s.id}\``).join(', ')
      : '`bb-methodology`, `triage-validation`, `evidence-hygiene`, `report-writing`'

  const inScopeLines = engagement.inScope.length
    ? engagement.inScope.map((item) => `  - ${item}`).join('\n')
    : '  - [Defina os arquivos/rotas autorizados]'

  const outScopeLines = engagement.outOfScope.length
    ? engagement.outOfScope.map((item) => `  - ${item}`).join('\n')
    : '  - Serviços de terceiros, produção sem autorização e dados reais de usuários'

  const contextBlock = codeContext.trim()
    ? `\n### 5. Código / Artefatos Locais Fornecidos para Revisão\n\`\`\`\n${codeContext.trim().slice(0, 18000)}\n\`\`\`\n`
    : ''

  return `Você está atuando como engenheiro sênior de AppSec / segurança defensiva em uma auditoria AUTORIZADA.
Utilize as skills selecionadas do bundle Claude-BugHunter: ${skillNames}.

### 1. Autorização Explícita e Contexto (Part 0)
- Projeto / Repositório: ${engagement.name} (${engagement.repoUrl || 'local'})
- Stack: ${engagement.stack || 'Não informada'}
- Tipo de engajamento: ${engagement.type}
- Declaração de autorização: ${engagement.ownerDeclaration || 'Confirmada explicitamente pelo proprietário/responsável.'}
- Autorização explícita confirmada: ${engagement.authorizedExplicitly ? `SIM (${engagement.authorizedAt})` : 'PENDENTE — NÃO EXECUTAR ATÉ CONFIRMAR'}
- Objetivo desta varredura: ${focusGoal || 'Auditar superfície de ataque, identificar vulnerabilidades reais (Alta, Média, Baixa) e propor correções defensivas + testes de regressão.'}

### 2. Escopo Estrito
- IN-SCOPE (autorizado):
${inScopeLines}
- OUT-OF-SCOPE (proibido):
${outScopeLines}
- Limite operacional / Rate limit: ${engagement.rateLimit || 'Ambiente local/isolado, sem tráfego externo'}

### 3. Regras de Disciplina e Validação
- Foque em vulnerabilidades concretas com causa raiz verificável no código ou em servidor local (evite alertas genéricos).
- Priorize lacunas de paridade entre módulos irmãos (ex.: validação que existe em uma rota e falta em outra).
- Aplique obrigatoriamente o **7-Question Gate** (\`triage-validation\`) antes de classificar qualquer achado como reportável.
- Para cada achado confirmado, entregue:
  1. Severidade (Alta / Média / Baixa) e CVSS estimado
  2. Arquivo e linha afetados + prova reproduzível sanitizada (sem segredos/PII)
  3. Correção defensiva concreta no código
  4. Caso de teste automatizado de regressão para travar a correção

### 4. Formato de Saída Esperado
Responda em Português do Brasil com:
- Resumo executivo e mapa de riscos por severidade
- Catálogo estruturado dos achados (Antes -> Causa Raiz -> Correção -> Teste de Regressão)
- Lista de itens descartados no 7-Question Gate (para transparência)
${contextBlock}`
}

export interface LlmRunParams {
  providerId: ProviderId
  endpoint: string
  model: string
  apiKey: string
  systemPrompt: string
  userPrompt: string
}

export async function runMultiLlmResearch({
  providerId,
  endpoint,
  model,
  apiKey,
  systemPrompt,
  userPrompt,
}: LlmRunParams): Promise<{ content: string; modelUsed: string; usage?: string }> {
  const trimmedEndpoint = endpoint.trim()
  if (!/^https?:\/\//i.test(trimmedEndpoint)) {
    throw new Error('Informe um endpoint HTTP/HTTPS válido para o provedor escolhido.')
  }
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }
  const isAnthropic = providerId === 'anthropic'
  if (apiKey.trim()) {
    if (isAnthropic) {
      headers['x-api-key'] = apiKey.trim()
      headers['anthropic-version'] = '2023-06-01'
    } else {
      headers.Authorization = `Bearer ${apiKey.trim()}`
    }
  }
  if (providerId === 'openrouter') {
    headers['HTTP-Referer'] = window.location.origin
    headers['X-Title'] = 'EDY AppSec Workbench'
  }

  const payload = isAnthropic
    ? {
        model: model.trim(),
        max_tokens: 2048,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }],
      }
    : {
        model: model.trim(),
        temperature: 0.2,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }

  const response = await fetch(trimmedEndpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    let detail = `HTTP ${response.status}`
    try {
      const errJson = await response.json()
      const msg = errJson?.error?.message || errJson?.message
      if (typeof msg === 'string' && msg) {
        detail = `HTTP ${response.status} — ${msg.slice(0, 260)}`
      }
    } catch {
      // ignore parse failure
    }
    throw new Error(`O provedor recusou a chamada (${detail}). Confira chave, modelo e política CORS do endpoint.`)
  }

  const data = await response.json()
  const content = isAnthropic
    ? data?.content?.[0]?.text
    : data?.choices?.[0]?.message?.content
  if (typeof content !== 'string' || !content.trim()) {
    throw new Error('O provedor retornou resposta sem conteúdo textual.')
  }

  const usageObj = data?.usage
  const usage =
    usageObj && typeof usageObj.total_tokens === 'number'
      ? `${usageObj.prompt_tokens ?? '?'} entrada · ${usageObj.completion_tokens ?? '?'} saída · ${usageObj.total_tokens} total`
      : usageObj && typeof usageObj.input_tokens === 'number'
        ? `${usageObj.input_tokens} entrada · ${usageObj.output_tokens ?? '?'} saída`
        : undefined

  return {
    content,
    modelUsed: data?.model || model,
    usage,
  }
}

export async function testProviderConnection(params: {
  providerId: ProviderId
  endpoint: string
  model: string
  apiKey: string
}): Promise<{ ok: boolean; latencyMs: number; message: string }> {
  const start = performance.now()
  try {
    const res = await runMultiLlmResearch({
      ...params,
      systemPrompt: 'Responda apenas com OK.',
      userPrompt: 'Ping de verificação.',
    })
    return {
      ok: true,
      latencyMs: Math.round(performance.now() - start),
      message: `Conectado (${res.modelUsed})`,
    }
  } catch (err) {
    return {
      ok: false,
      latencyMs: Math.round(performance.now() - start),
      message: err instanceof Error ? err.message : 'Falha na conexão',
    }
  }
}
