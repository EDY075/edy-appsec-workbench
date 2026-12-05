import type { Engagement, PhaseId, ProviderPreset } from '../types'

export interface PhaseInfo {
  id: PhaseId
  number: string
  title: string
  short: string
  objective: string
  exitCriteria: string
  keySkills: string[]
}

export const PHASES: PhaseInfo[] = [
  {
    id: '01-escopo',
    number: '01',
    title: 'Escopo & Autorização',
    short: 'Escopo',
    objective:
      'Confirmar propriedade do repositório ou autorização formal por escrito (RoE), definir modo de engajamento e separar rigorosamente IN-SCOPE e OUT-OF-SCOPE.',
    exitCriteria: 'Termo de autorização registrado, ativos permitidos listados e regras de taxa definidas.',
    keySkills: ['bb-methodology', 'bug-bounty', 'redteam-mindset'],
  },
  {
    id: '02-recon',
    number: '02',
    title: 'Reconhecimento & Superfície',
    short: 'Recon',
    objective:
      'Mapear rotas HTTP, autenticação, upload de arquivos, conexões externas, bancos de dados e pontos de execução de código/comandos.',
    exitCriteria: 'Inventário de endpoints, sinks sensíveis e módulos irmãos mapeados para auditoria.',
    keySkills: ['web2-recon', 'offensive-osint', 'osint-methodology', 'hunt-source-leak'],
  },
  {
    id: '03-auditoria',
    number: '03',
    title: 'Auditoria Dirigida (hunt-*)',
    short: 'Auditoria',
    objective:
      'Aplicar classes específicas da stack (SSRF, CSRF, BFLA/IDOR, File Upload, SQLi, XSS, OAuth) focando em lacunas de paridade entre módulos.',
    exitCriteria: 'Candidatos concretos com linha de código e fluxo reproduzível em ambiente local.',
    keySkills: ['hunt-ssrf', 'hunt-auth-bypass', 'hunt-idor', 'hunt-file-upload', 'hunt-csrf'],
  },
  {
    id: '04-validacao',
    number: '04',
    title: 'Validação (7-Question Gate)',
    short: 'Validação',
    objective:
      'Submeter cada achado candidato às 7 perguntas de triagem + barreira de duas contas para eliminar falsos positivos e achados meramente teóricos.',
    exitCriteria: 'Veredito objetivo (PASS, KILL, DOWNGRADE ou CHAIN REQUIRED) com evidência HTTP reproduzível.',
    keySkills: ['triage-validation', 'exploit-completion'],
  },
  {
    id: '05-evidencias',
    number: '05',
    title: 'Higiene de Evidências',
    short: 'Evidências',
    objective:
      'Sanitizar logs, capturas, requisições HTTP e arquivos HAR removendo cookies de sessão, tokens Bearer/JWT, segredos e dados pessoais (PII).',
    exitCriteria: 'Provas de Antes e Depois 100% sanitizadas e prontas para relatório técnico ou case público.',
    keySkills: ['evidence-hygiene'],
  },
  {
    id: '06-relatorio',
    number: '06',
    title: 'Correção, Regressão & Entrega',
    short: 'Entrega',
    objective:
      'Corrigir cada vulnerabilidade na causa raiz em branch dedicada, travar com teste automatizado de regressão e auditar segredos antes de publicar.',
    exitCriteria: 'Suíte de testes verde (0 regressões), scanner de publicação limpo e relatório final documentado.',
    keySkills: ['report-writing', 'bugcrowd-reporting', 'redteam-report-template'],
  },
]

