import { useEffect, useMemo, useState } from 'react'
import { Check, Copy, Search, Terminal } from 'lucide-react'
import type {
  CommandDetailItem,
  CommandIndexItem,
  SkillCategoryKey,
  SkillDetailItem,
  SkillIndexItem,
} from '../types'
import type { Translations } from '../i18n/translations'

interface CatalogViewProps {
  t: Translations
  skills: SkillIndexItem[]
  commands: CommandIndexItem[]
  selectedSkillIds: string[]
  onToggleSkill: (skillId: string) => void
  onGoToResearcher: () => void
}

interface DetailsBundle {
  skills: Record<string, SkillDetailItem>
  commands: Record<string, CommandDetailItem>
}

let cachedDetails: DetailsBundle | null = null

export function CatalogView({
  t,
  skills,
  commands,
  selectedSkillIds,
  onToggleSkill,
  onGoToResearcher,
}: CatalogViewProps) {
  const [mode, setMode] = useState<'skills' | 'commands'>('skills')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<'all' | SkillCategoryKey>('all')
  const [activeSkillId, setActiveSkillId] = useState<string>(skills[0]?.id ?? '')
  const [activeCmdId, setActiveCmdId] = useState<string>(commands[0]?.id ?? '')
  const [copiedId, setCopiedId] = useState<string>('')
  const [details, setDetails] = useState<DetailsBundle | null>(cachedDetails)

  // Carregamento sob demanda do texto completo (mantém o bundle inicial 70% menor)
  useEffect(() => {
    if (cachedDetails) return
    let alive = true
    fetch(`${import.meta.env.BASE_URL}catalog-details.json`)
      .then((r) => r.json())
      .then((data: DetailsBundle) => {
        cachedDetails = data
        if (alive) setDetails(data)
      })
      .catch(() => {
        // segue apenas com o índice leve
      })
    return () => {
      alive = false
    }
  }, [])

  const categories = useMemo(() => {
    const counts = new Map<SkillCategoryKey, number>()
    for (const s of skills) {
      counts.set(s.category, (counts.get(s.category) ?? 0) + 1)
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1])
  }, [skills])

  const filteredSkills = useMemo(() => {
    const q = query.trim().toLowerCase()
    return skills.filter((s) => {
      if (category !== 'all' && s.category !== category) return false
      if (!q) return true
      return (
        s.id.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        t.categories[s.category].toLowerCase().includes(q)
      )
    })
  }, [skills, query, category, t])

  const filteredCommands = useMemo(() => {
    const q = query.trim().toLowerCase()
    return commands.filter((c) => {
      if (!q) return true
      return c.command.toLowerCase().includes(q) || c.description.toLowerCase().includes(q)
    })
  }, [commands, query])

  const activeSkill =
    filteredSkills.find((s) => s.id === activeSkillId) ?? filteredSkills[0] ?? skills[0]
  const activeCommand =
    filteredCommands.find((c) => c.id === activeCmdId) ?? filteredCommands[0] ?? commands[0]

  const skillDetail = activeSkill && details ? details.skills[activeSkill.id] : null
  const cmdDetail = activeCommand && details ? details.commands[activeCommand.id] : null

  const copySnippet = (id: string, text: string) => {
    navigator.clipboard.writeText(text)
    setCopiedId(id)
    window.setTimeout(() => setCopiedId(''), 1800)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="page-header">
        <div>
          <h1>{t.catalog.title}</h1>
          <p>{t.catalog.subtitle}</p>
        </div>

        <div className="row-wrap">
          <div className="segmented">
            <button
              type="button"
              className={`seg-btn ${mode === 'skills' ? 'active' : ''}`}
              onClick={() => setMode('skills')}
            >
              {t.catalog.skillsTab} ({skills.length})
            </button>
            <button
              type="button"
              className={`seg-btn ${mode === 'commands' ? 'active' : ''}`}
              onClick={() => setMode('commands')}
            >
              <Terminal size={12} style={{ marginRight: 5, verticalAlign: -2 }} />
              {t.catalog.commandsTab} ({commands.length})
            </button>
          </div>
          <button type="button" className="btn primary" onClick={onGoToResearcher}>
            {t.catalog.openResearcher} ({selectedSkillIds.length})
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ position: 'relative' }}>
          <Search
            size={15}
            style={{
              position: 'absolute',
              left: 13,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--muted)',
            }}
          />
          <input
            className="input"
            style={{ paddingLeft: 38 }}
            placeholder={mode === 'skills' ? t.catalog.searchSkills : t.catalog.searchCommands}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        {mode === 'skills' && (
          <div className="row-wrap">
            <button
              type="button"
              className={`btn sm ${category === 'all' ? 'active-chip' : 'subtle'}`}
              onClick={() => setCategory('all')}
            >
              {t.catalog.allCategories} ({skills.length})
            </button>
            {categories.map(([cat, count]) => (
              <button
                key={cat}
                type="button"
                className={`btn sm ${category === cat ? 'active-chip' : 'subtle'}`}
                onClick={() => setCategory(cat)}
              >
                {t.categories[cat]} ({count})
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="catalog-layout">
        {mode === 'skills' ? (
          <>
            <div className="skill-list">
              {filteredSkills.map((skill) => {
                const isViewing = activeSkill?.id === skill.id
                const isPicked = selectedSkillIds.includes(skill.id)
                return (
                  <div
                    key={skill.id}
                    className={`skill-card-row ${isViewing ? 'selected' : ''}`}
                    onClick={() => setActiveSkillId(skill.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') setActiveSkillId(skill.id)
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div className="row-wrap" style={{ gap: 8 }}>
                        <span className="mono" style={{ fontWeight: 700, fontSize: 13.5 }}>
                          {skill.id}
                        </span>
                        <span style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                          {t.categories[skill.category]} · {skill.lines} {t.catalog.linesUnit}
                        </span>
                      </div>
                      <p style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 4 }}>
                        {skill.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      className={`btn sm ${isPicked ? 'active-chip' : 'subtle'}`}
                      style={{ flexShrink: 0 }}
                      onClick={(e) => {
                        e.stopPropagation()
                        onToggleSkill(skill.id)
                      }}
                    >
                      {isPicked ? t.catalog.selectedTag : t.catalog.useBtn}
                    </button>
                  </div>
                )
              })}
            </div>

            {activeSkill && (
              <aside className="card inspector-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
                  <span className="tag ok">{t.categories[activeSkill.category]}</span>
                  <span className="mono" style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                    {activeSkill.phase}
                  </span>
                </div>

                <div>
                  <h2 className="mono" style={{ fontSize: 19, fontWeight: 700 }}>
                    {activeSkill.id}
                  </h2>
                  <p style={{ fontSize: 13.5, color: 'var(--ink-soft)', marginTop: 8 }}>
                    {skillDetail?.description || activeSkill.description}
                  </p>
                </div>

                <div className="row-wrap">
                  <button
                    type="button"
                    className={`btn sm ${selectedSkillIds.includes(activeSkill.id) ? 'active-chip' : 'primary'}`}
                    onClick={() => onToggleSkill(activeSkill.id)}
                  >
                    {selectedSkillIds.includes(activeSkill.id)
                      ? t.catalog.removeBtn
                      : t.catalog.addBtn}
                  </button>
                  <button
                    type="button"
                    className="btn sm"
                    onClick={() =>
                      copySnippet(
                        activeSkill.id,
                        `Use skill \`${activeSkill.id}\` defensively on my authorized repository and validate findings with \`triage-validation\`.`,
                      )
                    }
                  >
                    {copiedId === activeSkill.id ? <Check size={13} /> : <Copy size={13} />}
                    {copiedId === activeSkill.id ? t.catalog.copied : t.catalog.copyCall}
                  </button>
                </div>

                {skillDetail?.headings && skillDetail.headings.length > 0 && (
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)' }}>
                      {t.catalog.headingsLabel}
                    </div>
                    <div className="crumb-row">
                      {skillDetail.headings.map((h) => (
                        <span key={h} className="crumb-chip">
                          {h}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', marginBottom: 6 }}>
                    {t.catalog.previewLabel} ({activeSkill.sourcePath})
                  </div>
                  <div className="code-block scroll">
                    {skillDetail ? skillDetail.excerpt : t.catalog.loadingDetails}
                  </div>
                </div>
              </aside>
            )}
          </>
        ) : (
          <>
            <div className="skill-list">
              {filteredCommands.map((cmd) => {
                const isViewing = activeCommand?.id === cmd.id
                return (
                  <div
                    key={cmd.id}
                    className={`skill-card-row ${isViewing ? 'selected' : ''}`}
                    onClick={() => setActiveCmdId(cmd.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') setActiveCmdId(cmd.id)
                    }}
                  >
                    <div>
                      <div className="mono" style={{ fontWeight: 700, color: 'var(--accent)' }}>
                        {cmd.command}
                      </div>
                      <p style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 4 }}>
                        {cmd.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btn sm subtle"
                      onClick={(e) => {
                        e.stopPropagation()
                        copySnippet(cmd.id, cmd.command)
                      }}
                    >
                      {copiedId === cmd.id ? t.catalog.copied : t.catalog.copyCall}
                    </button>
                  </div>
                )
              })}
            </div>

            {activeCommand && (
              <aside className="card inspector-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <span className="tag ok">{t.catalog.commandsTab}</span>
                <h2 className="mono" style={{ fontSize: 21, color: 'var(--accent)' }}>
                  {activeCommand.command}
                </h2>
                <p style={{ fontSize: 13.5, color: 'var(--ink-soft)' }}>{activeCommand.description}</p>
                <div className="code-block scroll">
                  {cmdDetail ? cmdDetail.excerpt : t.catalog.loadingDetails}
                </div>
              </aside>
            )}
          </>
        )}
      </div>
    </div>
  )
}
