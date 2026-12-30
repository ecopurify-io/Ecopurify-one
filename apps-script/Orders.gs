// Orders: a confirmed lead goes to a director, he makes the invoice and the sale, the master login approves it against the payment,
// the office completes the customer's details, and a technician gets the job. Kept in the "Orders" tab of this sheet.
const ORD_HEAD = ['Order no', 'Created', 'Sent by', 'Status', 'Lead id', 'Customer', 'Phone', 'Director', 'Director login', 'Invoice', 'Product', 'Total', 'Payment confirmed', 'Approved',
  'Full name', 'CNIC', 'Other phone', 'Address', 'Area', 'City', 'Details', 'Job no', 'Note', 'Updated', 'Details by', 'Office login'];
const ORD = { DIR: 'With director', ARZ: 'Waiting for ARZ', OK: 'Approved', READY: 'Details complete', TECH: 'With technician', DONE: 'Installed', NO: 'Cancelled' };

function ordSheet_() {
  const sh = oneSheet_('Orders', ORD_HEAD, ['A2:A', 'C2:K', 'O2:W', 'Y2:Z']);
  if (sh.getRange(1, 26).getValue() === '') sh.getRange(1, 26).setValue(ORD_HEAD[25]).setFontWeight('bold');
  return sh;
}
function ordOffice_() { // the people a sale can be sent to for the customer's details
  const u = salesUsers_();
  return Object.keys(u).filter(function (k) { const a = oneAccess_(u[k]); return u[k].active && u[k].role !== 'Admin' && a.indexOf('jobs') >= 0 && a.indexOf('sales') < 0; }).map(function (k) { return { user: k, name: u[k].name }; });
}
function ordRead_() {
  const sh = ordSheet_(), n = sh.getLastRow() - 1; if (n < 1) return [];
  const ms = function (v) { return v instanceof Date ? +v : 0; }, t = String;
  return sh.getRange(2, 1, n, ORD_HEAD.length).getValues().map(function (r, i) {
    return { id: t(r[0]), row: i + 2, at: ms(r[1]), by: t(r[2]), status: t(r[3]), lead: t(r[4]), name: t(r[5]), phone: t(r[6]), dir: t(r[7]), user: t(r[8]), inv: t(r[9]), product: t(r[10]),
      total: Number(r[11]) || 0, paid: Number(r[12]) || 0, approved: ms(r[13]), full: t(r[14]), cnic: t(r[15]), alt: t(r[16]), address: t(r[17]), area: t(r[18]), city: t(r[19]), details: t(r[20]), job: t(r[21]), note: t(r[22]), up: ms(r[23]), dby: t(r[24]), office: t(r[25]) };
  }).filter(function (o) { return o.id; });
}
function ordNo_(all) { // the date and four random digits, never used twice
  const d = Utilities.formatDate(new Date(), 'Asia/Karachi', 'yyMMdd'), used = {}; all.forEach(function (o) { used[o.id] = 1; });
  for (let i = 0; i < 500; i++) { const id = 'EP-ORD-' + d + '-' + (1000 + parseInt(salesRandom_().slice(0, 8), 16) % 9000); if (!used[id]) return id; }
  throw new Error('no free order number');
}
function ordDirs_() { // the people a confirmed lead can be sent to
  const u = salesUsers_();
  return Object.keys(u).filter(function (k) { const a = oneAccess_(u[k]); return u[k].active && u[k].role !== 'Admin' && a.indexOf('sales') >= 0 && a.indexOf('docs') >= 0; }).map(function (k) { return { user: k, name: u[k].name }; });
}
function ordAny_(me) { return me.role === 'Admin' || oneCan_(me, 'leads') || oneCan_(me, 'jobs') || oneCan_(me, 'sales') && oneCan_(me, 'docs'); }
function ordMine_(me, o) { return me.role === 'Admin' || oneCan_(me, 'jobs') || oneCan_(me, 'leads') || o.user === me.user; }
function ordPublic_(me, o, jobs) {
  const p = Object.assign({}, o), j = o.job && jobs.filter(function (x) { return x.id === o.job; })[0], boss = me.role === 'Admin' || o.user === me.user;
  delete p.row;
  if (j && o.status === ORD.TECH) { if (j.status === 'Completed') p.status = ORD.DONE; else if (j.status === 'Cancelled') { p.status = ORD.READY; p.job = ''; } else { p.tech = j.tech; p.jobStatus = j.status; p.jobDate = j.date; } }
  if (!boss) { delete p.total; delete p.paid; delete p.inv; delete p.note; } // money, the invoice and notes that may hold a price: only the master login and the director whose order it is
  if (me.role !== 'Admin' && !oneCan_(me, 'jobs')) { p.cnic = p.cnic ? 'saved' : ''; }
  return p;
}
function ordList_(me) {
  const jobs = oneReadJobs_();
  return { ok: true, orders: ordRead_().filter(function (o) { return ordMine_(me, o); }).map(function (o) { return ordPublic_(me, o, jobs); }), dirs: ordDirs_(), office: me.role === 'Admin' ? ordOffice_() : [] };
}
function ordWrite_(row, v) {
  const sh = ordSheet_(); v[24] = new Date();
  Object.keys(v).forEach(function (c) { const cell = sh.getRange(row, Number(c)), x = v[c]; if (x === '') cell.clearContent(); else cell.setValue(typeof x === 'string' ? salesText_(x) : x); if (x instanceof Date) cell.setNumberFormat('dd mmm yyyy hh:mm'); });
}
function ordSave_(me, d) {
  const admin = me.role === 'Admin', no = function (e) { return { ok: false, error: e }; };
  if (d.op === 'assign') { // makes the technician's job; it has a lock of its own
    if (!oneCan_(me, 'jobs')) return no('notallowed');
    const o = ordRead_().filter(function (x) { return x.id === String(d.id); })[0]; if (!o) return no('goneorder');
    if (ordPublic_(me, o, oneReadJobs_()).status !== ORD.READY) return no('step');
    const s = d.set || {}, r = oneJobSave_(me, { set: { type: 'Installation', user: s.user, date: s.date, time: s.time, name: o.full, phone: o.phone, address: [o.address, o.area, o.city].filter(String).join(', '),
      instructions: [o.alt ? 'Other number: ' + o.alt : '', o.product, o.details].filter(String).join('. ').slice(0, 500), product: o.product, lead: o.lead } });
    if (!r.ok) return r;
    ordWrite_(o.row, { 4: ORD.TECH, 22: r.job.id }); SpreadsheetApp.flush();
    return { ok: true, job: r.job, order: ordPublic_(me, ordRead_().filter(function (x) { return x.id === o.id; })[0], oneReadJobs_()) };
  }
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const all = ordRead_(), jobs = oneReadJobs_(); let id = String(d.id || ''), v = {}, name = '', from = '', to = '';
    if (d.op === 'send') {
      if (!oneCan_(me, 'leads')) return no('notallowed');
      const l = salesRead_().filter(function (x) { return x.key === d.lead; })[0], dir = ordDirs_().filter(function (x) { return x.user === d.user; })[0];
      if (!l) return no('gone'); if (!dir) return no('nodir'); if (!onePhone_(l.phone)) return no('phone');
      if (all.some(function (o) { return o.lead === l.key && [ORD.NO].indexOf(o.status) < 0 && ordPublic_(me, o, jobs).status !== ORD.DONE; })) return no('hasorder');
      id = ordNo_(all); name = l.name; to = ORD.DIR + ': ' + dir.name;
      ordSheet_(); const row = ordSheet_().getLastRow() + 1;
      ordWrite_(row, { 1: id, 2: new Date(), 3: me.name, 4: ORD.DIR, 5: l.key, 6: clean_(l.name, 80), 7: '+' + onePhone_(l.phone), 8: dir.name, 9: dir.user, 11: clean_(l.product, 80), 19: clean_(l.area, 80), 20: clean_(l.city, 60), 23: clean_(d.note, 300) });
    } else if (d.op === 'route') { // the master login sends an approved sale straight to the office
      if (!admin) return no('notallowed');
      const s = d.set || {}, key = 'sale:' + String(s.sale || ''), to2 = ordOffice_().filter(function (x) { return x.user === d.user; })[0], dir = ordDirs_().filter(function (x) { return x.name === s.by; })[0];
      if (!/^sale:[\w-]{1,80}$/.test(key) || !clean_(s.name, 80)) return no('invalid'); if (!to2) return no('nooffice');
      const inv = /^EP-[A-Z]+-[\w-]{1,30}$/.test(s.inv || '') ? s.inv : '';
      if (all.some(function (o) { return o.status !== ORD.NO && (o.lead === key || inv && o.inv === inv); })) return no('hasorder');
      id = ordNo_(all); name = clean_(s.name, 80); to = 'Sent to ' + to2.name + ' for details'; ordSheet_();
      ordWrite_(ordSheet_().getLastRow() + 1, { 1: id, 2: new Date(), 3: me.name, 4: ORD.OK, 5: key, 6: name, 7: onePhone_(s.phone) ? '+' + onePhone_(s.phone) : '', 8: dir ? dir.name : clean_(s.by, 60), 9: dir ? dir.user : '', 10: inv, 11: clean_(s.product, 80),
        12: Math.max(0, Number(s.total) || 0), 13: Math.max(0, Number(s.paid) || 0), 14: new Date(), 18: clean_(s.address, 200), 20: clean_(s.city, 60), 26: to2.user });
    } else {
      const o = all.filter(function (x) { return x.id === id && ordMine_(me, x); })[0]; if (!o) return no('goneorder');
      const st = ordPublic_(me, o, jobs).status, own = admin || o.user === me.user; name = o.name; from = st;
      if (d.op === 'sale') { // the sale was sent to the master login for approval
        if (!own) return no('notallowed'); if (st !== ORD.DIR) return no('step'); if (!/^EP-[A-Z]+-[\w-]{1,30}$/.test(d.inv || '')) return no('noinv');
        if (all.some(function (x) { return x.id !== id && x.inv === d.inv && x.status !== ORD.NO; })) return no('usedinv');
        v = { 4: ORD.ARZ, 10: d.inv, 11: clean_(d.product, 80) || o.product, 12: Math.max(0, Number(d.total) || 0), 23: '' };
      } else if (d.op === 'approve') {
        if (!admin) return no('notallowed'); if (st !== ORD.ARZ) return no('step'); if (!(Number(d.paid) > 0)) return no('nopay');
        v = { 4: ORD.OK, 13: Number(d.paid), 14: new Date(), 23: '' };
      } else if (d.op === 'back') {
        if (!admin) return no('notallowed'); if (st !== ORD.ARZ) return no('step');
        v = { 4: ORD.DIR, 10: '', 23: clean_(d.note, 300) || 'Sent back by ' + me.name };
      } else if (d.op === 'details') {
        if (!oneCan_(me, 'jobs')) return no('notallowed'); if (st !== ORD.OK && st !== ORD.READY) return no('step');
        const s = d.set || {}, cn = salesDigits_(s.cnic), ph = onePhone_(s.phone), alt = String(s.alt || '').trim() ? onePhone_(s.alt) : '';
        if (!clean_(s.full, 80)) return no('name'); if (cn.length !== 13) return no('cnic'); if (!ph) return no('phone'); if (String(s.alt || '').trim() && !alt) return no('altphone');
        if (!clean_(s.address, 200)) return no('address'); if (!clean_(s.area, 80)) return no('area'); if (!clean_(s.city, 60)) return no('city');
        v = { 4: ORD.READY, 7: '+' + ph, 15: clean_(s.full, 80), 16: cn.slice(0, 5) + '-' + cn.slice(5, 12) + '-' + cn.slice(12), 17: alt ? '+' + alt : '', 18: clean_(s.address, 200), 19: clean_(s.area, 80), 20: clean_(s.city, 60), 21: clean_(s.details, 400), 22: '', 25: me.name };
      } else if (d.op === 'cancel') {
        if (!own) return no('notallowed'); if ([ORD.TECH, ORD.DONE, ORD.NO].indexOf(st) >= 0) return no('step');
        v = { 4: ORD.NO, 23: clean_(d.note, 300) };
      } else return no('invalid');
      to = v[4]; ordWrite_(o.row, v);
    }
    oneLog_(me, name, id, [['Order', from, to]]); // never the CNIC or an amount
    SpreadsheetApp.flush();
    return { ok: true, order: ordPublic_(me, ordRead_().filter(function (x) { return x.id === id; })[0], jobs) };
  } finally { lock.releaseLock(); }
}
function ordAlerts_(me, since) { // what the phone shows when it is this person's turn
  const out = [], office = oneCan_(me, 'jobs') && !oneCan_(me, 'sales');
  if (!ordAny_(me)) return out;
  ordRead_().forEach(function (o) {
    if (o.up <= since) return;
    if (o.status === ORD.DIR && o.user === me.user) out.push({ at: o.up, text: (o.note && !o.inv && /^Sent back/.test(o.note) ? 'Order sent back: ' : 'New order: ') + o.name, source: 'Job' });
    if (o.status === ORD.OK && office && (!o.office || o.office === me.user)) out.push({ at: o.up, text: 'Order approved, add the details: ' + o.name, source: 'Job' });
  });
  return out;
}
