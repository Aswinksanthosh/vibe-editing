#!/usr/bin/env node
// Builds ONE self-contained HTML page (a project board) from the private projects.md list.
// Plain Node, no packages.
//
//   node board/build-board.mjs --projects <projects.md> [--repos <folder>] [--owner <github-user>] [--out <file>]
//
//   --projects  the private list kept in your vault (a table with a "Project" column)
//   --repos     a folder holding one clone per project (<folder>/<repo>/context.md), for "lately" and "next" lines
//   --owner     adds a GitHub link to each card
//   --out       where to write the page (default: board/out/board.html, which git ignores)
//
// The page can hold private notes: serve it only over your private network, never publish it.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

export const LANES = ['Idea', 'Building', 'Working', 'Parked']

// The earliest matching word in the status text decides the column.
// A status can also start with a tag such as "[building]" to choose it by hand.
const LANE_WORDS = [
  ['Parked', /archive|superseded|\bold\b|replaced|paused|parked/],
  ['Idea', /\bidea\b|planned|to be created|not started|waiting/],
  ['Building', /first version|prototype|experiment|\bv0\.|untested|not verified|in progress|building|draft/],
  ['Working', /working|\blive\b|\bactive\b|in use|finished|\bdone\b|\bused\b/],
]

export function laneFor(status) {
  const s = String(status || '').toLowerCase().trim()
  const tag = s.match(/^\[(idea|building|working|parked)\]/)
  if (tag) return tag[1][0].toUpperCase() + tag[1].slice(1)
  let best = null
  for (const [lane, re] of LANE_WORDS) {
    const m = re.exec(s)
    if (m && (best === null || m.index < best.index)) best = { lane, index: m.index }
  }
  return best ? best.lane : 'Unsorted'
}

function cells(line) {
  let t = line.trim()
  if (t.startsWith('|')) t = t.slice(1)
  if (t.endsWith('|')) t = t.slice(0, -1)
  return t.split('|').map((c) => c.trim())
}

