/**
 * Remotion from the phone: "watch and ask Claude". The phone only starts a PREVIEW (half size, small file) or the FINAL
 * export of a composition that exists in the Remotion project, and watches the progress. It never opens Remotion Studio
 * (Studio has no password and always listens on every network address, so it is NOT put behind this page).
 *
 *   - the command is fixed: `node <remotion cli> render <composition> <file> [--scale=0.5 --crf=30]`, no shell
 *   - the composition name must be one of the `id="..."` names found in the project's src/Root.tsx (letters, digits, dash)
 *   - the output name is chosen HERE (`remotion-<composition>-preview|final.mp4`) inside the exports folder
 *   - the project folder comes from the settings file, never from the phone
 *   - no license key is passed (and one in the environment is removed), so Remotion sends no render telemetry
 *   - phone uploads are offered to Remotion as hard links in public/phone (no copy, real names, nothing else is shared)
 */

import { spawn } from 'node:child_process'
import { existsSync, linkSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { extname, join } from 'node:path'

const COMP = /^[A-Za-z0-9-]{1,40}$/
const MODES = { preview: ['--scale=0.5', '--crf=30'], final: [] }
const ANSI = /\x1b\[[0-9;]*[A-Za-z]/g // eslint-disable-line no-control-regex

/** The composition names written in Root.tsx (`<Composition id="FirstVideo" ...>`). */
export function compositionIds(rootSource) {
  const ids = []
  for (const m of String(rootSource).matchAll(/<Composition\b[^>]*?\bid=["']([^"']+)["']/gs)) {
    if (COMP.test(m[1]) && !ids.includes(m[1])) ids.push(m[1])
  }
  return ids
}

export function createRemotion({ dir, exportsDir, uploads = null, node = process.execPath, cli = join(dir, 'node_modules', '@remotion', 'cli', 'remotion-cli.js'), log = () => {} }) {
  let job = null // { comp, mode, file, state: running|done|failed|stopped, progress, step, message, child }

  const available = () => existsSync(join(dir, 'src', 'Root.tsx')) && existsSync(cli)
  const comps = () => {
    try {
      return compositionIds(readFileSync(join(dir, 'src', 'Root.tsx'), 'utf8'))
    } catch {
      return []
    }
  }

  /** Makes the phone uploads usable in Remotion: public/phone/<name>-<id4>.<ext> hard links; old links are removed. */
  function syncClips() {
    if (!uploads) return []
    const out = join(dir, 'public', 'phone')
    mkdirSync(out, { recursive: true })
    const want = new Map()
    for (const u of uploads.list?.() ?? []) {
      if (u.status && u.status !== 'done') continue
      const real = uploads.pathOf(u.id)
      if (!real) continue
      const ext = extname(String(u.name ?? '')).toLowerCase()
      const stem = String(u.name ?? 'video').slice(0, String(u.name ?? 'video').length - ext.length)
      want.set(`${stem.replace(/[^\w.-]+/g, '_').slice(0, 60) || 'video'}-${u.id.slice(0, 4)}${ext}`, real)
    }
    for (const f of readdirSync(out)) if (!want.has(f)) rmSync(join(out, f), { force: true })
    for (const [name, real] of want) {
      if (existsSync(join(out, name))) continue
      try {
        linkSync(real, join(out, name))
      } catch (e) {
        log(`remotion clip link failed ${name}: ${e.code ?? e.message}\n`)
      }
    }
    return [...want.keys()].sort()
  }

  function start(comp, mode) {
    if (job?.state === 'running') return { error: 'A Remotion video is already being made. Wait for it or stop it.' }
    if (!available()) return { error: 'Remotion is not set up on this laptop yet.' }
    if (!COMP.test(String(comp)) || !comps().includes(comp)) return { error: 'That video is not in the Remotion project.' }
    if (!Object.hasOwn(MODES, String(mode))) return { error: 'Choose preview or final.' }
    mkdirSync(exportsDir, { recursive: true })
    try {
      syncClips()
    } catch (e) {
      log(`remotion clip sync failed: ${e.message}\n`)
    }
    const file = `remotion-${comp}-${mode}.mp4`
    const env = { ...process.env, NO_COLOR: '1' }
    delete env.REMOTION_LICENSE_KEY // no key = no render telemetry
    const child = spawn(node, [cli, 'render', comp, join(exportsDir, file), ...MODES[mode]], { cwd: dir, env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] })
    const j = { comp, mode, file, state: 'running', progress: 0, step: 'Starting', message: '', child, started: Date.now() }
    job = j
    const feed = (chunk) => {
      for (const raw of chunk.toString('utf8').split(/[\r\n]+/)) {
        const line = raw.replace(ANSI, '').trim()
        if (!line) continue
        const r = /Rendered (\d+)\/(\d+)/.exec(line)
        const e = /Encoded (\d+)\/(\d+)/.exec(line)
        if (r) {
          j.progress = Math.min(99, Math.round((100 * r[1]) / r[2]))
          j.step = `Rendering frames ${r[1]} of ${r[2]}`
        } else if (e) j.step = `Encoding ${e[1]} of ${e[2]}`
        else if (/error|failed|cannot|not found/i.test(line)) j.message = line.slice(0, 300)
      }
    }
    child.stdout.on('data', feed)
    child.stderr.on('data', feed)
    child.on('error', (err) => {
      j.state = 'failed'
      j.message = `Could not start: ${err.code ?? err.message}`
    })
    child.on('close', (code) => {
      if (j.state === 'stopped') return
      j.state = code === 0 && existsSync(join(exportsDir, file)) ? 'done' : 'failed'
      if (j.state === 'done') j.progress = 100
      else j.message ||= `Remotion stopped with code ${code}.`
      j.child = null
      log(`remotion ${comp} ${mode} ${j.state}\n`)
    })
    log(`remotion ${comp} ${mode} started\n`)
    return { ok: true }
  }

  function stop() {
    if (job?.state !== 'running' || !job.child) return { ok: false }
    job.state = 'stopped'
    job.step = 'Stopped'
    if (process.platform === 'win32') spawn('taskkill', ['/pid', String(job.child.pid), '/t', '/f'], { windowsHide: true }).on('error', () => {})
    else job.child.kill('SIGKILL')
    return { ok: true }
  }

  const current = () => (job ? { comp: job.comp, mode: job.mode, file: job.file, state: job.state, progress: job.progress, step: job.step, message: job.message } : null)
  return { available, comps, syncClips, start, stop, current }
}
