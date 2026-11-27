"""Shared helpers for the AEO skill scripts. Standard library only, Python 3.9+.

Everything here fetches and parses the way a non-JavaScript AI crawler does: plain HTTP,
raw HTML, no rendering. That is deliberate -- it is the whole point of the diagnosis.
"""

import gzip
import json
import re
import ssl
import urllib.error
import urllib.parse
import urllib.request
from html.parser import HTMLParser

DEFAULT_UA = "Mozilla/5.0 (compatible; AEO-Audit/1.0; +https://example.com/aeo-audit)"

# Bot catalogue. class: training | search | user | mixed.
AI_BOTS = [
    ("GPTBot", "OpenAI", "training"),
    ("OAI-SearchBot", "OpenAI", "search"),
    ("ChatGPT-User", "OpenAI", "user"),
    ("ClaudeBot", "Anthropic", "training"),
    ("anthropic-ai", "Anthropic", "training"),
    ("Claude-SearchBot", "Anthropic", "search"),
    ("Claude-User", "Anthropic", "user"),
    ("PerplexityBot", "Perplexity", "search"),
    ("Perplexity-User", "Perplexity", "user"),
    ("Googlebot", "Google", "search"),
    ("Google-Extended", "Google", "training"),
    ("Bingbot", "Microsoft", "search"),
    ("Applebot", "Apple", "search"),
    ("Applebot-Extended", "Apple", "training"),
    ("Amazonbot", "Amazon", "search"),
    ("Meta-ExternalAgent", "Meta", "training"),
    ("CCBot", "Common Crawl", "training"),
    ("Bytespider", "ByteDance", "training"),
    ("cohere-ai", "Cohere", "mixed"),
    ("YouBot", "You.com", "search"),
    ("Diffbot", "Diffbot", "mixed"),
    ("Timpibot", "Timpi", "mixed"),
]

# Blocking one of these removes you from that engine's answers entirely.
CRITICAL_SEARCH_BOTS = {
    "OAI-SearchBot", "Claude-SearchBot", "PerplexityBot", "Googlebot", "Bingbot",
}

ANAPHORA = [
    "it", "this", "that", "these", "those", "they", "them", "their", "its",
    "he", "she", "his", "her", "such", "here", "there",
    "additionally", "however", "also", "moreover", "furthermore", "therefore",
    "thus", "hence", "meanwhile", "consequently", "instead", "otherwise",
    "the above", "the former", "the latter", "the following", "as mentioned",
    "as noted", "as described", "in addition", "on the other hand",
]

QUESTION_STARTS = (
    "what", "how", "why", "when", "where", "who", "which", "is", "are", "can",
    "do", "does", "should", "will", "would", "did", "has", "have",
)

VAGUE_HEADINGS = {
    "overview", "introduction", "intro", "about", "background", "benefits",
    "features", "summary", "conclusion", "details", "more", "info",
    "information", "getting started", "learn more", "our approach", "why us",
    "solutions", "products", "services", "resources",
}

SPA_MARKERS = [
    ("__NEXT_DATA__", "Next.js"),
    ("id=\"root\"", "React root"),
    ("id=\"__nuxt\"", "Nuxt"),
    ("id=\"app\"", "Vue/generic app root"),
    ("ng-version", "Angular"),
    ("data-reactroot", "React"),
    ("window.__INITIAL_STATE__", "client hydration state"),
    ("__remixContext", "Remix"),
    ("svelte-", "Svelte"),
]


