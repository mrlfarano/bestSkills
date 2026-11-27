import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Decision, Picker, Question } from '../types'
import { offCommand, stepsAside, store as modStore } from '../../../core/shared'
import type { HookIn, HookNext } from '../../../core/mod'

const PANE = 'design-direction'
// Not `design`: Claude Code reserves that name for a built-in, so registering it is refused.
export const CMD = 'design-decisions'
const OUT = '/tmp/claude-design-direction'
const pending = atom({ plugin: 'mod-orchestrator', key: 'design-direction.pending' } as const, null)

export const GUIDANCE = `# Visual design direction
Whenever you ask the user to choose a design direction (visual style, layout, palette, typography, component look, hero treatment, density, mood…), ask with AskUserQuestion and give EVERY option a \`preview\` that is one self-contained SVG document drawing that direction:
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 300">…</svg>
Draw the real thing: actual colors, type (font-family, sizes, weights), layout blocks, sample copy, buttons. Not a description of it. Make the options visibly different from each other. No scripts, no external images or font links, under ~8 KB each. The user sees all options rendered side by side and picks one visually.`

export const isSvg = (s?: string) => !!s && /^\s*<svg[\s>]/i.test(s)

// For the plain dialog: raw SVG source is noise as a preview.
const withoutSvg = <E extends { questions: { options?: { preview?: string }[] }[] }>(e: E): E => ({
  ...e,
  questions: e.questions.map(q => ({
    ...q,
    options: q.options?.map(({ preview, ...o }) => (!preview || isSvg(preview) ? o : { ...o, preview })),
  })),
})

// "Mix these": two options of a single-select question sent as one blended answer.
const MIX = ['Mix of "', '" and "', '": blend both directions into one design'] as const
export const mixAnswer = ([a, b]: string[]) => `${MIX[0]}${a}${MIX[1]}${b}${MIX[2]}`
export const canMix = (q: Question) => !q.multiSelect && q.options.length > 1
const isMixing = (p: Picker, qi: number) => !!p.mix?.[qi]

export const answersOf = (p: Picker) =>
  Object.fromEntries(
    p.questions.map((q, i) => [
      q.question,
      p.others[i] ??
        (isMixing(p, i) && p.picks[i]?.length === 2 ? mixAnswer(p.picks[i]!) : p.picks[i]?.join(', ')) ??
        '',
    ]),
  )

const isComplete = (p: Picker) =>
  p.questions.every((_, i) => p.others[i] || (isMixing(p, i) ? p.picks[i]?.length === 2 : p.picks[i]?.length))

// A press on an option: single-select replaces, multi-select toggles, mixing toggles up to two.
export const toggle = (p: Picker, qi: number, label: string): Picker => {
  const q = p.questions[qi]!
  const picks = p.picks.map((ls, i) => {
    if (i !== qi) return ls
    if (ls.includes(label) && (q.multiSelect || isMixing(p, i))) return ls.filter(l => l !== label)
    if (isMixing(p, i)) return [...ls, label].slice(-2)

    return q.multiSelect ? [...ls, label] : [label]
  })

  return { ...p, picks, others: p.others.map((o, i) => (i === qi ? null : o)) }
}

export const toggleMix = (p: Picker, qi: number): Picker => ({
  ...p,
  mix: p.questions.map((_, i) => (i === qi ? !isMixing(p, i) : isMixing(p, i))),
  picks: p.picks.map((ls, i) => (i === qi && isMixing(p, i) ? ls.slice(0, 1) : ls)),
})

// What a submitted answer chose, with the picked options' descriptions, for the project's memory.
export const decisionsOf = (qs: Question[], answers: Record<string, string>, at: number): Decision[] =>
  qs.flatMap(q => {
    const choice = answers[q.question]?.trim()
    if (!choice) return []
    const byLabel = (l: string) => q.options.find(o => o.label === l)
    const exact = byLabel(choice)
    const pairs = q.options.flatMap(a => q.options.filter(b => b !== a).map(b => [a, b] as const))
    const mixed = pairs.find(([a, b]) => mixAnswer([a.label, b.label]) === choice)
    const parts = choice.split(', ')
    const options = exact
      ? [exact]
      : mixed
        ? [...mixed]
        : q.multiSelect && parts.every(byLabel)
          ? parts.map(l => byLabel(l)!)
          : []
    const description = options.map(o => o.description).filter(Boolean).join(' + ')

    return [{ question: q.question, choice, ...(description ? { description } : {}), at }]
  })

