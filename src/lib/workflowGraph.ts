import type { Engagement, Finding, SkillIndexItem } from '../types'

export type FlowNodeKind =
  | 'begin'
  | 'goal'
  | 'hint'
  | 'intent'
  | 'fact'
  | 'finding'
  | 'digest'

export type FlowEdgeRel = 'spawns' | 'derived_from' | 'yields' | 'proves' | 'fixes'

export interface FlowNode {
  id: string
  kind: FlowNodeKind
  tier: number // 0..6 de cima para baixo
  title: string
  subtitle: string
  status: 'origem' | 'ativo' | 'verificado' | 'bloqueado' | 'corrigido' | 'pendente'
  priority?: number
  severity?: 'alta' | 'media' | 'baixa'
  skillIds?: string[]
  findingId?: string
  details: string
  evidence?: string
  remediation?: string
  modules?: string[]
}

export interface FlowEdge {
  id: string
  src: string
  dst: string
  rel: FlowEdgeRel
  animated?: boolean
}

export interface CustomFlowItem {
  id: string
  kind: 'hint' | 'fact'
  title: string
  details: string
  parentId: string
  skillId?: string
}

export const KIND_META: Record<
  FlowNodeKind,
  {
    label: string
    tierLabel: string
    color: string
    bg: string
    border: string
  }
> = {
  begin: {
    label: 'Início / Alvo',
    tierLabel: '01 · Escopo & Autorização',
    color: '#cbd5e1',
    bg: 'rgba(148, 163, 184, 0.12)',
    border: 'rgba(148, 163, 184, 0.34)',
  },
  goal: {
    label: 'Objetivo',
    tierLabel: '02 · Objetivos de Auditoria',
    color: '#86e0bc',
    bg: 'rgba(134, 224, 188, 0.12)',
    border: 'rgba(134, 224, 188, 0.36)',
  },
  hint: {
    label: 'Ideia / Pista',
    tierLabel: '03 · Hipóteses & Skills',
    color: '#c4b5fd',
    bg: 'rgba(196, 181, 253, 0.12)',
    border: 'rgba(196, 181, 253, 0.36)',
  },
  intent: {
    label: 'Intenção',
    tierLabel: '04 · Testes Dirigidos',
    color: '#9ec5ff',
    bg: 'rgba(158, 197, 255, 0.12)',
    border: 'rgba(158, 197, 255, 0.36)',
  },
  fact: {
    label: 'Fato',
    tierLabel: '05 · Fatos Empíricos',
    color: '#f2c478',
    bg: 'rgba(242, 196, 120, 0.12)',
    border: 'rgba(242, 196, 120, 0.38)',
  },
  finding: {
    label: 'Vulnerabilidade',
    tierLabel: '06 · Achados (7-Gate)',
    color: '#f08a80',
    bg: 'rgba(240, 138, 128, 0.14)',
    border: 'rgba(240, 138, 128, 0.42)',
  },
  digest: {
    label: 'Correção & Regressão',
    tierLabel: '07 · Hardening Verificado',
    color: '#6ee7b7',
    bg: 'rgba(110, 231, 183, 0.14)',
    border: 'rgba(110, 231, 183, 0.42)',
  },
}

export const REL_META: Record<FlowEdgeRel, { label: string; color: string }> = {
  spawns: { label: 'gera', color: '#86e0bc' },
  derived_from: { label: 'cadeia de intenção', color: '#9ec5ff' },
  yields: { label: 'produz fato', color: '#f2c478' },
  proves: { label: 'comprova', color: '#f08a80' },
  fixes: { label: 'corrige e trava', color: '#6ee7b7' },
}