def fetch(url, ua=DEFAULT_UA, timeout=20, max_redirects=5):
    """Fetch a URL. Returns dict with status, url, headers, body, error, redirects."""
    out = {
        "requested_url": url, "url": url, "status": None, "headers": {},
        "body": "", "error": None, "redirects": 0, "elapsed_ms": None,
    }
    ctx = ssl.create_default_context()
    ctx.check_hostname = False
    ctx.verify_mode = ssl.CERT_NONE  # audit tool: report TLS issues, don't die on them

    import time
    start = time.time()
    current = url
    for hop in range(max_redirects + 1):
        req = urllib.request.Request(current, headers={
            "User-Agent": ua,
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Encoding": "gzip",
            "Accept-Language": "en-US,en;q=0.9",
        })
        try:
            with urllib.request.urlopen(req, timeout=timeout, context=ctx) as resp:
                raw = resp.read()
                if resp.headers.get("Content-Encoding") == "gzip":
                    try:
                        raw = gzip.decompress(raw)
                    except Exception:
                        pass
                charset = resp.headers.get_content_charset() or "utf-8"
                out["status"] = resp.status
                out["url"] = resp.geturl()
                out["headers"] = {k.lower(): v for k, v in resp.headers.items()}
                out["body"] = raw.decode(charset, errors="replace")
                out["redirects"] = hop
                break
        except urllib.error.HTTPError as e:
            if e.code in (301, 302, 303, 307, 308) and hop < max_redirects:
                loc = e.headers.get("Location")
                if loc:
                    current = urllib.parse.urljoin(current, loc)
                    continue
            raw = b""
            try:
                raw = e.read()
            except Exception:
                pass
            out["status"] = e.code
            out["url"] = current
            out["headers"] = {k.lower(): v for k, v in (e.headers or {}).items()}
            out["body"] = raw.decode("utf-8", errors="replace")
            out["error"] = "HTTP %s" % e.code
            out["redirects"] = hop
            break
        except Exception as e:  # noqa: BLE001 - audit tool reports, never crashes
            out["error"] = "%s: %s" % (type(e).__name__, e)
            out["url"] = current
            break
    out["elapsed_ms"] = int((time.time() - start) * 1000)
    return out


class DocParser(HTMLParser):
    """Extracts the structure an AI crawler would see from raw HTML."""

    # NOTE: <head> is deliberately NOT skipped -- title, meta and canonical live there.
    # Its only text-bearing child is <title>, which is captured separately.
    SKIP = {"script", "style", "noscript", "template", "svg", "iframe"}
    BOILERPLATE = {"nav", "footer", "header", "aside"}
    BLOCKISH = {
        "p", "div", "section", "article", "li", "tr", "br", "blockquote", "pre",
        "h1", "h2", "h3", "h4", "h5", "h6", "td", "th", "figcaption", "main",
    }

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.title = ""
        self.meta = {}
        self.canonical = ""
        self.lang = ""
        self.jsonld = []
        self.stream = []          # ("h", level, text, boilerplate) | ("t", text, boilerplate)
        self.links = []           # (href, anchor_text, rel)
        self.images = []          # (src, alt)
        self.counts = {
            "table": 0, "ul": 0, "ol": 0, "li": 0, "th": 0,
            "noscript": 0, "iframe": 0, "form": 0, "video": 0, "time": 0,
        }
        self.time_values = []
        self._skip_depth = 0
        self._boiler_depth = 0
        self._in_title = False
        self._in_ldjson = False
        self._ld_buf = []
        self._heading = None      # (level, [parts])
        self._buf = []
        self._link = None         # (href, rel, [parts])

    # -- helpers ---------------------------------------------------------
    def _flush_text(self):
        text = _norm(" ".join(self._buf))
        self._buf = []
        if text:
            self.stream.append(("t", text, self._boiler_depth > 0))

    def _flush_heading(self):
        if self._heading is None:
            return
        level, parts = self._heading
        self._heading = None
        text = _norm(" ".join(parts))
        if text:
            self.stream.append(("h", level, text, self._boiler_depth > 0))

    # -- HTMLParser API --------------------------------------------------
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "html" and a.get("lang"):
            self.lang = a["lang"]
        if tag == "script" and (a.get("type") or "").lower() == "application/ld+json":
            self._in_ldjson = True
            self._ld_buf = []
            return
        if tag in self.SKIP:
            self._skip_depth += 1
            if tag in self.counts:
                self.counts[tag] += 1
            return
        if self._skip_depth:
            return
        if tag in self.BOILERPLATE:
            self._boiler_depth += 1
        if tag == "title":
            self._in_title = True
        elif tag == "meta":
            key = (a.get("name") or a.get("property") or a.get("http-equiv") or "").lower()
            if key:
                self.meta[key] = a.get("content", "")
        elif tag == "link" and "canonical" in (a.get("rel") or "").lower():
            self.canonical = a.get("href", "")
        elif tag == "time":
            self.counts["time"] += 1
            if a.get("datetime"):
                self.time_values.append(a["datetime"])
        elif tag == "a":
            self._link = (a.get("href", ""), a.get("rel", ""), [])
        elif tag == "img":
            self.images.append((a.get("src", ""), a.get("alt")))
        elif re.fullmatch(r"h[1-6]", tag):
            self._flush_text()
            self._heading = (int(tag[1]), [])
        elif tag in self.counts:
            self.counts[tag] += 1
        if tag in self.BLOCKISH:
            self._buf.append(" ")

    def handle_endtag(self, tag):
        if tag == "script" and self._in_ldjson:
            self._in_ldjson = False
            blob = "".join(self._ld_buf).strip()
            if blob:
                try:
                    self.jsonld.append(json.loads(blob))
                except Exception:
                    self.jsonld.append({"__parse_error__": blob[:200]})
            return
        if tag in self.SKIP:
            self._skip_depth = max(0, self._skip_depth - 1)
            return
        if self._skip_depth:
            return
        if tag in self.BOILERPLATE:
            self._boiler_depth = max(0, self._boiler_depth - 1)
        if tag == "title":
            self._in_title = False
        elif tag == "a" and self._link is not None:
            href, rel, parts = self._link
            self.links.append((href, _norm(" ".join(parts)), rel))
            self._link = None
        elif re.fullmatch(r"h[1-6]", tag):
            self._flush_heading()

    def handle_data(self, data):
        if self._in_ldjson:
            self._ld_buf.append(data)
            return
        if self._skip_depth:
            return
        if self._in_title:
            self.title += data
            return
        if self._heading is not None:
            self._heading[1].append(data)
        else:
            self._buf.append(data)
        if self._link is not None:
            self._link[2].append(data)

    def close(self):
        super().close()
        self._flush_heading()
        self._flush_text()
        self.title = _norm(self.title)


