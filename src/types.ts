export type Locale = 'pt-BR' | 'en' | 'es'

export type ThemeId = 'linen' | 'obsidian' | 'slate' | 'espresso'

export type TabId = 'overview' | 'workflow' | 'agent' | 'catalog' | 'researcher' | 'gate' | 'audit'

export type OperatorRole = 'admin' | 'auditor' | 'viewer'

export interface OperatorSession {
  id: string
  name: string
  email: string
  role: OperatorRole
  signedAt: string
  consentAccepted: boolean
  mode: 'server' | 'local-demo'
  clientInfo: string
}

export type AuditAction =
  | 'AUTH_LOGIN'
  | 'AUTH_LOGOUT'
  | 'TARGET_CREATED'
  | 'TARGET_AUTHORIZED'
  | 'FLOW_NODE_ADDED'
  | 'AGENT_SCAN_RUN'
  | 'CVE_LOOKUP_RUN'
  | 'LLM_RESEARCH_RUN'
  | 'PROMPT_COPIED'
  | 'FINDING_VALIDATED'
  | 'DATA_EXPORTED'

export interface AuditEvent {
  seq: number
  timestamp: string
  actorName: string
  actorEmail: string
  actorRole: OperatorRole
  action: AuditAction
  targetName: string
  summary: string
  mode: 'server' | 'local-demo'
  ip?: string
  prevHash: string
  hash: string
}

export type SkillCategoryKey =
  | 'methodology'
  | 'recon'
  | 'web_api'
  | 'enterprise'
  | 'ai_web3'
  | 'validation'
  | 'evidence'
  | 'reporting'
  | 'reference'

export interface SkillIndexItem {
  id: string
  slug: string
  description: string
  category: SkillCategoryKey
  phase: PhaseId
  lines: number
  sourcePath: string
}

export interface SkillDetailItem {
  description: string
  headings: string[]
  excerpt: string
  truncated: boolean
}

export interface CommandIndexItem {
  id: string
  command: string
  description: string
  sourcePath: string
}

export interface CommandDetailItem {
  headings: string[]
  excerpt: string
}

export type PhaseId =
  | '01-escopo'
  | '02-recon'
  | '03-auditoria'
  | '04-validacao'
  | '05-evidencias'
  | '06-relatorio'

export type Severity = 'alta' | 'media' | 'baixa'

export interface Finding {
  id: string
  severity: Severity
  cvss: string
  title: string
  category: string
  modules: string[]
  beforeSummary: string
  beforeProof: string
  afterSummary: string
  afterProof: string
  status: 'corrigido' | 'validado' | 'em_triagem'
}

export type EngagementType =
  | 'Repositório próprio (GitHub / Local)'
  | 'Pentest com RoE assinada'
  | 'Bug Bounty (in-scope)'
  | 'Laboratório / Treinamento'

export interface Engagement {
  id: string
  name: string
  repoUrl: string
  stack: string
  type: EngagementType
  ownerDeclaration: string
  authorizedExplicitly: boolean
  authorizedAt: string
  inScope: string[]
  outOfScope: string[]
  rateLimit: string
  branchFix?: string
  commitFix?: string
  testsSummary?: string
  scannerSummary?: string
  isReferenceCase?: boolean
  findings: Finding[]
}

export type ProviderId =
  | 'openrouter'
  | 'openai'
  | 'gemini'
  | 'anthropic'
  | 'groq'
  | 'deepseek'
  | 'mistral'
  | 'xai'
  | 'opencode'
  | 'ollama'
  | 'lmstudio'
  | 'custom'

export interface ProviderPreset {
  id: ProviderId
  name: string
  category: 'cloud' | 'local'
  endpoint: string
  defaultModel: string
  authHeader: 'bearer' | 'x-api-key' | 'none'
  modelsHint: string[]
  note: string
}

export interface LlmAccountProfile {
  id: string
  label: string
  providerId: ProviderId
  endpoint: string
  model: string
  role: 'both' | 'audit' | 'chat'
  // Chave de API mantida APENAS em memória de sessão (nunca salva em localStorage)
  sessionApiKey: string
  lastStatus?: 'idle' | 'ok' | 'error'
  lastLatencyMs?: number
  lastMessage?: string
}

export type ScanProfileId = 'quick' | 'balanced' | 'exhaustive'
