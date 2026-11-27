/**
 * `graph.json` — the code graph schema (v1).
 *
 * One node per definition (file, class, function, method, interface, type, enum),
 * wired by edges (contains, imports, calls, ...). Field names follow the LSP
 * vocabulary (`name`, `kind`, ...) rather than any one tool's conventions.
 *
 * Two tiers of data live on a node:
 *   - Tier-1 (deterministic, $0): everything from the AST. Rebuilt on every run.
 *   - Tier-2 (one LLM call, cached on `body_hash`): `summary` + `crux`.
 * M1 populates Tier-1 only; Tier-2 fields ship as `pending`/null.
 */

/** What a node represents. LSP SymbolKind, narrowed to what our extractors produce. */
export type Kind =
  | "file"
  | "class"
  | "function"
  | "method"
  | "interface" // TS + Go
  | "type" // TS + Go (type alias / named type)
  | "enum" // TS + PHP + Java
  | "struct" // Go only
  | "trait" // PHP only
  // The generic (tags.scm) breadth tier also emits these — every tree-sitter
  // grammar's tags.scm uses the tree-sitter tags @definition.<X> vocabulary, and
  // module/constant/variable are common across the long tail (Ruby modules,
  // Rust consts, top-level lets, …). Kept distinct rather than coerced so the
  // breadth tier's kinds read truthfully in cards/skeleton.
  | "module"
  | "constant"
  | "variable"
  // The prose tier (prose.ts). A markdown/asciidoc/rst file is a "document"
  // whose headings are "section" nodes — the same file→symbol shape the code
  // tiers emit, so every downstream consumer (cards, grep, ask, skeleton,
  // savings) works on docs with no special-casing. Kept distinct from "module"
  // so a consumer can tell prose from code by kind alone, which the two-band
  // `ask` output and the map's hub exclusion both rely on.
  | "document"
  | "section";

/** How confident we are an edge is true, best-first. The hand-written AST
 * resolver assigns `extracted`/`inferred`; the opt-in LSP enrichment pass
 * (`graft build --lsp`) can promote an edge to compiler-grade `lsp_resolved`
 * (an exact server-confirmed target) or `lsp_dispatch` (an interface/virtual
 * candidate). Order matters: consumers that rank by provenance treat earlier
 * values as stronger. */
export type Confidence = "lsp_resolved" | "lsp_dispatch" | "extracted" | "inferred";

/** Whether the LLM meaning-layer has been computed for a node. */
export type SummaryState = "pending" | "ready" | "stale";

/** The LLM-chosen business-logic excerpt. `code` is the source of truth; `span`
 * is a best-effort pointer that may drift and is never used to re-slice. */
export interface Crux {
  code: string;
  span: string; // e.g. "L189-L196"
}

export interface NodeV1 {
  // identity
  id: string; // path-scoped: "src/cache.ts#Cache.get"
  name: string; // the symbol's own name: "get"
  kind: Kind;
  // method nodes only: the bare name of the immediate enclosing class/receiver
  // ("Cache" for "get"). Lets owner-qualified lookups (resolve.ts's ownerMethod
  // index) key off a stored field instead of re-deriving it by slicing `id`,
  // which breaks once ids can carry a dedup ordinal (`Cache.get~2`).
  owner?: string;

  // location (Tier-1, deterministic)
  path: string; // repo-relative: "src/cache.ts"
  span: string; // whole definition: "L165-L222"
  signature: string | null; // "get(k: string): number" — null for kind:"file"
  exported: boolean;
  // How the node was extracted. "ast" = a first-class hand-written extractor
  // (TS/JS/Python/Go, full-fidelity). "generic" = the tags.scm breadth tier
  // (signature-only; symbols + bare edges, no scope-aware binding).
  // "prose" is the markdown/doc tier: no grammar, no call edges, and it must
  // never enter resolve.ts's `origin === "generic"` guess-by-name fallback,
  // which is why it is a third value rather than a reuse of "generic".
  origin: "ast" | "generic" | "prose";
  body_hash: string; // sha256 of the definition text; the Tier-2 re-run trigger
  chars?: number; // byte length of the WHOLE file (file nodes only); the baseline
  //                 `ask` uses to estimate tokens saved vs reading the file whole
  body_text?: string; // searchable whitespace-normalized definition body (Tier-1,
  //                 symbol nodes only, capped). Ranks `ask` queries so a term in
  //                 the code — not just the name/signature — is findable; never
  //                 emitted to the agent (that reads verbatim source via `--source`).
  //                 Absent on file nodes and on graphs built before this field.
  arity?: number; // declared parameter count (method/constructor nodes). Disambiguates
  //                 OVERLOADS, which only Java has among the languages parsed here: two
  //                 same-named methods on one class are otherwise separable only by
  //                 arity, and picking the wrong one turns a delegating overload into a
  //                 self-loop. Absent on graphs built before this field, and on
  //                 languages that do not emit it — resolution then behaves as before.
  variadic?: boolean; // the last parameter is a vararg (`String... xs`), so the declared
  //                 arity is a MINIMUM, not an equality. Never arity-filtered out.

