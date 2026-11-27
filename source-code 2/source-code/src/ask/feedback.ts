/**
 * The local relevance prior — graft learning which files answer which words, in
 * this repo, from what actually happened.
 *
 * Every turn already produces a labelled example and graft already collects the
 * halves separately: the prompt hook stores the query it ranked
 * (`SessionState.lastQuery`), and the edit hook sees the file the agent finally
 * changed. The file where the work landed is the closest thing to ground truth a
 * retrieval system ever gets for "what was that question about" — it is the
 * answer, confirmed by an action rather than by a click. Until now both halves
 * were recorded, used for a statusline and a telemetry ping, and thrown away.
 *
 * So this is not new instrumentation; it is the missing half of instrumentation
 * that already exists. graft has been measuring whether it worked and then
 * discarding the result — the same mistake it charges a cold agent with.
 *
 * Design constraints, all inherited from the rest of the engine:
 *   - **Deterministic and `$0`.** Counts and division. No model, no embedding, no
 *     network. The same store and query always produce the same ranking.
 *   - **Local and per-repo.** Lives beside the graph in the gitignored cache, so
 *     it is regenerable, private, and never travels in a commit. A prior learned
 *     on your repo is worthless on someone else's, and shipping one would be a
 *     privacy problem (it encodes what people searched for).
 *   - **A prior, never a decision.** The lift is applied MULTIPLICATIVELY to a
 *     score the lexical pass already assigned, and a node scoring zero stays
 *     zero. Feedback can reorder what the query genuinely matched; it can never
 *     conjure a file the query did not match at all. That property is what makes
 *     a poisoned or simply stale store degrade into noise rather than into
 *     confidently wrong answers.
 */
import { join } from "node:path";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { tokenize } from "./index-file.js";

/** Cache dir name, matching the rest of the engine's layout under the graph dir. */
const CACHE_DIR = ".cache";
const FILE = "feedback.json";

export interface FeedbackStore {
  version: 1;
  /** term → (repo-relative path → weight). Weights are decayed counts, not
   * probabilities: a raw count would let a term touched fifty times two months
   * ago outweigh the file you have edited all week. */
  terms: Record<string, Record<string, number>>;
}

/**
 * Multiplied into every recorded weight when a new observation lands, so old
 * evidence fades instead of accumulating forever.
 *
 * 0.98 gives a half-life of ~34 observations: recent enough that a module moving
 * to a new home is reflected within a few days of work, slow enough that one
 * unusual afternoon cannot rewrite what a term means.
 */
const DECAY = 0.98;

/** Weights below this are dropped on write — they can no longer affect an
 * ordering, and keeping them would grow the file without bound. */
const MIN_WEIGHT = 0.05;

/** Max distinct paths remembered per term. A term that genuinely spans more
 * files than this has no useful prior anyway; the cap is what keeps the store
 * small enough to read on every query. */
const MAX_PATHS_PER_TERM = 12;

/** Max distinct terms in the store, pruned weakest-first. Bounds the file. */
const MAX_TERMS = 4000;

/**
 * The most a perfect prior may lift a node's score, as a fraction.
 *
 * Deliberately small. The prior's job is to break ties and rescue a near-miss —
 * the case where the right file ranked fourth and the cut was three — not to
 * outvote the lexical and graph evidence, which are statements about the code as
 * it is now. A large lift would let last week's habits override this week's
 * repo, and the failure would be invisible: results that look ranked but are
 * really remembered.
 */
const MAX_LIFT = 0.25;

function storePath(outDir: string): string {
  return join(outDir, CACHE_DIR, FILE);
}

/** Read the store, or an empty one. Never throws: a corrupt or hand-edited file
 * degrades to "no prior", exactly like a missing one, because a ranking hint is
 * never worth failing a query over. */
export function readFeedback(outDir: string): FeedbackStore {
  try {
    const raw = readFileSync(storePath(outDir), "utf8");
    const parsed = JSON.parse(raw) as FeedbackStore;
    if (parsed?.version !== 1 || typeof parsed.terms !== "object" || !parsed.terms) {
      return { version: 1, terms: {} };
    }
    return parsed;
  } catch {
    return { version: 1, terms: {} };
  }
}

