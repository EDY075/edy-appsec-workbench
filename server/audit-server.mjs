/**
 * Servidor Forense + Ponte Local de Contas IA (Zero dependências externas)
 *
 * Funcionalidades:
 *  1. Trilha Forense Append-Only (SHA-256 Hash Chain + IP real + scrypt + cookie HttpOnly)
 *  2. Auto-detecção em tempo real de sessões CLI/locais (Codex CLI, Gemini CLI, Ollama, LM Studio, OpenCode/9Router)
 *     — Detecta automaticamente troca de conta no Codex (~/.codex/auth.json mtime/fingerprint sanitizado)
 *       sem jamais expor tokens ou segredos ao navegador!
 *
 * Uso: node server/audit-server.mjs  (ou .\iniciar-ponte-local.ps1)
 */
import { execFile } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DATA_DIR = path.join(__dirname, 'data')
const CHAIN_FILE = path.join(DATA_DIR, 'audit-chain.jsonl')
const USERS_FILE = path.join(DATA_DIR, 'operators.json')
const PORT = Number(process.env.AUDIT_PORT || 4295)
const ALLOWED_ORIGINS = new Set([
  'http://127.0.0.1:5195',
  'http://localhost:5195',
  ...(process.env.ALLOWED_ORIGIN ? [process.env.ALLOWED_ORIGIN] : []),
])

fs.mkdirSync(DATA_DIR, { recursive: true })

const sessions = new Map()

function sha256(str) {
  return crypto.createHash('sha256').update(str, 'utf8').digest('hex')
}

function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 32).toString('hex')
}

function loadUsers() {
  if (!fs.existsSync(USERS_FILE)) return {}
  return JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'))
}

function saveUsers(users) {
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), 'utf8')
}

function readChain() {
  if (!fs.existsSync(CHAIN_FILE)) return []
  return fs
    .readFileSync(CHAIN_FILE, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line))
}

function canonicalPayload(ev) {
  return JSON.stringify([
    ev.seq,
    ev.timestamp,
    ev.actorName,
    ev.actorEmail,
    ev.actorRole,
    ev.action,
    ev.targetName,
    ev.summary,
    ev.mode,
    ev.ip || '',
    ev.prevHash,
  ])
}

function appendRecord({ session, action, targetName, summary, ip }) {
  const existing = readChain()
  const last = existing[existing.length - 1]
  const base = {
    seq: (last?.seq ?? 0) + 1,
    timestamp: new Date().toISOString(),
    actorName: session.name,
    actorEmail: session.email,
    actorRole: session.role,
    action,
    targetName,
    summary,
    mode: 'server',
    ip,
    prevHash: last ? last.hash : 'GENESIS',
  }
  const event = { ...base, hash: sha256(canonicalPayload(base)) }
  fs.appendFileSync(CHAIN_FILE, `${JSON.stringify(event)}\n`, { encoding: 'utf8', flag: 'a' })
  return event
}

function parseCookies(req) {
  const raw = req.headers.cookie || ''
  const out = {}
  for (const part of raw.split(';')) {
    const [k, ...v] = part.trim().split('=')
    if (k) out[k] = decodeURIComponent(v.join('='))
  }
  return out
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = ''
    req.on('data', (chunk) => {
      raw += chunk
      if (raw.length > 150_000) reject(new Error('Payload too large'))
    })
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {})
      } catch {
        reject(new Error('Invalid JSON'))
      }
    })
  })
}

function sendJson(res, status, data, extraHeaders = {}, reqOrigin = '') {
  const allowOrigin = ALLOWED_ORIGINS.has(reqOrigin) ? reqOrigin : 'http://127.0.0.1:5195'
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    Vary: 'Origin',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    ...extraHeaders,
  })
  res.end(JSON.stringify(data))
}

async function probeLocalHttp(url, timeoutMs = 900) {
  const ac = new AbortController()
  const timer = setTimeout(() => ac.abort(), timeoutMs)
  try {
    const r = await fetch(url, { signal: ac.signal })
    if (!r.ok) return { online: false, models: [] }
    const data = await r.json().catch(() => ({}))
    const models = Array.isArray(data?.models)
      ? data.models.map((m) => m.name || m.id).filter(Boolean).slice(0, 8)
      : Array.isArray(data?.data)
        ? data.data.map((m) => m.id).filter(Boolean).slice(0, 8)
        : []
    return { online: true, models }
  } catch {
    return { online: false, models: [] }
  } finally {
    clearTimeout(timer)
  }
}