  /** Prose nodes only: whole days since this file's last commit, from
   * `git log -1`. A doc has no `body_hash` ground truth to be stale *against*
   * the way code does — it is prose about code, and nothing detects when the
   * code moved on without it. Age is the cheapest honest proxy, so a two-year-old
   * spec can be shown as such instead of being handed to an agent with the same
   * authority as live source. Absent outside a git worktree, on untracked files,
   * and on every code node. Stamped in `build.ts` AFTER extraction, never inside
   * the extractor: the extract cache is keyed by content hash, so an age computed
   * during parse would freeze on the day the file was last edited. */
  doc_age_days?: number;

  // meaning (Tier-2, one LLM call)
  summary_state: SummaryState;
  summary: string | null;
  crux: Crux | null;
}

/**
 * Kinds that represent a WHOLE FILE rather than something inside one: `file`
 * from the code tiers and `document` from the prose tier.
 *
 * Every consumer that used to test `kind === "file"` was really asking this
 * question, and the prose tier is what made the two diverge. Testing the literal
 * again at each site is how a doc ends up unsearchable by `grep` (its file node
 * is not in the searched set) while still being ranked by `ask` — inconsistencies
 * that read as bugs and are invisible in review. One predicate, one answer.
 */
export function isFileLevel(n: Pick<NodeV1, "kind">): boolean {
  return n.kind === "file" || n.kind === "document";
}

export type Relation =
  | "contains" // file → symbol, class → method (structural)
  | "calls" // function → function it invokes
  | "imports" // file → module
  | "references" // symbol → symbol it names but doesn't call
  | "implements" // TS: class → interface
  | "extends" // class → base class
  // Prose tier: a doc section → the code symbol it names (an inline `Foo.bar`
  // span, a fenced block, or a relative link into the tree). Deliberately its
  // own relation rather than a `references` edge: a doc citing a symbol is not
  // a dependency, so it must stay OUT of `WALK_RELATIONS` (see relations.ts) or
  // a README linking every module becomes the repo's top hub and evicts the
  // real code hotspots from `graft map`.
  | "documents"
  // Derived from VCS history, not from any parse: two files that repeatedly
  // change in the same commit. Catches coupling no AST can see — a proto and
  // its generated client, a config key and its reader, a schema and its
  // fixture. Also out of `WALK_RELATIONS`: it is evidence, not wiring, and
  // letting it into PageRank would let commit noise outrank real call edges.
  | "co_changed";

export interface EdgeV1 {
  source: string; // node id
  target: string; // node id, or an unresolved module string for imports
  relation: Relation;
  confidence: Confidence;
}

/** A ranking scope: a sub-project discovered by project-marker files (`package.json`,
 * `go.mod`, ...). `prefix` is a posix path relative to the graph root ("" = root scope);
 * `label` is the same value without a trailing slash (also "" for root); `markers` lists
 * which marker file(s) were found in that directory. See `src/graph/scopes.ts`. */
export interface ScopeV1 {
  prefix: string;
  label: string;
  markers: string[];
}

export interface GraphV1 {
  meta: {
    version: 1;
    nodeCount: number;
    edgeCount: number;
    languages: string[];
    /** Ranking scopes: posix path prefixes relative to the graph root, "" = root scope.
     * Absent (old graphs) ≡ [{ prefix: "", label: "" }]. Sorted by prefix length desc. */
    scopes?: ScopeV1[];
  };
  nodes: NodeV1[];
  edges: EdgeV1[];
}