/** Atomic write, so a hook killed mid-write leaves the previous store intact
 * rather than a truncated one the next read would discard. */
function writeFeedback(outDir: string, store: FeedbackStore): void {
  try {
    const dir = join(outDir, CACHE_DIR);
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    const target = storePath(outDir);
    const tmp = `${target}.tmp`;
    writeFileSync(tmp, JSON.stringify(store));
    renameSync(tmp, target);
  } catch {
    /* a ranking hint is never worth failing a hook over */
  }
}

/**
 * Record that `path` turned out to be the answer to `query`.
 *
 * Called from the edit hook: the agent asked something, then changed a file, and
 * that file is the outcome. One observation credits every term in the query,
 * which is crude and correct — the terms co-occurred in a question this file
 * answered, and over many observations the ones that genuinely discriminate
 * accumulate weight while incidental words spread theirs thin across everything.
 *
 * No-ops on the shapes that carry no signal: an empty query, a path outside the
 * repo, or a query so short it is conversational rather than a search.
 */
export function recordOutcome(outDir: string, query: string, path: string): void {
  const terms = new Set(tokenize(query));
  if (!terms.size || !path) return;
  const store = readFeedback(outDir);
  for (const term of terms) {
    const forTerm = store.terms[term] ?? {};
    // Decay everything this term already knew, then credit the outcome. Decaying
    // on write rather than on a timer keeps the store a pure function of the
    // observation sequence — no clock, so two machines replaying the same
    // sequence agree.
    for (const p of Object.keys(forTerm)) {
      const next = forTerm[p] * DECAY;
      if (next < MIN_WEIGHT) delete forTerm[p];
      else forTerm[p] = next;
    }
    forTerm[path] = (forTerm[path] ?? 0) + 1;
    store.terms[term] = capPaths(forTerm);
  }
  writeFeedback(outDir, capTerms(store));
}

/** Keep only the strongest paths for one term. */
function capPaths(forTerm: Record<string, number>): Record<string, number> {
  const entries = Object.entries(forTerm);
  if (entries.length <= MAX_PATHS_PER_TERM) return forTerm;
  entries.sort((a, b) => b[1] - a[1]);
  return Object.fromEntries(entries.slice(0, MAX_PATHS_PER_TERM));
}

/** Keep the store bounded, dropping the terms carrying the least total weight —
 * those are the incidental words whose credit spread thin, which is exactly the
 * evidence worth losing first. */
function capTerms(store: FeedbackStore): FeedbackStore {
  const names = Object.keys(store.terms);
  if (names.length <= MAX_TERMS) return store;
  const total = (t: string): number =>
    Object.values(store.terms[t]).reduce((a, b) => a + b, 0);
  const keep = names.sort((a, b) => total(b) - total(a)).slice(0, MAX_TERMS);
  return { version: 1, terms: Object.fromEntries(keep.map((t) => [t, store.terms[t]])) };
}

/**
 * A path → lift-factor lookup for one query, or null when the store has nothing
 * to say about it.
 *
 * The factor is `1 + MAX_LIFT × (weight / best weight)`, so the single
 * best-evidenced path for this query gets the full lift and everything else gets
 * a proportional share. Returning null (rather than a map of 1s) lets the caller
 * skip the multiplication entirely on the common cold-store path.
 */
export function feedbackFactors(outDir: string, query: string): Map<string, number> | null {
  const terms = tokenize(query);
  if (!terms.length) return null;
  const store = readFeedback(outDir);
  if (!Object.keys(store.terms).length) return null;

  const weightByPath = new Map<string, number>();
  for (const term of new Set(terms)) {
    const forTerm = store.terms[term];
    if (!forTerm) continue;
    for (const [path, w] of Object.entries(forTerm)) {
      weightByPath.set(path, (weightByPath.get(path) ?? 0) + w);
    }
  }
  if (!weightByPath.size) return null;

  let best = 0;
  for (const w of weightByPath.values()) best = Math.max(best, w);
  if (best <= 0) return null;

  const factors = new Map<string, number>();
  for (const [path, w] of weightByPath) factors.set(path, 1 + MAX_LIFT * (w / best));
  return factors;
}
