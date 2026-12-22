'use strict'
// The Remotion tab (see src/remotion.mjs): start a preview or the final export and watch it. Shares `api`, `$`, `registerTab`,
// `paintExports` (graphics.js). The laptop decides every file name; the phone only says which video and which of two modes.
let rmTimer = 0

function rmSay(text, bad = false) {
  $('rmstatus').textContent = text
  $('rmstatus').className = bad ? 'hint small-hint bad' : 'hint small-hint'
}

async function rmFiles() {
  try {
    const files = (await api('/api/exports/list', { scope: 'graphics' })).files.filter((f) => f.name.startsWith('remotion-'))
    paintExports(files, $('rmlist'), rmFiles)
  } catch {
    // the list is a convenience
  }
}

function rmPaint(s) {
  const job = s.job
  const running = job?.state === 'running'
  $('rmbar').hidden = !running
  $('rmstop').hidden = !running
  $('rmprev').disabled = running
  $('rmfinal').disabled = running
  if (running) {
    $('rmbar').value = job.progress
    rmSay(`${job.mode === 'final' ? 'Final export' : 'Preview'} of ${job.comp}: ${job.step}`)
  } else if (job?.state === 'done') rmSay(`Done: ${job.file}. Play it below.`)
  else if (job?.state === 'failed') rmSay(`It did not work. ${job.message}`, true)
  else if (job?.state === 'stopped') rmSay('Stopped.')
  else rmSay('')
}

async function rmPoll() {
  clearTimeout(rmTimer)
  try {
    const s = await api('/api/remotion/state')
    $('rmoff').hidden = s.available
    $('rmbox').hidden = !s.available
    const sel = $('rmcomp')
    if (s.comps.join() !== [...sel.options].map((o) => o.value).join()) {
      sel.replaceChildren(...s.comps.map((c) => Object.assign(document.createElement('option'), { value: c, textContent: c })))
    }
    rmPaint(s)
    const list = $('rmclips')
    list.replaceChildren(...(s.clips.length ? s.clips : ['No clips yet. Tap "Add a video from phone".']).map((n) => Object.assign(document.createElement('li'), { textContent: n })))
    if (s.job?.state === 'running') rmTimer = setTimeout(rmPoll, 2000)
    else rmFiles()
  } catch (e) {
    rmSay(e.message, true)
    rmTimer = setTimeout(rmPoll, 5000) // never gives up on a lost connection
  }
}

async function rmStart(mode) {
  if (mode === 'final' && !confirm('Make the final export now? It is slower and big. Use Preview while you are still changing things.')) return
  try {
    await api('/api/remotion/render', { comp: $('rmcomp').value, mode })
    rmPoll()
  } catch (e) {
    rmSay(e.message, true)
  }
}

$('rmprev').addEventListener('click', () => rmStart('preview'))
$('rmfinal').addEventListener('click', () => rmStart('final'))
$('rmstop').addEventListener('click', async () => {
  try {
    await api('/api/remotion/stop')
  } catch (e) {
    rmSay(e.message, true)
  }
  rmPoll()
})
$('rmadd').addEventListener('click', () => $('rmfile').click())
$('rmfile').addEventListener('change', () => {
  const files = [...$('rmfile').files]
  $('rmfile').value = ''
  if (files.length) uploadFiles(files, '', rmPoll, $('rmup'))
})
registerTab('remotion', rmPoll)
