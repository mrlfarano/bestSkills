#!/usr/bin/env python3
"""secret_guard.py — feed low-entropy literals to agit's device-local secret vault.

agit projects registered literals into {{AGIT_SECRET_V1:...}} placeholders at
`agit commit`. Its own heuristics catch shaped keys (sk_live_..., AKIA..., JWTs)
but not passphrases like "purple monkey dishwasher". This script registers those,
byte-exactly, without ever printing a value to stdout/stderr or putting one in argv.

Subcommands
  check                  vault usable? (run before relying on any of this)
  bootstrap [DIR]        register the secrets already sitting in the project's files
  add LABEL              register one literal read from stdin (no trailing-newline trap)
  verify [DIR]           grep the bound agit repo's git objects for surviving plaintext

Exit codes: 0 ok · 1 something needs a human · 2 misuse/environment
"""

from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

MIN_BYTES = 8          # agit's own floor for a rule without --allow-short
SHORT_FLOOR = 4        # agit's floor with --allow-short

# --- what counts as a secret -------------------------------------------------

SECRET_KEY = re.compile(
    r"(pass(word|wd|phrase)?|pwd|secret|token|credential|auth|private[_-]?key"
    r"|api[_-]?key|access[_-]?key|client[_-]?secret|salt|signing|signature"
    r"|session[_-]?key|cookie[_-]?secret|dsn|webhook|licen[cs]e[_-]?key"
    r"|service[_-]?account|refresh[_-]?token|bearer|encryption)",
    re.I,
)
# public-by-design values: registering them only makes history unreadable
PUBLIC_KEY = re.compile(r"(public|publishable|anon[_-]?key|_pub$|client[_-]?id)", re.I)
# a URL/DSN carrying inline credentials — the inner password is the real secret
URL_CREDS = re.compile(r"^[a-z][a-z0-9+.-]*://(?P<user>[^:/?#@\s]+):(?P<pw>[^@/?#\s]+)@", re.I)

PLACEHOLDER = re.compile(
    r"^(your[_-]|my[_-]|some[_-]|the[_-])|^(changeme|change[_-]me|replace|placeholder|example"
    r"|dummy|sample|todo|tbd|none|null|nil|n/?a|xxx+|\.\.\.|\*+)$"
    r"|^[<${].*[>}]$|(here|goes[_-]here|_here)$",
    re.I,
)
NOT_A_SECRET = {
    "true", "false", "yes", "no", "on", "off", "development", "production",
    "staging", "test", "local", "localhost", "debug", "info", "warn", "error",
    "utf-8", "utf8", "postgres", "mysql", "sqlite", "redis", "memory",
}
BARE_PATH = re.compile(r"^(/|~/|\./|[a-z]:\\)", re.I)
BARE_HOST_OR_URL = re.compile(r"^([a-z][a-z0-9+.-]*://)?[a-z0-9.-]+(:\d+)?(/[^\s]*)?$", re.I)

ENV_NAMES = (".env", ".envrc")
JSON_HINT = re.compile(r"(secret|credential|appsettings|service[_-]?account|firebase)", re.I)
SKIP_DIRS = {
    ".git", ".agit", "node_modules", "vendor", "dist", "build", ".next", ".venv",
    "venv", "__pycache__", ".cache", "target", "coverage", ".turbo",
}
EXAMPLE_SUFFIX = re.compile(r"\.(example|sample|template|dist|defaults?)$", re.I)


# --- agit plumbing -----------------------------------------------------------


def agit_bin() -> str:
    found = os.environ.get("AGIT_BIN") or shutil.which("agit")
    if not found:
        die("agit is not on PATH. Install it, then re-run.", 2)
    return found


def die(msg: str, code: int = 1) -> "None":
    print(f"error {msg}", file=sys.stderr)
    raise SystemExit(code)


def agit_json(args: list[str], stdin: bytes | None = None) -> tuple[bool, dict]:
    """Run agit with --json. Never place a secret in args; pass it via stdin."""
    proc = subprocess.run(
        [agit_bin(), *args, "--json", "--no-tui"],
        input=stdin,
        capture_output=True,
    )
    raw = proc.stdout.decode("utf-8", "replace").strip()
    start = raw.find("{")
    try:
        doc = json.loads(raw[start:]) if start >= 0 else {}
    except json.JSONDecodeError:
        doc = {}
    return (doc.get("ok") is True and proc.returncode == 0), doc


