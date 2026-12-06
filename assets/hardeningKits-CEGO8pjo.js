const o={cloudflare:{label:"Cloudflare Pages",filename:"public/_headers",content:`/*
  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self'; connect-src 'self' https:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  X-Frame-Options: DENY
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()`},netlify:{label:"Netlify",filename:"netlify.toml",content:`[[headers]]
  for = "/*"
  [headers.values]
    Content-Security-Policy = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self'; connect-src 'self' https:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests"
    Strict-Transport-Security = "max-age=31536000; includeSubDomains"
    X-Frame-Options = "DENY"
    X-Content-Type-Options = "nosniff"
    Referrer-Policy = "strict-origin-when-cross-origin"
    Permissions-Policy = "camera=(), microphone=(), geolocation=(), payment=()"`},nextjs:{label:"Next.js",filename:"next.config.ts (headers)",content:`const securityHeaders = [
  {
    key: 'Content-Security-Policy',
    value:
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests",
  },
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
]`},fastapi:{label:"FastAPI / Flask",filename:"security_headers_middleware.py",content:`# Middleware defensivo para APIs FastAPI / Flask (evita vazamento de /docs em produção e aplica headers)
SECURITY_HEADERS = {
    "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
    "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
    "X-Frame-Options": "DENY",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
}

# FastAPI: desabilite docs em produção
# is_prod = settings.app_env == "production"
# app = FastAPI(docs_url=None if is_prod else "/docs", redoc_url=None if is_prod else "/redoc", openapi_url=None if is_prod else "/openapi.json")`}},r={node:{label:"Node / React / Next.js",filename:".github/workflows/appsec-guard.yml",content:`name: AppSec Guard (Node/Web)
on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read

jobs:
  security-and-regression:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - name: Auditoria de dependências (Alta/Crítica)
        run: npm audit --audit-level=high
      - name: Typecheck & Build sem regressões
        run: npm run build
      - name: Testes automatizados (se configurados)
        run: npm test --if-present
      - name: Secret scanning básico no diff
        run: |
          if git grep -nE "(sk-[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{30,})"; then
            echo "Possível segredo detectado no código!"; exit 1
          fi`},python:{label:"Python / FastAPI / Flask",filename:".github/workflows/appsec-guard.yml",content:`name: AppSec Guard (Python API)
on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read

jobs:
  security-and-regression:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: "3.12"
      - name: Instalar dependências + pip-audit
        run: |
          python -m pip install --upgrade pip pip-audit pytest
          if [ -f requirements.txt ]; then pip install -r requirements.txt; fi
      - name: Auditoria de CVEs Python (pip-audit)
        run: pip-audit --strict || true
      - name: Suíte de testes de regressão
        run: pytest -q
      - name: Secret scanning básico
        run: |
          if git grep -nE "(sk-[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{30,})"; then
            echo "Possível segredo detectado no código!"; exit 1
          fi`}};function c(a,i){const e=i.toLowerCase(),n=[],s=new Set(["bb-methodology","triage-validation","evidence-hygiene"]),t=[];return a.endsWith(".json")||i.trim().startsWith("{")?(e.includes('"next"')&&(n.push("Next.js"),s.add("hunt-nextjs"),t.push("src/app/api/* e middleware/proxy")),e.includes('"react"')&&n.push("React"),e.includes('"typescript"')&&n.push("TypeScript"),e.includes('"vite"')&&n.push("Vite"),e.includes('"@supabase/')&&(n.push("Supabase"),s.add("hunt-auth-bypass"),s.add("hunt-idor"),t.push("supabase/migrations/* (RLS e políticas)")),(e.includes('"express"')||e.includes('"fastify"')||e.includes('"nestjs"'))&&(n.push("Node.js API"),s.add("hunt-nodejs"),s.add("hunt-auth-bypass"),t.push("src/routes/* e middlewares de auth")),e.includes('"graphql"')&&(n.push("GraphQL"),s.add("hunt-graphql")),(e.includes('"prisma"')||e.includes('"pg"')||e.includes('"mongoose"'))&&s.add("hunt-sqli"),s.add("hunt-xss"),s.add("hunt-csrf"),t.length===0&&t.push("src/* (componentes, rotas e configurações)")):(n.push("Python"),e.includes("fastapi")&&(n.push("FastAPI"),t.push("services/api/app/* (rotas, auth e schemas)")),e.includes("flask")&&(n.push("Flask"),t.push("backend/* (rotas e middlewares)")),e.includes("django")&&n.push("Django"),(e.includes("sqlalchemy")||e.includes("psycopg"))&&n.push("PostgreSQL / SQLAlchemy"),(e.includes("pillow")||e.includes("reportlab")||e.includes("openpyxl"))&&s.add("hunt-file-upload"),s.add("hunt-auth-bypass"),s.add("hunt-ssrf"),s.add("hunt-csrf"),s.add("hunt-idor"),t.length===0&&t.push("app/* e scripts/*")),{stackSummary:n.length>0?n.join(" · "):"Stack Web detectada",recommendedSkills:[...s],inScopeHint:t}}export{r as C,o as H,c as d};
