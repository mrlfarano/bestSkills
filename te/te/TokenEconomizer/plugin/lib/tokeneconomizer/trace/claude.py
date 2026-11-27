"""Claude Code's session transcript: tool calls, token usage, subagents, deferred tools.

The interactive transcript uses the same `message.content[]` envelope as `stream-json`, so one
reader serves both. Usage is the difference: the transcript writes ONE ENTRY PER CONTENT BLOCK,
each repeating its message's `usage`, so summing entries over-counts by the number of blocks;
`claude_session_usage` keys by message id. Subagents write their own files under
`<session>/subagents/`, and their tool calls and tokens belong to the session that spawned them.

Only the conversation's own entries (`assistant`, `user`) carry its calls. Claude Code 2.1.300
also writes `api-request-blob` entries that repeat each request's messages, earlier tool calls
and results included; read as calls, every call counted twice.
"""
import glob
import json
import os

from .jsonl import lines as _lines

_CLAUDE_KEYS = ("input_tokens", "cache_read_input_tokens", "cache_creation_input_tokens",
                "output_tokens")
CONVERSATION = ("assistant", "user")


def claude_calls(lines):
    """[(name, args, result_text, success, cwd)] for the lines of a Claude transcript: each
    `tool_use` block paired with its `tool_result` by id, with the directory the shell was in."""
    out, order, seen = [], [], {}
    results = {}
    for line in lines:
        try:
            ev = json.loads(line)
        except Exception:
            continue
        if ev.get("type", "assistant") not in CONVERSATION:
            continue
        msg = ev.get("message") or {}
        content = msg.get("content")
        if not isinstance(content, list):
            continue
        for b in content:
            if not isinstance(b, dict):
                continue
            if b.get("type") == "tool_use":
                tid = b.get("id")
                if tid in seen:
                    continue
                seen[tid] = {"name": b.get("name"), "args": b.get("input", {}),
                             "cwd": ev.get("cwd") if isinstance(ev.get("cwd"), str) else None}
                order.append(tid)
            elif b.get("type") == "tool_result":
                tid = b.get("tool_use_id")
                c = b.get("content")
                if isinstance(c, list):
                    c = " ".join(x.get("text", "") for x in c
                                 if isinstance(x, dict))
                results[tid] = (c if isinstance(c, str) else "",
                                not b.get("is_error", False))
    for tid in order:
        info = seen[tid]
        res_text, ok = results.get(tid, ("", True))
        out.append((info["name"], info["args"], res_text, ok, info["cwd"]))
    return out


def _is_prompt(ev):
    """Is this entry a prompt the person gave, typed or as a slash command? Its own `user`
    entries, less tool results, a local command's output, an interrupt marker, a compaction
    summary, the meta text Claude Code adds, a subagent's, and a background task's completion
    (`<task-notification>`), which Claude Code writes as a `user` entry nobody typed."""
    if (ev.get("type") != "user" or ev.get("isMeta") or ev.get("isSidechain")
            or ev.get("isCompactSummary")):
        return False
    content = (ev.get("message") or {}).get("content")
    if isinstance(content, list):
        blocks = [b for b in content if isinstance(b, dict)]
        if any(b.get("type") == "tool_result" for b in blocks):
            return False
        content = " ".join(b.get("text") or "" for b in blocks if b.get("type") == "text")
    return isinstance(content, str) and not content.lstrip().startswith(
        ("<local-command", "[Request interrupted", _TASK_NOTIFICATION))


def claude_prompt_count(transcript_path):
    """How many prompts the person gave a Claude Code session (`_is_prompt`)."""
    n = 0
    for line in _lines(transcript_path):
        try:
            ev = json.loads(line)
        except ValueError:
            continue
        n += isinstance(ev, dict) and _is_prompt(ev)
    return n


META_SCAN_LINES = 200     # a session's first entries name its id, directory and start
_INTERRUPTED = "[Request interrupted by user"
_TASK_NOTIFICATION = "<task-notification>"


