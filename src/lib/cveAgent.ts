/**
 * Motor defensivo de pesquisa real de CVEs e vulnerabilidades conhecidas:
 *  - OSV.dev (Google Open Source Vulnerabilities) — consulta de pacotes e CVEs
 *  - NVD (NIST National Vulnerability Database) — busca pública por CVE ID ou tecnologia
 */

export interface CveRecord {
  id: string
  aliases: string[]
  summary: string
  severity: 'CRÍTICA' | 'ALTA' | 'MÉDIA' | 'BAIXA' | 'INFO'
  cvss?: string
  epss?: number // 0..1 probabilidade de exploração em 30 dias (FIRST.org)
  inKev?: boolean // Presente no catálogo CISA KEV (ativamente explorada)
  packageName?: string
  ecosystem?: string
  fixedVersion?: string
  referenceUrl: string
  source: 'OSV.dev' | 'NVD NIST'
  published?: string
}

let kevSetCache: Set<string> | null = null

async function loadKevSet(): Promise<Set<string>> {
  if (kevSetCache) return kevSetCache
  try {
    const res = await fetch(
      'https://raw.githubusercontent.com/cisagov/kev-data/main/known_exploited_vulnerabilities.json',
    )
    if (res.ok) {
      const json = (await res.json()) as { vulnerabilities?: Array<{ cveID?: string }> }
      kevSetCache = new Set(
        (json.vulnerabilities ?? []).map((v) => (v.cveID || '').toUpperCase()).filter(Boolean),
      )
      return kevSetCache
    }
  } catch {
    // fallback silencioso caso bloqueado
  }
  kevSetCache = new Set()
  return kevSetCache
}

export async function enrichWithEpssAndKev(records: CveRecord[]): Promise<CveRecord[]> {
  const cveIds = new Set<string>()
  for (const r of records) {
    if (/^CVE-\d{4}-\d{4,}$/i.test(r.id)) cveIds.add(r.id.toUpperCase())
    for (const a of r.aliases) {
      if (/^CVE-\d{4}-\d{4,}$/i.test(a)) cveIds.add(a.toUpperCase())
    }
  }
  if (cveIds.size === 0) return records

  const [kevSet, epssMap] = await Promise.all([
    loadKevSet(),
    (async () => {
      const map = new Map<string, number>()
      try {
        const list = [...cveIds].slice(0, 15).join(',')
        const res = await fetch(`https://api.first.org/data/v1/epss?cve=${encodeURIComponent(list)}`)
        if (res.ok) {
          const json = (await res.json()) as {
            data?: Array<{ cve?: string; epss?: string }>
          }
          for (const row of json.data ?? []) {
            if (row.cve && row.epss) map.set(row.cve.toUpperCase(), Number(row.epss))
          }
        }
      } catch {
        // segue sem EPSS
      }
      return map
    })(),
  ])

  return records.map((r) => {
    const candidates = [r.id, ...r.aliases].map((s) => s.toUpperCase())
    const matchedCve = candidates.find((c) => /^CVE-\d{4}-\d{4,}$/.test(c))
    const inKev = candidates.some((c) => kevSet.has(c))
    const epss = matchedCve ? epssMap.get(matchedCve) : undefined
    return { ...r, inKev, epss }
  })
}

export interface DependencySpec {
  name: string
  version?: string
  ecosystem: 'npm' | 'PyPI'
}

export function parseDependenciesText(raw: string): DependencySpec[] {
  const trimmed = raw.trim()
  if (!trimmed) return []

  // Tenta package.json
  if (trimmed.startsWith('{')) {
    try {
      const pkg = JSON.parse(trimmed) as {
        dependencies?: Record<string, string>
        devDependencies?: Record<string, string>
      }
      const all = { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) }
      return Object.entries(all)
        .slice(0, 25)
        .map(([name, ver]) => ({
          name,
          version: String(ver).replace(/^[\^~>=<\s]+/, '').split(' ')[0] || undefined,
          ecosystem: 'npm' as const,
        }))
    } catch {
      // segue para parser linha a linha
    }
  }

  // requirements.txt ou lista simples "pacote==versao" / "pacote@versao"
  const specs: DependencySpec[] = []
  for (const line of trimmed.split(/\r?\n/)) {
    const clean = line.split('#')[0].trim()
    if (!clean) continue
    const pyMatch = clean.match(/^([a-zA-Z0-9._-]+)\s*(?:==|>=|~=)\s*([0-9a-zA-Z._-]+)/)
    if (pyMatch) {
      specs.push({ name: pyMatch[1], version: pyMatch[2], ecosystem: 'PyPI' })
      continue
    }
    const npmMatch = clean.match(/^(@?[a-zA-Z0-9._/-]+)@([0-9a-zA-Z._-]+)/)
    if (npmMatch) {
      specs.push({ name: npmMatch[1], version: npmMatch[2], ecosystem: 'npm' })
      continue
    }
    const bare = clean.match(/^([a-zA-Z0-9._-]+)$/)
    if (bare) {
      specs.push({ name: bare[1], ecosystem: 'npm' })
    }
  }
  return specs.slice(0, 25)
}

