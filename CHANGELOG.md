# Changelog

Todas as mudanças relevantes deste projeto são documentadas neste arquivo.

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
