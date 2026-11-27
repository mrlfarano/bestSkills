/**
 * End-to-end: does the learned prior actually reach `ask`'s ranking, and does it
 * stay a prior rather than becoming a decision?
 *
 * The unit tests in ask-feedback.test.ts cover the store. This covers the wiring
 * — a store nothing reads would pass every one of those and still do nothing.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildGraph } from '../src/graph/build.js';
import { ask } from '../src/ask/ask.js';
import { recordOutcome } from '../src/ask/feedback.js';

/**
 * Two files that both match "handler dispatch" about equally on words alone, so
 * ordering between them is genuinely up for grabs — which is the only situation
 * a bounded prior is allowed to decide.
 */
async function repo(): Promise<string> {
  const d = mkdtempSync(join(tmpdir(), 'graft-fb-rank-'));
  execFileSync('git', ['-C', d, 'init', '-q'], { stdio: 'pipe' });
  mkdirSync(join(d, 'src'), { recursive: true });
  writeFileSync(
    join(d, 'src', 'alpha.ts'),
    'export function alphaHandlerDispatch(x: number): number { return x; }\n',
  );
  writeFileSync(
    join(d, 'src', 'beta.ts'),
    'export function betaHandlerDispatch(x: number): number { return x; }\n',
  );
  await buildGraph(d, { history: false });
  return d;
}

function order(d: string, query: string): string[] {
  return ask(d, query, { limit: 5 }).hits.map((h) => h.pointer.split(':')[0]);
}

test('the prior reaches ranking and can promote a tied candidate', async () => {
  const d = await repo();
  try {
    const before = order(d, 'handler dispatch');
    assert.ok(before.length >= 2, 'both candidates ranked');
    // Teach it that this question has repeatedly been answered in whichever file
    // came SECOND, then check that file moved up.
    const underdog = before[1];
    for (let i = 0; i < 8; i++) recordOutcome(join(d, 'graft'), 'handler dispatch', underdog);
    const after = order(d, 'handler dispatch');
    assert.equal(after[0], underdog, 'the repeatedly-confirmed answer is now first');
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
});

test('the prior cannot conjure a file the query never matched', async () => {
  const d = await repo();
  try {
    // Hammer an outcome for a path that has nothing to do with the query.
    for (let i = 0; i < 50; i++) recordOutcome(join(d, 'graft'), 'handler dispatch', 'src/unrelated.ts');
    const after = order(d, 'handler dispatch');
    assert.ok(
      !after.includes('src/unrelated.ts'),
      'multiplicative on a lexical score: zero stays zero, so a non-match can never surface',
    );
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
});

test('an empty store leaves ranking exactly as it was', async () => {
  const d = await repo();
  try {
    const a = order(d, 'handler dispatch');
    const b = order(d, 'handler dispatch');
    assert.deepEqual(a, b, 'deterministic with no prior');
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
});
