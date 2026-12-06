import assert from 'node:assert/strict'
import test from 'node:test'
import {
  PUBLIC_MONITORED_SITES,
  computeFleetScore,
  detectAlertTransitions,
  evaluateSecurityHeaders,
  renderFlatSquareBadge,
  validatePublicProbeUrl,
} from '../src/fleet-core.ts'

test('catálogo monitorado não contém nenhum repositório privado nem HTTP sem TLS', () => {
  const privateNames = new Set([
    'assistente-raquel',
    'raquel-web',
    'CR-FITNESS',
    'BLUESTAR',
    'andrea-tur',
    'EDY-SHADOWCAT',
    'superadmin-saas',
    'edy-games-private',
    'edy-projetos-restauracao',
  ])
  assert.ok(PUBLIC_MONITORED_SITES.length >= 7)
  for (const site of PUBLIC_MONITORED_SITES) {
    assert.ok(site.url.startsWith('https://'), `Site deve usar HTTPS: ${site.url}`)
    assert.equal(privateNames.has(site.repo), false, `Repo privado vazado no catálogo: ${site.repo}`)
  }
})

test('evaluateSecurityHeaders pontua 6/6 e trunca valores longos', () => {
  const longCsp = "default-src 'self'; " + 'a'.repeat(300)
  const result = evaluateSecurityHeaders({
    'Content-Security-Policy': longCsp,
    'Strict-Transport-Security': 'max-age=31536000',
    'X-Frame-Options': 'DENY',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Permissions-Policy': 'camera=()',
  })
  assert.equal(result.score, 6)
  assert.equal(result.max, 6)
  assert.deepEqual(result.missing, [])
  assert.ok((result.values['content-security-policy'] || '').length <= 240)
})

test('validatePublicProbeUrl bloqueia SSRF, HTTP, loopback, link-local, credenciais e IPv6', () => {
  const blocked = [
    'http://example.com',
    'https://localhost/',
    'https://api.internal/health',
    'https://127.0.0.1/',
    'https://169.254.169.254/latest/meta-data/',
    'https://10.0.0.1/',
    'https://172.16.0.5/',
    'https://192.168.1.1/',
    'https://[::1]/',
    'https://user:pass@example.com/',
    'https://example.com:8443/',
  ]
  for (const target of blocked) {
    const res = validatePublicProbeUrl(target)
    assert.equal(res.ok, false, `Deveria bloquear ${target}`)
  }
  const ok = validatePublicProbeUrl('https://edy-scanurl-family.pages.dev/')
  assert.equal(ok.ok, true)
})

test('detectAlertTransitions dispara apenas em mudanças de estado', () => {
  const baseHeaders6 = evaluateSecurityHeaders({
    'content-security-policy': 'a',
    'strict-transport-security': 'b',
    'x-frame-options': 'c',
    'x-content-type-options': 'd',
    'referrer-policy': 'e',
    'permissions-policy': 'f',
  })
  const baseHeaders5 = evaluateSecurityHeaders({
    'content-security-policy': 'a',
    'strict-transport-security': 'b',
    'x-frame-options': 'c',
    'x-content-type-options': 'd',
    'referrer-policy': 'e',
  })

  const sites = [
    {
      id: 's1',
      name: 'Site 1',
      repo: 'r1',
      url: 'https://example.com',
      finalUrl: 'https://example.com',
      platform: 'Cloudflare Workers',
      managedHeaders: true,
      ok: false,
      status: 502,
      latencyMs: 120,
      headers: baseHeaders5,
      checkedAt: '2026-12-06T00:00:00Z',
    },
  ]

  const prev = { s1: { ok: true, headerScore: 6 } }
  const { transitions, nextState } = detectAlertTransitions(prev, sites)
  assert.equal(transitions.length, 2)
  assert.deepEqual(
    transitions.map((t) => t.kind),
    ['SITE_DOWN', 'HEADERS_DEGRADED'],
  )

  // Repetindo mesmo estado: não deve re-alertar
  const second = detectAlertTransitions(nextState, sites)
  assert.equal(second.transitions.length, 0)

  // Recuperação
  const recovered = detectAlertTransitions(second.nextState, [
    { ...sites[0], ok: true, status: 200, headers: baseHeaders6 },
  ])
  assert.deepEqual(
    recovered.transitions.map((t) => t.kind),
    ['SITE_RECOVERED', 'HEADERS_RECOVERED'],
  )
})

test('computeFleetScore retorna 100 quando todos os sites e headers estão saudáveis', () => {
  const fullHeaders = evaluateSecurityHeaders({
    'content-security-policy': 'a',
    'strict-transport-security': 'b',
    'x-frame-options': 'c',
    'x-content-type-options': 'd',
    'referrer-policy': 'e',
    'permissions-policy': 'f',
  })
  const score = computeFleetScore(
    [
      {
        id: 's1',
        name: 'S1',
        repo: 'R1',
        url: 'https://a.com',
        finalUrl: 'https://a.com',
        platform: 'Cloudflare Workers',
        managedHeaders: true,
        ok: true,
        status: 200,
        latencyMs: 50,
        headers: fullHeaders,
        checkedAt: '2026-12-06T00:00:00Z',
      },
    ],
    [
      {
        name: 'R1',
        fullName: 'EDY075/R1',
        url: 'https://github.com/EDY075/R1',
        homepage: '',
        language: 'TypeScript',
        fork: false,
        archived: false,
        stars: 1,
        pushedAt: '',
        updatedAt: '',
        topics: [],
        visibility: 'public',
      },
    ],
  )
  assert.equal(score, 100)
})

test('renderFlatSquareBadge escapa caracteres XML perigosos', () => {
  const svg = renderFlatSquareBadge('App<Sec>', '6/6 "OK" & >', '#zzzzzz')
  assert.ok(svg.startsWith('<svg '))
  assert.ok(svg.includes('App&lt;Sec&gt;'))
  assert.ok(svg.includes('6/6 &quot;OK&quot; &amp; &gt;'))
  assert.ok(svg.includes('#1e4d3b'))
})
