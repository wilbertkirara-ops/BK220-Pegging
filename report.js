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
    doc.text("Survey & design · Tower pegging and leg extension measurement · Coordinates: Rwanda TM 2005 / ITRF2005", M, 51);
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
    section(1, "General information");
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
      ["Night stop", ...reps.map(() => o.night || "–")]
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
    section(2, "Summary of the day");
    let plan = 0, cen = 0, leg = 0, iss = 0;
    reps.forEach(r => { const t = r.data.towers || {}; Object.values(t).forEach(v => { plan++; if (v.c) cen++; if (v.l) leg++; }); iss += (r.data.issues || []).length; });
    const tiles = [["Towers on report", String(plan), NAVY], ["Centres pegged", cen + " / " + plan, cen === plan && plan ? DONE : PEG], ["Leg profiles A–D", leg + " / " + plan, leg === plan && plan ? DONE : PEG], ["Issues reported", String(iss), iss ? STEEP : DONE]];
    const tw = (CW - 9) / 4;
    tiles.forEach((t, i) => { const x = M + i * (tw + 3); doc.setDrawColor(...LINE); doc.setLineWidth(0.3); doc.setFillColor(250, 251, 251); doc.roundedRect(x, y, tw, 17, 1.5, 1.5, "FD");
      doc.setFillColor(...t[2]); doc.rect(x, y + 1.5, 1.2, 14, "F");
      doc.setFont("helvetica", "normal"); doc.setFontSize(7.3); doc.setTextColor(...GREY); doc.text(t[0], x + 4, y + 5.3);
      doc.setFont("helvetica", "bold"); doc.setFontSize(15); doc.setTextColor(...t[2]); doc.text(t[1], x + 4, y + 13.4); });
    y += 22;
    // project progress strip
    const st = o.progress || {}; let pc = 0, pl = 0; for (let k = 1; k <= 174; k++) { if (st[k] && st[k].c) pc++; if (st[k] && st[k].l) pl++; }
    doc.setFont("helvetica", "bold"); doc.setFontSize(8.2); doc.setTextColor(...NAVY);
    doc.text("Line progress after this day: centres pegged " + pc + " / 174 (" + Math.round(pc / 1.74) + " %)  ·  leg profiles " + pl + " / 174", M, y); y += 2;
    const cw = CW / 174;
    for (let k = 1; k <= 174; k++) { const s = st[k] || {}; const today = reps.some(r => r.data.towers && r.data.towers[k]);
      doc.setFillColor(...(s.l ? DONE : s.c ? PEG : [210, 216, 221])); doc.rect(M + (k - 1) * cw, y, cw - 0.12, 5, "F");
      if (today) { doc.setFillColor(...NAVY); doc.rect(M + (k - 1) * cw, y + 5.4, cw - 0.12, 1.1, "F"); } }
    doc.setFont("helvetica", "normal"); doc.setFontSize(6.5); doc.setTextColor(...GREY);
    [1, 30, 60, 90, 120, 150, 174].forEach(k => doc.text("T" + k, M + (k - 0.5) * cw, y + 9.6, { align: "center" }));
    y += 15;
    const lg = [[[210, 216, 221], "Not pegged"], [PEG, "Centre pegged"], [DONE, "Centre + leg profiles"], [NAVY, "On this report"]]; let lx = M;
    lg.forEach(([c, t]) => { doc.setFillColor(...c); doc.rect(lx, y - 2.4, 3, 2.6, "F"); doc.setTextColor(...GREY); doc.text(t, lx + 4, y - 0.3); lx += doc.getTextWidth(t) + 10; });
    y += 5;

    // ---------- 3. towers ----------
    section(3, "Towers pegged – design coordinates (Tower Schedule R01)");
    const body = [];
    reps.forEach(r => Object.keys(r.data.towers || {}).map(Number).sort((a, b) => a - b).forEach(k => { const t = o.BY[k], v = r.data.towers[k]; if (!t) return;
      body.push([reps.length > 1 ? "T" + r.team : "", "T" + k, t.ap || "", t.type, sp(t.e), sp(t.n), t.z.toFixed(2), (t.ch / 1000).toFixed(3), t.steep ? "Yes" : "", v.c ? "Done" : "Not done", v.l ? "Done" : "Not done", clean(v.n)]); }));
    const one = reps.length === 1, off = one ? 1 : 0;
    const HEADT = ["Team", "Tower", "AP", "Type", "E (m)", "N (m)", "GL (m)", "Ch. (km)", "Steep", "Centre", "Legs A–D", "Note"];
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
    doc.text("Leg profiles: ground levels measured from the pegged centre every 1 m up to 10 m along each leg diagonal A, B, C, D. Steep = ground slope over 1:4 (LiDAR DTM).", M, y + 2.5, { maxWidth: CW });
    y += 8;

    // ---------- 4. issues ----------
    section(4, "Issues and actions required");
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
    section(5, "Remarks and plan for the next day");
    doc.autoTable({
      startY: y, margin: { left: M, right: M, top: 16 }, theme: "grid",
      styles: { font: "helvetica", fontSize: 8, cellPadding: 1.8, lineColor: LINE, lineWidth: 0.2, textColor: [22, 33, 47] },
      body: reps.map(r => [TEAMS[r.team].name + " · " + TEAMS[r.team].lead, clean(r.data.remarks) || "–"]),
      columnStyles: { 0: { cellWidth: 38, fontStyle: "bold", fillColor: PALE } }
    });
    y = doc.lastAutoTable.finalY + 6;

    // ---------- 6. photos ----------
    if (o.photos.length) {
      section(6, "Site photos");
      const pw = (CW - 6) / 2, ph = pw * 0.75;
      o.photos.forEach((p, i) => {
        const col = i % 2; if (col === 0 && y + ph + 8 > H - 18) { doc.addPage(); y = 16; }
        const x = M + col * (pw + 6); const r = p.w / p.h; let w = pw, h = w / r; if (h > ph) { h = ph; w = h * r; }
        doc.setDrawColor(...LINE); doc.setLineWidth(0.2); doc.setFillColor(...PALE); doc.rect(x, y, pw, ph, "FD");
        doc.addImage(p.dataUrl, "JPEG", x + (pw - w) / 2, y + (ph - h) / 2, w, h);
        doc.setFont("helvetica", "normal"); doc.setFontSize(7.4); doc.setTextColor(...GREY);
        doc.text("Photo " + (i + 1) + " – " + clean(p.caption), x, y + ph + 3.6, { maxWidth: pw });
        if (col === 1 || i === o.photos.length - 1) y += ph + 8;
      });
      y += 2;
    }

    // ---------- sign-off ----------
    if (y + 34 > H - 16) { doc.addPage(); y = 16; }
    section(o.photos.length ? 7 : 6, "Sign-off");
    const bw = (CW - 6) / 2;
    const box = (x, head, name, role, extra) => { doc.setDrawColor(...LINE); doc.setLineWidth(0.3); doc.rect(x, y, bw, 26);
      doc.setFillColor(...PALE); doc.rect(x, y, bw, 6, "F"); doc.setFont("helvetica", "bold"); doc.setFontSize(7.6); doc.setTextColor(...NAVY); doc.text(head, x + 2, y + 4.2);
      doc.setFont("helvetica", "bold"); doc.setFontSize(9); doc.setTextColor(22, 33, 47); doc.text(name, x + 2, y + 11.5);
      doc.setFont("helvetica", "normal"); doc.setFontSize(7.6); doc.setTextColor(...GREY); doc.text(role, x + 2, y + 15.5);
      doc.text(extra, x + 2, y + 19.5); doc.text("Signature: ............................................", x + 2, y + 24); };
    box(M, "PREPARED BY (FIELD)", reps.map(r => TEAMS[r.team].lead).join(" & "), "Survey team leader" + (reps.length > 1 ? "s" : ""), "Date: " + new Date(o.date + "T12:00:00").toLocaleDateString("en-GB"));
    box(M + bw + 6, "CHECKED AND SUBMITTED BY", "Wilbert KIRARA", "Survey supervisor", allSub ? "Submitted: " + dmy(reps.map(r => r.submittedAt).sort().pop()) : "Not yet submitted");
    y += 30;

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
  window.BKReport = { build };
})();
