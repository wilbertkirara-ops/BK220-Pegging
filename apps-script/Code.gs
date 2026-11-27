/**
 * BK220 Pegging — synchronisation server (Google Apps Script)
 * 220 kV DC Bwishyura–Kigoma TL · tower pegging & leg profiles
 * Surveyed & Designed by: Wilbert KIRARA & Sami Boukhris
 * -----------------------------------------------------------------------
 * Stores, in the Google Sheet "BK220 Pegging Reports" (created by setup()):
 *   Drafts   – one row per day and team, sent by the team phones (updated in place)
 *   Reports  – the official daily reports, written ONLY with the supervisor key
 *   Towers   – status of the 174 towers, rebuilt from Reports at every submission
 *   Issues   – every issue of every submitted report
 * and the site photos in Drive folder "BK220 Pegging Photos/<date>_T<team>/".
 *
 * SETUP (once):
 *   1. script.google.com > New project. Paste this whole file, replace ADMIN_KEY below with your own secret, Save.
 *   2. Run the function setup() once and authorise: it creates the Google Sheet "BK220 Pegging Reports"
 *      and the Drive folder for photos, and logs the Sheet URL.
 *   3. Deploy > New deployment > type Web app
 *        Execute as: Me      Who has access: Anyone
 *      Authorise, then copy the /exec URL into the app (Settings) or into SYNC_URL_DEFAULT in index.html.
 *   After any change: Deploy > Manage deployments > edit > Version: New version > Deploy (URL stays the same).
 *
 * TOKEN must equal SYNC_TOKEN in index.html (public: it only stops casual misuse).
 * ADMIN_KEY is the supervisor key. It stays in this private script only, never in GitHub.
 */
const TOKEN = 'bk220peg-qaF_x9QDZiI_YUprQ8CAaQ';
const ADMIN_KEY = 'CHANGE_ME';
const PHOTO_FOLDER = 'BK220 Pegging Photos';
const DEFAULT_START = '2026-12-02';
const VERSION = 4;

