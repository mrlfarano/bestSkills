"""Learning from the sessions a repository had before the plugin was installed (`backfill`).

Claude Code's own logs under a synthetic `CLAUDE_CONFIG_DIR` stand in for `~/.claude`; each
test pins one property: the first session start folds the repository's earlier sessions (and
only its own), once, so the facts they teach reach the next session; the loop guard's envelope
learns from their turns; a session is never folded twice, by the backfill or after it.
"""
import io
import json
import os
import time

import pytest

from tokeneconomizer import trace
from tokeneconomizer.plugin import accounting, backfill, cli, hook, hosts
from tokeneconomizer.plugin.context import LiveContext
from tokeneconomizer.plugin.paths import repo_identity, repo_state_dir
from tokeneconomizer.plugin.store import Store

OLD = time.time() - 7 * 86400


@pytest.fixture
def claude_dir(tmp_path):
    d = tmp_path / "claude-config"
    (d / "projects").mkdir(parents=True)
    return str(d)


@pytest.fixture
def env(tmp_path, claude_dir):
    # Micro-skills' free layer on (it is off by default) to see a fact learned from history.
    return {"TOKENECONOMIZER_HOME": str(tmp_path / "home"), "TE_FOLD_SYNC": "1",
            "TE_MICROSKILLS": "envfacts", "TE_TOOLPRUNE_QUIET_MINUTES": "0",
            "CLAUDE_CONFIG_DIR": claude_dir,
            "GIT_CEILING_DIRECTORIES": str(tmp_path), "PATH": os.environ.get("PATH", "")}


def _git(root, remote):
    os.makedirs(os.path.join(root, ".git"), exist_ok=True)
    with open(os.path.join(root, ".git", "HEAD"), "w") as fh:
        fh.write("ref: refs/heads/main\n")
    with open(os.path.join(root, ".git", "config"), "w") as fh:
        fh.write(f'[remote "origin"]\n\turl = {remote}\n')
    return root


@pytest.fixture
def repo(tmp_path):
    return _git(str(tmp_path / "repo"), "https://github.com/acme/widget.git")


def call(env, payload):
    out = io.StringIO()
    hook.main([], io.StringIO(json.dumps(payload)), out, env)
    return json.loads(out.getvalue().splitlines()[-1])


def store_for(env, repo):
    return Store(repo_state_dir(repo_identity(repo, env), "claude", env))


def logged(claude_dir, cwd, sid, prompts, started=OLD, mtime=OLD):
    """A session log as Claude Code writes it: every conversation entry stamped with the
    session's directory, id, prompt id and time; the tool result is a user entry."""
    proj = os.path.join(claude_dir, "projects", "".join(c if c.isalnum() else "-" for c in cwd))
    os.makedirs(proj, exist_ok=True)
    path = os.path.join(proj, f"{sid}.jsonl")
    stamp = time.strftime("%Y-%m-%dT%H:%M:%S.000Z", time.gmtime(started))
    lines, n = [{"type": "mode", "mode": "normal", "sessionId": sid}], 0
    for p, (text, calls) in enumerate(prompts):
        base = {"cwd": cwd, "sessionId": sid, "timestamp": stamp, "promptId": f"{sid}-p{p}"}
        lines.append(dict(base, type="user", message={"role": "user", "content": text}))
        for name, inp, result, is_error in calls:
            n += 1
            lines.append({"type": "assistant", "cwd": cwd, "sessionId": sid, "message": {
                "id": f"msg_{sid}_{n}", "model": "claude-opus-5-5", "role": "assistant",
                "usage": {"input_tokens": 10, "cache_read_input_tokens": 1000,
                          "cache_creation_input_tokens": 100, "output_tokens": 50},
                "content": [{"type": "tool_use", "id": f"{sid}tu{n}", "name": name,
                             "input": inp}]}})
            lines.append(dict(base, type="user", message={"role": "user", "content": [
                {"type": "tool_result", "tool_use_id": f"{sid}tu{n}", "content": result,
                 "is_error": is_error}]}))
    with open(path, "w") as fh:
        fh.write("\n".join(json.dumps(x) for x in lines) + "\n")
    os.utime(path, (mtime, mtime))
    return path


def trap(repo, i):
    """The environment trap every session falls into: bare `pytest` is missing here."""
    return [(f"fix bug {i}", [
        ("Edit", {"file_path": f"{repo}/pkg/mod{i}.py", "old_string": "a", "new_string": "b"},
         "ok", False),
        ("Bash", {"command": "pytest -q tests/test_a.py"},
         "Exit code 127\nbash: pytest: command not found", True),
        ("Bash", {"command": "python -m pytest -q tests/test_a.py"}, "1 passed in 0.1s", False),
    ])]


