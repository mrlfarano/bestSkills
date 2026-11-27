#!/usr/bin/env bash
# astra-video preflight: install what's missing, report what needs a config edit.
#
#   preflight.sh [--check] [--project DIR] [--model MODEL_ID] [--port N]
#
# --check  report only, install nothing
# --model  also set up routing for a model your agent can't reach on its own
#          (e.g. --model gpt-6-astra). Omit it and the model you're already running
#          drives the workflow — nothing to configure.
# Exit 0 = ready, 1 = something needs you.
set -uo pipefail

CHECK=0
PROJECT="$PWD"
MODEL=""
PORT=""
while [ $# -gt 0 ]; do
  case "$1" in
    --check) CHECK=1 ;;
    --project) PROJECT="$2"; shift ;;
    --model) MODEL="$2"; shift ;;
    --port) PORT="$2"; shift ;;
    *) echo "unknown argument: $1" >&2; exit 2 ;;
  esac
  shift
done

NEEDS=0
ok()   { printf '  ok      %s\n' "$*"; }
did()  { printf '  done    %s\n' "$*"; }
need() { printf '  NEEDS   %s\n' "$*"; NEEDS=1; }
note() { printf '  --      %s\n' "$*"; }

run() {  # run unless --check; under --check fall through to the caller's NEEDS message
  [ "$CHECK" = 1 ] && return 1
  "$@" >/dev/null 2>&1
}

pkg_install() {  # pkg_install <formula> <apt package>
  if command -v brew >/dev/null; then run brew install "$1"
  elif command -v apt-get >/dev/null; then run sudo apt-get install -y "$2"
  else return 1
  fi
}

echo "== tools =="

if command -v ffmpeg >/dev/null && command -v ffprobe >/dev/null; then
  ok "ffmpeg $(ffmpeg -version | head -1 | cut -d' ' -f3)"
elif pkg_install ffmpeg ffmpeg; then
  did "installed ffmpeg"
else
  need "ffmpeg + ffprobe (brew install ffmpeg / apt-get install ffmpeg)"
fi

if command -v node >/dev/null && [ "$(node -p 'process.versions.node.split(".")[0]')" -ge 20 ] 2>/dev/null; then
  ok "node $(node -v)"
else
  need "node 20 or newer"
fi

command -v python3 >/dev/null && ok "python3 $(python3 -V | cut -d' ' -f2)" || need "python3"

echo "== video toolchain (project: $PROJECT) =="

HERE="$PWD"
cd "$PROJECT" 2>/dev/null || { echo "no such project directory: $PROJECT" >&2; exit 2; }
if [ -e ".agents/skills/hyperframes" ] || [ -e ".claude/skills/hyperframes" ]; then
  ok "hyperframes skills installed"
elif run npx --yes skills add heygen-com/hyperframes --all; then   # --all = every skill, every agent, no prompts
  did "installed hyperframes skills"
else
  need "hyperframes skills (cd $PROJECT && npx skills add heygen-com/hyperframes --all)"
fi
cd "$HERE"

# agent-browser ships the pinned Chrome for Testing the recorder drives.
CHROME="$(ls -d "$HOME"/.agent-browser/browsers/chrome-*/*.app/Contents/MacOS/* \
             "$HOME"/.agent-browser/browsers/chrome-*/chrome 2>/dev/null | head -1)"
if [ -n "$CHROME" ]; then
  ok "capture browser present"
elif run npm --prefix "$PROJECT" install agent-browser && run npx --yes agent-browser install; then
  did "installed agent-browser + its Chrome"
else
  need "agent-browser (npm i agent-browser && npx agent-browser install)"
fi

echo "== model =="

if [ -z "$MODEL" ]; then
  note "whatever model you're running drives this workflow — nothing to set up."
  note "want one your agent can't reach? re-run with --model <id>, e.g. --model gpt-6-astra."
  note "details, including which subscriptions can be routed: references/model-setup.md"
  echo
  [ "$NEEDS" = 0 ] && echo "ready." || echo "not ready — see NEEDS above."
  exit "$NEEDS"
fi

