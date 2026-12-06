<p align="center">
  <img src="docs/assets/banner-edy-appsec-workbench.png" alt="EDY AppSec Workbench — Plataforma Defensiva de Engenharia de Segurança de Aplicações" width="100%">
</p>

<p align="center">
  <a href="https://edy-appsec-workbench.edy-scanurl-family-worker.workers.dev/"><img alt="Borda Cloudflare 6/6" src="https://img.shields.io/badge/Cloudflare%20Workers-6%2F6%20Headers-1e4d3b?style=flat-square&logo=cloudflare&logoColor=white"></a>
  <a href="https://edy075.github.io/edy-appsec-workbench/"><img alt="Espelho GitHub Pages" src="https://img.shields.io/badge/GitHub%20Pages-Espelho-1e4d3b?style=flat-square"></a>
  <a href="https://edy-appsec-workbench.edy-scanurl-family-worker.workers.dev/?tab=fleet"><img alt="Score da Frota ao vivo" src="https://edy-appsec-fleet.edy-scanurl-family-worker.workers.dev/badge/fleet.svg"></a>
  <a href="https://edy-appsec-fleet.edy-scanurl-family-worker.workers.dev/api/fleet"><img alt="Headers 6/6 em Workers" src="https://edy-appsec-fleet.edy-scanurl-family-worker.workers.dev/badge/headers.svg"></a>
  <a href="https://edy-appsec-fleet.edy-scanurl-family-worker.workers.dev/api/fleet"><img alt="Uptime da Frota Pública" src="https://edy-appsec-fleet.edy-scanurl-family-worker.workers.dev/badge/uptime.svg"></a>
  <img alt="React 19" src="https://img.shields.io/badge/React-19-149eca?style=flat-square&logo=react&logoColor=white">
  <img alt="TypeScript 5.8" src="https://img.shields.io/badge/TypeScript-5.8-3178c6?style=flat-square&logo=typescript&logoColor=white">
  <img alt="Vite 6" src="https://img.shields.io/badge/Vite-6-646cff?style=flat-square&logo=vite&logoColor=white">
  <img alt="Idiomas" src="https://img.shields.io/badge/Idiomas-PT%20%7C%20EN%20%7C%20ES-1e4d3b?style=flat-square">
  <a href="LICENSE"><img alt="Código MIT" src="https://img.shields.io/badge/Código-MIT-cb875d?style=flat-square"></a>
  <a href="https://creativecommons.org/licenses/by/4.0/"><img alt="Skills CC BY 4.0" src="https://img.shields.io/badge/Skills-CC%20BY%204.0-577a97?style=flat-square"></a>
</p>

<p align="center">
  <a href="https://edy-appsec-workbench.edy-scanurl-family-worker.workers.dev/"><strong>Abrir borda Cloudflare (6/6) →</strong></a> ·
  <a href="https://edy075.github.io/edy-appsec-workbench/"><strong>Espelho GitHub Pages →</strong></a> ·
  <a href="#demonstração">Demonstração</a> ·
  <a href="#tour-do-produto">Tour do produto</a> ·
  <a href="#ecossistema-de-segurança-edy">Ecossistema EDY</a> ·
  <a href="#como-executar">Como executar</a> ·
  <a href="docs/README.md">Documentação</a>
</p>

---

# EDY AppSec Workbench

Bancada visual **local-first** de engenharia de segurança de aplicações (**AppSec defensiva**): organiza o catálogo `Claude-BugHunter` (85 skills e 16 comandos), grafo de exploração de cima para baixo, inteligência real de CVEs (`OSV.dev`, `NVD`, `CISA KEV`, `EPSS`), central Multi-LLM (12 provedores), calculadora oficial `CVSS 3.1 / OWASP`, importador `SARIF` e trilha forense assinada em `SHA-256`.

> **A bancada de AppSec defensiva: mapeia o escopo autorizado, valida achados reais com `7-Gate` + `CVSS 3.1` e entrega relatórios Executivo, Técnico e para o Dono do App — sem dados reais expostos.**

---

## Demonstração

<p align="center">
  <img src="docs/media/edy-appsec-tour.gif" alt="Tour animado do EDY AppSec Workbench — Alvos, Mapa de Fluxo, Agente/CVEs, Auditor HTTP, Ctrl+K, CVSS 3.1 e Multi-LLM" width="100%">
</p>

<p align="center">
  <sub>Versão em alta definição (1440×900 MP4): <a href="docs/media/edy-appsec-tour.mp4"><code>docs/media/edy-appsec-tour.mp4</code></a> · Case público sanitizado, voltado exclusivamente a repositórios próprios ou auditorias autorizadas (RoE).</sub>
