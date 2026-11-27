#!/usr/bin/env python3
"""Mixkit music helper for the find-music skill. Stdlib + ffmpeg only.

  music.py list <category>
  music.py fit --page URL --track ID --duration S --cuts "2.5,6,9" --out DIR [--bpm 60-110] [--fade 3]
"""
import argparse, array, datetime, html, json, math, os, re, subprocess, sys, urllib.request

SKILL_DIR = os.path.dirname(os.path.realpath(__file__))
CATEGORIES = {"classical", "piano", "calm", "peaceful", "ambient", "lounge"}
BLOCKED = {"fashion", "luxury", "elegant"}  # mostly house
LICENCE = "Mixkit Stock Music Free License — https://mixkit.co/license/#musicFree"
MP3_RE = re.compile(r"https://assets\.mixkit\.co/music/(\d+)/\1\.mp3")
SR, HOP = 11025, 256
FPS = SR / HOP

def die(msg):
    sys.exit(f"error: {msg}")

def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()

def category_url(cat):
    if cat in BLOCKED:
        die(f"'{cat}' is skipped: mostly house")
    if cat not in CATEGORIES:
        die(f"category must be one of {sorted(CATEGORIES)}")
    return f"https://mixkit.co/free-stock-music/{cat}/"  # piano/calm/peaceful 301 to /discover/

def parse_page(page):
    """Tracks on a category page: JSON-LD for metadata, card markup for tags."""
    meta = {}
    def walk(node):
        if isinstance(node, dict):
            if node.get("@type") == "MusicRecording" and "url" in node:
                meta[node["url"]] = node
            node = list(node.values())
        if isinstance(node, list):
            for child in node:
                walk(child)
    for block in re.findall(r'<script type="application/ld\+json">(.*?)</script>', page, re.S):
        try:
            walk(json.loads(block))
        except ValueError:
            continue
    tracks = []
    for chunk in page.split('data-audio-player-preview-url-value="')[1:]:
        url = chunk[: chunk.index('"')]
        m = MP3_RE.fullmatch(url)
        if not m or url not in meta:
            continue
        card = chunk[: chunk.find("item-grid__item")]
        node = meta[url]
        d = re.fullmatch(r"PT(?:(\d+)M)?(?:(\d+)S)?", node.get("duration", "")) or [None, 0, 0]
        tracks.append({
            "id": m.group(1),
            "name": html.unescape(node["name"]),
            "artist": html.unescape(node.get("byArtist", "")),
            "genre": node.get("genre", ""),
            "seconds": int(d[1] or 0) * 60 + int(d[2] or 0),
            "tags": [html.unescape(t) for t in re.findall(r'meta-links__link"[^>]*>([^<]+)</a>', card)],
            "mp3": url,
        })
    return tracks


def cmd_list(a):
    url = category_url(a.category)
    for t in parse_page(get(url).decode()):
        print(f"{t['id']:>5}  {t['seconds'] // 60}:{t['seconds'] % 60:02d}  {t['name']} — {t['artist']}  [{', '.join(t['tags'])}]")
    print(f"page: {url}")


