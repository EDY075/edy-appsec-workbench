# Changelog

Todas as mudanças relevantes deste projeto são documentadas neste arquivo.

## [1.1.0] — 2026-12-06

### Adicionado
- **Painel Vivo de Frota (`FleetMonitorView` + `workers/fleet-monitor`):** Cloudflare Worker (`edy-appsec-fleet`) com Cron a cada 30 min, **Cloudflare KV**, histórico de 24h, **Probe SSRF-Safe (`/api/probe`)**, **Badges SVG ao vivo** (`/badge/*.svg`) e hooks opcionais para Telegram/Webhook via secrets.
- **Arquitetura Híbrida Zero-Vazamento:** rota autenticada `GET /api/fleet/private` em `server/audit-server.mjs` + importação JSON em RAM da sessão para auditar os 38 repositórios localmente sem nunca expor dados privados no Worker, bundle ou `localStorage`.
- **Hospedagem Cloudflare 6/6 + Service Bindings:** deploy estático com `public/_headers` + `wrangler.jsonc` e conexão interna via **6 Service Bindings** levando todos os **7/7 sites públicos** para **100% (`6/6` headers)** e média de `30 ms`.
- **GitHub Actions CI (`.github/workflows/ci.yml`):** build TypeScript + Vite, `npm audit --audit-level=high`, `node --check server/audit-server.mjs`, validação dos 6 headers em `dist/_headers` e testes unitários do Worker.

### Melhorado
- **Desempenho & Cache:** `manualChunks` (`vendor-react`, `vendor-icons`, `data-catalog`), `CommandPalette` e `reportGenerator` sob demanda (`index-*.js` reduzido de `381 kB` para `~96 kB`), JSON compacto + `ETag`/`HTTP 304` no Worker, cache SWR público e `Cache-Control` para `/media/*`, `/catalog-details.json` e `/icon.svg`.
- **Visual NOC & UX:** Gauge circular animado, selo `LIVE`, gráficos de área interativos com tooltip, barra visual de cobertura dos 6 headers, skeleton shimmer, acesso automático em modo demo público (mantendo `?login=1` e Sair) e suporte completo a `prefers-reduced-motion`.

## [1.0.0] — 2026-12-05

### Adicionado
- Plataforma completa **EDY AppSec Workbench** em React 19, TypeScript e Vite.
- **Alvos e Escopo Autorizado** com case de referência sanitizado do `EDY-CRM` (`e488021`, `109/109` testes) e ciclo de re-teste `Antes × Depois`.
- **Mapa de Fluxo de Exploração** (Top-to-Bottom, 7 camadas, Tela Cheia, pan/zoom, destaque de linhagem e Leitura em Etapas).
- **Agente em Paralelo + Inteligência CVE** (`OSV.dev`, `NVD NIST`, `CISA KEV` e `FIRST EPSS`), cobertura de alarmes e chat contínuo.
- **Kit de Blindagem 1-Clique:** cabeçalhos HTTP seguros por plataforma, GitHub Actions Guardrail e **Auditor Passivo de Cabeçalhos HTTP (`A+` até `F`)**.
- **Catálogo sob demanda** das 85 skills e 16 comandos slash do `Claude-BugHunter`.
- **Central Multi-LLM (12 provedores BYOK)** com teste de conexão, rotação automática em `HTTP 429` e Ponte Local para detecção de sessões CLI.
- **Validador `7-Question Gate`** integrado à **Calculadora Oficial CVSS 3.1 (FIRST.org)** e mapeamento **OWASP Top 10 (2021) / CWE**.
- **Importador de Scanners** (`SARIF 2.1`, `Semgrep`, `CodeQL`, `Trivy`, `npm audit`, `pip-audit`) e **Mapeador de Pasta Local**.
- **Relatórios Executivo, Técnico e Simplificado para o Dono** (`HTML`, `PDF`, `Markdown`, `JSON`) com prompt Codex Zero-Quebra/Zero-Downtime.
- **Trilha Forense `SHA-256`**, **Paleta de Comandos (`Ctrl+K`)**, **Backup/Restauração do Workspace**, **PWA**, **4 temas** e **3 idiomas (`PT-BR`, `EN`, `ES`)**.
