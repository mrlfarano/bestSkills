#!/usr/bin/env python3
"""Put the Grok Bot use case packs onto your account.

    python3 install.py            # the whole thing: pick packs, answer, install
    python3 install.py list       # what's available
    python3 install.py install 6  # install one pack from an existing config.json

Stdlib only, no dependencies. Talks to your account through the gbot CLI:
    npm install --global grok-bot-cli
"""

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import time

ROOT = os.path.dirname(os.path.abspath(__file__))
PACKS_DIR = os.path.join(ROOT, "packs")
CONFIG = os.path.join(ROOT, "config.json")
SHARED = os.path.join(ROOT, "shared.json")
PLACEHOLDER_RE = re.compile(r"\{\{([A-Z0-9_]+)\}\}")
UNSET = "CHANGE ME"
MAX_GROUP_MEMBERS = 6
RETRIES = 3
RETRY_WAIT = 2  # seconds, multiplied by the attempt number


# ---------------------------------------------------------------- pack loading

def pack_dirs():
    if not os.path.isdir(PACKS_DIR):
        die("no packs/ directory next to install.py")
    return sorted(
        os.path.join(PACKS_DIR, d)
        for d in os.listdir(PACKS_DIR)
        if os.path.isdir(os.path.join(PACKS_DIR, d))
        and os.path.exists(os.path.join(PACKS_DIR, d, "pack.json"))
    )


def load_pack(path):
    with open(os.path.join(path, "pack.json")) as fh:
        pack = json.load(fh)
    pack["_dir"] = path
    pack["_slug"] = os.path.basename(path)
    pack["_number"] = pack["_slug"].split("-", 1)[0]
    return pack


def all_packs():
    return [load_pack(p) for p in pack_dirs()]


def shared_specs():
    with open(SHARED) as fh:
        return {k: v for k, v in json.load(fh).items() if not k.startswith("_")}


def resolve_pack(token):
    """Accept '6', '06', 'morning-monitor', '06-morning-monitor'."""
    token = str(token).rstrip("/")
    packs = all_packs()
    for match in (
        lambda p: p["_slug"] == token,
        lambda p: p["_number"] == token.zfill(2),
        lambda p: p["_slug"].split("-", 1)[-1] == token,
        lambda p: p["_slug"].startswith(token + "-"),
    ):
        found = [p for p in packs if match(p)]
        if found:
            return found[0]
    die("no pack matches %r. Run `python3 install.py list`." % token)


def parse_bot_file(path):
    """Split `---\\nkey: value\\n---\\nbody` into (meta, body)."""
    with open(path) as fh:
        text = fh.read()
    meta = {}
    if text.startswith("---\n"):
        end = text.find("\n---\n", 3)
        if end == -1:
            die("unterminated frontmatter in %s" % path)
        for line in text[4:end].splitlines():
            line = line.strip()
            if not line or line.startswith("#"):
                continue
            if ":" not in line:
                die("bad frontmatter line in %s: %r" % (path, line))
            key, value = line.split(":", 1)
            meta[key.strip()] = value.strip()
        text = text[end + 5:]
    return meta, text.lstrip("\n").rstrip() + "\n"


def pack_files(pack):
    """Every bot file in the pack, plus the group file if it has one."""
    paths = [os.path.join(pack["_dir"], "bots", b["file"])
             for b in pack.get("bots", [])]
    if pack.get("group"):
        paths.append(os.path.join(pack["_dir"], pack["group"]["file"]))
    return paths


def keys_used_by(pack):
    """Placeholder names this pack's text actually contains, in first-seen order."""
    seen = []
    for path in pack_files(pack):
        if not os.path.exists(path):
            continue
        with open(path) as fh:
            for key in PLACEHOLDER_RE.findall(fh.read()):
                if key not in seen:
                    seen.append(key)
    return seen


def specs_for(pack, shared):
    """Every placeholder the pack uses, in the order it should be asked.

    Declaration order wins — shared.json for the shared questions, pack.json for
    the pack's own — because that is the order a person reads them in. Falling
    back to the order they happen to appear in the bot text gives an interview
    that jumps about.
    """
    own = pack.get("placeholders", {})
    used = keys_used_by(pack)
    ordered = {}
    for key in list(shared) + list(own) + used:
        if key in used and key not in ordered:
            ordered[key] = own.get(key, shared.get(key, {}))
    return ordered


