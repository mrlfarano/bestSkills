---
name: agit-secret-guard
description: Keep passwords and other low-entropy secrets out of AgentGit history. Invoke at the START of any session in an agit-managed project (run the bootstrap once), and again the moment a secret enters the conversation — the user pastes or types a password, passphrase, DB password, admin password, connection string, private hostname, seed phrase, licence key, or any credential; you read one out of .env / config; or the user asks whether agit will redact something, asks to scan or verify history before pushing, or asks to make a session safe to push, share or make public. agit's own scanner catches shaped keys (sk_live_…, AKIA…, JWTs) on its own; it misses ordinary passphrases, and this closes that gap.
---

# agit-secret-guard

agit turns registered literals into `{{AGIT_SECRET_V1:…}}` placeholders **at `agit commit`**,
which the Stop hook runs at the end of every turn. Its heuristics find shaped keys by
themselves. They do not find `purple monkey dishwasher`. Registering such a value in the
device-local vault is what makes agit redact it.

**Timing is everything.** Projection uses the vault as it stands *when the commit runs*.
Register during the same turn the secret appears in and it is redacted. Wait one turn and
the plaintext is in the git objects forever: `agit revert` drops turns from the VIEW, but the
evidence log keeps the bytes, and so does anyone who already pulled. At that point the only
real fix is to rotate the credential.

`GUARD` below is this skill's script, which lives inside the project:

```
GUARD=.claude/skills/agit-secret-guard/scripts/secret_guard.py
```

Shell state does not persist between commands, so write that path out each time. Run the
commands from the project root, or use `"$CLAUDE_PROJECT_DIR"/$GUARD` from anywhere.

## 0. The hooks may have done it already

If `hooks/agit_secret_hook.py` is installed, a SessionStart hook has already run the
bootstrap and a UserPromptSubmit hook registers unambiguous secrets out of the user's
message before your turn starts. When their context says a value is registered, do not
register it again — just use it. When it says a value could not be pinned down, that is the
one thing you must do before anything else in the turn. Without the hooks, every step below
is on you.

## 1. Once per session, before anything else

```bash
python3 $GUARD check                 # is the vault usable in this session?
python3 $GUARD bootstrap .           # register the secrets already in the project's files
```

`bootstrap` reads `.env*` and `*secret*.json`-style files itself and pipes each value
straight into `agit secrets add --stdin`. It never prints a value, never puts one in argv,
and re-running it is free (agit dedupes by value, so a second run reports
`already-protected`). It skips placeholders, `.env.example`, numbers, bare paths, public
keys, and anything 4–7 bytes long — a short rule matches everywhere and would fill the
transcript with false placeholders. Read its `skipped (…)` reasons; if one of them is a real
secret, register it by hand with step 2.

If `check` reports the vault is unusable, stop and tell the user. On macOS a Keychain
authorization dialog cannot open in a non-interactive agent session; they either run
`agit secrets status` once in their own terminal and choose **Always Allow**, or switch to
`agit config secrets.keystore file`. Do not continue handling their secrets until it passes.

## 2. Every time a new secret appears, before you use it

Register first, then do the thing that was asked.

```bash
printf %s 'the-exact-value' | python3 $GUARD add staging-db-password
```

- `printf %s`, never `echo` — a trailing newline registers a different literal that never
  matches. (`add` strips one trailing newline as a safety net; nothing else can save you.)
- The label is public-ish bookkeeping shown by `agit secrets list`. Name the *thing*
  (`staging-db-password`), never the value, and never a hash of it.
- Values under 8 bytes need `--allow-short`, and you should say so out loud: that rule will
  match inside unrelated words. Under 4 bytes agit refuses outright.
- Register each distinct form the value takes. A connection string and the password inside
  it are two literals; `bootstrap` already splits `scheme://user:pass@host` for you.
- The value is already in the transcript — the user typed it. That is fine: the commit for
  *this* turn has not run yet, so registering now covers their message, your commands, and
  every tool output in the same turn.
- Same turn, no exceptions. Never end a turn with an unregistered secret in it.

## 3. Before pushing, sharing, or going public

```bash
python3 $GUARD verify .              # every project literal, checked against real git objects
agit scan <owner/repo>@<branch> --secrets
```

`verify` greps the bound repo's committed objects for each project literal and exits 1 on a
hit. Two traps it exists to avoid:

- **`agit show` proves nothing.** It hydrates placeholders back on this device, so a leaked
  session and a clean one look identical. Git objects are the only ground truth.
- **`git grep -I` lies here.** agit's event blobs read as binary to git, so `-I` silently
  skips exactly the files that hold the transcript. `verify` uses `--text`.

`agit scan` covers the heuristic rules and is fail-closed at push time, but it will not
flag an unregistered passphrase — it never sees one as secret-shaped. The two checks are
complementary; run both.

A leak that `verify` finds is not repairable by reverting. Tell the user plainly: rotate
that credential, and treat the branch as compromised for sharing.

## Limits worth stating to the user once

- The vault is **device-local and unexported**. There is no decrypt path, and `agit secrets
  remove` permanently breaks hydration of every placeholder written under that record.
  A teammate who pulls the branch sees placeholders and cannot read them back.
- Protection starts when the value is registered. Nothing reaches back into history.
- A project path that happens to contain a protected literal can survive in
  `session/meta.json`, which is written outside projection; `agit scan` then blocks the
  push. Fix the path or allow that exact value locally with `agit secrets allow`.
- `agit import --privacy` adopts a scrubbed *copy* of a session for cases where the
  plaintext is already in a transcript you have not committed yet.
