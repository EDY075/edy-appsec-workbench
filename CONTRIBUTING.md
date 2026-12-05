# Como contribuir

Contribuições defensivas, correções de acessibilidade, traduções e novos parsers de scanners são muito bem-vindas.

## Regras básicas

1. **Escopo estritamente defensivo:** não submeta exploits ativos, payloads ofensivos contra terceiros ou mecanismos de evasão.
2. **Higiene de dados:** nunca inclua chaves de API, tokens, credenciais ou dados reais de terceiros em commits, exemplos ou capturas de tela.
3. **Verificação antes do PR:**
   ```powershell
   npm install
   npm run build
   node --check server/audit-server.mjs
   ```
4. **Padrão visual:** preserve o máximo de 2 famílias tipográficas (`Plus Jakarta Sans` + `JetBrains Mono`) e compatibilidade com os 4 temas (`linen`, `obsidian`, `slate`, `espresso`) e 3 idiomas (`pt-BR`, `en`, `es`).
5. **Atribuição:** preserve os créditos originais da licença MIT e da atribuição CC BY 4.0 do catálogo `Claude-BugHunter`.
