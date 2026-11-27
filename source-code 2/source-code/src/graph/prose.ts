/**
 * Prose tier — the documentation a repo writes about itself.
 *
 * Every other tier answers "what does the code do". This one answers "what was
 * it supposed to do, and what are we not allowed to do" — the question whose
 * answer is not recoverable by reading source, which is exactly why somebody
 * wrote it down. ADRs, PRDs, constraints docs, runbooks and READMEs were
 * previously invisible to graft: `listSourceFiles` keeps a file only when a
 * tree-sitter grammar claims its extension, and none claims `.md`.
 *
 * The shape is deliberately the same as the code tiers, because that is what
 * makes this additive rather than a subsystem: a document is a "file-like" node
 * and its headings are symbol-like nodes with spans. `cards`, `grep`,
 * `skeleton`, `savings` and the freshness fingerprint then work on prose with
 * no special-casing at all.
 *
 * Three things it emits that no other tier can:
 *   - **Section spans.** A heading owns everything down to the next heading of
 *     the same or higher level, so retrieval returns one H2 out of a sixty-page
 *     PRD instead of the file.
 *   - **`documents` edges.** An inline `` `QueueWorker.drain` ``, a fenced block,
 *     or a relative link into the tree becomes a resolved edge from the doc
 *     section to the symbol it is about — so `callers QueueWorker.drain` can
 *     surface the ADR explaining it next to the code calling it.
 *   - **Disjoint bodies.** A section's `body_text` is its OWN prose, stopping at
 *     the next heading of any level. Nesting the subtree's text into every
 *     ancestor would let one paragraph count three times in the IDF corpus and
 *     make the top-level heading of a long doc match everything.
 *
 * No grammar and no wasm: markdown headings are a line-level construct, and a
 * scanner that tracks fenced blocks and YAML frontmatter gets them exactly
 * right for a fraction of the load time. `$0`, deterministic, no model.
 */
import { contentHash } from "../util/id.js";
import { mintId, type RawEdge } from "./extract.js";
import type { Kind, NodeV1 } from "./types.js";

/** A prose language: its extensions and the heading syntax it uses. */
export interface ProseLang {
  name: string;
  exts: string[];
  /**
   * The character a heading of this format is marked with, repeated per level,
   * or null when the format underlines instead of prefixing (rST).
   *
   * Used only to render a section's `signature`, and it matters because that
   * string is shown as if it were the line in the file. Printing `## Settlement`
   * for an AsciiDoc file that says `== Settlement` is a small lie of exactly the
   * kind graft's file:line contract exists to avoid — a reader who searches for
   * what we printed will not find it.
   */
  marker: string | null;
}

/**
 * The registry. Markdown first because it is what repos actually hold; the
 * others are the same line-oriented shape with a different heading marker.
 *
 * `.mdx` is markdown with JSX interleaved — the JSX is not parsed (it is prose
 * to us), but its headings and links are ordinary markdown, so it indexes
 * usefully rather than not at all.
 */
export const PROSE_LANGS: readonly ProseLang[] = [
  { name: "markdown", exts: [".md", ".markdown", ".mdx", ".mdc"], marker: "#" },
  { name: "asciidoc", exts: [".adoc", ".asciidoc"], marker: "=" },
  // rST marks a heading by UNDERLINING the title, so there is no prefix to
  // reproduce; the signature is the title alone.
  { name: "restructuredtext", exts: [".rst"], marker: null },
];

const byExt = new Map<string, ProseLang>();
for (const l of PROSE_LANGS) for (const e of l.exts) byExt.set(e, l);

/** The prose language for a path, or null if no prose tier claims it. */
export function proseLangOf(path: string): ProseLang | null {
  const lower = path.toLowerCase();
  for (const [ext, l] of byExt) if (lower.endsWith(ext)) return l;
  return null;
}

/** Every file extension the prose tier claims. */
export function proseExtensions(): string[] {
  return PROSE_LANGS.flatMap((l) => l.exts);
}

/** Max chars of normalized prose stored per section for search. Prose is denser
 * in real query terms than code is, and sections are small, so this is generous
 * enough that a section is essentially never clipped. */
