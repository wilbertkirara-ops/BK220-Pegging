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
- Contents: week summary and variance vs program, forecast end, planned vs actual chart, daily progress (missing reports flagged), towers pegged with TM 2005 coordinates, outstanding towers with reason, issues register, up to 3 tower photos per day alternating the two teams, submission box (supervisor, electronic) and consultant review box.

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