// [tower, AP, type, chainage m] — Tower Schedule R01
const TOWERS = [[1,"AP02","D+0",70],[2,"AP03","C+3",344],[3,"AP04","B+0",742],[4,"","A+0",836],[5,"","A+0",1518],[6,"","A+12",1617],[7,"AP05","B+0",2307],[8,"","A+0",2486],[9,"","A+0",3022],[10,"","A+0",3251],[11,"","A+0",3374],[12,"","A+3",3512],[13,"","A+6",3867],[14,"AP06","C+0",4160],[15,"","A+12",4514],[16,"","A+0",4736],[17,"AP07","B+0",5210],[18,"","A+12",5480],[19,"","B+0",5877],[20,"","A+3",6319],[21,"AP08","B+3",6712],[22,"","A+3",7292],[23,"","A+6",7539],[24,"","A+0",7901],[25,"","A+9",8213],[26,"","A+3",8445],[27,"","A+0",8820],[28,"","A+0",8927],[29,"","A+0",9329],[30,"","A+12",9799],[31,"AP09","B+0",9936],[32,"","A+6",10529],[33,"","A+0",10604],[34,"","B+0",11062],[35,"","A+0",11651],[36,"","A+0",11732],[37,"","B+0",12378],[38,"","A+6",12483],[39,"","B+12",12979],[40,"","B+9",13572],[41,"","A+0",13656],[42,"AP10","B+0",14192],[43,"","B+6",14515],[44,"","B+0",15108],[45,"","B+12",15434],[46,"AP11","C+0",16009],[47,"","A+3",16093],[48,"","B+6",16469],[49,"","A+0",16935],[50,"","A+0",17029],[51,"","A+0",17419],[52,"AP12","B+0",17651],[53,"","A+0",17855],[54,"","A+3",18137],[55,"","A+3",18521],[56,"","A+6",18980],[57,"","A+3",19307],[58,"","A+0",19564],[59,"","B+0",19816],[60,"","A+3",20003],[61,"","A+12",20572],[62,"","A+0",20833],[63,"","A+0",21157],[64,"","B+6",21587],[65,"","A+0",21987],[66,"AP13","C+3",22173],[67,"","A+3",22588],[68,"","A+12",22941],[69,"","A+9",23344],[70,"","B+12",23740],[71,"","A+6",24283],[72,"AP14","D+3",24412],[73,"","A+0",24977],[74,"","A+0",25185],[75,"AP15","B+0",25464],[76,"","A+0",25785],[77,"","A+0",26216],[78,"","A+9",26332],[79,"","A+0",26833],[80,"","A+12",26999],[81,"","B+0",27484],[82,"","A+3",27807],[83,"","A+6",28157],[84,"","A+12",28521],[85,"","A+6",28912],[86,"","A+12",29116],[87,"","B+3",29643],[88,"","A+6",30091],[89,"","A+0",30201],[90,"AP16","C+12",30387],[91,"","A+12",30458],[92,"","A+12",30691],[93,"","A+6",31187],[94,"","A+0",31516],[95,"","A+3",31704],[96,"AP17","B+0",31981],[97,"","B+0",32521],[98,"","B+0",33133],[99,"","A+0",33305],[100,"","A+0",33821],[101,"","A+0",33986],[102,"AP18","D+3",34495],[103,"","A+0",34782],[104,"","A+12",35242],[105,"","A+6",35370],[106,"","A+0",35818],[107,"","A+0",36202],[108,"","A+12",36508],[109,"","A+6",36874],[110,"","A+3",37233],[111,"","B+0",37496],[112,"","A+12",37725],[113,"","B+0",38288],[114,"","A+0",38546],[115,"","A+0",38720],[116,"","A+0",38893],[117,"","B+9",39387],[118,"AP19","C+6",39657],[119,"","A+0",39936],[120,"","A+3",40177],[121,"","A+0",40702],[122,"","A+0",40954],[123,"","A+0",41501],[124,"","A+3",41792],[125,"","A+9",42008],[126,"AP20","D+12",42229],[127,"","A+0",42804],[128,"","A+3",42951],[129,"","A+3",43280],[130,"","A+3",43573],[131,"","A+0",43969],[132,"","A+9",44132],[133,"","A+0",44746],[134,"","A+6",44893],[135,"","A+6",45351],[136,"","B+12",45785],[137,"","A+0",46011],[138,"","A+3",46269],[139,"","A+6",46645],[140,"","A+9",46911],[141,"","A+0",47344],[142,"","A+6",47695],[143,"","A+0",48031],[144,"","A+6",48154],[145,"","B+9",48538],[146,"AP21","D+12",49048],[147,"AP22","D+12",49165],[148,"","A+12",49643],[149,"","A+6",50052],[150,"","A+0",50212],[151,"","A+3",50371],[152,"","A+6",50842],[153,"","A+0",51174],[154,"","B+0",51366],[155,"","A+3",51715],[156,"","A+3",52085],[157,"","A+6",52418],[158,"","A+3",52757],[159,"","A+9",53253],[160,"","A+0",53443],[161,"","A+6",53896],[162,"","B+3",54216],[163,"","A+0",54498],[164,"","A+3",54716],[165,"","A+6",54994],[166,"","A+0",55438],[167,"","A+0",55783],[168,"","A+3",56179],[169,"AP23","D+0",56413],[170,"","A+0",56603],[171,"AP24","C+0",56796],[172,"","A+0",57095],[173,"AP25","D+0",57269],[174,"AP26","D+0",57416]];

