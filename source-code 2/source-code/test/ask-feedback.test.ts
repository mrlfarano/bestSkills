/**
 * The local relevance prior: graft learning which files answer which words, from
 * the edits that actually landed.
 *
 * The safety property under test is the important one — feedback may REORDER
 * what a query matched, and may never INVENT a match. A store that goes stale or
 * gets poisoned must degrade into noise, not into confident wrong answers.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readFeedback, recordOutcome, feedbackFactors } from '../src/ask/feedback.js';

function tmp(): string {
  return mkdtempSync(join(tmpdir(), 'graft-feedback-'));
}

test('a cold store says nothing', () => {
  const d = tmp();
  try {
    assert.equal(feedbackFactors(d, 'how does checkout work'), null);
    assert.deepEqual(readFeedback(d), { version: 1, terms: {} });
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
});

test('an observed outcome lifts that path for those terms', () => {
  const d = tmp();
  try {
    recordOutcome(d, 'where is rate limiting handled', 'src/middleware/throttle.ts');
    const f = feedbackFactors(d, 'rate limiting');
    assert.ok(f, 'store now has something to say');
    const lift = f!.get('src/middleware/throttle.ts');
    assert.ok(lift && lift > 1, 'the observed path is lifted');
    assert.ok(lift! <= 1.25, 'and the lift is bounded — a prior, not a decision');
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
});

test('an unrelated query is unaffected by what was learned', () => {
  const d = tmp();
  try {
    recordOutcome(d, 'rate limiting', 'src/throttle.ts');
    assert.equal(feedbackFactors(d, 'database migrations'), null);
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
});

test('repeated outcomes outrank a one-off for the same terms', () => {
  const d = tmp();
  try {
    for (let i = 0; i < 5; i++) recordOutcome(d, 'checkout total', 'src/cart/total.ts');
    recordOutcome(d, 'checkout total', 'src/legacy/old.ts');
    const f = feedbackFactors(d, 'checkout total')!;
    assert.ok(
      f.get('src/cart/total.ts')! > f.get('src/legacy/old.ts')!,
      'the habitual answer outranks the incidental one',
    );
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
});

test('the store is bounded per term, keeping the strongest paths', () => {
  const d = tmp();
  try {
    // 20 distinct paths for one term, the first one reinforced so it must survive.
    for (let i = 0; i < 20; i++) recordOutcome(d, 'widget', `src/f${i}.ts`);
    for (let i = 0; i < 10; i++) recordOutcome(d, 'widget', 'src/f0.ts');
    const paths = Object.keys(readFeedback(d).terms['widget']);
    assert.ok(paths.length <= 12, `capped, got ${paths.length}`);
    assert.ok(paths.includes('src/f0.ts'), 'the strongest path is kept');
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
});

test('a corrupt store degrades to no prior instead of throwing', () => {
  const d = tmp();
  try {
    recordOutcome(d, 'alpha', 'src/a.ts');
    // Overwrite with junk — a hand-edit, a truncated write, a merge conflict.
    writeFileSync(join(d, '.cache', 'feedback.json'), '{not json');
    assert.deepEqual(readFeedback(d), { version: 1, terms: {} });
    assert.equal(feedbackFactors(d, 'alpha'), null);
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
});

test('an empty or whitespace query records nothing', () => {
  const d = tmp();
  try {
    recordOutcome(d, '   ', 'src/a.ts');
    recordOutcome(d, 'alpha', '');
    assert.deepEqual(readFeedback(d).terms, {});
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
});
