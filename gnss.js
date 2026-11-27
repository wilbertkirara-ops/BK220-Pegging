/* BK220 Pegging – GNSS controller file import and pegging QC.
   Reads CSV / TXT exports (comma, semicolon, tab or space separated, with or without header).
   With a header (e.g. the controller export "Point Name, …, North, East, Height, …, Solution, …, HRMS, VRMS …")
   the columns are taken by name: Height is used, never Ellipsoidal / Antenna / Stake height.
   Without a header, E/N/Z are picked by magnitude.
   Point names: centre "T15" / "15" / "T015" / "AP05"; leg profile "T15_A_03", "T15A3", "15-A-03" (leg A–D, 1–10 m).
   Points with other names (Pt12, pt48…) are matched by position: centre within 1 m of a design centre,
   profile point on a leg diagonal (±12°) at a whole metre (±0.30 m) from the centre.
   Coordinates must be Rwanda TM 2005 (E 330 000–680 000, N 4 640 000–4 920 000). */
(function (g) {
  "use strict";
  const TOL = { xy: 0.05, gl: 0.30, legs: 3.0, far: 5.0, pos: 0.30, hrms: 0.02, vrms: 0.03, base: 15000, auto: 1.0, autoAng: 12, wrong: 100 };
  const NAME = /^T?0*(\d{1,3})(?:[\s_\-.]*([ABCDabcd])[\s_\-.]*0*(\d{1,2}))?$/;
  const APNAME = /^AP[\s_\-.]*0*(\d{1,3})(?:[\s_\-.]*([ABCDabcd])[\s_\-.]*0*(\d{1,2}))?$/i;
  const LEGOFF = { A: 0, B: -90, C: 180, D: 90 };   // leg bearings from leg A, as in BK220_LegProfile_Points (R07)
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
    if (m) return { tower: +m[1], leg: m[2] ? m[2].toUpperCase() : null, idx: m[3] ? +m[3] : 0 };
    m = s.match(APNAME); if (m) return { ap: +m[1], leg: m[2] ? m[2].toUpperCase() : null, idx: m[3] ? +m[3] : 0 };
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

  /* Store points into the report. design = {k: {e, n, z, la, ap}} (optional, enables AP names and matching by position).
     Last observation of a name wins. Returns a summary. */
  function attach(rep, parsed, fileName, towersAllowed, design) {
    rep.gpts = rep.gpts || {}; const touched = new Set(), ignored = new Set(), now = new Date().toISOString(); let auto = 0;
    const apMap = {}; if (design) Object.values(design).forEach(t => { const m = String(t.ap || "").match(/^AP0*(\d+)$/i); if (m) apMap[+m[1]] = t.k; });
    const slot = k => rep.gpts[k] = rep.gpts[k] || { prof: { A: [], B: [], C: [], D: [] } };
    const put = (k, p, leg, idx, how) => {
      if (towersAllowed && !towersAllowed.has(k)) { ignored.add(k); return; }
      const gq = slot(k), pt = { e: p.e, n: p.n, z: p.z };
      if (p.q) { pt.q = p.q; }
      if (!leg) { gq.e = p.e; gq.n = p.n; gq.z = p.z; gq.q = p.q || null; gq.t = p.q ? utcIso(p.q.utc) : null; gq.how = how; gq.src = p.name; }
      else gq.prof[leg][idx - 1] = pt;
      gq.file = fileName; gq.at = now; touched.add(k); if (how === "auto") auto++;
    };
    const wrong = new Set();
    for (const p of parsed.points) {
      const k = p.tower != null ? p.tower : apMap[p.ap];
      if (k == null) { parsed.free.push(p); continue; }
      // a name that fits but is far from that tower belongs to another job (e.g. "AP2" of another line): never attach it
      if (design && design[k] && Math.hypot(p.e - design[k].e, p.n - design[k].n) > TOL.wrong) { wrong.add(p.name); parsed.free.push(p); continue; }
      put(k, p, p.leg, p.idx, "name");
    }
    let left = parsed.free;
    if (design && left.length) {
      const cand = Object.values(design).filter(t => !towersAllowed || towersAllowed.has(t.k));
      // centres: within 1 m of a design centre, closest wins, only where no named centre exists
      const best = {};
      left.forEach((p, i) => cand.forEach(t => { const d = Math.hypot(p.e - t.e, p.n - t.n); if (d <= TOL.auto && (!best[t.k] || d < best[t.k].d)) best[t.k] = { i, d }; }));
      const used = new Set();
      Object.entries(best).forEach(([k, b]) => { const gq = rep.gpts[k]; if (gq && gq.e != null && gq.how === "name") return; put(+k, left[b.i], null, 0, "auto"); used.add(b.i); });
      left = left.filter((p, i) => !used.has(i));
      // profile points on a leg diagonal
      const used2 = new Set();
      left.forEach((p, i) => { for (const t of cand) { if (t.la == null) continue; const gq = rep.gpts[t.k], c = gq && gq.e != null ? gq : t;
        const d = Math.hypot(p.e - c.e, p.n - c.n); if (d < 0.6 || d > 10.4) continue; const idx = Math.round(d); if (Math.abs(d - idx) > TOL.pos) continue;
        const b = brg(p.e - c.e, p.n - c.n), L = Object.keys(LEGOFF).find(L => adiff(b, (t.la + LEGOFF[L] + 360) % 360) <= TOL.autoAng); if (!L) continue;
        const cur = gq && gq.prof[L][idx - 1]; if (cur && !cur.auto) continue;
        put(t.k, p, L, idx, "auto"); rep.gpts[t.k].prof[L][idx - 1].auto = true; used2.add(i); break; } });
      left = left.filter((p, i) => !used2.has(i));
    }
    return { towers: [...touched].sort((a, b) => a - b), ignored: [...ignored].sort((a, b) => a - b), auto, unmatched: left.length, wrong: [...wrong] };
  }

  function legLevel(gq, leg, dist) {
    const arr = gq.prof[leg] || []; const d = dist && dist > 0 && dist <= 10 ? dist : 10;
    const zAt = i => i === 0 ? gq.z : (arr[i - 1] ? arr[i - 1].z : null);
    const i0 = Math.floor(d), i1 = Math.min(10, Math.ceil(d)), z0 = zAt(i0), z1 = zAt(i1);
    if (z0 == null || z1 == null) return null;
    return i0 === i1 ? z0 : z0 + (d - i0) * (z1 - z0);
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

  /* QC of one tower. t = design {e,n,z}; legDist = centre-to-leg distance (m) of the tower type, or null (→ 10 m).
     datumOff = systematic height offset of the file (m) to remove before the GL check, or 0. */
  function qc(gq, t, legDist, datumOff) {
    const r = { has: !!gq && gq.e != null, flags: [] };
    if (!gq) { r.flags.push("NO GNSS"); return r; }
    let pts = 0, posErr = 0, badQ = 0;
    ["A", "B", "C", "D"].forEach(L => (gq.prof[L] || []).forEach((p, i) => { if (!p) return; pts++; if (qual(p.q).length) badQ++;
      if (gq.e != null) { const d = Math.hypot(p.e - gq.e, p.n - gq.n); if (Math.abs(d - (i + 1)) > TOL.pos) posErr++; } }));
    r.pts = pts; r.posErr = posErr;
    if (gq.e != null) {
      r.dxy = Math.hypot(gq.e - t.e, gq.n - t.n); r.dgl = gq.z - t.z; r.dglC = r.dgl - (datumOff || 0);
      if (r.dxy > TOL.far) r.flags.push("FAR FROM DESIGN"); else if (r.dxy > TOL.xy) r.flags.push("RE-CHECK XY");
      if (Math.abs(r.dglC) > TOL.gl) r.flags.push("GL vs R01");
      qual(gq.q).forEach(x => r.flags.push(x));
      const lv = {}; ["A", "B", "C", "D"].forEach(L => lv[L] = legLevel(gq, L, legDist));
      r.legs = lv; const v = Object.values(lv).filter(x => x != null);
      if (v.length === 4) { r.spread = Math.max(...v) - Math.min(...v); r.lowest = Object.keys(lv).reduce((a, b) => lv[a] <= lv[b] ? a : b); if (r.spread > TOL.legs) r.flags.push("LEGS > 3 m"); }
      r.legDist = legDist && legDist <= 10 ? legDist : 10;
    } else r.flags.push("NO CENTRE");
    if (pts < 40) r.flags.push("PROFILE " + pts + "/40");
    if (posErr) r.flags.push(posErr + " PROFILE PT(S) MISPLACED");
    if (badQ) r.flags.push(badQ + " PROFILE PT(S) POOR FIX");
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

  g.GNSS = { parse, attach, qc, qual, datum, legLevel, TOL, LEGOFF };
})(typeof window !== "undefined" ? window : globalThis);
