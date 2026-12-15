// Tests for the board builder: `node --test board/`
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build, bulletsUnder, esc, laneFor, loadNotes, parseTable, safeName } from './build-board.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const sample = join(here, 'sample', 'projects.sample.md')
const repos = join(here, 'sample', 'repos')
const FIXED = new Date('2026-01-02T03:04:00Z')

test('parseTable reads every row and header', () => {
  const rows = parseTable(readFileSync(sample, 'utf8'))
  assert.equal(rows.length, 6)
  assert.equal(rows[0].project, 'Demo Site')
  assert.equal(rows[0].repo, 'demo-site')
  assert.equal(rows[1]['licence today'], 'check')
})

test('parseTable gives an empty list when there is no table', () => {
  assert.deepEqual(parseTable('just text\n- a bullet'), [])
})

test('laneFor picks the earliest matching word', () => {
  assert.equal(laneFor('live, used every week'), 'Working')
  assert.equal(laneFor('working; boot menu untested'), 'Working')
  assert.equal(laneFor('first version, not verified yet'), 'Building')
  assert.equal(laneFor('v0.1.0 built, waiting for the repo'), 'Building')
  assert.equal(laneFor('old, replaced by something'), 'Parked')
  assert.equal(laneFor('[idea] only a sketch'), 'Idea')
  assert.equal(laneFor('active'), 'Working')
  assert.equal(laneFor('small demo'), 'Unsorted')
  assert.equal(laneFor(''), 'Unsorted')
})

test('bulletsUnder reads bullets and numbered lines under the matching heading only', () => {
  const md = readFileSync(join(repos, 'demo-site', 'context.md'), 'utf8')
  assert.deepEqual(bulletsUnder(md, /recent/i), ['Added a dark mode.', 'Fixed the phone layout on small screens.', 'Moved the images into one folder.'])
  assert.deepEqual(bulletsUnder(md, /\bnext\b/i), ['Add a contact page.', 'Write a short guide for visitors.'])
  assert.deepEqual(bulletsUnder('# T\n- a\n- b\n- c\n- d\n- e', /t/i, 3), ['a', 'b', 'c'])
})

test('loadNotes refuses unsafe repo names and missing files', () => {
  assert.equal(safeName('../x'), false)
  assert.equal(safeName('..'), false)
  assert.equal(safeName('demo-site'), true)
  assert.deepEqual(loadNotes(repos, '../demo-site'), { lately: [], next: [] })
  assert.deepEqual(loadNotes(repos, 'does-not-exist'), { lately: [], next: [] })
  assert.deepEqual(loadNotes(undefined, 'demo-site'), { lately: [], next: [] })
})

test('the page escapes text from the list and from notes', () => {
  const { html } = build({ projectsPath: sample, reposDir: repos, now: FIXED })
  assert.ok(!html.includes('<script>alert'), 'a note must not become a script')
  assert.ok(!html.includes('<b>Name</b>'), 'a project name must not become markup')
  assert.ok(html.includes('&lt;script&gt;alert'))
  assert.ok(html.includes('Strange &lt;b&gt;Name&lt;/b&gt;'))
  assert.equal(esc(`"'<>&`), '&quot;&#39;&lt;&gt;&amp;')
})

test('the page is self-contained and keeps its lanes', () => {
  const { html, rows } = build({ projectsPath: sample, reposDir: repos, now: FIXED })
  assert.equal(rows.length, 6)
  assert.ok(html.includes("default-src 'none'"), 'no outside requests allowed')
  assert.ok(!/<script\b/i.test(html.replace(/&lt;script/g, '')), 'no script tags')
  assert.ok(!/https?:\/\/[^"']*\.(js|css|png|jpg)/.test(html), 'no outside files')
  for (const lane of ['Idea (1)', 'Building (1)', 'Working (2)', 'Parked (1)', 'Unsorted (1)']) assert.ok(html.includes(lane), lane)
  assert.ok(html.includes('Make a second copy of the private vault.'))
  assert.ok(html.includes('built 2026-01-02 03:04 UTC'))
})

test('GitHub links appear only for a valid owner and a safe repo name', () => {
  const none = build({ projectsPath: sample, reposDir: repos, now: FIXED }).html
  assert.ok(!none.includes('github.com'))
  const some = build({ projectsPath: sample, reposDir: repos, owner: 'example-user', now: FIXED }).html
  assert.ok(some.includes('https://github.com/example-user/demo-site'))
  const bad = build({ projectsPath: sample, reposDir: repos, owner: 'x"><script>', now: FIXED }).html
  assert.ok(!bad.includes('github.com'))
})
