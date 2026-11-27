/**
 * The prose tier: markdown becomes document/section nodes, headings own spans,
 * and a doc's inline code references resolve into real `documents` edges.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extractProse, proseLangOf, proseExtensions, isProseNode, sectionSlug } from '../src/graph/prose.js';
import { supportedExtensions } from '../src/graph/source-files.js';
import { resolveEdges } from '../src/graph/resolve.js';
import type { NodeV1 } from '../src/graph/types.js';

const md = (body: string) => extractProse('docs/adr.md', body, 'markdown');

test('claims markdown extensions and is advertised by supportedExtensions', () => {
  assert.equal(proseLangOf('docs/prd.md')?.name, 'markdown');
  assert.equal(proseLangOf('README.MD')?.name, 'markdown', 'case-insensitive');
  assert.equal(proseLangOf('src/app.ts'), null);
  for (const e of proseExtensions()) assert.ok(supportedExtensions().includes(e), `${e} advertised`);
});

test('a document node plus one node per heading, nested by level', () => {
  const { nodes, rawEdges } = md(
    ['# Title', 'intro', '', '## Alpha', 'a body', '', '### Deep', 'deeper', '', '## Beta', 'b body'].join('\n'),
  );
  const doc = nodes.find((n) => n.kind === 'document')!;
  assert.equal(doc.id, 'docs/adr.md');
  assert.equal(doc.signature, 'Title', 'the H1 becomes the document title');
  assert.ok(doc.chars! > 0, 'sized, so savings has a baseline');

  const names = nodes.filter((n) => n.kind === 'section').map((n) => n.name);
  assert.deepEqual(names, ['Title', 'Alpha', 'Deep', 'Beta']);

  // `contains` nests: Deep under Alpha, Alpha under Title, Title under the file.
  const contains = new Map(
    rawEdges.filter((e) => e.relation === 'contains').map((e) => [e.targetId, e.source]),
  );
  assert.equal(contains.get('docs/adr.md#Deep'), 'docs/adr.md#Alpha');
  assert.equal(contains.get('docs/adr.md#Alpha'), 'docs/adr.md#Title');
  assert.equal(contains.get('docs/adr.md#Title'), 'docs/adr.md');
});

test("a heading's span covers its whole subtree, its body_text only its own prose", () => {
  const { nodes } = md(['## Alpha', 'own text', '', '### Deep', 'nested text', '', '## Beta', 'b'].join('\n'));
  const alpha = nodes.find((n) => n.name === 'Alpha')!;
  // Subtree: L1 (the heading) through L5, the line before `## Beta` on L7... the
  // blank line at L6 is included, the next same-level heading is not.
  assert.equal(alpha.span, 'L1-L6');
  assert.ok(alpha.body_text!.includes('own text'));
  assert.ok(
    !alpha.body_text!.includes('nested text'),
    'disjoint bodies: nested prose belongs to Deep alone, or IDF counts it twice',
  );
});

test('headings inside fenced code are not headings', () => {
  const { nodes } = md(['# Real', '', '```sh', '# not a heading', 'echo hi', '```', '', '## Also Real'].join('\n'));
  assert.deepEqual(
    nodes.filter((n) => n.kind === 'section').map((n) => n.name),
    ['Real', 'Also Real'],
  );
});

test('YAML frontmatter is skipped, not parsed as content', () => {
  const { nodes } = md(['---', 'title: x', '---', '', '# Actual'].join('\n'));
  const sections = nodes.filter((n) => n.kind === 'section');
  assert.deepEqual(sections.map((n) => n.name), ['Actual']);
});

test('setext headings are recognized', () => {
  const { nodes } = md(['Title Here', '==========', '', 'body'].join('\n'));
  assert.deepEqual(nodes.filter((n) => n.kind === 'section').map((n) => n.name), ['Title Here']);
});

test('inline code and links become documents edges; prose words do not', () => {
  const { rawEdges } = md(
    ['## Rationale', 'The `QueueWorker.drain` path matters. See [impl](../src/queue.ts).', 'Use the `config` file.'].join('\n'),
  );
  const docs = rawEdges.filter((e) => e.relation === 'documents');
  assert.ok(docs.some((e) => e.name === 'QueueWorker.drain'), 'dotted identifier is a candidate');
  assert.ok(docs.some((e) => e.specifier === '../src/queue.ts'), 'relative link is a candidate');
  assert.ok(
    !docs.some((e) => e.name === 'config'),
    'a bare lowercase stoplisted word is prose, not a symbol reference',
  );
});

function node(id: string, name: string, kind: NodeV1['kind'], path: string, origin: NodeV1['origin'] = 'ast'): NodeV1 {
  return {
    id, name, kind, path, span: 'L1-L2', signature: null, exported: true, origin,
    body_hash: '', summary_state: 'pending', summary: null, crux: null,
  };
}

test('a documents edge resolves to a uniquely-named symbol, and is marked inferred', () => {
  const nodes = [
    node('src/queue.ts', 'queue.ts', 'file', 'src/queue.ts'),
    node('src/queue.ts#drain', 'drain', 'function', 'src/queue.ts'),
    node('docs/adr.md', 'adr.md', 'document', 'docs/adr.md', 'prose'),
    node('docs/adr.md#Why', 'Why', 'section', 'docs/adr.md', 'prose'),
  ];
  const edges = resolveEdges(nodes, [
    { source: 'docs/adr.md#Why', relation: 'documents', file: 'docs/adr.md', name: 'drain' },
  ]);
  assert.deepEqual(edges, [
    { source: 'docs/adr.md#Why', target: 'src/queue.ts#drain', relation: 'documents', confidence: 'inferred' },
  ]);
});

test('an ambiguous name is dropped rather than guessed', () => {
  const nodes = [
    node('a.ts#handle', 'handle', 'function', 'a.ts'),
    node('b.ts#handle', 'handle', 'function', 'b.ts'),
    node('docs/adr.md#Why', 'Why', 'section', 'docs/adr.md', 'prose'),
  ];
  const edges = resolveEdges(nodes, [
    { source: 'docs/adr.md#Why', relation: 'documents', file: 'docs/adr.md', name: 'handle' },
  ]);
  assert.deepEqual(edges, [], 'two candidates → no edge, same rule as a bare call');
});

test('code never resolves INTO prose', () => {
  // The regression: a document node is not kind:"file", so without the prose
  // guard in resolveEdges it lands in the global name index and a call to
  // `Handler` could resolve into a doc section titled "Handler".
  const nodes = [
    node('src/a.ts#run', 'run', 'function', 'src/a.ts'),
    node('docs/x.md#Handler', 'Handler', 'section', 'docs/x.md', 'prose'),
  ];
  const edges = resolveEdges(nodes, [
    { source: 'src/a.ts#run', relation: 'references', file: 'src/a.ts', name: 'Handler' },
  ]);
  assert.equal(edges.length, 0, 'no code → prose edge');
});

test('isProseNode / sectionSlug', () => {
  assert.equal(isProseNode({ kind: 'section', origin: 'prose' }), true);
  assert.equal(isProseNode({ kind: 'function', origin: 'ast' }), false);
  assert.equal(sectionSlug('Why we did **this**!'), 'Why-we-did-this');
  assert.equal(sectionSlug('###'), 'section', 'never empty');
});

test('a doc with no headings still contributes its references', () => {
  const { nodes, rawEdges } = md('Just prose about `QueueWorker.drain` with no heading.');
  assert.equal(nodes.filter((n) => n.kind === 'section').length, 0);
  assert.ok(rawEdges.some((e) => e.relation === 'documents' && e.name === 'QueueWorker.drain'));
});
