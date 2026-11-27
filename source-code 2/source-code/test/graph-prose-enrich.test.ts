/**
 * `graft build --deep` must never spend an LLM call on prose.
 *
 * A doc section's summary is its own opening sentence, written by a human who
 * knew what they meant. Paying a model to paraphrase English into English is
 * pure cost for worse text, and on a docs-heavy repo it would be a large share
 * of the bill — so this asserts against a stub summarizer that records exactly
 * which files were sent.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { enrichGraph } from '../src/graph/enrich.js';
import { extractProse } from '../src/graph/prose.js';
import type { NodeV1 } from '../src/graph/types.js';
import type { CruxSummarizer, FileCruxInput, NodeCrux } from '../src/ai/crux.js';

function codeNode(id: string, path: string): NodeV1 {
  return {
    id, name: id.split('#')[1] ?? id, kind: 'function', path, span: 'L1-L3',
    signature: 'f()', exported: true, origin: 'ast', body_hash: 'h1',
    summary_state: 'pending', summary: null, crux: null,
  };
}

test('the deep pass sends code and skips prose entirely', async () => {
  const doc = extractProse(
    'docs/adr.md',
    ['# Title', 'Intro line.', '', '## Decision', 'We chose the bounded queue. It is simpler.'].join('\n'),
    'markdown',
  );
  const nodes = [...doc.nodes, codeNode('src/a.ts#run', 'src/a.ts')];

  // A real CruxSummarizer: one `describeFile` call per file, recording exactly
  // which files the enrichment pass decided were worth a model call.
  const sentFiles: string[] = [];
  const summarizer: CruxSummarizer = {
    async describeFile(input: FileCruxInput): Promise<NodeCrux[]> {
      sentFiles.push(input.path);
      return input.nodes.map((n) => ({
        id: n.id,
        summary: 'llm summary',
        crux_start: 0,
        crux_end: 0,
      }));
    },
  };
  const stats = await enrichGraph(
    nodes,
    new Map(),
    new Map([
      ['src/a.ts', 'function run() {}\n'],
      ['docs/adr.md', '# Title\nIntro line.\n'],
    ]),
    { summarizer },
  );

  assert.deepEqual(sentFiles, ['src/a.ts'], 'only the code file reached the model');
  assert.ok(stats.computed > 0, 'the code node really was summarized (the test is not vacuous)');
  assert.equal(
    nodes.find((n) => n.id === 'src/a.ts#run')!.summary,
    'llm summary',
    'code got the model summary',
  );
  assert.equal(
    nodes.find((n) => n.kind === 'section' && n.name === 'Decision')!.summary,
    'We chose the bounded queue.',
    'prose kept its own free lead-sentence summary',
  );
  assert.equal(stats.errors.length, 0);
});

test('prose already carries a free summary from its own first sentence', () => {
  const { nodes } = extractProse(
    'docs/adr.md',
    ['## Decision', 'We chose the bounded queue. It is simpler than the alternative.'].join('\n'),
    'markdown',
  );
  const section = nodes.find((n) => n.kind === 'section')!;
  assert.equal(section.summary_state, 'ready', 'nothing an LLM could add');
  assert.equal(section.summary, 'We chose the bounded queue.', 'the lead sentence, not a paraphrase');
});

test('a sentence split does not break on a dotted identifier or a version', () => {
  const { nodes } = extractProse(
    'docs/x.md',
    ['## Config', 'Edit config.json before v1.2 ships. Then restart.'].join('\n'),
    'markdown',
  );
  const section = nodes.find((n) => n.kind === 'section')!;
  assert.equal(section.summary, 'Edit config.json before v1.2 ships.');
});

test('an empty section gets a null summary, not an empty string', () => {
  const { nodes } = extractProse('docs/x.md', ['## Empty', '', '## Next', 'body'].join('\n'), 'markdown');
  const empty = nodes.find((n) => n.name === 'Empty')!;
  assert.equal(empty.summary, null);
  assert.equal(empty.summary_state, 'ready');
});
