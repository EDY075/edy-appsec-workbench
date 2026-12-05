# Guia de Módulos e Funcionalidades

## 1. Alvos e Escopo Autorizado (`EngagementsView`)

- Case de referência sanitizado do **EDY-CRM** (7 achados reproduzidos e corrigidos no commit `e488021`, `109/109` testes verdes).
- Cadastro de novos projetos com separação explícita `IN-SCOPE` / `OUT-OF-SCOPE` e confirmação de autorização.
- **Mapeador de Pasta Local:** lê `package.json`, `requirements.txt`, estrutura de rotas, CI e cabeçalhos sem alterar nenhum arquivo.
- **Importador de Scanners:** aceita relatórios `SARIF 2.1` (`Semgrep`, `CodeQL`, `Trivy`), `npm audit --json` e `pip-audit --format json`.
- **Ciclo de Re-teste (Antes × Depois):** altera status de cada achado (`Validado` → `Em correção` → `Corrigido`) com registro de commit e teste de regressão.
- **Backup e Restauração do Workspace:** exporta/restaura projetos, nós customizados e skills selecionadas em `.json` (zero chaves de API).

## 2. Mapa de Fluxo de Exploração (`WorkflowMapView`)

- Grafo visual de cima para baixo inspirado no projeto **ARTEX**, com 7 camadas (`Escopo` → `Objetivos` → `Skills` → `Sondas` → `Fatos` → `Vulnerabilidades` → `Correção`).
- Destaque automático de linhagem ao clicar em qualquer nó, modo **Tela Cheia** (`Esc` sai), arraste com mouse (pan), zoom, busca de nós e modo **Leitura em Etapas**.

## 3. Agente de Auditoria, CVEs e Kit de Blindagem (`AgentWorkspaceView`)

- 3 perfis de profundidade defensiva (`Triagem Rápida`, `Auditoria Balanceada`, `Auditoria Exaustiva`).
- Pesquisa real na internet via **OSV.dev**, **NVD NIST**, **CISA KEV** e **FIRST EPSS**.
- Painel de **Cobertura de Alarmes & Detecção** com recomendações acionáveis.
- **Kit de Blindagem 1-Clique:**
  - Templates prontos de cabeçalhos HTTP (`Cloudflare Pages`, `Netlify`, `Next.js`, `FastAPI/Flask`);
  - Workflow pronto de **GitHub Actions CI Guard** (`appsec-guard.yml`);
  - **Auditor Passivo de Cabeçalhos HTTP (`A+` até `F`)** com 1 requisição `GET` manual e inspeção das flags `Set-Cookie`.
- **Chat contínuo em paralelo** durante a execução da esteira.

## 4. Catálogo de 85 Skills e 16 Comandos (`CatalogView`)

- Todas as 85 skills e 16 comandos slash do pacote `Claude-BugHunter` pesquisáveis por categoria, com leitura sob demanda e envio direto para o Estúdio de Prompts.

## 5. Central de Contas Multi-LLM e Prompts (`ResearcherView`)

- 12 provedores suportados (`OpenRouter`, `OpenAI / Codex`, `Google Gemini`, `Anthropic Claude`, `Groq`, `DeepSeek`, `Mistral AI`, `xAI Grok`, `OpenCode / 9Router`, `Ollama`, `LM Studio` e `Custom OpenAI-compat`).
- Teste de latência/conexão, **rotação automática em `HTTP 429`**, detecção via Ponte Local de troca de conta no Codex CLI e gerador de prompt estruturado.

## 6. Validador 7-Gate + CVSS 3.1 & OWASP (`GateValidatorView`)

- Triagem objetiva nas 7 barreiras (`PASS`, `KILL`, `DOWNGRADE`, `CHAIN REQUIRED`).
- **Calculadora Oficial CVSS 3.1 (FIRST.org)** com vetor automático (`CVSS:3.1/...`) e classificação **OWASP Top 10 (2021) / CWE**.

## 7. Relatórios e Trilha Forense (`AuditTrailView`)

- Exportação em **HTML editorial**, **PDF (layout de impressão)**, **Markdown (`.md`)**, **JSON** e **Relatório Simplificado para o Dono do App** (linguagem sem jargão técnico).
- Prompt pronto para **Codex** com cláusula explícita de **Zero-Quebra e Zero-Downtime**.
- Trilha forense encadeada em `SHA-256` (`prevHash → hash`) com verificador de integridade e exportação `JSON / CSV`.
- **Paleta de Comandos (`Ctrl+K`)**, **4 temas** (`Bege Claro`, `Obsidian`, `Slate Azul`, `Espresso Cobre`) e **3 idiomas** (`PT-BR`, `EN`, `ES`).
