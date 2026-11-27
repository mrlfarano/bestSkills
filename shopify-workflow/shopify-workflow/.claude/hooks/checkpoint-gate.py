#!/usr/bin/env python3
"""PreToolUse hook: enforce checkpoint gating for /orchestrator.

Exit 2 blocks the tool call and feeds stderr back to Claude. Two guards:

1. Agent/Task calls whose prompt starts with `[checkpoint <slug>#<id> <stage>]`:
   - every earlier checkpoint must have status "passed";
   - the checkpoint itself must not already be passed;
   - stage "ui" needs behavior passed, and stage "review" needs behavior passed
     and ui passed or n/a.
2. Write/Edit of docs/checkpoints/*.json: the resulting state must be consistent.
   - Gates or status can only change on a checkpoint whose predecessors all passed.
   - A gate can only be "passed" if the gates before it passed.
   - A checkpoint is "passed" only when every gate is passed or n/a.
3. Bash commands that would write a plan file are blocked (use Edit/Write so guard 2 runs).

Stop hook (same script, hook_event_name == "Stop"): guards 1-3 gate the path; this gates the
outcome. For a session that ran /orchestrator on a plan, it blocks finishing while a started
checkpoint has unproven gates or the plan is structurally invalid, whatever route the state
took to get there. It lets through user interrupts, AskUserQuestion stops, plans with a
top-level "halted" reason (circuit breaker), and gives up after MAX_STOP_BLOCKS blocks in a row.
"""
import json
import os
import re
import sys

GATES = ["behavior", "ui", "review"]
STAGES = {"tests", "implement", "behavior", "ui", "review", "fix"}
MARKER = re.compile(r"^\s*\[checkpoint\s+([\w.-]+)#(\d+)\s+(\w+)\]")


def block(msg):
    print(f"checkpoint-gate: {msg}", file=sys.stderr)
    sys.exit(2)


def gate(cp, name):
    return (cp.get("gates") or {}).get(name, {}).get("status", "pending")


def gate_ok(cp, name):
    return gate(cp, name) in ("passed", "n/a")


def unpassed_before(cps, cid):
    return [c["id"] for c in cps if c["id"] < cid and c.get("status") != "passed"]


def check_agent(prompt, root):
    m = MARKER.match(prompt or "")
    if not m:
        return  # not an orchestrated checkpoint call
    slug, cid, stage = m.group(1), int(m.group(2)), m.group(3)
    if stage not in STAGES:
        block(f"unknown stage '{stage}'. Use one of: {', '.join(sorted(STAGES))}.")
    path = os.path.join(root, "docs", "checkpoints", f"{slug}.json")
    try:
        cps = json.load(open(path))["checkpoints"]
    except (OSError, ValueError, KeyError) as e:
        block(f"can't read {path}: {e}")
    cp = next((c for c in cps if c.get("id") == cid), None)
    if cp is None:
        block(f"checkpoint #{cid} doesn't exist in {slug}.json.")
    if (todo := unpassed_before(cps, cid)):
        block(f"can't start #{cid} ({stage}): checkpoint(s) {todo} haven't passed. Finish them first.")
    if cp.get("status") == "passed":
        block(f"#{cid} has already passed. Reopen it in the JSON (set the failing gate to \"failed\" and status to \"pending\") before working on it again.")
    if stage == "ui" and gate(cp, "behavior") != "passed":
        block(f"#{cid}: the UI gate needs the behavior gate passed first (behavior is '{gate(cp, 'behavior')}').")
    if stage == "review" and not (gate(cp, "behavior") == "passed" and gate_ok(cp, "ui")):
        block(f"#{cid}: the review gate needs behavior passed and ui passed or n/a (behavior='{gate(cp, 'behavior')}', ui='{gate(cp, 'ui')}').")


def snapshot(cp):
    return (cp.get("status"), tuple(gate(cp, g) for g in GATES))


def check_plan(new_text, old_text):
    try:
        new = json.loads(new_text)["checkpoints"]
    except (ValueError, KeyError, TypeError):
        return  # not a valid plan yet; the planner validates JSON itself
    old = {}
    try:
        old = {c["id"]: snapshot(c) for c in json.loads(old_text)["checkpoints"]}
    except (ValueError, KeyError, TypeError):
        pass
    for cp in new:
        cid = cp.get("id")
        g = [gate(cp, x) for x in GATES]
        if g[1] == "passed" and g[0] != "passed":
            block(f"#{cid}: can't mark ui passed before behavior has passed.")
        if g[2] == "passed" and not (g[0] == "passed" and g[1] in ("passed", "n/a")):
            block(f"#{cid}: can't mark review passed before behavior and ui have passed.")
        if cp.get("status") == "passed" and not all(x in ("passed", "n/a") for x in g):
            block(f"#{cid}: status 'passed' needs every gate passed or n/a (gates: {dict(zip(GATES, g))}).")
        changed = cid in old and old[cid] != snapshot(cp)
        started = cid not in old and (cp.get("status") == "passed" or any(x in ("passed", "failed") for x in g))
        if (changed or started) and (todo := unpassed_before(new, cid)):
            block(f"#{cid}: can't change gates or status while checkpoint(s) {todo} haven't passed.")


