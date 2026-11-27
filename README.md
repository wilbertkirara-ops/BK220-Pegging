# BK220 Pegging

Daily tower pegging report for the 220 kV DC Bwishyura–Kigoma transmission line (174 towers, Rwanda TM 2005).
Installable phone app (PWA): works offline, sends reports to a Google Sheet when the phone has network.

Surveyed & Designed by: Wilbert KIRARA & Sami Boukhris.

## Who does what
- **Team 1 (Robert) / Team 2 (Ramadhan)**: fill the day on the phone (centre pegged, leg profiles A–D, notes, issues, photos) and tap *Save & send to Wilbert*. Entries stay on the phone until there is network.
- **Supervisor (Wilbert)**: opens *To review*, checks each draft, corrects if needed and taps *Submit report*. Only the supervisor key can write the official reports.

## Daily report PDF (A4)
- *PDF report* (team) or *Day PDF (both teams)* (supervisor) builds a complete A4 report on the phone, offline: EDCL / IBC / CABIRA logos, general information (incl. electronic submission by the supervisor, no signature), summary, line progress strip (174 towers), towers table with TM 2005 coordinates, issues, remarks, one photo per tower (3 per row, captioned with tower and AP).
- Photos: each tower row has its own camera button (one photo per tower, replaceable). *Other photos* stays for access tracks and general views.
- The phone share sheet opens: choose WhatsApp. Without sharing support the PDF is saved in Downloads.
- Not-submitted reports carry a DRAFT watermark; submitted ones show the submission date.

## Weekly report PDF (supervisor)
- *To review* → *Week 1 PDF* (program days 1–7) or *Week 2 PDF* (days 8–13 + 2 buffer days). Built only from submitted daily reports.
- Contents: week summary and variance vs program, forecast end, planned vs actual chart, daily progress (missing reports flagged), towers pegged with TM 2005 coordinates, outstanding towers with reason, issues register, up to 3 tower photos per day alternating the two teams, issued electronically by the supervisor (no signatures).

## Field quality control (v2)
- *Import GNSS file* (per report): CSV/TXT export of the controller in Rwanda TM 2005. Centre `T15`, profile `T15_A_03`…`T15_D_10` (variants T15A3, 15-A-03 accepted). Ticks centre and legs automatically and checks: dXY max. 0.05 m from R01, GL within 0.30 m of R01, 40 profile points, profile points at the right distance, leg-level difference above 3 m (leg level read at the centre-to-leg distance of the tower type set in Settings, otherwise at 10 m). Results appear on each tower and in the daily/weekly PDF.
- Tower photos record the phone position: distance from the design tower shown on the tower and in the PDF caption (red above 30 m).
- *Go* button per tower opens Google Maps directions to the tower (TM 2005 converted to WGS84 in the app, geo.js).
- Time of each centre tick is kept: time per tower in the QC table and average time per tower in the weekly report.
- Supervisor: re-plan of the remaining towers (Progress tab) pushed to all phones; alert after 19:00 when a team has not sent its report; exports for workbook R07 (Field Sheet R:U/Z, Leg Profiles G:P) and the figures of the final pegging report (Settings).
- Interface in English, French or Kinyarwanda. Team notes are translated to English on the server (Google LanguageApp) when the PDF is built.

## Google Sheet tabs (written by the server)
- `Drafts`: one row per day and team, as sent by the phones.
- `Reports`: official daily reports (supervisor only).
- `Towers`: status of the 174 towers, rebuilt at each submission.
- `Issues`: all issues of the submitted reports.
- Photos: Drive folder `BK220 Pegging Photos/<date>_T<team>/`.

## Setup
1. Google Sheet → Extensions → Apps Script → paste `apps-script/Code.gs`.
   Replace `ADMIN_KEY = 'CHANGE_ME'` with the supervisor key (keep it out of GitHub). Save.
2. Deploy → New deployment → Web app · Execute as **Me** · Who has access **Anyone** → copy the `/exec` URL.
3. Build with the URL: `python3 build.py "https://script.google.com/macros/s/…/exec"` and push, or paste the URL in the app under Settings.
4. GitHub → Settings → Pages → Branch `main` / root. App URL: `https://<user>.github.io/<repo>/`.
5. On each phone: open the URL in Chrome (Android) → menu ⋮ → *Add to Home screen* / Safari (iPhone) → Share → *Add to Home Screen*. Choose the user once.

## Updating
Edit `index.template.html`, run `python3 build.py <URL>`, bump `CACHE` in `sw.js`, push.
`SYNC_TOKEN` in the app is public and only stops casual misuse; the supervisor key is the real protection.