export const PROVIDER_PRESETS: ProviderPreset[] = [
  {
    id: 'openrouter',
    name: 'OpenRouter',
    category: 'cloud',
    endpoint: 'https://openrouter.ai/api/v1/chat/completions',
    defaultModel: 'openai/gpt-4.1-mini',
    authHeader: 'bearer',
    modelsHint: [
      'openai/gpt-4.1-mini',
      'anthropic/claude-sonnet-4',
      'google/gemini-2.5-pro',
      'deepseek/deepseek-r1',
      'openrouter/free',
    ],
    note: 'Acesso unificado a dezenas de modelos (OpenAI, Claude, Gemini, DeepSeek e rotas gratuitas) com uma única chave.',
  },
  {
    id: 'openai',
    name: 'OpenAI / Codex',
    category: 'cloud',
    endpoint: 'https://api.openai.com/v1/chat/completions',
    defaultModel: 'gpt-4.1',
    authHeader: 'bearer',
    modelsHint: ['gpt-4.1', 'gpt-4.1-mini', 'o4-mini', 'codex-mini-latest'],
    note: 'API oficial OpenAI / Codex. Para usar sua assinatura Codex CLI sem chave de API, copie no Prompt Studio ou aponte um gateway local.',
  },
  {
    id: 'gemini',
    name: 'Google Gemini',
    category: 'cloud',
    endpoint: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    defaultModel: 'gemini-2.5-flash',
    authHeader: 'bearer',
    modelsHint: ['gemini-2.5-pro', 'gemini-2.5-flash', 'gemini-2.0-flash'],
    note: 'Endpoint oficial OpenAI-compatible do Google AI Studio / Gemini usando sua chave GEMINI_API_KEY.',
  },
  {
    id: 'anthropic',
    name: 'Anthropic Claude',
    category: 'cloud',
    endpoint: 'https://api.anthropic.com/v1/messages',
    defaultModel: 'claude-sonnet-4-20250514',
    authHeader: 'x-api-key',
    modelsHint: ['claude-sonnet-4-20250514', 'claude-3-7-sonnet-latest', 'claude-3-5-haiku-latest'],
    note: 'API oficial da Anthropic (ou via proxy OpenRouter se preferir evitar restrições CORS de navegador).',
  },
  {
    id: 'groq',
    name: 'Groq',
    category: 'cloud',
    endpoint: 'https://api.groq.com/openai/v1/chat/completions',
    defaultModel: 'llama-3.3-70b-versatile',
    authHeader: 'bearer',
    modelsHint: ['llama-3.3-70b-versatile', 'qwen-qwq-32b', 'mixtral-8x7b-32768'],
    note: 'Inferência ultrarrápida compatível com OpenAI ideal para triagem e resumos executivos instantâneos.',
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    category: 'cloud',
    endpoint: 'https://api.deepseek.com/v1/chat/completions',
    defaultModel: 'deepseek-reasoner',
    authHeader: 'bearer',
    modelsHint: ['deepseek-reasoner', 'deepseek-chat'],
    note: 'API oficial DeepSeek para análise profunda de código e raciocínio passo a passo.',
  },
  {
    id: 'mistral',
    name: 'Mistral AI',
    category: 'cloud',
    endpoint: 'https://api.mistral.ai/v1/chat/completions',
    defaultModel: 'codestral-latest',
    authHeader: 'bearer',
    modelsHint: ['codestral-latest', 'mistral-large-latest', 'mistral-small-latest'],
    note: 'Excelente opção focada em revisão de código (Codestral) com endpoint compatível OpenAI.',
  },
  {
    id: 'xai',
    name: 'xAI Grok',
    category: 'cloud',
    endpoint: 'https://api.x.ai/v1/chat/completions',
    defaultModel: 'grok-3-mini',
    authHeader: 'bearer',
    modelsHint: ['grok-3-mini', 'grok-3'],
    note: 'Endpoint oficial da xAI compatível com OpenAI Chat Completions.',
  },
  {
    id: 'opencode',
    name: 'OpenCode / 9Router',
    category: 'local',
    endpoint: 'http://127.0.0.1:20128/v1/chat/completions',
    defaultModel: 'local-model',
    authHeader: 'bearer',
    modelsHint: ['local-model', 'codex-bridge', 'gemini-cli-bridge'],
    note: 'Conecta em gateway local (OpenCode, 9Router, LiteLLM ou ponte CLI do Codex/Gemini rodando em 127.0.0.1).',
  },
  {
    id: 'ollama',
    name: 'Ollama Local',
    category: 'local',
    endpoint: 'http://127.0.0.1:11434/v1/chat/completions',
    defaultModel: 'qwen2.5-coder:14b',
    authHeader: 'none',
    modelsHint: ['qwen2.5-coder:14b', 'llama3.3', 'deepseek-r1:14b'],
    note: '100% offline na sua máquina via Ollama — sem envio de código para nuvem externa.',
  },
  {
    id: 'lmstudio',
    name: 'LM Studio Local',
    category: 'local',
    endpoint: 'http://127.0.0.1:1234/v1/chat/completions',
    defaultModel: 'local-model',
    authHeader: 'none',
    modelsHint: ['local-model', 'qwen2.5-coder-32b-instruct'],
    note: 'Servidor local OpenAI-compatible do LM Studio rodando em 127.0.0.1:1234.',
  },
  {
    id: 'custom',
    name: 'Custom OpenAI-compat',
    category: 'local',
    endpoint: 'http://127.0.0.1:8000/v1/chat/completions',
    defaultModel: 'custom-model',
    authHeader: 'none',
    modelsHint: ['custom-model'],
    note: 'Qualquer servidor OpenAI-compatible (vLLM, LiteLLM, Azure OpenAI ou proxy corporativo autorizado).',
  },
]