const MAX_SECTION_CHARS = 4000;
/** Cap for the document node's own preamble (text above the first heading). */
const MAX_PREAMBLE_CHARS = 4000;

/**
 * Most `documents` edges one section may emit.
 *
 * A doc that name-drops fifty symbols is an index, not an explanation, and
 * letting it wire itself to all fifty would recreate exactly the false-hub
 * problem `WALK_RELATIONS` excludes `documents` to avoid — in the one place
 * (`callers`) where the edges are actually surfaced. First N wins: a doc's
 * earliest references are its subject, the tail is usually a "see also" list.
 */
const MAX_EDGES_PER_SECTION = 12;

/**
 * Backticked words that are never a symbol reference worth an edge.
 *
 * Uniqueness in the repo-wide index (resolve.ts drops ambiguous names) filters
 * most noise on its own, but these are words a doc backticks constantly AND
 * which a repo plausibly defines exactly once — `config`, `build`, `test` — so
 * uniqueness would happily wire an architecture doc's every prose sentence into
 * one unlucky helper.
 */
const REFERENCE_STOPLIST = new Set([
  "true", "false", "null", "nil", "none", "undefined", "void", "self", "this",
  "npm", "npx", "yarn", "pnpm", "git", "cd", "ls", "rm", "mv", "cp", "sh", "bash", "zsh",
  "json", "yaml", "yml", "toml", "env", "http", "https", "url", "uri", "api", "id", "ok",
  "get", "post", "put", "patch", "delete", "head", "options",
  "string", "number", "boolean", "int", "float", "bool", "str", "dict", "list", "map", "set",
  "config", "build", "test", "tests", "run", "start", "stop", "main", "index", "src", "lib",
  "todo", "note", "warning", "example", "default", "type", "name", "value", "key", "data",
]);

/** A plausible code identifier: `Foo`, `foo_bar`, `Foo.bar`, `pkg.Fn`. Anything
 * with a space, a call paren, a path separator or shell punctuation is prose or
 * a command line, not a symbol name. */
const IDENTIFIER_RE = /^[A-Za-z_$][A-Za-z0-9_$]*(?:\.[A-Za-z_$][A-Za-z0-9_$]*)?$/;

/** Is this backtick span worth trying to resolve to a symbol? */
function isReferenceCandidate(text: string): boolean {
  const t = text.trim();
  if (t.length < 3 || t.length > 80) return false;
  if (!IDENTIFIER_RE.test(t)) return false;
  // A bare lowercase word is usually prose ("the `config` file"); require either
  // a dot-qualification, an underscore, or an internal capital — the shapes that
  // actually distinguish an identifier from an English word.
  const bare = !t.includes(".") && !t.includes("_") && !/[a-z][A-Z]/.test(t) && !/^[A-Z]/.test(t);
  if (bare) return false;
  const head = t.split(".")[0].toLowerCase();
  if (REFERENCE_STOPLIST.has(head) || REFERENCE_STOPLIST.has(t.toLowerCase())) return false;
  return true;
}

/** A heading found by the scanner. `level` is 1..6; `line` is 1-based. */
interface Heading {
  level: number;
  title: string;
  /** 1-based line of the heading itself. */
  line: number;
  /** 1-based line where this heading's own text starts (after any underline). */
  bodyStart: number;
}

