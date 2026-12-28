/* EcoPurify customers: the login a customer gets when an installation is completed, and what their own app shows.
   TDS readings are not typed twice: they are the ones technicians save on completed jobs. */
const CUST_HEAD = ['Customer ID', 'Name', 'Phone', 'Address', 'Products', 'Installed', 'Filters last changed', 'Added', 'Added by', 'Status', 'Last sign-in', 'Units', 'Login'];
const CUST_PRODUCTS = ['EcoPure Vita 200', 'EcoPure Lite UF', 'UltraFlow 6500', 'EcoPro RO 1500 GPD', 'ProRO 3000 GPD', 'ProRO 5000 GPD', 'Automatic Water Softener', 'Other'];
const CUST_RO = /\bRO\b|Vita/; // these lower TDS, so a rise in it is an early sign
const CUST_MONTHS = 2, CUST_FIRST = 5008, CUST_UNIT = 5009; // earlier customers hold ARZ5001 to ARZ5007 and units EP5001 to EP5008
const CUST_KINDS = ['Filter change', 'Water test', 'Repair', 'Other'];
const CUST_BIZ = 'https://script.google.com/macros/s/AKfycbwkUL9LTED02HMXGAKuBAP6VKd6CT0VNd9iBy1IY4H_ENgrstS3pzYRzMUG-ywr3sWPmQ/exec';

/* ---------- records ---------- */
function custSheet_() { return oneSheet_('Customers', CUST_HEAD, ['A2:E', 'I2:J', 'L2:M']); }
function custToday_() { return Utilities.formatDate(new Date(), 'Asia/Karachi', 'yyyy-MM-dd'); }
function custDate_(v) { return /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v || '') ? v : ''; }
function custRead_() {
  const sh = custSheet_(), n = sh.getLastRow() - 1;
  if (n < 1) return [];
  return sh.getRange(2, 1, n, CUST_HEAD.length).getValues().map(function (r, i) {
    let units = []; try { units = JSON.parse(r[11] || '[]'); } catch (e) { units = []; }
    return { row: i + 2, id: String(r[0]).trim().toUpperCase(), name: String(r[1]), phone: String(r[2]), address: String(r[3]), added: r[7] instanceof Date ? +r[7] : 0, active: String(r[9]) !== 'Off', last: r[10] instanceof Date ? +r[10] : 0, units: units, login: String(r[12] || '') };
  }).filter(function (c) { return c.id; });
}
function custPut_(c) { // writes one customer; the readable columns always follow the units
  const d = function (k) { const x = c.units.map(function (u) { return u[k]; }).filter(String).sort(); return x.length ? Utilities.parseDate(k === 'on' ? x[0] : x[x.length - 1], 'Asia/Karachi', 'yyyy-MM-dd') : ''; };
  const sh = custSheet_(), row = c.row || sh.getLastRow() + 1;
  sh.getRange(row, 1, 1, 7).setValues([[c.id, salesText_(c.name), c.phone ? salesText_(c.phone) : '', salesText_(c.address), c.units.map(function (u) { return u.p; }).join(', '), d('on'), d('changed')]]);
  if (!c.row) sh.getRange(row, 8, 1, 2).setValues([[new Date(), salesText_(c.by || '')]]);
  sh.getRange(row, 10).setValue(c.active ? 'Active' : 'Off');
  sh.getRange(row, 12, 1, 2).setValues([[JSON.stringify(c.units), c.login]]);
  ['F', 'G', 'H'].forEach(function (x) { sh.getRange(x + row).setNumberFormat('dd mmm yyyy'); });
  c.row = row;
}
function custNext_(all, first, get) { return all.reduce(function (m, c) { return get(c).reduce(function (a, v) { return Math.max(a, Number(String(v).replace(/\D/g, '')) || 0); }, m); }, first - 1) + 1; }
function custUnit_(all, p, on, changed) { return { id: 'EP' + custNext_(all, CUST_UNIT, function (c) { return c.units.map(function (u) { return u.id; }); }), p: p, on: on, changed: changed, months: CUST_MONTHS }; }
function custByPhone_(all, phone) { const n = onePhone_(phone); return n ? all.filter(function (c) { return onePhone_(c.phone) === n; })[0] : null; }

