/**
 * VCS history as graph data — the coupling no parser can see.
 *
 * The AST tells you what *calls* what. Git tells you what *changes together*,
 * and those are different graphs. A `.proto` and its generated client, a config
 * key and the code that reads it, a schema and its fixture, a feature flag and
 * its three call sites: none of these share a call edge, and every one of them
 * is a file you must not forget when you touch its partner. That omission is
 * precisely the failure mode graft's own SWE-bench wins are about — the patch
 * that fixes one file of the five a change requires.
 *
 * Two products, one `git log` walk:
 *   - {@link coChangedEdges} — `co_changed` edges between files that repeatedly
 *     ship in the same commit.
 *   - {@link stampDocAges} — how long ago each doc last changed, so a two-year-old
 *     spec can be shown as one instead of being handed to an agent with the same
 *     authority as live source.
 *
 * Everything here is deterministic, `$0`, and local: one `git log`, no network,
 * no model. Outside a git worktree (or with git absent) every function degrades
 * to "no data" — never to an error, and never to a guess.
 */
import { spawnSync } from "node:child_process";
import type { EdgeV1, NodeV1 } from "./types.js";

/**
 * How many commits back to read. Deep enough that a quarterly-touched file still
 * pairs up, shallow enough that `git log` stays well under a second on a large
 * repo. History older than this is not wrong, just not worth the walk: coupling
 * that stopped recurring 2,000 commits ago is coupling that no longer holds.
 */
const DEFAULT_MAX_COMMITS = 2000;

/**
 * Commits touching more than this many files are ignored for co-change.
 *
 * A merge, a lockfile regeneration, a prettier sweep or a license-header bump
 * touches hundreds of files that have nothing to do with each other, and pairing
 * them all would produce a dense, meaningless graph — every file "co-changes"
 * with every other. Real coupling shows up in small, intentional commits.
 */
const MAX_FILES_PER_COMMIT = 25;

/** Minimum co-occurrences before a pair becomes an edge. Two files sharing a
 * single commit is a coincidence; three is a habit. */
const MIN_PAIR_COMMITS = 3;

/** Most co-change partners kept per file, strongest first. Without a cap, a file
 * that touches everything (a central config, a barrel export) would wire itself
 * to the whole repo and drown its own real partners. */
const MAX_PARTNERS_PER_FILE = 5;

export interface HistoryOptions {
  /** Commits to walk back. Default {@link DEFAULT_MAX_COMMITS}. */
  maxCommits?: number;
  /** Escape hatch for tests and for `GRAFT_NO_HISTORY=1`. */
  enabled?: boolean;
}

/** One commit's timestamp and the repo-relative files it touched. */
interface Commit {
  epochSeconds: number;
  files: string[];
}

/**
 * Read recent history in a single `git log`.
 *
 * `--name-only` with a `%x00%ct` header per commit gives both products in one
 * subprocess. `--no-renames` keeps a renamed file from appearing as an unrelated
 * pair; `--no-merges` drops the commits whose file lists are unions of other
 * commits and would otherwise manufacture coupling that no author ever created.
 *
 * Returns an empty list — never throws — when git is missing, `root` is not a
 * worktree, or the repo has no commits yet.
 */
function readLog(root: string, maxCommits: number): Commit[] {
  // One build calls this twice (co-change, then doc ages) and a `git log` on a
  // large repo is the most expensive thing in this module by an order of
  // magnitude. Memoized per (root, depth) for the life of the process; a build
  // is a single process, so this is exactly one walk per build.
  const memoKey = `${root}\0${maxCommits}`;
  const hit = logMemo.get(memoKey);
  if (hit) return hit;
  const out = readLogUncached(root, maxCommits);
  logMemo.set(memoKey, out);
  return out;
}

const logMemo = new Map<string, Commit[]>();

function readLogUncached(root: string, maxCommits: number): Commit[] {
  const res = spawnSync(
    "git",
    [
      "-C",
      root,
      "log",
      `-n${maxCommits}`,
      "--no-merges",
      "--no-renames",
      "--format=%x00%ct",
      "--name-only",
    ],
    { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, windowsHide: true },
  );
  if (res.status !== 0 || !res.stdout) return [];

  const commits: Commit[] = [];
  // Records are NUL-delimited, so a filename containing a newline (legal, rare)
  // cannot be mistaken for a record boundary.
  for (const chunk of res.stdout.split("\0")) {
    if (!chunk.trim()) continue;
    const lines = chunk.split("\n");
    const epochSeconds = Number(lines[0]?.trim());
    if (!Number.isFinite(epochSeconds)) continue;
    const files = lines.slice(1).map((l) => l.trim()).filter(Boolean);
    if (files.length) commits.push({ epochSeconds, files });
  }
  return commits;
}

/** Whether history should be read at all. `GRAFT_NO_HISTORY=1` turns the whole
 * pass off for anyone who wants a pure-AST graph or is on a repo where `git log`
 * is genuinely slow. */
function historyEnabled(opts: HistoryOptions): boolean {
  if (opts.enabled !== undefined) return opts.enabled;
  return process.env.GRAFT_NO_HISTORY !== "1";
}

/**
 * `co_changed` edges between indexed files.
 *
 * Only file-level: git records file paths, and inferring which *symbol* inside a
 * file a commit touched would need per-hunk blame — a different, much more
 * expensive tool, and one whose guesses would be indistinguishable from the
 * precise edges the AST already provides.
 *
 * Edges are emitted in BOTH directions per pair, because `callers --direction in`
 * matches on `target` and `--direction out` on `source`, and a co-change
 * relationship is symmetric — "ships with" has no arrow. The pair cap keeps this
 * bounded at 2 × {@link MAX_PARTNERS_PER_FILE} per file.
 */
