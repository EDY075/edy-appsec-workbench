import type { Locale, OperatorRole, SkillCategoryKey, TabId, ThemeId } from '../types'

export interface ThemeMeta {
  id: ThemeId
  swatchBg: string
  swatchAccent: string
  labels: Record<Locale, string>
}

export const THEMES: ThemeMeta[] = [
  {
    id: 'linen',
    swatchBg: '#EFE9DF',
    swatchAccent: '#1E4D3B',
    labels: { 'pt-BR': 'Bege Claro', en: 'Alabaster Linen', es: 'Beige Claro' },
  },
  {
    id: 'obsidian',
    swatchBg: '#121519',
    swatchAccent: '#6FD1A8',
    labels: { 'pt-BR': 'Obsidian', en: 'Obsidian', es: 'Obsidian' },
  },
  {
    id: 'slate',
    swatchBg: '#101926',
    swatchAccent: '#82B9FA',
    labels: { 'pt-BR': 'Slate Azul', en: 'Slate Blueprint', es: 'Slate Azul' },
  },
  {
    id: 'espresso',
    swatchBg: '#181310',
    swatchAccent: '#E2A86E',
    labels: { 'pt-BR': 'Espresso', en: 'Espresso Copper', es: 'Espresso' },
  },
]

export const LOCALES: { id: Locale; short: string; label: string }[] = [
  { id: 'pt-BR', short: 'PT', label: 'Português (BR)' },
  { id: 'en', short: 'EN', label: 'English' },
  { id: 'es', short: 'ES', label: 'Español' },
]

export interface Translations {
  appName: string
  appSubtitle: string
  topbar: {
    activeTarget: string
    theme: string
    language: string
    toggleSidebar: string
    logout: string
    serverMode: string
    localDemoMode: string
  }
  roles: Record<OperatorRole, string>
  nav: Record<TabId, { step: string; title: string; hint: string }>
  categories: Record<SkillCategoryKey, string>
  login: {
    title: string
    subtitle: string
    serverDetected: string
    localNotice: string
    nameLabel: string
    namePlaceholder: string
    emailLabel: string
    emailPlaceholder: string
    passwordLabel: string
    passwordPlaceholder: string
    roleLabel: string
    consentTitle: string
    consentBody: string
    submit: string
    errorMissing: string
    errorConsent: string
    errorPassword: string
    chainCardTitle: string
    chainCardBody: string
    chainBullets: string[]
  }
  overview: {
    title: string
    subtitle: string
    newTarget: string
    exportJson: string
    nextStepWorkflow: string
    nextStepResearch: string
    authorizedBadge: string
    pendingBadge: string
    inScope: string
    outScope: string
    highLabel: string
    mediumLabel: string
    lowLabel: string
    findingsTitle: string
    findingsSubtitle: string
    allFilter: string
    highFilter: string
    mediumFilter: string
    lowFilter: string
    beforeLabel: string
    afterLabel: string
    emptyFindings: string
    formTitle: string
    formDesc: string
    fieldName: string
    fieldRepo: string
    fieldStack: string
    fieldType: string
    fieldRate: string
    fieldOwner: string
    fieldInScope: string
    fieldOutScope: string
    fieldAuthCheck: string
    createBtn: string
    cancelBtn: string
    uiCaptureCaption: string
  }
  workflow: {
    title: string
    subtitle: string
    fullscreenOpen: string
    fullscreenExit: string
    modeGraph: string
    modeSteps: string
    replayBtn: string
    replayingBtn: string
    showAllBtn: string
    addNodeBtn: string
    fitBtn: string
    toggleInspector: string
    searchPlaceholder: string
    panHint: string
    inspectorEmpty: string
    modulesLabel: string
    beforeEvidence: string
    afterRemediation: string
    skillsStep: string
    upstreamLabel: string
    downstreamLabel: string
    rootNodeNote: string
    leafNodeNote: string
    openResearcher: string
    openGate: string
    tiers: string[]
    kinds: {
      begin: string
      goal: string
      hint: string
      intent: string
      fact: string
      finding: string
      digest: string
    }
    rels: {
      spawns: string
      derived_from: string
      yields: string
      proves: string
      fixes: string
    }
    addFormTitle: string
    addKindLabel: string
    addKindHint: string
    addKindFact: string
    addParentLabel: string
    addSkillLabel: string
    addTitleLabel: string
    addDetailsLabel: string
    addSubmit: string
  }
  catalog: {
    title: string
    subtitle: string
    skillsTab: string
    commandsTab: string
    openResearcher: string
    searchSkills: string
    searchCommands: string
    allCategories: string
    selectedTag: string
    useBtn: string
    removeBtn: string
    addBtn: string
    copyCall: string
    copied: string
    headingsLabel: string
    previewLabel: string
    loadingDetails: string
    linesUnit: string
  }
  researcher: {
    title: string
    subtitle: string
    blockedBanner: string
    reviewAuthBtn: string
    step1Title: string
    endpointLabel: string
    modelLabel: string
    apiKeyLabel: string
    apiKeyPlaceholderBearer: string
    apiKeyPlaceholderOptional: string
    step2Title: string
    editCatalogBtn: string
    defaultSkillsNote: string
    goalLabel: string
    codeLabel: string
    uploadFiles: string
    loadedFiles: string
    codePlaceholder: string
    runBtn: string
    runningBtn: string
    copyPromptBtn: string
    promptStudioTitle: string
    copyAll: string
    responseBadge: string
  }
  gate: {
    title: string
    subtitle: string
    checklistTitle: string
    yes: string
    no: string
    recordTitle: string
    fieldTitle: string
    fieldSeverity: string
    fieldCvss: string
    fieldCategory: string
    fieldModules: string
    fieldBefore: string
    fieldProof: string
    fieldAfter: string
    saveBtn: string
    viewOnMapBtn: string
    verdicts: {
      PASS: { title: string; desc: string }
      KILL: { title: string; desc: string }
      DOWNGRADE: { title: string; desc: string }
      CHAIN: { title: string; desc: string }
      HYGIENE: { title: string; desc: string }
    }
    questions: { id: string; code: string; q: string; hint: string }[]
  }
  audit: {
    title: string
    subtitle: string
    verifyBtn: string
    exportJsonBtn: string
    exportCsvBtn: string
    chainValid: string
    chainTampered: string
    totalEvents: string
    currentOperator: string
    storageMode: string
    serverGuideTitle: string
    serverGuideBody: string
    govTitle: string
    govBody: string
    byokTitle: string
    byokBody: string
    licenseTitle: string
    licenseBody: string
    emptyLog: string
  }
  fleet: {
    title: string
    subtitle: string
    modePublicBtn: string
    modePrivateBtn: string
    checkNowBtn: string
    checkingBtn: string
    retryBtn: string
    rateLimitedNotice: string
    zeroLeakTitle: string
    zeroLeakBody: string
    kpiScore: string
    kpiSitesUp: string
    kpiHeadersFull: string
    kpiLatency: string
    kpiPublicRepos: string
    historyTitle: string
    historySubtitle: string
    historyEmpty: string
    lastCheckLabel: string
    sparkScoreLabel: string
    sparkLatencyLabel: string
    sitesTitle: string
    sitesSubtitle: string
    pagesPlatformNote: string
    inspectHeadersBtn: string
    hideHeadersBtn: string
    headerMissingLabel: string
    probeTitle: string
    probeSubtitle: string
    probeInputLabel: string
    probeBtn: string
    probingBtn: string
    reposTitle: string
    reposSubtitle: string
    searchPlaceholder: string
    filters: {
      all: string
      live: string
      own: string
      forks: string
    }
    badgesTitle: string
    badgesSubtitle: string
    copyMarkdownBtn: string
    copiedBtn: string
    privateTitle: string
    privateSubtitle: string
    connectBridgeBtn: string
    connectingBridgeBtn: string
    importJsonBtn: string
    privateEmptyTitle: string
    privateEmptyBody: string
    privateTotal: string
    privateCount: string
    publicCount: string
    privateAlerts: string
    privateFilters: {
      all: string
      private: string
      public: string
      alerts: string
    }
    liveBadgeLabel: string
    gaugeSubtitle: string
    probePresetsLabel: string
    chartTooltipHint: string
    coverageLabel: string
  }
}

