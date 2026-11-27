#!/usr/bin/env node
// One review round. Serves the review viewer for a video-build page, waits until the user clicks
// "Send notes" or "Approve", writes <video>/.review/rounds/round-NN.notes.json, prints a summary, exits.
//
//   node review.mjs [--video video] [--port 4310] [--no-open]
//       Run in the background; it exits by itself when the user submits.
//
//   node review.mjs [--video video] --record-approval "<the user's words>" [--discard-draft]
//       The user approved in chat instead of in the viewer. Records the approval and closes any open viewer.
//
//   node review.mjs [--video video] --stop
//       Closes the open round's viewer server (e.g. when the user sends notes in chat instead).

import {spawn} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {parseArgs, fail, loadProject, lastRound, roundFile, readJson, startServer, stopRunningServer} from './lib.mjs';

const args = parseArgs(process.argv.slice(2), {'no-open': 'bool', 'discard-draft': 'bool', stop: 'bool'});
let p;
try { p = loadProject(args.video); } catch (e) { fail(e.message); }
const port = Number(args.port || 4310);
const round = lastRound(p) + 1;
const rel = (f) => path.relative(process.cwd(), f) || '.';
const serverFile = path.join(p.reviewDir, 'server.json');

/** Stop an open round, on the requested port and on whichever port the last round actually used. */
async function stopOpenRound() {
  const ports = new Set([port, readJson(serverFile)?.port].filter(Boolean));
  let stopped = false;
  for (const x of ports) stopped = (await stopRunningServer(x)) || stopped;
  fs.rmSync(serverFile, {force: true});
  return stopped;
}

if (args.stop) {
  console.log((await stopOpenRound()) ? 'STOPPED the open review round' : 'No review round was open');
  process.exit(0);
}

// ---- approval given in chat ----
if (args['record-approval'] !== undefined) {
  const draft = readJson(path.join(p.reviewDir, 'draft.json'));
  if (draft?.round === round && draft.notes?.length && !args['discard-draft']) {
    fail(`the open round has ${draft.notes.length} unsent note(s) in the viewer. Ask the user whether to drop them, then re-run with --discard-draft.`);
  }
  await stopOpenRound();
  const record = {round, decision: 'approve', source: 'chat', quote: String(args['record-approval'] || ''),
    submittedAt: new Date().toISOString(), notes: []};
  fs.writeFileSync(roundFile(p, round, 'notes'), JSON.stringify(record, null, 2));
  fs.rmSync(path.join(p.reviewDir, 'draft.json'), {force: true});
  console.log(`APPROVED round ${round} (from chat) -> ${rel(roundFile(p, round, 'notes'))}`);
  process.exit(0);
}

// ---- open a round in the viewer ----
await stopOpenRound(); // an older round's server may still hold the port

const srv = await startServer(p, {
  port, round,
  onSubmit(record) {
    const file = rel(roundFile(p, round, 'notes'));
    if (record.decision === 'approve') {
      console.log(`SUBMITTED round ${round}: APPROVED (no notes) -> ${file}`);
    } else {
      console.log(`SUBMITTED round ${round}: CHANGES, ${record.notes.length} note(s) -> ${file}`);
      for (const n of record.notes) {
        const where = n.frame == null ? 'whole video'
          : `${n.time} (t=${n.t}s, f${n.frame})${n.beat ? ` · beat ${n.beat}${n.beatLabel ? ` "${n.beatLabel}"` : ''} +${n.beatTime}s` : ''}`;
        const area = n.region ? ` · area x${n.region.x} y${n.region.y} ${n.region.w}x${n.region.h}` : '';
        console.log(`- ${n.id} · ${where}${area}\n    ${JSON.stringify(n.text)}`);
      }
    }
    srv.close();
    fs.rmSync(serverFile, {force: true});
    process.exit(0);
  },
});

fs.writeFileSync(serverFile, JSON.stringify({port: srv.port, round, pid: process.pid}));
console.log(`VIEWER ${srv.url} (round ${round})${srv.port !== port ? ` (port ${port} was busy)` : ''}`);

// A tab left open from the previous round reconnects and reloads itself; only open a new one if none did.
const startedAt = Date.now();
if (!args['no-open']) {
  setTimeout(() => {
    if (srv.clientSeenSince(startedAt)) return;
    const opener = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'explorer' : 'xdg-open';
    spawn(opener, [srv.url], {stdio: 'ignore', detached: true}).unref();
  }, 3500);
}
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => { srv.close(); fs.rmSync(serverFile, {force: true}); process.exit(0); });