def stderr_text(doc: dict) -> str:
    return " ".join(d.get("message", "") for d in doc.get("diagnostics", {}).get("stderr", []))


def register(value: str, label: str, allow_short: bool = False) -> tuple[str, str]:
    """Register one literal. Returns (status, label_used). Never logs the value."""
    raw = value.encode("utf-8")
    if len(raw) < SHORT_FLOOR:
        return "too-short", label
    short = allow_short or len(raw) < MIN_BYTES

    for attempt in range(1, 10):
        used = label if attempt == 1 else f"{label}#{attempt}"
        args = ["secrets", "add", used, "--stdin"]
        if short:
            args.append("--allow-short")
        ok, doc = agit_json(args, stdin=raw)
        if ok:
            return "registered", used
        err = stderr_text(doc)
        if "exact secret is already registered" in err:
            return "already-protected", used  # agit dedupes by value, not by label
        if "already exists" in err:
            continue  # label taken by a different value -> next suffix
        if "--allow-short" in err and not short:
            short = True
            continue
        return f"failed: {err or 'unknown error'}", used
    return "failed: could not find a free label", label


# --- candidate discovery -----------------------------------------------------


def parse_env(text: str) -> list[tuple[str, str]]:
    out = []
    for line in text.splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        line = re.sub(r"^export\s+", "", line)
        if "=" not in line:
            continue
        key, _, val = line.partition("=")
        key, val = key.strip(), val.strip()
        if len(val) >= 2 and val[0] == val[-1] and val[0] in "\"'":
            val = val[1:-1]
        else:
            val = val.split(" #", 1)[0].split("\t#", 1)[0].strip()
        if key and val:
            out.append((key, val))
    return out


def parse_json_file(text: str) -> list[tuple[str, str]]:
    try:
        doc = json.loads(text)
    except json.JSONDecodeError:
        return []
    out: list[tuple[str, str]] = []

    def walk(node, path: str) -> None:
        if isinstance(node, dict):
            for k, v in node.items():
                walk(v, f"{path}.{k}" if path else str(k))
        elif isinstance(node, list):
            for i, v in enumerate(node):
                walk(v, f"{path}[{i}]")
        elif isinstance(node, str) and node:
            out.append((path, node))

    walk(doc, "")
    return out


def candidate_files(root: Path) -> list[Path]:
    hits: list[Path] = []
    for path in sorted(root.rglob("*")):
        if not path.is_file() or path.is_symlink():
            continue
        if any(part in SKIP_DIRS for part in path.relative_to(root).parts[:-1]):
            continue
        name = path.name
        if EXAMPLE_SUFFIX.search(name):
            continue  # .env.example holds placeholders, not secrets
        if name in ENV_NAMES or name.startswith(".env") or name.endswith(".env"):
            hits.append(path)
        elif name.endswith(".json") and JSON_HINT.search(name):
            hits.append(path)
    return hits


def judge(key: str, value: str) -> tuple[bool, str]:
    """Should this key/value pair become a vault rule? (decide, reason)"""
    leaf = key.rsplit(".", 1)[-1]
    creds = URL_CREDS.match(value)
    keyed = bool(SECRET_KEY.search(leaf))

    if PUBLIC_KEY.search(leaf) and not creds:
        return False, "public-by-design key name"
    if not keyed and not creds:
        return False, "key name does not look like a secret"
    if PLACEHOLDER.search(value) or value.lower() in NOT_A_SECRET:
        return False, "placeholder or non-secret value"
    if value.isdigit():
        return False, "numeric value"
    if not creds and BARE_PATH.match(value):
        return False, "filesystem path"
    if not creds and not keyed and BARE_HOST_OR_URL.match(value):
        return False, "host or URL without credentials"
    n = len(value.encode("utf-8"))
    if n < SHORT_FLOOR:
        return False, f"{n} bytes: too short for any rule"
    if n < MIN_BYTES:
        return False, f"{n} bytes: needs --allow-short; register by hand after reading the risk"
    return True, ""


def slug(text: str) -> str:
    return re.sub(r"[^a-zA-Z0-9]+", "-", text).strip("-").lower()[:48] or "value"


