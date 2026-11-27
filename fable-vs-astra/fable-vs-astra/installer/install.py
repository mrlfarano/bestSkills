#!/usr/bin/env python3
"""Install the portable starter using only Python's standard library (3.8+)."""
import argparse
import os
from pathlib import Path
import sys
import uuid


# Pack root; this script lives in installer/, one level below it.
ROOT = Path(__file__).resolve().parents[1]
START = "<!-- fable-astra-pack:begin -->"
END = "<!-- fable-astra-pack:end -->"


def merge_preferences(current, payload, uninstall=False):
    """Preserve all text outside our block; reject damaged or edited blocks."""
    block = START + "\n" + payload.rstrip() + "\n" + END
    if current.count(START) != current.count(END) or current.count(START) > 1:
        raise ValueError("damaged or duplicate pack markers; resolve manually")
    if START in current:
        start = current.index(START)
        end = current.index(END) + len(END)
        if current[start:end] != block:
            raise ValueError("pack block has local edits or differs from this pack version; preserve and merge manually")
        return current[:start] + current[end:] if uninstall else current
    if uninstall:
        return current
    separator = "\n\n" if current and not current.endswith("\n\n") else ""
    return current + separator + block + "\n"


def targets(tool, home, codex_home, claude_home):
    """Return destination, source, kind; skills use pack-specific names."""
    result = []
    if tool in ("claude", "both"):
        result.extend([
            (claude_home / "CLAUDE.md", "fable/templates/global-CLAUDE.md", "preferences"),
            (claude_home / "skills/fable-pack-audit/SKILL.md",
             "fable/templates/.claude/skills/prompt-audit/SKILL.md", "claude-skill"),
        ])
    if tool in ("codex", "both"):
        result.extend([
            (codex_home / "AGENTS.md", "astra/templates/global-AGENTS.md", "preferences"),
            (home / ".agents/skills/astra-pack-audit/SKILL.md",
             "astra/templates/.agents/skills/instruction-audit/SKILL.md", "codex-skill"),
        ])
    return result


def asset_content(source, kind):
    content = (ROOT / source).read_text(encoding="utf-8")
    if kind == "claude-skill":
        content = content.replace("name: prompt-audit\n", "name: fable-pack-audit\n", 1)
    elif kind == "codex-skill":
        content = content.replace("name: instruction-audit\n", "name: astra-pack-audit\n", 1)
    return content


def plan_change(current, payload, kind, uninstall=False):
    if kind == "preferences":
        updated = merge_preferences(current or "", payload, uninstall)
        return updated if updated != (current or "") else current
    if current is not None and current != payload:
        raise ValueError("existing skill differs; it will not be overwritten or removed")
    return None if uninstall else payload


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=("install", "uninstall"))
    parser.add_argument("--tool", choices=("claude", "codex", "both"), required=True)
    parser.add_argument("--dry-run", action="store_true", help="show changes without writing")
    args = parser.parse_args(argv)
    home = Path.home()
    codex_home = Path(os.environ.get("CODEX_HOME") or home / ".codex").expanduser().absolute()
    claude_home = Path(os.environ.get("CLAUDE_CONFIG_DIR") or home / ".claude").expanduser().absolute()
    try:
        if args.action == "install" and args.tool in ("codex", "both"):
            override = codex_home / "AGENTS.override.md"
            if override.exists() and override.read_text(encoding="utf-8").strip():
                raise ValueError(str(override) + " shadows AGENTS.md; merge the starter into your active instructions manually")
        changes = []
        for destination, source, kind in targets(args.tool, home, codex_home, claude_home):
            if destination.is_symlink():
                raise ValueError(str(destination) + " is a symlink; merge manually")
            if destination.exists() and not destination.is_file():
                raise ValueError(str(destination) + " is not a regular file")
            # Keep existing line endings outside the managed block intact.
            current = destination.read_bytes().decode("utf-8") if destination.exists() else None
            payload = asset_content(source, kind)
            updated = plan_change(current, payload, kind, args.action == "uninstall")
            if updated != current:
                changes.append((destination, current, updated))
        # Check all content conflicts before writing. No model/tool invocation.
        for destination, current, updated in changes:
            print(("Remove " if updated is None else "Update ") + str(destination))
            if args.dry_run:
                continue
            destination.parent.mkdir(parents=True, exist_ok=True)
            if destination.is_symlink():
                raise ValueError(str(destination) + " became a symlink; stopped")
            now = destination.read_bytes().decode("utf-8") if destination.exists() else None
            if now != current:
                raise ValueError(str(destination) + " changed during installation; stopped")
            if current is not None:
                backup = destination.with_name(destination.name + ".fable-astra-backup-" + uuid.uuid4().hex)
                with backup.open("xb") as handle:
                    handle.write(current.encode("utf-8"))
                os.chmod(backup, 0o600)
                print("Backup " + str(backup))
            if updated is None:
                destination.unlink()
            else:
                with destination.open("wb" if current is not None else "xb") as handle:
                    handle.write(updated.encode("utf-8"))
                if current is None:
                    os.chmod(destination, 0o600)
        if args.dry_run:
            print("Preview only. No files changed.")
        elif not changes:
            print("Already in the requested state. No changes needed.")
        else:
            print("Done. Start a new coding session to load the changes.")
        return 0
    except (OSError, UnicodeError, ValueError) as error:
        print("Stopped: " + str(error), file=sys.stderr)
        print("Earlier writes, if any, are listed above; existing files have adjacent backups.", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