function detectCliFingerprint(filePath) {
  try {
    if (!fs.existsSync(filePath)) return { detected: false, sessionFingerprint: null, updatedAt: null }
    const stat = fs.statSync(filePath)
    // Gera apenas um fingerprint curto do conteúdo/mtime para detectar troca de conta — NUNCA expõe tokens!
    const raw = fs.readFileSync(filePath)
    const fp = sha256(raw.toString('utf8')).slice(0, 12)
    return { detected: true, sessionFingerprint: fp, updatedAt: stat.mtime.toISOString() }
  } catch {
    return { detected: false, sessionFingerprint: null, updatedAt: null }
  }
}

async function buildBridgeStatus() {
  const home = os.homedir()
  const codexAuth = detectCliFingerprint(path.join(home, '.codex', 'auth.json'))
  const geminiCred =
    detectCliFingerprint(path.join(home, '.gemini', 'oauth_creds.json')).detected
      ? detectCliFingerprint(path.join(home, '.gemini', 'oauth_creds.json'))
      : detectCliFingerprint(path.join(home, '.config', 'gemini', 'oauth_creds.json'))

  const [ollama, lmstudio, opencode] = await Promise.all([
    probeLocalHttp('http://127.0.0.1:11434/api/tags'),
    probeLocalHttp('http://127.0.0.1:1234/v1/models'),
    probeLocalHttp('http://127.0.0.1:20128/v1/models'),
  ])

  const envDetected = {
    openrouter: Boolean(process.env.OPENROUTER_API_KEY),
    openai: Boolean(process.env.OPENAI_API_KEY),
    gemini: Boolean(process.env.GEMINI_API_KEY),
    anthropic: Boolean(process.env.ANTHROPIC_API_KEY),
    groq: Boolean(process.env.GROQ_API_KEY),
    deepseek: Boolean(process.env.DEEPSEEK_API_KEY),
  }

  return {
    bridgeOnline: true,
    checkedAt: new Date().toISOString(),
    cliSessions: {
      codex: codexAuth,
      gemini: geminiCred,
    },
    localGateways: {
      ollama,
      lmstudio,
      opencode,
    },
    envDetected,
  }
}

function runCodexCliPrompt(prompt) {
  return new Promise((resolve, reject) => {
    const cmd = process.platform === 'win32' ? 'codex.cmd' : 'codex'
    execFile(
      cmd,
      ['exec', '--skip-git-repo-check', prompt.slice(0, 12000)],
      { timeout: 90000, maxBuffer: 2 * 1024 * 1024 },
      (err, stdout, stderr) => {
        if (err) {
          return reject(new Error(stderr?.trim() || err.message))
        }
        resolve(stdout.trim())
      },
    )
  })
}

