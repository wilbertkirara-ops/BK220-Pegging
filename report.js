/* BK220 Pegging – A4 daily report (PDF) built on the phone with jsPDF + AutoTable.
   window.BKReport.build(opts) -> Promise<Blob>
   opts = { reports:[{team, data, status, submittedAt}], date, day, start, night, BY, progress:{k:{c,l}},
            logos:{edcl,ibc,cabira}, photos:[{dataUrl, w, h, caption}], generatedBy } */
(function () {
  "use strict";
  const NAVY = [31, 56, 100], PEG = [217, 72, 15], DONE = [43, 138, 62], STEEP = [201, 42, 42], GREY = [91, 102, 115], LINE = [200, 206, 212], PALE = [238, 241, 240];
  const TEAMS = { 1: { name: "Team 1", lead: "Robert" }, 2: { name: "Team 2", lead: "Ramadhan" } };
  const M = 12, W = 210, H = 297, CW = W - 2 * M;
  const fmtDate = s => { const d = new Date(s + "T12:00:00"); return isNaN(d) ? s : d.toLocaleDateString("en-GB", { weekday: "long", day: "2-digit", month: "long", year: "numeric" }); };
  const dmy = s => { const d = new Date(s); return isNaN(d) ? "" : d.toLocaleDateString("en-GB") + " " + d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }); };
  const sp = v => Number(v).toLocaleString("en-GB", { minimumFractionDigits: 3, maximumFractionDigits: 3 }).replace(/,/g, " ");
  const dur = (a, b) => { if (!a || !b) return ""; const [h1, m1] = a.split(":").map(Number), [h2, m2] = b.split(":").map(Number); let m = (h2 * 60 + m2) - (h1 * 60 + m1); if (m <= 0) return ""; return " (" + Math.floor(m / 60) + " h " + String(m % 60).padStart(2, "0") + ")"; };
  const clean = s => String(s == null ? "" : s).replace(/[^\x20-\x7E -ÿ–—‘’“”•…]/g, "");

  /* Schematic map in TM 2005 (grid north up). towers = [[k,ap,type,ch,e,n,z,steep]...]; style(k) -> {c:[r,g,b], r:size, label:bool} or null to hide. */
  function drawMap(doc, x, y, w, h, towers, focus, style, pad) {
    const F = towers.filter(t => focus.has(t[0])); if (!F.length) return;
    let e0 = Math.min(...F.map(t => t[4])), e1 = Math.max(...F.map(t => t[4])), n0 = Math.min(...F.map(t => t[5])), n1 = Math.max(...F.map(t => t[5]));
    const m = pad || 250; e0 -= m; e1 += m; n0 -= m; n1 += m;
    const sc = Math.min(w / (e1 - e0), h / (n1 - n0)); const cx = (e0 + e1) / 2, cy = (n0 + n1) / 2;
    const X = e => x + w / 2 + (e - cx) * sc, Y = n => y + h / 2 - (n - cy) * sc, inside = (a, b) => a >= x && a <= x + w && b >= y && b <= y + h;
    doc.setDrawColor(...LINE); doc.setLineWidth(0.2); doc.setFillColor(250, 251, 251); doc.rect(x, y, w, h, "FD");
    doc.setDrawColor(150, 160, 170); doc.setLineWidth(0.5);
    for (let i = 1; i < towers.length; i++) { const a = towers[i - 1], b = towers[i]; const ax = X(a[4]), ay = Y(a[5]), bx = X(b[4]), by = Y(b[5]); if (inside(ax, ay) && inside(bx, by)) doc.line(ax, ay, bx, by); }
    doc.setFont("helvetica", "bold"); doc.setFontSize(6);
    towers.forEach(t => { const px = X(t[4]), py = Y(t[5]); if (!inside(px, py)) return; const st = style(t[0]); if (!st) return;
      doc.setFillColor(...st.c); doc.circle(px, py, st.r, "F"); if (st.label) { doc.setTextColor(...st.c); doc.text("T" + t[0], px + st.r + 0.6, py - st.r - 0.3); } });
    // scale bar + north arrow
    const nice = [50, 100, 200, 500, 1000, 2000, 5000, 10000]; let L = nice[0]; nice.forEach(v => { if (v * sc <= w / 4) L = v; });
    const sx = x + 4, sy = y + h - 4; doc.setDrawColor(22, 33, 47); doc.setLineWidth(0.5); doc.line(sx, sy, sx + L * sc, sy); doc.line(sx, sy - 1, sx, sy + 0.6); doc.line(sx + L * sc, sy - 1, sx + L * sc, sy + 0.6);
    doc.setFont("helvetica", "normal"); doc.setFontSize(6.5); doc.setTextColor(22, 33, 47); doc.text(L >= 1000 ? (L / 1000) + " km" : L + " m", sx + L * sc / 2, sy - 1.4, { align: "center" });
    const ax = x + w - 6, ay = y + 4; doc.setFillColor(22, 33, 47); doc.triangle(ax, ay, ax - 1.6, ay + 4.5, ax + 1.6, ay + 4.5, "F"); doc.text("N", ax, ay + 8, { align: "center" });
    doc.setFontSize(6); doc.setTextColor(...GREY); doc.text("Rwanda TM 2005 · grid north", x + w - 2, y + h - 2, { align: "right" });
  }

  function build(o) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: "mm", format: "a4", compress: true });
    const reps = o.reports.slice().sort((a, b) => a.team - b.team);
    const allSub = reps.every(r => r.status === "submitted");
    const ref = "DPR-PEG-" + (o.day >= 1 && o.day <= 13 ? "D" + String(o.day).padStart(2, "0") : o.date.replace(/-/g, "")) + (reps.length === 1 ? "-T" + reps[0].team : "");
    const title = reps.length === 1 ? "DAILY TOWER PEGGING REPORT – " + TEAMS[reps[0].team].name.toUpperCase() : "DAILY TOWER PEGGING REPORT";
    let y;

    // ---------- header (first page) ----------
    function logo(img, x, yy, hMax, wMax, align) {
      if (!img) return 0; const r = img.w / img.h; let h = hMax, w = h * r; if (w > wMax) { w = wMax; h = w / r; }
      const xx = align === "right" ? x - w : x; doc.addImage(img.data, "JPEG", xx, yy + (hMax - h) / 2, w, h); return w;
    }
    logo(o.logos.edcl, M, 9, 15, 42, "left");
    const wc = logo(o.logos.cabira, W - M, 8, 17, 36, "right");
    logo(o.logos.ibc, W - M - wc - 5, 9, 14, 38, "right");
    doc.setFont("helvetica", "bold"); doc.setFontSize(7); doc.setTextColor(...GREY);
    doc.text("EMPLOYER", M, 8); doc.text("CONSULTANT", W - M, 7, { align: "right" });
    doc.setFillColor(...NAVY); doc.rect(M, 27, CW, 13, "F");
    doc.setTextColor(255, 255, 255); doc.setFontSize(12.5); doc.text(title, M + 4, 35.2);
    doc.setFontSize(8.5); doc.setFont("helvetica", "normal"); doc.text("Ref. " + ref, W - M - 4, 32.4, { align: "right" });
    doc.text(new Date(o.date + "T12:00:00").toLocaleDateString("en-GB"), W - M - 4, 37.4, { align: "right" });
    doc.setTextColor(...NAVY); doc.setFont("helvetica", "bold"); doc.setFontSize(10.5);
    doc.text("220 kV DC BWISHYURA – KIGOMA TRANSMISSION LINE (57.4 km, 174 towers)", M, 46.5);
    doc.setFont("helvetica", "normal"); doc.setFontSize(8.2); doc.setTextColor(...GREY);
    doc.text("Survey & design · Tower pegging: centre and line alignment pegs · Coordinates: Rwanda TM 2005 / ITRF2005", M, 51);
    doc.autoTable({
      startY: 53.5, margin: { left: M, right: M }, theme: "grid",
      styles: { font: "helvetica", fontSize: 7.6, cellPadding: 1.4, lineColor: LINE, lineWidth: 0.2, textColor: [22, 33, 47] },
      headStyles: { fillColor: PALE, textColor: GREY, fontStyle: "bold", fontSize: 6.8 },
      head: [["EMPLOYER", "CONSULTANT", "CONTRACTOR", "SURVEY & DESIGN"]],
      body: [["EDCL / REG", "IBC & CABIRA", "JV SOCOL & SINOHYDRO", "Wilbert KIRARA & Sami Boukhris"]]
    });
    y = doc.lastAutoTable.finalY + 4;
    // status stamp
    const stamp = allSub ? "SUBMITTED" + (reps[0].submittedAt ? "  " + dmy(reps.map(r => r.submittedAt).sort().pop()) : "") : "DRAFT – NOT YET SUBMITTED";
    doc.setDrawColor(...(allSub ? DONE : PEG)); doc.setTextColor(...(allSub ? DONE : PEG)); doc.setLineWidth(0.6);
    doc.setFont("helvetica", "bold"); doc.setFontSize(9); const sw = doc.getTextWidth(stamp) + 8;
    doc.roundedRect(W - M - sw, y - 1, sw, 7, 1.2, 1.2, "S"); doc.text(stamp, W - M - sw / 2, y + 3.6, { align: "center" });
    doc.setTextColor(...NAVY); doc.setFontSize(11);
    doc.text(fmtDate(o.date) + (o.day >= 1 && o.day <= 13 ? "  ·  Program day " + o.day + " of 13" : o.day > 13 && o.day <= 15 ? "  ·  Buffer day" : ""), M, y + 4);
    y += 11;

    const section = (n, t) => { if (y > H - 30) { doc.addPage(); y = 16; } doc.setFont("helvetica", "bold"); doc.setFontSize(10); doc.setTextColor(...NAVY); doc.text(n + ". " + t.toUpperCase(), M, y); doc.setDrawColor(...NAVY); doc.setLineWidth(0.4); doc.line(M, y + 1.3, W - M, y + 1.3); y += 4; };

    // ---------- 1. general ----------
    let SN = 0; const sec2 = t => section(++SN, t);
    sec2("General information");
    const cols = reps.map(r => TEAMS[r.team].name + " · " + TEAMS[r.team].lead);
    const rowsG = [
      ["Team leader", ...reps.map(r => TEAMS[r.team].lead)],
      ["Towers planned", ...reps.map(r => { const ks = Object.keys(r.data.towers || {}).map(Number).sort((a, b) => a - b); return ks.length ? "T" + ks[0] + " – T" + ks[ks.length - 1] + " (" + ks.length + ")" : "–"; })],
      ["Crew on site", ...reps.map(r => r.data.crew ? r.data.crew + " persons" : "–")],
      ["Time on site", ...reps.map(r => (r.data.start || "–") + " to " + (r.data.end || "–") + dur(r.data.start, r.data.end))],
      ["Weather", ...reps.map(r => r.data.weather || "–")],
      ["GNSS check on control point", ...reps.map(r => r.data.gnss || "–")],
      ["Vehicle (km)", ...reps.map(r => r.data.km || "–")],
      ["EDCL / Engineer witness", ...reps.map(r => clean(r.data.witness) || "None")],
      ["Night stop", ...reps.map(() => o.night || "–")],
      ["Checked and submitted by", ...reps.map(r => "Wilbert KIRARA, survey supervisor" + (r.status === "submitted" ? " – " + dmy(r.submittedAt) : " – not yet submitted"))]
    ];
    doc.autoTable({
      startY: y, margin: { left: M, right: M }, theme: "grid",
      styles: { font: "helvetica", fontSize: 8.2, cellPadding: 1.5, lineColor: LINE, lineWidth: 0.2, textColor: [22, 33, 47] },
      headStyles: { fillColor: NAVY, textColor: 255, fontStyle: "bold" },
      columnStyles: { 0: { cellWidth: 52, fontStyle: "bold", fillColor: PALE } },
      head: [["Item", ...cols]], body: rowsG
    });
    y = doc.lastAutoTable.finalY + 6;

    // ---------- 2. summary ----------
    sec2("Summary of the day");
    let plan = 0, cen = 0, leg = 0, iss = 0;
    reps.forEach(r => { const t = r.data.towers || {}; Object.values(t).forEach(v => { plan++; if (v.c) cen++; if (v.l) leg++; }); iss += (r.data.issues || []).length; });
    const tiles = [["Towers on report", String(plan), NAVY], ["Centres pegged", cen + " / " + plan, cen === plan && plan ? DONE : PEG], ["Alignment pegs", leg + " / " + plan, leg === plan && plan ? DONE : PEG], ["Issues reported", String(iss), iss ? STEEP : DONE]];
    const tw = (CW - 9) / 4;
    tiles.forEach((t, i) => { const x = M + i * (tw + 3); doc.setDrawColor(...LINE); doc.setLineWidth(0.3); doc.setFillColor(250, 251, 251); doc.roundedRect(x, y, tw, 17, 1.5, 1.5, "FD");
      doc.setFillColor(...t[2]); doc.rect(x, y + 1.5, 1.2, 14, "F");
      doc.setFont("helvetica", "normal"); doc.setFontSize(7.3); doc.setTextColor(...GREY); doc.text(t[0], x + 4, y + 5.3);
      doc.setFont("helvetica", "bold"); doc.setFontSize(15); doc.setTextColor(...t[2]); doc.text(t[1], x + 4, y + 13.4); });
    y += 22;
    // project progress strip
    const st = o.progress || {}; let pc = 0, pl = 0; for (let k = 1; k <= 174; k++) { if (st[k] && st[k].c) pc++; if (st[k] && st[k].l) pl++; }
    doc.setFont("helvetica", "bold"); doc.setFontSize(8.2); doc.setTextColor(...NAVY);
    doc.text("Line progress after this day: centres pegged " + pc + " / 174 (" + Math.round(pc / 1.74) + " %)  ·  alignment pegs " + pl + " / 174", M, y); y += 2;
    const cw = CW / 174;
    for (let k = 1; k <= 174; k++) { const s = st[k] || {}; const today = reps.some(r => r.data.towers && r.data.towers[k]);
      doc.setFillColor(...(s.l ? DONE : s.c ? PEG : [210, 216, 221])); doc.rect(M + (k - 1) * cw, y, cw - 0.12, 5, "F");
      if (today) { doc.setFillColor(...NAVY); doc.rect(M + (k - 1) * cw, y + 5.4, cw - 0.12, 1.1, "F"); } }
    doc.setFont("helvetica", "normal"); doc.setFontSize(6.5); doc.setTextColor(...GREY);
    [1, 30, 60, 90, 120, 150, 174].forEach(k => doc.text("T" + k, M + (k - 0.5) * cw, y + 9.6, { align: "center" }));
    y += 15;
    const lg = [[[210, 216, 221], "Not pegged"], [PEG, "Centre pegged"], [DONE, "Centre + alignment pegs"], [NAVY, "On this report"]]; let lx = M;
    lg.forEach(([c, t]) => { doc.setFillColor(...c); doc.rect(lx, y - 2.4, 3, 2.6, "F"); doc.setTextColor(...GREY); doc.text(t, lx + 4, y - 0.3); lx += doc.getTextWidth(t) + 10; });
    y += 5;

    // ---------- map ----------
    if (o.TW) {
      const day = new Set(); reps.forEach(r => Object.keys(r.data.towers || {}).forEach(k => day.add(+k)));
      if (day.size) { if (y + 62 > H - 16) { doc.addPage(); y = 16; } sec2("Location of the towers of the day");
        const stv = {}; reps.forEach(r => Object.entries(r.data.towers || {}).forEach(([k, v]) => stv[k] = v));
        drawMap(doc, M, y, CW, 52, o.TW, day, k => day.has(k) ? { c: stv[k] && stv[k].l ? DONE : stv[k] && stv[k].c ? PEG : STEEP, r: 0.9, label: true } : { c: [170, 178, 186], r: 0.45, label: false }, 300);
        y += 54; doc.setFont("helvetica", "normal"); doc.setFontSize(6.8); doc.setTextColor(...GREY);
        doc.text("Green: centre and alignment pegs done · orange: centre only · red: not pegged · grey: other towers of the line.", M, y + 2); y += 7; }
    }
    // ---------- towers ----------
    sec2("Towers pegged – design coordinates (Tower Schedule R01)");
    const body = [];
    reps.forEach(r => Object.keys(r.data.towers || {}).map(Number).sort((a, b) => a - b).forEach(k => { const t = o.BY[k], v = r.data.towers[k]; if (!t) return;
      body.push([reps.length > 1 ? "T" + r.team : "", "T" + k, t.ap || "", t.type, sp(t.e), sp(t.n), t.z.toFixed(2), (t.ch / 1000).toFixed(3), t.steep ? "Yes" : "", v.c ? "Done" : "Not done", v.l ? "Done" : "Not done", clean(v.n)]); }));
    const one = reps.length === 1, off = one ? 1 : 0;
    const HEADT = ["Team", "Tower", "AP", "Type", "E (m)", "N (m)", "GL (m)", "Ch. (km)", "Steep", "Centre", "Alignment", "Note"];
    const CS = [{ cellWidth: 10, halign: "center" }, { cellWidth: 11, fontStyle: "bold" }, { cellWidth: 10 }, { cellWidth: 10 }, { cellWidth: 19, halign: "right" }, { cellWidth: 21, halign: "right" },
      { cellWidth: 13, halign: "right" }, { cellWidth: 13, halign: "right" }, { cellWidth: 10, halign: "center" }, { cellWidth: 14, halign: "center" }, { cellWidth: 15, halign: "center" }, {}];
    const colStyles = {}; CS.slice(off).forEach((c, i) => colStyles[i] = c);
    const tb = (body.length ? body : [["", "–", "", "", "", "", "", "", "", "", "", "No tower on this report"]]).map(r => r.slice(off));
    doc.autoTable({
      startY: y, margin: { left: M, right: M, top: 16 }, theme: "grid",
      styles: { font: "helvetica", fontSize: 7, cellPadding: 1.1, lineColor: LINE, lineWidth: 0.2, textColor: [22, 33, 47], valign: "middle" },
      headStyles: { fillColor: NAVY, textColor: 255, fontStyle: "bold", fontSize: 6.6, halign: "center" },
      head: [HEADT.slice(off)], body: tb, columnStyles: colStyles,
      didParseCell: d => { if (d.section !== "body") return; const ci = d.column.index + off;
        if ((ci === 9 || ci === 10) && d.cell.raw) { d.cell.styles.fillColor = d.cell.raw === "Done" ? [221, 243, 225] : [255, 232, 217]; d.cell.styles.textColor = d.cell.raw === "Done" ? DONE : PEG; d.cell.styles.fontStyle = "bold"; }
        if (ci === 8 && d.cell.raw === "Yes") { d.cell.styles.textColor = STEEP; d.cell.styles.fontStyle = "bold"; } }
    });
    y = doc.lastAutoTable.finalY + 2;
    doc.setFont("helvetica", "italic"); doc.setFontSize(6.8); doc.setTextColor(...GREY);
    doc.text("Alignment: two pegs on the line axis, 10–15 m from the centre, one towards the previous tower and one towards the next. Steep = ground slope over 1:4.", M, y + 2.5, { maxWidth: CW });
    y += 8;

    // ---------- QC (GNSS) ----------
    sec2("Pegging check against design (GNSS file)");
    const qb = []; let anyG = false;
    reps.forEach(r => Object.keys(r.data.towers || {}).map(Number).sort((a, b) => a - b).forEach(k => { const t = o.BY[k], v = r.data.towers[k], gq = r.data.gpts && r.data.gpts[k];
      const tm = v.tc ? new Date(v.tc).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : "";
      if (!gq || !window.GNSS) { qb.push([reps.length > 1 ? "T" + r.team : "", "T" + k, "", "", "", "", "", "", "", "", tm, v.c ? "No GNSS file" : "Not pegged"]); return; }
      anyG = true; const q = window.GNSS.qc(gq, t, o.legDist && +o.legDist._dz || 0);
      qb.push([reps.length > 1 ? "T" + r.team : "", "T" + k, gq.e != null ? sp(gq.e) : "", gq.n != null ? sp(gq.n) : "", q.dxy != null ? q.dxy.toFixed(3) : "", gq.z != null ? (gq.z - (o.legDist && +o.legDist._dz || 0)).toFixed(2) : "",
        q.dglC != null ? (Math.abs(q.dglC) < 0.005 ? "0.00" : (q.dglC > 0 ? "+" : "") + q.dglC.toFixed(2)) : "", q.ddtm != null ? (Math.abs(q.ddtm) < 0.005 ? "0.00" : (q.ddtm > 0 ? "+" : "") + q.ddtm.toFixed(2)) : "", q.alN + "/2", q.alOff != null ? q.alOff.toFixed(3) : "", tm, q.flags.length ? q.flags.join("; ") : "OK"]); }));
    doc.autoTable({
      startY: y, margin: { left: M, right: M, top: 16 }, theme: "grid",
      styles: { font: "helvetica", fontSize: 6.8, cellPadding: 1.0, lineColor: LINE, lineWidth: 0.2, textColor: [22, 33, 47], valign: "middle" },
      headStyles: { fillColor: NAVY, textColor: 255, fontStyle: "bold", fontSize: 6.4, halign: "center" },
      head: [["Team", "Tower", "Pegged E (m)", "Pegged N (m)", "dXY (m)", "Pegged GL", "dGL vs R01", "dGL vs DTM", "Align. pegs", "Off line (m)", "Time", "Result"].slice(off)],
      body: qb.map(r => r.slice(off)),
      columnStyles: (() => { const c = [{ cellWidth: 10, halign: "center" }, { cellWidth: 11, fontStyle: "bold" }, { cellWidth: 19, halign: "right" }, { cellWidth: 20, halign: "right" }, { cellWidth: 12, halign: "right" }, { cellWidth: 15, halign: "right" }, { cellWidth: 14, halign: "right" }, { cellWidth: 14, halign: "right" }, { cellWidth: 13, halign: "center" }, { cellWidth: 13, halign: "center" }, { cellWidth: 10, halign: "center" }, {}]; const r = {}; c.slice(off).forEach((v, i) => r[i] = v); return r; })(),
      didParseCell: d => { if (d.section !== "body" || d.column.index !== 11 - off) return; const v = String(d.cell.raw); d.cell.styles.fontStyle = "bold"; d.cell.styles.textColor = v === "OK" ? DONE : /No GNSS/.test(v) ? GREY : STEEP; }
    });
    y = doc.lastAutoTable.finalY + 2;
    doc.setFont("helvetica", "italic"); doc.setFontSize(6.8); doc.setTextColor(...GREY);
    const qn = anyG ? "Tolerances: dXY max. 0.05 m from R01 design; pegged GL within 0.30 m of R01; centre GL within 0.30 m of the LiDAR DTM, otherwise the DTM leg levels of that tower are unconfirmed; two alignment pegs per tower, 10–15 m from the centre, max. 0.05 m off the line axis. RTK quality checked on every point: fixed solution, HRMS max. 0.02 m, VRMS max. 0.03 m, base within 15 km."
      + (o.legDist && +o.legDist._dz ? " Heights corrected by " + (+o.legDist._dz >= 0 ? "-" : "+") + Math.abs(+o.legDist._dz).toFixed(2) + " m (GNSS to R01 and DTM datum)." : "")
      : "No GNSS file was imported for this day: positions are reported by the teams and are not yet verified against the design.";
    doc.text(qn, M, y + 2.5, { maxWidth: CW });
    y += 5 + doc.splitTextToSize(qn, CW).length * 3.0;

    // ---------- issues ----------
    sec2("Issues and actions required");
    const ib = []; reps.forEach(r => (r.data.issues || []).forEach(i => ib.push([reps.length > 1 ? "T" + r.team : "", clean(i.cat), i.tower ? "T" + i.tower : "–", clean(i.text)])));
    doc.autoTable({
      startY: y, margin: { left: M, right: M, top: 16 }, theme: "grid",
      styles: { font: "helvetica", fontSize: 7.8, cellPadding: 1.4, lineColor: LINE, lineWidth: 0.2, textColor: [22, 33, 47] },
      headStyles: { fillColor: NAVY, textColor: 255, fontStyle: "bold" },
      head: [["Team", "Type", "Tower", "Description / action required"].slice(off)],
      body: (ib.length ? ib : [["", "–", "–", "No issue reported."]]).map(r => r.slice(off)),
      columnStyles: one ? { 0: { cellWidth: 38 }, 1: { cellWidth: 15, halign: "center" } } : { 0: { cellWidth: 12, halign: "center" }, 1: { cellWidth: 38 }, 2: { cellWidth: 15, halign: "center" } }
    });
    y = doc.lastAutoTable.finalY + 6;

    // ---------- 5. remarks ----------
    sec2("Remarks and plan for the next day");
    doc.autoTable({
      startY: y, margin: { left: M, right: M, top: 16 }, theme: "grid",
      styles: { font: "helvetica", fontSize: 8, cellPadding: 1.8, lineColor: LINE, lineWidth: 0.2, textColor: [22, 33, 47] },
      body: reps.map(r => [TEAMS[r.team].name + " · " + TEAMS[r.team].lead, clean(r.data.remarks) || "–"]),
      columnStyles: { 0: { cellWidth: 38, fontStyle: "bold", fillColor: PALE } }
    });
    y = doc.lastAutoTable.finalY + 6;

    // ---------- 6. photos ----------
    if (o.photos.length) {
      if (y + 62 > H - 18) { doc.addPage(); y = 16; }
      sec2("Tower photos");
      const pw = (CW - 8) / 3, ph = pw * 0.75;
      o.photos.forEach((p, i) => {
        const col = i % 3; if (col === 0 && y + ph + 8 > H - 18) { doc.addPage(); y = 16; }
        const x = M + col * (pw + 4); const r = p.w / p.h; let w = pw, h = w / r; if (h > ph) { h = ph; w = h * r; }
        doc.setDrawColor(...LINE); doc.setLineWidth(0.2); doc.setFillColor(...PALE); doc.rect(x, y, pw, ph, "FD");
        doc.addImage(p.dataUrl, "JPEG", x + (pw - w) / 2, y + (ph - h) / 2, w, h);
        doc.setFont("helvetica", "normal"); doc.setFontSize(7.4); doc.setTextColor(...(p.far ? STEEP : GREY));
        doc.text(clean(p.caption), x, y + ph + 3.6, { maxWidth: pw });
        if (col === 2 || i === o.photos.length - 1) y += ph + 8;
      });
      y += 4;
    }

    // ---------- footer + draft watermark on every page ----------
    const n = doc.getNumberOfPages();
    for (let i = 1; i <= n; i++) {
      doc.setPage(i);
      if (!allSub) { doc.saveGraphicsState(); doc.setGState(new doc.GState({ opacity: 0.08 })); doc.setFont("helvetica", "bold"); doc.setFontSize(70); doc.setTextColor(...PEG);
        doc.text("DRAFT", W / 2, H / 2, { align: "center", angle: 35 }); doc.restoreGraphicsState(); }
      doc.setDrawColor(...LINE); doc.setLineWidth(0.3); doc.line(M, H - 11, W - M, H - 11);
      doc.setFont("helvetica", "normal"); doc.setFontSize(6.8); doc.setTextColor(...GREY);
      doc.text("BK220 Bwishyura – Kigoma · " + ref + " · " + new Date(o.date + "T12:00:00").toLocaleDateString("en-GB") + " · Generated " + dmy(new Date().toISOString()) + " with BK220 Pegging", M, H - 7);
      doc.text("Page " + i + " / " + n, W - M, H - 7, { align: "right" });
      if (i > 1) { doc.setFont("helvetica", "bold"); doc.setFontSize(7.4); doc.setTextColor(...NAVY); doc.text("BK220 · Daily tower pegging report · " + ref, M, 9); }
    }
    return { blob: doc.output("blob"), name: "BK220_" + ref + "_" + o.date + ".pdf", ref };
  }

  // ======================= WEEKLY REPORT =======================
  /* o = { week, from, to, start, reports:[submitted report bodies], BY, plan(d,team), night(d), logos, photos:[{dataUrl,w,h,caption}], asOf } */
  function buildWeekly(o) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: "mm", format: "a4", compress: true });
    const iso = d => d.toISOString().slice(0, 10);
    const addD = (s, n) => { const d = new Date(s + "T12:00:00"); d.setDate(d.getDate() + n); return iso(d); };
    const dayOf = s => Math.round((new Date(s + "T12:00:00") - new Date(o.start + "T12:00:00")) / 864e5) + 1;
    const short = s => new Date(s + "T12:00:00").toLocaleDateString("en-GB", { weekday: "short", day: "2-digit", month: "2-digit" });
    const dd = s => new Date(s + "T12:00:00").toLocaleDateString("en-GB");
    const ref = "WPR-PEG-W" + String(o.week).padStart(2, "0");
    const d1 = dayOf(o.from), d2 = dayOf(o.to);
    const dates = []; for (let s = o.from; s <= o.to; s = addD(s, 1)) dates.push(s);
    const asOf = o.asOf < o.to ? o.asOf : o.to;
    const reps = o.reports.filter(r => r.date <= o.to).sort((a, b) => (a.date + a.team) < (b.date + b.team) ? -1 : 1);
    const inWeek = r => r.date >= o.from && r.date <= o.to;
    // tower status up to end of week
    const st = {}; for (let k = 1; k <= 174; k++) st[k] = { c: null, l: null, team: null, note: "" };
    reps.forEach(r => Object.entries(r.towers || {}).forEach(([k, v]) => { const s = st[k]; if (!s) return; if (v.c && !s.c) { s.c = r.date; s.team = r.team; } if (v.l && !s.l) s.l = r.date; if (v.n) s.note = clean(v.n); }));
    const bp = o.basePlan || o.plan; const PLAN = {}; for (let d = 1; d <= 13; d++) [1, 2].forEach(t => bp(d, t).forEach(k => PLAN[k] = { d, t }));   // original program: variance is measured against it
    const cumPlan = d => Object.values(PLAN).filter(p => p.d <= Math.min(d, 13)).length;
    const cumDone = s => Object.values(st).filter(x => x.c && x.c <= s).length;
    const cumLegs = s => Object.values(st).filter(x => x.l && x.l <= s).length;
    const weekC = Object.values(st).filter(x => x.c && x.c >= o.from && x.c <= o.to).length;
    const weekL = Object.values(st).filter(x => x.l && x.l >= o.from && x.l <= o.to).length;
    const weekPlan = Object.values(PLAN).filter(p => p.d >= d1 && p.d <= d2).length;
    const weekIss = reps.filter(inWeek).reduce((a, r) => a + (r.issues || []).length, 0);
    const doneEnd = cumDone(asOf), planEnd = cumPlan(dayOf(asOf)), varc = doneEnd - planEnd;
    // QC of the week (latest GNSS per tower among the week's reports)
    const wq = { ver: 0, xy: 0, gl: 0, dtm: 0, alOut: 0, alMiss: 0, list: [], avg: 0, n: 0 }; const GW = {};
    reps.filter(inWeek).forEach(r => Object.entries(r.gpts || {}).forEach(([k, gq]) => { if (gq && gq.e != null) GW[k] = gq; }));
    Object.entries(GW).forEach(([k, gq]) => { const t = o.BY[k], q = window.GNSS ? window.GNSS.qc(gq, t, o.legDist && +o.legDist._dz || 0) : null; if (!q) return; wq.ver++;
      if (q.dxy > window.GNSS.TOL.xy) wq.xy++; if (Math.abs(q.dglC) > window.GNSS.TOL.gl) wq.gl++; if (q.ddtm != null && Math.abs(q.ddtm) > window.GNSS.TOL.gl) wq.dtm++; if (q.alOff > window.GNSS.TOL.al) wq.alOut++; if (q.alN < 2) wq.alMiss++;
      if (q.flags.length) wq.list.push(["T" + k, q.dxy != null ? q.dxy.toFixed(3) : "", q.dglC != null ? (q.dglC >= 0 ? "+" : "") + q.dglC.toFixed(2) : "", q.alN + "/2", q.alOff != null ? q.alOff.toFixed(3) : "", q.flags.join("; ")]); });
    let tsum = 0; reps.filter(inWeek).forEach(r => { const ts = Object.values(r.towers || {}).map(v => v.tc).filter(Boolean).map(x => new Date(x).getTime()).sort((a, b) => a - b);
      for (let i = 1; i < ts.length; i++) { const dm = (ts[i] - ts[i - 1]) / 60000; if (dm > 0 && dm < 180) { tsum += dm; wq.n++; } } });
    wq.avg = wq.n ? Math.round(tsum / wq.n) : 0;
    let y;
    // header
    function logo(img, x, yy, hMax, wMax, align) { if (!img) return 0; const r = img.w / img.h; let h = hMax, w = h * r; if (w > wMax) { w = wMax; h = w / r; }
      doc.addImage(img.data, "JPEG", align === "right" ? x - w : x, yy + (hMax - h) / 2, w, h); return w; }
    logo(o.logos.edcl, M, 9, 15, 42, "left"); const wc = logo(o.logos.cabira, W - M, 8, 17, 36, "right"); logo(o.logos.ibc, W - M - wc - 5, 9, 14, 38, "right");
    doc.setFont("helvetica", "bold"); doc.setFontSize(7); doc.setTextColor(...GREY); doc.text("EMPLOYER", M, 8); doc.text("CONSULTANT", W - M, 7, { align: "right" });
    doc.setFillColor(...NAVY); doc.rect(M, 27, CW, 13, "F"); doc.setTextColor(255, 255, 255); doc.setFontSize(12.5); doc.text("WEEKLY TOWER PEGGING REPORT – WEEK " + o.week, M + 4, 35.2);
    doc.setFontSize(8.5); doc.setFont("helvetica", "normal"); doc.text("Ref. " + ref, W - M - 4, 32.4, { align: "right" }); doc.text(dd(o.from) + " – " + dd(o.to), W - M - 4, 37.4, { align: "right" });
    doc.setTextColor(...NAVY); doc.setFont("helvetica", "bold"); doc.setFontSize(10.5); doc.text("220 kV DC BWISHYURA – KIGOMA TRANSMISSION LINE (57.4 km, 174 towers)", M, 46.5);
    doc.setFont("helvetica", "normal"); doc.setFontSize(8.2); doc.setTextColor(...GREY); doc.text("Survey & design · Tower pegging: centre and line alignment pegs · Coordinates: Rwanda TM 2005 / ITRF2005", M, 51);
    doc.autoTable({ startY: 53.5, margin: { left: M, right: M }, theme: "grid", styles: { font: "helvetica", fontSize: 7.6, cellPadding: 1.4, lineColor: LINE, lineWidth: 0.2, textColor: [22, 33, 47] },
      headStyles: { fillColor: PALE, textColor: GREY, fontStyle: "bold", fontSize: 6.8 }, head: [["EMPLOYER", "CONSULTANT", "CONTRACTOR", "SURVEY & DESIGN"]], body: [["EDCL / REG", "IBC & CABIRA", "JV SOCOL & SINOHYDRO", "Wilbert KIRARA & Sami Boukhris"]] });
    y = doc.lastAutoTable.finalY + 4;
    doc.setTextColor(...NAVY); doc.setFont("helvetica", "bold"); doc.setFontSize(11);
    const per = "Period " + short(o.from) + " – " + short(o.to) + "  ·  program days " + Math.max(1, d1) + "–" + d2 + (d2 > 13 ? " (incl. buffer)" : "");
    doc.text(per, M, y + 4);
    const stamp = o.asOf < o.to ? "STATUS AT " + dd(o.asOf) : "WEEK COMPLETE"; doc.setFontSize(9); const sw = doc.getTextWidth(stamp) + 8;
    doc.setDrawColor(...(o.asOf < o.to ? PEG : DONE)); doc.setTextColor(...(o.asOf < o.to ? PEG : DONE)); doc.setLineWidth(0.6); doc.roundedRect(W - M - sw, y - 1, sw, 7, 1.2, 1.2, "S"); doc.text(stamp, W - M - sw / 2, y + 3.6, { align: "center" });
    y += 11;
    const section = (n, t) => { if (y > H - 34) { doc.addPage(); y = 16; } doc.setFont("helvetica", "bold"); doc.setFontSize(10); doc.setTextColor(...NAVY); doc.text(n + ". " + t.toUpperCase(), M, y); doc.setDrawColor(...NAVY); doc.setLineWidth(0.4); doc.line(M, y + 1.3, W - M, y + 1.3); y += 4; };
    const TS = { font: "helvetica", fontSize: 7.4, cellPadding: 1.2, lineColor: LINE, lineWidth: 0.2, textColor: [22, 33, 47], valign: "middle" };
    const HS = { fillColor: NAVY, textColor: 255, fontStyle: "bold", fontSize: 6.8, halign: "center" };

    // 1. summary
    section(1, "Summary of the week");
    const tiles = [["Towers planned this week", String(weekPlan), NAVY], ["Centres pegged this week", String(weekC), weekC >= weekPlan && weekPlan ? DONE : PEG], ["Alignment pegs this week", String(weekL), weekL >= weekPlan && weekPlan ? DONE : PEG], ["Issues reported", String(weekIss), weekIss ? STEEP : DONE]];
    const tw = (CW - 9) / 4;
    tiles.forEach((t, i) => { const x = M + i * (tw + 3); doc.setDrawColor(...LINE); doc.setLineWidth(0.3); doc.setFillColor(250, 251, 251); doc.roundedRect(x, y, tw, 17, 1.5, 1.5, "FD"); doc.setFillColor(...t[2]); doc.rect(x, y + 1.5, 1.2, 14, "F");
      doc.setFont("helvetica", "normal"); doc.setFontSize(7); doc.setTextColor(...GREY); doc.text(t[0], x + 4, y + 5.3); doc.setFont("helvetica", "bold"); doc.setFontSize(15); doc.setTextColor(...t[2]); doc.text(t[1], x + 4, y + 13.4); });
    y += 22;
    doc.autoTable({ startY: y, margin: { left: M, right: M }, theme: "grid", styles: Object.assign({}, TS, { fontSize: 8 }), columnStyles: { 0: { cellWidth: 70, fontStyle: "bold", fillColor: PALE } },
      body: [["Cumulative centres pegged at " + dd(asOf), doneEnd + " / 174 (" + Math.round(doneEnd / 1.74) + " %)"], ["Cumulative alignment pegs", cumLegs(asOf) + " / 174"],
        ["Planned to date (program)", planEnd + " / 174"], ["Variance vs program", (varc >= 0 ? "+" : "") + varc + " tower" + (Math.abs(varc) === 1 ? "" : "s") + (varc >= 0 ? " (on or ahead of program)" : " (behind program)")],
        ["Forecast end of pegging", varc >= 0 ? "On program: " + dd(addD(o.start, 12)) : "About " + Math.ceil(-varc / 14) + " day(s) after " + dd(addD(o.start, 12)) + " (2 buffer days available)"],
        ["Towers checked by GNSS file this week", wq.ver + " / " + weekC + (wq.ver ? "  ·  outside 0.05 m: " + wq.xy + "  ·  GL > 0.30 m: " + wq.gl + "  ·  GL vs DTM > 0.30 m: " + wq.dtm + "  ·  alignment off line: " + wq.alOut + "  ·  alignment incomplete: " + wq.alMiss : "")],
        ["Average time per tower (centre to centre)", wq.avg ? wq.avg + " min (" + wq.n + " intervals)" : "Not available"]],
      didParseCell: d => { if (d.section === "body" && d.column.index === 1 && d.row.index === 3) { d.cell.styles.textColor = varc >= 0 ? DONE : STEEP; d.cell.styles.fontStyle = "bold"; } } });
    y = doc.lastAutoTable.finalY + 6;

    // 2. chart planned vs actual
    section(2, "Planned vs actual (cumulative centres pegged)");
    const cx = M + 10, cy = y + 2, cwid = CW - 14, chh = 52, nd = 15, X = i => cx + cwid * i / (nd - 1), Y = v => cy + chh * (1 - v / 174);
    doc.setFillColor(232, 238, 246); doc.rect(X(Math.max(0, d1 - 1)) - 2, cy, X(Math.min(nd - 1, d2 - 1)) - X(Math.max(0, d1 - 1)) + 4, chh, "F");
    doc.setFont("helvetica", "normal"); doc.setFontSize(6.5); doc.setTextColor(...GREY); doc.setDrawColor(...LINE); doc.setLineWidth(0.15);
    [0, 50, 100, 150, 174].forEach(v => { doc.line(cx, Y(v), cx + cwid, Y(v)); doc.text(String(v), cx - 2, Y(v) + 1, { align: "right" }); });
    for (let i = 0; i < nd; i++) doc.text(i < 13 ? "D" + (i + 1) : "B" + (i - 12), X(i), cy + chh + 4, { align: "center" });
    doc.setDrawColor(150, 160, 170); doc.setLineWidth(0.6); doc.setLineDashPattern([1.5, 1.2], 0);
    for (let i = 1; i < nd; i++) doc.line(X(i - 1), Y(cumPlan(i)), X(i), Y(cumPlan(i + 1)));
    doc.setLineDashPattern([], 0);
    const lastI = Math.min(nd, dayOf(asOf)); doc.setDrawColor(...DONE); doc.setLineWidth(0.9);
    for (let i = 1; i < lastI; i++) doc.line(X(i - 1), Y(cumDone(addD(o.start, i - 1))), X(i), Y(cumDone(addD(o.start, i))));
    if (lastI >= 1) { const v = cumDone(addD(o.start, lastI - 1)); doc.setFillColor(...DONE); doc.circle(X(lastI - 1), Y(v), 1, "F"); doc.setFont("helvetica", "bold"); doc.setFontSize(7.5); doc.setTextColor(...DONE); doc.text(String(v), X(lastI - 1) + 1.8, Y(v) - 1.5); }
    doc.setFont("helvetica", "normal"); doc.setFontSize(7); doc.setTextColor(...GREY);
    doc.setDrawColor(150, 160, 170); doc.setLineDashPattern([1.5, 1.2], 0); doc.line(cx + 4, cy + 3, cx + 12, cy + 3); doc.setLineDashPattern([], 0); doc.text("Program", cx + 14, cy + 4);
    doc.setDrawColor(...DONE); doc.line(cx + 34, cy + 3, cx + 42, cy + 3); doc.text("Centres pegged (submitted reports)", cx + 44, cy + 4);
    doc.setFillColor(232, 238, 246); doc.rect(cx + 100, cy + 1.6, 6, 2.8, "F"); doc.text("This week", cx + 108, cy + 4);
    y = cy + chh + 9;

    // map of the line
    let wsn = 3;
    if (o.TW) { if (y + 50 > H - 16) { doc.addPage(); y = 16; } section(wsn++, "Line overview");
      const all = new Set(o.TW.map(t => t[0]));
      drawMap(doc, M, y, CW, 40, o.TW, all, k => { const s = st[k]; const wk = s.c && s.c >= o.from && s.c <= o.to; return wk ? { c: DONE, r: 0.7, label: false } : s.c ? { c: NAVY, r: 0.5, label: false } : { c: [190, 198, 205], r: 0.45, label: k === 1 || k === 174 || k % 20 === 0 }; }, 400);
      y += 42; doc.setFont("helvetica", "normal"); doc.setFontSize(6.8); doc.setTextColor(...GREY); doc.text("Green: pegged this week · blue: pegged before · grey: not yet pegged.", M, y + 2); y += 7; }

    // daily progress
    section(wsn++, "Daily progress");
    const rows = [];
    dates.forEach(s => { const d = dayOf(s); [1, 2].forEach(t => { const r = reps.find(x => x.date === s && x.team === t); const p = o.plan(d, t);
      if (!r && !p.length) return;
      if (!r) { rows.push([short(s), d >= 1 && d <= 13 ? "D" + d : d <= 15 ? "Buf." : "–", "T" + t, p.length ? "T" + p[0] + "–T" + p[p.length - 1] : "–", "", "", "", "", "", s > o.asOf ? "Not yet worked" : "NO REPORT SUBMITTED"]); return; }
      const ks = Object.keys(r.towers || {}).map(Number).sort((a, b) => a - b), c = ks.filter(k => r.towers[k].c), l = ks.filter(k => r.towers[k].l), nd2 = ks.filter(k => !r.towers[k].c);
      rows.push([short(s), d >= 1 && d <= 13 ? "D" + d : d <= 15 ? "Buf." : "–", "T" + t, ks.length ? "T" + ks[0] + "–T" + ks[ks.length - 1] : "–", c.length + "/" + ks.length, l.length + "/" + ks.length,
        nd2.length ? "T" + nd2.join(", T") : "–", (r.start || "") + (r.end ? "–" + r.end : ""), r.weather || "–", clean(r.witness) || "–"]); }); });
    doc.autoTable({ startY: y, margin: { left: M, right: M, top: 16 }, theme: "grid", styles: TS, headStyles: HS,
      head: [["Date", "Day", "Team", "Towers", "Centres", "Align.", "Not done", "On site", "Weather", "Witness / remark"]],
      body: rows.length ? rows : [["–", "", "", "", "", "", "", "", "", "No activity in this period"]],
      columnStyles: { 0: { cellWidth: 19 }, 1: { cellWidth: 10, halign: "center" }, 2: { cellWidth: 10, halign: "center" }, 3: { cellWidth: 19 }, 4: { cellWidth: 14, halign: "center" }, 5: { cellWidth: 12, halign: "center" }, 6: { cellWidth: 22 }, 7: { cellWidth: 20 }, 8: { cellWidth: 17 } },
      didParseCell: d => { if (d.section !== "body") return; if (d.row.raw[9] === "NO REPORT SUBMITTED") { d.cell.styles.textColor = STEEP; d.cell.styles.fontStyle = "bold"; }
        if ((d.column.index === 4 || d.column.index === 5) && d.cell.raw) { const [a, b] = String(d.cell.raw).split("/"); if (b) { d.cell.styles.textColor = a === b ? DONE : PEG; d.cell.styles.fontStyle = "bold"; } } } });
    y = doc.lastAutoTable.finalY + 6;

    // 4. towers pegged this week
    section(wsn++, "Towers pegged this week – design coordinates (Tower Schedule R01)");
    const tp = []; for (let k = 1; k <= 174; k++) { const s = st[k]; if (!(s.c && s.c >= o.from && s.c <= o.to)) continue; const t = o.BY[k];
      tp.push(["T" + k, t.ap || "", t.type, sp(t.e), sp(t.n), t.z.toFixed(2), (t.ch / 1000).toFixed(3), t.steep ? "Yes" : "", dd(s.c), "T" + s.team, s.l ? dd(s.l) : "Pending"]); }
    doc.autoTable({ startY: y, margin: { left: M, right: M, top: 16 }, theme: "grid", styles: Object.assign({}, TS, { fontSize: 7 }), headStyles: HS,
      head: [["Tower", "AP", "Type", "E (m)", "N (m)", "GL (m)", "Ch. (km)", "Steep", "Pegged", "Team", "Alignment"]],
      body: tp.length ? tp : [["–", "", "", "", "", "", "", "", "", "", "No tower pegged in this period"]],
      columnStyles: { 0: { fontStyle: "bold", cellWidth: 12 }, 1: { cellWidth: 11 }, 2: { cellWidth: 11 }, 3: { halign: "right", cellWidth: 21 }, 4: { halign: "right", cellWidth: 23 }, 5: { halign: "right", cellWidth: 15 }, 6: { halign: "right", cellWidth: 15 }, 7: { halign: "center", cellWidth: 12 }, 8: { halign: "center", cellWidth: 19 }, 9: { halign: "center", cellWidth: 11 }, 10: { halign: "center" } },
      didParseCell: d => { if (d.section !== "body") return; if (d.column.index === 7 && d.cell.raw === "Yes") { d.cell.styles.textColor = STEEP; d.cell.styles.fontStyle = "bold"; } if (d.column.index === 10 && d.cell.raw === "Pending") { d.cell.styles.textColor = PEG; d.cell.styles.fontStyle = "bold"; } } });
    y = doc.lastAutoTable.finalY + 6;

    // 5. outstanding
    section(wsn++, "Outstanding towers (planned up to " + dd(asOf) + ", centre not pegged)");
    const outs = []; for (let k = 1; k <= 174; k++) { const p = PLAN[k]; if (!p || p.d > Math.min(dayOf(asOf), 13) || st[k].c) continue; outs.push(["T" + k, o.BY[k].ap || "", "D" + p.d + " · " + dd(addD(o.start, p.d - 1)), "T" + p.t, st[k].note || "No report"]); }
    doc.autoTable({ startY: y, margin: { left: M, right: M, top: 16 }, theme: "grid", styles: TS, headStyles: HS, head: [["Tower", "AP", "Planned", "Team", "Reason / last note"]],
      body: outs.length ? outs : [["–", "", "", "", "None: every tower planned to date has its centre pegged."]],
      columnStyles: { 0: { fontStyle: "bold", cellWidth: 14 }, 1: { cellWidth: 12 }, 2: { cellWidth: 34 }, 3: { cellWidth: 12, halign: "center" } } });
    y = doc.lastAutoTable.finalY + 6;

    // re-check list
    if (wq.ver) { section(wsn++, "Towers to re-check (GNSS file against design)");
      doc.autoTable({ startY: y, margin: { left: M, right: M, top: 16 }, theme: "grid", styles: TS, headStyles: HS, head: [["Tower", "dXY (m)", "dGL (m)", "Align. pegs", "Off line (m)", "Reason"]],
        body: wq.list.length ? wq.list : [["–", "", "", "", "", "None: every tower checked this week is within tolerance."]], columnStyles: { 0: { fontStyle: "bold", cellWidth: 14 }, 1: { cellWidth: 16, halign: "right" }, 2: { cellWidth: 16, halign: "right" }, 3: { cellWidth: 18, halign: "center" }, 4: { cellWidth: 16, halign: "right" } } });
      y = doc.lastAutoTable.finalY + 6; }
    // issues
    section(wsn++, "Issues register (this week)");
    const ib = []; reps.filter(inWeek).forEach(r => (r.issues || []).forEach(i => ib.push([dd(r.date), "T" + r.team, i.tower ? "T" + i.tower : "–", clean(i.cat), clean(i.text)])));
    doc.autoTable({ startY: y, margin: { left: M, right: M, top: 16 }, theme: "grid", styles: TS, headStyles: HS, head: [["Date", "Team", "Tower", "Type", "Description / action required"]],
      body: ib.length ? ib : [["–", "", "", "", "No issue reported."]], columnStyles: { 0: { cellWidth: 19 }, 1: { cellWidth: 11, halign: "center" }, 2: { cellWidth: 13, halign: "center" }, 3: { cellWidth: 32 } } });
    y = doc.lastAutoTable.finalY + 6;

    // 7. photos
    let sec = wsn;
    if (o.photos.length) {
      if (y + 62 > H - 18) { doc.addPage(); y = 16; }
      section(sec++, "Selected site photos");
      const pw = (CW - 8) / 3, ph = pw * 0.75;
      o.photos.forEach((p, i) => { const col = i % 3; if (col === 0 && y + ph + 8 > H - 18) { doc.addPage(); y = 16; }
        const x = M + col * (pw + 4); const r = p.w / p.h; let w = pw, h = w / r; if (h > ph) { h = ph; w = h * r; }
        doc.setDrawColor(...LINE); doc.setLineWidth(0.2); doc.setFillColor(...PALE); doc.rect(x, y, pw, ph, "FD"); doc.addImage(p.dataUrl, "JPEG", x + (pw - w) / 2, y + (ph - h) / 2, w, h);
        doc.setFont("helvetica", "normal"); doc.setFontSize(6.8); doc.setTextColor(...GREY); doc.text(clean(p.caption), x, y + ph + 3.3, { maxWidth: pw });
        if (col === 2 || i === o.photos.length - 1) y += ph + 8; });
      y += 4;
    }

    // issued by (no signature)
    if (y + 20 > H - 16) { doc.addPage(); y = 16; }
    section(sec, "Issued by");
    doc.autoTable({ startY: y, margin: { left: M, right: M }, theme: "grid", styles: Object.assign({}, TS, { fontSize: 8 }), columnStyles: { 0: { cellWidth: 52, fontStyle: "bold", fillColor: PALE } },
      body: [["Prepared and issued by", "Wilbert KIRARA, survey supervisor"], ["Issued electronically", dd(o.asOf)], ["Source", "Submitted daily reports DPR-PEG-D" + String(Math.max(1, d1)).padStart(2, "0") + " to DPR-PEG-D" + String(Math.min(13, d2)).padStart(2, "0") + (d2 > 13 ? " and buffer days" : "")]] });
    y = doc.lastAutoTable.finalY + 4;
    // footer
    const n = doc.getNumberOfPages();
    for (let i = 1; i <= n; i++) { doc.setPage(i); doc.setDrawColor(...LINE); doc.setLineWidth(0.3); doc.line(M, H - 11, W - M, H - 11);
      doc.setFont("helvetica", "normal"); doc.setFontSize(6.8); doc.setTextColor(...GREY);
      doc.text("BK220 Bwishyura – Kigoma · " + ref + " · " + dd(o.from) + " – " + dd(o.to) + " · Built from submitted daily reports · Generated " + dmy(new Date().toISOString()), M, H - 7);
      doc.text("Page " + i + " / " + n, W - M, H - 7, { align: "right" });
      if (i > 1) { doc.setFont("helvetica", "bold"); doc.setFontSize(7.4); doc.setTextColor(...NAVY); doc.text("BK220 · Weekly tower pegging report · " + ref, M, 9); } }
    return { blob: doc.output("blob"), name: "BK220_" + ref + "_" + o.from + "_" + o.to + ".pdf", ref };
  }
  window.BKReport = { build, buildWeekly };

})();
