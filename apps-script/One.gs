// EcoPurify One: one app for sales and technicians. The login decides what each person can see.
// Leads, jobs and places stay in this sheet; job photos and signatures go to a private Drive folder. Passwords are stored only as salted hashes in Script Properties.
const SALES_STATUSES = ['Not responding', 'Declined', 'Follow-up', 'Interested', 'Survey booked', 'Confirmed'];
const SALES_DAY = 86400000;
const ONE_ROLES = ['Admin', 'Director', 'Sales', 'Technician'];

function salesApi_(d) {
  try {
    const a = String(d.action || '');
    if (a === 'login') return reply_(salesLogin_(d));
    if (a === 'setup') return reply_(salesSetPassword_(d));
    const me = salesAuth_(d.token);
    if (!me) return reply_({ ok: false, error: 'signin' });
    if (a === 'logout') { PropertiesService.getScriptProperties().deleteProperty('S_' + salesHash_(d.token)); return reply_({ ok: true }); }
    // Open to technicians too, but each of these checks that the job is theirs.
    if (a === 'check') return reply_(oneCheck_(me, d));
    if (a === 'jobs') return reply_(oneJobs_(me));
    if (a === 'work') return reply_(oneWork_(me, d));
    if (a === 'place') return reply_(onePlaceSave_(me, d));
    if (a === 'fileAdd') return reply_(oneFileAdd_(me, d));
    if (a === 'fileGet') return reply_(oneFileGet_(me, d));
    if (a === 'fileRemove') return reply_(oneFileRemove_(me, d));
    if (me.role === 'Technician') return reply_({ ok: false, error: 'notallowed' });
    // Office only from here.
    if (a === 'leads') return reply_(salesList_(me));
    if (a === 'job') return reply_(oneJobSave_(me, d));
    if (a === 'save') return reply_(salesSave_(me, d));
    if (a === 'history') return reply_(salesHistory_(d));
    if (a === 'biz') return reply_(onePass_(me, d));
    if (me.role === 'Admin') {
      if (a === 'team') return reply_({ ok: true, team: salesTeam_() });
      if (a === 'teamSave') return reply_(salesTeamSave_(me, d));
    }
    return reply_({ ok: false, error: 'notallowed' });
  } catch (err) {
    console.error(err && err.stack || err);
    return reply_({ ok: false, error: 'failed' });
  }
}