const decisionsKey = (cwd: string) => `decisions:${cwd}`
const MAX_DECISIONS = 50

export async function loadDecisions($: { store: { get: (k: string) => Promise<unknown> } }, cwd: string) {
  const got = await modStore($, 'design-direction').get(decisionsKey(cwd))

  return Array.isArray(got) ? (got as Decision[]) : []
}

// Newest pick of a question replaces the older one.
export const mergeDecisions = (old: Decision[], added: Decision[]) =>
  [...old.filter(d => !added.some(a => a.question === d.question)), ...added].slice(-MAX_DECISIONS)

export const decisionsPrompt = (ds: Decision[]) =>
  `# Design decisions already made in this project — follow them and don't re-ask
The user already chose these design directions here. Keep new questions, mockups and builds consistent with them; only ask again if the user asks to revisit one.
${ds.map(d => `- ${d.question} → ${d.choice}${d.description ? ` (${d.description})` : ''}`).join('\n')}`

const esc = (s: string) =>
  s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

// The browser page is a picker too: a click POSTs the answers to SERVE_PY, which hands them to the hook.
export const galleryHtml = (qs: Question[], token: string) => {
  let n = 0
  const sections = qs.map((q, qi) => `
<section><h2>${esc(q.header)}</h2><p>${esc(q.question)}${q.multiSelect ? ' <em>(pick any)</em>' : ''}</p><div class="grid">${q.options
    .map(o => `<button class="card" data-q="${qi}" data-label="${esc(o.label)}">${o.svg ?? ''}<span class="cap"><kbd>${++n}</kbd> ${esc(o.label)}${
      o.description ? `<small>${esc(o.description)}</small>` : ''
    }</span></button>`)
    .join('')}</div>${
    canMix(q) ? `<button class="mix" data-q="${qi}">Mix two</button>` : ''
  }<input class="other" data-q="${qi}" placeholder="Or describe your own, then Enter"></section>`)
  const meta = JSON.stringify(qs.map(q => ({ question: q.question, multi: q.multiSelect }))).replace(/</g, '\\u003c')
  const mixParts = JSON.stringify(MIX).replace(/</g, '\\u003c')
  const needsSubmit = qs.length > 1 || qs.some(q => q.multiSelect)

  return `<!doctype html><meta charset="utf-8"><title>Design direction</title>
<style>
body{font:15px/1.4 system-ui,sans-serif;margin:24px;background:#f4f4f2;color:#1a1a1a}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:20px}
.card{all:unset;cursor:pointer;display:block;background:#fff;border-radius:10px;overflow:hidden;box-shadow:0 1px 3px #0002;outline:3px solid transparent;transition:outline-color .15s,transform .15s}
.card:hover{transform:translateY(-2px);outline-color:#0003}.card:focus-visible{outline-color:#2563eb}
.card.on{outline-color:#16a34a}
.card svg{display:block;width:100%;height:auto}
.cap{display:block;padding:10px 14px;font-weight:600}small{display:block;font-weight:400;color:#666}
kbd{background:#1a1a1a;color:#fff;border-radius:4px;padding:1px 7px;margin-right:6px}
.other{margin-top:12px;width:100%;max-width:480px;padding:8px 10px;border:1px solid #ccc;border-radius:6px;font:inherit}
#submit{margin-top:24px;padding:10px 20px;border:0;border-radius:8px;background:#1a1a1a;color:#fff;font:inherit;cursor:pointer}
#submit:disabled{opacity:.3;cursor:default}
.mix{margin-top:12px;margin-right:12px;padding:7px 14px;border:1px solid #1a1a1a;border-radius:6px;background:#fff;font:inherit;cursor:pointer}
.mix.on{background:#16a34a;border-color:#16a34a;color:#fff}
</style>${sections.join('')}
<button id="submit" disabled${needsSubmit ? '' : ' hidden'}>Send to Claude</button>
<script>
const qs=${meta}, picks=qs.map(()=>[]), others=qs.map(()=>null), mix=qs.map(()=>false), auto=${!needsSubmit}, M=${mixParts};
const done=()=>qs.every((_,i)=>others[i]||(mix[i]?picks[i].length===2:picks[i].length));
const answer=i=>others[i]??(mix[i]&&picks[i].length===2?M[0]+picks[i][0]+M[1]+picks[i][1]+M[2]:picks[i].join(', '));
const send=()=>fetch('/answer?t=${token}',{method:'POST',body:JSON.stringify(Object.fromEntries(qs.map((q,i)=>[q.question,answer(i)])))})
  .then(r=>{if(!r.ok)throw 0;document.body.innerHTML='<h1>Sent to Claude ✓</h1><p>You can close this tab.</p>'})
  .catch(()=>alert('Claude is no longer waiting for this answer.'));
const sync=()=>{document.querySelectorAll('.card').forEach(c=>c.classList.toggle('on',picks[c.dataset.q].includes(c.dataset.label)));
  document.querySelectorAll('.mix').forEach(b=>{const on=mix[b.dataset.q];b.classList.toggle('on',on);b.textContent=on?'Mixing: pick two':'Mix two'});
  const s=document.getElementById('submit');s.hidden=auto&&!mix.some(Boolean);s.disabled=!done()};
document.querySelectorAll('.card').forEach(c=>c.onclick=()=>{const i=+c.dataset.q,l=c.dataset.label,has=picks[i].includes(l);others[i]=null;
  picks[i]=mix[i]?(has?picks[i].filter(x=>x!==l):[...picks[i],l].slice(-2)):qs[i].multi?(has?picks[i].filter(x=>x!==l):[...picks[i],l]):[l];sync();if(auto&&!mix[i])send()});
document.querySelectorAll('.mix').forEach(b=>b.onclick=()=>{const i=+b.dataset.q;mix[i]=!mix[i];if(!mix[i])picks[i]=picks[i].slice(0,1);sync()});
document.querySelectorAll('.other').forEach(o=>o.onkeydown=e=>{if(e.key!=='Enter'||!o.value.trim())return;const i=+o.dataset.q;others[i]=o.value.trim();picks[i]=[];sync();if(auto)send()});
document.getElementById('submit')?.addEventListener('click',send);
const cards=[...document.querySelectorAll('.card')];
document.onkeydown=e=>{if(e.target.tagName!=='INPUT'&&/^[1-9]$/.test(e.key))cards[e.key-1]?.click()};
</script>`
}