function classifyScore(score?: number): CveRecord['severity'] {
  if (typeof score !== 'number' || Number.isNaN(score)) return 'MÉDIA'
  if (score >= 9.0) return 'CRÍTICA'
  if (score >= 7.0) return 'ALTA'
  if (score >= 4.0) return 'MÉDIA'
  return 'BAIXA'
}

export async function queryOsvPackages(deps: DependencySpec[]): Promise<CveRecord[]> {
  if (deps.length === 0) return []
  const queries = deps.map((d) => ({
    package: { name: d.name, ecosystem: d.ecosystem },
    ...(d.version ? { version: d.version } : {}),
  }))

  const res = await fetch('https://api.osv.dev/v1/querybatch', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ queries }),
  })
  if (!res.ok) {
    throw new Error(`OSV.dev respondeu HTTP ${res.status}`)
  }
  const data = (await res.json()) as {
    results?: Array<{ vulns?: Array<{ id: string; modified?: string }> }>
  }

  const foundIds: Array<{ id: string; dep: DependencySpec }> = []
  ;(data.results ?? []).forEach((r, idx) => {
    for (const v of (r.vulns ?? []).slice(0, 3)) {
      foundIds.push({ id: v.id, dep: deps[idx] })
    }
  })

  // Busca detalhes completos dos primeiros 8 registros encontrados
  const unique = new Map<string, DependencySpec>()
  for (const item of foundIds) {
    if (!unique.has(item.id) && unique.size < 8) unique.set(item.id, item.dep)
  }

  const records: CveRecord[] = []
  await Promise.all(
    [...unique.entries()].map(async ([id, dep]) => {
      try {
        const detailRes = await fetch(`https://api.osv.dev/v1/vulns/${encodeURIComponent(id)}`)
        if (!detailRes.ok) return
        const v = (await detailRes.json()) as {
          id: string
          aliases?: string[]
          summary?: string
          details?: string
          published?: string
          database_specific?: { severity?: string }
          affected?: Array<{
            ranges?: Array<{ events?: Array<{ fixed?: string }> }>
          }>
          references?: Array<{ url?: string }>
        }
        const fixed = v.affected
          ?.flatMap((a) => a.ranges ?? [])
          .flatMap((r) => r.events ?? [])
          .find((e) => e.fixed)?.fixed

        const rawSev = (v.database_specific?.severity || '').toUpperCase()
        const severity: CveRecord['severity'] =
          rawSev === 'CRITICAL'
            ? 'CRÍTICA'
            : rawSev === 'HIGH'
              ? 'ALTA'
              : rawSev === 'LOW'
                ? 'BAIXA'
                : 'MÉDIA'

        records.push({
          id: v.id,
          aliases: v.aliases ?? [],
          summary: (v.summary || v.details || 'Vulnerabilidade registrada na base OSV.dev').slice(0, 260),
          severity,
          packageName: dep.name,
          ecosystem: dep.ecosystem,
          fixedVersion: fixed,
          referenceUrl: v.references?.[0]?.url || `https://osv.dev/vulnerability/${v.id}`,
          source: 'OSV.dev',
          published: v.published?.slice(0, 10),
        })
      } catch {
        // ignora falha pontual
      }
    }),
  )

  return enrichWithEpssAndKev(records)
}

export async function searchNvdCves(query: string): Promise<CveRecord[]> {
  const clean = query.trim()
  if (!clean) return []
  const isCveId = /^CVE-\d{4}-\d{4,}$/i.test(clean)
  const url = isCveId
    ? `https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=${encodeURIComponent(clean.toUpperCase())}`
    : `https://services.nvd.nist.gov/rest/json/cves/2.0?keywordSearch=${encodeURIComponent(clean)}&resultsPerPage=6`

  const res = await fetch(url)
  if (!res.ok) {
    throw new Error(`NVD NIST respondeu HTTP ${res.status}`)
  }
  const data = (await res.json()) as {
    vulnerabilities?: Array<{
      cve: {
        id: string
        published?: string
        descriptions?: Array<{ lang: string; value: string }>
        metrics?: {
          cvssMetricV31?: Array<{ cvssData?: { baseScore?: number } }>
          cvssMetricV30?: Array<{ cvssData?: { baseScore?: number } }>
        }
        references?: Array<{ url?: string }>
      }
    }>
  }

  const mapped = (data.vulnerabilities ?? []).slice(0, 6).map(({ cve }) => {
    const score =
      cve.metrics?.cvssMetricV31?.[0]?.cvssData?.baseScore ??
      cve.metrics?.cvssMetricV30?.[0]?.cvssData?.baseScore
    const desc =
      cve.descriptions?.find((d) => d.lang === 'en')?.value ||
      cve.descriptions?.[0]?.value ||
      'Registro público da base NVD.'
    return {
      id: cve.id,
      aliases: [],
      summary: desc.slice(0, 280),
      severity: classifyScore(score),
      cvss: typeof score === 'number' ? score.toFixed(1) : undefined,
      referenceUrl: cve.references?.[0]?.url || `https://nvd.nist.gov/vuln/detail/${cve.id}`,
      source: 'NVD NIST' as const,
      published: cve.published?.slice(0, 10),
    }
  })

  return enrichWithEpssAndKev(mapped)
}
