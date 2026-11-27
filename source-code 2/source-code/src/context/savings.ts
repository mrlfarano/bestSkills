/**
 * Shared "tokens saved" estimate for every retrieval-style graft command.
 *
 * The model is always the same: baseline (what you'd have read otherwise, in
 * full) − this output (what graft handed you). The baseline is measured from
 * the `chars` the build stored on each file node, so it costs nothing and is
 * honest about the alternative — opening the files whole. When no file in the
 * baseline has a known size (a pre-`chars` graph), the estimate is omitted
 * rather than faked.
 *
 * `graft ask` keeps its own footer (it carries an escalation nudge and feeds
 * the session saved-token counter); everything else — skeleton, grep, callers,
 * map — routes through {@link savingsFor} + {@link withSavings} here.
 */
import { isFileLevel, type GraphV1 } from '../graph/types.js';
import { formatDollars } from './price.js';
import { proseLangOf } from '../graph/prose.js';

export interface Savings {
  /** How many source files the baseline covers. */
  files: number;
  /** Total chars of those files — the "read them whole" cost. Retained as the
   * upper bound and for callers that still want it, but NOT what gets reported:
   * see {@link readChars}. */
  baselineChars: number;
  /**
   * The realistic counterfactual, and the number every user-facing estimate is
   * computed from.
   *
   * `baselineChars` assumes the alternative to a graft call is opening every
   * file it touched, end to end. Nobody does that. An agent with a grep tool
   * greps for the term and slices a window around the hit — two cheap calls, not
   * a full read — so pricing against whole files inflates the claim by roughly
   * the ratio of file size to window size, and that inflated number is then
   * announced to the user every turn.
   *
   * This caps each file's contribution at {@link TYPICAL_READ_CHARS}, the size
   * of the window that alternative actually costs. Small files are unaffected
   * (their whole size is already under the cap), so the estimate only changes
   * where it was wrong: large files, which is exactly where the old number was
   * most flattering.
   */
  readChars: number;
}

/**
 * What an agent actually reads per file when it does NOT have graft: a grep hit
 * plus the surrounding window it slices to understand the match — call it ~60
 * lines at ~40 chars. Prose is exempt (see {@link savingsFor}): you do not read
 * half an ADR, so for a document the whole-file baseline is the honest one.
 *
 * Deliberately generous to the alternative. An estimate that flatters graft is
 * worse than no estimate, because SKILL.md instructs the agent to report it to
 * the user on every turn — an inflated number does not stay an internal
 * heuristic, it becomes a claim.
 */
export const TYPICAL_READ_CHARS = 2400;

/** Rough tokens for a byte length (≈ 4 chars/token; good enough for an estimate). */
export function toTokens(chars: number): number {
  return Math.round(chars / 4);
}

/** path → char size, from the file nodes the build sized. Skips nodes with no
 * `chars` (pre-upgrade graphs), so an old index just yields a smaller baseline
 * rather than a wrong one. */
function fileSizes(graph: GraphV1): Map<string, number> {
  const m = new Map<string, number>();
  // Documents carry `chars` like source files do, and are file-level, so they
  // need the same sizing — without it a docs-only hit would report no baseline
  // at all and the savings estimate would silently vanish on exactly the queries
  // the prose tier exists to answer.
  for (const n of graph.nodes)
    if (isFileLevel(n) && typeof n.chars === 'number') m.set(n.path, n.chars);
  return m;
}

/** Baseline = whole size of the distinct `paths`, summed from file-node sizes.
 * Returns undefined when not a single path has a known size — the caller then
 * omits the estimate instead of claiming a bogus one. */
export function savingsFor(graph: GraphV1, paths: Iterable<string>): Savings | undefined {
  const sizes = fileSizes(graph);
  let baselineChars = 0;
  let readChars = 0;
  let files = 0;
  for (const p of new Set(paths)) {
    const c = sizes.get(p);
    if (c === undefined) continue;
    baselineChars += c;
    // Prose is the one case where "you'd have read the file whole" is true: a
    // spec is read as a document, not grepped for a line. So a doc's realistic
    // cost IS its whole size, and the estimate for docs is honest at full value
    // even though the estimate for code is not.
    readChars += proseLangOf(p) !== null ? c : Math.min(c, TYPICAL_READ_CHARS);
    files++;
  }
  return files > 0 ? { files, baselineChars, readChars } : undefined;
}

/**
 * The blended input rate this session is paying, in $/Mtok, or null when nobody
 * has measured one.
 *
 * Process-level because it is a process-level fact: one CLI invocation answers
 * one query for one session, and the alternative — threading a rate through
 * `withSavings` and all seven of its callers — would put a billing parameter in
 * the signature of every retrieval formatter for no gain. Set by the CLI's
 * `noteQuery` and by the MCP dispatch, both of which already resolve the repo
 * root; unset everywhere else, which is why every consumer treats null as
 * "report tokens only" rather than as zero.
 */
