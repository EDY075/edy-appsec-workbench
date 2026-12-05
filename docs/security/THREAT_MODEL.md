# Modelo Defensivo e Fronteiras de Segurança

O **EDY AppSec Workbench** foi projetado estritamente para **engenharia de segurança defensiva** em repositórios próprios, laboratórios isolados ou auditorias com autorização formal por escrito (Rules of Engagement — RoE).

## Garantias arquiteturais

1. **Zero persistência de chaves de API:** credenciais BYOK informadas pelo operador permanecem apenas em memória volátil da sessão React e nunca são gravadas em `localStorage`, `sessionStorage`, cookies ou arquivos exportados.
2. **Isolamento de cases locais privados:** a pasta `local-private/` é ignorada no `.gitignore`, servida exclusivamente em desenvolvimento local (`127.0.0.1:5195`) pelo middleware de dev e **jamais incluída** no build de produção (`dist/`).
3. **Sem execução ofensiva automatizada:** a plataforma não gera nem dispara payloads de exploração ativa, fuzzing agressivo ou evasão de WAF/IDS contra terceiros. O auditor de cabeçalhos executa **uma única requisição `GET` passiva** (`redirect: manual`) e bloqueia endereços de metadata em nuvem (`169.254.169.254`, `*.internal`).
4. **CORS restrito na Ponte Local:** `server/audit-server.mjs` escuta apenas em `127.0.0.1:4295`, aplica `Vary: Origin` e valida a origem contra allowlist explícita (`http://127.0.0.1:5195`, `http://localhost:5195` ou `ALLOWED_ORIGIN`).
5. **Fingerprint sanitizado de CLI:** ao detectar sessões do Codex CLI ou Gemini CLI, a Ponte Local calcula apenas um hash `SHA-256` curto (12 caracteres) para identificar trocas de conta — nenhum token ou arquivo de credencial é enviado ao navegador.
6. **Integridade da trilha forense:** cada evento é encadeado por `SHA-256(prevHash + payload)`, permitindo detectar qualquer adulteração retroativa. No modo servidor, senhas de operadores usam `crypto.scryptSync` com sal único e comparação `timingSafeEqual`.