export const TRANSLATIONS: Record<Locale, Translations> = {
  'pt-BR': {
    appName: 'EDY AppSec Workbench',
    appSubtitle: 'Plataforma de Auditoria Defensiva',
    topbar: {
      activeTarget: 'Alvo ativo',
      theme: 'Tema',
      language: 'Idioma',
      toggleSidebar: 'Alternar menu lateral',
      logout: 'Encerrar sessão',
      serverMode: 'Servidor Forense Ativo',
      localDemoMode: 'Modo Local / Demo',
    },
    roles: {
      admin: 'Administrador',
      auditor: 'Auditor',
      viewer: 'Leitor',
    },
    nav: {
      overview: {
        step: '',
        title: 'Alvos e Escopo',
        hint: 'Defina o projeto, escopo e exporte relatórios',
      },
      fleet: {
        step: '',
        title: 'Frota Ao Vivo',
        hint: 'Uptime, headers HTTP 6/6, badges SVG e modo privado',
      },
      workflow: {
        step: '',
        title: 'Mapa de Fluxo',
        hint: 'Visualize de cima para baixo cada etapa e prova',
      },
      agent: {
        step: '',
        title: 'Agente e CVEs',
        hint: 'Converse em paralelo, consulte CVEs e veja alarmes',
      },
      catalog: {
        step: '',
        title: 'Skills e Comandos',
        hint: '85 técnicas e 16 comandos Claude-BugHunter',
      },
      researcher: {
        step: '',
        title: 'Contas IA e Prompts',
        hint: 'Gerencie 12 provedores LLM, teste e copie prompts',
      },
      gate: {
        step: '',
        title: 'Validador 7-Gate',
        hint: 'Filtre falsos positivos e grave achados reais',
      },
      audit: {
        step: '',
        title: 'Provas e Auditoria',
        hint: 'Quem fez o quê, hashes SHA-256 e licenças',
      },
    },
    categories: {
      methodology: 'Metodologia',
      recon: 'Reconhecimento',
      web_api: 'Web AppSec e APIs',
      enterprise: 'Enterprise e Cloud',
      ai_web3: 'IA, Web3 e Especialidades',
      validation: 'Validação e Triagem',
      evidence: 'Higiene de Evidências',
      reporting: 'Relatório e Entrega',
      reference: 'Referência e Payloads',
    },
    login: {
      title: 'Acesso Autenticado e Responsável',
      subtitle:
        'Identifique o operador antes de usar o painel. Toda ação relevante gera registro assinado com SHA-256 encadeado para rastreabilidade completa.',
      serverDetected: 'Servidor de auditoria forense conectado (IP real + armazenamento append-only).',
      localNotice:
        'Executando em modo local/estático (GitHub Pages). A cadeia SHA-256 roda no navegador; para valor probatório com IP real e logs imutáveis no servidor, inicie server/audit-server.mjs.',
      nameLabel: 'Nome completo do operador',
      namePlaceholder: 'Ex.: Edmilson Gomes',
      emailLabel: 'E-mail ou identificador',
      emailPlaceholder: 'ex.: edmilson@empresa.com',
      passwordLabel: 'Senha de acesso (mín. 6 caracteres)',
      passwordPlaceholder: 'Digite sua senha para derivar credencial da sessão',
      roleLabel: 'Papel operacional',
      consentTitle: 'Termo obrigatório de uso exclusivamente autorizado',
      consentBody:
        'Declaro que utilizarei esta plataforma apenas em repositórios próprios, laboratórios locais ou sistemas com autorização formal por escrito (RoE / programa in-scope), estando ciente do registro de autoria, data/hora e integridade SHA-256.',
      submit: 'Assinar termo e entrar no painel',
      errorMissing: 'Preencha seu nome e identificador/e-mail para registrar autoria.',
      errorPassword: 'Informe uma senha com pelo menos 6 caracteres.',
      errorConsent: 'Você precisa aceitar o termo de uso autorizado para continuar.',
      chainCardTitle: 'Rastreabilidade e Provas contra Uso Indevido',
      chainCardBody:
        'Projetado para proteger o autor do projeto e comprovar responsabilidade em auditorias reais:',
      chainBullets: [
        'Cada sessão grava operador, papel, aceite explícito do termo e timestamp UTC.',
        'Cada alvo cadastrado, execução de IA, achado validado e exportação recebe hash SHA-256 ligado ao evento anterior.',
        'Se qualquer linha do histórico for adulterada, o verificador acusa quebra imediata da cadeia.',
        'Exportação pronta em JSON e CSV forense + servidor Node append-only incluso no repositório.',
      ],
    },
    overview: {
      title: 'Alvos e Escopo Autorizado',
      subtitle:
        'Comece selecionando o case de referência EDY-CRM ou cadastre qualquer repositório seu com confirmação explícita de escopo.',
      newTarget: 'Cadastrar novo alvo',
      exportJson: 'Exportar JSON',
      nextStepWorkflow: 'Ver fluxo completo no Mapa',
      nextStepResearch: 'Abrir no Pesquisador IA',
      authorizedBadge: 'Escopo autorizado',
      pendingBadge: 'Autorização pendente',
      inScope: 'Dentro do escopo (permitido)',
      outScope: 'Fora do escopo (proibido)',
      highLabel: 'Severidade Alta',
      mediumLabel: 'Severidade Média',
      lowLabel: 'Severidade Baixa',
      findingsTitle: 'Registro de Vulnerabilidades (Antes e Depois)',
      findingsSubtitle:
        'Clique em qualquer item para inspecionar a causa raiz, a prova reproduzível sanitizada e o teste de regressão pós-correção.',
      allFilter: 'Todas',
      highFilter: 'Alta',
      mediumFilter: 'Média',
      lowFilter: 'Baixa',
      beforeLabel: 'Antes — Causa raiz e prova reproduzível',
      afterLabel: 'Depois — Correção aplicada e verificação',
      emptyFindings:
        'Nenhum achado registrado neste filtro. Use a etapa 05 (Validador 7-Gate) para qualificar e gravar vulnerabilidades comprovadas.',
      formTitle: 'Novo repositório ou escopo autorizado',
      formDesc: 'A confirmação explícita libera o Pesquisador IA e fica gravada na trilha forense.',
      fieldName: 'Nome do projeto',
      fieldRepo: 'URL do repositório ou caminho local',
      fieldStack: 'Tecnologias (stack)',
      fieldType: 'Tipo de engajamento',
      fieldRate: 'Limite operacional / ambiente',
      fieldOwner: 'Declaração de propriedade ou referência da RoE',
      fieldInScope: 'Dentro do escopo (1 item por linha)',
      fieldOutScope: 'Fora do escopo (1 item por linha)',
      fieldAuthCheck:
        'Confirmo formalmente que sou proprietário deste ativo ou possuo autorização por escrito para realizar revisão defensiva neste escopo.',
      createBtn: 'Salvar e selecionar alvo',
      cancelBtn: 'Cancelar',
      uiCaptureCaption: 'Captura real do EDY-CRM em ambiente local isolado',
    },
    workflow: {
      title: 'Mapa de Fluxo de Exploração',
      subtitle:
        'Acompanhe de cima para baixo todo o raciocínio sobre o alvo ativo. Clique e arraste o canvas, use Tela Cheia para máxima nitidez ou alterne para Leitura em Etapas.',
      fullscreenOpen: 'Abrir em Tela Cheia',
      fullscreenExit: 'Voltar ao Modo Normal',
      modeGraph: 'Mapa Visual',
      modeSteps: 'Leitura em Etapas',
      replayBtn: 'Reproduzir passo a passo',
      replayingBtn: 'Reproduzindo...',
      showAllBtn: 'Mostrar tudo',
      addNodeBtn: 'Adicionar pista ou fato',
      fitBtn: 'Ajustar à tela',
      toggleInspector: 'Detalhes do nó',
      searchPlaceholder: 'Filtrar nó por nome, VULN ou skill...',
      panHint: 'Arraste para mover o mapa · Clique em um nó para destacar a linhagem completa',
      inspectorEmpty: 'Selecione um nó no mapa para ver evidências, módulos e linhagem.',
      modulesLabel: 'Módulos afetados',
      beforeEvidence: 'Fato / Prova antes da correção',
      afterRemediation: 'Correção e verificação',
      skillsStep: 'Skills usadas nesta etapa',
      upstreamLabel: 'Veio de (etapa anterior)',
      downstreamLabel: 'Levou para (próxima etapa)',
      rootNodeNote: 'Ponto de origem da auditoria.',
      leafNodeNote: 'Etapa final concluída desta trilha.',
      openResearcher: 'Pesquisar com IA',
      openGate: 'Validar no 7-Gate',
      tiers: [
        '01 Escopo',
        '02 Objetivos',
        '03 Ideias e Skills',
        '04 Sondas',
        '05 Fatos',
        '06 Vulnerabilidades',
        '07 Correção',
      ],
      kinds: {
        begin: 'Início',
        goal: 'Objetivo',
        hint: 'Ideia / Pista',
        intent: 'Intenção',
        fact: 'Fato',
        finding: 'Vulnerabilidade',
        digest: 'Correção',
      },
      rels: {
        spawns: 'gera',
        derived_from: 'deriva',
        yields: 'produz fato',
        proves: 'comprova',
        fixes: 'corrige',
      },
      addFormTitle: 'Registrar nova Ideia/Pista ou Fato Empírico no mapa',
      addKindLabel: 'Tipo de registro',
      addKindHint: 'Ideia / Pista (Camada 03)',
      addKindFact: 'Fato Empírico (Camada 05)',
      addParentLabel: 'Conectar abaixo de',
      addSkillLabel: 'Skill vinculada (opcional)',
      addTitleLabel: 'Título objetivo',
      addDetailsLabel: 'Descrição ou prova sanitizada',
      addSubmit: 'Adicionar ao mapa e registrar na auditoria',
    },
    catalog: {
      title: 'Catálogo de Skills e Comandos',
      subtitle:
        'Todas as 85 skills e 16 comandos do Claude-BugHunter. O texto completo é carregado sob demanda para manter o painel instantâneo.',
      skillsTab: 'Skills',
      commandsTab: 'Comandos Slash',
      openResearcher: 'Ir para Pesquisador IA',
      searchSkills: 'Buscar por técnica (ssrf, idor, csrf, nextjs, oauth, triage...)',
      searchCommands: 'Buscar comando (/hunt, /recon, /triage, /report...)',
      allCategories: 'Todas as categorias',
      selectedTag: 'Selecionada',
      useBtn: 'Selecionar',
      removeBtn: 'Remover da seleção',
      addBtn: 'Selecionar para auditoria',
      copyCall: 'Copiar instrução',
      copied: 'Copiado',
      headingsLabel: 'Seções principais',
      previewLabel: 'Conteúdo de referência',
      loadingDetails: 'Carregando detalhes da skill sob demanda...',
      linesUnit: 'linhas',
    },
    researcher: {
      title: 'Pesquisador Multi-LLM e Prompt Studio',
      subtitle:
        'Escolha seu provedor de IA (OpenRouter, OpenAI, Gemini, OpenCode ou local) usando chave apenas na memória desta sessão, ou copie o prompt estruturado pronto para o Codex.',
      blockedBanner:
        'A chamada direta de IA está bloqueada porque o alvo selecionado ainda não possui autorização explícita registrada.',
      reviewAuthBtn: 'Autorizar alvo agora',
      step1Title: '1. Escolha o provedor de IA (chave somente nesta sessão)',
      endpointLabel: 'Endpoint compatível com OpenAI',
      modelLabel: 'Modelo',
      apiKeyLabel: 'Chave de API (nunca gravada em disco ou navegador)',
      apiKeyPlaceholderBearer: 'Cole sua chave somente para esta sessão',
      apiKeyPlaceholderOptional: 'Opcional para servidores locais (Ollama / LM Studio)',
      step2Title: '2. Skills e trecho de código para revisar',
      editCatalogBtn: 'Alterar skills',
      defaultSkillsNote: 'Usando conjunto padrão: bb-methodology, triage-validation, evidence-hygiene e report-writing.',
      goalLabel: 'Foco desta auditoria',
      codeLabel: 'Código, rotas ou arquivos do projeto autorizado',
      uploadFiles: 'Carregar arquivos locais',
      loadedFiles: 'Arquivos carregados:',
      codePlaceholder: 'Cole aqui trechos de backend/rotas ou carregue arquivos locais (remova segredos reais antes).',
      runBtn: 'Executar análise em',
      runningBtn: 'Analisando...',
      copyPromptBtn: 'Copiar prompt para Codex / Claude',
      promptStudioTitle: 'Prompt pronto (com escopo e 7-Gate)',
      copyAll: 'Copiar tudo',
      responseBadge: 'Análise retornada por',
    },
    gate: {
      title: 'Validador 7-Question Gate',
      subtitle:
        'Responda às 7 perguntas de triagem antes de aceitar um achado. Isso elimina falsos positivos e grava vulnerabilidades confirmadas direto no Mapa de Fluxo.',
      checklistTitle: 'Critérios obrigatórios de validação',
      yes: 'Sim',
      no: 'Não',
      recordTitle: 'Gravar achado validado no alvo ativo',
      fieldTitle: 'Título claro da vulnerabilidade',
      fieldSeverity: 'Severidade',
      fieldCvss: 'CVSS 3.1',
      fieldCategory: 'Categoria',
      fieldModules: 'Arquivos afetados (separados por vírgula)',
      fieldBefore: 'Causa raiz (Antes)',
      fieldProof: 'Prova reproduzível sanitizada',
      fieldAfter: 'Correção defensiva planejada ou aplicada (Depois)',
      saveBtn: 'Gravar no alvo e no Mapa de Fluxo',
      viewOnMapBtn: 'Abrir no Mapa de Fluxo',
      verdicts: {
        PASS: {
          title: 'APROVADO (PASS)',
          desc: 'Todas as 7 barreiras foram cumpridas com prova sanitizada. Pronto para registrar e corrigir.',
        },
        KILL: {
          title: 'DESCARTAR (KILL)',
          desc: 'Falta escopo autorizado, reprodução real ou o item é falso positivo clássico. Não reportar.',
        },
        DOWNGRADE: {
          title: 'REBAIXAR (DOWNGRADE)',
          desc: 'Impacto isolado baixo ou apenas preventivo. Classifique como melhoria defensiva.',
        },
        CHAIN: {
          title: 'ENCADEAR (CHAIN REQUIRED)',
          desc: 'Complete a prova com duas contas/papéis ou demonstre cadeia de impacto real antes de fechar.',
        },
        HYGIENE: {
          title: 'SANITIZAR EVIDÊNCIAS',
          desc: 'Remova tokens, cookies, chaves ou dados pessoais da prova antes de salvar.',
        },
      },
      questions: [
        {
          id: 'q1',
          code: 'Q1',
          q: 'O ativo e a rota estão explicitamente dentro do escopo autorizado?',
          hint: 'Sem escopo autorizado formal, interrompa imediatamente.',
        },
        {
          id: 'q2',
          code: 'Q2',
          q: 'O comportamento foi reproduzido empiricamente no código ou servidor local?',
          hint: 'Suposições teóricas sem evidência concreta não passam.',
        },
        {
          id: 'q3',
          code: 'Q3',
          q: 'Existe impacto concreto de segurança (acesso indevido, SSRF, bypass, execução)?',
          hint: 'Alertas genéricos sem impacto real devem ser rebaixados.',
        },
        {
          id: 'q4',
          code: 'Q4',
          q: 'O candidato foge da lista de itens sempre rejeitados (self-XSS, info pública trivial)?',
          hint: 'Mantém a auditoria focada apenas em riscos genuínos.',
        },
        {
          id: 'q5',
          code: 'Q5',
          q: 'A vulnerabilidade gera impacto sozinha sem depender de outra falha?',
          hint: 'Se depender de outra falha, documente como cadeia.',
        },
        {
          id: 'q6',
          code: 'Q6',
          q: 'Em falhas de acesso (IDOR/BFLA), foi validado com duas contas/papéis distintos?',
          hint: 'Barreira de duas contas: provar acesso de papel inferior a recurso restrito.',
        },
        {
          id: 'q7',
          code: 'Q7',
          q: 'As evidências estão 100% sanitizadas (sem tokens reais, senhas ou PII)?',
          hint: 'Regra obrigatória de higiene antes de gravar ou exportar.',
        },
      ],
    },
    audit: {
      title: 'Provas, Trilha Forense e Licenças',
      subtitle:
        'Histórico encadeado com SHA-256 mostrando quem realizou cada ação, quando ocorreu e se houve qualquer adulteração nos registros.',
      verifyBtn: 'Verificar integridade SHA-256',
      exportJsonBtn: 'Exportar provas JSON',
      exportCsvBtn: 'Exportar provas CSV',
      chainValid: 'Cadeia íntegra — nenhuma adulteração detectada',
      chainTampered: 'Alerta — divergência encontrada na cadeia SHA-256',
      totalEvents: 'Eventos assinados',
      currentOperator: 'Operador autenticado',
      storageMode: 'Modo de armazenamento',
      serverGuideTitle: 'Como ativar o servidor forense append-only (provas com IP real)',
      serverGuideBody:
        'Para ambientes corporativos ou uso com equipe, execute o servidor incluso no repositório. Ele grava IP real, User-Agent, autenticação scrypt e log imutável em disco:',
      govTitle: 'Postura Defensiva (Part 0)',
      govBody:
        'Uso restrito a repositórios próprios, laboratórios isolados ou contratos com autorização formal por escrito (RoE).',
      byokTitle: 'Segurança das Chaves (BYOK)',
      byokBody:
        'Chaves de API ficam apenas na memória volátil da aba. Nada é salvo em localStorage, cookies ou código-fonte.',
      licenseTitle: 'Atribuição Open-Source (MIT + CC BY 4.0)',
      licenseBody:
        'Catálogo metodológico derivado de Claude-BugHunter (Sachin Sharma / elementalsouls/Claude-BugHunter). Código sob MIT e conteúdo metodológico sob CC BY 4.0.',
      emptyLog: 'Nenhum evento registrado nesta sessão.',
    },
    fleet: {
      title: 'Painel Vivo de Frota (AppSec + Uptime)',
      subtitle:
        'Monitoramento contínuo em Cloudflare Worker com Cron de 30 min, KV, Service Bindings, auditoria de 6 headers e badges SVG ao vivo.',
      modePublicBtn: 'Frota Pública · Worker',
      modePrivateBtn: 'Frota Privada · Local',
      checkNowBtn: 'Re-checar agora',
      checkingBtn: 'Verificando...',
      retryBtn: 'Tentar novamente',
      rateLimitedNotice: 'Aguarde 60 segundos entre verificações manuais públicas (proteção contra abuso).',
      zeroLeakTitle: 'Arquitetura Híbrida Zero-Vazamento',
      zeroLeakBody:
        'A vitrine pública exibe exclusivamente os repositórios e sites públicos de EDY075. Dados dos repositórios privados ficam restritos à Ponte Local ou à importação em memória.',
      kpiScore: 'Score Público',
      kpiSitesUp: 'Sites Online',
      kpiHeadersFull: 'Workers 6/6 Headers',
      kpiLatency: 'Latência Média',
      kpiPublicRepos: 'Repos Públicos',
      historyTitle: 'Histórico Recente (Cron 30 min)',
      historySubtitle: 'Últimos snapshots gravados automaticamente no Cloudflare KV.',
      historyEmpty: 'Aguardando primeiros pontos de histórico no KV.',
      lastCheckLabel: 'Última verificação',
      sparkScoreLabel: 'Score da Frota (%)',
      sparkLatencyLabel: 'Latência Média (ms)',
      liveBadgeLabel: 'LIVE · Cron 30m',
      gaugeSubtitle: 'Saúde pública em tempo real',
      probePresetsLabel: 'Atalhos rápidos',
      chartTooltipHint: 'Passe o mouse ou toque nos pontos para inspecionar cada execução.',
      coverageLabel: 'Cobertura de headers',
      sitesTitle: 'Sites Públicos Monitorados Ao Vivo',
      sitesSubtitle: 'Status HTTP real, latência e validação dos 6 Security Headers essenciais.',
      pagesPlatformNote: 'GitHub Pages não permite customizar headers de segurança HTTP.',
      inspectHeadersBtn: 'Inspecionar headers',
      hideHeadersBtn: 'Ocultar headers',
      headerMissingLabel: 'ausente',
      probeTitle: 'Probe SSRF-Safe Sob Demanda',
      probeSubtitle: 'Audite em tempo real qualquer URL pública HTTPS sem expor rede interna.',
      probeInputLabel: 'URL pública HTTPS para auditoria de headers',
      probeBtn: 'Auditar Headers',
      probingBtn: 'Auditando...',
      reposTitle: 'Repositórios Públicos (GitHub EDY075)',
      reposSubtitle: 'Inventário público sincronizado pelo Worker direto da API do GitHub.',
      searchPlaceholder: 'Buscar por nome, linguagem ou tópico...',
      filters: {
        all: 'Todos',
        live: 'Com site',
        own: 'Próprios',
        forks: 'Forks',
      },
      badgesTitle: 'Badges SVG Dinâmicos para README',
      badgesSubtitle: 'Servidos da borda da Cloudflare com atualização contínua.',
      copyMarkdownBtn: 'Copiar Markdown',
      copiedBtn: 'Copiado',
      privateTitle: 'Modo Privado Local (Inventário Completo)',
      privateSubtitle: 'Carrega seus 38 repositórios e alertas apenas nesta sessão em memória (nunca gravado no bundle ou localStorage).',
      connectBridgeBtn: 'Conectar Ponte Local',
      connectingBridgeBtn: 'Conectando...',
      importJsonBtn: 'Importar JSON local',
      privateEmptyTitle: 'Nenhum inventário privado carregado na memória',
      privateEmptyBody:
        'Inicie a Ponte Local autenticada (127.0.0.1:4295) para consultar os 38 repositórios com gh CLI ou importe um relatório JSON local.',
      privateTotal: 'Total de Repos',
      privateCount: 'Privados',
      publicCount: 'Públicos',
      privateAlerts: 'Alertas Dependabot',
      privateFilters: {
        all: 'Todos',
        private: 'Privados',
        public: 'Públicos',
        alerts: 'Com Alertas',
      },
    },
  },

  en: {
    appName: 'EDY AppSec Workbench',
    appSubtitle: 'Defensive Security Engineering',
    topbar: {
      activeTarget: 'Active target',
      theme: 'Theme',
      language: 'Language',
      toggleSidebar: 'Toggle sidebar',
      logout: 'Sign out',
      serverMode: 'Forensic Server Active',
      localDemoMode: 'Local / Demo Mode',
    },
    roles: {
      admin: 'Administrator',
      auditor: 'Auditor',
      viewer: 'Viewer',
    },
    nav: {
      overview: {
        step: '',
        title: 'Targets & Scope',
        hint: 'Define targets, scope and export reports',
      },
      fleet: {
        step: '',
        title: 'Live Fleet',
        hint: 'Uptime, 6/6 HTTP headers, SVG badges & local private mode',
      },
      workflow: {
        step: '',
        title: 'Workflow Map',
        hint: 'Follow top-to-bottom scope, ideas, facts and fixes',
      },
      agent: {
        step: '',
        title: 'Agent & CVEs',
        hint: 'Chat in parallel, search live CVEs and review alarms',
      },
      catalog: {
        step: '',
        title: 'Skills & Commands',
        hint: '85 techniques and 16 Claude-BugHunter commands',
      },
      researcher: {
        step: '',
        title: 'AI Accounts & Prompts',
        hint: 'Manage 12 LLM providers, test and copy prompts',
      },
      gate: {
        step: '',
        title: '7-Gate Validator',
        hint: 'Eliminate false positives and record real findings',
      },
      audit: {
        step: '',
        title: 'Proofs & Audit Log',
        hint: 'Who did what, SHA-256 hash chain and licenses',
      },
    },
    categories: {
      methodology: 'Methodology',
      recon: 'Reconnaissance',
      web_api: 'Web AppSec & APIs',
      enterprise: 'Enterprise & Cloud',
      ai_web3: 'AI, Web3 & Specialties',
      validation: 'Validation & Triage',
      evidence: 'Evidence Hygiene',
      reporting: 'Reporting & Delivery',
      reference: 'Reference & Payloads',
    },
    login: {
      title: 'Authenticated & Accountable Access',
      subtitle:
        'Identify the operator before entering the workbench. Every critical action is recorded in a SHA-256 hash chain for full accountability.',
      serverDetected: 'Forensic audit server connected (real IP capture + append-only storage).',
      localNotice:
        'Running in static/local mode (GitHub Pages). SHA-256 chaining runs in-browser; for evidentiary real-IP server logs, start server/audit-server.mjs included in this repo.',
      nameLabel: 'Operator full name',
      namePlaceholder: 'e.g. Alex Rivera',
      emailLabel: 'Email or operator ID',
      emailPlaceholder: 'e.g. alex@company.com',
      passwordLabel: 'Password (min. 6 characters)',
      passwordPlaceholder: 'Enter password to derive session credential',
      roleLabel: 'Operational role',
      consentTitle: 'Mandatory authorized-use agreement',
      consentBody:
        'I confirm I will use this platform exclusively on repositories I own, isolated labs, or targets with written authorization (RoE / in-scope program), acknowledging full authorship and SHA-256 audit logging.',
      submit: 'Sign agreement and enter workbench',
      errorMissing: 'Enter your name and email/ID to record authorship.',
      errorPassword: 'Password must be at least 6 characters.',
      errorConsent: 'You must accept the authorized-use agreement to proceed.',
      chainCardTitle: 'Tamper-Evident Accountability Trail',
      chainCardBody:
        'Designed to protect project maintainers and preserve verifiable evidence against misuse:',
      chainBullets: [
        'Each session logs operator identity, role, explicit RoE acceptance and UTC timestamp.',
        'Target authorization, AI research runs, validated findings and exports are chained via SHA-256.',
        'Any tampered entry immediately fails the built-in hash chain integrity check.',
        'One-click JSON/CSV forensic export + optional append-only Node audit server included.',
      ],
    },
    overview: {
      title: 'Targets & Authorized Scope',
      subtitle:
        'Start with the verified EDY-CRM reference audit or register any repository you own with explicit scope authorization.',
      newTarget: 'Add authorized target',
      exportJson: 'Export JSON',
      nextStepWorkflow: 'Open full Workflow Map',
      nextStepResearch: 'Open in AI Researcher',
      authorizedBadge: 'Authorized scope',
      pendingBadge: 'Authorization pending',
      inScope: 'In-scope (allowed)',
      outScope: 'Out-of-scope (forbidden)',
      highLabel: 'High Severity',
      mediumLabel: 'Medium Severity',
      lowLabel: 'Low Severity',
      findingsTitle: 'Vulnerability Ledger (Before & After)',
      findingsSubtitle:
        'Select any row to inspect root cause, sanitized reproducible proof and post-fix regression verification.',
      allFilter: 'All',
      highFilter: 'High',
      mediumFilter: 'Medium',
      lowFilter: 'Low',
      beforeLabel: 'Before — Root cause & reproducible proof',
      afterLabel: 'After — Applied fix & verification',
      emptyFindings:
        'No findings match this filter yet. Use Step 05 (7-Gate Validator) to qualify and record confirmed vulnerabilities.',
      formTitle: 'New authorized repository or scope',
      formDesc: 'Explicit authorization unlocks the AI Researcher and is signed into the audit log.',
      fieldName: 'Project name',
      fieldRepo: 'Repository URL or local path',
      fieldStack: 'Tech stack',
      fieldType: 'Engagement type',
      fieldRate: 'Operational limit / environment',
      fieldOwner: 'Ownership declaration or RoE reference',
      fieldInScope: 'In-scope assets (one per line)',
      fieldOutScope: 'Out-of-scope assets (one per line)',
      fieldAuthCheck:
        'I formally confirm that I own this asset or hold explicit written permission to run defensive security testing within this scope.',
      createBtn: 'Save and select target',
      cancelBtn: 'Cancel',
      uiCaptureCaption: 'Real capture of EDY-CRM in isolated local environment',
    },
    workflow: {
      title: 'Exploration Workflow Map',
      subtitle:
        'Track top-to-bottom reasoning on the active target. Drag to pan, switch to Fullscreen for crystal-clear inspection, or toggle Step Reading mode.',
      fullscreenOpen: 'Open Fullscreen',
      fullscreenExit: 'Exit Fullscreen',
      modeGraph: 'Visual Graph',
      modeSteps: 'Step Reading',
      replayBtn: 'Replay top-to-bottom',
      replayingBtn: 'Replaying...',
      showAllBtn: 'Show all',
      addNodeBtn: 'Add hint or fact',
      fitBtn: 'Fit to screen',
      toggleInspector: 'Node details',
      searchPlaceholder: 'Filter node by name, VULN or skill...',
      panHint: 'Drag canvas to pan · Click any node to highlight its complete lineage',
      inspectorEmpty: 'Select any node on the map to inspect evidence, modules and lineage.',
      modulesLabel: 'Affected modules',
      beforeEvidence: 'Empirical fact / Proof before fix',
      afterRemediation: 'Remediation & verification',
      skillsStep: 'Skills linked to this step',
      upstreamLabel: 'Derived from (upstream)',
      downstreamLabel: 'Leads to (downstream)',
      rootNodeNote: 'Audit origin node.',
      leafNodeNote: 'Final verified stage of this branch.',
      openResearcher: 'Audit with AI',
      openGate: 'Validate in 7-Gate',
      tiers: [
        '01 Scope',
        '02 Goals',
        '03 Hints & Skills',
        '04 Probes',
        '05 Facts',
        '06 Findings',
        '07 Remediation',
      ],
      kinds: {
        begin: 'Start',
        goal: 'Goal',
        hint: 'Hint / Idea',
        intent: 'Intent',
        fact: 'Fact',
        finding: 'Finding',
        digest: 'Fix',
      },
      rels: {
        spawns: 'spawns',
        derived_from: 'derives',
        yields: 'yields fact',
        proves: 'proves',
        fixes: 'remediates',
      },
      addFormTitle: 'Add a new Hint/Idea or Empirical Fact to the graph',
      addKindLabel: 'Node type',
      addKindHint: 'Hint / Idea (Tier 03)',
      addKindFact: 'Empirical Fact (Tier 05)',
      addParentLabel: 'Connect under',
      addSkillLabel: 'Linked skill (optional)',
      addTitleLabel: 'Short title',
      addDetailsLabel: 'Summary or sanitized evidence',
      addSubmit: 'Insert into map and sign audit log',
    },
    catalog: {
      title: 'Skills & Commands Catalog',
      subtitle:
        'All 85 skills and 16 commands from Claude-BugHunter. Full skill bodies load on demand to keep initial load fast.',
      skillsTab: 'Skills',
      commandsTab: 'Slash Commands',
      openResearcher: 'Open AI Researcher',
      searchSkills: 'Search technique (ssrf, idor, csrf, nextjs, oauth, triage...)',
      searchCommands: 'Search command (/hunt, /recon, /triage, /report...)',
      allCategories: 'All categories',
      selectedTag: 'Selected',
      useBtn: 'Select',
      removeBtn: 'Remove from selection',
      addBtn: 'Select for audit',
      copyCall: 'Copy instruction',
      copied: 'Copied',
      headingsLabel: 'Key sections',
      previewLabel: 'Reference content',
      loadingDetails: 'Loading skill details on demand...',
      linesUnit: 'lines',
    },
    researcher: {
      title: 'Multi-LLM Researcher & Prompt Studio',
      subtitle:
        'Connect your own provider (OpenRouter, OpenAI, Gemini, OpenCode or local gateway) with session-only keys, or copy the authorized prompt for Codex.',
      blockedBanner:
        'Direct LLM execution is locked until explicit authorization is recorded for the active target.',
      reviewAuthBtn: 'Authorize target now',
      step1Title: '1. Choose AI provider (session-only key)',
      endpointLabel: 'OpenAI-compatible endpoint',
      modelLabel: 'Model',
      apiKeyLabel: 'API Key (never persisted to storage or code)',
      apiKeyPlaceholderBearer: 'Paste your key for this session only',
      apiKeyPlaceholderOptional: 'Optional for local gateways (Ollama / LM Studio)',
      step2Title: '2. Selected skills & code context',
      editCatalogBtn: 'Edit skills',
      defaultSkillsNote: 'Default bundle active: bb-methodology, triage-validation, evidence-hygiene and report-writing.',
      goalLabel: 'Audit objective',
      codeLabel: 'Source snippets or files from authorized target',
      uploadFiles: 'Load local files',
      loadedFiles: 'Loaded files:',
      codePlaceholder: 'Paste backend/route snippets or load local files (strip real secrets first).',
      runBtn: 'Run analysis via',
      runningBtn: 'Analyzing...',
      copyPromptBtn: 'Copy prompt for Codex / Claude',
      promptStudioTitle: 'Ready-to-paste prompt (Scope + 7-Gate)',
      copyAll: 'Copy all',
      responseBadge: 'Analysis from',
    },
    gate: {
      title: '7-Question Gate Validator',
      subtitle:
        'Qualify every candidate through 7 triage gates before recording it. Eliminates false positives and feeds validated findings directly into the Workflow Map.',
      checklistTitle: 'Mandatory triage criteria',
      yes: 'Yes',
      no: 'No',
      recordTitle: 'Save validated finding to active target',
      fieldTitle: 'Clear vulnerability title',
      fieldSeverity: 'Severity',
      fieldCvss: 'CVSS 3.1',
      fieldCategory: 'Category',
      fieldModules: 'Affected files (comma-separated)',
      fieldBefore: 'Root cause (Before)',
      fieldProof: 'Sanitized reproducible proof',
      fieldAfter: 'Planned or applied fix (After)',
      saveBtn: 'Save to target & Workflow Map',
      viewOnMapBtn: 'View on Workflow Map',
      verdicts: {
        PASS: {
          title: 'PASS — VALIDATED FINDING',
          desc: 'All 7 triage gates passed with sanitized evidence. Ready to record and remediate.',
        },
        KILL: {
          title: 'KILL — DO NOT REPORT',
          desc: 'Missing scope authorization, empirical reproduction, or falls under always-rejected noise.',
        },
        DOWNGRADE: {
          title: 'DOWNGRADE — LOW IMPACT',
          desc: 'Isolated security impact is minimal. Track as defensive hardening only.',
        },
        CHAIN: {
          title: 'CHAIN REQUIRED',
          desc: 'Complete two-account proof or demonstrate a concrete impact chain before finalizing.',
        },
        HYGIENE: {
          title: 'SANITIZE EVIDENCE FIRST',
          desc: 'Strip real tokens, cookies, credentials or PII before storing or sharing.',
        },
      },
      questions: [
        {
          id: 'q1',
          code: 'Q1',
          q: 'Is the asset and route explicitly inside the authorized scope?',
          hint: 'Stop immediately if outside written authorization.',
        },
        {
          id: 'q2',
          code: 'Q2',
          q: 'Was the behavior empirically reproduced in code or local runtime?',
          hint: 'Theoretical guesses without concrete proof do not pass.',
        },
        {
          id: 'q3',
          code: 'Q3',
          q: 'Is there concrete security impact (unauthorized access, SSRF, bypass, RCE)?',
          hint: 'Generic hardening notes without impact should be downgraded.',
        },
        {
          id: 'q4',
          code: 'Q4',
          q: 'Is it outside the always-rejected list (self-XSS, trivial public info)?',
          hint: 'Keeps triage focused on genuine risks.',
        },
        {
          id: 'q5',
          code: 'Q5',
          q: 'Does the vulnerability stand on its own without needing another bug?',
          hint: 'Otherwise document it as a chain requirement.',
        },
        {
          id: 'q6',
          code: 'Q6',
          q: 'For access control bugs (IDOR/BFLA), was it proven with two distinct accounts/roles?',
          hint: 'Two-account bar: prove lower-privileged access to restricted actions.',
        },
        {
          id: 'q7',
          code: 'Q7',
          q: 'Is all evidence 100% sanitized (no real tokens, passwords or PII)?',
          hint: 'Mandatory evidence-hygiene requirement before saving.',
        },
      ],
    },
    audit: {
      title: 'Forensic Proofs, Audit Log & Licenses',
      subtitle:
        'SHA-256 hash-chained log proving who executed each action, when it happened, and whether any record was tampered with.',
      verifyBtn: 'Verify SHA-256 integrity',
      exportJsonBtn: 'Export JSON proofs',
      exportCsvBtn: 'Export CSV proofs',
      chainValid: 'Chain valid — no tampering detected',
      chainTampered: 'Alert — hash mismatch detected in chain',
      totalEvents: 'Signed events',
      currentOperator: 'Signed-in operator',
      storageMode: 'Storage mode',
      serverGuideTitle: 'Enable the append-only forensic server (real IP capture)',
      serverGuideBody:
        'For team or production accountability, run the included Node server. It records real client IP, User-Agent, scrypt sessions and append-only JSONL storage:',
      govTitle: 'Defensive Posture (Part 0)',
      govBody:
        'Restricted strictly to owned repositories, isolated labs or written RoE engagements.',
      byokTitle: 'BYOK Key Safety',
      byokBody:
        'API keys stay strictly in transient tab memory. Never written to localStorage, cookies or git.',
      licenseTitle: 'Open-Source Attribution (MIT + CC BY 4.0)',
      licenseBody:
        'Methodological catalog derived from Claude-BugHunter (Sachin Sharma / elementalsouls/Claude-BugHunter). Code under MIT; methodology content under CC BY 4.0.',
      emptyLog: 'No events recorded yet.',
    },
    fleet: {
      title: 'Live Fleet Monitor (AppSec + Uptime)',
      subtitle:
        'Continuous Cloudflare Worker monitoring with 30-min Cron, KV storage, Service Bindings, 6-header checks and live SVG badges.',
      modePublicBtn: 'Public Fleet · Worker',
      modePrivateBtn: 'Private Fleet · Local',
      checkNowBtn: 'Re-check now',
      checkingBtn: 'Checking...',
      retryBtn: 'Try again',
      rateLimitedNotice: 'Please wait 60 seconds between public manual re-checks.',
      zeroLeakTitle: 'Zero-Leak Hybrid Architecture',
      zeroLeakBody:
        'The public showcase only displays EDY075 public repositories and live sites. Private repository metrics remain strictly in your Local Bridge or browser session memory.',
      kpiScore: 'Public Score',
      kpiSitesUp: 'Sites Up',
      kpiHeadersFull: 'Workers 6/6 Headers',
      kpiLatency: 'Avg Latency',
      kpiPublicRepos: 'Public Repos',
      historyTitle: 'Recent History (30-min Cron)',
      historySubtitle: 'Latest snapshots persisted in Cloudflare KV.',
      historyEmpty: 'Waiting for first history data points in KV.',
      lastCheckLabel: 'Last check',
      sparkScoreLabel: 'Fleet Score (%)',
      sparkLatencyLabel: 'Average Latency (ms)',
      liveBadgeLabel: 'LIVE · 30m Cron',
      gaugeSubtitle: 'Real-time public posture',
      probePresetsLabel: 'Quick presets',
      chartTooltipHint: 'Hover or tap data points to inspect each snapshot.',
      coverageLabel: 'Header coverage',
      sitesTitle: 'Live Monitored Public Sites',
      sitesSubtitle: 'Real HTTP status, latency and validation of 6 essential security headers.',
      pagesPlatformNote: 'GitHub Pages does not support custom HTTP response headers.',
      inspectHeadersBtn: 'Inspect headers',
      hideHeadersBtn: 'Hide headers',
      headerMissingLabel: 'missing',
      probeTitle: 'On-Demand SSRF-Safe Live Probe',
      probeSubtitle: 'Audit any public HTTPS URL on demand while blocking internal/metadata ranges.',
      probeInputLabel: 'Public HTTPS URL for security header audit',
      probeBtn: 'Audit Headers',
      probingBtn: 'Auditing...',
      reposTitle: 'Public Repositories (GitHub EDY075)',
      reposSubtitle: 'Public inventory synced by the Worker directly from the GitHub API.',
      searchPlaceholder: 'Search by name, language or topic...',
      filters: {
        all: 'All',
        live: 'With live URL',
        own: 'Owned',
        forks: 'Forks',
      },
      badgesTitle: 'Live SVG Badges for README',
      badgesSubtitle: 'Served at the Cloudflare edge and continuously updated.',
      copyMarkdownBtn: 'Copy Markdown',
      copiedBtn: 'Copied',
      privateTitle: 'Local Private Mode (Full Inventory)',
      privateSubtitle: 'Loads all 38 repositories strictly in transient browser memory (never saved to bundle or localStorage).',
      connectBridgeBtn: 'Connect Local Bridge',
      connectingBridgeBtn: 'Connecting...',
      importJsonBtn: 'Import local JSON',
      privateEmptyTitle: 'No private inventory loaded in memory',
      privateEmptyBody:
        'Start the authenticated Local Bridge (127.0.0.1:4295) to query all 38 repositories via gh CLI or import a local JSON report.',
      privateTotal: 'Total Repos',
      privateCount: 'Private',
      publicCount: 'Public',
      privateAlerts: 'Dependabot Alerts',
      privateFilters: {
        all: 'All',
        private: 'Private',
        public: 'Public',
        alerts: 'With Alerts',
      },
    },
  },

  es: {
    appName: 'EDY AppSec Workbench',
    appSubtitle: 'Ingeniería de Seguridad Defensiva',
    topbar: {
      activeTarget: 'Objetivo activo',
      theme: 'Tema',
      language: 'Idioma',
      toggleSidebar: 'Alternar menú lateral',
      logout: 'Cerrar sesión',
      serverMode: 'Servidor Forense Activo',
      localDemoMode: 'Modo Local / Demo',
    },
    roles: {
      admin: 'Administrador',
      auditor: 'Auditor',
      viewer: 'Lector',
    },
    nav: {
      overview: {
        step: '',
        title: 'Objetivos y Alcance',
        hint: 'Define el proyecto, alcance y exporta informes',
      },
      fleet: {
        step: '',
        title: 'Flota en Vivo',
        hint: 'Uptime, headers HTTP 6/6, badges SVG y modo privado',
      },
      workflow: {
        step: '',
        title: 'Mapa de Flujo',
        hint: 'Sigue de arriba hacia abajo cada paso y evidencia',
      },
      agent: {
        step: '',
        title: 'Agente y CVEs',
        hint: 'Chatea en paralelo, consulta CVEs y revisa alarmas',
      },
      catalog: {
        step: '',
        title: 'Skills y Comandos',
        hint: '85 técnicas y 16 comandos Claude-BugHunter',
      },
      researcher: {
        step: '',
        title: 'Cuentas IA y Prompts',
        hint: 'Gestiona 12 proveedores LLM, prueba y copia prompts',
      },
      gate: {
        step: '',
        title: 'Validador 7-Gate',
        hint: 'Filtra falsos positivos y guarda hallazgos reales',
      },
      audit: {
        step: '',
        title: 'Pruebas y Auditoría',
        hint: 'Quién hizo qué, cadena SHA-256 y licencias',
      },
    },
    categories: {
      methodology: 'Metodología',
      recon: 'Reconocimiento',
      web_api: 'Web AppSec y APIs',
      enterprise: 'Enterprise y Cloud',
      ai_web3: 'IA, Web3 y Especialidades',
      validation: 'Validación y Triaje',
      evidence: 'Higiene de Evidencias',
      reporting: 'Informes y Entrega',
      reference: 'Referencia y Payloads',
    },
    login: {
      title: 'Acceso Autenticado y Responsable',
      subtitle:
        'Identifica al operador antes de entrar. Cada acción crítica se firma en una cadena SHA-256 para trazabilidad verificable.',
      serverDetected: 'Servidor de auditoría forense conectado (IP real + registro append-only).',
      localNotice:
        'Ejecutando en modo estático/local (GitHub Pages). La cadena SHA-256 corre en el navegador; para logs con IP real e inmutables en servidor, inicia server/audit-server.mjs.',
      nameLabel: 'Nombre completo del operador',
      namePlaceholder: 'Ej.: Carlos Méndez',
      emailLabel: 'Correo o identificador',
      emailPlaceholder: 'ej.: carlos@empresa.com',
      passwordLabel: 'Contraseña (mín. 6 caracteres)',
      passwordPlaceholder: 'Ingresa tu contraseña para derivar la credencial de sesión',
      roleLabel: 'Rol operativo',
      consentTitle: 'Acuerdo obligatorio de uso exclusivamente autorizado',
      consentBody:
        'Declaro que usaré esta plataforma únicamente en repositorios propios, laboratorios aislados o sistemas con autorización escrita (RoE / programa in-scope), aceptando el registro de autoría y cadena SHA-256.',
      submit: 'Firmar acuerdo y entrar al panel',
      errorMissing: 'Completa tu nombre e identificador/correo para registrar autoría.',
      errorPassword: 'La contraseña debe tener al menos 6 caracteres.',
      errorConsent: 'Debes aceptar el acuerdo de uso autorizado para continuar.',
      chainCardTitle: 'Trazabilidad y Pruebas ante Uso Indebido',
      chainCardBody:
        'Diseñado para proteger al autor del proyecto y demostrar responsabilidad en auditorías reales:',
      chainBullets: [
        'Cada sesión registra operador, rol, aceptación explícita del acuerdo y marca UTC.',
        'Autorizaciones, ejecuciones IA, hallazgos validados y exportaciones llevan hash SHA-256 encadenado.',
        'Cualquier alteración rompe de inmediato la verificación de integridad.',
        'Exportación forense JSON/CSV + servidor opcional Node append-only incluido.',
      ],
    },
    overview: {
      title: 'Objetivos y Alcance Autorizado',
      subtitle:
        'Empieza revisando el caso verificado EDY-CRM o registra cualquier repositorio propio con confirmación explícita.',
      newTarget: 'Registrar nuevo objetivo',
      exportJson: 'Exportar JSON',
      nextStepWorkflow: 'Ver flujo completo en el Mapa',
      nextStepResearch: 'Abrir en Investigador IA',
      authorizedBadge: 'Alcance autorizado',
      pendingBadge: 'Autorización pendiente',
      inScope: 'Dentro del alcance (permitido)',
      outScope: 'Fuera del alcance (prohibido)',
      highLabel: 'Severidad Alta',
      mediumLabel: 'Severidad Media',
      lowLabel: 'Severidad Baja',
      findingsTitle: 'Registro de Vulnerabilidades (Antes y Después)',
      findingsSubtitle:
        'Haz clic en cualquier fila para inspeccionar causa raíz, prueba sanitizada y verificación de regresión.',
      allFilter: 'Todas',
      highFilter: 'Alta',
      mediumFilter: 'Media',
      lowFilter: 'Baja',
      beforeLabel: 'Antes — Causa raíz y prueba reproducible',
      afterLabel: 'Después — Corrección aplicada y verificación',
      emptyFindings:
        'Sin hallazgos en este filtro. Usa el Paso 05 (Validador 7-Gate) para calificar y guardar vulnerabilidades confirmadas.',
      formTitle: 'Nuevo repositorio o alcance autorizado',
      formDesc: 'La autorización explícita habilita el Investigador IA y queda firmada en el log forense.',
      fieldName: 'Nombre del proyecto',
      fieldRepo: 'URL del repositorio o ruta local',
      fieldStack: 'Tecnologías (stack)',
      fieldType: 'Tipo de evaluación',
      fieldRate: 'Límite operativo / entorno',
      fieldOwner: 'Declaración de propiedad o referencia RoE',
      fieldInScope: 'Dentro del alcance (1 elemento por línea)',
      fieldOutScope: 'Fuera del alcance (1 elemento por línea)',
      fieldAuthCheck:
        'Confirmo formalmente que soy propietario de este activo o tengo autorización escrita para realizar pruebas defensivas en este alcance.',
      createBtn: 'Guardar y seleccionar objetivo',
      cancelBtn: 'Cancelar',
      uiCaptureCaption: 'Captura real de EDY-CRM en entorno local aislado',
    },
    workflow: {
      title: 'Mapa de Flujo de Exploración',
      subtitle:
        'Sigue de arriba hacia abajo todo el razonamiento del objetivo activo. Arrastra para moverte, usa Pantalla Completa para máxima claridad o cambia a Lectura por Etapas.',
      fullscreenOpen: 'Abrir Pantalla Completa',
      fullscreenExit: 'Volver al Modo Normal',
      modeGraph: 'Mapa Visual',
      modeSteps: 'Lectura por Etapas',
      replayBtn: 'Reproducir paso a paso',
      replayingBtn: 'Reproduciendo...',
      showAllBtn: 'Mostrar todo',
      addNodeBtn: 'Añadir pista o hecho',
      fitBtn: 'Ajustar a pantalla',
      toggleInspector: 'Detalles del nodo',
      searchPlaceholder: 'Filtrar nodo por nombre, VULN o skill...',
      panHint: 'Arrastra para desplazar · Haz clic en un nodo para resaltar toda su línea',
      inspectorEmpty: 'Selecciona un nodo en el mapa para ver evidencias, módulos y linaje.',
      modulesLabel: 'Módulos afectados',
      beforeEvidence: 'Hecho / Prueba antes de corregir',
      afterRemediation: 'Corrección y verificación',
      skillsStep: 'Skills vinculadas a esta etapa',
      upstreamLabel: 'Proviene de (etapa anterior)',
      downstreamLabel: 'Conduce a (siguiente etapa)',
      rootNodeNote: 'Nodo origen de la auditoría.',
      leafNodeNote: 'Etapa final verificada de esta rama.',
      openResearcher: 'Auditar con IA',
      openGate: 'Validar en 7-Gate',
      tiers: [
        '01 Alcance',
        '02 Objetivos',
        '03 Ideas y Skills',
        '04 Sondas',
        '05 Hechos',
        '06 Hallazgos',
        '07 Corrección',
      ],
      kinds: {
        begin: 'Inicio',
        goal: 'Objetivo',
        hint: 'Idea / Pista',
        intent: 'Intención',
        fact: 'Hecho',
        finding: 'Hallazgo',
        digest: 'Corrección',
      },
      rels: {
        spawns: 'genera',
        derived_from: 'deriva',
        yields: 'produce hecho',
        proves: 'comprueba',
        fixes: 'corrige',
      },
      addFormTitle: 'Registrar nueva Idea/Pista o Hecho Empírico en el mapa',
      addKindLabel: 'Tipo de nodo',
      addKindHint: 'Idea / Pista (Nivel 03)',
      addKindFact: 'Hecho Empírico (Nivel 05)',
      addParentLabel: 'Conectar debajo de',
      addSkillLabel: 'Skill vinculada (opcional)',
      addTitleLabel: 'Título breve',
      addDetailsLabel: 'Resumen o prueba sanitizada',
      addSubmit: 'Añadir al mapa y firmar auditoría',
    },
    catalog: {
      title: 'Catálogo de Skills y Comandos',
      subtitle:
        'Las 85 skills y 16 comandos de Claude-BugHunter. El contenido completo se carga bajo demanda para máxima velocidad.',
      skillsTab: 'Skills',
      commandsTab: 'Comandos Slash',
      openResearcher: 'Ir al Investigador IA',
      searchSkills: 'Buscar técnica (ssrf, idor, csrf, nextjs, oauth, triage...)',
      searchCommands: 'Buscar comando (/hunt, /recon, /triage, /report...)',
      allCategories: 'Todas las categorías',
      selectedTag: 'Seleccionada',
      useBtn: 'Seleccionar',
      removeBtn: 'Quitar de selección',
      addBtn: 'Seleccionar para auditoría',
      copyCall: 'Copiar instrucción',
      copied: 'Copiado',
      headingsLabel: 'Secciones principales',
      previewLabel: 'Contenido de referencia',
      loadingDetails: 'Cargando detalles bajo demanda...',
      linesUnit: 'líneas',
    },
    researcher: {
      title: 'Investigador Multi-LLM y Prompt Studio',
      subtitle:
        'Conecta tu proveedor (OpenRouter, OpenAI, Gemini, OpenCode o local) con clave solo en memoria de sesión, o copia el prompt listo para Codex.',
      blockedBanner:
        'La ejecución directa de IA permanece bloqueada hasta confirmar la autorización explícita del objetivo activo.',
      reviewAuthBtn: 'Autorizar objetivo',
      step1Title: '1. Elige proveedor de IA (clave solo en sesión)',
      endpointLabel: 'Endpoint compatible con OpenAI',
      modelLabel: 'Modelo',
      apiKeyLabel: 'API Key (nunca guardada en disco o navegador)',
      apiKeyPlaceholderBearer: 'Pega tu clave solo para esta sesión',
      apiKeyPlaceholderOptional: 'Opcional para servidores locales (Ollama / LM Studio)',
      step2Title: '2. Skills y código a revisar',
      editCatalogBtn: 'Editar skills',
      defaultSkillsNote: 'Conjunto por defecto: bb-methodology, triage-validation, evidence-hygiene y report-writing.',
      goalLabel: 'Objetivo de esta auditoría',
      codeLabel: 'Código, rutas o archivos del proyecto autorizado',
      uploadFiles: 'Cargar archivos locales',
      loadedFiles: 'Archivos cargados:',
      codePlaceholder: 'Pega fragmentos de backend/rutas o carga archivos locales (elimina secretos reales antes).',
      runBtn: 'Ejecutar análisis en',
      runningBtn: 'Analizando...',
      copyPromptBtn: 'Copiar prompt para Codex / Claude',
      promptStudioTitle: 'Prompt listo (Alcance + 7-Gate)',
      copyAll: 'Copiar todo',
      responseBadge: 'Análisis devuelto por',
    },
    gate: {
      title: 'Validador 7-Question Gate',
      subtitle:
        'Evalúa cada candidato con las 7 preguntas de triaje antes de guardarlo. Elimina falsos positivos y añade hallazgos confirmados directo al Mapa.',
      checklistTitle: 'Criterios obligatorios de validación',
      yes: 'Sí',
      no: 'No',
      recordTitle: 'Guardar hallazgo validado en el objetivo activo',
      fieldTitle: 'Título claro de la vulnerabilidad',
      fieldSeverity: 'Severidad',
      fieldCvss: 'CVSS 3.1',
      fieldCategory: 'Categoría',
      fieldModules: 'Archivos afectados (separados por coma)',
      fieldBefore: 'Causa raíz (Antes)',
      fieldProof: 'Prueba reproducible sanitizada',
      fieldAfter: 'Corrección defensiva planeada o aplicada (Después)',
      saveBtn: 'Guardar en objetivo y Mapa de Flujo',
      viewOnMapBtn: 'Ver en Mapa de Flujo',
      verdicts: {
        PASS: {
          title: 'APROBADO (PASS)',
          desc: 'Todas las barreras cumplidas con evidencia sanitizada. Listo para registrar y corregir.',
        },
        KILL: {
          title: 'DESCARTAR (KILL)',
          desc: 'Falta alcance autorizado, reproducción real o corresponde a falso positivo conocido.',
        },
        DOWNGRADE: {
          title: 'REBAJAR (DOWNGRADE)',
          desc: 'Impacto aislado bajo o preventivo. Clasificar solo como hardening.',
        },
        CHAIN: {
          title: 'ENCADENAR (CHAIN REQUIRED)',
          desc: 'Completa la prueba con dos cuentas/roles o demuestra cadena de impacto concreta.',
        },
        HYGIENE: {
          title: 'SANITIZAR EVIDENCIAS',
          desc: 'Elimina tokens, cookies, credenciales o PII antes de guardar.',
        },
      },
      questions: [
        {
          id: 'q1',
          code: 'Q1',
          q: '¿El activo y la ruta están explícitamente dentro del alcance autorizado?',
          hint: 'Sin autorización escrita, detén la prueba de inmediato.',
        },
        {
          id: 'q2',
          code: 'Q2',
          q: '¿Se reprodujo el comportamiento de forma empírica en código o entorno local?',
          hint: 'Suposiciones teóricas sin prueba no aprueban.',
        },
        {
          id: 'q3',
          code: 'Q3',
          q: '¿Existe impacto concreto de seguridad (acceso indebido, SSRF, bypass, RCE)?',
          hint: 'Alertas genéricas sin impacto deben rebajarse.',
        },
        {
          id: 'q4',
          code: 'Q4',
          q: '¿Queda fuera de la lista siempre rechazada (self-XSS, info pública trivial)?',
          hint: 'Mantiene el enfoque solo en riesgos reales.',
        },
        {
          id: 'q5',
          code: 'Q5',
          q: '¿La vulnerabilidad genera impacto por sí sola sin depender de otra falla?',
          hint: 'Si depende de otra falla, documéntala como cadena.',
        },
        {
          id: 'q6',
          code: 'Q6',
          q: 'En fallas de acceso (IDOR/BFLA), ¿se probó con dos cuentas/roles distintos?',
          hint: 'Regla de dos cuentas: probar acceso desde rol inferior.',
        },
        {
          id: 'q7',
          code: 'Q7',
          q: '¿Las evidencias están 100% sanitizadas (sin tokens reales, contraseñas ni PII)?',
          hint: 'Requisito obligatorio de higiene antes de guardar.',
        },
      ],
    },
    audit: {
      title: 'Pruebas Forenses, Auditoría y Licencias',
      subtitle:
        'Registro encadenado con SHA-256 que demuestra quién ejecutó cada acción, cuándo ocurrió y si hubo cualquier alteración.',
      verifyBtn: 'Verificar integridad SHA-256',
      exportJsonBtn: 'Exportar pruebas JSON',
      exportCsvBtn: 'Exportar pruebas CSV',
      chainValid: 'Cadena íntegra — sin alteraciones detectadas',
      chainTampered: 'Alerta — discrepancia detectada en la cadena SHA-256',
      totalEvents: 'Eventos firmados',
      currentOperator: 'Operador autenticado',
      storageMode: 'Modo de almacenamiento',
      serverGuideTitle: 'Activar servidor forense append-only (captura de IP real)',
      serverGuideBody:
        'Para equipos o valor probatorio real, inicia el servidor Node incluido en el repositorio. Guarda IP real, User-Agent, sesiones scrypt y log inmutable en disco:',
      govTitle: 'Postura Defensiva (Part 0)',
      govBody:
        'Uso restringido a repositorios propios, laboratorios aislados o contratos con autorización escrita (RoE).',
      byokTitle: 'Seguridad BYOK',
      byokBody:
        'Las claves API viven solo en la memoria temporal de la pestaña. Nunca se guardan en localStorage ni en el código.',
      licenseTitle: 'Atribución Open-Source (MIT + CC BY 4.0)',
      licenseBody:
        'Catálogo metodológico derivado de Claude-BugHunter (Sachin Sharma / elementalsouls/Claude-BugHunter). Código bajo MIT; contenido bajo CC BY 4.0.',
      emptyLog: 'Sin eventos registrados todavía.',
    },
    fleet: {
      title: 'Panel Vivo de Flota (AppSec + Uptime)',
      subtitle:
        'Monitoreo continuo en Cloudflare Worker con Cron cada 30 min, KV, Service Bindings, auditoría de 6 headers y badges SVG.',
      modePublicBtn: 'Flota Pública · Worker',
      modePrivateBtn: 'Flota Privada · Local',
      checkNowBtn: 'Verificar ahora',
      checkingBtn: 'Verificando...',
      retryBtn: 'Reintentar',
      rateLimitedNotice: 'Espera 60 segundos entre verificaciones manuales públicas.',
      zeroLeakTitle: 'Arquitectura Híbrida Cero Fugas',
      zeroLeakBody:
        'La vista pública muestra exclusivamente repositorios y sitios públicos de EDY075. Los repositorios privados solo existen en el Puente Local o en memoria de sesión.',
      kpiScore: 'Score Público',
      kpiSitesUp: 'Sitios Activos',
      kpiHeadersFull: 'Workers 6/6 Headers',
      kpiLatency: 'Latencia Media',
      kpiPublicRepos: 'Repos Públicos',
      historyTitle: 'Historial Reciente (Cron 30 min)',
      historySubtitle: 'Últimas capturas almacenadas en Cloudflare KV.',
      historyEmpty: 'Esperando los primeros puntos de historial en KV.',
      lastCheckLabel: 'Última verificación',
      sparkScoreLabel: 'Score de la Flota (%)',
      sparkLatencyLabel: 'Latencia Media (ms)',
      liveBadgeLabel: 'EN VIVO · Cron 30m',
      gaugeSubtitle: 'Salud pública en tiempo real',
      probePresetsLabel: 'Accesos rápidos',
      chartTooltipHint: 'Pasa el cursor o toca los puntos para inspeccionar cada ejecución.',
      coverageLabel: 'Cobertura de headers',
      sitesTitle: 'Sitios Públicos Monitoreados en Vivo',
      sitesSubtitle: 'Estado HTTP real, latencia y validación de 6 headers de seguridad.',
      pagesPlatformNote: 'GitHub Pages no permite personalizar encabezados HTTP.',
      inspectHeadersBtn: 'Inspeccionar headers',
      hideHeadersBtn: 'Ocultar headers',
      headerMissingLabel: 'ausente',
      probeTitle: 'Sonda SSRF-Safe en Tiempo Real',
      probeSubtitle: 'Audita cualquier URL pública HTTPS bloqueando rangos privados y metadatos.',
      probeInputLabel: 'URL pública HTTPS para auditar encabezados',
      probeBtn: 'Auditar Headers',
      probingBtn: 'Auditando...',
      reposTitle: 'Repositorios Públicos (GitHub EDY075)',
      reposSubtitle: 'Inventario público sincronizado desde la API de GitHub.',
      searchPlaceholder: 'Buscar por nombre, lenguaje o tema...',
      filters: {
        all: 'Todos',
        live: 'Con sitio',
        own: 'Propios',
        forks: 'Forks',
      },
      badgesTitle: 'Badges SVG Dinámicos para README',
      badgesSubtitle: 'Servidos desde el borde de Cloudflare con actualización continua.',
      copyMarkdownBtn: 'Copiar Markdown',
      copiedBtn: 'Copiado',
      privateTitle: 'Modo Privado Local (Inventario Completo)',
      privateSubtitle: 'Carga los 38 repositorios solo en memoria de sesión (nunca en el bundle ni localStorage).',
      connectBridgeBtn: 'Conectar Puente Local',
      connectingBridgeBtn: 'Conectando...',
      importJsonBtn: 'Importar JSON local',
      privateEmptyTitle: 'Ningún inventario privado cargado en memoria',
      privateEmptyBody:
        'Inicia el Puente Local autenticado (127.0.0.1:4295) para consultar los 38 repositorios con gh CLI o importa un informe JSON local.',
      privateTotal: 'Total de Repos',
      privateCount: 'Privados',
      publicCount: 'Públicos',
      privateAlerts: 'Alertas Dependabot',
      privateFilters: {
        all: 'Todos',
        private: 'Privados',
        public: 'Públicos',
        alerts: 'Con Alertas',
      },
    },
  },
}