/* ---------- logins ---------- */
function custKey_() {
  const p = PropertiesService.getScriptProperties(); let k = p.getProperty('CUST_KEY');
  if (!k) { k = salesRandom_() + salesRandom_(); p.setProperty('CUST_KEY', k); }
  return k;
}
function custNewPass_() { // 8 letters and numbers, without the ones people mix up
  const abc = 'abcdefghjkmnpqrstuvwxyz23456789', h = salesHash_(salesRandom_()); let s = '';
  for (let i = 0; i < 8; i++) s += abc[parseInt(h.substr(i * 6, 6), 16) % abc.length];
  return s;
}
function custSetPass_(c, pw) { const v = (Number(c.login.split('|')[0]) || 0) + 1, salt = salesRandom_(); c.login = v + '|' + salt + '|' + salesPass_(pw + custKey_(), salt); } // the number goes up, which ends old sign-ins
function custSign_(s) { return salesHex_(Utilities.computeHmacSha256Signature(s, custKey_(), Utilities.Charset.UTF_8)); }
function custToken_(c) { const b = c.id + '.' + c.login.split('|')[0] + '.' + (Date.now() + 60 * SALES_DAY); return b + '.' + custSign_(b); }
function custAuth_(t) {
  const p = String(t || '').slice(0, 200).split('.');
  if (p.length !== 4 || custSign_(p.slice(0, 3).join('.')) !== p[3] || !(Number(p[2]) > Date.now())) return null;
  const c = custRead_().filter(function (x) { return x.id === p[0]; })[0];
  return c && c.active && c.login && c.login.split('|')[0] === p[1] ? c : null;
}

