# EDY AppSec Workbench

**Desenvolvido por EDY GOMES.** Plataforma web defensiva de engenharia de segurança de aplicações (AppSec) que organiza o pacote metodológico `Claude-BugHunter` (85 skills e 16 comandos), um grafo interativo de exploração de cima para baixo (inspirado no ARTEX), pesquisa real de CVEs públicas (`OSV.dev`, `NVD NIST`, `CISA KEV` e `EPSS`), central de contas Multi-LLM (12 provedores), validador `7-Question Gate`, relatórios Executivo/Técnico (`HTML`, `PDF` e `Markdown`) e trilha forense assinada em `SHA-256`.

![EDY AppSec Workbench — Agente de Auditoria, CVEs em tempo real e Chat em paralelo](docs/assets/workbench-agent-cover.png)

![React 19](https://img.shields.io/badge/React-19-149eca) ![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6) ![Vite](https://img.shields.io/badge/Vite-6-646cff) ![i18n](https://img.shields.io/badge/Idiomas-PT%20%7C%20EN%20%7C%20ES-1e4d3b) [![Licença MIT](https://img.shields.io/badge/Código-MIT-cb875d)](LICENSE) [![Conteúdo CC BY 4.0](https://img.shields.io/badge/Skills-CC%20BY%204.0-577a97)](https://creativecommons.org/licenses/by/4.0/)

Este é um **case público de engenharia defensiva**, com código executável, dados sanitizados e uso estritamente voltado a **repositórios próprios, laboratórios locais ou auditorias com autorização formal por escrito (RoE)**. Nenhum dado privado de clientes, credencial real ou chave de API faz parte deste repositório.

---

## O problema e o fluxo

Skills e checklists de segurança espalhados em arquivos Markdown são difíceis de navegar, auditar e explicar para quem não é técnico. O **EDY AppSec Workbench** transforma esse material em um fluxo contínuo, visual e rastreável:

**Definir alvo e autorização (Part 0) → explorar linhagem no Mapa de Fluxo → pesquisar CVEs e dependências (`OSV / NVD / KEV / EPSS`) → auditar com LLM ou Codex Prompt Studio → filtrar falsos positivos no `7-Question Gate` → exportar Relatório Executivo/Técnico (`HTML / PDF / MD`) e preservar provas `SHA-256`.**

![Mapa de Fluxo de Exploração em Tela Cheia — linhagem de cima para baixo](docs/assets/workbench-flow-fullscreen.png)

![Central de Contas Multi-LLM — 12 provedores em nuvem e gateways locais](docs/assets/workbench-llm-accounts.png)

---

## O que está implementado

- **Alvos e Escopo Autorizado:** case de referência verificado do `EDY-CRM` (7 vulnerabilidades reproduzidas e corrigidas no commit `e488021`, `109/109` testes verdes, `0` achados no scanner) + cadastro de novos repositórios autorizados com separação `IN-SCOPE` / `OUT-OF-SCOPE`.
- **Mapa de Fluxo de Exploração (Top-to-Bottom):** 7 camadas conectadas (`Escopo` → `Objetivos` → `Ideias/Skills` → `Sondas` → `Fatos` → `Vulnerabilidades` → `Correção`), destaque automático de linhagem, modo **Tela Cheia**, arraste com mouse (pan), zoom, busca de nós, reprodução passo a passo e modo alternativo **Leitura em Etapas**.
- **Agente em Paralelo + Pesquisa Real de CVEs:** 3 perfis de profundidade defensiva (`Triagem Rápida`, `Auditoria Balanceada`, `Auditoria Exaustiva`), consulta real na internet via **OSV.dev** (`package.json` / `requirements.txt`), **NVD NIST**, **CISA KEV** (selo de CVE ativamente explorada) e **FIRST EPSS**, bloco de **Cobertura de Alarmes & Detecção** e **Chat contínuo em paralelo**.
- **Central de Contas Multi-LLM (12 provedores BYOK):** suporte a **OpenRouter**, **OpenAI / Codex**, **Google Gemini**, **Anthropic Claude**, **Groq**, **DeepSeek**, **Mistral AI**, **xAI Grok**, **OpenCode / 9Router**, **Ollama**, **LM Studio** e **Custom OpenAI-compat**, com teste de latência/conexão e chaves mantidas estritamente na memória volátil da sessão.
- **Catálogo Indexado Sob Demanda:** todas as **85 skills** e **16 comandos slash** do `Claude-BugHunter`, com índice leve (`34 kB`) embutido no bundle e carregamento sob demanda dos `SKILL.md` (`387 kB`) apenas ao abrir o catálogo.
- **Validador `7-Question Gate` + Calculadora Oficial CVSS 3.1 & OWASP/CWE:** triagem objetiva (`PASS`, `KILL`, `DOWNGRADE`, `CHAIN REQUIRED`) com cálculo exato do vetor `CVSS:3.1` (FIRST.org), classificação `OWASP Top 10 (2021)` / `CWE` e gravação direta no alvo ativo e no Mapa de Fluxo.
- **Importador de Scanners (`SARIF 2.1`, `Semgrep`, `CodeQL`, `Trivy`, `npm audit`, `pip-audit`):** importe achados de ferramentas reais diretamente para o alvo ativo e o Mapa de Fluxo, além do **Mapeador de Pasta Local** via Ponte Local (`POST /api/bridge/scan-repo`).
- **Auditor Passivo de Cabeçalhos HTTP (`A+` até `F`) & Kit de Blindagem 1-Clique:** verifica com 1 requisição `GET` passiva os 6 cabeçalhos essenciais (`CSP`, `HSTS`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`) e flags `Set-Cookie` (`HttpOnly`, `Secure`, `SameSite`), acompanhado de geradores prontos de cabeçalhos (`Cloudflare Pages`, `Netlify`, `Next.js`, `FastAPI/Flask`) e **GitHub Actions Guardrail (`.github/workflows/appsec-guard.yml`)**.
- **Relatórios Executivo, Técnico e para o Dono do App:** exportação direta em **HTML editorial**, **PDF (layout de impressão dedicado)**, **Markdown (`.md`)**, **Relatório Simplificado para o Dono (sem jargão técnico)** e **JSON**, já incluindo o **Prompt Pronto para Codex com cláusula de Zero-Quebra e Zero-Downtime**.
- **Ciclo de Re-teste (Antes × Depois), `Ctrl+K` Command Palette & Backup do Workspace:** atualização de status (`Validado` → `Em correção` → `Corrigido`) com registro de commit/teste de regressão, busca global rápida (`Ctrl+K`) para telas, alvos, temas, idiomas e 85 skills, além de **Exportar / Restaurar Snapshot do Workspace (`.json`, zero chaves de API)**.
- **Ponte Local Automática, PWA & GitHub Pages:** script [iniciar-ponte-local.ps1](iniciar-ponte-local.ps1) + [server/audit-server.mjs](server/audit-server.mjs) com detecção de sessões CLI locais (Codex / Gemini / Ollama / OpenCode) sem expor tokens, rotação automática em `HTTP 429`, manifesto PWA instalável e template de publicação automática em [docs/deploy-pages.yml.example](docs/deploy-pages.yml.example).
- **Acesso Autenticado & Trilha Forense `SHA-256`:** tela de login com termo de responsabilidade obrigatório, cadeia de hashes encadeada (`prevHash → hash`), verificador de integridade, exportação forense `JSON / CSV` e **servidor Node append-only opcional** ([server/audit-server.mjs](server/audit-server.mjs)) com `scrypt`, cookie `HttpOnly` e registro de IP real.
- **4 Temas e 3 Idiomas:** `Bege Claro (Alabaster Linen)`, `Obsidian`, `Slate Azul` e `Espresso Cobre`, em **Português (`PT-BR`)**, **English (`EN`)** e **Español (`ES`)**, construídos com no máximo **2 famílias tipográficas** (`Plus Jakarta Sans` + `JetBrains Mono`).

---

## Arquitetura

```mermaid
flowchart LR
  UI[React 19 + Vite · 4 Temas · 3 Idiomas] --> IDX[Índice Leve 85 Skills + 16 Comandos]
  UI --> MAP[Mapa de Fluxo Top-to-Bottom · Tela Cheia]
  UI --> CVE[Inteligência CVE: OSV.dev · NVD · CISA KEV · EPSS]
  UI --> LLM[Central Multi-LLM BYOK · 12 Provedores]
  UI --> REP[Relatório Executivo e Técnico · HTML / PDF / MD]
  UI --> AUD[Trilha Forense SHA-256]
  AUD -. opcional self-hosted .-> SRV[server/audit-server.mjs · Append-Only + IP Real]
```

---

## Rodar no Windows

Verificado em **Windows com Node.js 20+/24+**.

```powershell
git clone https://github.com/EDY075/edy-appsec-workbench.git
cd edy-appsec-workbench
npm install
npm run dev
```

Abra **http://127.0.0.1:5195**. Em ambiente local (`localhost` / `127.0.0.1`), o painel entra autenticado automaticamente para agilizar a análise; para testar a tela de login localmente, clique em **Encerrar sessão** no canto superior direito ou acesse `http://127.0.0.1:5195/?login=1`. Em produção (domínios públicos), a tela de login + termo de responsabilidade é obrigatória.

### Ativar o servidor forense append-only (opcional — provas com IP real)

```powershell
# Terminal 1 — grava server/data/audit-chain.jsonl em modo append-only com IP real
node server/audit-server.mjs

# Terminal 2 — conecta o frontend ao servidor forense
$env:VITE_AUDIT_SERVER_URL="http://127.0.0.1:4295"
npm run dev
```

---

## Verificar build e desempenho

```powershell
npm run build
```

- Bundle inicial otimizado com `React.lazy` por tela (`~112 kB` gzip) e detalhes das 85 skills carregados sob demanda (`public/catalog-details.json`).
- Nenhuma chave de API é persistida em `localStorage`, cookies ou commitada no código. Consulte [SECURITY.md](SECURITY.md).

---

## Autoria, licenças e origem

**Desenvolvido por EDY GOMES.**

- O código-fonte deste painel é distribuído sob a [Licença MIT](LICENSE).
- O catálogo metodológico integrado (85 skills e 16 comandos slash) é derivado de **[Claude-BugHunter](https://github.com/elementalsouls/Claude-BugHunter)**, criado por **Sachin Sharma** (`elementalsouls/Claude-BugHunter`) — código sob **MIT** e conteúdo metodológico sob **CC BY 4.0** (atribuição integral preservada no app e na documentação).
- A estética de linhagem do Mapa de Fluxo é inspirada no grafo de exploração do projeto próprio **ARTEX**.

[GitHub](https://github.com/EDY075) · [LinkedIn](https://www.linkedin.com/in/edmilsongomes21/) · [Instagram](https://www.instagram.com/edmilson_zn_/)