/* ---------- people and sign-in ---------- */
function salesUsers_() { return JSON.parse(PropertiesService.getScriptProperties().getProperty('SALES_USERS') || '{}'); }
function salesPutUsers_(u) { PropertiesService.getScriptProperties().setProperty('SALES_USERS', JSON.stringify(u)); }
function salesHex_(b) { return b.map(function (x) { return ('0' + (x & 255).toString(16)).slice(-2); }).join(''); }
function salesHash_(s) { return salesHex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s || ''), Utilities.Charset.UTF_8)); }
function salesPass_(pw, salt) {
  let h = salesHex_(Utilities.computeHmacSha256Signature(pw, salt, Utilities.Charset.UTF_8));
  for (let i = 0; i < 300; i++) h = salesHex_(Utilities.computeHmacSha256Signature(h + pw, salt, Utilities.Charset.UTF_8));
  return h;
}
function salesRandom_() { return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''); }
function salesCode_() { // 10 easy-to-read characters
  const set = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', h = salesHash_(salesRandom_());
  let c = '';
  for (let i = 0; i < 10; i++) c += set[parseInt(h.substr(i * 2, 2), 16) % 32];
  return c;
}
function salesUser_(v) { return String(v || '').trim().toLowerCase().slice(0, 30); }
function salesTries_(u, failed) { // 6 wrong tries locks that username for 15 minutes
  const c = CacheService.getScriptCache(), k = 'try_' + salesHash_(u), n = Number(c.get(k) || 0);
  if (failed) c.put(k, String(n + 1), 900);
  return n >= 6;
}
function salesOpen_(u, user) {
  const p = PropertiesService.getScriptProperties(), all = p.getProperties(), now = Date.now();
  Object.keys(all).forEach(function (k) { if (k.indexOf('S_') === 0 && JSON.parse(all[k]).exp < now) p.deleteProperty(k); });
  const token = salesRandom_();
  p.setProperty('S_' + salesHash_(token), JSON.stringify({ u: u, exp: now + 30 * SALES_DAY }));
  return { ok: true, token: token, me: { user: u, name: user.name, role: user.role } };
}
function salesLogin_(d) {
  const u = salesUser_(d.user), user = salesUsers_()[u];
  if (salesTries_(u)) return { ok: false, error: 'locked' };
  if (!user || !user.active || !user.hash || salesPass_(String(d.password || '').slice(0, 200), user.salt) !== user.hash) {
    salesTries_(u, true);
    return { ok: false, error: 'wrong' };
  }
  return salesOpen_(u, user);
}
function salesSetPassword_(d) {
  const lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    const u = salesUser_(d.user), users = salesUsers_(), user = users[u], pw = String(d.password || '').slice(0, 200);
    if (salesTries_(u)) return { ok: false, error: 'locked' };
    const code = String(d.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!user || !user.active || !user.code || user.codeExp < Date.now() || salesHash_(u + ':' + code) !== user.code) {
      salesTries_(u, true);
      return { ok: false, error: 'badcode' };
    }
    if (pw.length < 8) return { ok: false, error: 'short' };
    user.salt = salesRandom_(); user.hash = salesPass_(pw, user.salt);
    delete user.code; delete user.codeExp;
    salesPutUsers_(users);
    salesEndSessions_(u);
    return salesOpen_(u, user);
  } finally { lock.releaseLock(); }
}
function salesEndSessions_(u) {
  const p = PropertiesService.getScriptProperties(), all = p.getProperties();
  Object.keys(all).forEach(function (k) { if (k.indexOf('S_') === 0 && JSON.parse(all[k]).u === u) p.deleteProperty(k); });
}
function salesAuth_(token) {
  if (!token || String(token).length !== 64) return null;
  const raw = PropertiesService.getScriptProperties().getProperty('S_' + salesHash_(token));
  if (!raw) return null;
  const s = JSON.parse(raw), user = salesUsers_()[s.u];
  if (s.exp < Date.now() || !user || !user.active) return null;
  return { user: s.u, name: user.name, role: user.role };
}
/* ---------- business dashboard ----------
   The dashboard has its own script and sheet. This gives a signed pass that works once, within two minutes.
   BIZ_KEY is the same random text in the Script Properties of both scripts. */
function onePass_(me, d) {
  if (me.role !== 'Admin' && me.role !== 'Director') return { ok: false, error: 'notallowed' };
  const key = PropertiesService.getScriptProperties().getProperty('BIZ_KEY');
  if (!key) return { ok: false, error: 'bizoff' };
  let open = 0;
  if (d.password != null) { // the money pages ask for the password again
    const user = salesUsers_()[me.user];
    if (salesTries_(me.user)) return { ok: false, error: 'locked' };
    if (!user.hash || salesPass_(String(d.password).slice(0, 200), user.salt) !== user.hash) { salesTries_(me.user, true); return { ok: false, error: 'wrongpass' }; }
    open = 1;
  }
  const body = Utilities.base64EncodeWebSafe(JSON.stringify({ u: me.user, r: me.role, b: open, e: Date.now() + 120000, n: salesRandom_() }), Utilities.Charset.UTF_8);
  return { ok: true, pass: body + '.' + salesHex_(Utilities.computeHmacSha256Signature(body, key, Utilities.Charset.UTF_8)) };
}
function salesTeam_() {
  const users = salesUsers_();
  return Object.keys(users).map(function (u) { const x = users[u]; return { user: u, name: x.name, role: x.role, active: !!x.active, ready: !!x.hash }; });
}
// There is one master login. Nobody can be made Admin from the app.
function oneGivable_(role) { return role !== 'Admin' && ONE_ROLES.indexOf(role) >= 0; }
function oneListed_(name, role) { // keeps the sheet's own salesperson dropdown in step
  if (role !== 'Director' && role !== 'Sales') return true;
  const list = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Setup').getRange('A13:A17');
  const vals = list.getValues().map(function (r) { return String(r[0]); });
  if (vals.indexOf(name) >= 0) return true;
  const free = vals.indexOf('');
  if (free < 0) return false;
  list.getCell(free + 1, 1).setValue(salesText_(name));
  return true;
}
function salesTeamSave_(me, d) {
  const lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    const u = salesUser_(d.user), users = salesUsers_();
    if (!/^[a-z0-9._-]{3,30}$/.test(u)) return { ok: false, error: 'username' };
    let code = null;
    if (d.op === 'add') {
      const name = clean_(d.name, 40);
      if (users[u]) return { ok: false, error: 'exists' };
      if (!name) return { ok: false, error: 'name' };
      if (!oneGivable_(d.role)) return { ok: false, error: 'invalid' };
      if (!oneListed_(name, d.role)) return { ok: false, error: 'full' };
      users[u] = { name: name, role: d.role, active: true };
    }
    if (!users[u]) return { ok: false, error: 'nouser' };
    if (d.op === 'role') { // a new access level starts at the person's next sign-in
      if (u === me.user) return { ok: false, error: 'self' };
      if (!oneGivable_(d.role)) return { ok: false, error: 'invalid' };
      if (!oneListed_(users[u].name, d.role)) return { ok: false, error: 'full' };
      users[u].role = d.role;
      salesEndSessions_(u);
    }
    if (d.op === 'off' || d.op === 'on') {
      if (u === me.user) return { ok: false, error: 'self' };
      users[u].active = d.op === 'on';
      if (d.op === 'off') salesEndSessions_(u);
    }
    if (d.op === 'add' || d.op === 'code') {
      code = salesCode_();
      users[u].code = salesHash_(u + ':' + code); users[u].codeExp = Date.now() + 7 * SALES_DAY;
    }
    salesPutUsers_(users);
    return { ok: true, code: code, team: salesTeam_() };
  } finally { lock.releaseLock(); }
}

