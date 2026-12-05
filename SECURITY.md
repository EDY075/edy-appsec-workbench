# Política de Segurança e Uso Autorizado

## Uso Estritamente Defensivo (Part 0)

O **EDY AppSec Workbench** foi projetado exclusivamente para:
- Auditoria defensiva em repositórios próprios;
- Laboratórios isolados e ambientes de treinamento controlados;
- Engajamentos de segurança com autorização formal por escrito (RoE / programa in-scope).

O painel não executa ataques automatizados, exploração ativa ou evasão de controles de rede.

## Modelo de Credenciais (BYOK)

- Chaves de API inseridas na **Central de Contas IA** ou no **Chat em Paralelo** permanecem exclusivamente na memória volátil da sessão atual do navegador.
- Nenhuma chave de API é gravada em `localStorage`, `sessionStorage`, cookies ou arquivos do repositório.
- O arquivo `.gitignore` bloqueia `.env*` e `server/data/` para impedir envio acidental de logs ou credenciais ao Git.

## Trilha Forense

- Em hospedagem estática (ex.: GitHub Pages), a cadeia `SHA-256` funciona em modo demonstrativo no navegador.
- Para rastreabilidade com valor operacional real (captura de IP, autenticação `scrypt` + cookie `HttpOnly` e log append-only fora do controle do navegador), utilize o servidor opcional `server/audit-server.mjs`.
