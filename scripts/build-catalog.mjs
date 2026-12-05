/**
 * Extrai automaticamente todas as 85 skills e 16 comandos do clone local
 * de elementalsouls/Claude-BugHunter em dois arquivos otimizados:
 *  - src/data/catalog.index.json   -> índice leve embutido no bundle (~35 kB)
 *  - public/catalog-details.json   -> conteúdo detalhado carregado sob demanda
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const appRoot = path.resolve(__dirname, '..')
const repoRoot = path.resolve(appRoot, '..', 'Claude-BugHunter')
const skillsDir = path.join(repoRoot, 'skills')
const commandsDir = path.join(repoRoot, 'commands')
const outIndexFile = path.join(appRoot, 'src', 'data', 'catalog.index.json')
const outDetailsFile = path.join(appRoot, 'public', 'catalog-details.json')

function parseFrontmatter(raw) {
  const normalized = raw.replace(/\r\n/g, '\n')
  if (!normalized.startsWith('---\n')) {
    return { meta: {}, body: normalized.trim() }
  }
  const end = normalized.indexOf('\n---\n', 4)
  if (end === -1) {
    return { meta: {}, body: normalized.trim() }
  }
  const header = normalized.slice(4, end)
  const body = normalized.slice(end + 5).trim()
  const meta = {}
  for (const line of header.split('\n')) {
    const idx = line.indexOf(':')
    if (idx === -1) continue
    const key = line.slice(0, idx).trim()
    let val = line.slice(idx + 1).trim()
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1)
    }
    meta[key] = val
  }
  return { meta, body }
}

function classifySkill(id) {
  if (['bb-methodology', 'bug-bounty', 'redteam-mindset', 'bb-local-toolkit', 'regression-hunting', 'hunt-dispatch'].includes(id)) {
    return { category: 'methodology', phase: '01-escopo' }
  }
  if (['web2-recon', 'offensive-osint', 'osint-methodology', 'recon-scope-triage', 'supply-chain-attack-recon', 'hunt-source-leak', 'hunt-subdomain', 'hunt-shadow-api'].includes(id)) {
    return { category: 'recon', phase: '02-recon' }
  }
  if (['triage-validation', 'exploit-completion', 'mid-engagement-ir-detection'].includes(id)) {
    return { category: 'validation', phase: '04-validacao' }
  }
  if (['evidence-hygiene'].includes(id)) {
    return { category: 'evidence', phase: '05-evidencias' }
  }
  if (['report-writing', 'bugcrowd-reporting', 'redteam-report-template'].includes(id)) {
    return { category: 'reporting', phase: '06-relatorio' }
  }
  if ([
    'm365-entra-attack', 'okta-attack', 'cloud-iam-deep', 'vmware-vcenter-attack',
    'enterprise-vpn-attack', 'apk-redteam-pipeline', 'ios-redteam-pipeline',
    'hunt-sharepoint', 'hunt-aspnet', 'hunt-ntlm-info', 'hunt-k8s', 'hunt-cicd'
  ].includes(id)) {
    return { category: 'enterprise', phase: '03-auditoria' }
  }
  if (['web3-audit', 'meme-coin-audit', 'hunt-llm-ai', 'hunt-rag-vector', 'hunt-fintech-graphql'].includes(id)) {
    return { category: 'ai_web3', phase: '03-auditoria' }
  }
  if (id === 'security-arsenal') {
    return { category: 'reference', phase: '03-auditoria' }
  }
  return { category: 'web_api', phase: '03-auditoria' }
}

function extractHeadings(body) {
  return body
    .split('\n')
    .filter((l) => /^#{1,3}\s+/.test(l))
    .map((l) => l.replace(/^#{1,3}\s+/, '').trim())
    .slice(0, 6)
}

function buildSkills() {
  const dirs = fs.readdirSync(skillsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort()

  const indexList = []
  const detailsMap = {}

  for (const dir of dirs) {
    const filePath = path.join(skillsDir, dir, 'SKILL.md')
    const raw = fs.readFileSync(filePath, 'utf-8')
    const { meta, body } = parseFrontmatter(raw)
    const { category, phase } = classifySkill(dir)
    const lines = raw.replace(/\r\n/g, '\n').split('\n').length
    const headings = extractHeadings(body)
    const id = meta.name || dir
    const fullDesc = meta.description || headings[0] || `Skill ${dir}`
    const shortDesc = fullDesc.length > 180 ? `${fullDesc.slice(0, 177).trim()}...` : fullDesc

    indexList.push({
      id,
      slug: dir,
      description: shortDesc,
      category,
      phase,
      lines,
      sourcePath: `skills/${dir}/SKILL.md`,
    })

    detailsMap[id] = {
      description: fullDesc,
      headings,
      excerpt: body.slice(0, 3200),
      truncated: body.length > 3200,
    }
  }
  return { indexList, detailsMap }
}

function buildCommands() {
  const files = fs.readdirSync(commandsDir)
    .filter((f) => f.endsWith('.md'))
    .sort()

  const indexList = []
  const detailsMap = {}

  for (const file of files) {
    const id = file.replace(/\.md$/, '')
    const raw = fs.readFileSync(path.join(commandsDir, file), 'utf-8')
    const { meta, body } = parseFrontmatter(raw)
    const firstParagraph = body
      .split('\n')
      .find((l) => l.trim() && !l.startsWith('#') && !l.startsWith('---')) || ''
    const desc = meta.description || firstParagraph.slice(0, 200)

    indexList.push({
      id,
      command: `/${id}`,
      description: desc,
      sourcePath: `commands/${file}`,
    })

    detailsMap[id] = {
      headings: extractHeadings(body),
      excerpt: body.slice(0, 2600),
    }
  }
  return { indexList, detailsMap }
}

const { indexList: skills, detailsMap: skillDetails } = buildSkills()
const { indexList: commands, detailsMap: commandDetails } = buildCommands()

fs.mkdirSync(path.dirname(outIndexFile), { recursive: true })
fs.mkdirSync(path.dirname(outDetailsFile), { recursive: true })

fs.writeFileSync(
  outIndexFile,
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      sourceCommit: '841096d',
      sourceRepo: 'https://github.com/elementalsouls/Claude-BugHunter',
      sourceLicense: 'MIT (code) / CC BY 4.0 (content) — Sachin Sharma / Claude-BugHunter',
      totals: {
        skills: skills.length,
        commands: commands.length,
      },
      skills,
      commands,
    }
  ),
  'utf-8'
)

fs.writeFileSync(
  outDetailsFile,
  JSON.stringify({ skills: skillDetails, commands: commandDetails }),
  'utf-8'
)

const idxSize = (fs.statSync(outIndexFile).size / 1024).toFixed(1)
const detSize = (fs.statSync(outDetailsFile).size / 1024).toFixed(1)
console.log(`OK -> catalog.index.json (${idxSize} kB) | catalog-details.json (${detSize} kB)`)
