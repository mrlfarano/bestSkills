"""Learning from the sessions a repository had before the plugin was installed.

The plugin learns from finished sessions, and a session it did not see end is still evidence:
the agent keeps its own log of every earlier one (Claude Code: `~/.claude/projects/<dir>/
<session-id>.jsonl`, or under `$CLAUDE_CONFIG_DIR`), the same file a SessionEnd hands the fold.
So the first session start in a repository hands the most recent `backfill_sessions` of them to
a detached `te backfill`, which folds them oldest first through the same `fold.fold_session` a
finished session gets. It runs once per repository and agent; `te backfill` runs it again, and
picks up only what was not folded yet.

Which earlier sessions are this repository's: those whose log says they started in a directory
`repo_identity` resolves to this repository's key -- the checkout, a subdirectory, another clone
or a worktree of it. Left out: the session whose start began the backfill, any session the plugin
already recorded or folded, one pinned to another repository, a log written to in the last
`fold.STALE_S` (still running), a subagent's log (its calls are its parent's), and a session that
made no tool call -- an `/exit`-only session teaches nothing.

What it learns is what a fold learns -- micro-skill evidence (when micro-skills is on), tool
pruning's unused-session and unused-prompt evidence, the ledger -- plus the loop guard's
envelope, whose turns the hooks would otherwise have recorded live (`fold._fold_loopguard`,
which calls no model). Ledger records are marked `backfill`. With micro-skills' proposer on,
it runs over these sessions as over any others, every `microskills_propose_every` of them.
"""
import os
import time

from . import fold, repos
from .paths import repo_identity

DONE = "backfill.json"
RESPAWN_S = 3600        # a backfill that started this long ago and never finished died


def candidates(ctx, exclude=(), now=None):
    """[(started, session_id, path, meta)] of this repository's earlier sessions that are not
    folded yet, oldest first."""
    now = now or time.time()
    folded = ctx.store.read("folded.json") or {}
    keys, out = {}, []
    for path in ctx.host.history(ctx.env):
        # The hooks' session id is the log's name.
        sid = os.path.splitext(os.path.basename(path))[0]
        if sid in exclude or sid in folded or os.path.exists(
                ctx.store.path("sessions", f"{sid}.json")):
            continue
        try:
            if now - os.path.getmtime(path) < fold.STALE_S:
                continue
        except OSError:
            continue
        meta = ctx.host.history_meta(path)
        cwd = meta.get("cwd")
        if not cwd or meta.get("sidechain"):
            continue
        if cwd not in keys:
            try:
                keys[cwd] = repo_identity(cwd, ctx.env).key
            except OSError:
                keys[cwd] = None
        if keys[cwd] != ctx.repo.key:
            continue
        pin = repos.pinned(ctx.root, ctx.host.name, sid)
        if pin is not None and pin.key != ctx.repo.key:
            continue
        started = meta.get("started")
        if started is None:
            try:
                started = os.path.getmtime(path)
            except OSError:
                continue
        out.append((float(started), sid, path, meta))
    return sorted(out)


def run(ctx, exclude=()):
    """Fold the most recent `backfill_sessions` earlier sessions, oldest first. Returns their
    ledger records, or None when another backfill of this repository is running."""
    with ctx.store.locked("backfill-run", timeout=0) as got:
        if not got:
            return None
        picked = []
        for _, sid, path, meta in reversed(candidates(ctx, exclude)):
            if len(picked) >= ctx.config.backfill_sessions:
                break
            if any(t["calls"] for t in ctx.host.history_turns(path)):
                picked.append((sid, path, meta))
        records = [r for r in (fold.fold_session(ctx, sid, transcript_path=path, backfill=meta)
                               for sid, path, meta in reversed(picked)) if r is not None]
        doc = ctx.store.read(DONE) or {}
        ctx.store.write(DONE, {"started": doc.get("started"), "done": time.time(),
                               "last": len(records),
                               "sessions": int(doc.get("sessions") or 0) + len(records)})
        return records


def start(ctx, session_id):
    """At a session start: begin the backfill, once per repository and agent, detached (inline
    when TE_FOLD_SYNC=1). Returns whether it began."""
    if ctx.config.backfill == "off":
        return False
    doc = ctx.store.read(DONE) or {}
    if doc.get("done") or time.time() - float(doc.get("started") or 0) < RESPAWN_S:
        return False
    if not ctx.host.history(ctx.env):
        ctx.store.write(DONE, {"done": time.time(), "last": 0, "sessions": 0})
        return False
    ctx.store.write(DONE, {"started": time.time()})
    if ctx.env.get("TE_FOLD_SYNC") == "1":
        run(ctx, exclude=(session_id,))
        return True
    return ctx.spawn(["backfill", "--exclude", session_id], "fold.log")


def notice(ctx, seen, command):
    """Once a backfill has folded anything: a sentence saying so (else None)."""
    doc = ctx.store.read(DONE) or {}
    if not doc.get("last") or seen.get("backfill") == doc.get("done"):
        return None
    seen["backfill"] = doc.get("done")
    return (f"TokenEconomizer learned from {doc['last']} earlier session(s) of "
            f"{ctx.repo.label} that {ctx.host.name} had logged before the plugin was installed "
            f"(review with `{command}`).")
