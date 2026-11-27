/**
 * Two-band `ask` projection: code and docs answer different questions, so they
 * are ranked and rendered separately rather than pooled.
 *
 * The regression here was found by scale testing, not by unit tests: the docs
 * cap was applied unconditionally, so a documentation-shaped question returned
 * 2 hits for `-n 5` and silently dropped the rest. The cap is a limit on what
 * docs may take FROM code — when there is no code to protect, it must not bite.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildGraph } from '../src/graph/build.js';
import { ask, formatAsk } from '../src/ask/ask.js';

/** A repo with plenty of BOTH: 6 doc sections and 6 code symbols, all matching
 * the same term, so band arithmetic is observable rather than incidental. */
async function repo(): Promise<string> {
  const d = mkdtempSync(join(tmpdir(), 'graft-bands-'));
  execFileSync('git', ['-C', d, 'init', '-q'], { stdio: 'pipe' });
  mkdirSync(join(d, 'src'), { recursive: true });
  mkdirSync(join(d, 'docs'), { recursive: true });
  for (let i = 0; i < 6; i++) {
    writeFileSync(
      join(d, 'src', `throttle${i}.ts`),
      `export function throttleBurst${i}(n: number): number { return n; }\n`,
    );
  }
  const secs = [];
  for (let i = 0; i < 6; i++) secs.push(`## Burst policy ${i}\nWe throttle burst traffic above the ceiling.\n`);
  writeFileSync(join(d, 'docs', 'policy.md'), `# Throttling\n\n${secs.join('\n')}`);
  await buildGraph(d, { history: false });
  return d;
}

const bandsOf = (d: string, q: string, limit: number) =>
  ask(d, q, { limit }).hits.map((h) => (h.band === 'docs' ? 'doc' : 'code'));

test('docs never take more than their reserved slots when code is competing', async () => {
  const d = await repo();
  try {
    const bands = bandsOf(d, 'throttle burst', 5);
    assert.equal(bands.length, 5, 'the caller got the number of hits it asked for');
    assert.ok(bands.filter((b) => b === 'doc').length <= 2, 'docs capped while code competes');
    assert.ok(bands.filter((b) => b === 'code').length >= 3, 'code keeps the majority');
    assert.equal(
      bands.indexOf('doc') === -1 || bands.lastIndexOf('code') < bands.indexOf('doc'),
      true,
      `code hits must all precede doc hits, got ${bands.join(',')}`,
    );
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
});

test('a documentation-shaped question still fills the result from docs', async () => {
  const d = await repo();
  try {
    // "policy" appears only in the doc headings — no code symbol carries it, so
    // the code band is empty and docs must be allowed to fill all five slots.
    const hits = ask(d, 'burst policy', { limit: 5 }).hits;
    const docs = hits.filter((h) => h.band === 'docs');
    assert.ok(hits.length >= 4, `expected a full result, got ${hits.length}`);
    assert.ok(docs.length > 2, `docs must exceed the cap when nothing competes, got ${docs.length}`);
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
});

test('at -n 1 code wins the single slot', async () => {
  const d = await repo();
  try {
    const bands = bandsOf(d, 'throttle burst', 1);
    assert.deepEqual(bands, ['code'], 'a one-hit answer is the implementation, not the spec');
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
});

test('band headings appear only when both bands are populated', async () => {
  const d = await repo();
  try {
    const both = formatAsk(ask(d, 'throttle burst', { limit: 5 }));
    assert.match(both, /^Code:$/m);
    assert.match(both, /^Docs — /m);
    // A code-only result must render exactly as it did before the prose tier —
    // no stray headings for a repo that has no docs to show.
    const codeOnly = formatAsk(ask(d, 'throttleBurst3', { limit: 3 }));
    if (!codeOnly.includes('policy.md')) {
      assert.doesNotMatch(codeOnly, /^Code:$/m, 'no heading when there is nothing to separate');
    }
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
});