/* ---------- leads ---------- */
function salesDigits_(v) { return String(v || '').replace(/[^0-9]/g, ''); }
function salesText_(v) { return /^[=+\-@']/.test(v) ? "'" + v : v; } // never let typed text become a formula
function salesStatus_(v) { v = String(v || '').trim(); return v === 'Followup' ? 'Follow-up' : v; }
function salesDay_(v, tz) { return v instanceof Date ? Utilities.formatDate(v, tz, 'yyyy-MM-dd') : ''; }

function salesRead_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet(), tz = ss.getSpreadsheetTimeZone(), out = [];
  const grab = function (name, cols) {
    const sh = ss.getSheetByName(name), n = sh.getLastRow() - 1;
    return n > 0 ? sh.getRange(2, 1, n, cols).getValues() : [];
  };
  // Meta's own list has the lead id and whether it came from Facebook or Instagram.
  const imp = ss.getSheetByName('Meta Import').getDataRange().getValues(), h = imp.shift().map(String);
  const c = function (n) { return h.indexOf(n); };
  const meta = {};
  imp.forEach(function (r) {
    if (!r[0]) return;
    const k = salesDigits_(r[c('phone_number')]) + '|' + String(r[c('full_name')]).trim();
    (meta[k] = meta[k] || []).push({ id: String(r[0]), t: String(r[c('created_time')]), p: String(r[c('platform')]).toLowerCase() });
  });
  Object.keys(meta).forEach(function (k) { meta[k].sort(function (a, b) { return a.t < b.t ? -1 : 1; }); });

  grab('Leads', 11).forEach(function (r, i) {
    if (!r[1] && !r[2]) return;
    const k = salesDigits_(r[2]) + '|' + String(r[1]).trim(), m = meta[k] && meta[k].shift();
    const water = String(r[6] || '').replace(/_/g, ' ');
    out.push({
      key: m ? m.id : 'a:' + (+r[0]) + ':' + k, tab: 'Leads', row: i + 2,
      source: m && m.p === 'ig' ? 'Instagram' : 'Facebook', at: r[0] instanceof Date ? +r[0] : 0,
      name: String(r[1]), phone: String(r[2]), area: String(r[3]), city: String(r[4]),
      brand: String(r[5]), water: water, product: '', page: '',
      status: salesStatus_(r[7]), person: String(r[8] || ''), follow: salesDay_(r[9], tz), notes: String(r[10] || '')
    });
  });
  grab('Website Leads', 11).forEach(function (r, i) {
    if (!r[1] && !r[2]) return;
    out.push({
      key: 'w:' + (+r[0]) + ':' + salesDigits_(r[2]), tab: 'Website Leads', row: i + 2, source: 'Website', at: r[0] instanceof Date ? +r[0] : 0,
      name: String(r[1]), phone: String(r[2]), area: String(r[3]), city: '', brand: String(r[5]), water: '', product: String(r[4]), page: String(r[6]),
      status: salesStatus_(r[7]), person: String(r[8] || ''), follow: salesDay_(r[9], tz), notes: String(r[10] || '')
    });
  });
  return out;
}
function salesPeople_() {
  return SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Setup').getRange('A13:A17').getValues()
    .map(function (r) { return String(r[0]).trim(); }).filter(String);
}
function salesPublic_(l) { const o = Object.assign({}, l); delete o.row; delete o.tab; return o; }
function salesList_(me) {
  const places = onePlaces_();
  return { ok: true, me: me, statuses: SALES_STATUSES, people: salesPeople_(), now: Date.now(),
    leads: salesRead_().map(function (l) { const o = salesPublic_(l); o.place = places[onePhone_(l.phone) || l.key] || null; return o; }) };
}
function salesSave_(me, d) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    // The row is looked up again every time, so a moved row can never receive another customer's status.
    const lead = salesRead_().filter(function (l) { return l.key === d.key; })[0];
    if (!lead) return { ok: false, error: 'gone' };
    const set = d.set || {}, was = d.was || {}, todo = [];
    const cols = { status: 8, person: 9, follow: 10, notes: 11 }, label = { status: 'Status', person: 'Salesperson', follow: 'Follow-up', notes: 'Remarks' };
    for (const f in cols) {
      if (!(f in set)) continue;
      const v = f === 'notes' ? String(set[f] || '').trim().slice(0, 1000) : String(set[f] || '').trim();
      if (v === lead[f]) continue;
      if (f in was && String(was[f]) !== lead[f]) return { ok: false, error: 'changed', lead: salesPublic_(lead) };
      if (f === 'status' && v && SALES_STATUSES.indexOf(v) < 0) return { ok: false, error: 'invalid' };
      if (f === 'person' && v && salesPeople_().indexOf(v) < 0) return { ok: false, error: 'invalid' };
      if (f === 'follow' && v && !/^20\d\d-\d\d-\d\d$/.test(v)) return { ok: false, error: 'invalid' };
      todo.push([f, lead[f], v]);
    }
    if (!todo.length) return { ok: true, lead: salesPublic_(lead) };
    const ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(lead.tab), tz = ss.getSpreadsheetTimeZone(), now = new Date();
    todo.forEach(function (t) {
      const cell = sh.getRange(lead.row, cols[t[0]]);
      if (!t[2]) cell.clearContent();
      else if (t[0] === 'follow') cell.setValue(Utilities.parseDate(t[2], tz, 'yyyy-MM-dd')).setNumberFormat('dd mmm yyyy');
      else cell.setValue(salesText_(t[2]));
      lead[t[0]] = t[2];
    });
    const log = salesLogSheet_();
    log.getRange(log.getLastRow() + 1, 1, todo.length, 7).setValues(todo.map(function (t) {
      return [now, me.name, salesText_(lead.name), label[t[0]], salesText_(t[1]), salesText_(t[2]), salesText_(lead.key)];
    }));
    SpreadsheetApp.flush();
    return { ok: true, lead: salesPublic_(lead) };
  } finally { lock.releaseLock(); }
}
function salesLogSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName('App Log');
  if (!sh) {
    sh = ss.insertSheet('App Log', ss.getNumSheets());
    sh.getRange(1, 1, 1, 7).setValues([['Time', 'Changed by', 'Lead', 'What', 'Before', 'After', 'Lead id']]).setFontWeight('bold');
    sh.setFrozenRows(1);
    sh.getRange('A2:A').setNumberFormat('dd mmm yyyy hh:mm');
    sh.getRange('B2:G').setNumberFormat('@');
  }
  return sh;
}
function salesHistory_(d) {
  const sh = salesLogSheet_(), n = sh.getLastRow() - 1;
  if (n < 1) return { ok: true, items: [] };
  const items = sh.getRange(2, 1, n, 7).getValues().filter(function (r) { return String(r[6]) === String(d.key); })
    .slice(-30).reverse().map(function (r) { return { at: +r[0], by: String(r[1]), what: String(r[3]), from: String(r[4]), to: String(r[5]) }; });
  return { ok: true, items: items };
}

