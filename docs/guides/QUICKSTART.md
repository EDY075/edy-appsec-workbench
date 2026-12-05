# Guia Rápido (Instalação, Ponte Local e Deploy)

Verificado em **Windows 10/11** com **Node.js 20+ / 24+**.

## 1. Executar localmente

```powershell
git clone https://github.com/EDY075/edy-appsec-workbench.git
cd edy-appsec-workbench
npm install
npm run dev
```

Abra **http://127.0.0.1:5195**.

- **Ambiente local (`localhost` / `127.0.0.1`):** entra autenticado automaticamente como operador local para agilizar auditorias. Para testar a tela de login e o termo de uso autorizado localmente, clique em **Encerrar sessão** no topo direito ou acesse `http://127.0.0.1:5195/?login=1`.
- **Produção / GitHub Pages:** a tela de login + aceite obrigatório do Termo de Uso Autorizado é exibida sempre antes do acesso.

## 2. Ativar a Ponte Local e o Servidor Forense (opcional)

A Ponte Local habilita:
1. Gravação append-only da trilha SHA-256 em `server/data/audit-chain.jsonl` com IP real;
2. Detecção automática de sessões locais (**Codex CLI**, **Gemini CLI**, **Ollama**, **LM Studio**, **OpenCode**) usando apenas fingerprint sanitizado (sem expor tokens);
3. **Mapeamento somente leitura de pastas locais** (`POST /api/bridge/scan-repo`);
4. **Auditoria passiva de cabeçalhos HTTP (`A+` até `F`)** (`POST /api/bridge/check-headers`).

```powershell
# Atalho pronto no Windows:
.\iniciar-ponte-local.ps1

# Ou manualmente em um segundo terminal:
node server/audit-server.mjs
```

Para conectar o frontend diretamente ao modo servidor forense:

```powershell
$env:VITE_AUDIT_SERVER_URL="http://127.0.0.1:4295"
npm run dev
```

## 3. Build de produção e GitHub Pages

```powershell
npm run build
```

Para gerar o bundle preparado para subpasta do GitHub Pages:

```powershell
$env:VITE_BASE_PATH="/edy-appsec-workbench/"
npm run build
```

Um exemplo pronto de workflow GitHub Actions está disponível em [../workflows/deploy-pages.yml.example](../workflows/deploy-pages.yml.example).