const ATX_RE = /^(#{1,6})\s+(.*?)\s*#*\s*$/;
/** Setext: a text line underlined by `===` (H1) or `---` (H2). */
const SETEXT_RE = /^(=+|-+)\s*$/;
/** AsciiDoc uses `= Title` / `== Section`; rST underlines with punctuation runs. */
const ADOC_RE = /^(={1,6})\s+(.*?)\s*$/;
const RST_UNDERLINE_RE = /^([=\-`:.'"~^_*+#])\1{2,}\s*$/;

/**
 * Locate every heading, skipping fenced code blocks and YAML frontmatter.
 *
 * Fence tracking is the whole reason this is a scanner and not a regex sweep: a
 * `# comment` on the first line of a shell block inside a README is not a
 * section, and treating it as one would split the document at a line whose span
 * covers nothing meaningful.
 */
function findHeadings(lines: string[], lang: string): Heading[] {
  const headings: Heading[] = [];
  let fence: string | null = null;
  let i = 0;

  // YAML frontmatter: only when `---` is the very first line. A `---` anywhere
  // else is a thematic break (or a setext H2 underline), never frontmatter.
  if (lines[0]?.trim() === "---") {
    for (let j = 1; j < lines.length; j++) {
      if (lines[j].trim() === "---") {
        i = j + 1;
        break;
      }
    }
  }

  for (; i < lines.length; i++) {
    const raw = lines[i];
    const line = raw.trimEnd();
    const trimmed = line.trim();

    // Fenced code: ``` or ~~~ (at least three). A fence closes only on the same
    // marker character, so a ``` block containing ~~~ stays one block.
    const fenceMatch = /^\s{0,3}(`{3,}|~{3,})/.exec(line);
    if (fenceMatch) {
      const marker = fenceMatch[1][0];
      if (fence === null) fence = marker;
      else if (fence === marker) fence = null;
      continue;
    }
    if (fence !== null) continue;
    if (!trimmed) continue;

    if (lang === "asciidoc") {
      const m = ADOC_RE.exec(trimmed);
      if (m) headings.push({ level: m[1].length, title: m[2].trim(), line: i + 1, bodyStart: i + 2 });
      continue;
    }

    if (lang === "restructuredtext") {
      // rST marks a heading by underlining the *previous* line. Level is by
      // order of first appearance of each underline character, which is the
      // convention the format itself defines (no fixed char→level mapping).
      const next = lines[i + 1]?.trimEnd() ?? "";
      if (RST_UNDERLINE_RE.test(next) && next.trim().length >= trimmed.length) {
        headings.push({ level: rstLevel(next.trim()[0]), title: trimmed, line: i + 1, bodyStart: i + 3 });
        i++; // consume the underline
      }
      continue;
    }

    const atx = ATX_RE.exec(trimmed);
    if (atx) {
      headings.push({ level: atx[1].length, title: atx[2].trim(), line: i + 1, bodyStart: i + 2 });
      continue;
    }

    // Setext, markdown only: this line is a title if the NEXT is an underline.
    // Guarded on a non-empty title so a `---` thematic break after a blank line
    // cannot promote an unrelated paragraph into a heading.
    const next = lines[i + 1]?.trim() ?? "";
    if (SETEXT_RE.test(next) && next.length >= 3) {
      headings.push({ level: next[0] === "=" ? 1 : 2, title: trimmed, line: i + 1, bodyStart: i + 3 });
      i++;
    }
  }
  return headings;
}

/** rST heading levels are positional: first char seen is level 1, and so on.
 * Reset per call via the closure below so two files can't share state. */
let rstOrder: string[] = [];
function rstLevel(ch: string): number {
  const at = rstOrder.indexOf(ch);
  if (at >= 0) return at + 1;
  rstOrder.push(ch);
  return Math.min(rstOrder.length, 6);
}

/**
 * The first sentence of a chunk of prose, as the node's summary.
 *
 * The Tier-2 meaning layer exists because code does not say what it does in
 * English. Prose already does — so paying a model to summarize a paragraph that
 * IS a summary is pure waste, and on a docs-heavy repo it would be a large share
 * of a `--deep` bill. Taking the opening sentence is free, deterministic, and
 * closer to the author's intent than a paraphrase would be.
 *
 * This is why prose nodes ship `summary_state: "ready"`: not "already
 * summarized by an LLM", but "there is nothing an LLM could add".
 */
function leadSentence(text: string, max = 200): string | null {
  const flat = text.replace(/\s+/g, " ").trim();
  if (!flat) return null;
  // A sentence ends at ".!?" followed by a space — not at the dot inside
  // `config.json` or `v1.2`, which a bare /[.!?]/ split would break on.
  const m = /^(.{10,}?[.!?])(?:\s|$)/.exec(flat);
  const first = (m ? m[1] : flat).trim();
  return first.length > max ? `${first.slice(0, max - 1)}…` : first;
}

/** Whitespace-collapsed, capped text — same contract as the code tiers'
 * `searchBody`: search-only, never handed to the agent (which reads verbatim
 * source via `--source`). */
function searchText(text: string, max: number): string {
  const norm = text.replace(/\s+/g, " ").trim();
  return norm.length > max ? norm.slice(0, max) : norm;
}

/**
 * Strip the markup that would otherwise become search tokens: fence bodies,
 * link URLs (the link *text* stays — it is prose), and heading markers.
 *
 * Fence bodies go because a doc quoting a 40-line config would otherwise rank
 * as if it defined every key in it.
 */
function proseOnly(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/~~~[\s\S]*?~~~/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "");
}

/**
 * Symbol names a chunk of doc text refers to, in first-seen order.
 *
 * Three sources, all of which mean "this doc is talking about that code":
 * inline code spans, the first identifier-shaped token on each line of a fenced
 * block, and `[[wikilink]]` targets.
 */
function referencedNames(text: string): string[] {
  const names: string[] = [];
  const seen = new Set<string>();
  const push = (raw: string): void => {
    const t = raw.trim();
    if (!isReferenceCandidate(t) || seen.has(t)) return;
    seen.add(t);
    names.push(t);
  };

  for (const m of text.matchAll(/`([^`\n]+)`/g)) push(m[1]);
  for (const m of text.matchAll(/\[\[([^\]|\n]+)(?:\|[^\]\n]*)?\]\]/g)) push(m[1]);
  // Fenced blocks: take identifier-shaped words that look like definitions or
  // calls, not every token. `Foo.bar(` and `class Foo` are signal; `const x` is not.
  for (const block of text.matchAll(/```[^\n]*\n([\s\S]*?)```/g)) {
    for (const m of block[1].matchAll(/\b([A-Z][A-Za-z0-9_$]*(?:\.[A-Za-z_$][A-Za-z0-9_$]*)?)\s*\(/g)) push(m[1]);
  }
  return names;
}

/** Relative links into the repo tree (`[why](../src/queue.ts)`), which resolve
 * as file targets rather than by name. External URLs and anchors are skipped. */
function linkedPaths(text: string): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const m of text.matchAll(/\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
    const href = m[1].split("#")[0].trim();
    if (!href || seen.has(href)) continue;
    if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith("//") || href.startsWith("#")) continue;
    seen.add(href);
    out.push(href);
  }
  return out;
}

/** A heading title reduced to a stable id segment: spaces to dashes, markup and
 * punctuation dropped. Mirrors the anchor slug a markdown renderer would emit,
 * so an id is guessable from a doc's own table of contents. */
export function sectionSlug(title: string): string {
  return (
    title
      .replace(/`([^`]*)`/g, "$1")
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/[^\w\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .slice(0, 80) || "section"
  );
}

export interface ProseResult {
  nodes: NodeV1[];
  rawEdges: RawEdge[];
}

/**
 * Extract one prose file into a document node plus one node per heading.
 *
 * Spans cover the heading's whole subtree (down to the next heading of the same
 * or higher level) so `--source` returns a complete section; `body_text` covers
 * only the section's own prose (down to the next heading of ANY level) so the
 * IDF corpus counts each paragraph once.
 */
export function extractProse(rel: string, source: string, lang: string): ProseResult {
  rstOrder = [];
  // `?? "#"` would be wrong here: rST's marker is DELIBERATELY null (it
  // underlines rather than prefixes), and nullish-coalescing cannot tell that
  // from "no such language". Look the row up first, then read its marker.
  const row = PROSE_LANGS.find((l) => l.name === lang);
  const marker = row ? row.marker : "#";
  const lines = source.split("\n");
  const total = Math.max(1, lines.length);
  const headings = findHeadings(lines, lang);
  const minted = new Set<string>();

  const preambleEnd = headings.length ? headings[0].line - 1 : lines.length;
  const preamble = proseOnly(lines.slice(0, preambleEnd).join("\n"));

  const fileNode: NodeV1 = {
    id: rel,
    name: rel.split("/").pop() ?? rel,
    kind: "document",
    path: rel,
    span: `L1-L${total}`,
    // The document's "signature" is its title: the H1 when it has one, else the
    // filename. Makes `skeleton` and card headers read like a table of contents.
    signature: headings.find((h) => h.level === 1)?.title ?? null,
    exported: true,
    origin: "prose",
    body_hash: contentHash(source),
    chars: Buffer.byteLength(source),
    body_text: searchText(preamble, MAX_PREAMBLE_CHARS),
    summary_state: "ready",
    summary: leadSentence(preamble),
    crux: null,
  };
  minted.add(rel);

  const nodes: NodeV1[] = [fileNode];
  const rawEdges: RawEdge[] = [];

  // Stack of open ancestors, so `contains` nests H3 under its H2 rather than
  // under the file — the same file → class → method shape the code tiers emit.
  const open: { level: number; id: string }[] = [];

  headings.forEach((h, idx) => {
    // Subtree end: the line before the next heading at the same or higher level.
    let end = lines.length;
    for (let j = idx + 1; j < headings.length; j++) {
      if (headings[j].level <= h.level) {
        end = headings[j].line - 1;
        break;
      }
    }
    // Own-text end: the line before the very next heading, whatever its level.
    const ownEnd = idx + 1 < headings.length ? headings[idx + 1].line - 1 : lines.length;

    const id = mintId(`${rel}#${sectionSlug(h.title)}`, minted);
    const subtree = lines.slice(h.line - 1, end).join("\n");
    const own = lines.slice(h.bodyStart - 1, Math.max(h.bodyStart - 1, ownEnd)).join("\n");

    nodes.push({
      id,
      name: h.title,
      kind: "section",
      path: rel,
      span: `L${h.line}-L${Math.max(h.line, end)}`,
      signature: marker ? `${marker.repeat(h.level)} ${h.title}` : h.title,
      exported: h.level <= 2,
      origin: "prose",
      body_hash: contentHash(subtree),
      body_text: searchText(proseOnly(own), MAX_SECTION_CHARS),
      summary_state: "ready",
      summary: leadSentence(proseOnly(own)),
      crux: null,
    });

    while (open.length && open[open.length - 1].level >= h.level) open.pop();
    const parent = open.length ? open[open.length - 1].id : rel;
    rawEdges.push({ source: parent, relation: "contains", file: rel, targetId: id });
    open.push({ level: h.level, id });

    // `documents` edges from this section's own text. Resolution (and the
    // drop-if-ambiguous rule) lives in resolve.ts, exactly like a call edge.
    let budget = MAX_EDGES_PER_SECTION;
    for (const name of referencedNames(own)) {
      if (budget-- <= 0) break;
      rawEdges.push({ source: id, relation: "documents", file: rel, name });
    }
    for (const href of linkedPaths(own)) {
      if (budget-- <= 0) break;
      rawEdges.push({ source: id, relation: "documents", file: rel, specifier: href });
    }
  });

  // A document with no headings at all (a plain NOTES.md) still gets its own
  // references, hung off the file node — otherwise the most common shape of
  // small doc contributes no edges whatsoever.
  if (!headings.length) {
    let budget = MAX_EDGES_PER_SECTION;
    for (const name of referencedNames(source)) {
      if (budget-- <= 0) break;
      rawEdges.push({ source: rel, relation: "documents", file: rel, name });
    }
    for (const href of linkedPaths(source)) {
      if (budget-- <= 0) break;
      rawEdges.push({ source: rel, relation: "documents", file: rel, specifier: href });
    }
  }

  return { nodes, rawEdges };
}

/** Kinds the prose tier emits — the membership test every consumer that needs
 * to tell docs from code (two-band `ask`, map hub exclusion, `callers`
 * labelling) shares, so they can never drift apart. */
const PROSE_KINDS: ReadonlySet<Kind> = new Set<Kind>(["document", "section"]);

/** Is this a prose-tier node? Checks `origin` first (authoritative, set at
 * extraction) and falls back to `kind` for graphs written before `origin`
 * carried a "prose" value. */
export function isProseNode(n: Pick<NodeV1, "kind" | "origin">): boolean {
  return n.origin === "prose" || PROSE_KINDS.has(n.kind);
}