# ------------------------------------------------------------------ resolving

def apply_defaults(values, specs):
    """Fill anything unanswered from its default, or from another answer."""
    filled = dict(values)
    for _ in range(3):  # default_from can chain a couple of levels
        for key, spec in specs.items():
            if filled.get(key):
                continue
            if "default" in spec:
                filled[key] = spec["default"]
            elif spec.get("default_from") and filled.get(spec["default_from"]):
                filled[key] = filled[spec["default_from"]]
    return filled


def values_for(pack, config, shared):
    values = {}
    for block in ("product", pack["_slug"], pack["_slug"].split("-", 1)[-1]):
        section = config.get(block)
        if isinstance(section, dict):
            values.update(section)
    return apply_defaults(values, specs_for(pack, shared))


def substitute(text, values, where, missing, unset):
    def swap(match):
        key = match.group(1)
        value = values.get(key)
        if not value:
            missing.add((key, where))
            return match.group(0)
        value = str(value)
        if UNSET in value:
            unset.add((key, where))
        return value

    return PLACEHOLDER_RE.sub(swap, text)


# -------------------------------------------------------------------- gbot

def gbot(args, dry_run, capture=False):
    cmd = ["gbot"] + args
    if dry_run:
        print("  $ " + " ".join(shell_quote(a) for a in cmd))
        return ""
    # The gateway drops requests often enough to matter — a pack of five bots
    # will routinely lose one to "fetch failed". Retry those; let real errors
    # ("No bot named X", a bad flag) fail immediately.
    last = ""
    for attempt in range(RETRIES):
        result = subprocess.run(cmd, capture_output=True, text=True)
        if result.returncode == 0:
            return result.stdout if capture else ""
        last = (result.stderr or result.stdout or "").strip()
        if not is_transient(last) or attempt == RETRIES - 1:
            break
        time.sleep(RETRY_WAIT * (attempt + 1))
    raise RuntimeError(last or "gbot failed")


def is_transient(message):
    text = (message or "").lower()
    return any(s in text for s in (
        "fetch failed", "timeout", "timed out", "econnreset", "socket hang up",
        "network", "temporarily", "503", "502", "504", "429",
    ))


def shell_quote(arg):
    if re.fullmatch(r"[A-Za-z0-9_./:@=-]+", arg or ""):
        return arg
    if "\n" in arg:
        head = arg.splitlines()[0][:48]
        return "'%s ...(%d lines)'" % (head.replace("'", ""), len(arg.splitlines()))
    return "'%s'" % arg.replace("'", "'\\''")


_roster = {}


def existing_names(kind):
    """Names already on the account, or None if we could not find out.

    Memoised: the roster is read once per run and then kept up to date as we
    create things, so `setup` handing over to the installer costs one call, not
    two.

    None and set() must stay distinguishable. A failed lookup that silently
    became "nothing exists" would make the installer create a second copy of
    every bot, which is the one mistake here that is annoying to undo.
    """
    if kind in _roster:
        return _roster[kind]
    for attempt in range(RETRIES):
        try:
            out = subprocess.run(
                ["gbot", "--json", kind, "list"], capture_output=True, text=True
            )
        except OSError:
            return None
        if out.returncode == 0:
            try:
                listing = json.loads(out.stdout)
            except ValueError:
                return None
            if not isinstance(listing, list):
                return None
            _roster[kind] = {item["name"] for item in listing
                             if isinstance(item, dict) and item.get("name")}
            return _roster[kind]
        if not is_transient(out.stderr or out.stdout) or attempt == RETRIES - 1:
            return None
        time.sleep(RETRY_WAIT * (attempt + 1))
    return None


def check_account():
    """(ok, message) — proves the CLI works by reading the roster.

    `gbot doctor` is the obvious check but it costs 20s or more, and reading the
    roster proves the same thing in about one second. Doctor is only worth
    running when something has already gone wrong and we need its diagnosis.
    """
    if not shutil.which("gbot"):
        return False, ("gbot is not installed. Run:\n"
                       "    npm install --global grok-bot-cli\n"
                       "  then open the Grok Bot app and sign in once.")
    if existing_names("bots") is None or existing_names("groups") is None:
        return gbot_ready()
    return True, ""