/* ---------- jobs for technicians ---------- */
const JOB_TYPES = ['Water test', 'Installation', 'Service', 'Repair', 'Delivery'];
const JOB_HEAD = ['Job no', 'Created', 'Created by', 'Type', 'Status', 'Date', 'Time', 'Technician', 'Customer', 'Phone', 'Address', 'Instructions',
  'TDS before', 'TDS after', 'Technician notes', 'Started', 'Finished', 'Start location', 'Signed by', 'Photos', 'Lead id', 'Technician login', 'Files', 'Assigned'];
// What a technician may move a job to, from each status.
const JOB_NEXT = { 'Assigned': ['On the way', 'Started', 'Problem'], 'On the way': ['Started', 'Problem'], 'Started': ['Completed', 'Problem'], 'Problem': ['On the way', 'Started', 'Completed'], 'Completed': [], 'Cancelled': [] };

function onePhone_(v) {
  let n = salesDigits_(v).replace(/^00/, '');
  if (/^0\d{10}$/.test(n)) n = '92' + n.slice(1);
  return n.length >= 10 && n.length <= 15 ? n : '';
}
function oneSheet_(name, head, text) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name, ss.getNumSheets());
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold');
    sh.setFrozenRows(1);
    text.forEach(function (a1) { sh.getRange(a1).setNumberFormat('@'); });
  }
  return sh;
}
function oneJobSheet_() {
  const sh = oneSheet_('Jobs', JOB_HEAD, ['A2:A', 'C2:E', 'G2:L', 'O2:O', 'R2:S', 'U2:W']);
  return sh;
}
function oneTechs_() {
  const u = salesUsers_();
  return Object.keys(u).filter(function (k) { return u[k].role === 'Technician' && u[k].active; }).map(function (k) { return { user: k, name: u[k].name }; });
}
function oneReadJobs_() {
  const sh = oneJobSheet_(), n = sh.getLastRow() - 1, tz = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();
  if (n < 1) return [];
  const ms = function (v) { return v instanceof Date ? +v : 0; };
  return sh.getRange(2, 1, n, JOB_HEAD.length).getValues().map(function (r, i) {
    let files = []; try { files = JSON.parse(r[22] || '[]'); } catch (e) { files = []; }
    return { id: String(r[0]), row: i + 2, created: ms(r[1]), by: String(r[2]), type: String(r[3]), status: String(r[4]), date: salesDay_(r[5], tz), time: String(r[6]),
      tech: String(r[7]), name: String(r[8]), phone: String(r[9]), address: String(r[10]), instructions: String(r[11]),
      tdsBefore: r[12] === '' ? '' : Number(r[12]), tdsAfter: r[13] === '' ? '' : Number(r[13]), notes: String(r[14]), started: ms(r[15]), finished: ms(r[16]),
      startAt: String(r[17]), signedBy: String(r[18]), lead: String(r[20]), user: String(r[21]), files: files, assigned: ms(r[23]) };
  }).filter(function (j) { return j.id; });
}
function oneMine_(me, j) { return me.role !== 'Technician' || (j.user === me.user && j.status !== 'Cancelled'); }
function oneJob_(me, id) { return oneReadJobs_().filter(function (j) { return j.id === String(id) && oneMine_(me, j); })[0]; }
function onePublicJob_(me, j, places) {
  const o = Object.assign({}, j); delete o.row;
  o.files = j.files.map(function (f) { return { id: f.id, kind: f.kind }; });
  o.place = (places || onePlaces_())[onePhone_(j.phone) || j.lead || j.id] || null;
  if (me.role === 'Technician') { delete o.lead; delete o.by; }
  return o;
}
function oneJobs_(me) {
  const places = onePlaces_(), old = Date.now() - 30 * SALES_DAY;
  const jobs = oneReadJobs_().filter(function (j) { return oneMine_(me, j) && (me.role !== 'Technician' || !j.finished || j.finished > old); });
  const out = { ok: true, me: me, jobs: jobs.map(function (j) { return onePublicJob_(me, j, places); }), now: Date.now() };
  if (me.role !== 'Technician') { out.techs = oneTechs_(); out.types = JOB_TYPES; }
  return out;
}
function oneWrite_(row, values) { // values: { column number: value }
  const sh = oneJobSheet_();
  Object.keys(values).forEach(function (c) {
    const v = values[c], cell = sh.getRange(row, Number(c));
    if (v === '' || v === null) cell.clearContent();
    else cell.setValue(typeof v === 'string' ? salesText_(v) : v);
    if (v instanceof Date) cell.setNumberFormat(Number(c) === 6 ? 'dd mmm yyyy' : 'dd mmm yyyy hh:mm');
  });
}
function oneLog_(me, name, id, changes) {
  if (!changes.length) return;
  const log = salesLogSheet_(), now = new Date();
  log.getRange(log.getLastRow() + 1, 1, changes.length, 7).setValues(changes.map(function (c) {
    return [now, me.name, salesText_(name), c[0], salesText_(String(c[1])), salesText_(String(c[2])), id];
  }));
}
// Office: make a job, change it or cancel it.
function oneJobSave_(me, d) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const s = d.set || {}, tz = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone(), now = new Date();
    const old = d.id ? oneReadJobs_().filter(function (j) { return j.id === String(d.id); })[0] : null;
    if (d.id && !old) return { ok: false, error: 'gone' };
    if (d.cancel) {
      if (old.status === 'Completed') return { ok: false, error: 'done' };
      oneWrite_(old.row, { 5: 'Cancelled' }); oneLog_(me, old.name, old.id, [['Job', old.status, 'Cancelled']]);
      SpreadsheetApp.flush();
      return { ok: true, job: onePublicJob_(me, oneJob_(me, old.id)) };
    }
    if (old && (old.status === 'Completed' || old.status === 'Cancelled')) return { ok: false, error: 'done' };
    const tech = oneTechs_().filter(function (t) { return t.user === s.user; })[0];
    if (!tech) return { ok: false, error: 'notech' };
    if (JOB_TYPES.indexOf(s.type) < 0 || !/^20\d\d-\d\d-\d\d$/.test(s.date || '') || !/^(\d\d:\d\d)?$/.test(s.time || '')) return { ok: false, error: 'invalid' };
    const name = clean_(s.name, 80), phone = onePhone_(s.phone), address = clean_(s.address, 200);
    if (!name) return { ok: false, error: 'name' };
    if (!phone) return { ok: false, error: 'phone' };
    const v = { 4: s.type, 6: Utilities.parseDate(s.date, tz, 'yyyy-MM-dd'), 7: s.time || '', 8: tech.name, 9: name, 10: '+' + phone, 11: address, 12: clean_(s.instructions, 500), 22: tech.user };
    let id = old && old.id, row = old && old.row;
    if (!old) {
      const all = oneReadJobs_(), max = all.reduce(function (m, j) { return Math.max(m, Number(j.id.replace(/\D/g, '')) || 0); }, 0);
      id = 'J-' + ('000' + (max + 1)).slice(-Math.max(4, String(max + 1).length)); row = oneJobSheet_().getLastRow() + 1;
      Object.assign(v, { 1: id, 2: now, 3: me.name, 5: 'Assigned', 20: 0, 21: clean_(s.lead, 120), 23: '[]', 24: now });
    } else if (old.user !== tech.user) Object.assign(v, { 5: 'Assigned', 24: now });
    oneWrite_(row, v);
    oneLog_(me, name, id, [[old ? 'Job changed' : 'Job created', old ? old.tech : '', s.type + ' for ' + tech.name + ' on ' + s.date]]);
    SpreadsheetApp.flush();
    return { ok: true, job: onePublicJob_(me, oneJob_(me, id)) };
  } finally { lock.releaseLock(); }
}
// The technician's own updates.
function oneWork_(me, d) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const j = oneJob_(me, d.id), s = d.set || {}, v = {}, log = [], now = new Date();
    if (!j) return { ok: false, error: 'gone' };
    if (j.status === 'Completed' || j.status === 'Cancelled') return { ok: false, error: 'done' };
    if (s.status && s.status !== j.status) {
      if ((JOB_NEXT[j.status] || []).indexOf(s.status) < 0) return { ok: false, error: 'invalid' };
      v[5] = s.status; log.push(['Job', j.status, s.status]);
      if (s.status === 'Started' && !j.started) v[16] = now;
      if (s.status === 'Completed') v[17] = now;
    }
    const tds = { tdsBefore: 13, tdsAfter: 14 };
    for (const f in tds) if (f in s) {
      const n = s[f] === '' ? '' : Number(s[f]);
      if (n !== '' && !(n >= 0 && n <= 50000)) return { ok: false, error: 'tds' };
      if (n !== j[f]) { v[tds[f]] = n; log.push([f === 'tdsBefore' ? 'TDS before' : 'TDS after', j[f], n]); }
    }
    if ('notes' in s) { const n = String(s.notes || '').trim().slice(0, 1000); if (n !== j.notes) { v[15] = n; log.push(['Technician notes', j.notes, n]); } }
    if ('signedBy' in s) v[19] = clean_(s.signedBy, 80);
    if (s.status === 'Problem' && !String('notes' in s ? s.notes : j.notes).trim()) return { ok: false, error: 'why' };
    if (s.at) { const p = onePoint_(s.at); if (p && s.status === 'Started') v[18] = p.lat + ',' + p.lng + ' (' + p.acc + ' m)'; }
    oneWrite_(j.row, v);
    oneLog_(me, j.name, j.id, log);
    if (s.at && s.status === 'Started' && !onePlaces_()[onePhone_(j.phone) || j.lead || j.id]) onePlacePut_(me, onePhone_(j.phone) || j.lead || j.id, j.name, onePoint_(s.at));
    SpreadsheetApp.flush();
    return { ok: true, job: onePublicJob_(me, oneJob_(me, j.id)) };
  } finally { lock.releaseLock(); }
}