// Reads the first markdown table into a list of rows keyed by the lower-case header names.
export function parseTable(md) {
  const lines = String(md).split(/\r?\n/)
  const start = lines.findIndex((l, i) => l.trim().startsWith('|') && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1] || ''))
  if (start < 0) return []
  const head = cells(lines[start]).map((h) => h.toLowerCase())
  const rows = []
  for (let i = start + 2; i < lines.length && lines[i].trim().startsWith('|'); i++) {
    const c = cells(lines[i])
    const row = {}
    head.forEach((h, k) => { row[h] = (c[k] || '').replace(/`/g, '') })
    if (row.project) rows.push(row)
  }
  return rows
}

function tidy(text) {
  const t = text.replace(/\*\*|__|`/g, '').trim()
  return t.length > 140 ? `${t.slice(0, 137)}...` : t
}

// The first few bullet lines under a heading that matches headingRe.
export function bulletsUnder(md, headingRe, max = 4) {
  const out = []
  let on = false
  for (const line of String(md).split(/\r?\n/)) {
    const h = line.match(/^#{1,6}\s+(.*)$/)
    if (h) {
      on = headingRe.test(h[1])
      continue
    }
    if (!on) continue
    const b = line.match(/^\s*(?:[-*]|\d+[.)])\s+(.*\S)\s*$/)
    if (b) {
      out.push(tidy(b[1]))
      if (out.length >= max) break
    }
  }
  return out
}

const RECENT = /recent|lately|changelog|what (we|i) did|history|work log/i
const NEXT = /\bnext\b|to ?do|\bopen\b|pending|problems|ideas/i

export const safeName = (s) => /^[A-Za-z0-9._-]{1,100}$/.test(s) && !/^\.+$/.test(s)

export function loadNotes(reposDir, repo) {
  if (!reposDir || !safeName(repo)) return { lately: [], next: [] }
  const file = join(reposDir, repo, 'context.md')
  if (!existsSync(file)) return { lately: [], next: [] }
  const md = readFileSync(file, 'utf8')
  return { lately: bulletsUnder(md, RECENT), next: bulletsUnder(md, NEXT) }
}

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

const CSS = `
:root{--bg:#f6f7f9;--card:#fff;--ink:#1b1f24;--mute:#5b6570;--line:#d9dee4;--accent:#1f6feb;--warn:#fff4d6;--warnink:#5c4300}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#0f1318;--card:#171c22;--ink:#e8ecf0;--mute:#9aa6b2;--line:#2a323b;--accent:#58a6ff;--warn:#3a2f10;--warnink:#f2d98a}}
:root[data-theme="dark"]{--bg:#0f1318;--card:#171c22;--ink:#e8ecf0;--mute:#9aa6b2;--line:#2a323b;--accent:#58a6ff;--warn:#3a2f10;--warnink:#f2d98a}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:1200px;margin:0 auto;padding:16px}
h1{font-size:1.4rem;margin:.2rem 0}
.sub{color:var(--mute);font-size:.9rem;margin:0 0 12px}
.warn{background:var(--warn);color:var(--warnink);border-radius:8px;padding:10px 12px;margin:0 0 16px;font-size:.9rem}
.open{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:10px 14px;margin:0 0 16px}
.open h2{font-size:1rem;margin:.1rem 0 .3rem}
.lanes{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;align-items:start}
.lane h2{font-size:.95rem;margin:0 0 8px;color:var(--mute);text-transform:uppercase;letter-spacing:.04em}
.card{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:12px;margin:0 0 10px}
.card h3{font-size:1.05rem;margin:0 0 2px}
.tag{display:inline-block;font-size:.72rem;border:1px solid var(--line);border-radius:999px;padding:0 8px;margin-right:4px;color:var(--mute)}
.status{margin:.4rem 0;font-size:.92rem}
.cap{font-size:.75rem;color:var(--mute);margin:.5rem 0 .1rem;text-transform:uppercase;letter-spacing:.04em}
ul{margin:.1rem 0;padding-left:1.1rem;font-size:.9rem}
.none{color:var(--mute);font-size:.88rem;margin:.1rem 0}
.meta{font-size:.8rem;color:var(--mute);margin-top:.5rem}
a{color:var(--accent)}
`

function list(items, emptyText) {
  if (!items.length) return `<p class="none">${esc(emptyText)}</p>`
  return `<ul>${items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`
}

function card(p, owner) {
  const link = owner && /^[A-Za-z0-9-]{1,39}$/.test(owner) && safeName(p.repo || '')
    ? `<p class="meta"><a href="https://github.com/${esc(owner)}/${esc(p.repo)}" rel="noopener noreferrer">Open on GitHub</a></p>` : ''
  const status = String(p.status || '').replace(/^\[(idea|building|working|parked)\]\s*/i, '')
  return `<article class="card">
<h3>${esc(p.project)}</h3>
<div>${p.type ? `<span class="tag">${esc(p.type)}</span>` : ''}${p.visibility ? `<span class="tag">${esc(p.visibility)}</span>` : ''}</div>
<p class="status">${esc(status) || '<span class="none">No status written yet</span>'}</p>
<div class="cap">Lately</div>${list(p.lately, 'No notes found yet')}
<div class="cap">Next / open</div>${list(p.next, 'Nothing listed')}
<p class="meta">Licence: ${esc(p['licence today'] || '?')} &middot; Backup: ${esc(p.backup || '?')}</p>
${link}
</article>`
}

export function render({ rows, openItems = [], owner = '', generated = '' }) {
  const names = rows.some((r) => r.lane === 'Unsorted') ? [...LANES, 'Unsorted'] : LANES
  const lanes = names.map((lane) => {
    const mine = rows.filter((r) => r.lane === lane)
    return `<section class="lane"><h2>${esc(lane)} (${mine.length})</h2>${mine.map((p) => card(p, owner)).join('') || '<p class="none">Empty</p>'}</section>`
  }).join('\n')
  const open = openItems.length ? `<section class="open"><h2>Open items</h2>${list(openItems, '')}</section>` : ''
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<title>Projects board</title><style>${CSS}</style></head><body><main>
<h1>Projects board</h1>
<p class="sub">${rows.length} projects &middot; built ${esc(generated)}</p>
<p class="warn">Private page. It can hold personal notes. Open it only over your private network (Tailscale) and never publish it.</p>
${open}
<div class="lanes">
${lanes}
</div></main></body></html>
`
}

export function build({ projectsPath, reposDir, owner, now = new Date() }) {
  const md = readFileSync(projectsPath, 'utf8')
  const rows = parseTable(md).map((r) => ({ ...r, lane: laneFor(r.status), ...loadNotes(reposDir, r.repo) }))
  const openItems = bulletsUnder(md, /open items/i, 8)
  return { html: render({ rows, openItems, owner, generated: now.toISOString().slice(0, 16).replace('T', ' ') + ' UTC' }), rows }
}

function arg(name) {
  const i = process.argv.indexOf(`--${name}`)
  return i > -1 ? process.argv[i + 1] : undefined
}

function main() {
  const projectsPath = arg('projects')
  if (!projectsPath || !existsSync(projectsPath)) {
    console.error('Give the list with --projects <path to projects.md>. Try the sample: --projects board/sample/projects.sample.md')
    process.exit(1)
  }
  const here = dirname(fileURLToPath(import.meta.url))
  const out = arg('out') || join(here, 'out', 'board.html')
  const { html, rows } = build({ projectsPath, reposDir: arg('repos'), owner: arg('owner') })
  if (!rows.length) {
    console.error('No project table found in that file (it needs a table with a "Project" column).')
    process.exit(1)
  }
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, html)
  console.log(`Wrote ${out}: ${rows.length} projects.`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main()