def claude_projects_dir(env=None):
    """Where Claude Code keeps its session logs: `$CLAUDE_CONFIG_DIR/projects`, else
    `~/.claude/projects`."""
    env = os.environ if env is None else env
    base = env.get("CLAUDE_CONFIG_DIR") or os.path.join(os.path.expanduser("~"), ".claude")
    return os.path.join(base, "projects")


def claude_session_files(env=None):
    """Every top-level session log under `claude_projects_dir`: `<project>/<session-id>.jsonl`.
    Subagent logs (`<session-id>/subagents/`, or `agent-*.jsonl` beside the session in older
    versions) belong to their parent session and are left out."""
    return sorted(p for p in glob.glob(os.path.join(claude_projects_dir(env), "*", "*.jsonl"))
                  if not os.path.basename(p).startswith("agent-"))


def claude_session_meta(transcript_path):
    """{session_id, cwd, started, sidechain} from a session log's first entries; `started` is
    the first entry's timestamp as epoch seconds (None when it carries none)."""
    meta = {}
    for i, line in enumerate(_lines(transcript_path)):
        if i >= META_SCAN_LINES or ("cwd" in meta and "started" in meta):
            break
        try:
            ev = json.loads(line)
        except ValueError:
            continue
        if not isinstance(ev, dict):
            continue
        if isinstance(ev.get("sessionId"), str):
            meta.setdefault("session_id", ev["sessionId"])
        if ev.get("type") in CONVERSATION and isinstance(ev.get("cwd"), str):
            meta.setdefault("cwd", ev["cwd"])
            meta.setdefault("sidechain", bool(ev.get("isSidechain")))
        ts = _epoch(ev.get("timestamp"))
        if ts is not None:
            meta.setdefault("started", ts)
    meta.setdefault("started", None)
    return meta


def _epoch(stamp):
    if not isinstance(stamp, str) or not stamp:
        return None
    from datetime import datetime
    try:
        return datetime.fromisoformat(stamp.replace("Z", "+00:00")).timestamp()
    except ValueError:
        return None


def _interrupt_marker(ev):
    """Is this the entry Claude Code writes when the person interrupts a turn?"""
    content = (ev.get("message") or {}).get("content")
    if isinstance(content, list):
        content = " ".join(b.get("text") or "" for b in content
                           if isinstance(b, dict) and b.get("type") == "text")
    return (ev.get("type") == "user" and isinstance(content, str)
            and content.lstrip().startswith(_INTERRUPTED))


def _task_notification(ev):
    """Is this the `user` entry Claude Code writes when a background task finishes?"""
    content = (ev.get("message") or {}).get("content")
    return (ev.get("type") == "user" and not ev.get("isMeta") and not ev.get("isSidechain")
            and isinstance(content, str) and content.lstrip().startswith(_TASK_NOTIFICATION))


def claude_turns(transcript_path):
    """Prompt-turns of a Claude Code session, as its hooks saw them: `{"calls": [(name, args,
    result_text, is_error)], "interrupted": bool}`, each call paired with its result in the
    order the results came back (when `PostToolUse` fires). A call that never got a result --
    the person interrupted it -- is not one, as it fired no hook.

    A turn is the entries sharing one `promptId`, the id the hooks stamp on every event of the
    turn; a log written before that id existed is split at each prompt (`_is_prompt`) and at
    each background task's completion, which wakes the agent for a turn of its own. So there can
    be more turns than `claude_prompt_count`, which counts only what the person typed. A turn
    the person interrupted (Claude Code writes "[Request interrupted by user...]") did not stop
    on its own."""
    turns, by_key, pending, n = [], {}, {}, 0

    def turn(key):
        if key not in by_key:
            by_key[key] = {"calls": [], "interrupted": False}
            turns.append(by_key[key])
        return by_key[key]
    for line in _lines(transcript_path):
        try:
            ev = json.loads(line)
        except ValueError:
            continue
        if not isinstance(ev, dict) or ev.get("type") not in CONVERSATION \
                or ev.get("isSidechain"):
            continue
        content = (ev.get("message") or {}).get("content")
        if ev.get("type") == "assistant":
            for b in content if isinstance(content, list) else ():
                if isinstance(b, dict) and b.get("type") == "tool_use" and b.get("id"):
                    pending[b["id"]] = (str(b.get("name") or ""), b.get("input")
                                        if isinstance(b.get("input"), dict) else {})
            continue
        if _interrupt_marker(ev):
            # Stamped with the interrupted turn's id, nearly always; else it is the last one.
            hit = by_key.get(ev.get("promptId") or n) or (turns[-1] if turns else None)
            if hit is not None:
                hit["interrupted"] = True
            continue
        if _is_prompt(ev) or _task_notification(ev):
            n += 1
            turn(ev.get("promptId") or n)
            continue
        for b in content if isinstance(content, list) else ():
            if not (isinstance(b, dict) and b.get("type") == "tool_result"):
                continue
            name, args = pending.pop(b.get("tool_use_id"), (None, None))
            if name is None:
                continue
            c = b.get("content")
            if isinstance(c, list):
                c = " ".join(x.get("text", "") for x in c if isinstance(x, dict))
            turn(ev.get("promptId") or n)["calls"].append(
                (name, args, c if isinstance(c, str) else "", bool(b.get("is_error"))))
    return turns



