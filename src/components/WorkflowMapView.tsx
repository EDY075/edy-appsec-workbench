import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Bug,
  Compass,
  Flag,
  FlaskConical,
  Layers,
  Lightbulb,
  List,
  Maximize2,
  Minimize2,
  Network,
  PanelRight,
  Play,
  Plus,
  RotateCcw,
  Search,
  Target,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import type { Engagement, SkillIndexItem } from '../types'
import type { Translations } from '../i18n/translations'
import {
  buildWorkflowGraph,
  computeLineage,
  computeTopDownLayout,
  type CustomFlowItem,
  type FlowEdgeRel,
  type FlowNode,
  type FlowNodeKind,
} from '../lib/workflowGraph'

interface WorkflowMapViewProps {
  t: Translations
  engagement: Engagement
  selectedSkills: SkillIndexItem[]
  customItems: CustomFlowItem[]
  onAddCustomItem: (item: CustomFlowItem) => void
  onSelectSkillForResearch: (skillId: string) => void
  onNavigateTab: (tab: 'researcher' | 'gate' | 'catalog' | 'overview') => void
}

const KIND_ICON = {
  begin: Flag,
  goal: Target,
  hint: Lightbulb,
  intent: Compass,
  fact: FlaskConical,
  finding: Bug,
  digest: Layers,
}

const KIND_STYLE: Record<FlowNodeKind, { color: string; bg: string; border: string }> = {
  begin: { color: 'var(--ink)', bg: 'var(--recessed)', border: 'var(--line-strong)' },
  goal: { color: 'var(--accent)', bg: 'var(--accent-soft)', border: 'var(--accent-line)' },
  hint: { color: 'var(--violet)', bg: 'var(--violet-soft)', border: 'var(--violet-line)' },
  intent: { color: 'var(--info)', bg: 'var(--info-soft)', border: 'var(--info-line)' },
  fact: { color: 'var(--warn)', bg: 'var(--warn-soft)', border: 'var(--warn-line)' },
  finding: { color: 'var(--danger)', bg: 'var(--danger-soft)', border: 'var(--danger-line)' },
  digest: { color: 'var(--accent)', bg: 'var(--accent-soft)', border: 'var(--accent-line)' },
}

const REL_COLOR: Record<FlowEdgeRel, string> = {
  spawns: 'var(--accent)',
  derived_from: 'var(--info)',
  yields: 'var(--warn)',
  proves: 'var(--danger)',
  fixes: 'var(--accent)',
}