/* ---------- saved customer locations ---------- */
function onePlaceSheet_() { return oneSheet_('Places', ['Phone or id', 'Customer', 'Latitude', 'Longitude', 'Accuracy (m)', 'Saved by', 'Saved at', 'Map'], ['A2:B', 'F2:F', 'H2:H']); }
function onePlaces_() {
  const sh = onePlaceSheet_(), n = sh.getLastRow() - 1, out = {};
  if (n > 0) sh.getRange(2, 1, n, 7).getValues().forEach(function (r, i) {
    if (r[0] !== '') Object.defineProperty(out[String(r[0])] = { lat: Number(r[2]), lng: Number(r[3]), acc: Number(r[4]), by: String(r[5]), at: r[6] instanceof Date ? +r[6] : 0 }, 'row', { value: i + 2 });
  });
  return out;
}
function onePoint_(p) {
  const lat = Number(p && p.lat), lng = Number(p && p.lng), acc = Math.round(Number(p && p.acc));
  if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && acc >= 0 && acc <= 500) || (!lat && !lng)) return null;
  return { lat: Math.round(lat * 1e6) / 1e6, lng: Math.round(lng * 1e6) / 1e6, acc: acc };
}
function onePlacePut_(me, key, name, p) {
  if (!p || !key) return;
  const sh = onePlaceSheet_(), was = onePlaces_()[key], row = was ? was.row : sh.getLastRow() + 1;
  sh.getRange(row, 1, 1, 8).setValues([[salesText_(key), salesText_(name), p.lat, p.lng, p.acc, salesText_(me.name), new Date(), 'https://www.google.com/maps?q=' + p.lat + ',' + p.lng]]);
  sh.getRange(row, 7).setNumberFormat('dd mmm yyyy hh:mm');
}
function onePlaceSave_(me, d) {
  const p = onePoint_(d.at);
  if (!p) return { ok: false, error: 'gps' };
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    let key, name, id;
    if (d.job) { const j = oneJob_(me, d.job); if (!j) return { ok: false, error: 'gone' }; key = onePhone_(j.phone) || j.lead || j.id; name = j.name; id = j.id; }
    else {
      if (me.role === 'Technician') return { ok: false, error: 'notallowed' };
      const l = salesRead_().filter(function (x) { return x.key === d.lead; })[0];
      if (!l) return { ok: false, error: 'gone' };
      key = onePhone_(l.phone) || l.key; name = l.name; id = l.key;
    }
    onePlacePut_(me, key, name, p);
    oneLog_(me, name, id, [['Location', '', 'Saved, accurate to ' + p.acc + ' m']]);
    SpreadsheetApp.flush();
    return { ok: true, place: onePlaces_()[key] };
  } finally { lock.releaseLock(); }
}