</p>

---

## Tour do produto

<table>
  <tr>
    <td width="50%"><strong>Alvos, SARIF, Relatórios & Backup</strong><br><img src="docs/assets/tour-01-alvos.png" alt="Alvos e Escopo Autorizado, Importar SARIF e Backup"></td>
    <td width="50%"><strong>Mapa de Fluxo Top-to-Bottom (7 camadas)</strong><br><img src="docs/assets/tour-02-mapa.png" alt="Mapa de Fluxo de Exploração em 7 camadas"></td>
  </tr>
  <tr>
    <td width="50%"><strong>Agente, CVEs Online & Auditor HTTP (A+..F)</strong><br><img src="docs/assets/tour-03-agente.png" alt="Agente de Auditoria, CVEs Online e Chat em Paralelo"></td>
    <td width="50%"><strong>Validador 7-Gate, CVSS 3.1 & OWASP/CWE</strong><br><img src="docs/assets/tour-04-gate-cvss.png" alt="Validador 7-Question Gate com Calculadora Oficial CVSS 3.1"></td>
  </tr>
</table>

---

## Ecossistema de Segurança EDY

Onde o **EDY AppSec Workbench** se encaixa no portfólio de cibersegurança defensiva:

| Projeto | Pergunta que responde | Onde atua | Cadência | Saída principal |
| --- | --- | --- | --- | --- |
| **EDY AppSec Workbench** | *Onde estão as falhas de código, acesso, cabeçalhos e CVEs desta aplicação?* | Bancada Web + Ponte Local (AppSec) | Sob demanda | Grafo, `CVSS 3.1`, Relatório Executivo/Técnico/Dono e trilha `SHA-256` |
| [**EDY SIEM**](https://github.com/EDY075/EDYSIEM) | *O que exige atenção agora no SOC e qual o próximo passo?* | Centro do SOC (servidor local) | Contínuo | Decision Queue, investigação e gestão de casos |
| [**EDY Shield**](https://github.com/EDY075/edy-shield) | *Algum arquivo crítico do endpoint mudou?* | Endpoint (Windows/Linux/macOS) | Contínuo | Alerta de integridade (FIM) + evento para o SIEM |
| [**EDY Sentinel**](https://github.com/EDY075/EDY-Sentinel) | *Como está a postura deste host Windows?* | Desktop Windows | Contínuo | Security Score explicável + telemetria local |
| [**EDY VERDICT**](https://github.com/EDY075/EDY-VERDICT) | *Este arquivo, binário ou URL autorizada é confiável?* | Bancada Windows | Sob demanda | Veredicto com cobertura e proveniência |
| [**EDY RECON**](https://github.com/EDY075/EDY-RECON) | *O que existe exposto externamente sobre o alvo autorizado?* | Externo (OSINT) | Sob demanda | Relatório sanitizado de reconhecimento |

---

## Principais recursos

- **Grafo de Exploração & Re-teste:** linhagem de cima para baixo (`Escopo` → `Correção`), Tela Cheia, `Ctrl+K` Command Palette e ciclo `Antes × Depois`.
- **CVEs Reais & Scanners:** consulta online `OSV.dev / NVD / CISA KEV / EPSS`, importação `SARIF 2.1 / npm audit / pip-audit` e mapeador somente leitura de pastas locais.
- **Triagem & Blindagem:** `7-Question Gate`, calculadora oficial `CVSS 3.1` + `OWASP Top 10 / CWE`, **Auditor Passivo de Cabeçalhos HTTP (`A+..F`)** e templates 1-clique (`Headers` + `GitHub Actions CI`).
- **Central Multi-LLM (12 provedores BYOK):** OpenRouter, OpenAI/Codex, Gemini, Claude, Groq, DeepSeek, Mistral, Grok, OpenCode, Ollama e LM Studio, com rotação em `HTTP 429` e chaves apenas em memória.
- **Relatórios & Provas `SHA-256`:** exportação `HTML`, `PDF`, `Markdown`, `JSON` e **Relatório p/ Dono** (linguagem simples), além de trilha forense encadeada e servidor Node append-only opcional.
- **Experiência & Acessibilidade:** **4 temas táteis** (`Bege Claro`, `Obsidian`, `Slate Azul`, `Espresso Cobre`), **3 idiomas** (`PT-BR`, `EN`, `ES`), **PWA** e estritamente 2 famílias tipográficas locais.
- **Painel Vivo de Frota (`Frota Ao Vivo`):** Cloudflare Worker (`edy-appsec-fleet`) com Cron a cada 30 min, KV, Service Bindings, verificação SSRF-safe sob demanda (`/api/probe`), badges SVG ao vivo e Modo Privado Local isolado via `GET /api/fleet/private`.

---

## Painel Vivo de Frota (`workers/fleet-monitor`)

O módulo **`edy-appsec-fleet`** roda na borda da Cloudflare (`workers/fleet-monitor/`) e segue uma **arquitetura híbrida zero-vazamento**:

- **Modo Público (Worker + GitHub Pages):** audita exclusivamente os sites e repositórios públicos da conta `EDY075` (via GitHub REST API + Service Bindings em `wrangler.jsonc`), grava histórico em **Cloudflare KV** a cada 30 minutos (`*/30 * * * *`) e publica badges SVG em `/badge/*.svg`.
- **Modo Privado Local (`127.0.0.1:4295`):** consultado apenas sob autenticação local via `GET /api/fleet/private` em [server/audit-server.mjs](server/audit-server.mjs) (ou importação em memória de JSON), sem jamais persistir dados privados no código-fonte, `dist/` ou `localStorage`.

### Alertas opcionais via Telegram / Webhook

Para ativar notificações automáticas quando algum site sair do ar ou perder algum dos 6 security headers:

```powershell
cd workers/fleet-monitor
npx wrangler secret put TELEGRAM_BOT_TOKEN
npx wrangler secret put TELEGRAM_CHAT_ID
# ou webhook HTTP genérico (Discord, Slack, n8n, endpoint próprio):
npx wrangler secret put ALERT_WEBHOOK_URL
# opcional para liberar re-cheque manual sem rate limit e incluir token GitHub:
npx wrangler secret put FLEET_ADMIN_KEY
npx wrangler secret put GITHUB_TOKEN
```

---

## Como executar

Verificado em **Windows 10/11** com **Node.js 20+ / 24+**:

```powershell
git clone https://github.com/EDY075/edy-appsec-workbench.git
cd edy-appsec-workbench
npm install
npm run dev
```

Abra **http://127.0.0.1:5195**. Para ativar a Ponte Local (auditor de cabeçalhos HTTP, mapeador de pasta, detecção de sessões CLI e trilha append-only), rode em outro terminal `.\iniciar-ponte-local.ps1` (ou `node server/audit-server.mjs`).

Detalhes completos de instalação, build e deploy estão em [docs/guides/QUICKSTART.md](docs/guides/QUICKSTART.md).

---

## Documentação organizada

| Pasta / Arquivo | O que você encontra |
| --- | --- |
| [docs/README.md](docs/README.md) | Índice central da documentação do projeto |
| [docs/architecture/README.md](docs/architecture/README.md) | Diagrama de arquitetura, camadas de código e orçamento de bundle |
| [docs/guides/QUICKSTART.md](docs/guides/QUICKSTART.md) | Instalação, Ponte Local, servidor forense e publicação no GitHub Pages |
| [docs/guides/FEATURES.md](docs/guides/FEATURES.md) | Referência completa dos 8 módulos e recursos |
| [docs/security/THREAT_MODEL.md](docs/security/THREAT_MODEL.md) | Fronteiras defensivas, isolamento de chaves e trilha forense `SHA-256` |
| [docs/workflows/deploy-pages.yml.example](docs/workflows/deploy-pages.yml.example) | Template de workflow GitHub Actions para deploy contínuo |
| [CHANGELOG.md](CHANGELOG.md) · [CONTRIBUTING.md](CONTRIBUTING.md) · [SECURITY.md](SECURITY.md) | Histórico de versões, guia de contribuição e política de segurança |

---

## Licenças, créditos e autor

- **Código-fonte da plataforma:** distribuído sob a [Licença MIT](LICENSE).
- **Catálogo metodológico integrado (85 skills e 16 comandos):** derivado de **[Claude-BugHunter](https://github.com/elementalsouls/Claude-BugHunter)**, por **Sachin Sharma** (`elementalsouls/Claude-BugHunter`) — código sob **MIT** e conteúdo metodológico sob **CC BY 4.0** (atribuição integral preservada).
- **Linhagem do Mapa de Fluxo:** inspirada no grafo de exploração do projeto próprio **ARTEX**.

**Desenvolvido por Edmilson Gomes (EDY GOMES)** — engenharia de software, automação e cibersegurança defensiva.

[GitHub](https://github.com/EDY075) · [Portfólio](https://github.com/EDY075/EDY-Portfolio) · [LinkedIn](https://www.linkedin.com/in/edmilsongomes21/) · [Instagram](https://www.instagram.com/edmilson_zn_/) · [Demo ao vivo](https://edy075.github.io/edy-appsec-workbench/)
