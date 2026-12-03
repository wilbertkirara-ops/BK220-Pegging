#!/usr/bin/env python3
"""BK220 pegging - evening office check of the day's reports.
Usage: python3 evening_check.py [YYYY-MM-DD] [--json list.json]   (supervisor key in env BK220_KEY)
Reads the day's drafts / submitted reports from the sync server, compares each pegged centre with
Tower Schedule R02 (position) and with the LiDAR DTM level at the centre (towers.json last field), checks the
two alignment pegs and prints a short summary (Markdown)."""
import json, math, os, sys, statistics, urllib.request, datetime
URL = "https://script.google.com/macros/s/AKfycbwgDIwVBMwfHNhudejQFGdKlHq-JCiyRfu8ogg3UyQZipbqFXRLzuvDPUFvVEpXQRZ0/exec"
TOKEN = "bk220peg-qaF_x9QDZiI_YUprQ8CAaQ"
TOWERS = "https://raw.githubusercontent.com/wilbertkirara-ops/BK220-Pegging/main/towers.json"
TEAM = {1: "Team 1 Robert", 2: "Team 2 Ramadhan"}
XY, GL, AL = 0.05, 0.30, 0.05

START = "2026-12-04"   # Day 1. Program R11: Team 1 alone on Day 1-2, two teams from Day 3 (7 towers per team per day)
def plan(d, team):
    if d < 1 or d > 14: return []
    if d <= 2: return [7 * (d - 1) + i for i in range(1, 8)] if team == 1 else []
    b = 14 + 14 * (d - 3); return [k for k in ((range(b + 1, b + 8)) if team == 1 else range(b + 8, b + 15)) if k <= 174]

def get(url, body=None):
    req = urllib.request.Request(url, data=json.dumps(body).encode() if body else None, headers={"Content-Type": "text/plain"})
    with urllib.request.urlopen(req, timeout=120) as r: return json.loads(r.read().decode())

def main():
    a = [x for x in sys.argv[1:] if not x.startswith("--")]
    day = a[0] if a else (datetime.datetime.utcnow() + datetime.timedelta(hours=2)).date().isoformat()
    if "--json" in sys.argv: lst = json.load(open(sys.argv[sys.argv.index("--json") + 1]))
    else: lst = get(URL, {"action": "list", "token": TOKEN, "key": os.environ.get("BK220_KEY", "")})
    if not lst.get("ok"): print("Server error:", lst.get("error")); return 1
    TW = {t[0]: t for t in (json.load(open(os.environ["BK220_TOWERS"])) if os.environ.get("BK220_TOWERS") else get(TOWERS))}
    BY = {}
    for kind in ("drafts", "reports"):
        for r in lst.get(kind, []):
            if r.get("date") != day: continue
            cur = BY.get(r["team"])
            if kind == "reports" or not cur: BY[r["team"]] = dict(r, _kind=kind)
    out = [f"## BK220 evening check, {day}"]
    if not BY: out.append("No report received for this date." if any(plan((datetime.date.fromisoformat(day) - datetime.date.fromisoformat(START)).days + 1, t) for t in (1, 2)) else "No pegging planned for this date."); print("\n".join(out)); return 0
    d = (datetime.date.fromisoformat(day) - datetime.date.fromisoformat(START)).days + 1
    for tm in (1, 2):
        if tm not in BY and plan(d, tm): out.append(f"- {TEAM[tm]}: **no report received** (planned T{plan(d, tm)[0]}-T{plan(d, tm)[-1]}).")
    rows, ddtm = [], []
    for tm, r in sorted(BY.items()):
        ks = sorted(int(k) for k in (r.get("towers") or {}))
        g = r.get("gpts") or {}
        peg = [k for k in ks if r["towers"][str(k)].get("c")]
        nog = [k for k in peg if not (g.get(str(k)) or {}).get("e")]
        out.append(f"- {TEAM[tm]} ({'submitted' if r['_kind'] == 'reports' else 'draft, not submitted'}): {len(peg)}/{len(ks)} centres pegged"
                   + (f"; no GNSS file for T{', T'.join(map(str, nog))}" if nog else "") + ".")
        for k in ks:
            q = g.get(str(k)) or {}
            if q.get("e") is None: continue
            t = TW[k]; dxy = math.hypot(q["e"] - t[4], q["n"] - t[5]); dr = q["z"] - t[6]; dd = q["z"] - t[9] if len(t) > 9 else None
            if dd is not None and dxy < 5: ddtm.append(dd)
            al = q.get("al") or {}; flags = []
            if dxy > XY: flags.append(f"dXY {dxy:.3f} m")
            if dd is not None and abs(dd) > GL: flags.append(f"GL vs DTM {dd:+.2f} m (leg levels unconfirmed)")
            if len(al) < 2: flags.append(f"alignment pegs {len(al)}/2")
            for key, p in sorted(al.items()):
                nb = TW.get(k - 1 if key == "BK" else k + 1); ob = TW.get(k + 1 if key == "BK" else k - 1)
                if nb: b = math.atan2(nb[4] - t[4], nb[5] - t[5])
                else: b = math.atan2(t[4] - ob[4], t[5] - ob[5])
                dx, dy = p["e"] - t[4], p["n"] - t[5]; off = abs(dx * math.cos(b) - dy * math.sin(b)); along = dx * math.sin(b) + dy * math.cos(b)
                d = math.hypot(p["e"] - q["e"], p["n"] - q["n"])
                if along <= 0: flags.append(f"{key} on wrong side")
                elif off > AL: flags.append(f"{key} {off:.3f} m off line")
                if d < 9.5 or d > 15.5: flags.append(f"{key} at {d:.1f} m")
            sol = (q.get("q") or {}).get("sol")
            if sol and "fix" not in sol.lower(): flags.append(f"centre not fixed ({sol})")
            rows.append((k, tm, dxy, dr, dd, flags))
    if ddtm:
        med = statistics.median(ddtm)
        if len(ddtm) >= 3 and abs(med) > 2 and max(ddtm) - min(ddtm) < 1.5:
            out.append(f"\n**Systematic height difference GNSS - DTM: median {med:+.2f} m over {len(ddtm)} towers.** Probably ellipsoidal vs geoid heights: enter it in R09 Notes C50 before reading the DTM check.")
    bad = [r for r in rows if r[5]]
    out.append(f"\n**To re-check: {len(bad)} of {len(rows)} towers with a GNSS file.**" if bad else (f"\nAll {len(rows)} towers with a GNSS file are within tolerance." if rows else "\nNo GNSS file imported yet for this date."))
    for k, tm, dxy, dr, dd, fl in bad: out.append(f"- T{k} (T{tm}): " + "; ".join(fl))
    out.append("\nThen: Settings > Field Sheet R:U (.csv) into BK220_Pegging_Program_R09.xlsx; DTM check in Field Sheet AB:AD.")
    print("\n".join(out)); return 0

if __name__ == "__main__": sys.exit(main())