/* ---------- photos and signatures, in a private Drive folder ---------- */
function oneFolder_() {
  const p = PropertiesService.getScriptProperties(); let id = p.getProperty('ONE_FOLDER');
  if (!id) { id = Drive.Files.create({ name: 'EcoPurify One job photos', mimeType: 'application/vnd.google-apps.folder' }).id; p.setProperty('ONE_FOLDER', id); }
  return id;
}
function oneFileAdd_(me, d) {
  const kind = d.kind === 'sign' ? 'sign' : 'photo', b64 = String(d.data || '');
  let j = oneJob_(me, d.id);
  if (!j) return { ok: false, error: 'gone' };
  if (j.status === 'Completed' || j.status === 'Cancelled') return { ok: false, error: 'done' };
  if (b64.slice(0, 4) !== '/9j/' || b64.length > 1400000) return { ok: false, error: 'photo' };
  if (kind === 'photo' && j.files.filter(function (f) { return f.kind === 'photo'; }).length >= 8) return { ok: false, error: 'many' };
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    j = oneJob_(me, d.id);
    const n = j.files.length + 1, name = j.id + (kind === 'sign' ? ' signature' : ' photo ' + n) + '.jpg';
    const file = Drive.Files.create({ name: name, parents: [oneFolder_()] }, Utilities.newBlob(Utilities.base64Decode(b64), 'image/jpeg', name));
    const files = (kind === 'sign' ? j.files.filter(function (f) { return f.kind !== 'sign'; }) : j.files).concat([{ id: file.id, kind: kind }]);
    oneWrite_(j.row, { 20: files.filter(function (f) { return f.kind === 'photo'; }).length, 23: JSON.stringify(files) });
    SpreadsheetApp.flush();
    return { ok: true, file: { id: file.id, kind: kind }, job: onePublicJob_(me, oneJob_(me, j.id)) };
  } finally { lock.releaseLock(); }
}
function oneFileGet_(me, d) {
  const j = oneJob_(me, d.id);
  if (!j || !j.files.some(function (f) { return f.id === d.file; })) return { ok: false, error: 'gone' };
  const r = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(d.file) + '?alt=media', { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() } });
  return { ok: true, data: Utilities.base64Encode(r.getContent()) };
}
function oneFileRemove_(me, d) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const j = oneJob_(me, d.id);
    if (!j || !j.files.some(function (f) { return f.id === d.file; })) return { ok: false, error: 'gone' };
    if (j.status === 'Completed') return { ok: false, error: 'done' };
    const files = j.files.filter(function (f) { return f.id !== d.file; });
    oneWrite_(j.row, { 20: files.filter(function (f) { return f.kind === 'photo'; }).length, 23: JSON.stringify(files) });
    Drive.Files.update({ trashed: true }, d.file);
    SpreadsheetApp.flush();
    return { ok: true, job: onePublicJob_(me, oneJob_(me, j.id)) };
  } finally { lock.releaseLock(); }
}

