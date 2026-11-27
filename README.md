# BK220 Pegging

Daily tower pegging report for the 220 kV DC Bwishyura–Kigoma transmission line (174 towers, Rwanda TM 2005).
Installable phone app (PWA): works offline, sends reports to a Google Sheet when the phone has network.

Surveyed & Designed by: Wilbert KIRARA & Sami Boukhris.

## Who does what
- **Team 1 (Robert) / Team 2 (Ramadhan)**: fill the day on the phone (centre pegged, leg profiles A–D, notes, issues, photos) and tap *Save & send to Wilbert*. Entries stay on the phone until there is network.
- **Supervisor (Wilbert)**: opens *To review*, checks each draft, corrects if needed and taps *Submit report*. Only the supervisor key can write the official reports.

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
