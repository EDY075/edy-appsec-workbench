import { useMemo, useState } from 'react'
import { Calculator, CheckCircle2, PlusCircle, ShieldAlert } from 'lucide-react'
import type { Engagement, Finding, Severity } from '../types'
import type { Translations } from '../i18n/translations'
import {
  calculateCvss31,
  DEFAULT_CVSS_METRICS,
  OWASP_MAPPINGS,
  type CvssMetrics,
} from '../lib/cvss31'

interface GateValidatorViewProps {
  t: Translations
  engagement: Engagement
  onSaveFinding: (finding: Finding) => void
  onOpenWorkflowMap: () => void
}

export function GateValidatorView({
  t,
  engagement,
  onSaveFinding,
  onOpenWorkflowMap,
}: GateValidatorViewProps) {
  const [answers, setAnswers] = useState<Record<string, boolean>>({
    q1: true,
    q2: true,
    q3: true,
    q4: true,
    q5: true,
    q6: true,
    q7: true,
  })

  // Calculadora oficial CVSS 3.1 + OWASP Top 10 / CWE
  const [metrics, setMetrics] = useState<CvssMetrics>(DEFAULT_CVSS_METRICS)
  const cvssCalc = useMemo(() => calculateCvss31(metrics), [metrics])
  const [owaspIdx, setOwaspIdx] = useState<number>(0)

  const [title, setTitle] = useState('')
  const [modules, setModules] = useState('')
  const [beforeSummary, setBeforeSummary] = useState('')
  const [beforeProof, setBeforeProof] = useState('')
  const [afterSummary, setAfterSummary] = useState('')
  const [savedId, setSavedId] = useState('')

  const selectedOwasp = OWASP_MAPPINGS[owaspIdx] ?? OWASP_MAPPINGS[0]

  const verdict = useMemo(() => {
    if (!answers.q1 || !answers.q2 || !answers.q4) {
      return { code: 'KILL' as const, tone: 'alta', ...t.gate.verdicts.KILL }
    }
    if (!answers.q3) {
      return { code: 'DOWNGRADE' as const, tone: 'media', ...t.gate.verdicts.DOWNGRADE }
    }
    if (!answers.q5 || !answers.q6) {
      return { code: 'CHAIN' as const, tone: 'media', ...t.gate.verdicts.CHAIN }
    }
    if (!answers.q7) {
      return { code: 'HYGIENE' as const, tone: 'media', ...t.gate.verdicts.HYGIENE }
    }
    return { code: 'PASS' as const, tone: 'ok', ...t.gate.verdicts.PASS }
  }, [answers, t])

  const setMetric = <K extends keyof CvssMetrics>(key: K, val: CvssMetrics[K]) => {
    setMetrics((prev) => ({ ...prev, [key]: val }))
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || verdict.code === 'KILL') return
    const nextNum = String(engagement.findings.length + 1).padStart(2, '0')
    const id = `VULN-${nextNum}`
    const severity: Severity = cvssCalc.severity
    onSaveFinding({
      id,
      severity,
      cvss: cvssCalc.scoreText,
      title: title.trim(),
      category: `${selectedOwasp.owasp} · ${selectedOwasp.cwe}`,
      modules: modules
        .split(',')
        .map((m) => m.trim())
        .filter(Boolean),
      beforeSummary: beforeSummary.trim() || title.trim(),
      beforeProof: `${beforeProof.trim() || 'Prova sanitizada registrada.'}\nVetor: ${cvssCalc.vector}`,
      afterSummary: afterSummary.trim() || 'Correção defensiva planejada em branch dedicada.',
      afterProof: 'Pendente de teste automatizado de regressão.',
      status: 'validado',
    })
    setSavedId(id)
    setTitle('')
    setModules('')
    setBeforeSummary('')
    setBeforeProof('')
    setAfterSummary('')
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="page-header">
        <div>
          <h1>{t.gate.title}</h1>
          <p>{t.gate.subtitle}</p>
        </div>
      </div>

      <div className="split-2">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="card">
            <h2 style={{ fontSize: 15.5, fontWeight: 700, marginBottom: 8 }}>{t.gate.checklistTitle}</h2>
            <div>
              {t.gate.questions.map((item) => {
                const yes = Boolean(answers[item.id])
                return (
                  <div key={item.id} className="gate-item">
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13.5 }}>
                        <span className="mono" style={{ color: 'var(--accent)', marginRight: 8 }}>
                          {item.code}
                        </span>
                        {item.q}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 3 }}>
                        {item.hint}
                      </div>
                    </div>
                    <div className="segmented" style={{ flexShrink: 0 }}>
                      <button
                        type="button"
                        className={`seg-btn ${yes ? 'active' : ''}`}
                        onClick={() => setAnswers((prev) => ({ ...prev, [item.id]: true }))}
                      >
                        {t.gate.yes}
                      </button>
                      <button
                        type="button"
                        className={`seg-btn ${!yes ? 'active' : ''}`}
                        onClick={() => setAnswers((prev) => ({ ...prev, [item.id]: false }))}
                      >
                        {t.gate.no}
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Calculadora Oficial CVSS 3.1 + OWASP Top 10 / CWE */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
              <div className="row-wrap" style={{ gap: 8 }}>
                <Calculator size={16} color="var(--accent)" />
                <h2 style={{ fontSize: 15.5, fontWeight: 700 }}>
                  Calculadora CVSS 3.1 &amp; OWASP / CWE
                </h2>
              </div>
              <span className={`tag ${cvssCalc.severity} tabular`}>
                CVSS {cvssCalc.scoreText} · {cvssCalc.label}
              </span>
            </div>

            <div className="grid-2" style={{ gap: 10 }}>
              <div className="field">
                <label>Vetor de Ataque (AV)</label>
                <div className="segmented">
                  {(['N', 'A', 'L', 'P'] as const).map((v) => (
                    <button key={v} type="button" className={`seg-btn ${metrics.AV === v ? 'active' : ''}`} onClick={() => setMetric('AV', v)}>
                      {v === 'N' ? 'Rede' : v === 'A' ? 'Adj' : v === 'L' ? 'Local' : 'Físico'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="field">
                <label>Complexidade (AC) &amp; Escopo (S)</label>
                <div className="row-wrap" style={{ gap: 6 }}>
                  <div className="segmented">
                    <button type="button" className={`seg-btn ${metrics.AC === 'L' ? 'active' : ''}`} onClick={() => setMetric('AC', 'L')}>Baixa</button>
                    <button type="button" className={`seg-btn ${metrics.AC === 'H' ? 'active' : ''}`} onClick={() => setMetric('AC', 'H')}>Alta</button>
                  </div>
                  <div className="segmented">
                    <button type="button" className={`seg-btn ${metrics.S === 'U' ? 'active' : ''}`} onClick={() => setMetric('S', 'U')}>Fixo</button>
                    <button type="button" className={`seg-btn ${metrics.S === 'C' ? 'active' : ''}`} onClick={() => setMetric('S', 'C')}>Alterado</button>
                  </div>
                </div>
              </div>
              <div className="field">
                <label>Privilégios (PR)</label>
                <div className="segmented">
                  {(['N', 'L', 'H'] as const).map((v) => (
                    <button key={v} type="button" className={`seg-btn ${metrics.PR === v ? 'active' : ''}`} onClick={() => setMetric('PR', v)}>
                      {v === 'N' ? 'Nenhum' : v === 'L' ? 'Baixo' : 'Alto'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="field">
                <label>Interação do Usuário (UI)</label>
                <div className="segmented">
                  <button type="button" className={`seg-btn ${metrics.UI === 'N' ? 'active' : ''}`} onClick={() => setMetric('UI', 'N')}>Nenhuma</button>
                  <button type="button" className={`seg-btn ${metrics.UI === 'R' ? 'active' : ''}`} onClick={() => setMetric('UI', 'R')}>Requerida</button>
                </div>
              </div>
            </div>

            <div className="grid-3" style={{ gap: 10 }}>
              {([
                ['C', 'Confidencialidade'],
                ['I', 'Integridade'],
                ['A', 'Disponibilidade'],
              ] as const).map(([key, label]) => (
                <div key={key} className="field">
                  <label>{label} ({key})</label>
                  <div className="segmented">
                    {(['N', 'L', 'H'] as const).map((v) => (
                      <button
                        key={v}
                        type="button"
                        className={`seg-btn ${metrics[key] === v ? 'active' : ''}`}
                        onClick={() => setMetric(key, v)}
                      >
                        {v === 'N' ? 'Não' : v === 'L' ? 'Baixo' : 'Alto'}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="code-block" style={{ padding: '8px 11px', fontSize: 11.5 }}>
              {cvssCalc.vector}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className={`tag ${verdict.tone}`}>
                {verdict.code === 'PASS' ? <CheckCircle2 size={13} /> : <ShieldAlert size={13} />}
                {verdict.title}
              </span>
            </div>
            <p style={{ fontSize: 13.5, color: 'var(--ink-soft)' }}>{verdict.desc}</p>
          </div>

          <form className="card" onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 style={{ fontSize: 15.5, fontWeight: 700 }}>
              {t.gate.recordTitle} · {engagement.name}
            </h2>

            <div className="field">
              <label>{t.gate.fieldTitle}</label>
              <input className="input" required value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>

            <div className="field">
              <label>Classificação OWASP Top 10 / CWE</label>
              <select
                className="select"
                value={owaspIdx}
                onChange={(e) => setOwaspIdx(Number(e.target.value))}
              >
                {OWASP_MAPPINGS.map((m, idx) => (
                  <option key={m.owasp} value={idx}>
                    {m.owasp} ({m.cwe})
                  </option>
                ))}
              </select>
            </div>

            <div className="row-wrap">
              <span className={`tag ${cvssCalc.severity}`}>
                Severidade automática: {cvssCalc.label} ({cvssCalc.scoreText})
              </span>
              <span className="tag neutral">{selectedOwasp.cwe}</span>
            </div>

            <div className="field">
              <label>{t.gate.fieldModules}</label>
              <input className="input" value={modules} onChange={(e) => setModules(e.target.value)} />
            </div>
            <div className="field">
              <label>{t.gate.fieldBefore}</label>
              <textarea className="textarea" rows={2} value={beforeSummary} onChange={(e) => setBeforeSummary(e.target.value)} />
            </div>
            <div className="field">
              <label>{t.gate.fieldProof}</label>
              <textarea className="textarea" rows={2} value={beforeProof} onChange={(e) => setBeforeProof(e.target.value)} />
            </div>
            <div className="field">
              <label>{t.gate.fieldAfter}</label>
              <textarea className="textarea" rows={2} value={afterSummary} onChange={(e) => setAfterSummary(e.target.value)} />
            </div>

            <div className="row-wrap" style={{ paddingTop: 4 }}>
              <button type="submit" className="btn primary" disabled={verdict.code === 'KILL'}>
                <PlusCircle size={14} />
                {t.gate.saveBtn}
              </button>
              {savedId && (
                <button type="button" className="btn" onClick={onOpenWorkflowMap}>
                  {t.gate.viewOnMapBtn} ({savedId})
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