# --- subcommands -------------------------------------------------------------


def cmd_check(_args) -> int:
    ok, doc = agit_json(["secrets", "status"])
    if not ok:
        err = stderr_text(doc)
        print(f"vault  UNUSABLE — {err or 'unknown error'}")
        if "keychain" in err.lower() or "authoriz" in err.lower():
            print("       macOS blocks Keychain prompts in a non-interactive session.")
            print("       Ask the user to run `agit secrets status` in their own terminal")
            print("       and choose Always Allow, or switch to a file keystore:")
            print("         agit config secrets.keystore file")
        return 1
    rules = (doc.get("result", {}).get("value") or {}).get("rules", 0)
    print(f"vault  ok · {rules} registered rule(s)")
    ok2, doc2 = agit_json(["config", "commit.auto"])
    lines = (doc2.get("result", {}) or {}).get("lines") or []
    if ok2 and lines:
        print(f"commit.auto  {' '.join(lines)}")
    return 0


def cmd_bootstrap(args) -> int:
    root = Path(args.dir).resolve()
    if not root.is_dir():
        die(f"{root} is not a directory", 2)
    if cmd_check(argparse.Namespace()) != 0:
        return 1

    rows: list[tuple[str, str, str]] = []
    needs_human = False
    for path in candidate_files(root):
        rel = path.relative_to(root).as_posix()
        try:
            text = path.read_text("utf-8", "replace")
        except OSError as exc:
            rows.append((rel, "-", f"unreadable: {exc.strerror}"))
            continue
        pairs = parse_json_file(text) if path.name.endswith(".json") else parse_env(text)
        for key, value in pairs:
            decide, reason = judge(key, value)
            if not decide:
                rows.append((rel, key, f"skipped ({reason})"))
                if "--allow-short" in reason:
                    needs_human = True
                continue
            targets = [(value, f"{rel}:{key}")]
            creds = URL_CREDS.match(value)
            if creds and len(creds.group("pw").encode()) >= MIN_BYTES:
                targets.append((creds.group("pw"), f"{rel}:{key}:inline-password"))
            for literal, label in targets:
                if args.dry_run:
                    rows.append((rel, key, f"would register as {slug(label)}"))
                    continue
                status, used = register(literal, slug(label))
                rows.append((rel, key, status if status == "already-protected"
                            else f"{status} → {used}"))
                if status.startswith("failed"):
                    needs_human = True

    if not rows:
        print("no secret-bearing files found (looked at .env* and *secret*.json)")
        return 0
    width = max(len(f"{r}:{k}") for r, k, _ in rows)
    for rel, key, note in rows:
        print(f"  {f'{rel}:{key}':<{width}}  {note}")
    print(f"\n{sum(1 for _, _, n in rows if n.startswith('registered'))} registered · "
          f"{sum(1 for _, _, n in rows if n.startswith('already-protected'))} already protected · "
          f"{sum(1 for _, _, n in rows if n.startswith('skipped'))} skipped")
    print("values were never printed and never passed through argv")
    return 1 if needs_human else 0


def cmd_add(args) -> int:
    value = sys.stdin.buffer.read().decode("utf-8")
    if not args.keep_newline:
        value = value.rstrip("\r\n")
    if not value:
        die("nothing on stdin", 2)
    status, used = register(value, slug(args.label), allow_short=args.allow_short)
    n = len(value.encode("utf-8"))
    if status == "too-short":
        print(f"not registered: {n} bytes is below agit's {SHORT_FLOOR}-byte floor")
        return 1
    if status.startswith("failed"):
        print(f"not registered: {status}")
        return 1
    print(f"{status} → {used} ({n} bytes)")
    if n < MIN_BYTES:
        print("warning: a 4-7 byte rule matches everywhere; expect false placeholders")
    return 0


def repo_path(root: Path, name: str | None = None) -> Path | None:
    """Locate the checkout of the repo bound to `root` (or of `name`).

    `agit status` lists every known repo, so never take the first path it prints —
    only `bound_repo` says which one this directory actually commits to.
    """
    ok, doc = agit_json(["-C", str(root), "status"])
    if not ok:
        return None
    value = doc.get("result", {}).get("value") or {}
    wanted = name or value.get("bound_repo")
    if not wanted:
        return None
    for entry in value.get("repositories") or []:
        if entry.get("repo") == wanted and entry.get("path"):
            return Path(entry["path"])
    home = Path(os.environ.get("AGIT_HOME", Path.home() / ".agit"))
    guess = home / "repos" / wanted
    return guess if guess.is_dir() else None