function doGet() { return out_({ ok: true, app: 'BK220 Pegging sync', version: VERSION, time: new Date().toISOString() }); }

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.token !== TOKEN) return out_({ ok: false, error: 'unauthorised' });
    const admin = ADMIN_KEY !== 'CHANGE_ME' && d.key === ADMIN_KEY;
    switch (d.action) {
      case 'ping':      return out_({ ok: true, version: VERSION, admin: admin, start: start_(), sheet: admin ? ss_().getUrl() : undefined });
      case 'config':    return out_({ ok: true, start: start_(), plan: prop_('PLAN', {}), legDist: prop_('LEGDIST', {}) });
      case 'setPlan':   if (!admin) return denied_(); return out_(setPlan_(d));
      case 'setLegDist': if (!admin) return denied_(); PropertiesService.getScriptProperties().setProperty('LEGDIST', JSON.stringify(d.legDist || {})); return out_({ ok: true, legDist: prop_('LEGDIST', {}) });
      case 'translate': return out_({ ok: true, texts: (d.texts || []).slice(0, 60).map(tr_) });
      case 'setStart':  if (!admin) return denied_(); PropertiesService.getScriptProperties().setProperty('START', String(d.start)); return out_({ ok: true, start: start_() });
      case 'photo':     return out_(savePhoto_(d));
      case 'getPhoto':  return out_(getPhoto_(d.fileId));
      case 'saveDraft': return out_(saveDraft_(d.draft));
      case 'getDraft':  return out_({ ok: true, draft: getJson_('Drafts', d.id) });
      case 'list':      if (!admin) return denied_(); return out_({ ok: true, drafts: allJson_('Drafts'), reports: allJson_('Reports'), start: start_() });
      case 'progress':  return out_({ ok: true, start: start_(), reports: allJson_('Reports').map(r => ({ id: r.id, date: r.date, team: r.team, towers: r.towers })) });
      case 'purge':     if (!admin) return denied_(); return out_(purge_(d.id));
      case 'submit':    if (!admin) return denied_(); return out_(submit_(d.report));
      default:          return out_({ ok: false, error: 'unknown action' });
    }
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function denied_() { return out_({ ok: false, error: 'supervisor key required' }); }
function start_() { return PropertiesService.getScriptProperties().getProperty('START') || DEFAULT_START; }

// ---------------- sheets ----------------
const HEAD = {
  Drafts:  ['ID', 'Date', 'Day', 'Team', 'Status', 'Updated (phone)', 'Received (server)', 'JSON'],
  Reports: ['ID', 'Date', 'Day', 'Team', 'Towers', 'Centres pegged', 'Leg profiles', 'Not done', 'Start', 'End', 'Crew', 'Vehicle km',
            'Weather', 'GNSS check', 'Witness', 'Issues', 'Remarks', 'Photos', 'Submitted', 'JSON']
};
function ss_() {
  const p = PropertiesService.getScriptProperties();
  let id = p.getProperty('SHEET_ID');
  if (id) { try { return SpreadsheetApp.openById(id); } catch (e) {} }
  const ss = SpreadsheetApp.create('BK220 Pegging Reports');
  p.setProperty('SHEET_ID', ss.getId());
  return ss;
}
/** Run once from the editor: creates the Sheet, the tabs and the photo folder, logs the Sheet URL. */
function setup() {
  const ss = ss_();
  ['Drafts', 'Reports'].forEach(n => sh_(n, HEAD[n]));
  rebuild_();
  const def = ss.getSheetByName('Sheet1') || ss.getSheetByName('Feuille 1');
  if (def && ss.getSheets().length > 1) ss.deleteSheet(def);
  folder_(DriveApp.getRootFolder(), PHOTO_FOLDER);
  Logger.log('Sheet: ' + ss.getUrl());
  return ss.getUrl();
}
function sh_(name, head) {
  const ss = ss_();
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  if (head && sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#d9e2f3');
    sh.setFrozenRows(1);
  }
  return sh;
}
function rowOf_(sh, id) {
  const last = sh.getLastRow(); if (last < 2) return 0;
  const ids = sh.getRange(2, 1, last - 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) if (String(ids[i][0]) === String(id)) return i + 2;
  return 0;
}
function put_(sh, id, row) {
  const r = rowOf_(sh, id) || sh.getLastRow() + 1;
  sh.getRange(r, 1, 1, row.length).setValues([row]);
}
function getJson_(name, id) {
  const sh = sh_(name, HEAD[name]); const r = rowOf_(sh, id); if (!r) return null;
  const c = HEAD[name].length; try { return JSON.parse(sh.getRange(r, c).getValue()); } catch (e) { return null; }
}
function allJson_(name) {
  const sh = sh_(name, HEAD[name]); const last = sh.getLastRow(); if (last < 2) return [];
  const c = HEAD[name].length;
  return sh.getRange(2, c, last - 1, 1).getValues().map(v => { try { return JSON.parse(v[0]); } catch (e) { return null; } }).filter(Boolean);
}
function teamName_(t) { return t == 1 ? 'Team 1 - Robert' : 'Team 2 - Ramadhan'; }
function idOk_(id) { return /^\d{4}-\d{2}-\d{2}_T[12]$/.test(String(id)); }

