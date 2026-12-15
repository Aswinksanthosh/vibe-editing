// Self-check for the starter repository. Plain Node, no packages: `node scripts/check-starter.mjs`
// Exit code 0 = fine. Prints one line per problem.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const problems = []
const bad = (msg) => problems.push(msg)

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === '.git' || name === 'node_modules') continue
    const full = join(dir, name)
    if (relative(root, full).split('\\').join('/') === 'board/out') continue // private page, never scanned or committed
    if (statSync(full).isDirectory()) walk(full, out)
    else out.push(full)
  }
  return out
}
const files = walk(root)
const rel = (f) => relative(root, f).split('\\').join('/')
const text = (f) => readFileSync(f, 'utf8')

// 1. Files that must exist
const required = [
  'AGENTS.md', 'CLAUDE.md', 'GEMINI.md', 'README.md', 'LICENSE', 'VERSION', 'CHANGELOG.md',
  'interview/FLOW.md', 'interview/QUESTIONS.md', 'interview/BRIEF.template.md',
  'playbooks/static-site.md', 'playbooks/node-tool.md', 'playbooks/python-tool.md', 'playbooks/notes-guide.md',
  'templates/README.template.md', 'templates/context.template.md', 'templates/AGENTS.template.md',
  'templates/RESUME-WITHOUT-AI.template.md', 'templates/SECURITY.template.md', 'templates/HEALTH-CHECK.md',
  'templates/LICENSE.template.md', 'templates/gitignore.template', 'templates/gitattributes.template', 'templates/tests.yml.template',
  'checklists/before-first-push.md', 'checklists/definition-of-done.md', 'checklists/bring-up-to-standard.md',
  'vault/PROTOCOL.md', 'vault/CONTEXT-PRIVATE.template.md', 'vault/projects.template.md',
  'board/README.md', 'board/Build-Board.cmd', 'board/build-board.mjs', 'board/build-board.test.mjs', 'board/sample/projects.sample.md', '.gitignore',
]
for (const f of required) if (!existsSync(join(root, f))) bad(`missing file: ${f}`)

// 2. Short rule file; pointer files stay pointers
const agents = existsSync(join(root, 'AGENTS.md')) ? text(join(root, 'AGENTS.md')) : ''
if (agents.split('\n').length > 150) bad('AGENTS.md is longer than 150 lines: move detail into a checklist or playbook')
for (const f of ['CLAUDE.md', 'GEMINI.md']) {
  const p = join(root, f)
  if (existsSync(p) && (!/AGENTS\.md/.test(text(p)) || text(p).split('\n').length > 10)) bad(`${f} must only point to AGENTS.md`)
}

// 3. Every starter path named in backticks must exist
const dirs = ['interview/', 'playbooks/', 'templates/', 'checklists/', 'vault/', 'scripts/', 'board/']
for (const f of files.filter((x) => x.endsWith('.md'))) {
  for (const m of text(f).matchAll(/`([A-Za-z0-9_./-]+)`/g)) {
    const p = m[1]
    if (p.startsWith('board/out/')) continue // built on the owner's laptop, git-ignored, so not in a fresh checkout
    if (dirs.some((d) => p.startsWith(d)) && !p.endsWith('/') && !existsSync(join(root, p))) bad(`${rel(f)} names a file that does not exist: ${p}`)
  }
}

// 4. No personal data (the owner's public name is allowed in LICENSE only)
const patterns = [
  [/[\w.+-]+@[\w-]+\.[\w.-]+/, 'an email address'],
  [/\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/, 'an IP address'],
  [/\b[0-9A-Fa-f]{2}(:[0-9A-Fa-f]{2}){5}\b/, 'a MAC address'],
  [/C:\\Users\\[^\\{<]+\\/, 'a Windows user path'],
  [/\/home\/[a-z][\w-]*\//, 'a Linux home path'],
  [/gh[pousr]_[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{20,}|sk-[A-Za-z0-9]{20,}|-----BEGIN [A-Z ]*KEY-----/, 'a key or token'],
  [/\{[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\}/i, 'a boot or device ID'],
]
for (const f of files) {
  if (/\.(png|jpg|gif)$/.test(f)) continue
  const t = text(f)
  for (const [re, what] of patterns) if (re.test(t)) bad(`${rel(f)} contains ${what}`)
  if (rel(f) !== 'LICENSE' && /Aswin|Santhosh/i.test(t) && !/check-starter/.test(rel(f))) bad(`${rel(f)} contains the owner's name: use a {{PLACEHOLDER}}`)
}

// 4a. .cmd files stay plain ASCII with CRLF line ends (Windows cmd.exe breaks on anything else)
for (const f of files.filter((x) => x.endsWith('.cmd'))) {
  const b = readFileSync(f)
  if (b.some((x) => x > 127)) bad(`${rel(f)} must be plain ASCII`)
  if (/[^\r]\n/.test(b.toString('latin1').replace(/^\n/, ''))) bad(`${rel(f)} must use CRLF line ends`)
}

// 4b. The private board page must stay out of git
const ignore = existsSync(join(root, '.gitignore')) ? text(join(root, '.gitignore')) : ''
if (!/^board\/out\/?\s*$/m.test(ignore)) bad('.gitignore must list board/out/ (the board page can hold private notes)')

// 5. Licence and version
const lic = existsSync(join(root, 'LICENSE')) ? text(join(root, 'LICENSE')) : ''
if (!/^Required Notice: Copyright /m.test(lic) || !/PolyForm Shield License 1\.0\.0/.test(lic)) bad('LICENSE must be PolyForm Shield 1.0.0 with a Required Notice line')
const tpl = existsSync(join(root, 'templates/LICENSE.template.md')) ? text(join(root, 'templates/LICENSE.template.md')) : ''
if (!/Required Notice: Copyright \(c\) \{\{YEAR\}\} \{\{OWNER_NAME\}\}/.test(tpl) || !/PolyForm Shield License 1\.0\.0/.test(tpl)) bad('templates/LICENSE.template.md is not the Shield text with placeholders')
if (existsSync(join(root, 'VERSION')) && !/^\d+\.\d+\.\d+\s*$/.test(text(join(root, 'VERSION')))) bad('VERSION must look like 1.2.3')
if (existsSync(join(root, 'CHANGELOG.md')) && !text(join(root, 'CHANGELOG.md')).includes(text(join(root, 'VERSION')).trim())) bad('CHANGELOG.md has no entry for the current VERSION')

if (problems.length) {
  for (const p of problems) console.log(`PROBLEM: ${p}`)
  process.exit(1)
}
console.log(`OK: ${files.length} files checked, no problems`)