def gbot_ready():
    """(ok, message) — is the CLI installed and signed in?"""
    if not shutil.which("gbot"):
        return False, ("gbot is not installed. Run:\n"
                       "    npm install --global grok-bot-cli\n"
                       "  then open the Grok Bot app and sign in once.")
    try:
        out = subprocess.run(["gbot", "doctor"], capture_output=True, text=True)
    except OSError as err:
        return False, "could not run gbot: %s" % err
    text = (out.stdout or "") + (out.stderr or "")
    if "auth: present" in text or "session: usable" in text:
        return True, ""
    return False, ("gbot cannot see your account. Open the Grok Bot app, sign in,\n"
                   "  then run `gbot doctor` to check.")


# ------------------------------------------------------------------- asking

def ask(prompt, default=None, multiline=False, help_text=None):
    print()
    print("  " + prompt)
    if help_text:
        print("  \033[2m%s\033[0m" % help_text)
    if multiline:
        hint = "  (several lines is fine — finish with an empty line"
        hint += "; Enter alone keeps the default)" if default else ")"
        print("  \033[2m%s\033[0m" % hint)
        lines = []
        while True:
            try:
                line = input("  > " if not lines else "    ")
            except EOFError:
                break
            if not line.strip():
                break
            lines.append(line)
        if lines:
            return "\n".join(lines)
        return default or ""
    label = "  > "
    if default:
        shown = default if len(default) < 60 else default[:57] + "..."
        print("  \033[2m[%s]\033[0m" % shown)
    try:
        answer = input(label).strip()
    except EOFError:
        answer = ""
    return answer or (default or "")


def ask_packs(packs):
    print("\nWhich packs do you want?\n")
    for pack in packs:
        bits = "%d bot%s" % (len(pack.get("bots", [])),
                             "" if len(pack.get("bots", [])) == 1 else "s")
        if pack.get("group"):
            bits += " + group"
        print("  %s  %-26s \033[2m%s\033[0m" % (pack["_number"], pack["title"], bits))
    print("\n  Numbers separated by spaces, or 'all'.")
    try:
        raw = input("  > ").strip()
    except EOFError:
        raw = ""
    if not raw or raw.lower() == "all":
        return packs
    chosen = []
    for token in raw.replace(",", " ").split():
        pack = resolve_pack(token)
        if pack["_slug"] not in [p["_slug"] for p in chosen]:
            chosen.append(pack)
    return chosen


def collect(chosen, shared, existing):
    """Ask only for what the chosen packs actually use, shared questions first."""
    config = {"product": dict(existing.get("product", {}))}
    asked = set()

    needed = set()
    for pack in chosen:
        needed.update(keys_used_by(pack))
    # A question that defaults from another one needs that other one asked too,
    # or its default is empty and the person types something they already said.
    for _ in range(3):
        for key in list(needed):
            source = shared.get(key, {}).get("default_from")
            if source:
                needed.add(source)
    shared_needed = [k for k in shared if k in needed]

    if shared_needed:
        print("\n\033[1mAbout your product\033[0m")
        for key in shared_needed:
            spec = shared[key]
            current = config["product"].get(key, "")
            if current and UNSET not in current:
                default = current
            else:
                default = spec.get("default")
                if not default and spec.get("default_from"):
                    default = config["product"].get(spec["default_from"])
            answer = ask(spec.get("ask", key), default,
                         spec.get("multiline"), spec.get("help"))
            if not answer and spec.get("example"):
                answer = spec["example"]
            config["product"][key] = answer
            asked.add(key)

    for pack in chosen:
        specs = specs_for(pack, shared)
        own = [k for k in specs if k not in asked]
        if not own:
            continue
        print("\n\033[1m%s\033[0m" % pack["title"])
        block = dict(existing.get(pack["_slug"], {}))
        for key in own:
            spec = specs[key]
            current = block.get(key, "")
            if current and UNSET not in current:
                default = current
            else:
                default = spec.get("default")
                if not default and spec.get("default_from"):
                    source = spec["default_from"]
                    default = block.get(source) or config["product"].get(source)
            answer = ask(spec.get("ask", key), default,
                         spec.get("multiline"), spec.get("help"))
            if not answer and spec.get("example"):
                answer = spec["example"]
            block[key] = answer
        config[pack["_slug"]] = block

    return config


