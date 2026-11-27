/* BK220 Pegging – GNSS controller file import and pegging QC.
   Reads CSV / TXT exports (comma, semicolon, tab or space separated, with or without header).
   With a header (e.g. the controller export "Point Name, …, North, East, Height, …, Solution, …, HRMS, VRMS …")
   the columns are taken by name: Height is used, never Ellipsoidal / Antenna / Stake height.
   Without a header, E/N/Z are picked by magnitude.
   Field work per tower: the centre peg and two line-alignment pegs on the line axis, 10–15 m from the centre:
   BK towards the previous tower, FW towards the next tower.
   Point names: centre "T15" / "15" / "T015" / "AP05"; alignment "T15_BK", "T15_FW" (also T15BK, 15-fw, AP05_BK).
   Points with other names (Pt12, pt48…) are matched by position: centre within 1 m of a design centre,
   alignment peg 7–18 m from the centre within 3° of the line direction.
   Coordinates must be Rwanda TM 2005 (E 330 000–680 000, N 4 640 000–4 920 000). */
(function (g) {
  "use strict";
  const TOL = { xy: 0.05, gl: 0.30, far: 5.0, hrms: 0.02, vrms: 0.03, base: 15000, auto: 1.0, autoAng: 12, wrong: 100, al: 0.05, alMin: 9.5, alMax: 15.5, alAng: 3 };
  const NAME = /^T?0*(\d{1,3})(?:[\s_\-.]*(?:(BK|FW)|([ABCD])[\s_\-.]*0*(\d{1,2})))?$/i;
  const APNAME = /^AP[\s_\-.]*0*(\d{1,3})(?:[\s_\-.]*(?:(BK|FW)|([ABCD])[\s_\-.]*0*(\d{1,2})))?$/i;
  const isE = v => v > 330000 && v < 680000, isN = v => v > 4640000 && v < 4920000, isZ = v => v > 800 && v < 4600;
  const num = s => { const v = Number(String(s == null ? "" : s).replace(/\s/g, "")); return s !== "" && s != null && isFinite(v) ? v : null; };
  const norm = h => String(h).replace(/^﻿/, "").trim().toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

  function headerMap(f) {
    const h = f.map(norm), find = (...c) => { for (const x of c) { const i = h.indexOf(x); if (i >= 0) return i; } return -1; };
    const m = { name: find("point name", "name", "point", "pt name", "pt", "station"), n: find("north", "northing", "n", "local n", "grid north"),
      e: find("east", "easting", "e", "local e", "grid east"), z: find("height", "elevation", "elev", "orthometric height", "ortho height", "h", "z"),
      zell: find("ellipsoidal height", "ellipsoid height", "ellip height"), code: find("code", "description", "desc", "remark"),
      sol: find("solution", "solution type", "status", "fix type"), hrms: find("hrms", "h rms", "hprec", "h prec", "h precision"),
      vrms: find("vrms", "v rms", "vprec", "v prec", "v precision"), base: find("hd to base", "baseline", "base distance", "sd to base"),
      utc: find("utc start time", "utc time", "utc", "utc end time") };
    return m.n >= 0 && m.e >= 0 ? m : null;
  }
  function matchName(s) {
    if (!s) return null; s = String(s).trim(); let m = s.match(NAME);
    const r = (m, key) => ({ [key]: +m[1], al: m[2] ? m[2].toUpperCase() : null, leg: m[3] ? m[3].toUpperCase() : null, idx: m[4] ? +m[4] : 0 });
    if (m) return r(m, "tower");
    m = s.match(APNAME); if (m) return r(m, "ap");
    return null;
  }

  function parse(text) {
    const lines = String(text).replace(/\r/g, "").split("\n");
    const out = [], free = [], rejected = []; let utm = 0, H = null, ellOnly = true, withZell = 0;
    for (const raw of lines) {
      const line = raw.trim(); if (!line) continue;
      const sep = line.includes(";") ? ";" : line.includes("\t") ? "\t" : line.includes(",") ? "," : /\s+/;
      const f = line.split(sep).map(s => s.trim().replace(/^"|"$/g, ""));
      if (!H) { const hm = headerMap(f); if (hm && num(f[hm.n]) == null && num(f[hm.e]) == null) { H = hm; continue; } }
      const nums = f.map(num).filter(v => v != null);
      if (nums.some(v => v > 600000 && v < 900000) && nums.some(v => v > 9600000 && v < 9900000) && !nums.some(isN)) { utm++; continue; }
      let E = null, N = null, Z = null, name = null, nm = null, q = null;
      if (H) {
        E = num(f[H.e]); N = num(f[H.n]);
        if (E != null && N != null && !isE(E) && isE(N) && isN(E)) { const x = E; E = N; N = x; }
        Z = H.z >= 0 ? num(f[H.z]) : null;
        name = H.name >= 0 ? f[H.name] : f[0]; nm = matchName(name) || (H.code >= 0 ? matchName(f[H.code]) : null);
        q = { sol: H.sol >= 0 ? f[H.sol] : "", hrms: H.hrms >= 0 ? num(f[H.hrms]) : null, vrms: H.vrms >= 0 ? num(f[H.vrms]) : null,
          base: H.base >= 0 ? num(f[H.base]) : null, utc: H.utc >= 0 ? f[H.utc] : "" };
        if (H.zell >= 0 && Z != null) { withZell++; if (num(f[H.zell]) !== Z) ellOnly = false; }
      }
      if (E == null || !isE(E)) E = nums.find(isE); if (N == null || !isN(N)) N = nums.find(isN);
      if (Z == null || !isZ(Z)) Z = nums.filter(v => v !== E && v !== N).find(isZ);
      if (!H) { for (const s of f) { if (num(s) != null && !/^\d{1,3}$/.test(s)) continue; const m = matchName(s); if (m && !(num(s) != null && s !== f[0])) { name = s; nm = m; break; } } if (!name) name = f[0]; }
      if (E == null || N == null || Z == null) { if (/\d/.test(line)) rejected.push(line); continue; }
      const p = { name, e: E, n: N, z: Z, q };
      if (nm && nm.tower != null && (nm.tower < 1 || nm.tower > 174)) nm = null;
      if (nm && nm.leg && (nm.idx < 1 || nm.idx > 10)) nm = null;
      if (nm) out.push(Object.assign(p, nm)); else free.push(p);
    }
    return { points: out, free, rejected, utm, header: !!H, ellipsoidal: !!H && withZell > 0 && ellOnly };
  }

  const brg = (de, dn) => (Math.atan2(de, dn) * 180 / Math.PI + 360) % 360;
  const adiff = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
  function utcIso(s) { const m = String(s || "").match(/^(\d{4})-(\d\d)-(\d\d)[ T](\d\d):(\d\d)(?::(\d\d))?/); return m ? new Date(Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0))).toISOString() : null; }

  /* Store points into the report. design = {k: {k, e, n, z, ap, bb, fb}} (bb / fb = bearing to the previous / next tower, deg).
     Optional, enables AP names, the wrong-job guard and matching by position. Last observation of a name wins. */
  function attach(rep, parsed, fileName, towersAllowed, design) {
    rep.gpts = rep.gpts || {}; const touched = new Set(), ignored = new Set(), wrong = new Set(), now = new Date().toISOString(); let auto = 0, legPts = 0;
    const apMap = {}; if (design) Object.values(design).forEach(t => { const m = String(t.ap || "").match(/^AP0*(\d+)$/i); if (m) apMap[+m[1]] = t.k; });
    const slot = k => rep.gpts[k] = rep.gpts[k] || { al: {} };
    const put = (k, p, al, how) => {
      if (towersAllowed && !towersAllowed.has(k)) { ignored.add(k); return; }
      const gq = slot(k); gq.al = gq.al || {};
      if (!al) { gq.e = p.e; gq.n = p.n; gq.z = p.z; gq.q = p.q || null; gq.t = p.q ? utcIso(p.q.utc) : null; gq.how = how; gq.src = p.name; }
      else gq.al[al] = { e: p.e, n: p.n, z: p.z, q: p.q || null, t: p.q ? utcIso(p.q.utc) : null, how, src: p.name };
      gq.file = fileName; gq.at = now; touched.add(k); if (how === "auto") auto++;
    };
    for (const p of parsed.points) {
      const k = p.tower != null ? p.tower : apMap[p.ap];
      if (k == null) { parsed.free.push(p); continue; }
      // a name that fits but is far from that tower belongs to another job (e.g. "AP2" of another line): never attach it
      if (design && design[k] && Math.hypot(p.e - design[k].e, p.n - design[k].n) > TOL.wrong) { wrong.add(p.name); continue; }
      if (p.leg) { legPts++; continue; }                       // leg points are not part of the field work
      put(k, p, p.al, "name");
    }
    let left = parsed.free;
    if (design && left.length) {
      const cand = Object.values(design).filter(t => !towersAllowed || towersAllowed.has(t.k));
      const best = {};
      left.forEach((p, i) => cand.forEach(t => { const d = Math.hypot(p.e - t.e, p.n - t.n); if (d <= TOL.auto && (!best[t.k] || d < best[t.k].d)) best[t.k] = { i, d }; }));
      const used = new Set();
      Object.entries(best).forEach(([k, b]) => { const gq = rep.gpts[k]; if (gq && gq.e != null && gq.how === "name") return; put(+k, left[b.i], null, "auto"); used.add(b.i); });
      left = left.filter((p, i) => !used.has(i));
      const used2 = new Set();
      left.forEach((p, i) => { for (const t of cand) { const gq = rep.gpts[t.k], c = gq && gq.e != null ? gq : t;
        const d = Math.hypot(p.e - c.e, p.n - c.n); if (d < 7 || d > 18) continue; const b = brg(p.e - c.e, p.n - c.n);
        const al = t.bb != null && adiff(b, t.bb) <= TOL.alAng ? "BK" : t.fb != null && adiff(b, t.fb) <= TOL.alAng ? "FW" : null; if (!al) continue;
        const cur = gq && gq.al && gq.al[al]; if (cur && cur.how === "name") continue;
        put(t.k, p, al, "auto"); used2.add(i); break; } });
      left = left.filter((p, i) => !used2.has(i));
    }
    return { towers: [...touched].sort((a, b) => a - b), ignored: [...ignored].sort((a, b) => a - b), auto, unmatched: left.length, wrong: [...wrong], legPts };
  }

  /* Measurement quality of one point: list of problems. */
  function qual(q) {
    const f = []; if (!q) return f;
    if (q.sol && !/fix/i.test(q.sol)) f.push("NOT FIXED (" + q.sol + ")");
    if (q.hrms != null && q.hrms > TOL.hrms) f.push("HRMS " + q.hrms.toFixed(3));
    if (q.vrms != null && q.vrms > TOL.vrms) f.push("VRMS " + q.vrms.toFixed(3));
    if (q.base != null && q.base > TOL.base) f.push("BASE " + (q.base / 1000).toFixed(1) + " km");
    return f;
  }

  /* Alignment peg against the design line: distance from the pegged centre and offset from the line axis
     (axis through the design centre towards the previous (BK) or next (FW) tower). */
  function alCheck(p, gq, t, key) {
    const b = (key === "BK" ? t.bb : t.fb) * Math.PI / 180, c = gq.e != null ? gq : t;
    const d = Math.hypot(p.e - c.e, p.n - c.n), dx = p.e - t.e, dy = p.n - t.n;
    const off = Math.abs(dx * Math.cos(b) - dy * Math.sin(b)), along = dx * Math.sin(b) + dy * Math.cos(b);
    return { d, off: along > 0 ? off : Infinity };
  }

  /* QC of one tower. t = design {e, n, z, dtm, bb, fb} (dtm = LiDAR DTM level at the centre, the check of the DTM leg levels). datumOff = systematic height offset of the file (m), or 0. */
  function qc(gq, t, datumOff) {
    const r = { has: !!gq && gq.e != null, flags: [], alN: 0, al: {} };
    if (!gq) { r.flags.push("NO GNSS"); return r; }
    if (gq.e != null) {
      r.dxy = Math.hypot(gq.e - t.e, gq.n - t.n); r.dgl = gq.z - t.z; r.dglC = r.dgl - (datumOff || 0);
      if (r.dxy > TOL.far) r.flags.push("FAR FROM DESIGN"); else if (r.dxy > TOL.xy) r.flags.push("RE-CHECK XY");
      if (Math.abs(r.dglC) > TOL.gl) r.flags.push("GL vs R01");
      if (t.dtm != null) { r.ddtm = gq.z - t.dtm - (datumOff || 0); if (Math.abs(r.ddtm) > TOL.gl) r.flags.push("GL vs DTM"); }
      qual(gq.q).forEach(x => r.flags.push(x));
    } else r.flags.push("NO CENTRE");
    ["BK", "FW"].forEach(key => { const p = gq.al && gq.al[key]; if (!p) return; r.alN++; const a = alCheck(p, gq, t, key); r.al[key] = a;
      if (a.off === Infinity) r.flags.push(key + " ON WRONG SIDE");
      else if (a.off > TOL.al) r.flags.push(key + " OFF LINE " + a.off.toFixed(3) + " m");
      if (a.d < TOL.alMin || a.d > TOL.alMax) r.flags.push(key + " AT " + a.d.toFixed(1) + " m");
      qual(p.q).forEach(x => r.flags.push(key + " " + x)); });
    if (r.alN < 2) r.flags.push("ALIGNMENT " + r.alN + "/2");
    const offs = Object.values(r.al).map(a => a.off).filter(isFinite); r.alOff = offs.length ? Math.max(...offs) : null;
    r.ok = r.has && r.flags.length === 0;
    return r;
  }

  /* Systematic height offset over several towers (ellipsoidal vs orthometric heights, wrong antenna height).
     gpts = {k: gq}, BY = design. Returns {n, med, spread, suspect}. */
  function datum(gpts, BY) {
    const d = Object.entries(gpts || {}).filter(([k, gq]) => gq && gq.e != null && BY[k] && Math.hypot(gq.e - BY[k].e, gq.n - BY[k].n) < TOL.far)
      .map(([k, gq]) => gq.z - BY[k].z).sort((a, b) => a - b);
    if (!d.length) return { n: 0, med: 0, spread: 0, suspect: false };
    const med = d[Math.floor(d.length / 2)], spread = d[d.length - 1] - d[0];
    return { n: d.length, med, spread, suspect: d.length >= 2 && Math.abs(med) > 2 && spread < 1.5 };
  }

  g.GNSS = { parse, attach, qc, qual, datum, TOL };
})(typeof window !== "undefined" ? window : globalThis);