def _norm(s):
    return re.sub(r"\s+", " ", s or "").strip()


def parse_html(html):
    p = DocParser()
    try:
        p.feed(html)
    except Exception:
        pass
    try:
        p.close()
    except Exception:
        pass
    return p


def visible_text(html, include_boilerplate=True):
    p = parse_html(html)
    parts = []
    for node in p.stream:
        if node[0] == "h":
            _, _, text, boiler = node
        else:
            _, text, boiler = node
        if boiler and not include_boilerplate:
            continue
        parts.append(text)
    return _norm(" ".join(parts))


def chunk_document(parser, min_level=2, max_level=3, skip_boilerplate=True):
    """Group the parsed stream into retrieval-style chunks, split on H2/H3."""
    chunks = []
    current = {"heading": None, "level": None, "text": []}
    for node in parser.stream:
        if node[0] == "h":
            _, level, text, boiler = node
            if boiler and skip_boilerplate:
                continue
            if min_level <= level <= max_level:
                if current["heading"] is not None or current["text"]:
                    chunks.append(current)
                current = {"heading": text, "level": level, "text": []}
            else:
                current["text"].append(text)
        else:
            _, text, boiler = node
            if boiler and skip_boilerplate:
                continue
            current["text"].append(text)
    if current["heading"] is not None or current["text"]:
        chunks.append(current)
    for c in chunks:
        c["body"] = _norm(" ".join(c["text"]))
        del c["text"]
    return [c for c in chunks if c["body"] or c["heading"]]


def chunk_markdown(text):
    """Same chunk shape, for local markdown files."""
    chunks = []
    current = {"heading": None, "level": None, "lines": []}
    in_fence = False
    for line in text.splitlines():
        fence = line.strip().startswith("```")
        if fence:
            in_fence = not in_fence
        m = None if in_fence or fence else re.match(r"^(#{1,6})\s+(.*)$", line)
        if m and len(m.group(1)) in (2, 3):
            if current["heading"] is not None or current["lines"]:
                chunks.append(current)
            current = {"heading": _norm(m.group(2)), "level": len(m.group(1)), "lines": []}
        elif m:
            current["lines"].append(_norm(m.group(2)))
        else:
            current["lines"].append(line)
    if current["heading"] is not None or current["lines"]:
        chunks.append(current)
    for c in chunks:
        body = "\n".join(c["lines"])
        body = re.sub(r"```.*?```", " ", body, flags=re.S)      # code blocks aren't prose
        body = re.sub(r"!?\[([^\]]*)\]\([^)]*\)", r"\1", body)  # links -> anchor text
        body = re.sub(r"[*_`>#|-]+", " ", body)
        c["body"] = _norm(body)
        del c["lines"]
    return [c for c in chunks if c["body"] or c["heading"]]