function scanLocalRepository(repoPath) {
  const resolved = path.resolve(String(repoPath || ''))
  if (!fs.existsSync(resolved) || !fs.statSync(resolved).isDirectory()) {
    throw new Error('Diretório local não encontrado.')
  }
  const ignore = new Set(['.git', 'node_modules', 'dist', 'build', '.venv', 'venv', '.next', '__pycache__', '.cache'])
  let totalFiles = 0
  const stack = new Set()
  const routes = []
  const depsList = []
  const highlights = { hasCi: false, hasHeaders: false, hasMigrations: false, hasTests: false }
  const inScope = new Set()

  function walk(dir, depth) {
    if (depth > 5 || totalFiles > 1200) return
    let entries
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true })
    } catch {
      return
    }
    for (const ent of entries) {
      if (ignore.has(ent.name)) continue
      if (ent.name.startsWith('.env') && ent.name !== '.env.example') continue
      const full = path.join(dir, ent.name)
      const rel = path.relative(resolved, full).replace(/\\/g, '/')
      if (ent.isDirectory()) {
        if (rel.startsWith('.github/workflows')) highlights.hasCi = true
        if (rel.includes('migrations')) highlights.hasMigrations = true
        if (rel.includes('test')) highlights.hasTests = true
        walk(full, depth + 1)
      } else {
        totalFiles += 1
        if (ent.name === '_headers' || ent.name === 'netlify.toml') highlights.hasHeaders = true
        if (ent.name === 'package.json' && depth <= 2) {
          stack.add('Node / JavaScript')
          try {
            const pkg = JSON.parse(fs.readFileSync(full, 'utf8'))
            const all = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) }
            if (all.next) stack.add('Next.js')
            if (all.react) stack.add('React')
            if (all.vite) stack.add('Vite')
            if (all.typescript) stack.add('TypeScript')
            if (all['@supabase/supabase-js']) stack.add('Supabase')
            if (all.express || all.fastify) stack.add('Node API')
            for (const [k, v] of Object.entries(all).slice(0, 16)) {
              depsList.push(`${k}@${String(v).replace(/^[\^~>=<\s]+/, '')}`)
            }
            inScope.add(path.dirname(rel) === '.' ? 'src/*' : `${path.dirname(rel)}/src/*`)
          } catch {}
        }
        if (ent.name === 'requirements.txt' && depth <= 2) {
          stack.add('Python')
          try {
            const lines = fs.readFileSync(full, 'utf8').split(/\r?\n/)
            for (const l of lines) {
              const c = l.split('#')[0].trim()
              if (!c) continue
              if (/fastapi/i.test(c)) stack.add('FastAPI')
              if (/flask/i.test(c)) stack.add('Flask')
              if (/django/i.test(c)) stack.add('Django')
              if (/psycopg|sqlalchemy/i.test(c)) stack.add('PostgreSQL')
              if (depsList.length < 24) depsList.push(c)
            }
            inScope.add(path.dirname(rel) === '.' ? 'app/*' : `${path.dirname(rel)}/*`)
          } catch {}
        }
        if (routes.length < 18 && /\.(py|ts|tsx|js)$/.test(ent.name) && (rel.includes('api/') || rel.includes('routes') || rel.includes('app.py'))) {
          routes.push(rel)
        }
      }
    }
  }

  walk(resolved, 0)
  return {
    name: path.basename(resolved),
    repoPath: resolved,
    totalFiles,
    stack: [...stack].join(' · ') || 'Projeto Web / Código-fonte',
    inScope: [...inScope].length ? [...inScope] : ['src/*'],
    routes,
    dependenciesText: depsList.join('\n'),
    highlights,
  }
}

async function passiveCheckHeaders(rawUrl) {
  let parsed
  try {
    parsed = new URL(String(rawUrl || '').trim())
  } catch {
    throw new Error('URL inválida. Use http:// ou https://.')
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error('Apenas protocolos HTTP ou HTTPS são permitidos.')
  }
  if (parsed.hostname === '169.254.169.254' || parsed.hostname.endsWith('.internal')) {
    throw new Error('Endereços de metadata em nuvem são bloqueados por segurança.')
  }

  const ac = new AbortController()
  const timer = setTimeout(() => ac.abort(), 5000)
  try {
    const response = await fetch(parsed.toString(), {
      method: 'GET',
      redirect: 'manual',
      signal: ac.signal,
    })
    const checks = [
      { key: 'content-security-policy', label: 'Content-Security-Policy (CSP)', weight: 25 },
      { key: 'strict-transport-security', label: 'Strict-Transport-Security (HSTS)', weight: 15 },
      { key: 'x-frame-options', label: 'X-Frame-Options', weight: 15 },
      { key: 'x-content-type-options', label: 'X-Content-Type-Options', weight: 15 },
      { key: 'referrer-policy', label: 'Referrer-Policy', weight: 15 },
      { key: 'permissions-policy', label: 'Permissions-Policy', weight: 15 },
    ].map((c) => {
      const value = response.headers.get(c.key)
      return { ...c, present: Boolean(value), value: value ? value.slice(0, 180) : null }
    })

    const score = checks.reduce((acc, c) => acc + (c.present ? c.weight : 0), 0)
    const grade =
      score >= 95 ? 'A+' : score >= 85 ? 'A' : score >= 70 ? 'B' : score >= 50 ? 'C' : score >= 30 ? 'D' : 'F'
    const setCookie = response.headers.get('set-cookie')
    const cookieFlags = setCookie
      ? {
          present: true,
          httpOnly: /httponly/i.test(setCookie),
          secure: /secure/i.test(setCookie),
          sameSite: /samesite=/i.test(setCookie),
        }
      : { present: false, httpOnly: false, secure: false, sameSite: false }

    return {
      url: parsed.toString(),
      status: response.status,
      score,
      grade,
      checks,
      cookieFlags,
      checkedAt: new Date().toISOString(),
    }
  } finally {
    clearTimeout(timer)
  }
}