function saveDraft_(dr) {
  if (!dr || !idOk_(dr.id)) return { ok: false, error: 'bad draft' };
  const prev = getJson_('Drafts', dr.id);
  if (prev && prev.updatedAt && dr.updatedAt && prev.updatedAt > dr.updatedAt) return { ok: true, kept: 'newer on server' };
  dr.receivedAt = new Date().toISOString();
  const rep = getJson_('Reports', dr.id);
  dr.status = rep ? 'draft after submission' : 'draft';
  put_(sh_('Drafts', HEAD.Drafts), dr.id, [dr.id, dr.date, dr.day, teamName_(dr.team), dr.status, dr.updatedAt || '', dr.receivedAt, JSON.stringify(dr)]);
  return { ok: true, receivedAt: dr.receivedAt };
}

function savePhoto_(d) {
  if (!idOk_(d.id) || !d.data) return { ok: false, error: 'bad photo' };
  const root = folder_(DriveApp.getRootFolder(), PHOTO_FOLDER);
  const sub = folder_(root, d.id);
  const name = String(d.name || ('photo_' + Date.now() + '.jpg')).replace(/[^\w.\-]/g, '_');
  const ex = sub.getFilesByName(name);
  const f = ex.hasNext() ? ex.next() : sub.createFile(Utilities.newBlob(Utilities.base64Decode(d.data), 'image/jpeg', name));
  try { f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) {}
  return { ok: true, fileId: f.getId(), url: f.getUrl() };
}
function folder_(parent, name) { const it = parent.getFoldersByName(name); return it.hasNext() ? it.next() : parent.createFolder(name); }

function submit_(r) {
  if (!r || !idOk_(r.id)) return { ok: false, error: 'bad report' };
  r.status = 'submitted';
  r.submittedAt = r.submittedAt || new Date().toISOString();
  r.updatedAt = r.updatedAt || r.submittedAt;
  const ks = Object.keys(r.towers || {}).map(Number).sort((a, b) => a - b);
  const pick = f => ks.filter(k => f(r.towers[k])).map(k => 'T' + k).join(' ');
  const issues = (r.issues || []).map(i => i.cat + (i.tower ? ' T' + i.tower : '') + ': ' + (i.text || '')).join(' | ');
  const photos = (r.photos || []).filter(p => p.url).map(p => p.url).join(' ');
  put_(sh_('Reports', HEAD.Reports), r.id, [r.id, r.date, r.day, teamName_(r.team), ks.map(k => 'T' + k).join(' '), pick(v => v.c), pick(v => v.l), pick(v => !v.c),
    r.start || '', r.end || '', r.crew || '', r.km || '', r.weather || '', r.gnss || '', r.witness || '', issues, r.remarks || '', photos, r.submittedAt, JSON.stringify(r)]);
  const dsh = sh_('Drafts', HEAD.Drafts); const dr = rowOf_(dsh, r.id);
  if (dr) dsh.getRange(dr, 5).setValue('submitted');
  rebuild_();
  return { ok: true, submittedAt: r.submittedAt };
}

function plan_(k) {
  if (k >= 169) return { d: 13, t: 1 };
  const d = Math.floor((k - 1) / 14) + 1, i = (k - 1) % 14;
  return { d: d, t: i < 7 ? 1 : 2 };
}
function addDays_(iso, n) { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }

function rebuild_() {
  const reps = allJson_('Reports').sort((a, b) => (a.date < b.date ? -1 : 1));
  const st = {}; TOWERS.forEach(t => st[t[0]] = { c: '', l: '', team: '', notes: [] });
  const iss = [];
  reps.forEach(r => {
    Object.keys(r.towers || {}).forEach(k => {
      const v = r.towers[k], s = st[k]; if (!s) return;
      if (v.c && !s.c) { s.c = r.date; s.team = teamName_(r.team); }
      if (v.l && !s.l) s.l = r.date;
      if (v.n) s.notes.push(r.date + ': ' + v.n);
    });
    (r.issues || []).forEach(i => iss.push([r.date, teamName_(r.team), i.tower ? 'T' + i.tower : '', i.cat || '', i.text || '', r.id]));
  });
  const S = start_();
  const rows = TOWERS.map(t => { const p = plan_(t[0]), s = st[t[0]];
    return ['T' + t[0], t[1], t[2], t[3], 'D' + p.d, addDays_(S, p.d - 1), teamName_(p.t), s.c ? 'YES' : '', s.c, s.team, s.l ? 'YES' : '', s.l, s.notes.join(' | ')]; });
  const ts = sh_('Towers'); ts.clear();
  const th = ['Tower', 'AP', 'Type', 'Chainage (m)', 'Planned day', 'Planned date', 'Planned team', 'Centre pegged', 'Centre date', 'Pegged by', 'Leg profiles', 'Legs date', 'Notes'];
  ts.getRange(1, 1, 1, th.length).setValues([th]).setFontWeight('bold').setBackground('#d9e2f3'); ts.setFrozenRows(1);
  ts.getRange(2, 1, rows.length, th.length).setValues(rows);
  const is = sh_('Issues'); is.clear();
  const ih = ['Date', 'Team', 'Tower', 'Type', 'Description', 'Report ID'];
  is.getRange(1, 1, 1, ih.length).setValues([ih]).setFontWeight('bold').setBackground('#d9e2f3'); is.setFrozenRows(1);
  if (iss.length) is.getRange(2, 1, iss.length, ih.length).setValues(iss);
}

function purge_(id) {
  if (!idOk_(id)) return { ok: false, error: 'bad id' };
  ['Drafts', 'Reports'].forEach(n => { const sh = sh_(n, HEAD[n]); const r = rowOf_(sh, id); if (r) sh.deleteRow(r); });
  rebuild_();
  return { ok: true, deleted: id };
}

function getPhoto_(id) {
  if (!/^[\w-]{10,}$/.test(String(id))) return { ok: false, error: 'bad id' };
  const f = DriveApp.getFileById(id);
  if (!f.getParents().hasNext() || f.getParents().next().getParents().next().getName() !== PHOTO_FOLDER) return { ok: false, error: 'not a pegging photo' };
  return { ok: true, data: Utilities.base64Encode(f.getBlob().getBytes()) };
}

function prop_(k, def) { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(k)) || def; } catch (e) { return def; } }
function setPlan_(d) {
  let plan = d.clearAll ? {} : prop_('PLAN', {});
  if (!d.clearAll && d.from) Object.keys(plan).forEach(k => { if (k >= d.from) delete plan[k]; });
  Object.keys(d.plan || {}).forEach(k => { if (/^\d{4}-\d{2}-\d{2}$/.test(k)) plan[k] = d.plan[k]; });
  PropertiesService.getScriptProperties().setProperty('PLAN', JSON.stringify(plan));
  return { ok: true, plan: plan };
}
/* Team notes may be in French or Kinyarwanda: reports are in English. Cached 6 h. */
function tr_(t) {
  t = String(t || '').slice(0, 2000); if (!t.trim()) return t;
  const c = CacheService.getScriptCache(), key = 'tr_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, t, Utilities.Charset.UTF_8));
  const hit = c.get(key); if (hit != null) return hit;
  let out = t; try { out = LanguageApp.translate(t, '', 'en'); } catch (e) {}
  try { c.put(key, out, 21600); } catch (e) {}
  return out;
}