def decode(src, seconds):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-t", str(seconds), "-i", src, "-ac", "1", "-ar", str(SR), "-f", "s16le", "-"],
                         capture_output=True, check=True).stdout
    return array.array("h", raw[: len(raw) // 2 * 2])


def onset_envelope(pcm):
    prev, env = 0.0, []
    for i in range(0, len(pcm) - 2 * HOP, HOP):
        e = math.log(1e-9 + sum(x * x for x in pcm[i : i + 2 * HOP]))
        env.append(max(0.0, e - prev))
        prev = e
    return env


def track_beats(env, lo, hi):
    """Tempo by autocorrelation over [lo, hi] BPM, then best beat phase. Returns (bpm, phase_s, confidence)."""
    n = len(env)
    def acf(lag):
        k, f = int(lag), lag - int(lag)
        return sum(env[i] * (env[i + k] * (1 - f) + env[i + k + 1] * f) for i in range(n - k - 1))
    scores = [(acf(FPS * 60 / b), b) for b in [lo + 0.5 * i for i in range(int((hi - lo) * 2) + 1)]]
    def comb(b):  # score every beat phase; exact beat positions, so no lag quantisation
        period, out = FPS * 60 / b, []
        for ph in range(int(period)):
            idx = [int(round(ph + k * period)) for k in range(int((n - 1 - ph) / period) + 1)]
            out.append((sum(env[i] for i in idx) / len(idx), ph))
        return out
    _, bpm = max(scores)
    phases, bpm = max(((comb(b), b) for b in [bpm + 0.02 * i for i in range(-40, 41)]), key=lambda x: max(x[0]))
    top, ph = max(phases)
    mean = sum(s for s, _ in phases) / len(phases)
    # onset shows in the first 2*HOP window containing it: on average 1.5 hops after frame start
    return round(bpm, 2), ph / FPS + 1.5 * HOP / SR, top / mean if mean else 0.0


def fit_grid(cuts, bpm, phase, track_len, duration):
    """Pick playback rate r (±4%) and start offset so output beats land nearest the cuts."""
    beat = 60 / bpm
    best = None
    for ri in range(-40, 41):
        r = 1 + ri / 1000
        p = beat / r
        for li in range(int(p / 0.005)):
            lead = li * 0.005
            err = sum(abs((c - lead + p / 2) % p - p / 2) for c in cuts) / len(cuts) if cuts else 0
            cost = err + 0.2 * abs(1 - r)
            if best is None or cost < best[0]:
                start = phase - lead * r
                start += math.ceil(-start / beat) * beat if start < 0 else 0
                if start + duration * r <= track_len:
                    best = (cost, err, r, start, lead, p)
    if best is None:
        die("track too short for the video at any start offset; pick a longer track")
    _, err, r, start, lead, p = best
    snapped = [round(lead + round((c - lead) / p) * p, 3) for c in cuts]
    return r, start, err, snapped


def loudnorm_chain(pre, stats=None):
    ln = "loudnorm=I=-14:TP=-1:LRA=11"
    if stats:
        ln += (f":measured_I={stats['input_i']}:measured_TP={stats['input_tp']}:measured_LRA={stats['input_lra']}"
               f":measured_thresh={stats['input_thresh']}:offset={stats['target_offset']}:linear=true")
    return f"{pre},{ln}:print_format=json"


def cmd_fit(a):
    out = os.path.realpath(a.out)
    if out == SKILL_DIR or out.startswith(SKILL_DIR + os.sep):
        die("never save tracks inside the skill folder")
    lo, hi = (float(x) for x in a.bpm.split("-"))
    cuts = sorted(float(c) for c in a.cuts.split(",") if c.strip()) if a.cuts else []
    cuts = [c for c in cuts if 0 < c < a.duration]

    track = next((t for t in parse_page(get(a.page).decode()) if t["id"] == a.track), None)
    if not track:
        die(f"track {a.track} not on {a.page}")
    os.makedirs(out, exist_ok=True)
    slug = re.sub(r"[^a-z0-9]+", "-", track["name"].lower()).strip("-")
    src = os.path.join(out, f"mixkit-{track['id']}-{slug}.mp3")
    if os.path.exists(src):
        print(f"reusing {src} (no download)")
    else:
        with open(src, "wb") as f:
            f.write(get(track["mp3"]))
        date = datetime.date.today().isoformat()
        with open(os.path.join(out, "MUSIC_CREDITS.md"), "w") as f:
            f.write(f"# Music credits\n\n- Track: {track['name']}\n- Artist: {track['artist']}\n"
                    f"- Link: {a.page} (file: {track['mp3']})\n- Licence: {LICENCE}\n- Downloaded: {date}\n")

    track_len = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", src],
                                     capture_output=True, text=True, check=True).stdout)
    env = onset_envelope(decode(src, min(track_len, a.duration * 1.05 + 10)))
    bpm, phase, conf = track_beats(env, lo, hi)
    r, start, err, snapped = fit_grid(cuts, bpm, phase, track_len, a.duration)

    fade = min(a.fade, a.duration / 4)
    pre = (f"atrim=start={start:.4f},asetpts=PTS-STARTPTS,atempo={r:.3f},atrim=end={a.duration},"
           f"afade=t=in:d=0.02,afade=t=out:st={a.duration - fade:.3f}:d={fade:.3f}")
    probe = subprocess.run(["ffmpeg", "-hide_banner", "-i", src, "-af", loudnorm_chain(pre), "-f", "null", "-"],
                           capture_output=True, text=True, check=True).stderr
    stats = json.loads(probe[probe.rindex("{") : probe.rindex("}") + 1])
    dst = os.path.join(out, f"music-{slug}-fit.wav")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-af", loudnorm_chain(pre, stats),
                    "-ar", "48000", "-c:a", "pcm_s24le", dst], capture_output=True, check=True)
    check = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", dst, "-af", "ebur128=peak=true", "-f", "null", "-"],
                           capture_output=True, text=True).stderr
    lufs = re.findall(r"I:\s+(-?[\d.]+) LUFS", check)[-1]
    tp = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", check)[-1]

    print(json.dumps({
        "track": f"{track['name']} — {track['artist']}", "source": src, "output": dst,
        "bpm": bpm, "beat_confidence": round(conf, 2), "rate": r, "start_s": round(start, 3), "fade_s": fade,
        "cuts": cuts, "beat_snapped_cuts": snapped, "mean_cut_offset_ms": round(err * 1000),
        "integrated_lufs": float(lufs), "true_peak_dbtp": float(tp),
    }, indent=2))
    if float(tp) > -1.0:
        print("warning: true peak above -1 dBTP", file=sys.stderr)

def main():
    p = argparse.ArgumentParser()
    sub = p.add_subparsers(dest="cmd", required=True)
    l = sub.add_parser("list"); l.add_argument("category"); l.set_defaults(fn=cmd_list)
    f = sub.add_parser("fit"); f.set_defaults(fn=cmd_fit)
    f.add_argument("--page", required=True); f.add_argument("--track", required=True)
    f.add_argument("--duration", type=float, required=True); f.add_argument("--cuts", default="")
    f.add_argument("--out", required=True); f.add_argument("--bpm", default="50-160")
    f.add_argument("--fade", type=float, default=3.0)
    a = p.parse_args()
    a.fn(a)

if __name__ == "__main__":
    main()
