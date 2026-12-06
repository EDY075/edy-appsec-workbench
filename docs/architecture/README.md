# Arquitetura — EDY AppSec Workbench

## Visão geral

O **EDY AppSec Workbench** adota arquitetura **local-first em React 19 + TypeScript + Vite**, com carregamento sob demanda por tela (`React.lazy`) e dois backends complementares:

1. **Borda Pública na Cloudflare (`workers/fleet-monitor` · `edy-appsec-fleet`):** Cron a cada 30 min, **Cloudflare KV**, **6 Service Bindings** para sondagem interna sem loopback, cache `ETag`/`HTTP 304`, badges SVG e endpoint `/api/probe` com proteção SSRF.
2. **Ponte Local Node.js opcional (`server/audit-server.mjs`, `127.0.0.1:4295`):** provê **trilha forense append-only**, **ponte de sessões CLI**, auditoria HTTP passiva e o inventário privado completo em `GET /api/fleet/private` sem jamais vazar repositórios privados para a camada pública.

```mermaid
flowchart LR
  UI["React 19 + Vite · 4 Temas · 3 Idiomas"] --> IDX["Chunk de Dados (catalog.index.json)"]
  IDX -. sob demanda .-> DET["public/catalog-details.json (cache SWR)"]
  UI --> FLT["Frota Ao Vivo (SWR + Prefetch)"]
  FLT --> CFW["Worker edy-appsec-fleet · Cron 30m + KV + ETag 304"]
  CFW -- Service Bindings (6/6) --> SITES["7 Sites Públicos EDY075 · 100% 6/6 Headers"]
  FLT -. Modo Privado Local .-> SRV["server/audit-server.mjs · /api/fleet/private"]
  UI --> MAP["Mapa de Fluxo Top-to-Bottom · Tela Cheia"]
  UI --> CVE["Inteligência CVE: OSV.dev · NVD · CISA KEV · EPSS"]
  UI --> LLM["Central Multi-LLM BYOK · 12 Provedores + Rotação 429"]
  UI --> GATE["Validador 7-Gate · CVSS 3.1 · OWASP/CWE · SARIF"]
  UI -. lazy import .-> REP["reportGenerator · HTML / PDF / MD / JSON"]
  UI --> AUD["Trilha Forense SHA-256"]
  AUD -. opcional local .-> SRV
```

## Camadas de código

| Diretório | Responsabilidade |
| --- | --- |
| `src/components/` | Telas desacopladas carregadas com `React.lazy` (`EngagementsView`, `FleetMonitorView`, `WorkflowMapView`, `AgentWorkspaceView`, `CatalogView`, `ResearcherView`, `GateValidatorView`, `AuditTrailView`, `CommandPalette`, `LoginView`) |
| `src/lib/` | Motores de domínio: `fleetClient.ts`, `workflowGraph.ts`, `cveAgent.ts`, `cvss31.ts`, `scannerImport.ts`, `hardeningKits.ts`, `researcher.ts`, `reportGenerator.ts` (lazy), `auditAuth.ts` |
| `src/data/` | Índice leve das 85 skills (`catalog.index.json`) e case de referência sanitizado (`domain.ts`) |
| `src/i18n/` | Traduções completas em `pt-BR`, `en` e `es` + definição dos 4 temas táteis e `@media (prefers-reduced-motion)` |
| `workers/fleet-monitor/` | Worker `edy-appsec-fleet` (`src/index.ts`, `src/fleet-core.ts`, `test/fleet-core.test.mjs`, `wrangler.jsonc`) com KV, Cron e 6 Service Bindings |
| `server/` | `audit-server.mjs` — servidor HTTP local (`127.0.0.1:4295`) para trilha append-only, `/api/fleet/private`, mapeamento local, auditoria passiva e detecção de CLI |
| `scripts/` | `build-catalog.mjs` — gerador determinístico do índice leve + detalhes sob demanda |

## Orçamento de desempenho e segurança (v1.1.0)

- **Tipografia:** estritamente 2 famílias locais em `WOFF2` (`Plus Jakarta Sans` + `JetBrains Mono`) com `preload` seletivo dos pesos críticos e cache `immutable`.
- **Code-Splitting de entrada:** bundle inicial `index-*.js` reduzido para **`~32 kB` gzip** (`~96 kB` min), com `vendor-react`, `vendor-icons`, `data-catalog`, `CommandPalette` e `reportGenerator` carregados isoladamente ou sob demanda, mais prefetch ao passar o foco na barra lateral.
- **API & Worker Cache:** payload JSON compacto (`~16,4 KB`), `ETag` + `HTTP 304 Not Modified`, `Cache-Control: public, max-age=30, stale-while-revalidate=300`, `Vary: Origin`, SWR em `sessionStorage` para a frota pública e `<link rel="preconnect">` no `<head>`.
- **Hospedagem e Headers (`6/6`):** servido primariamente pela borda da **Cloudflare Workers Static Assets** (`public/_headers` + `wrangler.jsonc`) com **6/6 security headers** (`100%`) e espelho contínuo no GitHub Pages (`VITE_BASE_PATH='/edy-appsec-workbench/'`).
