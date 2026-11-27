# Choosing the model

**Default: none of this.** The workflow is model-agnostic — every stage is prompts, scripts
and skills. Whatever agent and model you are already running drives it: Claude Code on
Claude, Codex on a GPT model, Gemini CLI, Qwen Code, anything that can read a skill and run
a shell. `preflight.sh` with no `--model` checks the video toolchain and stops there.

Read the rest of this file only when you want a model your agent can't reach on its own —
say Claude Code's tooling with a different model's design direction, which is what
`--model gpt-6-astra` was built for.

## Routing another model in

Two ways to get a model your agent doesn't ship with:

1. **That provider's API key.** Simple, and expensive here: a 30-second film is planned,
   built, re-rendered and reviewed many times over. Per-token billing on that adds up fast.
2. **CLIProxyAPI**, below. A small local server that exposes the CLI subscriptions already
   installed on your machine behind one local API. It reuses the subscription you already
   pay for; nothing is billed per token.

## CLIProxyAPI

```sh
brew install cliproxyapi
```

Config at `/opt/homebrew/etc/cliproxyapi.conf`. Two things matter:

```yaml
host: "127.0.0.1"        # default is every interface — bind it to this machine only
port: 8317
api-keys:
  - "sk-cpa-…"           # replace the example keys with one you generate
```

That `sk-cpa-` key is not a provider key and is never billed per token. It only authorises
calls to the server on this machine, which then uses your CLI login. Restart after editing:
`brew services restart cliproxyapi`.

Log in once, with whichever provider serves the model you want. This opens a browser, so the
user runs it themselves:

```sh
cliproxyapi -codex-login          # -codex-device-login over SSH, -no-browser for a plain link
cliproxyapi -claude-login
```

7.3.0 also offers `-antigravity-login`, `-devin-login`, `-kimi-login` and `-xai-login`. The
set moves between releases — `cliproxyapi --help | grep login` is the list your build has.

Logins land in `~/.cli-proxy-api/` and cover every model that account can reach — there is no
per-model login. List what came back:

```sh
curl -s -H "Authorization: Bearer sk-cpa-…" http://127.0.0.1:8317/v1/models
```

Use an id from that list verbatim. `brew services start cliproxyapi` installs a login item
(`~/Library/LaunchAgents/sh.brew.cliproxyapi.plist`) with `RunAtLoad` and `KeepAlive`, so the
proxy starts with the machine and restarts if it dies. Nothing to run by hand.

## Pointing an agent at it

`<MODEL>` is an id from `/v1/models`; `<KEY>` is the `sk-cpa-` key.

**Claude Code** — `ANTHROPIC_BASE_URL` sends it to the local proxy instead of Anthropic; the
rest pin every model slot, subagents included:

```sh
ANTHROPIC_BASE_URL=http://127.0.0.1:8317 \
ANTHROPIC_AUTH_TOKEN=<KEY> \
ANTHROPIC_MODEL=<MODEL> \
ANTHROPIC_DEFAULT_OPUS_MODEL=<MODEL> \
ANTHROPIC_DEFAULT_SONNET_MODEL=<MODEL> \
ANTHROPIC_DEFAULT_HAIKU_MODEL=<MODEL> \
CLAUDE_CODE_SUBAGENT_MODEL=<MODEL> \
claude
```

**Codex** — a profile, in its own file so your main `config.toml` keeps connecting to
ChatGPT as before (Codex 0.154 rejects a `[profiles.*]` section inside `config.toml`).
`~/.codex/cliproxy.config.toml`:

```toml
model = "<MODEL>"
model_provider = "cliproxy"
model_reasoning_effort = "medium"

[model_providers.cliproxy]
name = "CLIProxyAPI"
base_url = "http://127.0.0.1:8317/v1"
env_key = "CLIPROXY_API_KEY"
wire_api = "responses"
```

Export `CLIPROXY_API_KEY=<KEY>`, then `codex --profile cliproxy`.

**Anything OpenAI-compatible** — base URL `http://127.0.0.1:8317/v1`, bearer `<KEY>`.

The key sits in plain text in the config and in your shell profile. The proxy only accepts
connections from this machine, which is what keeps that acceptable.

## Video toolchain

Everyone needs these, whatever the model. `preflight.sh` installs them.

| What | Why | Install |
|---|---|---|
| HyperFrames | builds and renders the video from HTML | `npx skills add heygen-com/hyperframes --all` |
| agent-browser | ships the pinned Chrome the recorder drives | `npm i agent-browser && npx agent-browser install` |
| FFmpeg | encoding, frame sheets, music fitting, checks | `brew install ffmpeg` |

HyperFrames arrives as skills (`hyperframes`, `hyperframes-keyframes`, `hyperframes-animation`,
`media-use` and more) that tell the agent how to build and render; the `hyperframes` CLI runs
through `npx`.