BASH_WRITE = re.compile(r">|\btee\b|\bsed\s+-i|\bpython3?\b|\bnode\b|\bperl\b|\bjq\b.*>|\bmv\b|\bcp\b|\btruncate\b")
MAX_STOP_BLOCKS = 3


def check_bash(cmd):
    """Plan files change only through Edit/Write, so check_plan always sees the change."""
    if re.search(r"docs/checkpoints/[^\s/]+\.json", cmd or "") and BASH_WRITE.search(cmd) and not re.match(r"\s*git\s", cmd):
        block("don't modify docs/checkpoints/*.json from Bash. Use Edit or Write so the gate rules are checked.")


def orchestrating(transcript, slug):
    """Only the session that ran /orchestrator on this plan is held to it; other sessions sharing the repo aren't."""
    try:
        t = open(transcript, errors="ignore").read()
    except (OSError, TypeError):
        return False
    ran = re.search(r'"skill"\s*:\s*"orchestrator"|<command-name>/orchestrator</command-name>', t)
    return bool(ran) and f"docs/checkpoints/{slug}.json" in t


def check_stop(data, root):
    """Stop hook: judge the outcome on disk, however it got there."""
    if data.get("stop_reason") in ("user_interrupt", "ask_user_question"):
        return  # the human is taking over or being asked (checkpoint/app review)
    counter = os.path.join(os.environ.get("TMPDIR", "/tmp"), f"checkpoint-gate-stop-{data.get('session_id', 'x')}")
    problems = []
    folder = os.path.join(root, "docs", "checkpoints")
    for f in sorted(os.listdir(folder)) if os.path.isdir(folder) else []:
        if not f.endswith(".json"):
            continue
        slug, text = f[:-5], open(os.path.join(folder, f)).read()
        try:
            plan = json.loads(text)
        except ValueError:
            continue
        if not orchestrating(data.get("transcript_path"), slug):
            continue
        check_plan(text, "")  # structural rules against an empty baseline; exits 2 on a violation
        if (plan.get("halted") or {}).get("reason"):
            continue  # circuit breaker: stopping for a human is allowed, with the reason on record
        for cp in plan.get("checkpoints", []):
            gates = {g: gate(cp, g) for g in GATES}
            started = any(s in ("passed", "failed") for s in gates.values()) or any((cp.get("gates") or {}).get(g, {}).get("attempts") for g in GATES)
            if cp.get("status") != "passed" and started:
                open_gates = ", ".join(f"{g}={s}" for g, s in gates.items() if s not in ("passed", "n/a"))
                problems.append(f"{slug} #{cp.get('id')} {cp.get('title', '')}: gates not yet proven ({open_gates})")
    if not problems:
        _reset(counter)
        return
    n = _bump(counter)
    if n > MAX_STOP_BLOCKS:
        _reset(counter)
        print(f"checkpoint-gate: letting the stop through after {MAX_STOP_BLOCKS} blocks; still open: {'; '.join(problems)}", file=sys.stderr)
        return
    block("a checkpoint is mid-run. " + "; ".join(problems)
          + ". Keep going with the loop. If you really have to stop for a human (circuit breaker only), first set the top-level "
          + '"halted": {"reason": "...", "checkpoint": <id>} in the plan JSON.')


def _bump(path):
    try:
        n = int(open(path).read()) + 1
    except (OSError, ValueError):
        n = 1
    open(path, "w").write(str(n))
    return n


def _reset(path):
    try:
        os.remove(path)
    except OSError:
        pass


def main():
    data = json.load(sys.stdin)
    tool, inp = data.get("tool_name", ""), data.get("tool_input") or {}
    root = os.environ.get("CLAUDE_PROJECT_DIR") or data.get("cwd") or os.getcwd()

    if data.get("hook_event_name") == "Stop":
        check_stop(data, root)
        return
    if tool == "Bash":
        check_bash(inp.get("command"))
        return
    if tool in ("Agent", "Task"):
        check_agent(inp.get("prompt"), root)
        return

    path = inp.get("file_path", "")
    if tool not in ("Write", "Edit") or not re.search(r"docs/checkpoints/[^/]+\.json$", path):
        return
    try:
        old_text = open(path).read()
    except OSError:
        old_text = ""
    if tool == "Write":
        new_text = inp.get("content", "")
    else:
        old_s, new_s = inp.get("old_string", ""), inp.get("new_string", "")
        if not old_s or old_s not in old_text:
            return  # Edit will fail on its own
        new_text = old_text.replace(old_s, new_s) if inp.get("replace_all") else old_text.replace(old_s, new_s, 1)
    check_plan(new_text, old_text)


if __name__ == "__main__":
    main()
