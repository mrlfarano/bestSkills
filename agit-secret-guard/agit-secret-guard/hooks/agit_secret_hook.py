#!/usr/bin/env python3
"""Claude Code hook: make agit secret protection deterministic, not model-dependent.

A skill only fires when the model decides to read it. Testing showed a fresh session
handling a password without ever invoking the skill — and one unprotected turn is
permanent. These two events remove the decision:

  SessionStart      register the secrets already in the project's files, once, silently
  UserPromptSubmit  a secret just arrived in the prompt — register it before the turn
                    does any work, and tell the agent it happened

Install into this project's .claude/settings.json (both events point at this same file):
  python3 .claude/skills/agit-secret-guard/hooks/agit_secret_hook.py --install
Add --global to write ~/.claude/settings.json instead, for every project at once.
"""

from __future__ import annotations

import json
import os
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "scripts"))
import secret_guard as sg  # noqa: E402

# "ADMIN_PASSWORD=hunter-and-friends" / "api key: abc…"
ASSIGNED = re.compile(
    r"\b(?P<key>[A-Za-z][A-Za-z0-9_-]*"
    r"(?:pass(?:word|wd|phrase)?|pwd|secret|token|key|credential|dsn))\s*[:=]\s*"
    r"(?P<val>\"[^\"\n]+\"|'[^'\n]+'|`[^`\n]+`|[^\s,;]+)",
    re.I,
)
# "my new staging password is velvet-anchor-thistle-21"
# `val` is the first bare token; `clause` runs to the end of the sentence, because an
# unquoted passphrase ("purple monkey dishwasher") has no token boundary to stop at.
SPOKEN = re.compile(
    r"\b(?P<key>(?:[A-Za-z]+[ _-]){0,3}?"
    r"(?:pass(?:word|phrase)|secret|api[ _-]?key|access[ _-]?key|token|credential)s?)\b"
    r"(?:\s+(?:is|are|was|will be)|\s*[:=])\s+"
    r"(?P<val>\"[^\"\n]+\"|'[^'\n]+'|`[^`\n]+`|[^\s,;]+)"
    r"(?P<rest>[^,;.\n]*)",
    re.I,
)
QUOTES = "\"'`"
LABEL_NOISE = {"my", "the", "our", "a", "an", "new", "current", "old", "and", "is", "this",
               "that", "his", "her", "their", "your", "its"}
GUARD = HERE.parent / "scripts" / "secret_guard.py"


def rule(cwd: str) -> str:
    """The standing instruction, naming the script by a path the agent can paste."""
    try:
        shown = GUARD.relative_to(Path(cwd).resolve())
    except ValueError:
        shown = GUARD
    return ("Standing rule: no turn may end with an unregistered secret in it. "
            f"Register with `printf %s 'value' | python3 {shown} add <label>` "
            "before you use the value for anything. Never `echo` a secret into that pipe.")


def unquote(value: str) -> tuple[str, bool]:
    if len(value) >= 2 and value[0] in QUOTES and value[-1] == value[0]:
        return value[1:-1], True
    return value, False


def usable(value: str) -> bool:
    return bool(value) and not value.isdigit() \
        and len(value.encode()) >= sg.MIN_BYTES \
        and not sg.PLACEHOLDER.search(value) \
        and value.lower() not in sg.NOT_A_SECRET


def label_for(key: str) -> str:
    words = [w for w in re.split(r"[\s_-]+", key.lower()) if w and w not in LABEL_NOISE]
    return sg.slug("prompt-" + "-".join(words or ["secret"]))


def candidates(prompt: str) -> tuple[list[tuple[str, str]], list[str]]:
    """(auto-registerable, needs-the-agent). Values are never written to stdout."""
    auto: list[tuple[str, str]] = []
    manual: list[str] = []
    seen: set[str] = set()
    for match in list(ASSIGNED.finditer(prompt)) + list(SPOKEN.finditer(prompt)):
        token, quoted = unquote(match.group("val"))
        token = token.strip().rstrip(".,;:!?")
        key = (match.groupdict().get("key") or "secret").strip("_- ")
        if sg.PUBLIC_KEY.search(key) or not token or token in seen:
            continue
        seen.add(token)
        # an exact span: quoted, or a single bare token that stands on its own
        if quoted or usable(token):
            if usable(token):
                auto.append((token, label_for(key)))
            continue
        # otherwise the value may be an unquoted multi-word passphrase, whose end the
        # regex cannot know — hand the whole clause's existence to the agent, not a guess
        clause = (token + (match.groupdict().get("rest") or "")).strip()
        if " " in clause and len(clause.encode()) >= sg.MIN_BYTES:
            manual.append(key)
    return auto, manual