function buildEdyCrmGraph(
  engagement: Engagement,
  customItems: CustomFlowItem[],
): { nodes: FlowNode[]; edges: FlowEdge[] } {
  const byId = new Map<string, Finding>(engagement.findings.map((f) => [f.id, f]))

  const nodes: FlowNode[] = [
    // Tier 0: Begin / Origin
    {
      id: 'n-begin',
      kind: 'begin',
      tier: 0,
      title: `${engagement.name} — Escopo Autorizado`,
      subtitle: 'Repositório próprio · Clone isolado local',
      status: 'origem',
      priority: 10,
      skillIds: ['bb-methodology', 'redteam-mindset'],
      details: `${engagement.ownerDeclaration}\n\nIN-SCOPE:\n- ${engagement.inScope.join('\n- ')}`,
      evidence: `Autorização explícita registrada em ${engagement.authorizedAt}. ${engagement.rateLimit}.`,
    },

    // Tier 1: Goals
    {
      id: 'n-goal-net',
      kind: 'goal',
      tier: 1,
      title: 'Rede, Saída HTTP & Origem Local',
      subtitle: 'Cofre Infisical, destinos n8n e política CSRF/Origin',
      status: 'verificado',
      priority: 9,
      skillIds: ['web2-recon', 'hunt-ssrf', 'hunt-csrf'],
      details:
        'Verificar todas as rotas que fazem requisições HTTP externas ou validam cabeçalhos Origin/Host/Sec-Fetch-Site em servidor local.',
    },
    {
      id: 'n-goal-auth',
      kind: 'goal',
      tier: 1,
      title: 'Controle de Acesso & Papéis (RBAC)',
      subtitle: 'Paridade entre admin, operador e leitor',
      status: 'verificado',
      priority: 9,
      skillIds: ['hunt-auth-bypass', 'hunt-idor', 'hunt-session'],
      details:
        'Testar com duas contas reais (operador e leitor) todas as rotas administrativas e operacionais listadas ou omitidas em admin_paths.',
    },
    {
      id: 'n-goal-io',
      kind: 'goal',
      tier: 1,
      title: 'Upload, Exportação & Template Gerado',
      subtitle: 'Biblioteca de mídia, CSV e apps gerados pelo CRM',
      status: 'verificado',
      priority: 8,
      skillIds: ['hunt-file-upload', 'hunt-misc', 'evidence-hygiene'],
      details:
        'Auditar paridade entre rotas de upload, neutralização de fórmulas CSV, hardening do template Flask gerado e sanitização de logs.',
    },

    // Tier 2: Hints / Ideas (Hypotheses + Skills)
    {
      id: 'n-hint-ssrf',
      kind: 'hint',
      tier: 2,
      title: 'Pista: SSRF & troca de endpoint',
      subtitle: 'hunt-ssrf · ed_vault.py / ed_destinations.py',
      status: 'verificado',
      priority: 9,
      skillIds: ['hunt-ssrf'],
      details:
        'Hipótese: se o endpoint do Cofre ou n8n aceitar loopback/metadata ou preservar credenciais antigas ao trocar a URL, um atacante redireciona segredos.',
    },
    {
      id: 'n-hint-origin',
      kind: 'hint',
      tier: 2,
      title: 'Pista: Colisão de porta 5178',
      subtitle: 'hunt-csrf · ed_app.py / ed_projects.py',
      status: 'verificado',
      priority: 9,
      skillIds: ['hunt-csrf', 'hunt-cors'],
      details:
        'Hipótese: a faixa de prévias 5163..5189 inclui 5178, que está na allowlist de Origin do Vite. Em 127.0.0.1, duas portas enviam Sec-Fetch-Site: same-site.',
    },
    {
      id: 'n-hint-bfla',
      kind: 'hint',
      tier: 2,
      title: 'Pista: Lacuna em admin_paths',
      subtitle: 'hunt-auth-bypass · ed_access.py',
      status: 'verificado',
      priority: 9,
      skillIds: ['hunt-auth-bypass', 'hunt-idor'],
      details:
        'Hipótese: novas rotas operacionais (/operacao/diagnostico, /crm/funil, /provedores/*/testar) podem não ter sido adicionadas à lista admin_paths.',
    },
    {
      id: 'n-hint-parity',
      kind: 'hint',
      tier: 2,
      title: 'Pista: Paridade CSV, Upload & Template',
      subtitle: 'hunt-file-upload · ed_library.py / ed_crm.py / template',
      status: 'verificado',
      priority: 7,
      skillIds: ['hunt-file-upload', 'hunt-misc'],
      details:
        'Hipótese: módulos irmãos (biblioteca vs materiais, CSV com \\t/\\r, template Flask gerado) costumam ficar sem as proteções aplicadas na rota principal.',
    },

    // Tier 3: Intents (Targeted Probes)
    {
      id: 'n-intent-ssrf',
      kind: 'intent',
      tier: 3,
      title: 'Sonda Cofre & n8n',
      subtitle: 'Testar 127.0.0.1, 169.254.169.254 e troca de URL',
      status: 'verificado',
      priority: 9,
      skillIds: ['hunt-ssrf', 'triage-validation'],
      details:
        'Executar PUT /api/ed/cofre e PUT /api/ed/destinos/n8n via Flask test_client com IPs privados, porta customizada e troca de URL sem reenviar segredo.',
    },
    {
      id: 'n-intent-csrf',
      kind: 'intent',
      tier: 3,
      title: 'Sonda Origin :5178 + IPv6',
      subtitle: 'Enviar POST cross-port com same-site e Host [::1]',
      status: 'verificado',
      priority: 8,
      skillIds: ['hunt-csrf', 'triage-validation'],
      details:
        'Simular requisição mutável partindo da prévia em http://127.0.0.1:5178 com Sec-Fetch-Site: same-site e testar GET /api/ed/health com Host [::1]:5128.',
    },
    {
      id: 'n-intent-bfla',
      kind: 'intent',
      tier: 3,
      title: 'Matriz 2 Contas (BFLA)',
      subtitle: 'Operador e Leitor contra rotas administrativas',
      status: 'verificado',
      priority: 9,
      skillIds: ['hunt-auth-bypass', 'triage-validation'],
      details:
        'Autenticar conta operador e conta leitura e invocar diagnóstico, funil comercial, teste de provedores pagos, runtime e instalação de voz.',
    },
    {
      id: 'n-intent-io',
      kind: 'intent',
      tier: 3,
      title: 'Sonda Upload, CSV, Template & Logs',
      subtitle: 'HTML->evil.png, \\t=HYPERLINK, BMP e sanitize()',
      status: 'verificado',
      priority: 7,
      skillIds: ['hunt-file-upload', 'evidence-hygiene'],
      details:
        'Enviar HTML disfarçado de .png na biblioteca, células com \\t= e \\r@ no CSV, BMP/CSRF no template Flask e padrões ghp_/Basic no sanitizador.',
    },

    // Tier 4: Facts (Empirical Proofs)
    {
      id: 'n-fact-01',
      kind: 'fact',
      tier: 4,
      title: 'Fato: Loopback/Metadata HTTP 200',
      subtitle: 'Segredo mantido após troca de endpoint',
      status: 'verificado',
      priority: 9,
      details: byId.get('VULN-01')?.beforeSummary ?? '',
      evidence: byId.get('VULN-01')?.beforeProof ?? '',
      modules: byId.get('VULN-01')?.modules,
    },
    {
      id: 'n-fact-02',
      kind: 'fact',
      tier: 4,
      title: 'Fato: POST via :5178 aceito (201)',
      subtitle: 'Bypass CSRF local + Host [::1] quebrava com 403',
      status: 'verificado',
      priority: 8,
      details: byId.get('VULN-02')?.beforeSummary ?? '',
      evidence: byId.get('VULN-02')?.beforeProof ?? '',
      modules: byId.get('VULN-02')?.modules,
    },
    {
      id: 'n-fact-03',
      kind: 'fact',
      tier: 4,
      title: 'Fato: Operador acessou 5 rotas admin',
      subtitle: 'Diagnóstico, funil e provedores retornaram 200',
      status: 'verificado',
      priority: 9,
      details: byId.get('VULN-03')?.beforeSummary ?? '',
      evidence: byId.get('VULN-03')?.beforeProof ?? '',
      modules: byId.get('VULN-03')?.modules,
    },
    {
      id: 'n-fact-04',
      kind: 'fact',
      tier: 4,
      title: 'Fato: \\t= CSV & HTML->evil.png (201)',
      subtitle: 'Paridade quebrada em ed_crm.py e ed_library.py',
      status: 'verificado',
      priority: 7,
      details: `${byId.get('VULN-04')?.beforeSummary ?? ''}\n\n${byId.get('VULN-05')?.beforeSummary ?? ''}`,
      evidence: `${byId.get('VULN-04')?.beforeProof ?? ''}\n${byId.get('VULN-05')?.beforeProof ?? ''}`,
      modules: [...(byId.get('VULN-04')?.modules ?? []), ...(byId.get('VULN-05')?.modules ?? [])],
    },
    {
      id: 'n-fact-05',
      kind: 'fact',
      tier: 4,
      title: 'Fato: Template sem TTL & logs vazam ghp_',
      subtitle: 'project_template/app.py e ed_codex_transport.py',
      status: 'verificado',
      priority: 6,
      details: `${byId.get('VULN-06')?.beforeSummary ?? ''}\n\n${byId.get('VULN-07')?.beforeSummary ?? ''}`,
      evidence: `${byId.get('VULN-06')?.beforeProof ?? ''}\n${byId.get('VULN-07')?.beforeProof ?? ''}`,
      modules: [...(byId.get('VULN-06')?.modules ?? []), ...(byId.get('VULN-07')?.modules ?? [])],
    },

    // Tier 5: Validated Findings (7-Question Gate PASS)
    ...engagement.findings.map((f) => ({
      id: `n-finding-${f.id}`,
      kind: 'finding' as FlowNodeKind,
      tier: 5,
      title: `${f.id} · CVSS ${f.cvss}`,
      subtitle: f.category,
      status: f.status === 'corrigido' ? ('corrigido' as const) : ('verificado' as const),
      priority: f.severity === 'alta' ? 9 : f.severity === 'media' ? 6 : 3,
      severity: f.severity,
      findingId: f.id,
      skillIds: ['triage-validation', 'report-writing'],
      details: `${f.title}\n\n${f.beforeSummary}`,
      evidence: f.beforeProof,
      remediation: `${f.afterSummary}\n\nVerificação:\n${f.afterProof}`,
      modules: f.modules,
    })),

    // Tier 6: Digest / Hardening & Regression Proof
    {
      id: 'n-digest-fix',
      kind: 'digest',
      tier: 6,
      title: 'Hardening Aplicado · Commit e488021',
      subtitle: '109/109 testes verdes · 0 achados no scanner',
      status: 'corrigido',
      priority: 10,
      skillIds: ['evidence-hygiene', 'report-writing'],
      details:
        'Todas as 7 vulnerabilidades (3 Alta, 3 Média, 1 Baixa) foram corrigidas na causa raiz na branch security/audit-hardening, protegidas por 8 novos testes automatizados de regressão em test_ed_security_audit.py.',
      evidence: `${engagement.testsSummary}\n${engagement.scannerSummary}`,
      remediation:
        '9 módulos blindados com validação de IP público + DNS pinning, isolamento da porta 5178, RBAC estrito, sanitização CSV, validação Pillow/PDF, hardening do template Flask e redaction ampliado.',
    },
  ]

  const edges: FlowEdge[] = [
    // Begin -> Goals
    { id: 'e-b-g1', src: 'n-begin', dst: 'n-goal-net', rel: 'spawns' },
    { id: 'e-b-g2', src: 'n-begin', dst: 'n-goal-auth', rel: 'spawns' },
    { id: 'e-b-g3', src: 'n-begin', dst: 'n-goal-io', rel: 'spawns' },
    // Goals -> Hints
    { id: 'e-g1-h1', src: 'n-goal-net', dst: 'n-hint-ssrf', rel: 'spawns' },
    { id: 'e-g1-h2', src: 'n-goal-net', dst: 'n-hint-origin', rel: 'spawns' },
    { id: 'e-g2-h3', src: 'n-goal-auth', dst: 'n-hint-bfla', rel: 'spawns' },
    { id: 'e-g3-h4', src: 'n-goal-io', dst: 'n-hint-parity', rel: 'spawns' },
    // Hints -> Intents
    { id: 'e-h1-i1', src: 'n-hint-ssrf', dst: 'n-intent-ssrf', rel: 'derived_from' },
    { id: 'e-h2-i2', src: 'n-hint-origin', dst: 'n-intent-csrf', rel: 'derived_from' },
    { id: 'e-h3-i3', src: 'n-hint-bfla', dst: 'n-intent-bfla', rel: 'derived_from' },
    { id: 'e-h4-i4', src: 'n-hint-parity', dst: 'n-intent-io', rel: 'derived_from' },
    // Intents -> Facts
    { id: 'e-i1-f1', src: 'n-intent-ssrf', dst: 'n-fact-01', rel: 'yields' },
    { id: 'e-i2-f2', src: 'n-intent-csrf', dst: 'n-fact-02', rel: 'yields' },
    { id: 'e-i3-f3', src: 'n-intent-bfla', dst: 'n-fact-03', rel: 'yields' },
    { id: 'e-i4-f4', src: 'n-intent-io', dst: 'n-fact-04', rel: 'yields' },
    { id: 'e-i4-f5', src: 'n-intent-io', dst: 'n-fact-05', rel: 'yields' },
    // Facts -> Findings
    { id: 'e-f1-v1', src: 'n-fact-01', dst: 'n-finding-VULN-01', rel: 'proves' },
    { id: 'e-f2-v2', src: 'n-fact-02', dst: 'n-finding-VULN-02', rel: 'proves' },
    { id: 'e-f3-v3', src: 'n-fact-03', dst: 'n-finding-VULN-03', rel: 'proves' },
    { id: 'e-f4-v4', src: 'n-fact-04', dst: 'n-finding-VULN-04', rel: 'proves' },
    { id: 'e-f4-v5', src: 'n-fact-04', dst: 'n-finding-VULN-05', rel: 'proves' },
    { id: 'e-f5-v6', src: 'n-fact-05', dst: 'n-finding-VULN-06', rel: 'proves' },
    { id: 'e-f5-v7', src: 'n-fact-05', dst: 'n-finding-VULN-07', rel: 'proves' },
  ]

  // Extra findings added dynamically via Gate Validator
  for (const f of engagement.findings) {
    const nodeId = `n-finding-${f.id}`
    if (!edges.some((e) => e.dst === nodeId)) {
      edges.push({ id: `e-extra-${f.id}`, src: 'n-fact-05', dst: nodeId, rel: 'proves' })
    }
    edges.push({
      id: `e-fix-${f.id}`,
      src: nodeId,
      dst: 'n-digest-fix',
      rel: 'fixes',
      animated: f.status !== 'corrigido',
    })
  }

  // Merge user-created custom hypotheses / facts
  for (const c of customItems) {
    const tier = c.kind === 'hint' ? 2 : 4
    nodes.push({
      id: c.id,
      kind: c.kind,
      tier,
      title: c.title,
      subtitle: c.skillId ? `Custom · ${c.skillId}` : 'Adicionado manualmente',
      status: 'ativo',
      priority: 7,
      skillIds: c.skillId ? [c.skillId] : undefined,
      details: c.details,
    })
    edges.push({
      id: `e-custom-${c.id}`,
      src: c.parentId,
      dst: c.id,
      rel: c.kind === 'hint' ? 'spawns' : 'yields',
      animated: true,
    })
  }

  return { nodes, edges }
}