/* ---------- the customer's own app ---------- */
function custApi_(d) {
  try {
    const a = String(d.action || '');
    if (a === 'login') return reply_(custLogin_(d));
    const c = custAuth_(d.token);
    if (!c) return reply_({ ok: false, error: 'signin' });
    if (a === 'me') return reply_({ ok: true, me: custMine_(c) });
    if (a === 'docs') return reply_({ ok: true, docs: custDocs_(c) });
    if (a === 'request') return reply_(custRequest_(c, d));
    if (a === 'password') return reply_(custOwnPass_(c, d));
    return reply_({ ok: false, error: 'invalid' });
  } catch (err) {
    console.error(err && err.stack || err);
    return reply_({ ok: false, error: 'failed' });
  }
}
function custLogin_(d) {
  const id = String(d.id || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20), k = 'cust:' + id;
  if (salesTries_(k)) return { ok: false, error: 'locked' };
  const c = custRead_().filter(function (x) { return x.id === id; })[0], p = c && c.login ? c.login.split('|') : null;
  if (!p || !c.active || salesPass_(String(d.password || '').slice(0, 100) + custKey_(), p[1]) !== p[2]) { salesTries_(k, true); return { ok: false, error: 'wrong' }; }
  custSheet_().getRange(c.row, 11).setValue(new Date()).setNumberFormat('dd mmm yyyy hh:mm');
  return { ok: true, token: custToken_(c), me: custMine_(c) };
}
function custOwnPass_(c, d) {
  const k = 'cust:' + c.id, p = c.login.split('|'), n = String(d.next || '').slice(0, 100);
  if (salesTries_(k)) return { ok: false, error: 'locked' };
  if (salesPass_(String(d.old || '').slice(0, 100) + custKey_(), p[1]) !== p[2]) { salesTries_(k, true); return { ok: false, error: 'wrongpass' }; }
  if (n.length < 8) return { ok: false, error: 'short' };
  if (n.toUpperCase().indexOf(c.id) >= 0 || /^\d+$/.test(n)) return { ok: false, error: 'easy' };
  const lock = LockService.getScriptLock(); lock.waitLock(15000);
  try { const x = custRead_().filter(function (y) { return y.id === c.id; })[0]; custSetPass_(x, n); custPut_(x); SpreadsheetApp.flush(); return { ok: true, token: custToken_(x) }; } finally { lock.releaseLock(); }
}
// Only this customer's jobs. Anything written for the team (notes, problems, who made the job) is left out.
function custJobs_(c, jobs) {
  const n = onePhone_(c.phone);
  return (jobs || oneReadJobs_()).filter(function (j) { return j.cust ? j.cust === c.id : n && onePhone_(j.phone) === n; });
}
function custReadings_(jobs, u, only) {
  return jobs.filter(function (j) { return j.status === 'Completed' && (j.tdsBefore !== '' || j.tdsAfter !== '') && (j.unit ? j.unit === u.id : only); })
    .sort(function (a, b) { return a.finished - b.finished; }).map(function (j) { return { at: j.finished, line: j.tdsBefore, ep: j.tdsAfter, type: j.type }; });
}
/* Filter health goes down evenly over the filter's life. For RO units it also drops when the unit lets through more TDS than it did just after the change. */
function custHealth_(u, readings) {
  const life = Math.max(1, Number(u.months) || CUST_MONTHS), at = u.changed ? +Utilities.parseDate(u.changed, 'Asia/Karachi', 'yyyy-MM-dd') : 0;
  if (!at) return { health: null, due: '', why: '' };
  const end = new Date(at); end.setMonth(end.getMonth() + life);
  let h = 1 - (Date.now() - at) / (+end - at), why = 'time';
  let since = CUST_RO.test(u.p) ? readings.filter(function (r) { return r.ep !== '' && r.at >= at; }) : [];
  const sameDay = since.filter(function (r) { return r.at < at + SALES_DAY; }).length; // the last reading of the change day is the starting point
  if (sameDay > 1) since = since.slice(sameDay - 1);
  if (since.length > 1) {
    const pass = function (r) { return r.line > 0 ? r.ep / r.line : null; }, a = since[0], b = since[since.length - 1], pa = pass(a), pb = pass(b);
    const rise = pa !== null && pb !== null ? (pb - pa) / Math.max(pa, .05) : (b.ep - a.ep) / Math.max(a.ep, 40), w = 1 - Math.max(0, rise) / 1.5;
    if (w < h && w <= .7) { h = w; why = 'tds'; } // small ups and downs are normal
  }
  return { health: Math.round(Math.max(0, Math.min(1, h)) * 100), due: Utilities.formatDate(end, 'Asia/Karachi', 'yyyy-MM-dd'), why: why };
}
function custUnits_(c, jobs) {
  return c.units.map(function (u) {
    const r = custReadings_(jobs, u, c.units.length === 1), h = custHealth_(u, r); let w = '';
    if (u.on) { const x = Utilities.parseDate(u.on, 'Asia/Karachi', 'yyyy-MM-dd'); x.setFullYear(x.getFullYear() + 1); w = Utilities.formatDate(x, 'Asia/Karachi', 'yyyy-MM-dd'); }
    return { id: u.id, p: u.p, on: u.on, changed: u.changed, months: u.months, health: h.health, due: h.due, why: h.why, warranty: w, readings: r.slice(-24) };
  });
}
function custMine_(c) {
  const jobs = custJobs_(c), open = jobs.filter(function (j) { return ['Assigned', 'On the way', 'Started'].indexOf(j.status) >= 0; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
  const next = open[0], ask = jobs.filter(function (j) { return j.status === 'Requested'; })[0];
  return { id: c.id, name: c.name, phone: c.phone, address: c.address, units: custUnits_(c, jobs), kinds: CUST_KINDS,
    next: next ? { type: next.type, date: next.date, time: next.time, tech: next.tech, status: next.status === 'Assigned' ? 'Booked' : next.status === 'Started' ? 'Technician is here' : 'On the way' } : null,
    request: ask ? { at: ask.created, text: ask.instructions } : null,
    visits: jobs.filter(function (j) { return j.status === 'Completed'; }).sort(function (a, b) { return b.finished - a.finished; }).slice(0, 40).map(function (j) { return { at: j.finished, type: j.type, tech: j.tech, line: j.tdsBefore, ep: j.tdsAfter, filters: j.filters }; }) };
}
function custRequest_(c, d) {
  const kind = CUST_KINDS.indexOf(d.kind) >= 0 ? d.kind : 'Other', text = clean_(d.text, 300), lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const all = oneReadJobs_(), mine = custJobs_(c, all);
    if (mine.some(function (j) { return j.status === 'Requested'; })) return { ok: false, error: 'asked' };
    if (mine.filter(function (j) { return j.created > Date.now() - 7 * SALES_DAY && j.by === 'Customer app'; }).length >= 5) return { ok: false, error: 'many' };
    const now = new Date(), type = kind === 'Water test' || kind === 'Repair' ? kind : 'Service', u = c.units.length === 1 ? c.units[0] : c.units.filter(function (x) { return x.id === d.unit; })[0];
    oneWrite_(oneJobSheet_().getLastRow() + 1, { 1: oneNextJob_(all), 2: now, 3: 'Customer app', 4: type, 5: 'Requested', 6: Utilities.parseDate(custToday_(), 'Asia/Karachi', 'yyyy-MM-dd'), 9: c.name, 10: c.phone, 11: c.address, 12: kind + (text ? ': ' + text : ''), 20: 0, 23: '[]', 25: u ? u.p : '', 26: c.id, 27: u ? u.id : '' });
    SpreadsheetApp.flush();
    return { ok: true, me: custMine_(c) };
  } finally { lock.releaseLock(); }
}
// Invoices come from the business dashboard, which answers only to a pass signed with the shared key.
function custDocs_(c) {
  const n = onePhone_(c.phone), key = PropertiesService.getScriptProperties().getProperty('BIZ_KEY');
  if (!n || !key) return [];
  const cache = CacheService.getScriptCache(), k = 'cdocs_' + salesHash_(n), hit = cache.get(k);
  if (hit) return JSON.parse(hit);
  const body = Utilities.base64EncodeWebSafe(JSON.stringify({ k: 'cust', ph: n, e: Date.now() + 120000, n: salesRandom_() }), Utilities.Charset.UTF_8);
  const r = JSON.parse(UrlFetchApp.fetch(CUST_BIZ, { method: 'post', contentType: 'text/plain', payload: JSON.stringify({ action: 'custDocs', pass: body + '.' + salesHex_(Utilities.computeHmacSha256Signature(body, key, Utilities.Charset.UTF_8)) }) }).getContentText());
  if (!r.ok) throw new Error('invoices');
  cache.put(k, JSON.stringify(r.docs), 300);
  return r.docs;
}

/* ---------- the team's side ---------- */
function custPublic_(c, jobs) { return { id: c.id, name: c.name, phone: c.phone, address: c.address, active: c.active, last: c.last, added: c.added, ready: !!c.login, units: custUnits_(c, custJobs_(c, jobs)) }; }
function custList_() { const jobs = oneReadJobs_(); return { ok: true, customers: custRead_().map(function (c) { return custPublic_(c, jobs); }), products: CUST_PRODUCTS }; }
function custSave_(me, d) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const all = custRead_(), s = d.set || {}, add = d.op === 'add', c = add ? { units: [], active: true, login: '', by: me.name } : all.filter(function (x) { return x.id === d.id; })[0], log = [];
    let login = null;
    if (['add', 'save', 'pass', 'on', 'off'].indexOf(d.op) < 0 || !c) return { ok: false, error: c ? 'invalid' : 'gone' };
    if (add || d.op === 'save') {
      const name = clean_(s.name, 80), phone = onePhone_(s.phone);
      if (!name) return { ok: false, error: 'name' };
      if (!phone) return { ok: false, error: 'phone' };
      const same = custByPhone_(all, phone); if (same && same.id !== c.id) return { ok: false, error: 'samephone', id: same.id };
      if (!add && onePhone_(c.phone) !== phone) log.push(['Customer phone', c.phone, '+' + phone]);
      c.name = name; c.phone = '+' + phone; c.address = clean_(s.address, 200);
      const units = Array.isArray(s.units) ? s.units.slice(0, 20) : [];
      if (add && !units.length) return { ok: false, error: 'product' };
      for (let i = 0; i < units.length; i++) {
        const w = units[i] || {}, months = Math.round(Number(w.months)), on = custDate_(w.on), changed = custDate_(w.changed);
        let u = c.units.filter(function (x) { return x.id === w.id; })[0];
        if (!u) {
          if (CUST_PRODUCTS.indexOf(w.p) < 0) return { ok: false, error: 'product' };
          u = custUnit_(all.filter(function (x) { return x.id !== c.id; }).concat([c]), w.p, on || custToday_(), changed || on || custToday_()); c.units.push(u); log.push(['Unit added', '', u.p]);
        } else {
          if (changed && changed !== u.changed) { log.push(['Filters changed on', u.changed, changed]); u.changed = changed; }
          if (on) u.on = on;
        }
        if (months >= 1 && months <= 60 && months !== u.months) { if (w.id) log.push(['Filter life, months', u.months, months]); u.months = months; }
      }
    }
    if (add) { c.id = 'ARZ' + custNext_(all, CUST_FIRST, function (x) { return [x.id]; }); log.push(['Customer added', '', c.id]); }
    if (add || d.op === 'pass') { const pw = custNewPass_(); custSetPass_(c, pw); login = { id: c.id, password: pw, name: c.name, phone: c.phone }; if (!add) log.push(['Customer login', '', 'New password']); }
    if (d.op === 'on' || d.op === 'off') { c.active = d.op === 'on'; log.push(['Customer login', '', c.active ? 'On' : 'Off']); }
    custPut_(c); oneLog_(me, c.name, c.id, log); SpreadsheetApp.flush();
    if (d.op === 'pass') CacheService.getScriptCache().remove('try_' + salesHash_('cust:' + c.id));
    return { ok: true, customer: custPublic_(custRead_().filter(function (x) { return x.id === c.id; })[0]), login: login };
  } finally { lock.releaseLock(); }
}
/* Called when a technician completes a job. An installation makes the customer and the login; the password is in this one answer and nowhere else. */
function custAfter_(me, j) {
  const all = custRead_(), day = custToday_(); let c = custByPhone_(all, j.phone), login = null, u = null;
  if (j.cust) c = all.filter(function (x) { return x.id === j.cust; })[0] || c;
  if (j.type === 'Installation') {
    if (!c) c = { id: 'ARZ' + custNext_(all, CUST_FIRST, function (x) { return [x.id]; }), name: j.name, phone: j.phone, address: j.address, units: [], active: true, login: '', by: me.name };
    u = custUnit_(all.filter(function (x) { return x.id !== c.id; }).concat([c]), j.product, day, day); c.units.push(u);
    if (!c.login) { const pw = custNewPass_(); custSetPass_(c, pw); login = { id: c.id, password: pw, name: c.name, phone: c.phone }; }
    custPut_(c); oneLog_(me, c.name, c.id, [['Installed', '', u.p]]);
  } else if (c) {
    u = c.units.filter(function (x) { return x.id === j.unit; })[0] || (c.units.length === 1 ? c.units[0] : null);
    if (u && j.filters) { oneLog_(me, c.name, c.id, [['Filters changed on', u.changed, day]]); u.changed = day; custPut_(c); }
  }
  if (c) oneWrite_(j.row, { 26: c.id, 27: u ? u.id : '' });
  return login;
}
// Run once from the editor after this file is added.
function custSetup() { custKey_(); oneJobSheet_(); const n = custSheet_().getLastRow() - 1; console.log('READY, customers: ' + n); }