def sentences(text):
    parts = re.split(r"(?<=[.!?])\s+(?=[A-Z0-9])", text or "")
    return [s.strip() for s in parts if s.strip()]


def words(text):
    return re.findall(r"[A-Za-z0-9][A-Za-z0-9'\-]*", text or "")


def flatten_jsonld(blobs):
    """Yield every node in the JSON-LD graph, including nested @graph entries."""
    out = []

    def walk(node):
        if isinstance(node, list):
            for n in node:
                walk(n)
        elif isinstance(node, dict):
            if "@graph" in node:
                walk(node["@graph"])
            if "@type" in node:
                out.append(node)
            for v in node.values():
                if isinstance(v, (dict, list)):
                    walk(v)
    walk(blobs)
    return out


def jsonld_types(blobs):
    types = set()
    for node in flatten_jsonld(blobs):
        t = node.get("@type")
        if isinstance(t, list):
            types.update(str(x) for x in t)
        elif t:
            types.add(str(t))
    return types


def parse_robots(text):
    """Parse robots.txt into {user_agent_lower: {'allow': [...], 'disallow': [...]}}."""
    groups = {}
    agents = []
    pending_agent = True
    for raw in (text or "").splitlines():
        line = raw.split("#", 1)[0].strip()
        if not line or ":" not in line:
            continue
        field, _, value = line.partition(":")
        field = field.strip().lower()
        value = value.strip()
        if field == "user-agent":
            if not pending_agent:
                agents = []
                pending_agent = True
            agents.append(value.lower())
            groups.setdefault(value.lower(), {"allow": [], "disallow": []})
        elif field in ("allow", "disallow") and agents:
            pending_agent = False
            for a in agents:
                groups[a][field].append(value)
    return groups


def robots_verdict(groups, bot):
    """Resolve allow/block for one bot. robots.txt is first-match-wins per agent group."""
    key = bot.lower()
    group = groups.get(key)
    matched = key
    if group is None:
        group = groups.get("*")
        matched = "*"
    if group is None:
        return {"bot": bot, "allowed": True, "matched_group": None, "reason": "no matching group"}
    # An explicit `Allow: /` beats a blanket `Disallow: /` (longest-match ties go to Allow).
    blocked_all = any(d.strip() == "/" for d in group["disallow"])
    allow_all = any(a.strip() == "/" for a in group["allow"])
    if blocked_all and not allow_all:
        return {"bot": bot, "allowed": False, "matched_group": matched,
                "reason": "Disallow: / in group '%s'" % matched}
    partial = [d for d in group["disallow"] if d.strip() not in ("", "/")]
    return {
        "bot": bot, "allowed": True, "matched_group": matched,
        "reason": "allowed" + (" (partial disallows: %s)" % ", ".join(partial[:5]) if partial else ""),
        "partial_disallows": partial,
    }


def same_host(url, root):
    try:
        return urllib.parse.urlparse(url).netloc.lower() == urllib.parse.urlparse(root).netloc.lower()
    except Exception:
        return False


def normalize_url(base, href):
    if not href:
        return None
    href = href.strip()
    if href.startswith(("mailto:", "tel:", "javascript:", "#")):
        return None
    try:
        u = urllib.parse.urljoin(base, href)
        u, _ = urllib.parse.urldefrag(u)
        return u
    except Exception:
        return None


def pct(n, d):
    return 0.0 if not d else round(100.0 * n / d, 1)


def bar(score, width=20):
    filled = int(round(width * max(0.0, min(100.0, score)) / 100.0))
    return "█" * filled + "░" * (width - filled)
