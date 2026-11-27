#!/bin/bash
# PreToolUse hook: blocks Edit/Write/MultiEdit/NotebookEdit on paths listed in .claude/protected-paths.txt.
# One path per line, relative to the project root. Lines starting with # are ignored.
# A directory entry protects everything under it.

if ! command -v python3 >/dev/null 2>&1; then
  echo "Blocked: protected-path check requires python3." >&2
  exit 2
fi

python3 -c '
import json
import os
from pathlib import Path
import sys

def within(path, parent):
    return path == parent or parent in path.parents

try:
    root = Path(os.environ.get("CLAUDE_PROJECT_DIR", os.getcwd())).resolve()
    entries = (root / ".claude/protected-paths.txt").read_text().splitlines()
    payload = json.load(sys.stdin)
    tool_input = payload["tool_input"]
    if not isinstance(tool_input, dict):
        raise ValueError("tool_input must be an object")
    # Edit/Write/MultiEdit pass file_path; NotebookEdit passes notebook_path.
    raw = tool_input.get("file_path") or tool_input.get("notebook_path")
    if not isinstance(raw, str) or not raw or "\x00" in raw:
        raise ValueError("file_path or notebook_path must be a non-empty path")
    path = Path(raw)
    # Relative tool paths use the invocation working directory.
    path = path if path.is_absolute() else Path.cwd() / path
    lexical = Path(os.path.abspath(path))
    resolved = path.resolve()
    for entry in entries:
        entry = entry.strip()
        if not entry or entry.startswith("#"):
            continue
        configured = Path(entry)
        if configured.is_absolute() or ".." in configured.parts:
            raise ValueError("protected entries must be project-relative without ..")
        protected = root / configured
        if within(lexical, Path(os.path.abspath(protected))) or within(resolved, protected.resolve()):
            print("Blocked: protected path. Do not work around this restriction; report the conflict and continue independent work.", file=sys.stderr)
            sys.exit(2)
except (OSError, ValueError, TypeError, KeyError, RuntimeError):
    print("Blocked: could not validate the tool path or protected-paths configuration. Repair the hook configuration before retrying.", file=sys.stderr)
    sys.exit(2)
'
status=$?
# Hook errors must block rather than silently permit an edit.
if [ "$status" -ne 0 ]; then
  exit 2
fi
