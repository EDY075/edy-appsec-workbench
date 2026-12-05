import { useEffect, useState } from 'react'
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Lock,
  Scale,
  Server,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react'
import type { AuditEvent, OperatorSession } from '../types'
import type { Translations } from '../i18n/translations'
import { exportAuditAsCsv, exportAuditAsJson, verifyAuditChain } from '../lib/auditAuth'

interface AuditTrailViewProps {
  t: Translations
  session: OperatorSession
  events: AuditEvent[]
  skillsCount: number
  commandsCount: number
  sourceCommit: string
  onLogExport: (format: 'JSON' | 'CSV') => void
}

export function AuditTrailView({
  t,
  session,
  events,
  skillsCount,
  commandsCount,
  sourceCommit,
  onLogExport,
}: AuditTrailViewProps) {
  const [integrity, setIntegrity] = useState<{ valid: boolean; brokenSeq?: number }>({
    valid: true,
  })
  const [checking, setChecking] = useState(false)

  const runCheck = async () => {
    setChecking(true)
    const res = await verifyAuditChain(events)
    setIntegrity(res)
    setChecking(false)
  }

  useEffect(() => {
    runCheck()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events.length])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div className="page-header">
        <div>
          <h1>{t.audit.title}</h1>
          <p>{t.audit.subtitle}</p>
        </div>
        <div className="row-wrap">
          <button type="button" className="btn primary" onClick={runCheck} disabled={checking}>
            <ShieldCheck size={14} />
            {t.audit.verifyBtn}
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              exportAuditAsJson(events, integrity.valid)
              onLogExport('JSON')
            }}
          >
            <Download size={14} />
            {t.audit.exportJsonBtn}
          </button>
          <button
            type="button"
            className="btn subtle"
            onClick={() => {
              exportAuditAsCsv(events)
              onLogExport('CSV')
            }}
          >
            <Download size={14} />
            {t.audit.exportCsvBtn}
          </button>
        </div>
      </div>

      {/* Status da cadeia + resumo */}
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-val accent">{events.length}</div>
          <div className="stat-label">{t.audit.totalEvents}</div>
        </div>
        <div className="stat-card">
          <div className={`stat-val ${integrity.valid ? 'accent' : 'danger'}`} style={{ fontSize: 22 }}>
            {integrity.valid ? 'SHA-256 OK' : `#${integrity.brokenSeq}`}
          </div>
          <div className="stat-label">
            {integrity.valid ? t.audit.chainValid : t.audit.chainTampered}
          </div>
        </div>
        <div className="stat-card">
          <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--ink)' }}>{session.name}</div>
          <div className="stat-label">
            {t.audit.currentOperator} ({t.roles[session.role]})
          </div>
        </div>
        <div className="stat-card">
          <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--ink)' }}>
            {session.mode === 'server' ? t.topbar.serverMode : t.topbar.localDemoMode}
          </div>
          <div className="stat-label">{t.audit.storageMode}</div>
        </div>
      </div>

      {/* Lista de eventos encadeados */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
          <h2 style={{ fontSize: 16, fontWeight: 800 }}>SHA-256 Hash Chain</h2>
          <span className={`tag ${integrity.valid ? 'ok' : 'alta'}`}>
            {integrity.valid ? <CheckCircle2 size={12} /> : <ShieldAlert size={12} />}
            {integrity.valid ? t.audit.chainValid : t.audit.chainTampered}
          </span>
        </div>

        {events.length === 0 ? (
          <p style={{ fontSize: 13.5, color: 'var(--muted)' }}>{t.audit.emptyLog}</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[...events].reverse().map((ev) => (
              <div key={ev.seq} className="audit-event-card">
                <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
                  <div className="row-wrap" style={{ gap: 8 }}>
                    <span className="tag neutral tabular">#{String(ev.seq).padStart(3, '0')}</span>
                    <span className="tag ok">{ev.action}</span>
                    <strong style={{ fontSize: 13 }}>{ev.targetName}</strong>
                  </div>
                  <span className="mono tabular" style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                    {ev.timestamp}
                  </span>
                </div>
                <div style={{ fontSize: 13.5, color: 'var(--ink-soft)' }}>
                  <strong style={{ color: 'var(--ink)' }}>{ev.actorName}</strong> ({ev.actorEmail} ·{' '}
                  {t.roles[ev.actorRole]}) — {ev.summary}
                </div>
                <div className="code-block" style={{ padding: '8px 11px', fontSize: 11 }}>
                  {`ip: ${ev.ip || 'local'} · prev: ${ev.prevHash.slice(0, 14)} · sha256: ${ev.hash}`}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Guia do Servidor Forense Append-Only */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="row-wrap" style={{ gap: 8 }}>
          <Server size={17} color="var(--accent)" />
          <h2 style={{ fontSize: 16, fontWeight: 800 }}>{t.audit.serverGuideTitle}</h2>
        </div>
        <p style={{ fontSize: 13.5, color: 'var(--ink-soft)' }}>{t.audit.serverGuideBody}</p>
        <div className="code-block">
          {`# Terminal 1 — Servidor forense append-only (Node puro, grava IP real em server/data/audit-chain.jsonl)\nnode server/audit-server.mjs\n\n# Terminal 2 — Frontend conectado ao servidor forense\nVITE_AUDIT_SERVER_URL=http://127.0.0.1:4295 npm run dev`}
        </div>
      </div>

      {/* Governança, BYOK e Licenças */}
      <div className="grid-3">
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="row-wrap" style={{ gap: 8 }}>
            <ShieldCheck size={16} color="var(--accent)" />
            <strong style={{ fontSize: 14.5 }}>{t.audit.govTitle}</strong>
          </div>
          <p style={{ fontSize: 13, color: 'var(--ink-soft)' }}>{t.audit.govBody}</p>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="row-wrap" style={{ gap: 8 }}>
            <Lock size={16} color="var(--info)" />
            <strong style={{ fontSize: 14.5 }}>{t.audit.byokTitle}</strong>
          </div>
          <p style={{ fontSize: 13, color: 'var(--ink-soft)' }}>{t.audit.byokBody}</p>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="row-wrap" style={{ gap: 8 }}>
            <Scale size={16} color="var(--warn)" />
            <strong style={{ fontSize: 14.5 }}>{t.audit.licenseTitle}</strong>
          </div>
          <p style={{ fontSize: 13, color: 'var(--ink-soft)' }}>
            {t.audit.licenseBody} ({skillsCount} skills · {commandsCount} cmds · {sourceCommit}).
          </p>
          <div className="row-wrap" style={{ paddingTop: 4 }}>
            <a
              className="btn subtle sm"
              href="https://github.com/elementalsouls/Claude-BugHunter"
              target="_blank"
              rel="noreferrer"
            >
              Claude-BugHunter <ExternalLink size={12} />
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