# ------------------------------------------------------------------- commands

def cmd_list(_args):
    for pack in all_packs():
        bits = "%d bot%s" % (len(pack.get("bots", [])),
                             "" if len(pack.get("bots", [])) == 1 else "s")
        if pack.get("group"):
            bits += " + group"
        print("%s  %-28s %s" % (pack["_number"], pack["title"], bits))
        print("    %s" % pack.get("summary", ""))
        print()
    return 0


def cmd_setup(args):
    print("\n\033[1mGrok Bot use case packs\033[0m")

    ok, message = check_account()
    print("\n%s %s" % ("✓" if ok else "✗", "gbot is ready" if ok else message))
    if not ok:
        return 1

    if not sys.stdin.isatty():
        die("setup needs a terminal it can ask questions in.\n"
            "  Non-interactively: copy config.example.json to config.json, fill it in,\n"
            "  then run `python3 install.py install all`.")

    packs = all_packs()
    chosen = ask_packs(packs)
    if not chosen:
        print("\nNothing chosen.")
        return 0

    existing = {}
    if os.path.exists(CONFIG):
        try:
            with open(CONFIG) as fh:
                existing = json.load(fh)
            print("\n\033[2mFound config.json — press Enter to keep an answer.\033[0m")
        except ValueError:
            pass

    config = collect(chosen, shared_specs(), existing)

    merged = dict(existing)
    merged.update(config)
    if "product" in existing:
        product = dict(existing["product"])
        product.update(config.get("product", {}))
        merged["product"] = product
    with open(CONFIG, "w") as fh:
        json.dump(merged, fh, indent=2, ensure_ascii=False)
        fh.write("\n")
    print("\n\033[2mSaved your answers to config.json — edit it any time.\033[0m")

    args.config = CONFIG
    args.pack = None
    args.prefix = ""
    args.dry_run = False
    args.update = False
    return run_install(chosen, args, finish=True)


def cmd_render(args):
    """Print the finished instruction text, so nobody hand-strips frontmatter."""
    config_path = args.config or CONFIG
    if not os.path.exists(config_path):
        die("no config.json yet — render needs your answers to fill the templates in.\n"
            "  Write config.json (see config.example.json) and try again.")
    with open(config_path) as fh:
        config = json.load(fh)

    pack = resolve_pack(args.pack)
    plan = build_plan(pack, config, shared_specs(), args.prefix)
    if plan["missing"] or plan["unset"]:
        report_placeholder_problems(plan["missing"], plan["unset"], config_path)
        return 1

    items = list(plan["bots"])
    if plan.get("group"):
        items.append(plan["group"])
    if args.bot:
        wanted = args.bot.lower().replace(".md", "")
        items = [i for i in items if wanted in i["name"].lower()]
        if not items:
            die("no bot in %s matches %r." % (pack["_slug"], args.bot))

    if args.json:
        print(json.dumps(items, indent=2, ensure_ascii=False))
        return 0

    for item in items:
        print("=" * 72)
        print("name:         %s" % item["name"])
        print("title:        %s" % item["title"])
        print("avatar:       %s %s" % (item["avatar_shape"], item["avatar_color"]))
        if item.get("members"):
            print("members:      %s" % ", ".join(item["members"]))
        print("=" * 72)
        print(item["description"])
    return 0


def cmd_install(args):
    config_path = args.config or CONFIG
    if not os.path.exists(config_path):
        die("no config.json yet. Either:\n"
            "    python3 install.py                     # asks you the questions (needs a terminal)\n"
            "    cp config.example.json config.json     # or fill it in yourself, then re-run this\n"
            "  Writing config.json directly is the right route for a script or a coding agent.")
    targets = all_packs() if args.pack == "all" else [resolve_pack(args.pack)]
    return run_install(targets, args, finish=False)