export const REFERENCE_ENGAGEMENT: Engagement = {
  id: 'edy-crm-2026-12',
  name: 'EDY-CRM',
  repoUrl: 'https://github.com/EDY075/EDY-CRM',
  stack: 'Python 3.12 · Flask/Waitress · React 19 · TypeScript · SQLite',
  type: 'Repositório próprio (GitHub / Local)',
  ownerDeclaration: 'Repositório próprio de Edmilson Gomes (EDY075) auditado em clone local isolado, sem dados reais.',
  authorizedExplicitly: true,
  authorizedAt: '2026-12-05',
  inScope: [
    'backend/ed_*.py (~190 rotas /api/ed/*)',
    'backend/project_template/app.py',
    'scripts/preview_static.py e scripts/backup-edy.py',
    'frontend/src/ed/*',
  ],
  outOfScope: [
    'Serviços externos reais (OpenAI, Infisical, n8n, Cloudflare, Instagram)',
    'Credenciais ou contas de terceiros',
  ],
  rateLimit: 'Servidor local em memória (Flask test_client) · sem tráfego externo',
  branchFix: 'security/audit-hardening',
  commitFix: 'e488021',
  testsSummary: '109/109 testes aprovados (8 novos testes de regressão em test_ed_security_audit.py)',
  scannerSummary: 'scripts/auditar-publicacao.py -> 0 achados em 539 arquivos e 548 blobs',
  isReferenceCase: true,
  findings: [
    {
      id: 'VULN-01',
      severity: 'alta',
      cvss: '7.5',
      title: 'SSRF e reutilização silenciosa de credencial no Cofre Infisical e n8n',
      category: 'SSRF + Exfiltração de Credenciais',
      modules: ['backend/ed_vault.py', 'backend/ed_destinations.py'],
      beforeSummary:
        'PUT /api/ed/cofre aceitava endereços loopback, portas customizadas e IP de metadata sem validar IP público nem fixar DNS; trocar o endpoint sem reenviar o segredo mantinha o client_secret antigo salvo.',
      beforeProof:
        'PUT /api/ed/cofre {"endpoint":"https://127.0.0.1:8443"} -> HTTP 200\nPUT /api/ed/cofre {"endpoint":"https://169.254.169.254"} -> HTTP 200\nTroca de endpoint sem client_secret -> HTTP 200 (secret mantido)',
      afterSummary:
        'Trava estrita na porta 443 + validação sintática de URL pública + conexão fixada no IP público via HTTPSConnectionPool (anti-DNS-rebinding) e bloqueio de troca de endpoint/URL sem reenviar a credencial.',
      afterProof:
        'Loopback / Metadata / Porta != 443 -> HTTP 400 Bloqueado\nTroca de endpoint no Cofre ou n8n sem segredo -> HTTP 400 Bloqueado',
      status: 'corrigido',
    },
    {
      id: 'VULN-02',
      severity: 'alta',
      cvss: '7.1',
      title: 'Colisão da porta 5178 entre Vite dev e pool de prévias (CSRF local)',
      category: 'Cross-Origin / CSRF Local',
      modules: ['backend/ed_app.py', 'backend/ed_projects.py'],
      beforeSummary:
        'A porta 5178 permanecia fixa na allowlist de Origin e também fazia parte da faixa 5163..5189 usada pelos projetos gerados. Como duas portas em 127.0.0.1 enviam Sec-Fetch-Site: same-site, a requisição mutável passava.',
      beforeProof:
        'POST /api/ed/empresas (Origin: http://127.0.0.1:5178, Sec-Fetch-Site: same-site) -> HTTP 201\nGET /api/ed/health (Host: [::1]:5128) -> HTTP 403 (bug IPv6)',
      afterSummary:
        'Porta 5178 removida da allowlist padrão (opt-in explícito em dev), excluída do pool de projetos e do frame-src, bloqueio de same-site/Referer cross-port e parsing correto de Host IPv6 via urlsplit.',
      afterProof:
        'POST via Origin :5178 ou Referer :5135 -> HTTP 403 Bloqueado\nGET /api/ed/health (Host: [::1]:5128) -> HTTP 200 OK',
      status: 'corrigido',
    },
    {
      id: 'VULN-03',
      severity: 'alta',
      cvss: '7.1',
      title: 'Quebra de controle de acesso por função (BFLA) em rotas operacionais',
      category: 'Broken Function Level Authorization',
      modules: ['backend/ed_access.py'],
      beforeSummary:
        'Usuário com papel operador alcançava rotas administrativas fora de admin_paths: diagnóstico interno, edição do funil comercial global, testes de provedores pagos/runtime e instalação de modelo local de voz.',
      beforeProof:
        'GET /api/ed/operacao/diagnostico -> HTTP 200 (operador/leitor)\nPUT /api/ed/crm/funil -> HTTP 200 (operador)\nPOST /api/ed/provedores/openrouter/testar -> HTTP 200 (operador)',
      afterSummary:
        'Todas as rotas administrativas e operacionais foram adicionadas à barreira de papel administrador em identify(), além da correção do bug lógico ao enviar {"revogar": false} para o último admin.',
      afterProof:
        'Operador e Leitor em todas as rotas administrativas -> HTTP 403 (Esta configuração exige papel administrador)',
      status: 'corrigido',
    },
    {
      id: 'VULN-04',
      severity: 'media',
      cvss: '6.5',
      title: 'Bypass de CSV Formula Injection com prefixos de controle e espaços',
      category: 'CSV Injection',
      modules: ['backend/ed_crm.py'],
      beforeSummary:
        'A exportação CSV verificava apenas =, +, -, @ no primeiro byte, permitindo bypass com tabulação (\\t=), retorno de carro (\\r@) ou espaços precedendo fórmulas.',
      beforeProof: 'Campo descricao com "\\t=HYPERLINK(...)" exportado sem aspa simples protetora.',
      afterSummary:
        'Função _sanitize_csv_cell() neutraliza prefixos =, +, -, @, \\t, \\r e qualquer operador de fórmula precedido por espaços ou quebras de linha.',
      afterProof: 'Exportação CSV gera "\'\\t=HYPERLINK(...)", "\'  +1+1" e "\'\\r@SUM(1,1)".',
      status: 'corrigido',
    },
    {
      id: 'VULN-05',
      severity: 'media',
      cvss: '5.9',
      title: 'Upload na Biblioteca validando apenas extensão sem magic bytes',
      category: 'Unrestricted File Upload',
      modules: ['backend/ed_library.py'],
      beforeSummary:
        'Diferente do upload principal de materiais, /api/ed/biblioteca/importar não validava conteúdo real: HTML com <script> renomeado para evil.png era aceito com HTTP 201 sem trava de Decompression Bomb.',
      beforeProof: 'POST /api/ed/biblioteca/importar com HTML disfarçado de evil.png -> HTTP 201 Criado',
      afterSummary:
        'Validação real com Pillow (PNG/JPEG/WEBP, limite 24 MP e DecompressionBombWarning como erro), verificação de assinatura %PDF- em PDFs e uso de store.arquivo_seguro() no download /original.',
      afterProof: 'HTML como evil.png e texto falso como doc.pdf -> HTTP 400 Rejeitado',
      status: 'corrigido',
    },
    {
      id: 'VULN-06',
      severity: 'media',
      cvss: '5.8',
      title: 'Hardening do template Flask de aplicações geradas pelo CRM',
      category: 'Session / Race Condition / Upload',
      modules: ['backend/project_template/app.py'],
      beforeSummary:
        'Aplicações geradas herdavam /setup sem lock transacional, sessão sem PERMANENT_SESSION_LIFETIME nem rotação de CSRF pós-login, e upload aceitando BMP sem proteção contra Decompression Bomb.',
      beforeProof: 'Upload BMP aceito; CSRF mantido após login; sessão sem expiração configurada.',
      afterSummary:
        'BEGIN IMMEDIATE em /setup, expiração de 8h + rotação de token CSRF no login, upload restrito a PNG/JPEG/WEBP com trava de bomb, X-Frame-Options: DENY e suporte a IPv6 [::1].',
      afterProof: 'test_vuln06_generated_project_template_hardening -> PASSED (CSRF rotacionado, BMP -> HTTP 400)',
      status: 'corrigido',
    },
    {
      id: 'VULN-07',
      severity: 'baixa',
      cvss: '3.7',
      title: 'Headers defensivos complementares e ampliação do sanitizador de logs',
      category: 'Defense in Depth / Secret Redaction',
      modules: ['backend/ed_app.py', 'backend/ed_codex_transport.py'],
      beforeSummary:
        'Ausência de X-Frame-Options e Permissions-Policy; sanitizador de erros não mascarava tokens ghp_/github_pat_, Basic <base64> nem campos senha e x-n8n-api-key.',
      beforeProof: 'sanitize("ghp_... Basic dXNlcjpwYXNz") mantinha ambos visíveis no texto retornado.',
      afterSummary:
        'Headers X-Frame-Options: DENY e Permissions-Policy adicionados; regexes de sanitização ampliadas para mascarar tokens GitHub, Basic auth e chaves sensíveis.',
      afterProof: 'Headers presentes e 100% dos padrões sensíveis substituídos por [credencial omitida] / [omitido].',
      status: 'corrigido',
    },
  ],
}