// Serves the page on localhost, opens it, and exits printing the answers once the
// page POSTs them or the pane writes answer.json. Its run is the hook's wait.
const SERVE_PY = `import http.server, json, os, subprocess, sys, threading, time
d, token = sys.argv[1], sys.argv[2]
ans, pf = os.path.join(d, "answer.json"), os.path.join(d, "port")
# A rerun (the 10-minute run limit) rebinds the same port so the open tab keeps working.
reopen = not os.path.exists(pf)
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *a, **k): super().__init__(*a, directory=d, **k)
    def log_message(s, *a): pass
    def do_POST(s):
        if s.path != "/answer?t=" + token or os.path.exists(ans):
            s.send_response(403); s.end_headers(); return
        body = s.rfile.read(int(s.headers.get("Content-Length", 0)))
        json.loads(body)
        with open(ans + ".tmp", "wb") as f: f.write(body)
        os.replace(ans + ".tmp", ans)
        s.send_response(204); s.end_headers()
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0 if reopen else int(open(pf).read())), H)
with open(pf, "w") as f: f.write(str(srv.server_address[1]))
threading.Thread(target=srv.serve_forever, daemon=True).start()
if reopen: subprocess.run(["open", "http://127.0.0.1:%d/index.html" % srv.server_address[1]])
while not os.path.exists(ans): time.sleep(0.2)
time.sleep(0.3)
print(open(ans).read())
`

