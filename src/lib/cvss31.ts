/**
 * Calculadora oficial CVSS v3.1 Base Score (especificação FIRST.org)
 * + Mapeamento OWASP Top 10 (2021) e CWE mais frequentes em AppSec.
 */

export interface CvssMetrics {
  AV: 'N' | 'A' | 'L' | 'P'
  AC: 'L' | 'H'
  PR: 'N' | 'L' | 'H'
  UI: 'N' | 'R'
  S: 'U' | 'C'
  C: 'N' | 'L' | 'H'
  I: 'N' | 'L' | 'H'
  A: 'N' | 'L' | 'H'
}

export const DEFAULT_CVSS_METRICS: CvssMetrics = {
  AV: 'N',
  AC: 'L',
  PR: 'L',
  UI: 'N',
  S: 'U',
  C: 'H',
  I: 'H',
  A: 'N',
}

function roundUp1(val: number): number {
  const intInput = Math.round(val * 100000)
  if (intInput % 10000 === 0) return intInput / 100000
  return (Math.floor(intInput / 10000) + 1) / 10
}

export function calculateCvss31(m: CvssMetrics): {
  score: number
  scoreText: string
  severity: 'alta' | 'media' | 'baixa'
  label: string
  vector: string
} {
  const avW = { N: 0.85, A: 0.62, L: 0.55, P: 0.2 }[m.AV]
  const acW = { L: 0.77, H: 0.44 }[m.AC]
  const prW =
    m.S === 'U'
      ? { N: 0.85, L: 0.62, H: 0.27 }[m.PR]
      : { N: 0.85, L: 0.68, H: 0.5 }[m.PR]
  const uiW = { N: 0.85, R: 0.62 }[m.UI]
  const cW = { N: 0, L: 0.22, H: 0.56 }[m.C]
  const iW = { N: 0, L: 0.22, H: 0.56 }[m.I]
  const aW = { N: 0, L: 0.22, H: 0.56 }[m.A]

  const iss = 1 - (1 - cW) * (1 - iW) * (1 - aW)
  const impact =
    m.S === 'U' ? 6.42 * iss : 7.52 * (iss - 0.029) - 3.25 * Math.pow(iss - 0.02, 15)
  const exploitability = 8.22 * avW * acW * prW * uiW

  let score = 0
  if (impact > 0) {
    const raw = m.S === 'U' ? Math.min(impact + exploitability, 10) : Math.min(1.08 * (impact + exploitability), 10)
    score = roundUp1(raw)
  }

  const severity: 'alta' | 'media' | 'baixa' =
    score >= 7.0 ? 'alta' : score >= 4.0 ? 'media' : 'baixa'
  const label =
    score >= 9.0
      ? 'Crítica'
      : score >= 7.0
        ? 'Alta'
        : score >= 4.0
          ? 'Média'
          : score > 0
            ? 'Baixa'
            : 'Informativa'

  const vector = `CVSS:3.1/AV:${m.AV}/AC:${m.AC}/PR:${m.PR}/UI:${m.UI}/S:${m.S}/C:${m.C}/I:${m.I}/A:${m.A}`
  return { score, scoreText: score.toFixed(1), severity, label, vector }
}

export interface OwaspMapping {
  owasp: string
  cwe: string
  category: string
}

export const OWASP_MAPPINGS: OwaspMapping[] = [
  { owasp: 'A01:2021 Broken Access Control', cwe: 'CWE-862 / CWE-639', category: 'Broken Access Control (BFLA / IDOR)' },
  { owasp: 'A02:2021 Cryptographic Failures', cwe: 'CWE-312 / CWE-798', category: 'Exposição de Credenciais / Criptografia' },
  { owasp: 'A03:2021 Injection', cwe: 'CWE-89 / CWE-79 / CWE-1236', category: 'Injection (SQLi / XSS / CSV)' },
  { owasp: 'A04:2021 Insecure Design', cwe: 'CWE-434 / CWE-840', category: 'Upload Inseguro / Lógica de Negócio' },
  { owasp: 'A05:2021 Security Misconfiguration', cwe: 'CWE-16 / CWE-693', category: 'Headers / CSP / CORS / Configuração' },
  { owasp: 'A06:2021 Vulnerable Components', cwe: 'CWE-1104', category: 'Dependências / CVEs Conhecidas' },
  { owasp: 'A07:2021 Auth & Session Failures', cwe: 'CWE-307 / CWE-384', category: 'Autenticação / Sessão / Rate Limit' },
  { owasp: 'A09:2021 Logging & Monitoring', cwe: 'CWE-778', category: 'Insuficiência de Logs e Alarmes' },
  { owasp: 'A10:2021 Server-Side Request Forgery', cwe: 'CWE-918', category: 'SSRF (Server-Side Request Forgery)' },
]