def start(env, repo, sid):
    return call(env, {"session_id": sid, "transcript_path": f"/nowhere/{sid}.jsonl",
                      "cwd": repo, "hook_event_name": "SessionStart", "source": "startup"})


FACT = "`pytest …` fails here with command not found; `python -m pytest …` works."


def test_the_first_session_learns_from_the_repositorys_earlier_sessions(
        env, repo, tmp_path, claude_dir):
    os.makedirs(os.path.join(repo, "src"))
    mine = [logged(claude_dir, repo if i % 2 else os.path.join(repo, "src"), f"old{i}",
                   trap(repo, i), started=OLD + i) for i in range(6)]
    other = _git(str(tmp_path / "other"), "https://github.com/acme/other.git")
    logged(claude_dir, other, "elsewhere", trap(other, 0))
    logged(claude_dir, repo, "exit-only", [("/exit", [])])
    logged(claude_dir, repo, "running", trap(repo, 9), mtime=time.time())

    first = start(env, repo, "live1")
    assert "hookSpecificOutput" not in first        # this session started before it learned
    st = store_for(env, repo)
    folded = st.read("folded.json")
    assert sorted(folded) == [f"old{i}" for i in range(6)]
    assert [folded[f"old{i}"]["transcript"] for i in range(6)] == mine
    records = st.read_lines("ledger.jsonl")
    assert [r["session_id"] for r in records] == [f"old{i}" for i in range(6)]   # oldest first
    assert all(r["backfill"] and r["effective_tokens"] and r["prompts"] == 1 for r in records)
    assert st.read("backfill.json")["last"] == 6
    # They ran without the plugin: not among its sessions, nor in its overhead's base.
    summary = accounting.summarize(records)
    assert (summary["sessions"], summary["effective_tokens"]) == (0, 0)
    assert summary["backfilled_sessions"] == 6

    second = start(env, repo, "live2")
    assert FACT in second["hookSpecificOutput"]["additionalContext"]
    assert "6 earlier session(s) of acme/widget" in second["systemMessage"]
    third = start(env, repo, "live3")
    assert "earlier session" not in third.get("systemMessage", "")
    assert len(st.read_lines("ledger.jsonl")) == 6                # it ran once


def test_it_runs_once_and_te_backfill_picks_up_the_rest(env, repo, claude_dir, capsys):
    logged(claude_dir, repo, "old0", trap(repo, 0))
    start(env, repo, "live1")
    logged(claude_dir, repo, "old1", trap(repo, 1))
    start(env, repo, "live2")
    st = store_for(env, repo)
    assert sorted(st.read("folded.json")) == ["old0"]
    old = dict(os.environ)
    try:
        os.environ.update(env)
        assert cli.main(["--host", "claude", "--cwd", repo, "backfill"]) == 0
        assert cli.main(["--host", "claude", "--cwd", repo, "backfill"]) == 0
    finally:
        os.environ.clear()
        os.environ.update(old)
    out = capsys.readouterr().out
    assert "learned from 1 earlier" in out and "learned from 0 earlier" in out
    assert sorted(st.read("folded.json")) == ["old0", "old1"]
    assert st.read("backfill.json")["sessions"] == 2


def test_backfill_off_learns_only_from_sessions_the_plugin_saw(env, repo, claude_dir):
    logged(claude_dir, repo, "old0", trap(repo, 0))
    start(dict(env, TE_BACKFILL="off"), repo, "live1")
    assert store_for(env, repo).read("folded.json") is None


def test_backfill_sessions_keeps_the_most_recent(env, repo, claude_dir):
    for i in range(5):
        logged(claude_dir, repo, f"old{i}", trap(repo, i), started=OLD + i)
    start(dict(env, TE_BACKFILL_SESSIONS="2"), repo, "live1")
    assert sorted(store_for(env, repo).read("folded.json")) == ["old3", "old4"]


def test_a_backfilled_session_is_never_folded_again(env, repo, claude_dir):
    path = logged(claude_dir, repo, "old0", trap(repo, 0))
    start(env, repo, "live1")
    # The person resumes the old conversation now that the plugin is installed.
    base = {"session_id": "old0", "transcript_path": path, "cwd": repo}
    call(env, dict(base, hook_event_name="SessionStart", source="resume"))
    call(env, dict(base, hook_event_name="SessionEnd", reason="other"))
    assert [r["session_id"] for r in store_for(env, repo).read_lines("ledger.jsonl")] == ["old0"]