export function buildWorkflowGraph(
  engagement: Engagement,
  selectedSkills: SkillIndexItem[],
  customItems: CustomFlowItem[],
): { nodes: FlowNode[]; edges: FlowEdge[] } {
  if (engagement.isReferenceCase) {
    return buildEdyCrmGraph(engagement, customItems)
  }

  const nodes: FlowNode[] = []
  const edges: FlowEdge[] = []

  nodes.push({
    id: 'n-begin',
    kind: 'begin',
    tier: 0,
    title: `${engagement.name} — Escopo`,
    subtitle: engagement.authorizedExplicitly
      ? `Autorizado em ${engagement.authorizedAt}`
      : 'Aguardando confirmação explícita',
    status: engagement.authorizedExplicitly ? 'origem' : 'bloqueado',
    priority: 10,
    skillIds: ['bb-methodology'],
    details: `${engagement.ownerDeclaration || 'Sem declaração registrada.'}\n\nRepositório: ${engagement.repoUrl || 'Local'}\nStack: ${engagement.stack || 'Não informada'}`,
  })

  const scopeGoals = engagement.inScope.length
    ? engagement.inScope.slice(0, 4)
    : ['Superfície principal da aplicação', 'Autenticação & Controle de Acesso']

  scopeGoals.forEach((scope, idx) => {
    const gid = `n-goal-${idx}`
    nodes.push({
      id: gid,
      kind: 'goal',
      tier: 1,
      title: `Objetivo ${idx + 1}`,
      subtitle: scope,
      status: engagement.authorizedExplicitly ? 'ativo' : 'pendente',
      priority: 8,
      details: `Alvo IN-SCOPE definido para auditoria defensiva: ${scope}`,
    })
    edges.push({
      id: `e-b-${gid}`,
      src: 'n-begin',
      dst: gid,
      rel: 'spawns',
      animated: engagement.authorizedExplicitly,
    })
  })

  const skillsForHints = selectedSkills.slice(0, 5)
  if (skillsForHints.length > 0) {
    skillsForHints.forEach((sk, idx) => {
      const hid = `n-hint-${sk.id}`
      const parentGoal = `n-goal-${idx % scopeGoals.length}`
      nodes.push({
        id: hid,
        kind: 'hint',
        tier: 2,
        title: sk.id,
        subtitle: sk.category,
        status: 'ativo',
        priority: 7,
        skillIds: [sk.id],
        details: sk.description,
      })
      edges.push({
        id: `e-${parentGoal}-${hid}`,
        src: parentGoal,
        dst: hid,
        rel: 'spawns',
      })

      const iid = `n-intent-${sk.id}`
      nodes.push({
        id: iid,
        kind: 'intent',
        tier: 3,
        title: `Auditoria ${sk.id}`,
        subtitle: 'Executar via Multi-LLM ou Codex',
        status: engagement.authorizedExplicitly ? 'ativo' : 'pendente',
        priority: 7,
        skillIds: [sk.id],
        details: `Aplicar metodologia ${sk.id} nos arquivos em escopo e coletar prova reproduzível sanitizada.`,
      })
      edges.push({
        id: `e-${hid}-${iid}`,
        src: hid,
        dst: iid,
        rel: 'derived_from',
        animated: engagement.authorizedExplicitly,
      })
    })
  } else {
    nodes.push({
      id: 'n-hint-empty',
      kind: 'hint',
      tier: 2,
      title: 'Selecionar Skills no Catálogo',
      subtitle: 'Escolha classes hunt-* para este alvo',
      status: 'pendente',
      details:
        'Acesse a aba Catálogo (85 Skills) e marque as classes compatíveis com a stack deste projeto.',
    })
    edges.push({ id: 'e-g0-empty', src: 'n-goal-0', dst: 'n-hint-empty', rel: 'spawns' })
  }

  // Findings & Facts
  if (engagement.findings.length > 0) {
    engagement.findings.forEach((f, idx) => {
      const fid = `n-fact-${f.id}`
      const vid = `n-finding-${f.id}`
      const srcIntent =
        skillsForHints.length > 0
          ? `n-intent-${skillsForHints[idx % skillsForHints.length].id}`
          : 'n-hint-empty'

      nodes.push({
        id: fid,
        kind: 'fact',
        tier: 4,
        title: `Fato · ${f.id}`,
        subtitle: f.category,
        status: 'verificado',
        priority: f.severity === 'alta' ? 9 : 6,
        details: f.beforeSummary,
        evidence: f.beforeProof,
        modules: f.modules,
      })
      edges.push({ id: `e-${srcIntent}-${fid}`, src: srcIntent, dst: fid, rel: 'yields' })

      nodes.push({
        id: vid,
        kind: 'finding',
        tier: 5,
        title: `${f.id} · CVSS ${f.cvss}`,
        subtitle: f.title,
        status: f.status === 'corrigido' ? 'corrigido' : 'verificado',
        severity: f.severity,
        findingId: f.id,
        details: f.beforeSummary,
        evidence: f.beforeProof,
        remediation: f.afterSummary,
        modules: f.modules,
      })
      edges.push({ id: `e-${fid}-${vid}`, src: fid, dst: vid, rel: 'proves' })
    })

    nodes.push({
      id: 'n-digest-next',
      kind: 'digest',
      tier: 6,
      title: 'Correção & Testes de Regressão',
      subtitle: engagement.commitFix
        ? `Commit ${engagement.commitFix}`
        : `${engagement.findings.length} achado(s) aguardando patch`,
      status: engagement.findings.every((f) => f.status === 'corrigido') ? 'corrigido' : 'ativo',
      details:
        engagement.testsSummary ||
        'Aplicar correções defensivas em branch isolada e travar com suíte automatizada de regressão.',
    })
    engagement.findings.forEach((f) => {
      edges.push({
        id: `e-v-dig-${f.id}`,
        src: `n-finding-${f.id}`,
        dst: 'n-digest-next',
        rel: 'fixes',
        animated: f.status !== 'corrigido',
      })
    })
  } else {
    nodes.push({
      id: 'n-fact-pending',
      kind: 'fact',
      tier: 4,
      title: 'Coletar Fatos Empíricos',
      subtitle: 'Rode o Pesquisador Multi-LLM ou Codex',
      status: 'pendente',
      details:
        'Execute uma varredura autorizada na aba Pesquisador Multi-LLM ou registre um fato manualmente aqui no mapa.',
    })
    const anchor = skillsForHints.length > 0 ? `n-intent-${skillsForHints[0].id}` : 'n-hint-empty'
    edges.push({ id: 'e-to-fact-pending', src: anchor, dst: 'n-fact-pending', rel: 'yields' })

    nodes.push({
      id: 'n-finding-pending',
      kind: 'finding',
      tier: 5,
      title: 'Validação no 7-Question Gate',
      subtitle: '0 achados registrados ainda',
      status: 'pendente',
      details:
        'Submeta candidatos na aba Validador 7-Gate para registrar vulnerabilidades confirmadas neste mapa.',
    })
    edges.push({
      id: 'e-fact-to-gate',
      src: 'n-fact-pending',
      dst: 'n-finding-pending',
      rel: 'proves',
    })
  }

  for (const c of customItems) {
    const tier = c.kind === 'hint' ? 2 : 4
    nodes.push({
      id: c.id,
      kind: c.kind,
      tier,
      title: c.title,
      subtitle: c.skillId ? `Custom · ${c.skillId}` : 'Adicionado manualmente',
      status: 'ativo',
      priority: 7,
      skillIds: c.skillId ? [c.skillId] : undefined,
      details: c.details,
    })
    edges.push({
      id: `e-custom-${c.id}`,
      src: c.parentId,
      dst: c.id,
      rel: c.kind === 'hint' ? 'spawns' : 'yields',
      animated: true,
    })
  }

  return { nodes, edges }
}