def cmd_verify(args) -> int:
    root = Path(args.dir).resolve()
    if args.repo and "/" in args.repo and not args.repo.startswith(("/", "~", ".")):
        repo = repo_path(root, args.repo)          # owner/name
    elif args.repo:
        repo = Path(args.repo).expanduser()        # filesystem path
    else:
        repo = repo_path(root)
    if not repo or not ((repo / ".git").exists() or (repo / "HEAD").exists()):
        die("could not locate the bound agit repo; pass --repo <owner/name> "
            "or --repo ~/.agit/repos/<owner>/<name>", 2)
    print(f"repo  {repo}")

    literals: list[tuple[str, str]] = []
    for path in candidate_files(root):
        rel = path.relative_to(root).as_posix()
        try:
            text = path.read_text("utf-8", "replace")
        except OSError:
            continue
        pairs = parse_json_file(text) if path.name.endswith(".json") else parse_env(text)
        for key, value in pairs:
            decide, _ = judge(key, value)
            if decide:
                literals.append((f"{rel}:{key}", value))
                creds = URL_CREDS.match(value)
                if creds:
                    literals.append((f"{rel}:{key}:inline-password", creds.group("pw")))
    if not literals:
        print("nothing to verify")
        return 0

    refs = subprocess.run(
        ["git", "-C", str(repo), "for-each-ref", "--format=%(refname)",
         "refs/heads", "refs/tags"],
        capture_output=True, text=True,
    ).stdout.split()
    if not refs:
        print(f"{repo} has no branches yet — nothing committed to check")
        return 0

    leaked = []
    for label, value in literals:
        hit = subprocess.run(
            # --text, never -I: agit's event blobs read as binary to git, and -I
            # would silently skip exactly the objects that hold the transcript
            ["git", "-C", str(repo), "grep", "-F", "--text", "-l", "-e", value, *refs],
            capture_output=True, text=True,
        )
        if hit.returncode > 1:  # 1 = no match; anything higher is a real failure
            die(f"git grep failed in {repo}: {hit.stderr.strip()}", 2)
        if hit.returncode == 0 and hit.stdout.strip():
            where = hit.stdout.strip().splitlines()
            leaked.append((label, where))
            print(f"  LEAKED  {label}  in {len(where)} object(s), e.g. {where[0]}")
        else:
            print(f"  clean   {label}")

    print()
    if leaked:
        print(f"{len(leaked)} literal(s) are plaintext in committed objects.")
        print("They were committed before registration. Registering now protects only")
        print("future commits; `agit revert` drops turns from the VIEW but the evidence")
        print("log keeps the bytes. Rotate those credentials, or start a fresh branch.")
        return 1
    print(f"all {len(literals)} project literal(s) are projected in every committed object")
    print("note: `agit show` hydrates placeholders on this device, so it always looks")
    print("clean — git objects, as checked here, are the ground truth")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(prog="secret_guard.py", description=__doc__,
                                     formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="cmd", required=True)

    sub.add_parser("check", help="is the vault usable in this session?")

    boot = sub.add_parser("bootstrap", help="register secrets already in the project")
    boot.add_argument("dir", nargs="?", default=".")
    boot.add_argument("--dry-run", action="store_true")

    add = sub.add_parser("add", help="register one literal read from stdin")
    add.add_argument("label")
    add.add_argument("--allow-short", action="store_true",
                     help="permit a 4-7 byte rule (matches everywhere)")
    add.add_argument("--keep-newline", action="store_true",
                     help="do not strip the trailing newline from stdin")

    ver = sub.add_parser("verify", help="grep committed git objects for surviving plaintext")
    ver.add_argument("dir", nargs="?", default=".")
    ver.add_argument("--repo", help="path to ~/.agit/repos/<owner>/<name>")

    args = parser.parse_args()
    return {"check": cmd_check, "bootstrap": cmd_bootstrap,
            "add": cmd_add, "verify": cmd_verify}[args.cmd](args)


if __name__ == "__main__":
    raise SystemExit(main())
