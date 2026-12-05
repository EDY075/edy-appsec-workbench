import { useState } from 'react'
import { CheckCircle2, Lock, ShieldCheck } from 'lucide-react'
import type { Locale, OperatorRole, ThemeId } from '../types'
import { LOCALES, THEMES, type Translations } from '../i18n/translations'

interface LoginViewProps {
  t: Translations
  locale: Locale
  theme: ThemeId
  serverOnline: boolean
  onChangeLocale: (l: Locale) => void
  onChangeTheme: (th: ThemeId) => void
  onSubmit: (data: {
    name: string
    email: string
    password: string
    role: OperatorRole
    consentAccepted: boolean
  }) => Promise<void>
}

export function LoginView({
  t,
  locale,
  theme,
  serverOnline,
  onChangeLocale,
  onChangeTheme,
  onSubmit,
}: LoginViewProps) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<OperatorRole>('admin')
  const [consent, setConsent] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!name.trim() || !email.trim()) {
      setError(t.login.errorMissing)
      return
    }
    if (password.length < 6) {
      setError(t.login.errorPassword)
      return
    }
    if (!consent) {
      setError(t.login.errorConsent)
      return
    }
    setSubmitting(true)
    try {
      await onSubmit({
        name: name.trim(),
        email: email.trim(),
        password,
        role,
        consentAccepted: consent,
      })
    } catch (err) {
      if (err instanceof Error && err.message === 'INVALID_PASSWORD') {
        setError(t.login.errorPassword)
      } else {
        setError(err instanceof Error ? err.message : t.login.errorMissing)
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="login-shell">
      <header className="login-topbar">
        <div className="brand-mark">
          <div className="brand-emblem">EA</div>
          <span className="brand-name">{t.appName}</span>
        </div>

        <div className="row-wrap">
          <div className="segmented" role="group" aria-label={t.topbar.language}>
            {LOCALES.map((loc) => (
              <button
                key={loc.id}
                type="button"
                className={`seg-btn ${locale === loc.id ? 'active' : ''}`}
                onClick={() => onChangeLocale(loc.id)}
                title={loc.label}
              >
                {loc.short}
              </button>
            ))}
          </div>

          <div className="theme-picker" role="group" aria-label={t.topbar.theme}>
            {THEMES.map((th) => (
              <button
                key={th.id}
                type="button"
                className={`theme-dot-btn ${theme === th.id ? 'active' : ''}`}
                style={{ background: th.swatchBg }}
                onClick={() => onChangeTheme(th.id)}
                title={th.labels[locale]}
                aria-label={th.labels[locale]}
              >
                <span className="theme-dot-inner" style={{ background: th.swatchAccent }} />
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="login-main">
        <form className="card" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <h1 style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-0.025em', lineHeight: 1.15 }}>
              {t.login.title}
            </h1>
            <p style={{ marginTop: 8, fontSize: 13.5, color: 'var(--muted)' }}>{t.login.subtitle}</p>
          </div>

          <div className="card-recessed" style={{ fontSize: 12.5, color: 'var(--ink-soft)', display: 'flex', gap: 9, alignItems: 'flex-start' }}>
            <ShieldCheck size={16} style={{ color: 'var(--accent)', flexShrink: 0, marginTop: 2 }} />
            <span>{serverOnline ? t.login.serverDetected : t.login.localNotice}</span>
          </div>

          <div className="field">
            <label htmlFor="op-name">{t.login.nameLabel}</label>
            <input
              id="op-name"
              className="input"
              required
              placeholder={t.login.namePlaceholder}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="grid-2">
            <div className="field">
              <label htmlFor="op-email">{t.login.emailLabel}</label>
              <input
                id="op-email"
                type="email"
                className="input"
                required
                placeholder={t.login.emailPlaceholder}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="op-role">{t.login.roleLabel}</label>
              <select
                id="op-role"
                className="select"
                value={role}
                onChange={(e) => setRole(e.target.value as OperatorRole)}
              >
                <option value="admin">{t.roles.admin}</option>
                <option value="auditor">{t.roles.auditor}</option>
                <option value="viewer">{t.roles.viewer}</option>
              </select>
            </div>
          </div>

          <div className="field">
            <label htmlFor="op-pass">{t.login.passwordLabel}</label>
            <input
              id="op-pass"
              type="password"
              className="input"
              required
              minLength={6}
              placeholder={t.login.passwordPlaceholder}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <label className="consent-box">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
            />
            <span>
              <strong style={{ color: 'var(--ink)', display: 'block', marginBottom: 3 }}>
                {t.login.consentTitle}
              </strong>
              {t.login.consentBody}
            </span>
          </label>

          {error && (
            <div className="code-block danger" style={{ fontSize: 12.5 }}>
              {error}
            </div>
          )}

          <button type="submit" className="btn primary" disabled={submitting} style={{ padding: '12px 16px' }}>
            <Lock size={15} />
            {t.login.submit}
          </button>
        </form>

        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <h2 style={{ fontSize: 20, fontWeight: 800, letterSpacing: '-0.02em' }}>
            {t.login.chainCardTitle}
          </h2>
          <p style={{ fontSize: 13.5, color: 'var(--muted)' }}>{t.login.chainCardBody}</p>

          <ul className="check-list">
            {t.login.chainBullets.map((item) => (
              <li key={item}>
                <CheckCircle2 size={16} style={{ color: 'var(--accent)', flexShrink: 0, marginTop: 2 }} />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="code-block" style={{ fontSize: 11.5 }}>
            {`#001 AUTH_LOGIN · prev: GENESIS\nsha256(seq | utc | actor | action | target | prevHash)\n\n#002 TARGET_AUTHORIZED · prev: #001.hash\n#003 LLM_RESEARCH_RUN  · prev: #002.hash`}
          </div>
        </section>
      </main>
    </div>
  )
}
