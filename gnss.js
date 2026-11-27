/* BK220 Pegging – GNSS controller file import and pegging QC.
   Accepts CSV / TXT exports (comma, semicolon, tab or space separated, with or without header).
   Point names: centre "T15" / "15" / "T015"; leg profile "T15_A_03", "T15A3", "15-A-03" (leg A–D, 1–10 m).
   Coordinates must be Rwanda TM 2005 (E 330 000–680 000, N 4 640 000–4 920 000). */
(function (g) {
  "use strict";
  const TOL = { xy: 0.05, gl: 0.30, legs: 3.0, far: 5.0, pos: 0.30 };
  const NAME = /^T?0*(\d{1,3})(?:[\s_\-.]*([ABCDabcd])[\s_\-.]*0*(\d{1,2}))?$/;
  const isE = v => v > 330000 && v < 680000, isN = v => v > 4640000 && v < 4920000, isZ = v => v > 800 && v < 4600;

  function parse(text) {
    const lines = String(text).replace(/\r/g, "").split("\n");
    const out = [], rejected = []; let utm = 0;
    for (const raw of lines) {
      const line = raw.trim(); if (!line) continue;
      const sep = line.includes(";") ? ";" : line.includes("\t") ? "\t" : line.includes(",") ? "," : /\s+/;
      const f = line.split(sep).map(s => s.trim().replace(/^"|"$/g, ""));
      let name = null, m = null;
      for (const s of f) { if (/^-?\d+(\.\d+)?$/.test(s)) continue; const mm = s.match(NAME); if (mm) { name = s; m = mm; break; } }
      if (!m && /^\d{1,3}$/.test(f[0])) { name = f[0]; m = f[0].match(NAME); }
      const nums = f.map(s => Number(s.replace(/\s/g, ""))).filter(v => isFinite(v));
      if (nums.some(v => v > 600000 && v < 900000) && nums.some(v => v > 9600000 && v < 9900000)) { utm++; continue; }
      const E = nums.find(isE), N = nums.find(isN);
      const Z = nums.filter(v => v !== E && v !== N).find(isZ);
      if (!m || E == null || N == null || Z == null) { if (/\d/.test(line)) rejected.push(line); continue; }
      const tower = +m[1]; if (tower < 1 || tower > 174) { rejected.push(line); continue; }
      const leg = m[2] ? m[2].toUpperCase() : null, idx = m[3] ? +m[3] : 0;
      if (leg && (idx < 1 || idx > 10)) { rejected.push(line); continue; }
      out.push({ name, tower, leg, idx, e: E, n: N, z: Z });
    }
    return { points: out, rejected, utm };
  }

  /* Store parsed points into the report. Last observation of a name wins. Returns a summary. */
  function attach(rep, parsed, fileName, towersAllowed) {
    rep.gpts = rep.gpts || {}; const touched = new Set(), ignored = new Set();
    for (const p of parsed.points) {
      if (towersAllowed && !towersAllowed.has(p.tower)) { ignored.add(p.tower); continue; }
      const gq = rep.gpts[p.tower] = rep.gpts[p.tower] || { prof: { A: [], B: [], C: [], D: [] } };
      if (!p.leg) { gq.e = p.e; gq.n = p.n; gq.z = p.z; }
      else gq.prof[p.leg][p.idx - 1] = { e: p.e, n: p.n, z: p.z };
      gq.file = fileName; gq.at = new Date().toISOString(); touched.add(p.tower);
    }
    return { towers: [...touched].sort((a, b) => a - b), ignored: [...ignored].sort((a, b) => a - b) };
  }

  function legLevel(gq, leg, dist) {
    const arr = gq.prof[leg] || []; const d = dist && dist > 0 && dist <= 10 ? dist : 10;
    const zAt = i => i === 0 ? gq.z : (arr[i - 1] ? arr[i - 1].z : null);
    const i0 = Math.floor(d), i1 = Math.min(10, Math.ceil(d)), z0 = zAt(i0), z1 = zAt(i1);
    if (z0 == null || z1 == null) return null;
    return i0 === i1 ? z0 : z0 + (d - i0) * (z1 - z0);
  }

  /* QC of one tower. t = design {e,n,z}; legDist = centre-to-leg distance (m) of the tower type, or null (→ 10 m). */
  function qc(gq, t, legDist) {
    const r = { has: !!gq && gq.e != null, flags: [] };
    if (!gq) { r.flags.push("NO GNSS"); return r; }
    let pts = 0, posErr = 0;
    ["A", "B", "C", "D"].forEach(L => (gq.prof[L] || []).forEach((p, i) => { if (!p) return; pts++;
      if (gq.e != null) { const d = Math.hypot(p.e - gq.e, p.n - gq.n); if (Math.abs(d - (i + 1)) > TOL.pos) posErr++; } }));
    r.pts = pts; r.posErr = posErr;
    if (gq.e != null) {
      r.dxy = Math.hypot(gq.e - t.e, gq.n - t.n); r.dgl = gq.z - t.z;
      if (r.dxy > TOL.far) r.flags.push("FAR FROM DESIGN"); else if (r.dxy > TOL.xy) r.flags.push("RE-CHECK XY");
      if (Math.abs(r.dgl) > TOL.gl) r.flags.push("GL vs R01");
      const lv = {}; ["A", "B", "C", "D"].forEach(L => lv[L] = legLevel(gq, L, legDist));
      r.legs = lv; const v = Object.values(lv).filter(x => x != null);
      if (v.length === 4) { r.spread = Math.max(...v) - Math.min(...v); r.lowest = Object.keys(lv).reduce((a, b) => lv[a] <= lv[b] ? a : b); if (r.spread > TOL.legs) r.flags.push("LEGS > 3 m"); }
      r.legDist = legDist && legDist <= 10 ? legDist : 10;
    } else r.flags.push("NO CENTRE");
    if (pts < 40) r.flags.push("PROFILE " + pts + "/40");
    if (posErr) r.flags.push(posErr + " PROFILE PT(S) MISPLACED");
    r.ok = r.has && r.flags.length === 0;
    return r;
  }
  g.GNSS = { parse, attach, qc, legLevel, TOL };
})(typeof window !== "undefined" ? window : globalThis);