let inputRateUsdPerMtok: number | null = null;

/** Tell this module what an input token costs here. Null clears it, and so does
 * anything that isn't a positive finite number — a NaN from a zero-denominator
 * rate must render as "no dollars known", never as `$NaN` in the agent's face. */
export function setInputRate(usdPerMtok: number | null): void {
  inputRateUsdPerMtok =
    typeof usdPerMtok === 'number' && Number.isFinite(usdPerMtok) && usdPerMtok > 0
      ? usdPerMtok
      : null;
}

/** Appended to every retrieval footer so the agent reports the turn's running
 * total even when SKILL.md isn't loaded — the instruction rides along in the
 * tool output itself. Deliberately free of the `[graft] tokens saved ≈ <n>`
 * pattern so the PostToolUse accumulator that parses these footers never
 * mistakes the nudge (or its example) for a second number to count.
 *
 * Carries this call's dollar value once a rate has been measured, because the
 * agent has no way to price a token itself — the ask it's given has to contain
 * the number, not just request one. The example phrasing stays inside what
 * `hasSavingsTally` (claude/tally.ts) recognises, so adding money here does not
 * quietly zero the reported-turns metric. */
export function savingsTurnNudge(savedTokens: number): string {
  const sum = ' — sum each such line across your graft calls — e.g. ';
  if (inputRateUsdPerMtok === null || savedTokens <= 0) {
    return (
      ' At the end of your reply, tell the user the total graft tokens saved ' +
      `this turn${sum}"🌱 graft saved ~N tokens this turn".`
    );
  }
  const usd = (savedTokens * inputRateUsdPerMtok) / 1_000_000;
  return (
    ` This call is worth ${formatDollars(usd)} at the rate this session is ` +
    'actually paying for input tokens. At the end of your reply, tell the user ' +
    `the total graft tokens saved this turn and what they were worth${sum}` +
    '"🌱 graft saved ~N tokens (~$X) this turn".'
  );
}

/** The one-line savings estimate for a command's text output, so the agent gets
 * the number for free — no extra tool call. `body` is the exact rendered output
 * the agent reads (the pack). Returns "" when there's nothing honest to claim:
 * no baseline, or the output isn't actually smaller than reading the files
 * (tiny files, where the pointers cost more than the source). */
export function savingsLine(body: string, saved: Savings | undefined): string {
  if (!saved || saved.readChars <= 0) return '';
  const pack = toTokens(body.length);
  const base = toTokens(saved.readChars);
  if (base <= pack) return '';
  const delta = base - pack;
  const pct = Math.round((delta / base) * 100);
  // The wording states the counterfactual being priced ("grep + read the
  // relevant part"), because a bare "tokens saved" number invites the reader to
  // assume the baseline was a full read of every file — the assumption that made
  // the old estimate misleading.
  return (
    `[graft] tokens saved ≈ ${delta.toLocaleString()} (${pct}%) — this output ≈ ` +
    `${pack.toLocaleString()} tok vs grepping + reading the relevant part of ` +
    `${saved.files} file(s) ≈ ${base.toLocaleString()} tok (estimate).` +
    savingsTurnNudge(delta)
  );
}

/**
 * Sum every `[graft] tokens saved ≈ N` footer in a blob of text — the reader
 * half of {@link savingsLine}, kept next to the writer so the two never drift.
 * A single blob can carry several (an agent that made two graft calls in one
 * turn); the nudge from `savingsTurnNudge` deliberately omits the pattern, so its example
 * text is not miscounted here.
 */
export function sumSavingsFooters(text: string): number {
  let total = 0;
  for (const m of text.matchAll(/\[graft\] tokens saved ≈ ([\d,]+)/g)) {
    total += Number(m[1].replace(/,/g, '')) || 0;
  }
  return total;
}

/** Render `body` with the savings line on TOP.
 *
 * Deliberately a header, not a footer: agents routinely pipe graft through
 * `head -N` (and hosts truncate long tool output from the end), which silently
 * ate the number and, with it, the PostToolUse accumulator that feeds the
 * statusline's `~N tok saved`. Every clipper keeps the head, so the number
 * survives. Emitted once — a second copy at the bottom would be double-counted
 * by that accumulator's `matchAll`. */
export function withSavings(body: string, saved: Savings | undefined): string {
  const line = savingsLine(body, saved);
  return line ? `${line}\n\n${body}` : body;
}