// mod-orchestrator: hooks with a matcher stay here; the rest are exported below and chained
// with the other mods' hooks for the same event (hooks/mods.generated.ts).
export const register: Register = on => {


  on('command.run', { command: CMD }, async ($, e) => {
    if (stepsAside('design-direction', 'command.run', e)) return offCommand('design-direction')
    const cwd = await $.session.cwd()
    const decided = await loadDecisions($, cwd)
    const arg = e.args.trim()
    if (arg === 'clear') {
      await modStore($, 'design-direction').delete(decisionsKey(cwd))

      return { text: `Forgot ${decided.length} design decision${decided.length === 1 ? '' : 's'} for ${cwd}.` }
    }
    if (arg) return { text: `Usage: /${CMD} lists remembered decisions, /${CMD} clear forgets them.` }
    if (!decided.length) return { text: `No design decisions remembered for ${cwd} yet.` }

    return {
      text: `Design decisions for ${cwd}:\n${decided
        .map((d, i) => `${i + 1}. ${d.question} → ${d.choice}${d.description ? ` (${d.description})` : ''}`)
        .join('\n')}`,
    }
  }).catch(() => ({ text: 'design-direction: could not read the remembered design decisions.' }))

  on('tool.call', { tool: 'AskUserQuestion' }, async ($, e, next) => {
    if (stepsAside('design-direction', 'tool.call', e)) return next(e)
    if (!e.questions.some(q => q.options?.some(o => isSvg(o.preview)))) return next(e)

    const dir = `${OUT}/${e.tool_use_id}`
    const log: string[] = []
    const trace = (line: string) => void $.fs.write(`${dir}/trace.txt`, (log.push(line), log.join('\n')))
    const surfaces = await $.session.surfaces()
    trace(`surfaces: ${surfaces.join(',')}`)
    const isTerminal = surfaces.includes('terminal')
    const questions: Question[] = await Promise.all(
      e.questions.map(async (q, qi) => ({
        question: q.question,
        header: q.header,
        multiSelect: q.multiSelect,
        options: await Promise.all(
          (q.options ?? []).map(async (o, oi) => {
            if (!isSvg(o.preview)) return { label: o.label, description: o.description }
            const file = `${dir}/${qi}-${oi}.svg`
            await $.fs.write(file, o.preview!)
            const png = isTerminal ? await toPng($, file, dir) : undefined

            return { label: o.label, description: o.description, svg: o.preview, png }
          }),
        ),
      })),
    )

    const gallery = `${dir}/index.html`
    const token = crypto.randomUUID()
    await $.fs.write(gallery, galleryHtml(questions, token))
    await $.fs.write(`${dir}/serve.py`, SERVE_PY)

    const answerFile = `${dir}/answer.json`
    await update($, pending, () => ({
      id: e.tool_use_id,
      questions,
      picks: questions.map(() => []),
      others: questions.map(() => null),
      mix: questions.map(() => false),
      gallery,
      answerFile,
    }))
    const opened = await $.ui.open({ id: PANE, title: 'Design direction', focus: true, closeOnEscape: true, holdToasts: true })
    // Drawn only where a surface draws plugin panes (not the VS Code extension); the browser page always works.
    trace(`pane: ${JSON.stringify(opened)}`)

    // A hook gets 10s of its own time, but time inside a `$` call is free: so the
    // wait for a pick is SERVE_PY's run, which ends once the browser or the pane answers.
    let answers: Record<string, string> | null = null
    for (;;) {
      const startedAt = await $.clock.now()
      const ran = await $.process
        .run(['python3', '-I', `${dir}/serve.py`, dir, token], { timeoutMs: 600_000 })
        .catch((err: unknown) => (trace(`wait: ${String(err)}`), null))
      if (ran) {
        if (ran.exitCode !== 0) throw new Error(`serve.py: ${ran.stderr.slice(-300)}`)
        answers = JSON.parse(ran.stdout)
        break
      }
      if (next.signal.aborted) break
      // Only the 10-minute run limit is worth another round; a quick failure is a broken setup.
      if ((await $.clock.now()) - startedAt < 60_000) throw new Error('serve.py would not start')
    }
    trace(`answers: ${JSON.stringify(answers)}`)
    await update($, pending, () => null)
    await $.ui.close({ id: PANE })
    if (answers) await remember($, questions, answers).catch((err: unknown) => trace(`remember: ${String(err)}`))

    return answers
      ? { result: { questions: e.questions, answers } }
      : { deny: 'The user closed the design-direction picker without choosing. Ask what they want instead.' }
  }).catch(async ($, e, next) => {
    const why = `picker failed (${next.error.kind}: ${next.error.message ?? '-'}); using the plain dialog`
    $.ui.log(`design-direction: ${why}`)
    void $.fs.write(`${OUT}/${e.tool_use_id}/error.txt`, why)
    await update($, pending, () => null)
    void $.ui.close({ id: PANE })

    return next(e)
  })

  // The engine's dialog (fallback, or a surface without panes): raw SVG source is noise there.
  on('ui.render', { component: 'AskUserQuestion' }, ($, e, next) => {
    if (stepsAside('design-direction', 'ui.render', e)) return next(e)
    const questions = e.props.questions as { options?: { label: string; preview?: string }[] }[]
    if (!questions.some(q => q.options?.some(o => isSvg(o.preview)))) return next(e)

    return next({ ...e, props: { ...e.props, questions: withoutSvg({ questions }).questions } })
  })


  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const els = $.ui.resolve(e)
    const { Box, Text, Button } = els
    const Image = 'Image' in els ? els.Image : undefined
    const Svg = 'Svg' in els ? els.Svg : undefined
    const Input = 'Input' in els ? els.Input : undefined
    const p = await read($, pending)
    if (!p) return <Text dimColor>No open question.</Text>

    const finish = (next: Picker) => void $.fs.write(next.answerFile, JSON.stringify(answersOf(next)))
    const choose = (q: Question, qi: number, label: string) =>
      update($, pending, cur => {
        if (!cur) return cur
        const next = toggle(cur, qi, label)
        if (cur.questions.length === 1 && !q.multiSelect && !isMixing(cur, qi)) finish(next)

        return next
      })
    const mixToggle = (qi: number) => update($, pending, cur => (cur ? toggleMix(cur, qi) : cur))
    const other = (qi: number, text: string) =>
      text.trim() &&
      update($, pending, cur => {
        if (!cur) return cur
        const next = { ...cur, others: cur.others.map((o, i) => (i === qi ? text.trim() : o)) }
        if (cur.questions.length === 1) finish(next)

        return next
      })

    const cols = e.props.bodyColumns ?? e.viewport?.columns ?? 80
    let n = 0

    return (
      <Box flexDirection="column" gap={1}>
        {p.questions.map((q, qi) => {
          const per = Math.max(24, Math.floor((cols - 2 * (q.options.length - 1)) / q.options.length))
          const imgCols = Math.min(per - 2, 64)

          return (
            <Box flexDirection="column" key={`q${qi}`}>
              <Text bold>
                {q.header}: {q.question}
                {q.multiSelect ? ' (pick any)' : isMixing(p, qi) ? ' (mixing: pick two)' : ''}
              </Text>
              <Box flexDirection="row" flexWrap="wrap" gap={2}>
                {q.options.map((o, oi) => {
                  const hotkey = ++n <= 9 ? String(n) : undefined
                  const isPicked = !!p.picks[qi]?.includes(o.label)

                  return (
                    <Box
                      key={`o${qi}-${oi}`}
                      flexDirection="column"
                      width={e.surface === 'terminal' ? per : undefined}
                      borderStyle="round"
                      borderColor={isPicked ? 'green' : undefined}
                      borderDimColor={!isPicked}
                      paddingX={1}
                    >
                      {Image && o.png && (
                        <Image
                          source={{ file: o.png, format: 'png' }}
                          columns={imgCols}
                          rows={Math.max(4, Math.round((imgCols * 300) / 480 / 2.1))}
                          alt={`(mockup ${n} is open in your browser)`}
                        />
                      )}
                      {Svg && o.svg && <Svg source={o.svg} alt={o.label} width={300} />}
                      <Button
                        key={`pick-${qi}-${oi}`}
                        hotkey={hotkey}
                        variant={isPicked ? 'primary' : undefined}
                        label={`${isPicked ? '✓ ' : ''}${o.label}`}
                        onPress={() => choose(q, qi, o.label)}
                      />
                      {o.description && <Text dimColor>{o.description}</Text>}
                    </Box>
                  )
                })}
              </Box>
              {canMix(q) && (
                <Button
                  key={`mix-${qi}`}
                  hotkey={p.questions.length === 1 ? 'm' : undefined}
                  variant={isMixing(p, qi) ? 'primary' : undefined}
                  dimColor={!isMixing(p, qi)}
                  label={isMixing(p, qi) ? '✓ Mixing two (press to stop)' : 'Mix two of these'}
                  onPress={() => void mixToggle(qi)}
                />
              )}
              {Input && (
                <Input
                  key={`other-${qi}`}
                  label="Or describe your own"
                  placeholder="type and press Enter"
                  value={p.others[qi] ?? ''}
                  onSubmit={t => void other(qi, t)}
                />
              )}
            </Box>
          )
        })}
        <Box flexDirection="row" gap={2}>
          {(p.questions.length > 1 || p.questions.some(q => q.multiSelect) || p.mix?.some(Boolean)) && isComplete(p) && (
            <Button key="submit" hotkey="s" variant="primary" label="Submit" onPress={async () => {
                const cur = await read($, pending)
                if (cur) finish(cur)
              }} />
          )}
          {e.surface === 'terminal' && p.gallery && (
            <Button
              key="browser"
              hotkey="o"
              dimColor
              label="Open in browser"
              onPress={async () => {
                // The served page, not the file: only it can send a pick back.
                const port = await $.fs.read(p.gallery!.replace(/index\.html$/, 'port'))
                void $.process.run(['open', `http://127.0.0.1:${String(port).trim()}/index.html`])
              }}
            />
          )}
        </Box>
      </Box>
    )
  })
}

