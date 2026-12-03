/* BK220 Pegging – interface languages. Reports are always in English. Kinyarwanda wording to be checked by a native speaker. */
(function (g) {
  "use strict";
  const D = {
    tab_report: ["Daily report", "Rapport du jour", "Raporo y'umunsi"],
    tab_inbox: ["To review", "À vérifier", "Ibyo kugenzura"],
    tab_progress: ["Progress", "Avancement", "Aho bigeze"],
    tab_settings: ["Settings", "Réglages", "Igenamiterere"],
    who: ["Who uses this phone?", "Qui utilise ce téléphone ?", "Ni nde ukoresha iyi telefone?"],
    who_sub: ["Asked once. It sets the team on every report.", "Demandé une seule fois. L'équipe est mise sur chaque rapport.", "Ubazwa rimwe gusa. Itsinda rishyirwa kuri buri raporo."],
    role_t1: ["Pegs the first 7 towers of each day", "Piquette les 7 premiers pylônes du jour", "Ashinga inkingi 7 za mbere buri munsi"],
    role_t2: ["Pegs the next 7 towers of each day", "Piquette les 7 pylônes suivants du jour", "Ashinga inkingi 7 zikurikira buri munsi"],
    role_sup: ["Reviews the drafts and submits the official reports", "Vérifie les brouillons et soumet les rapports officiels", "Agenzura raporo akohereza iza nyazo"],
    sup_key: ["Supervisor key", "Clé superviseur", "Urufunguzo rw'umugenzuzi"],
    check_continue: ["Check and continue", "Vérifier et continuer", "Genzura ukomeze"],
    date: ["Date", "Date", "Itariki"],
    team: ["Team", "Équipe", "Itsinda"],
    towers: ["Towers", "Pylônes", "Inkingi"],
    centre: ["Centre", "Centre", "Hagati"],
    legs: ["Alignment pegs (2)", "Piquets d'alignement (2)", "Imambo y'umurongo (2)"],
    note_ph: ["Note (offset, refusal, obstacle…)", "Note (décalage, refus, obstacle…)", "Icyitonderwa (kwimuka, kwangirwa, inzitizi…)"],
    add_tower: ["Add tower (catch-up / extra)", "Ajouter un pylône (rattrapage / extra)", "Ongeraho inkingi (yasigaye / yiyongereye)"],
    add: ["Add", "Ajouter", "Ongeraho"],
    import_gnss: ["Import GNSS file", "Importer le fichier GNSS", "Injiza dosiye ya GNSS"],
    gnss_help: ["CSV/TXT from the controller (TM 2005): centre T15, alignment pegs T15_BK (towards T14) and T15_FW (towards T16), 10–15 m from the centre.", "CSV/TXT du contrôleur (TM 2005) : centre T15, piquets d'alignement T15_BK (vers T14) et T15_FW (vers T16), à 10–15 m du centre.", "CSV/TXT ya kontorole (TM 2005): hagati T15, imambo y'umurongo T15_BK (yerekeza kuri T14) na T15_FW (yerekeza kuri T16), kuri m 10–15 uvuye hagati."],
    day_log: ["Day log", "Journal du jour", "Amakuru y'umunsi"],
    start_site: ["Start on site", "Début sur site", "Igihe batangiriye"],
    end_site: ["End on site", "Fin sur site", "Igihe barangirije"],
    crew: ["Crew (persons)", "Équipe (personnes)", "Abakozi (umubare)"],
    km: ["Vehicle km", "Km du véhicule", "Ibirometero by'imodoka"],
    weather: ["Weather", "Météo", "Ikirere"],
    gnss_check: ["GNSS check on control", "Contrôle GNSS sur repère", "Igenzura rya GNSS ku kimenyetso"],
    witness: ["EDCL / Engineer witness (name, or blank)", "Témoin EDCL / Ingénieur (nom, ou vide)", "Uhagarariye EDCL / Injeniyeri (izina, cyangwa ubusa)"],
    issues: ["Issues", "Problèmes", "Ibibazo"],
    add_issue: ["Add issue", "Ajouter un problème", "Ongeraho ikibazo"],
    no_issue: ["No issues recorded.", "Aucun problème noté.", "Nta kibazo cyanditswe."],
    other_photos: ["Other photos (optional)", "Autres photos (facultatif)", "Andi mafoto (si ngombwa)"],
    other_photos_help: ["Each tower has its own photo button. Use this only for access, obstacles, general views.", "Chaque pylône a son bouton photo. Ici seulement pour accès, obstacles, vues générales.", "Buri nkingi ifite buto yayo y'ifoto. Aha ni iz'inzira, inzitizi, n'amafoto rusange."],
    add_photo: ["Add photo", "Ajouter une photo", "Ongeraho ifoto"],
    remarks: ["Remarks / plan for tomorrow", "Remarques / plan de demain", "Ibitekerezo / gahunda y'ejo"],
    text_summary: ["Text summary", "Résumé texte", "Incamake"],
    pdf_report: ["PDF report", "Rapport PDF", "Raporo PDF"],
    save_send: ["Save & send to Wilbert", "Enregistrer et envoyer à Wilbert", "Bika wohereze kuri Wilbert"],
    save_draft: ["Save draft", "Enregistrer le brouillon", "Bika"],
    remove: ["remove", "retirer", "kuraho"],
    remove_photo: ["remove photo", "retirer la photo", "kuraho ifoto"],
    go: ["Go", "Y aller", "Jyayo"],
    extra: ["extra", "extra", "yiyongereye"],
    steep: ["steep", "pente", "ahahanamye"],
    not_started: ["Not started", "Pas commencé", "Ntiratangira"],
    saved_wait: ["Saved on phone – waiting to send", "Enregistré – en attente d'envoi", "Byabitswe – bitegereje koherezwa"],
    sent: ["Sent to Wilbert", "Envoyé à Wilbert", "Byoherejwe kuri Wilbert"],
    planned: ["Planned", "Prévu", "Byateganyijwe"],
    night_stop: ["Night stop", "Nuit à", "Aho kurara"],
    replanned: ["re-planned", "replanifié", "byongeye gutegurwa"],
    team_notice: ["Save after each tower. The report goes to Wilbert when there is network; he checks and submits the official report.", "Enregistrez après chaque pylône. Le rapport part chez Wilbert dès qu'il y a du réseau ; il vérifie et soumet le rapport officiel.", "Bika nyuma ya buri nkingi. Raporo ijya kuri Wilbert iyo hari interineti; arayigenzura akohereza iya nyayo."],
    no_server: ["No sync server set yet. Reports stay on this phone until it is set in Settings.", "Pas de serveur. Les rapports restent sur ce téléphone.", "Nta seriveri. Raporo zigumye kuri iyi telefone."],
    not_saved: ["Not saved yet.", "Pas encore enregistré.", "Ntibirabikwa."],
    saved_phone: ["Saved on this phone.", "Enregistré sur ce téléphone.", "Byabitswe kuri iyi telefone."],
    sending: ["Saved on this phone. Sending…", "Enregistré. Envoi…", "Byabitswe. Biroherezwa…"],
    photo_far: ["from the tower – check", "du pylône – à vérifier", "uvuye ku nkingi – genzura"],
    photo_near: ["from the tower", "du pylône", "uvuye ku nkingi"],
    locating: ["Getting position…", "Localisation…", "Gushaka aho uri…"],
    language: ["Language", "Langue", "Ururimi"],
    change_user: ["Change user", "Changer d'utilisateur", "Hindura ukoresha"],
    this_phone: ["This phone", "Ce téléphone", "Iyi telefone"],
    sync_now: ["Sync now", "Synchroniser", "Ohereza ubu"],
    test_save: ["Test & save", "Tester et enregistrer", "Gerageza ubike"],
    day: ["Day", "Jour", "Umunsi"],
    no_plan: ["No towers planned for this team today. Add any tower worked below.", "Aucun pylône prévu pour cette équipe aujourd'hui. Ajoutez ci-dessous les pylônes faits.", "Nta nkingi iteganyijwe kuri iri tsinda uyu munsi. Ongeraho izakozwe hepfo."],
    t2_off: ["No towers for Team 2 today: Team 1 works alone on Day 1 and Day 2.", "Pas de pylône pour l'équipe 2 aujourd'hui : l'équipe 1 travaille seule les jours 1 et 2.", "Nta nkingi ku itsinda rya 2 uyu munsi: itsinda rya 1 rikora ryonyine ku munsi wa 1 n'uwa 2."],
    mobilization: ["Mobilization", "Mobilisation", "Kwitegura"],
    mob_text: ["Travel to site, rover check on a GCP, briefing. No towers today.", "Déplacement sur site, contrôle du rover sur un GCP, briefing. Pas de pylône aujourd'hui.", "Kujya ku kazi, kugenzura rover kuri GCP, inama. Nta nkingi uyu munsi."],
    mob_next: ["Pegging starts tomorrow:", "Piquetage demain :", "Gushinga bitangira ejo:"],
    buffer_day: ["Buffer day", "Jour de réserve", "Umunsi w'inyongera"],
    towers_word: ["towers", "pylônes", "inkingi"],
    cnt_tpl: ["{c} of {n} centres pegged · {l} with both alignment pegs", "{c} centres piquetés sur {n} · {l} avec les deux piquets d'alignement", "Hagati hashinzwe: {c} kuri {n} · {l} zifite imambo yombi y'umurongo"]
  };
  const ISS = {
    "Landowner refusal": ["Refus du propriétaire", "Nyir'isambu yanze"], "No access / track": ["Pas d'accès / piste", "Nta nzira"],
    "Obstacle at centre": ["Obstacle au centre", "Inzitizi hagati"], "Weather": ["Météo", "Ikirere"], "GNSS / instrument": ["GNSS / instrument", "GNSS / igikoresho"],
    "Vehicle": ["Véhicule", "Imodoka"], "Security": ["Sécurité", "Umutekano"], "Design query": ["Question de conception", "Ikibazo cy'igishushanyo"], "Other": ["Autre", "Ikindi"],
    "Dry": ["Sec", "Izuba"], "Light rain": ["Pluie faible", "Imvura nke"], "Heavy rain": ["Forte pluie", "Imvura nyinshi"], "Fog / low cloud": ["Brouillard", "Igihu"],
    "OK": ["OK", "Ni byiza"], "Not done": ["Pas fait", "Ntibyakozwe"], "Out of tolerance": ["Hors tolérance", "Birenze urugero"]
  };
  const IDX = { en: 0, fr: 1, rw: 2 };
  let lang = "en";
  try { lang = JSON.parse(localStorage.getItem("bk220.lang")) || (/^fr/.test(navigator.language) ? "fr" : /^rw/.test(navigator.language) ? "rw" : "en"); } catch (e) {}
  function t(k) { const r = D[k]; return r ? (r[IDX[lang]] || r[0]) : k; }
  function opt(v) { if (lang === "en" || !ISS[v]) return v; return ISS[v][IDX[lang] - 1] || v; }
  function apply(root) { (root || document).querySelectorAll("[data-i18n]").forEach(n => { n.textContent = t(n.dataset.i18n); });
    (root || document).querySelectorAll("[data-i18n-ph]").forEach(n => { n.placeholder = t(n.dataset.i18nPh); });
    (root || document).querySelectorAll("option[data-v]").forEach(n => { n.textContent = opt(n.dataset.v); }); document.documentElement.lang = lang; }
  function set(l) { lang = IDX[l] != null ? l : "en"; try { localStorage.setItem("bk220.lang", JSON.stringify(lang)); } catch (e) {} apply(); }
  g.I18N = { t, opt, apply, set, get lang() { return lang; } };
})(window);
