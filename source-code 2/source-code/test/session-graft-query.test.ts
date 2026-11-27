/**
 * Capturing the agent's own retrieval query.
 *
 * The regression this exists for: the relevance loop pairs a query with the edit
 * that followed, and the ONLY query it originally had was the one the
 * `UserPromptSubmit` hook recorded. Once `pull` became the default retrieval
 * mode that hook is no longer installed — so on a default install the loop
 * recorded nothing, forever, while every unit test of the store still passed.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { graftQueryOf } from '../src/claude/session-metrics.js';

test('reads the query out of a Bash `graft ask`', () => {
  assert.equal(
    graftQueryOf('Bash', { command: 'graft ask "where is rate limiting" --source' }),
    'where is rate limiting',
  );
  assert.equal(
    graftQueryOf('Bash', { command: "graft ask 'single quoted too' -n 3" }),
    'single quoted too',
  );
  assert.equal(graftQueryOf('Bash', { command: 'graft grep "SHED_THRESHOLD"' }), 'SHED_THRESHOLD');
});

test('reads the query out of the MCP tools', () => {
  assert.equal(
    graftQueryOf('mcp__graft__graft_find_code', { query: 'how does checkout work' }),
    'how does checkout work',
  );
  assert.equal(graftQueryOf('mcp__graft__graft_find_all', { pattern: 'PII' }), 'PII');
});

test('ignores tools that say nothing about which words led anywhere', () => {
  // `skeleton` and `callers` take a path or a symbol the agent ALREADY knew, so
  // pairing an edit with them would credit terms that did no finding.
  assert.equal(graftQueryOf('Bash', { command: 'graft skeleton src/queue.ts' }), null);
  assert.equal(graftQueryOf('Bash', { command: 'graft callers drain --depth 2' }), null);
  assert.equal(graftQueryOf('Read', { file_path: '/repo/src/a.ts' }), null);
  assert.equal(graftQueryOf('Bash', { command: 'npm test' }), null);
  assert.equal(graftQueryOf('Bash', {}), null);
  assert.equal(graftQueryOf(undefined, undefined), null);
});

test('a non-graft command that merely mentions ask is not a query', () => {
  assert.equal(graftQueryOf('Bash', { command: 'echo "ask me later"' }), null);
});
