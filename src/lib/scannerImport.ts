import type { Finding, Severity } from '../types'

export interface ImportedScannerResult {
  format: 'SARIF 2.1' | 'npm audit' | 'pip-audit'
  findings: Finding[]
  totalRaw: number
}

function mapSeverity(raw?: string): { severity: Severity; cvss: string } {
  const s = (raw || '').toLowerCase()
  if (s === 'critical' || s === 'error' || s === 'high') {
    return { severity: 'alta', cvss: s === 'critical' ? '9.1' : '7.5' }
  }
  if (s === 'moderate' || s === 'medium' || s === 'warning') {
    return { severity: 'media', cvss: '5.8' }
  }
  return { severity: 'baixa', cvss: '3.5' }
}

/**
 * Converte relatórios reais de SARIF 2.1 (Semgrep, CodeQL, Trivy, GitHub Code Scanning),
 * `npm audit --json` ou `pip-audit --format json` para achados em triagem do workbench.
 */
export function parseScannerReport(rawText: string, existingCount: number): ImportedScannerResult {
  const json = JSON.parse(rawText) as Record<string, unknown>
  const findings: Finding[] = []
  let seq = existingCount

  // 1. SARIF 2.1.0 (Semgrep / CodeQL / Trivy / GitHub)
  if (Array.isArray(json.runs)) {
    const runs = json.runs as Array<{
      tool?: { driver?: { name?: string; rules?: Array<{ id?: string; shortDescription?: { text?: string }; properties?: { 'security-severity'?: string } }> } }
      results?: Array<{
        ruleId?: string
        level?: string
        message?: { text?: string }
        locations?: Array<{ physicalLocation?: { artifactLocation?: { uri?: string }; region?: { startLine?: number } } }>
      }>
    }>
    let totalRaw = 0
    for (const run of runs) {
      const toolName = run.tool?.driver?.name || 'SARIF'
      const ruleMap = new Map((run.tool?.driver?.rules ?? []).map((r) => [r.id || '', r]))
      const results = run.results ?? []
      totalRaw += results.length

      for (const r of results.slice(0, 25)) {
        seq += 1
        const rule = ruleMap.get(r.ruleId || '')
        const loc = r.locations?.[0]?.physicalLocation
        const uri = loc?.artifactLocation?.uri || 'arquivo-não-informado'
        const line = loc?.region?.startLine ? `:${loc.region.startLine}` : ''
        const sevInfo = mapSeverity(r.level)
        const secScore = rule?.properties?.['security-severity']
        findings.push({
          id: `IMP-${String(seq).padStart(2, '0')}`,
          severity: sevInfo.severity,
          cvss: secScore ? Number(secScore).toFixed(1) : sevInfo.cvss,
          title: `${r.ruleId || 'Achado SARIF'} (${toolName})`,
          category: `${toolName} · SARIF Import`,
          modules: [`${uri}${line}`],
          beforeSummary: (r.message?.text || rule?.shortDescription?.text || 'Candidato importado via SARIF.').slice(0, 320),
          beforeProof: `Origem: ${toolName} · Regra: ${r.ruleId || '—'} · Local: ${uri}${line}`,
          afterSummary: 'Validar no 7-Question Gate para eliminar falso positivo e aplicar correção na causa raiz.',
          afterProof: 'Importado em triagem — aguardando validação empírica e re-teste.',
          status: 'em_triagem',
        })
      }
    }
    return { format: 'SARIF 2.1', findings, totalRaw }
  }

  // 2. npm audit --json (v7+)
  if (json.vulnerabilities && typeof json.vulnerabilities === 'object') {
    const entries = Object.entries(json.vulnerabilities as Record<string, {
      severity?: string
      via?: Array<string | { title?: string; url?: string; cwe?: string[] }>
      fixAvailable?: boolean | { name?: string; version?: string }
      range?: string
    }>)
    for (const [pkg, info] of entries.slice(0, 25)) {
      seq += 1
      const sevInfo = mapSeverity(info.severity)
      const firstVia = Array.isArray(info.via)
        ? info.via.find((v) => typeof v === 'object') as { title?: string; url?: string } | undefined
        : undefined
      const fixText =
        typeof info.fixAvailable === 'object' && info.fixAvailable?.version
          ? `Atualizar ${info.fixAvailable.name || pkg} para ${info.fixAvailable.version}`
          : info.fixAvailable
            ? 'Executar npm audit fix em branch dedicada e validar testes.'
            : 'Avaliar substituição ou mitigação de dependência.'
      findings.push({
        id: `NPM-${String(seq).padStart(2, '0')}`,
        severity: sevInfo.severity,
        cvss: sevInfo.cvss,
        title: firstVia?.title ? `${pkg}: ${firstVia.title}` : `Vulnerabilidade em dependência ${pkg}`,
        category: 'A06:2021 Vulnerable Components (npm audit)',
        modules: ['package.json', 'package-lock.json'],
        beforeSummary: `Pacote ${pkg} (faixa ${info.range || '*'}) sinalizado pelo npm audit com severidade ${info.severity || 'unknown'}.`,
        beforeProof: firstVia?.url || `npm audit --json -> ${pkg} (${info.severity})`,
        afterSummary: fixText,
        afterProof: 'Importado via npm audit — confirmar se é dependência de runtime ou dev e rodar testes.',
        status: 'em_triagem',
      })
    }
    return { format: 'npm audit', findings, totalRaw: entries.length }
  }

  // 3. pip-audit --format json
  if (Array.isArray(json.dependencies)) {
    const deps = json.dependencies as Array<{
      name?: string
      version?: string
      vulns?: Array<{ id?: string; description?: string; fix_versions?: string[] }>
    }>
    let totalRaw = 0
    for (const dep of deps) {
      for (const v of dep.vulns ?? []) {
        totalRaw += 1
        if (findings.length >= 25) continue
        seq += 1
        findings.push({
          id: `PIP-${String(seq).padStart(2, '0')}`,
          severity: 'alta',
          cvss: '7.2',
          title: `${dep.name}==${dep.version}: ${v.id || 'CVE Python'}`,
          category: 'A06:2021 Vulnerable Components (pip-audit)',
          modules: ['requirements.txt', 'pyproject.toml'],
          beforeSummary: (v.description || `Dependência ${dep.name}==${dep.version} possui vulnerabilidade registrada (${v.id}).`).slice(0, 320),
          beforeProof: `pip-audit -> ${dep.name}==${dep.version} (${v.id})`,
          afterSummary:
            v.fix_versions && v.fix_versions.length > 0
              ? `Atualizar ${dep.name} para versão corrigida: ${v.fix_versions.join(', ')}`
              : `Atualizar ${dep.name} para a versão estável mais recente.`,
          afterProof: 'Importado via pip-audit — validar impacto e rodar suíte pytest.',
          status: 'em_triagem',
        })
      }
    }
    return { format: 'pip-audit', findings, totalRaw }
  }

  throw new Error(
    'Formato não reconhecido. Envie um arquivo .sarif (Semgrep/CodeQL/Trivy), npm audit --json ou pip-audit --format json.',
  )
}
