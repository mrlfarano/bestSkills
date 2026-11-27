# agit-secret-guard

Keeps passwords out of AgentGit history.

`agit` already redacts *shaped* keys on its own — `sk_live_…`, `AKIA…`, JWTs — by pattern.
It cannot recognise `purple monkey dishwasher`. Registering a literal in agit's device-local
vault is what makes `agit commit` replace it with `{{AGIT_SECRET_V1:…}}`, and registration
only counts for commits that happen after it. One turn late is permanent: `agit revert`
drops turns from the VIEW, the evidence log keeps the bytes.

This pack closes that window.

## What's in it

| File | Role |
|---|---|
| `SKILL.md` | the skill Claude Code / Codex reads: when to register, how, and how to prove it worked |
| `scripts/secret_guard.py` | `check` · `bootstrap` (register the project's existing secrets) · `add` · `verify` |
| `hooks/agit_secret_hook.py` | SessionStart + UserPromptSubmit hooks, so none of it depends on the model remembering |
| `tests/test_classify.py` | `python3 tests/test_classify.py` — guards the filter that decides what is a secret; touches neither agit nor the vault |

The hooks are not optional decoration. Tested without them, a fresh session was told a
password, wrote it to `.env`, read it back, and never invoked the skill — the plaintext
landed in the commit. With them, the same prompt ends with zero plaintext occurrences in
the committed git objects.

## Install

Per project, from the project root:

```bash
mkdir -p .claude/skills
cp -R /path/to/agit-secret-guard .claude/skills/          # or: ln -s
python3 .claude/skills/agit-secret-guard/hooks/agit_secret_hook.py --install
```

`--install` adds two entries to **this project's** `.claude/settings.json` (backing the old
file up to `settings.json.bak`), written as `"$CLAUDE_PROJECT_DIR"/…` so the checkout stays
movable. It is idempotent. Restart Claude Code afterwards.

Add `--global` to write `~/.claude/settings.json` instead and cover every project at once —
the skill still has to be reachable from each one.

Codex reads `AGENTS.md`, not `.claude/skills`: point at `SKILL.md` from there and run
`bootstrap` by hand at the start of a session, since Codex has no equivalent prompt hook.

## Using it

Nothing, normally — the hooks do it. By hand:

```bash
G=.claude/skills/agit-secret-guard/scripts/secret_guard.py
python3 $G check                                   # vault usable in this session?
python3 $G bootstrap .                             # register what's already in .env etc.
printf %s 'the-exact-value' | python3 $G add db-password
python3 $G verify .                                # check real git objects before pushing
```

Never `echo` a value into `add` — the trailing newline registers a literal that never
matches. Nothing here ever prints a secret or passes one through `argv`.

## Verified behaviour

Tested against `agit 0.2.3` on macOS, by settling real sessions and grepping the resulting
git objects:

- A value registered **during the same turn it appears in** is redacted from that turn's
  commit — including the user's own message.
- A value registered one turn later stays in plaintext, in ~5 objects per mention.
- A low-entropy passphrase that is never registered is **not** flagged by
  `agit scan --secrets`. The heuristics genuinely cannot see it.
- `agit show` hydrates placeholders back on the registering device, so a leaked session and
  a clean one look identical there. Only the git objects tell the truth — which is why
  `verify` greps them.
- `git grep -I` misses them anyway: agit's event blobs read as binary to git. `verify`
  uses `--text`.
- agit dedupes registrations by value, so re-running `bootstrap` is free.

## Limits

- Device-local. No export, no decrypt. A collaborator who pulls sees placeholders they
  cannot open, and `agit secrets remove` permanently breaks hydration for that record.
- Nothing reaches backwards. A secret already committed in plaintext needs rotating, not
  reverting.
- Values under 8 bytes need `--allow-short` and then match inside unrelated words;
  `bootstrap` refuses them on purpose and says so.
- On macOS a non-interactive session cannot open a Keychain prompt. If `check` fails, run
  `agit secrets status` in a terminal and choose **Always Allow**, or switch to
  `agit config secrets.keystore file`.