function runGhJson(args) {
  return new Promise((resolve, reject) => {
    const cmd = process.platform === 'win32' ? 'gh.exe' : 'gh'
    execFile(cmd, args, { timeout: 25000, maxBuffer: 6 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) return reject(new Error(stderr?.trim() || err.message))
      try {
        resolve(JSON.parse(stdout))
      } catch {
        reject(new Error('Resposta JSON inválida do GitHub CLI.'))
      }
    })
  })
}

async function mapWithConcurrency(items, limit, fn) {
  const results = new Array(items.length)
  let nextIdx = 0
  async function worker() {
    while (nextIdx < items.length) {
      const idx = nextIdx++
      results[idx] = await fn(items[idx], idx)
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()))
  return results
}

async function probePrivateLiveSite(rawUrl) {
  if (!rawUrl || !/^https?:\/\//i.test(rawUrl)) return null
  try {
    const started = Date.now()
    const res = await fetch(rawUrl, {
      method: 'GET',
      redirect: 'follow',
      signal: AbortSignal.timeout(7000),
      headers: { 'User-Agent': 'EDY-AppSec-Local-Fleet/1.0' },
    })
    const wanted = [
      'content-security-policy',
      'strict-transport-security',
      'x-frame-options',
      'x-content-type-options',
      'referrer-policy',
      'permissions-policy',
    ]
    const missing = wanted.filter((h) => !res.headers.get(h))
    await res.body?.cancel()
    return {
      url: rawUrl,
      status: res.status,
      ok: res.status >= 200 && res.status < 400,
      latencyMs: Date.now() - started,
      headersScore: wanted.length - missing.length,
      headersMissing: missing,
    }
  } catch (err) {
    return {
      url: rawUrl,
      status: 0,
      ok: false,
      latencyMs: 0,
      headersScore: 0,
      headersMissing: [],
      error: err instanceof Error ? err.message : 'Probe error',
    }
  }
}

async function collectPrivateFleet() {
  let repos
  try {
    repos = await runGhJson(['api', 'user/repos?affiliation=owner&per_page=100&sort=pushed'])
  } catch (err) {
    throw new Error(`GH_CLI_UNAVAILABLE: ${err instanceof Error ? err.message : String(err)}`)
  }
  if (!Array.isArray(repos)) {
    throw new Error('GH_CLI_UNAVAILABLE: lista de repositórios indisponível')
  }

  const mapped = await mapWithConcurrency(repos, 6, async (r) => {
    let depAlerts = null
    if (!r.fork) {
      try {
        const dep = await runGhJson(['api', `repos/${r.full_name}/dependabot/alerts?state=open&per_page=100`])
        if (Array.isArray(dep)) depAlerts = dep.length
      } catch {
        depAlerts = null
      }
    }
    const live = r.homepage ? await probePrivateLiveSite(String(r.homepage).trim()) : null
    return {
      name: r.name,
      fullName: r.full_name,
      visibility: r.private ? 'private' : 'public',
      fork: Boolean(r.fork),
      archived: Boolean(r.archived),
      language: r.language || 'Markdown / Docs',
      homepage: (r.homepage || '').trim(),
      pushedAt: r.pushed_at || '',
      dependabotAlerts: depAlerts,
      live,
    }
  })

  return {
    mode: 'private-local',
    checkedAt: new Date().toISOString(),
    total: mapped.length,
    privateCount: mapped.filter((r) => r.visibility === 'private').length,
    publicCount: mapped.filter((r) => r.visibility === 'public').length,
    repos: mapped,
  }
}

const server = http.createServer(async (req, res) => {
  const reqOrigin = String(req.headers.origin || '')
  const reply = (status, data, extraHeaders = {}) => sendJson(res, status, data, extraHeaders, reqOrigin)

  if (req.method === 'OPTIONS') {
    return reply(204, {})
  }

  const clientIp =
    (req.headers['x-forwarded-for'] || '').toString().split(',')[0].trim() ||
    req.socket.remoteAddress ||
    'unknown'

  if (req.url === '/api/audit/health' && req.method === 'GET') {
    return reply(200, { ok: true, mode: 'server', events: readChain().length })
  }

  // Auto-detecção em tempo real de Codex CLI, Gemini CLI, Ollama, LM Studio e env vars (sem vazar segredos)
  if (req.url === '/api/bridge/status' && req.method === 'GET') {
    const status = await buildBridgeStatus()
    return reply(200, status)
  }

  // Ponte opcional para executar via Codex CLI local (usa automaticamente a conta ativa atual no Codex)
  if (req.url === '/api/bridge/codex-exec' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req)
      const prompt = String(body.prompt || '').trim()
      if (!prompt) return reply(400, { error: 'Prompt vazio.' })
      const output = await runCodexCliPrompt(prompt)
      return reply(200, { content: output, modelUsed: 'codex-cli-active-account' })
    } catch (err) {
      return reply(502, { error: err instanceof Error ? err.message : 'Falha no Codex CLI' })
    }
  }

  // Mapeamento defensivo somente-leitura de um repositório local
  if (req.url === '/api/bridge/scan-repo' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req)
      const result = scanLocalRepository(body.repoPath)
      return reply(200, result)
    } catch (err) {
      return reply(400, { error: err instanceof Error ? err.message : 'Falha ao mapear pasta' })
    }
  }

  // Auditoria passiva única (GET manual) de cabeçalhos HTTP e cookies defensivos
  if (req.url === '/api/bridge/check-headers' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req)
      const result = await passiveCheckHeaders(body.url)
      return reply(200, result)
    } catch (err) {
      return reply(400, { error: err instanceof Error ? err.message : 'Falha ao auditar URL' })
    }
  }

  if (req.url === '/api/audit/login' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req)
      const name = String(body.name || '').trim()
      const email = String(body.email || '').trim().toLowerCase()
      const password = String(body.password || '')
      const role = ['admin', 'auditor', 'viewer'].includes(body.role) ? body.role : 'auditor'
      if (!name || !email || password.length < 6 || !body.consentAccepted) {
        return reply(400, { error: 'Dados incompletos ou termo não aceito.' })
      }

      const users = loadUsers()
      if (users[email]) {
        const check = hashPassword(password, users[email].salt)
        if (!crypto.timingSafeEqual(Buffer.from(check), Buffer.from(users[email].hash))) {
          return reply(401, { error: 'Senha inválida para este operador.' })
        }
      } else {
        const salt = crypto.randomBytes(16).toString('hex')
        users[email] = { name, salt, hash: hashPassword(password, salt), role }
        saveUsers(users)
      }

      const token = crypto.randomBytes(32).toString('hex')
      const session = {
        id: `srv-${sha256(email).slice(0, 10)}`,
        name,
        email,
        role,
        signedAt: new Date().toISOString(),
        consentAccepted: true,
        mode: 'server',
        clientInfo: String(req.headers['user-agent'] || '').slice(0, 120),
      }
      sessions.set(token, session)

      appendRecord({
        session,
        action: 'AUTH_LOGIN',
        targetName: 'EDY AppSec Workbench',
        summary: `Login autenticado (${role}) + Termo de Uso Autorizado assinado.`,
        ip: clientIp,
      })

      return reply(
        200,
        { session },
        { 'Set-Cookie': `edy_audit_sid=${token}; HttpOnly; SameSite=Lax; Path=/` },
      )
    } catch (err) {
      return reply(400, { error: err.message })
    }
  }

  const cookies = parseCookies(req)
  const session = cookies.edy_audit_sid ? sessions.get(cookies.edy_audit_sid) : null

  if (req.url === '/api/audit/events' && req.method === 'GET') {
    if (!session) return reply(401, { error: 'Sessão não autenticada.' })
    return reply(200, { events: readChain() })
  }

  // Coleta local privada completa (38 repos via gh CLI autenticado na máquina — nunca enviada ao Worker público)
  if (req.url === '/api/fleet/private' && req.method === 'GET') {
    if (!session) return reply(401, { error: 'Sessão não autenticada.' })
    try {
      const fleet = await collectPrivateFleet()
      return reply(200, fleet)
    } catch (err) {
      return reply(503, { error: err instanceof Error ? err.message : 'Falha na ponte privada local' })
    }
  }

  if (req.url === '/api/audit/events' && req.method === 'POST') {
    if (!session) return reply(401, { error: 'Sessão não autenticada.' })
    try {
      const body = await readJsonBody(req)
      const event = appendRecord({
        session,
        action: String(body.action || 'CUSTOM'),
        targetName: String(body.targetName || 'Workbench'),
        summary: String(body.summary || ''),
        ip: clientIp,
      })
      return reply(201, { event })
    } catch (err) {
      return reply(400, { error: err.message })
    }
  }

  return reply(404, { error: 'Rota não encontrada.' })
})

server.listen(PORT, '127.0.0.1', () => {
  console.log(`EDY AppSec Ponte Local & Servidor Forense ativo em http://127.0.0.1:${PORT}`)
})
