import { useEffect, useMemo, useRef, useState } from 'react'
import { Search, X } from 'lucide-react'
import type { Engagement, Locale, SkillIndexItem, TabId, ThemeId } from '../types'
import { LOCALES, THEMES, type Translations } from '../i18n/translations'

interface CommandPaletteProps {
  open: boolean
  onClose: () => void
  t: Translations
  locale: Locale
  engagements: Engagement[]
  skills: SkillIndexItem[]
  onSelectTab: (tab: TabId) => void
  onSelectEngagement: (id: string) => void
  onSelectTheme: (th: ThemeId) => void
  onSelectLocale: (loc: Locale) => void
  onPickSkill: (skillId: string) => void
}

interface PaletteItem {
  id: string
  group: string
  label: string
  hint: string
  run: () => void
}

export function CommandPalette({
  open,
  onClose,
  t,
  locale,
  engagements,
  skills,
  onSelectTab,
  onSelectEngagement,
  onSelectTheme,
  onSelectLocale,
  onPickSkill,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (open) {
      setQuery('')
      window.setTimeout(() => inputRef.current?.focus(), 20)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const items = useMemo<PaletteItem[]>(() => {
    const list: PaletteItem[] = []
    const tabs: TabId[] = ['overview', 'fleet', 'workflow', 'agent', 'catalog', 'researcher', 'gate', 'audit']
    for (const id of tabs) {
      list.push({
        id: `tab-${id}`,
        group: 'Navegação',
        label: t.nav[id].title,
        hint: t.nav[id].hint,
        run: () => onSelectTab(id),
      })
    }
    for (const eng of engagements) {
      list.push({
        id: `eng-${eng.id}`,
        group: 'Alvos',
        label: eng.name,
        hint: `${eng.findings.length} achado(s) · ${eng.stack}`,
        run: () => {
          onSelectEngagement(eng.id)
          onSelectTab('overview')
        },
      })
    }
    for (const th of THEMES) {
      list.push({
        id: `theme-${th.id}`,
        group: 'Tema',
        label: th.labels[locale],
        hint: 'Trocar aparência do painel',
        run: () => onSelectTheme(th.id),
      })
    }
    for (const loc of LOCALES) {
      list.push({
        id: `loc-${loc.id}`,
        group: 'Idioma',
        label: loc.label,
        hint: loc.short,
        run: () => onSelectLocale(loc.id),
      })
    }
    const q = query.trim().toLowerCase()
    if (q.length >= 2) {
      for (const sk of skills) {
        if (sk.id.toLowerCase().includes(q) || sk.description.toLowerCase().includes(q)) {
          list.push({
            id: `skill-${sk.id}`,
            group: 'Skills (85)',
            label: sk.id,
            hint: sk.description.slice(0, 90),
            run: () => {
              onPickSkill(sk.id)
              onSelectTab('researcher')
            },
          })
        }
      }
    }
    if (!q) return list.slice(0, 16)
    return list
      .filter(
        (it) =>
          it.label.toLowerCase().includes(q) ||
          it.hint.toLowerCase().includes(q) ||
          it.group.toLowerCase().includes(q),
      )
      .slice(0, 18)
  }, [
    engagements,
    locale,
    onPickSkill,
    onSelectEngagement,
    onSelectLocale,
    onSelectTab,
    onSelectTheme,
    query,
    skills,
    t,
  ])

  if (!open) return null

  return (
    <div
      className="palette-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Paleta de Comandos"
      onClick={onClose}
    >
      <div className="palette-dialog card" onClick={(e) => e.stopPropagation()}>
        <div className="palette-search">
          <Search size={16} color="var(--muted)" />
          <input
            ref={inputRef}
            className="palette-input"
            placeholder="Ir para tela, trocar alvo, mudar tema/idioma ou buscar skill (ex.: ssrf, idor)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && items[0]) {
                items[0].run()
                onClose()
              }
            }}
          />
          <button type="button" className="btn subtle sm" onClick={onClose} aria-label="Fechar">
            <X size={14} />
          </button>
        </div>

        <div className="palette-list">
          {items.length === 0 ? (
            <div style={{ padding: 18, fontSize: 13, color: 'var(--muted)' }}>
              Nenhum resultado encontrado para "{query}".
            </div>
          ) : (
            items.map((item) => (
              <button
                key={item.id}
                type="button"
                className="palette-row"
                onClick={() => {
                  item.run()
                  onClose()
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--ink)' }}>
                    {item.label}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {item.hint}
                  </div>
                </div>
                <span className="tag neutral">{item.group}</span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