export function coChangedEdges(
  root: string,
  nodes: NodeV1[],
  opts: HistoryOptions = {},
): EdgeV1[] {
  if (!historyEnabled(opts)) return [];
  // Only files that are actually in the graph can be an endpoint; a commit
  // touching a lockfile or an image has nothing to attach to.
  const indexed = new Set(nodes.filter((n) => n.kind === "file" || n.kind === "document").map((n) => n.path));
  if (indexed.size < 2) return [];

  const commits = readLog(root, opts.maxCommits ?? DEFAULT_MAX_COMMITS);
  if (!commits.length) return [];

  // pair key ("a\0b", lexicographically ordered) → commits containing both.
  const pairs = new Map<string, number>();
  for (const c of commits) {
    const touched = c.files.filter((f) => indexed.has(f));
    if (touched.length < 2 || touched.length > MAX_FILES_PER_COMMIT) continue;
    const sorted = [...new Set(touched)].sort();
    for (let i = 0; i < sorted.length; i++) {
      for (let j = i + 1; j < sorted.length; j++) {
        const key = `${sorted[i]}\0${sorted[j]}`;
        pairs.set(key, (pairs.get(key) ?? 0) + 1);
      }
    }
  }

  // Keep only the strongest partners per file, so one promiscuous file cannot
  // dominate. A pair survives if EITHER endpoint ranks it in its own top N —
  // asymmetric filtering would silently drop a small file's single most
  // important partner just because that partner is busy.
  const byFile = new Map<string, { other: string; count: number }[]>();
  const record = (file: string, other: string, count: number): void => {
    const list = byFile.get(file);
    if (list) list.push({ other, count });
    else byFile.set(file, [{ other, count }]);
  };
  for (const [key, count] of pairs) {
    if (count < MIN_PAIR_COMMITS) continue;
    const [a, b] = key.split("\0");
    record(a, b, count);
    record(b, a, count);
  }

  const kept = new Set<string>();
  for (const [file, partners] of byFile) {
    partners.sort((x, y) => y.count - x.count || x.other.localeCompare(y.other));
    for (const p of partners.slice(0, MAX_PARTNERS_PER_FILE)) {
      const key = file < p.other ? `${file}\0${p.other}` : `${p.other}\0${file}`;
      kept.add(key);
    }
  }

  const edges: EdgeV1[] = [];
  for (const key of kept) {
    const [a, b] = key.split("\0");
    // `inferred`, never `extracted`: co-change is statistical evidence that two
    // files travel together, not a fact about either one's contents. Callers
    // that rank by provenance must treat it as the weakest signal they have.
    edges.push({ source: a, target: b, relation: "co_changed", confidence: "inferred" });
    edges.push({ source: b, target: a, relation: "co_changed", confidence: "inferred" });
  }
  return edges;
}

/**
 * Stamp `doc_age_days` onto every prose node whose file git knows about.
 *
 * Mutates in place, matching how the enrichment pass writes `summary`/`crux`
 * onto the same node objects. Called from `buildGraph` AFTER extraction on
 * purpose: the extract cache is keyed by content hash, so an age computed inside
 * the extractor would be frozen at the moment the file was last edited and would
 * read "0 days old" forever.
 *
 * Age is per FILE, applied to that file's document node and every section in it
 * — git has no finer granularity than a commit touching a path, and pretending
 * otherwise (per-hunk blame) would cost far more than the signal is worth.
 */
export function stampDocAges(
  root: string,
  nodes: NodeV1[],
  opts: HistoryOptions = {},
): void {
  if (!historyEnabled(opts)) return;
  const prose = nodes.filter((n) => n.origin === "prose");
  if (!prose.length) return;

  const commits = readLog(root, opts.maxCommits ?? DEFAULT_MAX_COMMITS);
  if (!commits.length) return;

  // First sighting wins: `git log` is newest-first, so the first commit naming a
  // path is that path's most recent change.
  const lastTouched = new Map<string, number>();
  for (const c of commits) {
    for (const f of c.files) if (!lastTouched.has(f)) lastTouched.set(f, c.epochSeconds);
  }

  const nowSeconds = Date.now() / 1000;
  for (const n of prose) {
    const at = lastTouched.get(n.path);
    // Absent → untracked, or not touched inside the window. Left undefined
    // rather than defaulted: "we don't know" and "brand new" must not look the
    // same to a reader deciding whether to trust a spec.
    if (at === undefined) continue;
    n.doc_age_days = Math.max(0, Math.floor((nowSeconds - at) / 86400));
  }
}

/** Days after which a doc is worth flagging as possibly out of date. Six months
 * is long enough that a stable design doc isn't nagged about, short enough that a
 * spec the code has outgrown gets called out. */
export const STALE_DOC_DAYS = 180;

/** A short human note for a prose node's age, or null when it is fresh or the
 * age is unknown. Shared by every surface that renders a doc hit so the wording
 * cannot drift between `ask`, `callers` and the edit hook. */
export function docAgeNote(node: Pick<NodeV1, "doc_age_days">): string | null {
  const days = node.doc_age_days;
  if (days === undefined || days < STALE_DOC_DAYS) return null;
  if (days >= 365) {
    const years = (days / 365).toFixed(days >= 730 ? 0 : 1);
    return `last changed ~${years}y ago`;
  }
  return `last changed ~${Math.round(days / 30)}mo ago`;
}