# Routing a model the agent doesn't have natively: CLIProxyAPI serves the CLI
# subscriptions already installed on this machine (whichever `cliproxyapi --help` lists a
# -*-login for) behind a local API, so no per-token API key is involved.
CONF=/opt/homebrew/etc/cliproxyapi.conf
[ -f "$CONF" ] || [ -d /opt/homebrew ] || CONF=/usr/local/etc/cliproxyapi.conf

if command -v cliproxyapi >/dev/null; then
  ok "cliproxyapi installed"
elif command -v brew >/dev/null && run brew install cliproxyapi; then
  did "installed cliproxyapi"
else
  need "cliproxyapi (brew install cliproxyapi) — or run this workflow in an agent that already has $MODEL"
fi

KEY=""
if [ -f "$CONF" ]; then
  KEY="$(awk '/^api-keys:/{f=1;next} f&&/^ *- /{sub(/^ *- */,"");gsub(/["'"'"']/,"");print;exit} f&&!/^ *- /{exit}' "$CONF")"
  case "$KEY" in
    sk-cpa-*) ok "proxy api key present in $CONF" ;;
    "")       need "CONFIG $CONF: add one key under api-keys: — sk-cpa-$(head -c 24 /dev/urandom | od -An -tx1 | tr -d ' \n')" ;;
    *)        need "CONFIG $CONF: api-keys still holds the example value — replace with sk-cpa-$(head -c 24 /dev/urandom | od -An -tx1 | tr -d ' \n')" ;;
  esac
  grep -q '^host: *"127.0.0.1"' "$CONF" \
    && ok "proxy bound to 127.0.0.1" \
    || need "CONFIG $CONF: set host: \"127.0.0.1\" so the proxy is not on every interface"
  [ -n "$PORT" ] || PORT="$(awk '/^port:/{print $2}' "$CONF")"
else
  need "$CONF missing — install cliproxyapi first"
fi
PORT="${PORT:-8317}"

if [ -n "$(ls "$HOME"/.cli-proxy-api/*.json 2>/dev/null)" ]; then
  ok "a CLI login is saved in ~/.cli-proxy-api"
else
  need "log in once, in your own terminal, with the provider that serves $MODEL:
             cliproxyapi -codex-login   (OpenAI / Codex — -codex-device-login over SSH)
             others this build offers: $(cliproxyapi --help 2>&1 | grep -o '^  -[a-z-]*-login' | tr -d ' ' | tr '\n' ' ')"
fi

if command -v brew >/dev/null && brew services list 2>/dev/null | grep -q '^cliproxyapi *started'; then
  ok "proxy running (starts at login, restarts if it dies)"
elif run brew services start cliproxyapi; then
  did "started proxy via brew services"
else
  need "start the proxy: brew services start cliproxyapi (or run cliproxyapi yourself)"
fi

if curl -fsS --max-time 5 -H "Authorization: Bearer ${KEY:-none}" "http://127.0.0.1:${PORT}/v1/models" 2>/dev/null | grep -q "\"$MODEL\""; then
  ok "$MODEL reachable on 127.0.0.1:${PORT}"
else
  need "$MODEL not listed on 127.0.0.1:${PORT}. Restart after any config edit (brew services restart cliproxyapi),
             and check the id against: curl -H 'Authorization: Bearer <key>' http://127.0.0.1:${PORT}/v1/models"
fi

echo
echo "launch claude code on $MODEL with:"
echo "  ANTHROPIC_BASE_URL=http://127.0.0.1:${PORT} \\"
echo "  ANTHROPIC_AUTH_TOKEN=${KEY:-<the sk-cpa- key from $CONF>} \\"
for var in ANTHROPIC_MODEL ANTHROPIC_DEFAULT_OPUS_MODEL ANTHROPIC_DEFAULT_SONNET_MODEL ANTHROPIC_DEFAULT_HAIKU_MODEL CLAUDE_CODE_SUBAGENT_MODEL; do
  echo "  $var=$MODEL \\"
done
echo "  claude"
echo "other agents (Codex, or anything OpenAI-compatible): references/model-setup.md"
echo
[ "$NEEDS" = 0 ] && echo "ready." || echo "not ready — see NEEDS above."
exit "$NEEDS"
