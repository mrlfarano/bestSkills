/**
 * Edges that carry dependency meaning for a graph walk/rank: `calls`,
 * `references`, `imports`, `implements`, `extends`. `contains` is deliberately
 * excluded — a file "contains" every symbol defined in it, so walking it
 * would make every same-file symbol a neighbour and let a file act as a false
 * hub, flooding a walk that must stay confined to genuine dependency wiring.
 *
 * Shared by `traverse.ts` (callers/callees/impact edge walks), `graphrank.ts`
 * (personalized PageRank), and `search/grep.ts` (in-degree ranking) so every
 * surface agrees on what counts as a dependency edge.
 */
import type { Relation } from "./types.js";

export const WALK_RELATIONS: ReadonlySet<Relation> = new Set<Relation>([
  "calls",
  "references",
  "imports",
  "implements",
  "extends",
]);

/**
 * Edges that are *evidence about* a symbol rather than wiring between symbols:
 * a doc section that names it (`documents`) and a file it habitually ships
 * alongside (`co_changed`).
 *
 * These are deliberately NOT in {@link WALK_RELATIONS}. Both are high-degree by
 * nature — a README can name every module in the repo, and a lockfile changes
 * with everything — so admitting them to the rank/hub set would let a doc become
 * the repo's top "hotspot" and let commit noise outrank real call edges in
 * PageRank. Keeping them separate is what lets `callers` surface them (where the
 * user asked a direct question about one symbol) while `map`, `graphrank` and
 * `grep`'s in-degree stay pure code wiring.
 */
export const EVIDENCE_RELATIONS: ReadonlySet<Relation> = new Set<Relation>([
  "documents",
  "co_changed",
]);

/**
 * What a depth-1 `callers` lookup reports: real dependencies plus the evidence
 * edges above. Multi-hop blast-radius walks stay on {@link WALK_RELATIONS}
 * alone — a doc is worth knowing about when you asked about *this* symbol, but
 * routing a transitive walk *through* a README would drag the whole repo into
 * every blast radius.
 */
export const TRAVERSE_RELATIONS: ReadonlySet<Relation> = new Set<Relation>([
  ...WALK_RELATIONS,
  ...EVIDENCE_RELATIONS,
]);