def run_install(targets, args, finish):
    config_path = args.config or CONFIG
    with open(config_path) as fh:
        config = json.load(fh)
    shared = shared_specs()

    plans = [build_plan(pack, config, shared, args.prefix) for pack in targets]

    missing, unset = set(), set()
    for plan in plans:
        missing |= plan["missing"]
        unset |= plan["unset"]
    if missing or unset:
        report_placeholder_problems(missing, unset, config_path)
        return 1

    bots_present = existing_names("bots")
    groups_present = existing_names("groups")
    if bots_present is None or groups_present is None:
        if not args.dry_run:
            ok, message = check_account()
            die(message if not ok else
                "could not read what is already on your account, so this would risk\n"
                "  creating a second copy of every bot. Check `gbot doctor` and retry.")
        print("Could not read your account, so nothing below is checked against it: "
              "everything shows as 'create' whether or not it already exists.\n")
        bots_present, groups_present = set(), set()

    print()
    failures = 0
    for plan in plans:
        print("\033[1m%s\033[0m" % plan["title"])
        for bot in plan["bots"]:
            failures += create_or_update(
                "bots", bot, bots_present, args.dry_run, args.update)
        group = plan.get("group")
        if group:
            failures += create_or_update(
                "groups", group, groups_present, args.dry_run, args.update,
                members=group["members"])
        print()

    if args.dry_run:
        print("Dry run — nothing was created.")
        return 0
    if failures:
        print("%d item(s) failed; everything else was created. Run the same command "
              "again\nto make up the difference — what already exists is skipped."
              % failures)
    if finish or not failures:
        next_steps(plans)
    return 1 if failures else 0


def next_steps(plans):
    print("\033[1mNow sign the bots in\033[0m")
    print("\033[2mEvery bot on your account shares one computer and one browser, so each\n"
          "sign-in only has to happen once. Open a bot's screen to do it.\033[0m\n")
    seen = set()
    for plan in plans:
        items = [s for s in plan.get("signins", []) if s not in seen]
        if not items:
            continue
        seen.update(items)
        print("  %s" % plan["title"])
        for item in items:
            print("    □ %s" % item)
        print()

    starters = [(p["title"], p["first_message"]) for p in plans if p.get("first_message")]
    if starters:
        print("\033[1mThen try it\033[0m\n")
        for title, message in starters:
            print("  %s" % title)
            print("    \033[2m%s\033[0m" % message)
            print()


def build_plan(pack, config, shared, prefix):
    values = values_for(pack, config, shared)
    missing, unset = set(), set()
    plan = {
        "slug": pack["_slug"],
        "title": pack.get("title", pack["_slug"]),
        "signins": pack.get("signins", []),
        "first_message": pack.get("first_message"),
        "bots": [],
        "missing": missing,
        "unset": unset,
    }

    by_file = {}
    for entry in pack.get("bots", []):
        path = os.path.join(pack["_dir"], "bots", entry["file"])
        if not os.path.exists(path):
            die("%s lists bots/%s in pack.json, but that file does not exist."
                % (pack["_slug"], entry["file"]))
        meta, body = parse_bot_file(path)
        where = "%s/bots/%s" % (pack["_slug"], entry["file"])
        name = prefix + substitute(meta.get("name", ""), values, where, missing, unset)
        plan["bots"].append({
            "name": name,
            "title": substitute(meta.get("title", ""), values, where, missing, unset),
            "description": substitute(body, values, where, missing, unset),
            "avatar_shape": meta.get("avatar_shape", ""),
            "avatar_color": meta.get("avatar_color", ""),
        })
        by_file[entry["file"]] = name

    group = pack.get("group")
    if group:
        path = os.path.join(pack["_dir"], group["file"])
        if not os.path.exists(path):
            die("%s names %s as its group file, but that file does not exist."
                % (pack["_slug"], group["file"]))
        unknown = [f for f in group["members"] if f not in by_file]
        if unknown:
            die("%s lists %s as group members, but they are not in the pack's bots list."
                % (pack["_slug"], ", ".join(unknown)))
        if len(group["members"]) > MAX_GROUP_MEMBERS:
            die("%s has %d group members; Grok Bot allows at most %d."
                % (pack["_slug"], len(group["members"]), MAX_GROUP_MEMBERS))
        meta, body = parse_bot_file(path)
        where = "%s/%s" % (pack["_slug"], group["file"])
        plan["group"] = {
            "name": prefix + substitute(meta.get("name", ""), values, where, missing, unset),
            "title": substitute(meta.get("title", ""), values, where, missing, unset),
            "description": substitute(body, values, where, missing, unset),
            "avatar_shape": meta.get("avatar_shape", ""),
            "avatar_color": meta.get("avatar_color", ""),
            "members": [by_file[f] for f in group["members"]],
        }
    return plan