/**
 * Calcula layout top-to-bottom (de cima para baixo) por camada (tier 0..6),
 * centralizando horizontalmente cada linha de nós para curvas Bézier limpas.
 */
export interface PositionedNode {
  node: FlowNode
  x: number
  y: number
  width: number
  height: number
}

export function computeTopDownLayout(nodes: FlowNode[]): {
  positioned: PositionedNode[]
  width: number
  height: number
  tierY: Map<number, number>
} {
  const NODE_W = 228
  const NODE_H = 98
  const GAP_X = 24
  const GAP_Y = 74
  const SUB_GAP_Y = 22
  const PAD_X = 44
  const PAD_Y = 48
  const MAX_PER_ROW = 4

  const byTier = new Map<number, FlowNode[]>()
  for (const n of nodes) {
    const list = byTier.get(n.tier) ?? []
    list.push(n)
    byTier.set(n.tier, list)
  }

  const tiers = [...byTier.keys()].sort((a, b) => a - b)
  let maxCols = 1
  for (const t of tiers) {
    const count = Math.min(MAX_PER_ROW, byTier.get(t)?.length ?? 1)
    if (count > maxCols) maxCols = count
  }

  const totalW = Math.max(980, maxCols * NODE_W + Math.max(0, maxCols - 1) * GAP_X + PAD_X * 2)
  const positioned: PositionedNode[] = []
  const tierY = new Map<number, number>()

  let cursorY = PAD_Y

  tiers.forEach((tier) => {
    const tierNodes = byTier.get(tier) ?? []
    tierY.set(tier, cursorY)

    // Quebra em sub-linhas balanceadas (ex.: 7 vulnerabilidades -> 4 em cima + 3 embaixo)
    const chunks: FlowNode[][] = []
    if (tierNodes.length <= MAX_PER_ROW) {
      chunks.push(tierNodes)
    } else {
      const splitAt = Math.ceil(tierNodes.length / Math.ceil(tierNodes.length / MAX_PER_ROW))
      for (let i = 0; i < tierNodes.length; i += splitAt) {
        chunks.push(tierNodes.slice(i, i + splitAt))
      }
    }

    chunks.forEach((chunk, subIdx) => {
      const rowW = chunk.length * NODE_W + Math.max(0, chunk.length - 1) * GAP_X
      const startX = (totalW - rowW) / 2
      const y = cursorY + subIdx * (NODE_H + SUB_GAP_Y)

      chunk.forEach((node, idx) => {
        positioned.push({
          node,
          x: startX + idx * (NODE_W + GAP_X),
          y,
          width: NODE_W,
          height: NODE_H,
        })
      })
    })

    const tierHeight = chunks.length * NODE_H + Math.max(0, chunks.length - 1) * SUB_GAP_Y
    cursorY += tierHeight + GAP_Y
  })

  const totalH = cursorY - GAP_Y + PAD_Y
  return { positioned, width: totalW, height: totalH, tierY }
}

export function computeLineage(
  nodeId: string,
  edges: FlowEdge[],
): { nodes: Set<string>; edges: Set<string> } {
  const activeNodes = new Set<string>([nodeId])
  const activeEdges = new Set<string>()

  // Subir (ancestrais)
  const upQueue = [nodeId]
  while (upQueue.length) {
    const cur = upQueue.shift()!
    for (const e of edges) {
      if (e.dst === cur && !activeEdges.has(e.id)) {
        activeEdges.add(e.id)
        if (!activeNodes.has(e.src)) {
          activeNodes.add(e.src)
          upQueue.push(e.src)
        }
      }
    }
  }

  // Descer (descendentes)
  const downQueue = [nodeId]
  while (downQueue.length) {
    const cur = downQueue.shift()!
    for (const e of edges) {
      if (e.src === cur && !activeEdges.has(e.id)) {
        activeEdges.add(e.id)
        if (!activeNodes.has(e.dst)) {
          activeNodes.add(e.dst)
          downQueue.push(e.dst)
        }
      }
    }
  }

  return { nodes: activeNodes, edges: activeEdges }
}
