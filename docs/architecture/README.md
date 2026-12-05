# Arquitetura — EDY AppSec Workbench

## Visão geral

O **EDY AppSec Workbench** adota arquitetura **local-first em React 19 + TypeScript + Vite**, com carregamento sob demanda por tela (`React.lazy`) e um servidor local opcional em Node.js puro (`server/audit-server.mjs`, zero dependências externas) que provê **trilha forense append-only**, **ponte de sessões CLI** e **inspeção passiva**.

```mermaid
flowchart LR
  UI["React 19 + Vite · 4 Temas · 3 Idiomas"] --> IDX["Índice Leve (34 kB) · 85 Skills + 16 Comandos"]
  IDX -. sob demanda .-> DET["public/catalog-details.json (387 kB)"]
  UI --> MAP["Mapa de Fluxo Top-to-Bottom · Tela Cheia"]
  UI --> CVE["Inteligência CVE: OSV.dev · NVD · CISA KEV · EPSS"]
  UI --> LLM["Central Multi-LLM BYOK · 12 Provedores + Rotação 429"]
  UI --> GATE["Validador 7-Gate · CVSS 3.1 · OWASP/CWE · SARIF"]
  UI --> REP["Relatórios Executivo / Técnico / Dono · HTML / PDF / MD"]
  UI --> AUD["Trilha Forense SHA-256"]
  AUD -. opcional local .-> SRV["server/audit-server.mjs · Append-Only + Ponte Local"]
```

## Camadas de código

| Diretório | Responsabilidade |
| --- | --- |
| `src/components/` | Telas desacopladas carregadas com `React.lazy` (`EngagementsView`, `WorkflowMapView`, `AgentWorkspaceView`, `CatalogView`, `ResearcherView`, `GateValidatorView`, `AuditTrailView`, `CommandPalette`, `LoginView`) |
| `src/lib/` | Motores puros de domínio: `workflowGraph.ts`, `cveAgent.ts`, `cvss31.ts`, `scannerImport.ts`, `hardeningKits.ts`, `researcher.ts`, `reportGenerator.ts`, `auditAuth.ts` |
| `src/data/` | Índice leve das 85 skills (`catalog.index.json`) e case de referência sanitizado (`domain.ts`) |
| `src/i18n/` | Traduções completas em `pt-BR`, `en` e `es` + definição dos 4 temas táteis |
| `server/` | `audit-server.mjs` — servidor HTTP local (`127.0.0.1:4295`) para trilha append-only, mapeamento local de pastas, auditoria passiva de cabeçalhos e detecção de CLI |
| `scripts/` | `build-catalog.mjs` — gerador determinístico do índice leve + detalhes sob demanda |

## Orçamento de desempenho

- **Tipografia:** estritamente 2 famílias locais em `WOFF2` (`Plus Jakarta Sans` + `JetBrains Mono`) com `preload` seletivo dos pesos críticos.
- **Bundle inicial:** `~117 kB` gzip (`index.js`), com cada módulo carregado sob demanda.
- **Catálogo de skills:** `34 kB` no índice inicial e `387 kB` em `public/catalog-details.json` carregados apenas ao abrir a aba **Skills e Comandos**.
- **Compatibilidade com subpasta:** caminhos relativos + `VITE_BASE_PATH` garantem funcionamento idêntico em `127.0.0.1:5195` e em `https://edy075.github.io/edy-appsec-workbench/`.