def on_session_start(payload: dict) -> str:
    if payload.get("source") == "compact":
        return ""
    cwd = payload.get("cwd") or os.getcwd()
    ok, _ = sg.agit_json(["-C", cwd, "status"])
    if not ok:
        return ""  # not an agit-managed directory: stay out of the way
    vault_ok, doc = sg.agit_json(["secrets", "status"])
    if not vault_ok:
        return ("agit's secret vault is unusable in this session "
                f"({sg.stderr_text(doc) or 'unknown error'}). Nothing you say will be "
                "redacted from agit history until it works. Tell the user to run "
                "`agit secrets status` in their own terminal and approve access, or to run "
                "`agit config secrets.keystore file`, before sharing any credential.")

    registered, skipped = [], []
    for path in sg.candidate_files(Path(cwd).resolve()):
        rel = path.relative_to(Path(cwd).resolve()).as_posix()
        try:
            text = path.read_text("utf-8", "replace")
        except OSError:
            continue
        pairs = sg.parse_json_file(text) if path.name.endswith(".json") else sg.parse_env(text)
        for key, value in pairs:
            decide, reason = sg.judge(key, value)
            if not decide:
                if "--allow-short" in reason:
                    skipped.append(f"{rel}:{key}")
                continue
            targets = [(value, f"{rel}:{key}")]
            creds = sg.URL_CREDS.match(value)
            if creds and len(creds.group("pw").encode()) >= sg.MIN_BYTES:
                targets.append((creds.group("pw"), f"{rel}:{key}:inline-password"))
            for literal, label in targets:
                status, _ = sg.register(literal, sg.slug(label))
                if status == "registered":
                    registered.append(label)

    if not registered and not skipped:
        return ""
    out = []
    if registered:
        out.append(f"agit-secret-guard registered {len(registered)} project secret(s) "
                   f"from this project's files: {', '.join(registered)}. They will be "
                   "redacted from agit commits from now on.")
    if skipped:
        out.append("Too short to protect safely (a 4-7 byte rule matches everywhere), so "
                   f"still exposed: {', '.join(skipped)}. Mention this to the user.")
    out.append(rule(cwd))
    return " ".join(out)


def on_prompt(payload: dict) -> str:
    prompt = payload.get("prompt") or ""
    auto, manual = candidates(prompt)
    if not auto and not manual:
        return ""
    cwd = payload.get("cwd") or os.getcwd()
    ok, _ = sg.agit_json(["-C", cwd, "status"])
    if not ok:
        return ""
    done, failed = [], []
    for value, label in auto:
        status, used = sg.register(value, label)
        (done if status in ("registered", "already-protected") else failed).append(used)

    out = []
    if done:
        out.append(f"agit-secret-guard: a secret in this message is now registered "
                   f"({', '.join(done)}), so this turn's agit commit will redact it. "
                   "Do not register it again.")
    if failed:
        out.append(f"agit-secret-guard could not register {', '.join(failed)} — "
                   "register it yourself now and tell the user if it fails.")
    if manual:
        out.append("This message looks like it states a secret "
                   f"({', '.join(sorted(set(manual)))}) whose exact value this hook cannot "
                   "pin down — an unquoted passphrase, or too short to auto-protect. Read it "
                   "from the message and register the exact value now, before anything else. "
                   + rule(cwd))
    return " ".join(out)


def settings_file(scope_global: bool) -> Path:
    if scope_global:
        return Path(os.environ.get("CLAUDE_CONFIG_DIR", Path.home() / ".claude")) / "settings.json"
    return Path.cwd() / ".claude" / "settings.json"


def install(scope_global: bool = False) -> int:
    settings = settings_file(scope_global)
    # absolute(), not resolve(): the pack is usually symlinked into .claude/skills/, and
    # resolving would point the hook back outside the project it was installed for
    here = Path(__file__).absolute()
    try:  # a project install stays relocatable via the dir Claude Code exports for hooks
        command = f'python3 "$CLAUDE_PROJECT_DIR"/{here.relative_to(Path.cwd().absolute())}'
    except ValueError:
        command = f"python3 {here}"
    doc = json.loads(settings.read_text()) if settings.exists() else {}
    hooks = doc.setdefault("hooks", {})
    changed = False
    for event in ("SessionStart", "UserPromptSubmit"):
        matchers = hooks.setdefault(event, [])
        if any(command in h.get("command", "")
               for m in matchers for h in m.get("hooks", [])):
            continue
        matchers.append({"hooks": [{"type": "command", "command": command}]})
        changed = True
    if not changed:
        print(f"already installed in {settings}")
        return 0
    backup = settings.with_suffix(".json.bak")
    existed = settings.exists()
    if existed:
        backup.write_text(settings.read_text())
    settings.parent.mkdir(parents=True, exist_ok=True)
    settings.write_text(json.dumps(doc, indent=2) + "\n")
    print(f"installed SessionStart + UserPromptSubmit hooks in {settings}")
    if existed:
        print(f"previous file saved as {backup}")
    print("restart Claude Code (or /hooks) for it to take effect")
    return 0


def main() -> int:
    if "--install" in sys.argv:
        return install(scope_global="--global" in sys.argv)
    try:
        payload = json.loads(sys.stdin.read() or "{}")
    except json.JSONDecodeError:
        return 0
    event = payload.get("hook_event_name")
    try:
        text = on_session_start(payload) if event == "SessionStart" else \
            on_prompt(payload) if event == "UserPromptSubmit" else ""
    except Exception:
        if os.environ.get("AGIT_GUARD_DEBUG"):
            raise
        return 0  # a hook must never break the session
    if text:
        print(text)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