export function WorkflowMapView({
  t,
  engagement,
  selectedSkills,
  customItems,
  onAddCustomItem,
  onSelectSkillForResearch,
  onNavigateTab,
}: WorkflowMapViewProps) {
  const { nodes, edges } = useMemo(
    () => buildWorkflowGraph(engagement, selectedSkills, customItems),
    [engagement, selectedSkills, customItems],
  )

  const viewportRef = useRef<HTMLDivElement | null>(null)
  const dragState = useRef<{ active: boolean; x: number; y: number; sl: number; st: number }>({
    active: false,
    x: 0,
    y: 0,
    sl: 0,
    st: 0,
  })

  const [selectedNodeId, setSelectedNodeId] = useState<string>('n-begin')
  const [zoom, setZoom] = useState<number>(0.85)
  const [activeMaxTier, setActiveMaxTier] = useState<number>(6)
  const [isPlaying, setIsPlaying] = useState<boolean>(false)
  const [isFullscreen, setIsFullscreen] = useState<boolean>(
    () => new URLSearchParams(window.location.search).get('fs') === '1',
  )
  const [showInspector, setShowInspector] = useState<boolean>(true)
  const [viewMode, setViewMode] = useState<'graph' | 'steps'>('graph')
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [isDragging, setIsDragging] = useState<boolean>(false)
  const [showAddForm, setShowAddForm] = useState<boolean>(false)

  // Novo nó manual
  const [newKind, setNewKind] = useState<'hint' | 'fact'>('hint')
  const [newTitle, setNewTitle] = useState('')
  const [newDetails, setNewDetails] = useState('')
  const [newSkillId, setNewSkillId] = useState('')
  const [newParentId, setNewParentId] = useState('')

  useEffect(() => {
    if (!nodes.some((n) => n.id === selectedNodeId)) {
      setSelectedNodeId(nodes[0]?.id ?? 'n-begin')
    }
  }, [nodes, selectedNodeId])

  // Sair de tela cheia com ESC
  useEffect(() => {
    if (!isFullscreen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isFullscreen])

  // Animação passo a passo
  useEffect(() => {
    if (!isPlaying) return
    if (activeMaxTier >= 6) {
      setIsPlaying(false)
      return
    }
    const timer = window.setTimeout(() => {
      setActiveMaxTier((prev) => Math.min(6, prev + 1))
    }, 800)
    return () => window.clearTimeout(timer)
  }, [isPlaying, activeMaxTier])

  const visibleNodes = useMemo(
    () => nodes.filter((n) => n.tier <= activeMaxTier),
    [nodes, activeMaxTier],
  )
  const visibleNodeIds = useMemo(() => new Set(visibleNodes.map((n) => n.id)), [visibleNodes])
  const visibleEdges = useMemo(
    () => edges.filter((e) => visibleNodeIds.has(e.src) && visibleNodeIds.has(e.dst)),
    [edges, visibleNodeIds],
  )

  const layout = useMemo(() => computeTopDownLayout(visibleNodes), [visibleNodes])
  const posById = useMemo(
    () => new Map(layout.positioned.map((p) => [p.node.id, p])),
    [layout.positioned],
  )

  const fitCanvas = () => {
    const vp = viewportRef.current
    if (!vp) return
    const availW = Math.max(360, vp.clientWidth - 28)
    const fitZ = Math.min(1.05, Math.max(0.58, Number((availW / layout.width).toFixed(2))))
    setZoom(fitZ)
    window.requestAnimationFrame(() => {
      if (!viewportRef.current) return
      const scaledW = layout.width * fitZ
      viewportRef.current.scrollLeft = Math.max(0, (scaledW - viewportRef.current.clientWidth) / 2)
    })
  }

  useEffect(() => {
    if (viewMode === 'graph') {
      const id = window.requestAnimationFrame(fitCanvas)
      return () => window.cancelAnimationFrame(id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engagement.id, layout.width, isFullscreen, showInspector, viewMode])

  const selectedNode: FlowNode | undefined = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) ?? nodes[0],
    [nodes, selectedNodeId],
  )

  const lineage = useMemo(() => {
    if (!selectedNode) return { nodes: new Set<string>(), edges: new Set<string>() }
    return computeLineage(selectedNode.id, visibleEdges)
  }, [selectedNode, visibleEdges])

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return null
    return new Set(
      visibleNodes
        .filter(
          (n) =>
            n.title.toLowerCase().includes(q) ||
            n.subtitle.toLowerCase().includes(q) ||
            n.details.toLowerCase().includes(q) ||
            (n.skillIds ?? []).some((s) => s.toLowerCase().includes(q)),
        )
        .map((n) => n.id),
    )
  }, [visibleNodes, searchQuery])

  const upstreamNodes = useMemo(() => {
    if (!selectedNode) return []
    const ids = visibleEdges.filter((e) => e.dst === selectedNode.id).map((e) => e.src)
    return nodes.filter((n) => ids.includes(n.id))
  }, [selectedNode, visibleEdges, nodes])

  const downstreamNodes = useMemo(() => {
    if (!selectedNode) return []
    const ids = visibleEdges.filter((e) => e.src === selectedNode.id).map((e) => e.dst)
    return nodes.filter((n) => ids.includes(n.id))
  }, [selectedNode, visibleEdges, nodes])

  const candidateParents = useMemo(() => {
    const targetTier = newKind === 'hint' ? 1 : 3
    const exact = nodes.filter((n) => n.tier === targetTier)
    return exact.length > 0 ? exact : nodes.filter((n) => n.tier <= targetTier)
  }, [nodes, newKind])

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return
    const vp = viewportRef.current
    if (!vp) return
    dragState.current = {
      active: true,
      x: e.clientX,
      y: e.clientY,
      sl: vp.scrollLeft,
      st: vp.scrollTop,
    }
    setIsDragging(true)
  }

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!dragState.current.active || !viewportRef.current) return
    viewportRef.current.scrollLeft = dragState.current.sl - (e.clientX - dragState.current.x)
    viewportRef.current.scrollTop = dragState.current.st - (e.clientY - dragState.current.y)
  }

  const stopDrag = () => {
    dragState.current.active = false
    setIsDragging(false)
  }

  const handleSubmitNode = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTitle.trim()) return
    const parent = newParentId || candidateParents[0]?.id || 'n-begin'
    const id = `n-custom-${Date.now()}`
    onAddCustomItem({
      id,
      kind: newKind,
      title: newTitle.trim(),
      details: newDetails.trim() || newTitle.trim(),
      parentId: parent,
      skillId: newSkillId.trim() || undefined,
    })
    setSelectedNodeId(id)
    setActiveMaxTier(6)
    setNewTitle('')
    setNewDetails('')
    setNewSkillId('')
    setShowAddForm(false)
  }

  const tiersRendered = useMemo(
    () => [...layout.tierY.entries()].sort((a, b) => a[0] - b[0]),
    [layout.tierY],
  )

  const groupedForSteps = useMemo(() => {
    const map = new Map<number, FlowNode[]>()
    for (const n of visibleNodes) {
      if (searchMatches && !searchMatches.has(n.id)) continue
      const arr = map.get(n.tier) ?? []
      arr.push(n)
      map.set(n.tier, arr)
    }
    return [...map.entries()].sort((a, b) => a[0] - b[0])
  }, [visibleNodes, searchMatches])

  return (
    <div className={`flow-shell ${isFullscreen ? 'fullscreen' : ''}`}>
      {!isFullscreen && (
        <div className="page-header">
          <div>
            <h1>{t.workflow.title}</h1>
            <p>{t.workflow.subtitle}</p>
          </div>

          <div className="row-wrap">
            <button
              type="button"
              className="btn primary"
              onClick={() => setIsFullscreen(true)}
            >
              <Maximize2 size={14} />
              {t.workflow.fullscreenOpen}
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => {
                setActiveMaxTier(0)
                setIsPlaying(true)
              }}
            >
              <Play size={14} />
              {isPlaying ? t.workflow.replayingBtn : t.workflow.replayBtn}
            </button>
            <button
              type="button"
              className="btn subtle"
              onClick={() => setShowAddForm((prev) => !prev)}
            >
              <Plus size={14} />
              {t.workflow.addNodeBtn}
            </button>
          </div>
        </div>
      )}

      {/* Barra de controles principal (também usada no topo do modo Tela Cheia) */}
      <div className="flow-toolbar">
        <div className="row-wrap">
          {isFullscreen && (
            <button
              type="button"
              className="btn primary sm"
              onClick={() => setIsFullscreen(false)}
            >
              <Minimize2 size={14} />
              {t.workflow.fullscreenExit}
            </button>
          )}

          <div className="segmented" role="group">
            <button
              type="button"
              className={`seg-btn ${viewMode === 'graph' ? 'active' : ''}`}
              onClick={() => setViewMode('graph')}
            >
              <Network size={13} style={{ marginRight: 5, verticalAlign: -2 }} />
              {t.workflow.modeGraph}
            </button>
            <button
              type="button"
              className={`seg-btn ${viewMode === 'steps' ? 'active' : ''}`}
              onClick={() => setViewMode('steps')}
            >
              <List size={13} style={{ marginRight: 5, verticalAlign: -2 }} />
              {t.workflow.modeSteps}
            </button>
          </div>

          <div style={{ position: 'relative', width: 230 }}>
            <Search
              size={14}
              style={{
                position: 'absolute',
                left: 10,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--muted)',
              }}
            />
            <input
              className="input"
              style={{ padding: '6px 10px 6px 32px', fontSize: 12.5 }}
              placeholder={t.workflow.searchPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <div className="row-wrap">
          {viewMode === 'graph' && (
            <>
              <button
                type="button"
                className="btn subtle sm"
                onClick={() => setZoom((z) => Math.max(0.55, Number((z - 0.1).toFixed(2))))}
                aria-label="Zoom out"
              >
                <ZoomOut size={14} />
              </button>
              <span className="mono tabular" style={{ fontSize: 12, color: 'var(--muted)', minWidth: 42, textAlign: 'center' }}>
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                className="btn subtle sm"
                onClick={() => setZoom((z) => Math.min(1.35, Number((z + 0.1).toFixed(2))))}
                aria-label="Zoom in"
              >
                <ZoomIn size={14} />
              </button>
              <button type="button" className="btn subtle sm" onClick={fitCanvas}>
                {t.workflow.fitBtn}
              </button>
            </>
          )}

          <button
            type="button"
            className="btn subtle sm"
            onClick={() => {
              setIsPlaying(false)
              setActiveMaxTier(6)
            }}
          >
            <RotateCcw size={13} />
            {t.workflow.showAllBtn}
          </button>

          <button
            type="button"
            className={`btn sm ${showInspector ? 'active-chip' : 'subtle'}`}
            onClick={() => setShowInspector((s) => !s)}
          >
            <PanelRight size={14} />
            {t.workflow.toggleInspector}
          </button>
        </div>
      </div>

      {/* Formulário de novo nó */}
      {showAddForm && !isFullscreen && (
        <form className="card" onSubmit={handleSubmitNode} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: 15 }}>{t.workflow.addFormTitle}</strong>
            <button type="button" className="btn subtle sm" onClick={() => setShowAddForm(false)}>
              {t.overview.cancelBtn}
            </button>
          </div>
          <div className="grid-3">
            <div className="field">
              <label>{t.workflow.addKindLabel}</label>
              <select
                className="select"
                value={newKind}
                onChange={(e) => {
                  setNewKind(e.target.value as 'hint' | 'fact')
                  setNewParentId('')
                }}
              >
                <option value="hint">{t.workflow.addKindHint}</option>
                <option value="fact">{t.workflow.addKindFact}</option>
              </select>
            </div>
            <div className="field">
              <label>{t.workflow.addParentLabel}</label>
              <select
                className="select"
                value={newParentId || candidateParents[0]?.id || ''}
                onChange={(e) => setNewParentId(e.target.value)}
              >
                {candidateParents.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>{t.workflow.addSkillLabel}</label>
              <input
                className="input"
                placeholder="hunt-ssrf, hunt-idor"
                value={newSkillId}
                onChange={(e) => setNewSkillId(e.target.value)}
              />
            </div>
          </div>
          <div className="grid-2">
            <div className="field">
              <label>{t.workflow.addTitleLabel}</label>
              <input
                className="input"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
              />
            </div>
            <div className="field">
              <label>{t.workflow.addDetailsLabel}</label>
              <input
                className="input"
                value={newDetails}
                onChange={(e) => setNewDetails(e.target.value)}
              />
            </div>
          </div>
          <div>
            <button type="submit" className="btn primary">
              {t.workflow.addSubmit}
            </button>
          </div>
        </form>
      )}

      {/* Corpo principal: Canvas/Etapas + Inspetor recolhível */}
      <div className={`flow-body ${showInspector ? '' : 'no-inspector'}`}>
        {viewMode === 'graph' ? (
          <div className="canvas-frame">
            <div className="canvas-subbar">
              <div className="tier-strip">
                {t.workflow.tiers.map((label, idx) => (
                  <button
                    key={label}
                    type="button"
                    className={`tier-pill ${idx <= activeMaxTier ? 'active' : ''}`}
                    onClick={() => {
                      setIsPlaying(false)
                      setActiveMaxTier(idx)
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div
              ref={viewportRef}
              className={`canvas-viewport ${isDragging ? 'dragging' : ''}`}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={stopDrag}
              onMouseLeave={stopDrag}
            >
              <div
                style={{
                  width: Math.ceil(layout.width * zoom),
                  height: Math.ceil(layout.height * zoom),
                  margin: '0 auto',
                  position: 'relative',
                }}
              >
                <div
                  className="canvas-stage"
                  style={{
                    width: layout.width,
                    height: layout.height,
                    transform: `scale(${zoom})`,
                  }}
                >
                  {tiersRendered.map(([tier, y]) => (
                    <div key={tier} className="tier-divider" style={{ top: y - 24 }}>
                      <span className="tier-divider-label">{t.workflow.tiers[tier] ?? `0${tier + 1}`}</span>
                    </div>
                  ))}

                  <svg className="canvas-svg" width={layout.width} height={layout.height}>
                    {visibleEdges.map((edge) => {
                      const src = posById.get(edge.src)
                      const dst = posById.get(edge.dst)
                      if (!src || !dst) return null

                      const x1 = src.x + src.width / 2
                      const y1 = src.y + src.height
                      const x2 = dst.x + dst.width / 2
                      const y2 = dst.y
                      const midY = y1 + (y2 - y1) * 0.52
                      const d = `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`

                      const inLineage = lineage.edges.has(edge.id)
                      const color = REL_COLOR[edge.rel]

                      return (
                        <g key={edge.id}>
                          <path
                            d={d}
                            fill="none"
                            stroke={color}
                            strokeWidth={inLineage ? 2.4 : 1.4}
                            strokeOpacity={inLineage ? 0.92 : 0.22}
                            className={edge.animated || inLineage ? 'edge-flow' : undefined}
                          />
                          <circle
                            cx={x2}
                            cy={y2}
                            r={inLineage ? 3.5 : 2.2}
                            fill={color}
                            fillOpacity={inLineage ? 0.95 : 0.35}
                          />
                        </g>
                      )
                    })}
                  </svg>

                  {layout.positioned.map(({ node, x, y, width, height }) => {
                    const st = KIND_STYLE[node.kind]
                    const Icon = KIND_ICON[node.kind]
                    const isSelected = selectedNode?.id === node.id
                    const matchesSearch = searchMatches ? searchMatches.has(node.id) : true
                    const isHighlighted = searchMatches
                      ? matchesSearch
                      : lineage.nodes.has(node.id)

                    return (
                      <button
                        key={node.id}
                        type="button"
                        className={`node-card ${isSelected ? 'selected' : ''} ${
                          isHighlighted ? '' : 'dimmed'
                        }`}
                        style={{
                          left: x,
                          top: y,
                          width,
                          height,
                          borderColor: isSelected ? st.color : isHighlighted ? st.border : undefined,
                        }}
                        onClick={() => {
                          setSelectedNodeId(node.id)
                          if (!showInspector) setShowInspector(true)
                        }}
                      >
                        <div className="node-head">
                          <span
                            className="node-kind"
                            style={{
                              background: st.bg,
                              color: st.color,
                              border: `1px solid ${st.border}`,
                            }}
                          >
                            <Icon size={11} />
                            {t.workflow.kinds[node.kind]}
                          </span>
                          <span className="node-state">
                            {node.severity ? node.severity.toUpperCase() : node.status}
                          </span>
                        </div>
                        <div className="node-title">{node.title}</div>
                        <div className="node-sub">{node.subtitle}</div>
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            <div className="canvas-footer">
              <span>{t.workflow.panHint}</span>
              <span className="mono tabular">
                {visibleNodes.length} nós · {visibleEdges.length} conexões
              </span>
            </div>
          </div>
        ) : (
          /* Modo alternativo: Leitura em Etapas (100% legível em qualquer tela sem zoom) */
          <div className="steps-timeline">
            {groupedForSteps.map(([tier, tierNodes]) => (
              <div key={tier} className="step-stage-block">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: 15 }}>{t.workflow.tiers[tier]}</strong>
                  <span className="tag neutral tabular">{tierNodes.length}</span>
                </div>
                <div className="step-cards-grid">
                  {tierNodes.map((node) => {
                    const st = KIND_STYLE[node.kind]
                    const Icon = KIND_ICON[node.kind]
                    const isSelected = selectedNode?.id === node.id
                    return (
                      <button
                        key={node.id}
                        type="button"
                        className={`step-mini-card ${isSelected ? 'selected' : ''}`}
                        onClick={() => {
                          setSelectedNodeId(node.id)
                          setShowInspector(true)
                        }}
                      >
                        <div className="node-head">
                          <span
                            className="node-kind"
                            style={{
                              background: st.bg,
                              color: st.color,
                              border: `1px solid ${st.border}`,
                            }}
                          >
                            <Icon size={11} />
                            {t.workflow.kinds[node.kind]}
                          </span>
                          {node.severity && (
                            <span className={`tag ${node.severity}`}>{node.severity}</span>
                          )}
                        </div>
                        <div style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--ink)' }}>
                          {node.title}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--muted)' }}>{node.subtitle}</div>
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Inspetor Lateral Recolhível */}
        {showInspector && (
          <aside className="card inspector-card">
            {selectedNode ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span
                    className="node-kind"
                    style={{
                      background: KIND_STYLE[selectedNode.kind].bg,
                      color: KIND_STYLE[selectedNode.kind].color,
                      border: `1px solid ${KIND_STYLE[selectedNode.kind].border}`,
                    }}
                  >
                    {t.workflow.tiers[selectedNode.tier]}
                  </span>
                  {selectedNode.severity && (
                    <span className={`tag ${selectedNode.severity}`}>{selectedNode.severity}</span>
                  )}
                </div>

                <div>
                  <h2 style={{ fontSize: 18, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.25 }}>
                    {selectedNode.title}
                  </h2>
                  <p style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 4 }}>
                    {selectedNode.subtitle}
                  </p>
                </div>

                <p style={{ fontSize: 13.5, color: 'var(--ink-soft)', whiteSpace: 'pre-line' }}>
                  {selectedNode.details}
                </p>

                {selectedNode.modules && selectedNode.modules.length > 0 && (
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)' }}>
                      {t.workflow.modulesLabel}
                    </div>
                    <div className="crumb-row">
                      {selectedNode.modules.map((m) => (
                        <span key={m} className="crumb-chip">
                          {m}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {selectedNode.evidence && (
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--danger)', marginBottom: 6 }}>
                      {t.workflow.beforeEvidence}
                    </div>
                    <div className="code-block danger">{selectedNode.evidence}</div>
                  </div>
                )}

                {selectedNode.remediation && (
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent)', marginBottom: 6 }}>
                      {t.workflow.afterRemediation}
                    </div>
                    <div className="code-block">{selectedNode.remediation}</div>
                  </div>
                )}

                {selectedNode.skillIds && selectedNode.skillIds.length > 0 && (
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)' }}>
                      {t.workflow.skillsStep}
                    </div>
                    <div className="crumb-row">
                      {selectedNode.skillIds.map((sid) => (
                        <button
                          key={sid}
                          type="button"
                          className="crumb-chip"
                          onClick={() => {
                            onSelectSkillForResearch(sid)
                            setIsFullscreen(false)
                            onNavigateTab('researcher')
                          }}
                        >
                          {sid}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div style={{ borderTop: '1px solid var(--line)', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)' }}>
                      {t.workflow.upstreamLabel}
                    </div>
                    {upstreamNodes.length > 0 ? (
                      <div className="crumb-row">
                        {upstreamNodes.map((u) => (
                          <button
                            key={u.id}
                            type="button"
                            className="crumb-chip"
                            onClick={() => setSelectedNodeId(u.id)}
                          >
                            {u.title}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 3 }}>
                        {t.workflow.rootNodeNote}
                      </div>
                    )}
                  </div>

                  <div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)' }}>
                      {t.workflow.downstreamLabel}
                    </div>
                    {downstreamNodes.length > 0 ? (
                      <div className="crumb-row">
                        {downstreamNodes.map((d) => (
                          <button
                            key={d.id}
                            type="button"
                            className="crumb-chip"
                            onClick={() => setSelectedNodeId(d.id)}
                          >
                            {d.title}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 3 }}>
                        {t.workflow.leafNodeNote}
                      </div>
                    )}
                  </div>
                </div>

                <div className="row-wrap" style={{ paddingTop: 4 }}>
                  <button
                    type="button"
                    className="btn primary sm"
                    onClick={() => {
                      setIsFullscreen(false)
                      onNavigateTab('researcher')
                    }}
                  >
                    {t.workflow.openResearcher}
                  </button>
                  <button
                    type="button"
                    className="btn sm"
                    onClick={() => {
                      setIsFullscreen(false)
                      onNavigateTab('gate')
                    }}
                  >
                    {t.workflow.openGate}
                  </button>
                </div>
              </div>
            ) : (
              <p style={{ fontSize: 13, color: 'var(--muted)' }}>{t.workflow.inspectorEmpty}</p>
            )}
          </aside>
        )}
      </div>
    </div>
  )
}