/* ---------- phone alerts ---------- */
function oneCheck_(me, d) {
  const since = Number(d.since) || Date.now(), tech = me.role === 'Technician', items = [];
  oneReadJobs_().filter(function (j) { return oneMine_(me, j); }).forEach(function (j) {
    if (tech && j.assigned > since && j.status === 'Assigned') items.push({ at: j.assigned, text: 'New job: ' + j.type + ', ' + j.name + (j.address ? ', ' + j.address : '') });
    if (!tech && j.finished > since) items.push({ at: j.finished, text: 'Job completed: ' + j.name + ' by ' + j.tech });
  });
  if (!tech) salesRead_().forEach(function (l) { if (l.at > since) items.push({ at: l.at, text: 'New lead: ' + l.name + (l.area || l.city ? ', ' + (l.area || l.city) : '') + ' (' + l.source + ')', name: l.name, area: l.area || l.city, source: l.source }); });
  items.sort(function (a, b) { return a.at - b.at; });
  return { ok: true, now: Date.now(), leads: items.slice(-10).map(function (i) { return Object.assign({ name: i.text, area: '', source: tech ? 'Job' : 'Lead' }, i); }) };
}

// Run once from the editor after an update, so Google can ask for permission to keep job photos.
function oneSetup() {
  oneJobSheet_(); onePlaceSheet_();
  const id = oneFolder_(), f = Drive.Files.create({ name: 'test.jpg', parents: [id] }, Utilities.newBlob([1, 2, 3], 'image/jpeg', 'test.jpg'));
  const back = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + f.id + '?alt=media', { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() } }).getContent();
  Drive.Files.update({ trashed: true }, f.id);
  console.log(back.length === 3 ? 'READY' : 'PHOTO CHECK FAILED');
}