def claude_subagent_files(transcript_path):
    """Subagent transcripts of a Claude Code session: `<dir>/<session-id>/subagents/*.jsonl`."""
    if not transcript_path:
        return []
    stem = os.path.splitext(transcript_path)[0]
    return sorted(glob.glob(os.path.join(stem, "subagents", "*.jsonl")))


def claude_session_usage(transcript_path, include_subagents=True):
    """Token breakdown of a Claude Code session, de-duplicated by assistant message id.

    Returns the four breakdown fields `pricing.effective_tokens` reads, plus `model` (the most
    used one), `requests` (distinct assistant messages carrying usage) and `files` read."""
    files = [transcript_path] + (claude_subagent_files(transcript_path)
                                 if include_subagents else [])
    by_id, models, anon = {}, {}, 0
    for path in files:
        for line in _lines(path):
            if '"usage"' not in line:
                continue
            try:
                ev = json.loads(line)
            except ValueError:
                continue
            if ev.get("type") != "assistant":
                continue
            msg = ev.get("message") or {}
            usage = msg.get("usage")
            if not isinstance(usage, dict):
                continue
            mid = msg.get("id")
            if not mid:
                anon += 1
                mid = f"anon-{path}-{anon}"
            # Later entries of the same message carry the final counts; keep the last.
            by_id[mid] = {k: int(usage.get(k) or 0) for k in _CLAUDE_KEYS}
            model = msg.get("model")
            if model:
                models[model] = models.get(model, 0) + 1
    out = {k: sum(u[k] for u in by_id.values()) for k in _CLAUDE_KEYS}
    out["requests"] = len(by_id)
    out["model"] = max(models, key=models.get) if models else None
    out["files"] = len([f for f in files if os.path.exists(f)])
    return out


def claude_tool_usage(transcript_path, include_subagents=True):
    """{tool: calls} over a session and, by default, its subagents -- a tool a subagent used is
    in use, and denying it would take it from the subagent too."""
    from .calls import tool_usage
    counts = {}
    files = [transcript_path] + (claude_subagent_files(transcript_path)
                                 if include_subagents else [])
    for path in files:
        for name, n in tool_usage(path).items():
            counts[name] = counts.get(name, 0) + n
    return counts


def claude_deferred_tools(transcript_path):
    """Tool names the session listed as deferred (`deferred_tools_delta` attachments).

    Deferred tools cost one listing line each, not a schema, so they matter little to the bill;
    they are still part of what the session could call, so the pruning catalog includes them."""
    names = set()
    for line in _lines(transcript_path):
        if '"deferred_tools_delta"' not in line:
            continue
        try:
            att = json.loads(line).get("attachment") or {}
        except ValueError:
            continue
        names.update(n for n in (att.get("addedNames") or []) if isinstance(n, str))
        names.difference_update(n for n in (att.get("removedNames") or []) if isinstance(n, str))
    return names
