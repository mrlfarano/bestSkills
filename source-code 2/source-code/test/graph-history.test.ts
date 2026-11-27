/**
 * VCS-derived graph data: `co_changed` edges and doc-staleness ages.
 *
 * These run against a real throwaway git repo rather than a mocked `git log`,
 * because the whole value of the module is that it reads what git actually
 * prints — a mock would only assert that the parser matches the fixture I wrote.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { coChangedEdges, stampDocAges, docAgeNote, STALE_DOC_DAYS } from '../src/graph/history.js';
import type { NodeV1 } from '../src/graph/types.js';

function git(dir: string, ...args: string[]): void {
  execFileSync('git', ['-C', dir, ...args], { stdio: 'pipe' });
}

/** A repo where `a.ts` and `b.ts` always ship together and `solo.ts` never does. */
function repoWithHistory(): string {
  const d = mkdtempSync(join(tmpdir(), 'graft-history-'));
  git(d, 'init', '-q');
  git(d, 'config', 'user.email', 't@example.com');
  git(d, 'config', 'user.name', 'T');
  const write = (rel: string, body: string): void => {
    mkdirSync(dirname(join(d, rel)), { recursive: true });
    writeFileSync(join(d, rel), body);
  };
  for (let i = 0; i < 4; i++) {
    write('a.ts', `export const a = ${i};`);
    write('b.ts', `export const b = ${i};`);
    git(d, 'add', '-A');
    git(d, 'commit', '-qm', `pair ${i}`);
  }
  write('solo.ts', 'export const s = 1;');
  git(d, 'add', '-A');
  git(d, 'commit', '-qm', 'solo');
  return d;
}

function fileNode(path: string): NodeV1 {
  return {
    id: path, name: path, kind: 'file', path, span: 'L1-L1', signature: null,
    exported: true, origin: 'ast', body_hash: '', summary_state: 'pending',
    summary: null, crux: null,
  };
}

test('files that repeatedly ship together get co_changed edges, both directions', () => {
  const d = repoWithHistory();
  try {
    const nodes = [fileNode('a.ts'), fileNode('b.ts'), fileNode('solo.ts')];
    const edges = coChangedEdges(d, nodes);
    assert.ok(
      edges.some((e) => e.source === 'a.ts' && e.target === 'b.ts'),
      'a → b',
    );
    assert.ok(
      edges.some((e) => e.source === 'b.ts' && e.target === 'a.ts'),
      'b → a — co-change is symmetric, and callers matches on target',
    );
    assert.ok(
      !edges.some((e) => e.source === 'solo.ts' || e.target === 'solo.ts'),
      'a file that never shared a commit gets no edge',
    );
    for (const e of edges) {
      assert.equal(e.relation, 'co_changed');
      assert.equal(e.confidence, 'inferred', 'statistical evidence is never `extracted`');
    }
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
});

test('only indexed files can be an endpoint', () => {
  const d = repoWithHistory();
  try {
    // b.ts is not in the graph (an image, a lockfile, an unsupported language).
    const edges = coChangedEdges(d, [fileNode('a.ts'), fileNode('solo.ts')]);
    assert.ok(!edges.some((e) => e.source === 'b.ts' || e.target === 'b.ts'));
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
});

test('outside a git worktree everything degrades to no data, never an error', () => {
  const d = mkdtempSync(join(tmpdir(), 'graft-nogit-'));
  try {
    assert.deepEqual(coChangedEdges(d, [fileNode('a.ts'), fileNode('b.ts')]), []);
    const nodes: NodeV1[] = [{ ...fileNode('docs/x.md'), kind: 'document', origin: 'prose' }];
    stampDocAges(d, nodes);
    assert.equal(nodes[0].doc_age_days, undefined);
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
});

test('history can be turned off entirely', () => {
  const d = repoWithHistory();
  try {
    assert.deepEqual(coChangedEdges(d, [fileNode('a.ts'), fileNode('b.ts')], { enabled: false }), []);
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
});

test('a tracked doc gets a fresh age; code nodes get none', () => {
  const d = repoWithHistory();
  try {
    writeFileSync(join(d, 'README.md'), '# hi\n');
    git(d, 'add', '-A');
    git(d, 'commit', '-qm', 'docs');
    const doc: NodeV1 = { ...fileNode('README.md'), kind: 'document', origin: 'prose' };
    const code = fileNode('a.ts');
    stampDocAges(d, [doc, code]);
    assert.equal(doc.doc_age_days, 0, 'committed just now');
    assert.equal(code.doc_age_days, undefined, 'code has body_hash staleness instead');
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
});

test('an untracked doc is left unknown, not defaulted to new', () => {
  const d = repoWithHistory();
  try {
    // Never committed: git cannot date it, and "unknown" must not read as "fresh".
    const doc: NodeV1 = { ...fileNode('NOTES.md'), kind: 'document', origin: 'prose' };
    stampDocAges(d, [doc]);
    assert.equal(doc.doc_age_days, undefined);
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
});

test('docAgeNote stays quiet until a doc is genuinely old', () => {
  assert.equal(docAgeNote({ doc_age_days: undefined }), null, 'unknown says nothing');
  assert.equal(docAgeNote({ doc_age_days: 3 }), null);
  assert.equal(docAgeNote({ doc_age_days: STALE_DOC_DAYS - 1 }), null);
  assert.match(docAgeNote({ doc_age_days: 200 })!, /mo ago/);
  assert.match(docAgeNote({ doc_age_days: 800 })!, /y ago/);
});