def create_or_update(kind, item, present, dry_run, update, members=None):
    label = "group" if kind == "groups" else "bot"
    exists = item["name"] in present

    if exists and not update:
        print("  \033[2m·\033[0m %s \033[2m— already there, left alone\033[0m" % item["name"])
        return 0

    args = [kind, "update" if exists else "create"]
    args += [item["name"]] if exists else ["--name", item["name"]]
    if item.get("title"):
        args += ["--title", item["title"]]
    args += ["--description", item["description"]]
    if item.get("avatar_shape"):
        args += ["--avatar-shape", item["avatar_shape"]]
    if item.get("avatar_color"):
        args += ["--avatar-color", item["avatar_color"]]
    if members and not exists:
        for member in members:
            args += ["--member", member]

    verb = "updated" if exists else "created"
    try:
        gbot(args, dry_run)
    except RuntimeError as err:
        print("  \033[31m✗\033[0m %s — %s" % (item["name"], err))
        return 1
    if not dry_run:
        print("  \033[32m✓\033[0m %s \033[2m(%s %s)\033[0m" % (item["name"], label, verb))

    # `groups update` does not take --member; membership is set separately.
    if members and exists:
        set_args = [kind, "set", item["name"]]
        for member in members:
            set_args += ["--member", member]
        try:
            gbot(set_args, dry_run)
        except RuntimeError as err:
            print("      \033[31mmembers failed:\033[0m %s" % err)
            return 1
    present.add(item["name"])
    return 0


def report_placeholder_problems(missing, unset, config_path):
    keys = sorted({k for k, _ in missing} | {k for k, _ in unset})
    print("\nThese still need an answer in %s:\n" % os.path.basename(config_path))
    for key in keys:
        where = sorted({w for k, w in (missing | unset) if k == key})
        print("  %-22s \033[2m%s\033[0m" % (key, where[0]))
    print("\nEdit %s and add them, or run `python3 install.py` from a terminal\n"
          "to be asked for them." % os.path.basename(config_path))


def die(message):
    print("\n" + message, file=sys.stderr)
    sys.exit(2)


def main():
    parser = argparse.ArgumentParser(
        description="Put the Grok Bot use case packs onto your account.")
    sub = parser.add_subparsers(dest="command")

    sub.add_parser("setup", help="pick packs, answer questions, install (the default)")
    sub.add_parser("list", help="show the available packs")

    render = sub.add_parser(
        "render", help="print the filled-in instructions without creating anything")
    render.add_argument("pack", help="pack number or name")
    render.add_argument("bot", nargs="?", help="just one bot, matched on name")
    render.add_argument("--config", default=None)
    render.add_argument("--prefix", default="")
    render.add_argument("--json", action="store_true",
                        help="emit name/title/avatar/description as JSON")

    install = sub.add_parser("install", help="install from an existing config.json")
    install.add_argument("pack", help="pack number, name, or 'all'")
    install.add_argument("--config", default=None)
    install.add_argument("--prefix", default="",
                         help="prepend this to every bot and group name")
    install.add_argument("--dry-run", action="store_true",
                         help="show what would happen and create nothing")
    install.add_argument("--update", action="store_true",
                         help="rewrite bots that already exist by that name")

    args = parser.parse_args()
    if args.command == "list":
        return cmd_list(args)
    if args.command == "render":
        return cmd_render(args)
    if args.command == "install":
        return cmd_install(args)
    return cmd_setup(args)


if __name__ == "__main__":
    try:
        sys.exit(main())
    except KeyboardInterrupt:
        print("\nStopped. Nothing further was created.")
        sys.exit(130)