export async function onPromptCompose($: EngineInterface, e: HookIn<'prompt.compose'>, next: HookNext<'prompt.compose'>) {
  const out = await next(e)
  const decided = await $.session
    .cwd()
    .then(cwd => loadDecisions($, cwd))
    .catch(() => [])

  return {
    sections: [
      ...out.sections,
      ...(e.tools.includes('AskUserQuestion')
        ? [{ id: 'design-direction:guidance', text: GUIDANCE, scope: 'session' } as const]
        : []),
      ...(decided.length
        ? [{ id: 'design-direction:decisions', text: decisionsPrompt(decided), scope: 'session' } as const]
        : []),
    ],
  }
}

export async function onSessionStart($: EngineInterface, e: HookIn<'session.start'>, next: HookNext<'session.start'>) {
  await $.command.register({
    name: CMD,
    description: `List this project's remembered design decisions (\`/${CMD} clear\` forgets them)`,
    argumentHint: '[clear]',
  })

  return next(e)
}

export async function onUiClose($: EngineInterface, e: HookIn<'ui.close'>, next: HookNext<'ui.close'>) {
  if (e.id === PANE && e.origin.kind !== 'plugin') {
    const p = await read($, pending)
    if (p) await $.fs.write(p.answerFile, 'null')
  }

  return next(e)
}


type Remembering = {
  session: { cwd: () => Promise<string> }
  clock: { now: () => Promise<number> }
  store: { get: (k: string) => Promise<unknown>; set: (k: string, v: unknown) => Promise<void> }
}

export async function remember($: Remembering, qs: Question[], answers: Record<string, string>) {
  const cwd = await $.session.cwd()
  const added = decisionsOf(qs, answers, await $.clock.now())
  if (added.length) await modStore($, 'design-direction').set(decisionsKey(cwd), mergeDecisions(await loadDecisions($, cwd), added))
}

type Runner ={ process: { run: (argv: readonly string[]) => Promise<{ exitCode: number }> } }

async function toPng($: Runner, file: string, dir: string) {
  // macOS QuickLook renders SVG via WebKit; elsewhere the terminal falls back to the browser gallery.
  const ran = await $.process.run(['qlmanage', '-t', '-s', '960', '-o', dir, file]).catch(() => null)
  if (ran?.exitCode !== 0) return undefined
  // QuickLook pads to a square; crop back to the 480x300 viewBox GUIDANCE asks for.
  await $.process.run(['sips', '-c', '600', '960', `${file}.png`]).catch(() => null)

  return `${file}.png`
}