def test_the_envelope_learns_from_earlier_turns_that_ended_green(env, repo, claude_dir):
    green = [(f"task {i}", [("Read", {"file_path": f"{repo}/a.py"}, "x", False)] * (3 + i))
             for i in range(6)]
    interrupted = [("task x", [("Read", {"file_path": f"{repo}/a.py"}, "x", False)] * 9),
                   ("[Request interrupted by user]", [])]
    logged(claude_dir, repo, "old0", green + interrupted)
    start(env, repo, "live1")
    st = store_for(env, repo)
    assert st.read("envelope.json")["resolved_turns"] == [3, 4, 5, 6, 7, 8]
    assert st.read_lines("ledger.jsonl")[0]["envelope_turns"] == 6
    assert st.read_lines("ledger.jsonl")[0]["turns"] == 0       # none ran under the guard


def test_claude_turns_follow_the_hooks(tmp_path):
    p = str(tmp_path / "s.jsonl")
    entries = [
        {"type": "user", "promptId": "a", "isMeta": True, "message": {"content": "caveat"}},
        {"type": "user", "promptId": "a", "message": {"content": "<command-name>/x"}},
        {"type": "user", "promptId": "b", "message": {"content": [{"type": "text",
                                                                    "text": "run it"}]}},
        {"type": "assistant", "message": {"content": [
            {"type": "tool_use", "id": "t1", "name": "Bash", "input": {"command": "make"}},
            {"type": "tool_use", "id": "t2", "name": "Bash", "input": {"command": "ls"}}]}},
        {"type": "user", "promptId": "b", "message": {"content": [
            {"type": "tool_result", "tool_use_id": "t1", "is_error": True,
             "content": [{"type": "text", "text": "Exit code 2\nmake: *** no rule"}]}]}},
        {"type": "user", "promptId": "b", "message": {"content": [
            {"type": "text", "text": "[Request interrupted by user for tool use]"}]}},
        {"type": "user", "promptId": "c", "isSidechain": True, "message": {"content": "sub"}},
        {"type": "user", "promptId": "d", "message": {"content": "next"}},
    ]
    with open(p, "w") as fh:
        fh.write("\n".join(json.dumps(e) for e in entries) + "\n")
    turns = trace.claude_turns(p)
    # A slash command is a prompt, as the hooks see it; t2 never returned.
    assert [len(t["calls"]) for t in turns] == [0, 1, 0]
    assert len(turns) == trace.claude_prompt_count(p)
    assert [t["interrupted"] for t in turns] == [False, True, False]
    (call_,) = hosts.ClaudeCode().history_turns(p)[1]["calls"]
    assert call_[0] == "Bash" and call_[3] == 2                 # the exit code, as the hook has it


def test_a_background_task_wakes_a_turn_of_its_own_but_is_no_prompt(tmp_path):
    """A log from before `promptId`: a task's completion splits the turns, as the agent stops
    and is woken again, but the person typed nothing."""
    p = str(tmp_path / "s.jsonl")
    entries = [
        {"type": "user", "message": {"content": "start the agents"}},
        {"type": "assistant", "message": {"content": [
            {"type": "tool_use", "id": "t1", "name": "Agent", "input": {}}]}},
        {"type": "user", "message": {"content": [
            {"type": "tool_result", "tool_use_id": "t1", "content": "launched"}]}},
        {"type": "user", "message": {"content": "<task-notification>\n<task-id>a1</task-id>"}},
        {"type": "assistant", "message": {"content": [
            {"type": "tool_use", "id": "t2", "name": "Read", "input": {}}]}},
        {"type": "user", "message": {"content": [
            {"type": "tool_result", "tool_use_id": "t2", "content": "text"}]}},
    ]
    with open(p, "w") as fh:
        fh.write("\n".join(json.dumps(e) for e in entries) + "\n")
    turns = trace.claude_turns(p)
    assert [[c[0] for c in t["calls"]] for t in turns] == [["Agent"], ["Read"]]
    assert trace.claude_prompt_count(p) == 1


def test_hosts_without_a_reader_have_no_history(env, repo):
    ctx = LiveContext.build(hosts.Codex(), repo, env)
    assert backfill.start(ctx, "s1") is False
    assert ctx.store.read("backfill.json")["done"]
