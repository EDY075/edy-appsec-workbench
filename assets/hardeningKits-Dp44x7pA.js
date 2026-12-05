import{c as a}from"./index-Dm-hxNpi.js";/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const r=[["path",{d:"M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z",key:"1rqfz7"}],["path",{d:"M14 2v4a2 2 0 0 0 2 2h4",key:"tnqrlb"}],["path",{d:"M12 18v-6",key:"17g6i2"}],["path",{d:"m9 15 3 3 3-3",key:"1npd3o"}]],h=a("file-down",r);/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const c=[["path",{d:"M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z",key:"1rqfz7"}],["path",{d:"M14 2v4a2 2 0 0 0 2 2h4",key:"tnqrlb"}],["path",{d:"M10 9H8",key:"b1mrlr"}],["path",{d:"M16 13H8",key:"t4e002"}],["path",{d:"M16 17H8",key:"z1uh3a"}]],f=a("file-text",c);/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const d=[["path",{d:"M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2",key:"143wyd"}],["path",{d:"M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6",key:"1itne7"}],["rect",{x:"6",y:"14",width:"12",height:"8",rx:"1",key:"1ue0tg"}]],m=a("printer",d);/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const l=[["path",{d:"M12 3v12",key:"1x0j5s"}],["path",{d:"m17 8-5-5-5 5",key:"7q97r8"}],["path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4",key:"ih7n3h"}]],y=a("upload",l);/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const p=[["path",{d:"m16 11 2 2 4-4",key:"9rsbq5"}],["path",{d:"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2",key:"1yyitq"}],["circle",{cx:"9",cy:"7",r:"4",key:"nufk8"}]],g=a("user-check",p),b={cloudflare:{label:"Cloudflare Pages",filename:"public/_headers",content:`/*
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
# app = FastAPI(docs_url=None if is_prod else "/docs", redoc_url=None if is_prod else "/redoc", openapi_url=None if is_prod else "/openapi.json")`}},k={node:{label:"Node / React / Next.js",filename:".github/workflows/appsec-guard.yml",content:`name: AppSec Guard (Node/Web)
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
          fi`}};function v(o,i){const e=i.toLowerCase(),t=[],s=new Set(["bb-methodology","triage-validation","evidence-hygiene"]),n=[];return o.endsWith(".json")||i.trim().startsWith("{")?(e.includes('"next"')&&(t.push("Next.js"),s.add("hunt-nextjs"),n.push("src/app/api/* e middleware/proxy")),e.includes('"react"')&&t.push("React"),e.includes('"typescript"')&&t.push("TypeScript"),e.includes('"vite"')&&t.push("Vite"),e.includes('"@supabase/')&&(t.push("Supabase"),s.add("hunt-auth-bypass"),s.add("hunt-idor"),n.push("supabase/migrations/* (RLS e políticas)")),(e.includes('"express"')||e.includes('"fastify"')||e.includes('"nestjs"'))&&(t.push("Node.js API"),s.add("hunt-nodejs"),s.add("hunt-auth-bypass"),n.push("src/routes/* e middlewares de auth")),e.includes('"graphql"')&&(t.push("GraphQL"),s.add("hunt-graphql")),(e.includes('"prisma"')||e.includes('"pg"')||e.includes('"mongoose"'))&&s.add("hunt-sqli"),s.add("hunt-xss"),s.add("hunt-csrf"),n.length===0&&n.push("src/* (componentes, rotas e configurações)")):(t.push("Python"),e.includes("fastapi")&&(t.push("FastAPI"),n.push("services/api/app/* (rotas, auth e schemas)")),e.includes("flask")&&(t.push("Flask"),n.push("backend/* (rotas e middlewares)")),e.includes("django")&&t.push("Django"),(e.includes("sqlalchemy")||e.includes("psycopg"))&&t.push("PostgreSQL / SQLAlchemy"),(e.includes("pillow")||e.includes("reportlab")||e.includes("openpyxl"))&&s.add("hunt-file-upload"),s.add("hunt-auth-bypass"),s.add("hunt-ssrf"),s.add("hunt-csrf"),s.add("hunt-idor"),n.length===0&&n.push("app/* e scripts/*")),{stackSummary:t.length>0?t.join(" · "):"Stack Web detectada",recommendedSkills:[...s],inScopeHint:n}}export{k as C,h as F,b as H,m as P,g as U,f as a,y as b,v as d};
