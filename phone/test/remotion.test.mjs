import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, test } from 'node:test'
import { compositionIds, createRemotion } from '../src/remotion.mjs'

const ROOT = `<>
  <Composition id="FirstVideo" component={A} />
  <Composition
    id='Second-One'
    component={B}
  />
  <Composition id="bad name!" component={C} />
  <Composition id="../evil" component={C} />
</>`

/** A fake Remotion project whose "cli" just prints progress, so no real render is needed. */
function fake(cliSource) {
  const dir = mkdtempSync(join(tmpdir(), 'rm-'))
  mkdirSync(join(dir, 'src'))
  writeFileSync(join(dir, 'src', 'Root.tsx'), ROOT)
  const cli = join(dir, 'cli.js')
  writeFileSync(cli, cliSource)
  const exportsDir = join(dir, 'exports')
  return { dir, exportsDir, cli }
}
const until = async (fn) => {
  for (let i = 0; i < 100; i++) {
    if (fn()) return
    await new Promise((r) => setTimeout(r, 50))
  }
  assert.fail('timed out')
}

describe('composition names', () => {
  test('only plain names from Root.tsx are accepted', () => {
    assert.deepEqual(compositionIds(ROOT), ['FirstVideo', 'Second-One'])
  })
})

describe('render job', () => {
  const GOOD = `const fs=require('fs');const a=process.argv;fs.writeFileSync(a[4]+'.args',JSON.stringify(a.slice(2)));
console.log('Rendered 5/10');console.log('Encoded 10/10');fs.writeFileSync(a[4],'x')`
  test('runs a fixed command, names the file itself, reports progress', async () => {
    const { dir, exportsDir, cli } = fake(GOOD)
    const r = createRemotion({ dir, exportsDir, cli })
    assert.equal(r.available(), true)
    assert.deepEqual(r.comps(), ['FirstVideo', 'Second-One'])
    assert.deepEqual(r.start('FirstVideo', 'preview'), { ok: true })
    assert.ok(r.start('FirstVideo', 'final').error, 'one at a time')
    await until(() => r.current().state !== 'running')
    assert.equal(r.current().state, 'done')
    assert.equal(r.current().file, 'remotion-FirstVideo-preview.mp4')
    const args = JSON.parse(readFileSync(join(exportsDir, 'remotion-FirstVideo-preview.mp4.args'), 'utf8'))
    assert.deepEqual(args, ['render', 'FirstVideo', join(exportsDir, 'remotion-FirstVideo-preview.mp4'), '--scale=0.5', '--crf=30'])
  })
  test('refuses names that are not in the project, odd modes and path tricks', () => {
    const { dir, exportsDir, cli } = fake(GOOD)
    const r = createRemotion({ dir, exportsDir, cli })
    for (const bad of ['Nope', '../evil', 'bad name!', '', 'FirstVideo --x', null, undefined, 42]) assert.ok(r.start(bad, 'preview').error, String(bad))
    for (const bad of ['', 'x', 'constructor', '__proto__', undefined]) assert.ok(r.start('FirstVideo', bad).error, String(bad))
    assert.equal(r.current(), null)
  })
  test('a failing render is reported as failed, not done', async () => {
    const { dir, exportsDir, cli } = fake(`console.error('Error: boom');process.exit(1)`)
    const r = createRemotion({ dir, exportsDir, cli })
    r.start('FirstVideo', 'final')
    await until(() => r.current().state !== 'running')
    assert.equal(r.current().state, 'failed')
    assert.match(r.current().message, /boom/)
  })
  test('the license key is not passed to the render', async () => {
    process.env.REMOTION_LICENSE_KEY = 'secret-test-key'
    const { dir, exportsDir, cli } = fake(`const fs=require('fs');fs.writeFileSync(process.argv[4],String(process.env.REMOTION_LICENSE_KEY))`)
    const r = createRemotion({ dir, exportsDir, cli })
    r.start('FirstVideo', 'final')
    await until(() => r.current().state !== 'running')
    delete process.env.REMOTION_LICENSE_KEY
    assert.equal(readFileSync(join(exportsDir, 'remotion-FirstVideo-final.mp4'), 'utf8'), 'undefined')
  })
  test('stop ends a running render', async () => {
    const { dir, exportsDir, cli } = fake(`setTimeout(()=>{}, 60000)`)
    const r = createRemotion({ dir, exportsDir, cli })
    r.start('FirstVideo', 'preview')
    assert.deepEqual(r.stop(), { ok: true })
    assert.equal(r.current().state, 'stopped')
  })
})

describe('phone uploads as clips', () => {
  test('links finished uploads under their real names, drops old links, ignores the rest', () => {
    const { dir, exportsDir, cli } = fake('')
    const src = mkdtempSync(join(tmpdir(), 'up-'))
    writeFileSync(join(src, 'a1b2c3d4e5f6.mp4'), 'AAAA')
    const items = [
      { id: 'a1b2c3d4e5f6', name: 'Boss fight (1).mp4', status: 'done' },
      { id: 'ffffffffffff', name: 'half.mp4', status: 'partial' },
      { id: '000000000000', name: 'gone.mp4', status: 'done' },
    ]
    const uploads = { list: () => items, pathOf: (id) => (id === 'a1b2c3d4e5f6' ? join(src, 'a1b2c3d4e5f6.mp4') : null) }
    const r = createRemotion({ dir, exportsDir, cli, uploads })
    assert.deepEqual(r.syncClips(), ['Boss_fight_1_-a1b2.mp4'])
    assert.equal(readFileSync(join(dir, 'public', 'phone', 'Boss_fight_1_-a1b2.mp4'), 'utf8'), 'AAAA')
    items.length = 0
    assert.deepEqual(r.syncClips(), [])
    assert.deepEqual(readdirSync(join(dir, 'public', 'phone')), [])
    assert.equal(existsSync(join(src, 'a1b2c3d4e5f6.mp4')), true, 'the upload itself is never touched')
  })
})
