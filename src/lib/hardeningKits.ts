/**
 * Geradores de blindagem defensiva prontos para copiar/baixar:
 *  - Cabeçalhos HTTP seguros (Cloudflare Pages, Netlify, Next.js, FastAPI/Flask)
 *  - Workflow CI/CD defensivo (.github/workflows/appsec-guard.yml)
 *  - Auto-detecção de stack e skills recomendadas a partir de package.json / requirements.txt
 */

export type PlatformHeadersId = 'cloudflare' | 'netlify' | 'nextjs' | 'fastapi'

export const HEADERS_TEMPLATES: Record<
  PlatformHeadersId,
  { label: string; filename: string; content: string }
> = {
  cloudflare: {
    label: 'Cloudflare Pages',
    filename: 'public/_headers',
    content: `/*
  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self'; connect-src 'self' https:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  X-Frame-Options: DENY
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()`,
  },
  netlify: {
    label: 'Netlify',
    filename: 'netlify.toml',
    content: `[[headers]]
  for = "/*"
  [headers.values]
    Content-Security-Policy = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self'; connect-src 'self' https:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests"
    Strict-Transport-Security = "max-age=31536000; includeSubDomains"
    X-Frame-Options = "DENY"
    X-Content-Type-Options = "nosniff"
    Referrer-Policy = "strict-origin-when-cross-origin"
    Permissions-Policy = "camera=(), microphone=(), geolocation=(), payment=()"`,
  },
  nextjs: {
    label: 'Next.js',
    filename: 'next.config.ts (headers)',
    content: `const securityHeaders = [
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
]`,
  },
  fastapi: {
    label: 'FastAPI / Flask',
    filename: 'security_headers_middleware.py',
    content: `# Middleware defensivo para APIs FastAPI / Flask (evita vazamento de /docs em produção e aplica headers)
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
# app = FastAPI(docs_url=None if is_prod else "/docs", redoc_url=None if is_prod else "/redoc", openapi_url=None if is_prod else "/openapi.json")`,
  },
}

export type CiStackId = 'node' | 'python'

export const CI_TEMPLATES: Record<CiStackId, { label: string; filename: string; content: string }> = {
  node: {
    label: 'Node / React / Next.js',
    filename: '.github/workflows/appsec-guard.yml',
    content: `name: AppSec Guard (Node/Web)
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
          fi`,
  },
  python: {
    label: 'Python / FastAPI / Flask',
    filename: '.github/workflows/appsec-guard.yml',
    content: `name: AppSec Guard (Python API)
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
          fi`,
  },
}

export function detectStackFromManifest(filename: string, raw: string): {
  stackSummary: string
  recommendedSkills: string[]
  inScopeHint: string[]
} {
  const lower = raw.toLowerCase()
  const stack: string[] = []
  const skills = new Set<string>(['bb-methodology', 'triage-validation', 'evidence-hygiene'])
  const scope: string[] = []

  if (filename.endsWith('.json') || raw.trim().startsWith('{')) {
    if (lower.includes('"next"')) {
      stack.push('Next.js')
      skills.add('hunt-nextjs')
      scope.push('src/app/api/* e middleware/proxy')
    }
    if (lower.includes('"react"')) stack.push('React')
    if (lower.includes('"typescript"')) stack.push('TypeScript')
    if (lower.includes('"vite"')) stack.push('Vite')
    if (lower.includes('"@supabase/')) {
      stack.push('Supabase')
      skills.add('hunt-auth-bypass')
      skills.add('hunt-idor')
      scope.push('supabase/migrations/* (RLS e políticas)')
    }
    if (lower.includes('"express"') || lower.includes('"fastify"') || lower.includes('"nestjs"')) {
      stack.push('Node.js API')
      skills.add('hunt-nodejs')
      skills.add('hunt-auth-bypass')
      scope.push('src/routes/* e middlewares de auth')
    }
    if (lower.includes('"graphql"')) {
      stack.push('GraphQL')
      skills.add('hunt-graphql')
    }
    if (lower.includes('"prisma"') || lower.includes('"pg"') || lower.includes('"mongoose"')) {
      skills.add('hunt-sqli')
    }
    skills.add('hunt-xss')
    skills.add('hunt-csrf')
    if (scope.length === 0) scope.push('src/* (componentes, rotas e configurações)')
  } else {
    stack.push('Python')
    if (lower.includes('fastapi')) {
      stack.push('FastAPI')
      scope.push('services/api/app/* (rotas, auth e schemas)')
    }
    if (lower.includes('flask')) {
      stack.push('Flask')
      scope.push('backend/* (rotas e middlewares)')
    }
    if (lower.includes('django')) stack.push('Django')
    if (lower.includes('sqlalchemy') || lower.includes('psycopg')) stack.push('PostgreSQL / SQLAlchemy')
    if (lower.includes('pillow') || lower.includes('reportlab') || lower.includes('openpyxl')) {
      skills.add('hunt-file-upload')
    }
    skills.add('hunt-auth-bypass')
    skills.add('hunt-ssrf')
    skills.add('hunt-csrf')
    skills.add('hunt-idor')
    if (scope.length === 0) scope.push('app/* e scripts/*')
  }

  return {
    stackSummary: stack.length > 0 ? stack.join(' · ') : 'Stack Web detectada',
    recommendedSkills: [...skills],
    inScopeHint: scope,
  }
}
