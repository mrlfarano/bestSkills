/**
 * The edit-time docs hook: after an edit, name the documentation that governs
 * the file just touched.
 *
 * This is the one capability an agent's own grep cannot replace. Finding a
 * constraint with grep is easy — but only once you have decided to look, and the
 * failure being prevented is not knowing there was anything to look for.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatGoverningDocs } from '../src/claude/format.js';
import type { EdgeV1, GraphV1, NodeV1 } from '../src/graph/types.js';

function n(
  id: string,
  name: string,
  kind: NodeV1['kind'],
  path: string,
  origin: NodeV1['origin'] = 'ast',
  extra: Partial<NodeV1> = {},
): NodeV1 {
  return {
    id, name, kind, path, span: 'L1-L4', signature: null, exported: true, origin,
    body_hash: '', summary_state: 'pending', summary: null, crux: null, ...extra,
  };
}

function graph(nodes: NodeV1[], edges: EdgeV1[]): GraphV1 {
  return {
    meta: { version: 1, nodeCount: nodes.length, edgeCount: edges.length, languages: [] },
    nodes,
    edges,
  };
}

const LOGGER = n('src/logging/write.ts', 'write.ts', 'file', 'src/logging/write.ts');
const LOG_FN = n('src/logging/write.ts#writeLog', 'writeLog', 'function', 'src/logging/write.ts');
const DOC = n('docs/constraints.md', 'constraints.md', 'document', 'docs/constraints.md', 'prose');
const PII = n('docs/constraints.md#PII', 'PII', 'section', 'docs/constraints.md', 'prose');

test('a documents edge onto a symbol in the edited file surfaces the section', () => {
  const g = graph(
    [LOGGER, LOG_FN, DOC, PII],
    [{ source: 'docs/constraints.md#PII', target: 'src/logging/write.ts#writeLog', relation: 'documents', confidence: 'inferred' }],
  );
  const out = formatGoverningDocs(g, '/repo/src/logging/write.ts');
  assert.ok(out, 'a governing doc was found');
  assert.match(out!, /docs covering write\.ts/);
  assert.match(out!, /PII/);
  assert.match(out!, /docs\/constraints\.md:L1-L4/, 'points at the section span, not the whole doc');
});

test('a co_changed doc counts too — the spec nobody cross-referenced', () => {
  const g = graph(
    [LOGGER, DOC],
    [{ source: 'docs/constraints.md', target: 'src/logging/write.ts', relation: 'co_changed', confidence: 'inferred' }],
  );
  assert.match(formatGoverningDocs(g, '/repo/src/logging/write.ts')!, /constraints\.md/);
});

test('a stale doc is labelled, not hidden', () => {
  // A four-year-old ADR is still worth knowing about before you contradict it —
  // it just must not arrive looking like current fact.
  const old = n('docs/old.md', 'old.md', 'document', 'docs/old.md', 'prose', { doc_age_days: 1500 });
  const g = graph(
    [LOGGER, old],
    [{ source: 'docs/old.md', target: 'src/logging/write.ts', relation: 'co_changed', confidence: 'inferred' }],
  );
  const out = formatGoverningDocs(g, '/repo/src/logging/write.ts')!;
  assert.match(out, /y ago/);
  assert.match(out, /verify before relying on it/);
});

test('code dependencies are not mistaken for governing docs', () => {
  const caller = n('src/api.ts#handler', 'handler', 'function', 'src/api.ts');
  const g = graph(
    [LOGGER, LOG_FN, caller],
    [{ source: 'src/api.ts#handler', target: 'src/logging/write.ts#writeLog', relation: 'calls', confidence: 'extracted' }],
  );
  assert.equal(formatGoverningDocs(g, '/repo/src/logging/write.ts'), null, 'a caller is blast radius, not governance');
});

test('editing a doc does not tell it that it documents itself', () => {
  const g = graph(
    [DOC, PII],
    [{ source: 'docs/constraints.md#PII', target: 'docs/constraints.md', relation: 'documents', confidence: 'inferred' }],
  );
  assert.equal(formatGoverningDocs(g, '/repo/docs/constraints.md'), null);
});

test('a file with no governing docs stays silent', () => {
  assert.equal(formatGoverningDocs(graph([LOGGER], []), '/repo/src/logging/write.ts'), null);
});

test('the list is capped so it gets read', () => {
  const docs: NodeV1[] = [];
  const edges: EdgeV1[] = [];
  for (let i = 0; i < 10; i++) {
    docs.push(n(`docs/d${i}.md`, `d${i}.md`, 'document', `docs/d${i}.md`, 'prose'));
    edges.push({ source: `docs/d${i}.md`, target: 'src/logging/write.ts', relation: 'documents', confidence: 'inferred' });
  }
  const out = formatGoverningDocs(graph([LOGGER, ...docs], edges), '/repo/src/logging/write.ts')!;
  assert.equal(out.split('\n').filter((l) => l.startsWith(' •')).length, 3);
});
