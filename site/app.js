(async () => {
'use strict';
if (window.top !== window.self) return; // never shown inside someone else's page
const $ = (s, e = document) => e.querySelector(s), app = $('#app');
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = await epVault();
const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = {
  leads: svg('<path d="M4 6h16M4 12h16M4 18h10"/>'), day: svg('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
  rep: svg('<path d="M5 20v-7M12 20V5M19 20v-11"/>'), more: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>'),
  call: svg('<path d="M5 3h4l2 5-2.500 1.500a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/>'),
  chat: svg('<path d="M21 11.500a8.500 8.500 0 0 1-12.600 7.400L3 21l2.100-5.400A8.500 8.500 0 1 1 21 11.500z"/>'),
  ref: svg('<path d="M20 11a8 8 0 1 0-2 6M20 5v6h-6"/>'), back: svg('<path d="m15 5-7 7 7 7"/>'),
  jobs: svg('<path d="M14.500 5.500a4 4 0 0 0-5 5L4 16v4h4l5.500-5.500a4 4 0 0 0 5-5L16 12l-3-1-1-3z"/>'), pin: svg('<path d="M12 21s7-6.500 7-12a7 7 0 0 0-14 0c0 5.500 7 12 7 12z"/><circle cx="12" cy="9" r="2.500"/>'),
  bell: svg('<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>'), biz: svg('<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V4h8v3M3 12h18"/>'), cam: svg('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.500"/>'), done: svg('<path d="m5 12 5 5 9-10"/>'), plus: svg('<path d="M12 5v14M5 12h14"/>'),
  Facebook: svg('<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M16 8h-1.500A2.500 2.500 0 0 0 12 10.500V21M9 13h6"/>'),
  Instagram: svg('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17 7h.01"/>'),
  filt: svg('<path d="M4 6h16M7 12h10M10 18h4"/>'),
  edit: svg('<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>'),
  Website: svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>')
};
const SRC = ['Facebook', 'Instagram', 'Website'], DAY = 864e5, OPEN = ['', 'Not responding', 'Follow-up', 'Interested', 'Survey booked'];
const ERR = {
  wrong: 'Login or password is wrong.', locked: 'Too many wrong tries. Wait 15 minutes and try again.',
  short: 'Use at least 8 characters for the password.', gone: 'This lead is no longer in the sheet. Refresh the list.', invalid: 'That choice is not allowed.', net: 'No connection. Check your internet and try again.',
  failed: 'The sheet did not answer. Try again in a minute.', notallowed: 'You do not have access to this.', exists: 'That username is already used.', username: 'Username needs 3 or more small letters or numbers, no spaces.',
  wrongpass: 'Wrong password. Use your EcoPurify One password.', bizoff: 'Business is not connected yet. Tell the office.', name: 'Enter a name.', full: 'Saved, but the salesperson list in the sheet has room for only 5 names, so this name is not in it.', access: 'Turn on at least one button.', self: 'You cannot switch yourself off.', nouser: 'User not found.', notech: 'Choose a technician.', phone: 'Enter a complete phone number.', done: 'This job is already closed.', product: 'Choose the product.', samephone: 'Another customer already has this phone number.', why: 'Write what the problem is in the notes first.', tds: 'TDS must be a number.',
  goneorder: 'This order was changed or removed. Refresh the list.', step: 'This order has already moved to another step. Refresh the list.', nodir: 'Choose Arham or Zeeshan.', hasorder: 'This customer already has an open order.', nooffice: 'Choose who adds the details.', noinv: 'Choose the invoice number.', usedinv: 'That invoice already belongs to another order.', nopay: 'Type the payment received. No payment, no approval.', cnic: 'CNIC must have 13 numbers.', altphone: 'The other phone number is not complete.', address: 'Type the full address.', area: 'Type the area.', city: 'Type the city.',
  photo: 'That picture could not be used. Try another one.', many: 'A job can have up to 8 photos.', gps: 'The location was not exact enough. Go outside or near a window and try again.', gpsoff: 'Location is off or not allowed. Turn it on for this app in your phone settings, then try again.'
};
let S = store.get('session'), D = store.get('data') || { leads: [], statuses: [], people: [] }, J = store.get('jobs') || { jobs: [], techs: [], types: [] }, K = store.get('cust') || { list: [], products: [] }, kq = '', kf = 'all', O = store.get('orders') || { on: false, list: [], dirs: [] }, of = 'open';
let page = 'leads', tab = 'All', stage = '*', showF = false, q = '', fs = '*', fp = '*', range = 'all', busy = false, openKey = null, stamp = store.get('stamp') || 0, team = null, jf = 'open', jt = '*';
// The buttons the master login can give each person. The servers check them too.
const KEYS = [['leads', 'Leads', 'Customers, status and follow-ups'], ['jobs', 'Jobs', 'Give jobs to technicians and see all jobs'], ['reports', 'Reports', 'Lead numbers, without customer details'], ['myjobs', 'My jobs', 'Works as a technician, sees only own jobs'], ['customers', 'Customers', 'Customer logins, TDS and filter health'],
  ['biz', 'Business dashboard', 'Bank balance, payments, stock and profit'], ['docs', 'Generate Doc', 'Make quotations, invoices and acknowledgments'], ['records', 'Records', 'All documents made'], ['sales', 'Sales', 'See sales and add them for your approval'], ['activity', 'Activity', 'Totals by person and month'], ['petty', 'Petty cash', 'Only their own petty cash'], ['downloads', 'Downloads', 'Catalogs and company profile']];
const BIZK = KEYS.slice(5).map(k => k[0]), PRESET = { Technician: ['myjobs'], Sales: ['leads', 'jobs', 'reports', 'downloads'], Director: KEYS.map(k => k[0]).filter(k => k !== 'myjobs') };
const HKEY = h => ({ documents: 'docs', records: 'records', sales: 'sales', activity: 'activity', petty: 'petty', downloads: 'downloads' }[h] || (/^doc-/.test(h) ? 'docs' : 'biz')), FIRST = { biz: 'overview', docs: 'documents' };
const isAdmin = () => S && S.me.role === 'Admin', can = k => !!S && (isAdmin() ? k !== 'myjobs' : (S.me.access || []).includes(k));
const isTech = () => S && !can('jobs'), boss = () => S && BIZK.some(can);
const group = () => GROUP.filter(([k]) => k === 'leads' || k === 'day' ? can('leads') : k === 'ord' ? O.on && (can('leads') || can('jobs') || can('sales') && can('docs')) : k === 'jobs' ? can('jobs') || can('myjobs') : k === 'cust' ? can('customers') : can('reports'));
const home = () => isAdmin() ? 'biz' : (group()[0] || [boss() ? 'biz' : 'more'])[0];

async function api(action, body = {}) {
  let r;
  try {
    r = await fetch(window.API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ app: 'sales', action, token: S && S.token, ...body }) });
    r = await r.json();
  } catch { return { ok: false, error: 'net' }; }
  if (r.error === 'signin' && S) { signOut(); toast('Please sign in again.'); }
  return r;
}
let fail = false, pics = {}, ordWas = '';
let tt; const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3500); };
const native = window.EcoSales, full = !!(native && native.info); // full: the APK that holds its own pages (4.0 and newer)
function tellPhone() { if (!S || !native) return; native.signedIn(S.token, window.API); native.business && native.business(boss() ? window.BIZ_API : ''); }
function begin(r) { S = { token: r.token, me: r.me }; store.set('session', S); tellPhone(); page = home(); render(); load(true); }
function signOut() { bizEnd(); S = null; D = { leads: [], statuses: [], people: [] }; J = { jobs: [], techs: [], types: [] }; K = { list: [], products: [] }; O = { on: false, list: [], dirs: [] }; askLogin(null); pics = {}; team = openKey = made = edit = null; askedPhone = false; $('#phs') && $('#phs').remove(); askEnd(); stamp = 0;['session', 'data', 'jobs', 'cust', 'orders', 'stamp', 'bizdata'].forEach(k => store.set(k, null)); store.keys().forEach(k => k.indexOf('draft_') === 0 && store.set(k, null)); native && native.signedOut(); render(); }

function newMe(me) { // access may have been changed since the last look
  const was = JSON.stringify([S.me.role, S.me.access]), first = !S.me.access; S.me = me; store.set('session', S);
  if (was === JSON.stringify([me.role, me.access])) return;
  if (!first) { bizEnd(); bizAt = 0; } tellPhone();
}
async function load(show) {
  if (!S || busy) return;
  busy = true; $('#ref') && $('#ref').classList.add('spin');
  const [r, j, k, o] = await Promise.all([can('leads') || can('reports') ? api('leads') : { ok: true, leads: [] }, api('jobs'), can('customers') ? api('customers') : null, can('leads') || can('jobs') || can('sales') && can('docs') ? api('orders') : null]);
  busy = false; $('#ref') && $('#ref').classList.remove('spin');
  if (!S) return;
  if (r.error === 'notallowed' && j.ok) { newMe(j.me); render(); return load(show); } // a button was taken away
  if (!r.ok || !j.ok) { if (show) toast(ERR[r.error || j.error] || ERR.failed); if (show) { fail = true; render(); } return; }
  fail = false;
  newMe(j.me);
  O = o && o.ok ? { on: true, list: o.orders, dirs: o.dirs, office: o.office || [] } : o && o.error === 'net' ? O : { on: false, list: [], dirs: [] }; store.set('orders', O); if (o && o.ok) { setTimeout(flowSync, 0); const w = JSON.stringify([O.list.map(x => [x.id, x.status]), O.office]); if (w !== ordWas) { ordWas = w; if (isAdmin()) setTimeout(bizAgain, 0); } } // off until the sheet's script knows about orders
  const news = [...O.list.filter(x => myTurn(x)).map(x => ({ at: x.up, t: turnText(x) })), ...j.jobs.filter(x => x.status === 'Assigned' && x.user === S.me.user).map(x => ({ at: x.assigned, t: `New job: ${x.type}, ${x.name}` })), ...r.leads.filter(l => l.key).map(l => ({ at: l.at, t: `New lead: ${l.name}` })), ...(can('jobs') ? j.jobs : []).filter(x => x.finished).map(x => ({ at: x.finished, t: `Job completed: ${x.name}` })), ...(can('jobs') ? j.jobs : []).filter(x => x.status === 'Requested').map(x => ({ at: x.created, t: `Service request: ${x.name}` }))];
  const fresh = stamp ? news.filter(n => n.at > stamp) : [];
  D = { leads: r.leads.sort((a, b) => b.at - a.at), statuses: r.statuses || [], people: r.people || [], loaded: Date.now() };
  J = { jobs: j.jobs, techs: j.techs || [], types: j.types || [], products: j.products || [], loaded: Date.now() };
  if (k && k.ok) { K = { list: k.customers, products: k.products, loaded: Date.now() }; store.set('cust', K); }
  stamp = Math.max(stamp, 1, ...news.map(n => n.at)); store.set('session', S); store.set('data', D); store.set('jobs', J); store.set('stamp', stamp);
  native && native.seen(stamp); bizCount(); if (boss()) setTimeout(() => S && boss() && bizOpen(true), 1500);
  setTimeout(phoneSetup, 1200);
  if (fresh.length) toast(fresh.length === 1 ? fresh[0].t : `${fresh.length} new updates`);
  const typing = document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
  if (window.epDrag) stale = true; else if (!openKey && !typing) render();
}

/* ---------- small helpers ---------- */
const today = () => new Date().toLocaleDateString('en-CA');
const plus = n => new Date(Date.now() + n * DAY).toLocaleDateString('en-CA');
const day = s => s ? new Date(s + 'T00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: s.slice(0, 4) === today().slice(0, 4) ? undefined : 'numeric' }) : '';
const when = t => new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true });
const ago = t => { const m = Math.max(0, Math.round((Date.now() - t) / 6e4)); return m < 60 ? `${m} min` : m < 1440 ? `${Math.floor(m / 60)} h` : `${Math.floor(m / 1440)} day${m >= 2880 ? 's' : ''}`; };
const num = p => { let n = String(p).replace(/\D/g, '').replace(/^00/, ''); if (/^0\d{10}$/.test(n)) n = '92' + n.slice(1); return n.length >= 10 && n.length <= 15 ? n : ''; };
const place = l => [/^(yes|no|n\/?a|none)$/i.test(l.area.trim()) ? '' : l.area, l.city].filter(Boolean).filter((v, i, a) => i === 0 || !a[0].toLowerCase().includes(v.toLowerCase())).join(', ');
const src = s => `<span class="src">${I[s]}${s}</span>`;
const opts = (list, v, blank) => [['', blank], ...list.map(x => [x, x]), ...(v && !list.includes(v) ? [[v, v]] : [])].map(([k, t]) => `<option value="${esc(k)}"${k === v ? ' selected' : ''}>${esc(t)}</option>`).join('');
const due = l => l.follow && l.follow <= today() && l.status !== 'Declined' && l.status !== 'Confirmed';

// the way a lead goes: it comes in, someone works on it, the survey is booked, the customer confirms
const STAGE = [['new', 'New', ['']], ['work', 'Working', ['Not responding', 'Follow-up', 'Interested']], ['survey', 'Survey', ['Survey booked']], ['won', 'Confirmed', ['Confirmed']], ['lost', 'Declined', ['Declined']]];
const stageOf = l => (STAGE.find(x => x[2].includes(l.status)) || STAGE[1])[0], STEP = { new: 1, work: 2, survey: 3, won: 4, lost: 0 };
const steps = (l, words) => { const n = STEP[stageOf(l)]; return `<span class="steps${n ? '' : ' no'}${words ? ' words' : ''}" ${words ? '' : 'aria-hidden="true"'}>${['New', 'Working', 'Survey', 'Confirmed'].map((t, i) => `<i class="${i < n ? 'on' : ''}${i === n - 1 ? ' now' : ''}">${words ? t : ''}</i>`).join('')}</span>`; };
function card(l) {
  const n = num(l.phone), sub = [place(l), l.product].filter(Boolean).join(' · '), fresh = !l.status, late = fresh && Date.now() - l.at > 36e5;
  const under = [l.person && esc(l.person), l.follow && `<span class="${due(l) ? 'wait' : ''}">Follow up ${l.follow === today() ? 'today' : day(l.follow)}</span>`, !n && '<span class="wait">Number incomplete</span>'].filter(Boolean).join(' · ');
  return `<article class="lead ld${fresh ? ' new' : ''}" data-k="${esc(l.key)}">
    <button class="open" data-open><span class="row"><span class="nm">${fresh ? '<em class="nw">New</em>' : ''}${esc(l.name || 'No name')}</span><span class="tm${late ? ' wait' : ''}">${fresh ? 'waiting ' + ago(l.at) : ago(l.at) + ' ago'}</span></span>
      <span class="sub ln"><span class="si" role="img" aria-label="${esc(l.source)}">${I[l.source] || ''}</span><span>${esc(sub || 'No area given')}</span></span>${under ? `<span class="sub ln">${under}</span>` : ''}${steps(l)}</button>
    <div class="act"><select class="st" data-s="${esc(l.status)}" data-quick aria-label="Status for ${esc(l.name)}">${opts(D.statuses, l.status, 'Set status')}</select>
    ${n ? `<a href="tel:+${n}" aria-label="Call ${esc(l.name)}">${I.call}</a><a class="wa" href="https://wa.me/${n}" target="_blank" rel="noopener" aria-label="WhatsApp ${esc(l.name)}">${I.chat}</a>` : `<span class="off">${I.call}</span><span class="off">${I.chat}</span>`}</div></article>`;
}
const match = () => D.leads.filter(l => (tab === 'All' || l.source === tab) && (fs === '*' || l.status === fs) && (fp === '*' || l.person === fp) &&
  (!q || [l.name, l.phone, num(l.phone), l.area, l.city, l.brand, l.product, l.notes].join(' ').toLowerCase().includes(q.toLowerCase().replace(/^0(?=3\d)/, ''))));
const flow = () => { const L = match(); return `<div class="flow" role="group" aria-label="Lead stages">${STAGE.map(([k, t]) => { const c = L.filter(l => stageOf(l) === k).length; return `<button data-stage="${k}" class="f-${k}${c && k === 'new' ? ' hot' : ''}" aria-pressed="${stage === k}"><b>${c}</b><span>${t}</span></button>`; }).join('')}</div>`; };

/* ---------- pages ---------- */
const JOPEN = ['Requested', 'Assigned', 'On the way', 'Started', 'Problem'];
const clock = s => { if (!s) return ''; const [h, m] = s.split(':'); return `${h % 12 || 12}:${m} ${h < 12 ? 'am' : 'pm'}`; };
const mapTo = x => x.place ? `https://www.google.com/maps/dir/?api=1&destination=${x.place.lat},${x.place.lng}&travelmode=driving` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([x.address || x.area, x.city || 'Karachi'].filter(Boolean).join(', '))}`;
function jobCard(j) {
  const n = num(j.phone), late = JOPEN.includes(j.status) && j.status !== 'Requested' && j.date < today();
  return `<article class="lead${j.status === 'Assigned' && isTech() ? ' new' : ''}" data-j="${esc(j.id)}"><button class="open" data-job><span class="row"><span class="nm">${esc(j.name)}</span><span class="tag" data-s="${esc(j.status)}">${esc(j.status)}</span></span>
    <span class="sub">${esc(j.type)}${j.address ? ' · ' + esc(j.address) : ''}</span><br><span class="sub"><span class="${late ? 'wait' : ''}">${j.date === today() ? 'Today' : day(j.date)}${j.time ? ', ' + clock(j.time) : ''}${late ? ', overdue' : ''}</span>${isTech() || !j.tech ? '' : ' · ' + esc(j.tech)}</span>${j.status === 'Requested' ? `<br><span class="sub">${esc(j.instructions)}</span>` : ''}</button>
    ${JOPEN.includes(j.status) ? `<div class="big" style="margin:0"><a class="btn" href="tel:+${n}">${I.call}Call</a><a class="btn" href="${esc(mapTo(j))}" target="_blank" rel="noopener">${I.pin}${j.place ? 'Directions' : 'Find area'}</a></div>` : ''}</article>`;
}
const plain = j => j.status !== 'Problem' && j.status !== 'Requested';
const seg = (key, list, v) => `<div class="seg" role="tablist">${list.map(([k, t]) => `<button role="tab" aria-selected="${v === k}" data-${key}="${k}">${t}</button>`).join('')}</div>`;
const P = {
  jobs() {
    const open = J.jobs.filter(j => JOPEN.includes(j.status) && (jt === '*' || j.user === jt)).sort((a, b) => (a.date + (a.time || '24')) < (b.date + (b.time || '24')) ? -1 : 1);
    const done = J.jobs.filter(j => !JOPEN.includes(j.status) && (jt === '*' || j.user === jt)).sort((a, b) => (b.finished || b.created) - (a.finished || a.created)).slice(0, 100);
    const g = (t, x) => x.length ? `<h2 class="gh">${t} (${x.length})</h2><div class="list">${x.map(jobCard).join('')}</div>` : '', T = today();
    const body = jf === 'open' ? g('Requests from customers', open.filter(j => j.status === 'Requested')) + g('Problems', open.filter(j => j.status === 'Problem')) + g('Overdue', open.filter(j => plain(j) && j.date < T)) + g('Today', open.filter(j => plain(j) && j.date === T)) + g('Coming up', open.filter(j => plain(j) && j.date > T)) : done.length ? `<div class="list">${done.map(jobCard).join('')}</div>` : '';
    return `${isTech() ? '' : `<div class="filters two2">${seg('jf', [['open', 'Open'], ['done', 'Finished']], jf)}<select id="jt" aria-label="Filter by technician"><option value="*">All technicians</option>${J.techs.map(x => `<option value="${esc(x.user)}"${jt === x.user ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select></div>`}${isTech() ? seg('jf', [['open', 'Open'], ['done', 'Finished']], jf) : ''}
      ${body || `<div class="empty"><strong>${!J.loaded ? fail ? 'Jobs could not load' : 'Loading jobs…' : jf === 'open' ? 'No open jobs' : 'No finished jobs yet'}</strong>${!J.loaded ? '' : jf !== 'open' ? '' : isTech() ? 'New jobs will show here by themselves.' : 'Open a lead and tap "Give to technician", or tap the Job button at the top.'}</div>`}`;
  },
  leads() {
    const set = [tab !== 'All', fs !== '*', fp !== '*'].filter(Boolean).length;
    return `<div id="flow">${flow()}</div><div class="find"><input id="q" type="search" placeholder="Search name, phone or area" aria-label="Search leads" value="${esc(q)}"><button type="button" data-filt aria-expanded="${showF}" class="${set ? 'on' : ''}">${I.filt}Filter${set ? ` (${set})` : ''}</button></div>
      ${showF ? `<div class="filters lf"><select id="fo" aria-label="Filter by source"><option value="All">All sources</option>${SRC.map(x => `<option${tab === x ? ' selected' : ''}>${x}</option>`).join('')}</select>
      <select id="fs" aria-label="Filter by status"><option value="*">All statuses</option><option value=""${fs === '' ? ' selected' : ''}>New</option>${D.statuses.map(x => `<option${fs === x ? ' selected' : ''}>${x}</option>`).join('')}</select>
      <select id="fp" aria-label="Filter by salesperson"><option value="*">All salespeople</option><option value=""${fp === '' ? ' selected' : ''}>Not assigned</option>${D.people.map(x => `<option${fp === x ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select>${set ? '<button type="button" class="btn" data-clear>Clear filters</button>' : ''}</div>` : ''}<div id="list">${list()}</div>`;
  },
  day() {
    const a = D.leads.filter(l => !l.status), b = D.leads.filter(due).sort((x, y) => x.follow < y.follow ? -1 : 1), c = D.leads.filter(l => l.follow > today() && OPEN.includes(l.status)).sort((x, y) => x.follow < y.follow ? -1 : 1);
    const g = (t, x) => x.length ? `<h2 class="gh">${t} (${x.length})</h2><div class="list">${x.map(card).join('')}</div>` : '';
    return g('Follow-ups due', b) + g('Not contacted yet', a) + g('Coming up', c) || `<div class="empty"><strong>Nothing to do right now</strong>New leads and follow-up dates will show here.</div>`;
  },
  rep() {
    const from = range === 'today' ? new Date().setHours(0, 0, 0, 0) : range === 'week' ? Date.now() - 7 * DAY : 0, L = D.leads.filter(l => l.at >= from), n = L.length;
    const cnt = f => L.filter(f).length, won = l => l.status === 'Survey booked' || l.status === 'Confirmed';
    const rows = (names, get) => names.map(x => { const y = L.filter(l => get(l) === x); return `<tr><td>${esc(x || 'Not assigned')}</td><td>${y.length}</td><td>${y.filter(l => !l.status).length}</td><td>${y.filter(l => l.status === 'Survey booked').length}</td><td>${y.filter(l => l.status === 'Confirmed').length}</td></tr>`; }).join('');
    const tb = (t, r) => `<section class="sec"><h2>${t}</h2><table><thead><tr><th></th><th>Leads</th><th>New</th><th>Survey</th><th>Confirmed</th></tr></thead><tbody>${r}</tbody></table></section>`;
    return `<div class="filters" style="grid-template-columns:1fr"><select id="range" aria-label="Period">${[['all', 'All leads'], ['week', 'Last 7 days'], ['today', 'Today']].map(([k, t]) => `<option value="${k}"${k === range ? ' selected' : ''}>${t}</option>`).join('')}</select></div>
      <div class="nums"><div><b>${n}</b><span>Leads</span></div><div><b>${cnt(l => !l.status)}</b><span>Not contacted</span></div><div><b>${cnt(won)}</b><span>Surveys and confirmed</span></div></div>
      <section class="sec"><h2>By status</h2>${['', ...D.statuses].map(s => { const c = cnt(l => l.status === s); return `<div class="br"><span>${s || 'New'}</span><div><u style="width:${n ? c / n * 100 : 0}%"></u></div><b>${c}</b></div>`; }).join('')}</section>
      <div class="two">${tb('By source', rows(SRC, l => l.source))}${tb('By salesperson', rows([...D.people, ''], l => l.person))}</div>`;
  },
  more() {
    const me = S.me;
    return `<section class="sec"><h2>${esc(me.name)}</h2><p class="sub">Signed in as ${esc(me.user)}${isAdmin() ? ', master access' : ''}</p></section>${updRow()}${phoneCard()}${isAdmin() ? people() : ''}
      <p class="sub" style="text-align:center">EcoPurify One${full ? ' ' + esc(info().name) : ''}, pages ${window.APP_VERSION}<br>© 2026 All rights reserved by EcoPurify.<br>Powered by ARZ</p>`;
  }
};
/* ---------- people: only the master login sees this ---------- */
let edit = null, made = null; // the person being changed; the login just made
const swt = (k, on) => { const [, t, d] = KEYS.find(x => x[0] === k); return `<button type="button" class="sw" role="switch" aria-checked="${on}" data-acc="${k}"><span><b>${t}</b><small>${d}</small></span><i></i></button>`; };
const switches = a => `<div class="presets"><span class="sub">Quick choice</span>${Object.keys(PRESET).map(p => `<button type="button" data-preset="${p}">${p}</button>`).join('')}</div>
  <div class="sws"><h3>Leads and jobs</h3>${KEYS.slice(0, 5).map(k => swt(k[0], a.includes(k[0]))).join('')}</div><div class="sws"><h3>Business</h3>${KEYS.slice(5).map(k => swt(k[0], a.includes(k[0]))).join('')}</div>`;
const passBox = id => `<div class="pw"><input class="f" id="${id}" type="text" autocapitalize="none" autocomplete="off" spellcheck="false" placeholder="8 or more characters"><button type="button" class="btn" data-make="${id}">Make one</button></div>`;
function people() {
  const row = u => {
    const open = edit === u.user, mine = u.user === S.me.user, acc = u.admin ? 'Master access, every button' : u.access.map(k => KEYS.find(x => x[0] === k)[1]).join(', ');
    return `<div class="user${open ? ' open' : ''}" data-u="${esc(u.user)}"><button type="button" class="uh" data-edit aria-expanded="${open}"><span><b>${esc(u.name)}</b> <span class="sub">${esc(u.user)}</span><br><span class="sub">${esc(acc)}</span><br><span class="sub">${!u.active ? '<span class="wait">Switched off</span>' : u.last ? 'Last sign-in ' + when(u.last) : 'Has not signed in yet'}</span></span>${I.edit}</button>
      ${open ? `<form class="ue" data-save><label class="l" for="en">Name</label><input class="f" id="en" value="${esc(u.name)}" autocomplete="off">${u.admin ? '' : switches(u.access)}<button class="btn go w">Save changes</button></form>
        <form class="ue" data-pass><label class="l" for="ep2">New password for ${esc(u.name)}</label>${passBox('ep2')}<button class="btn w">Change password</button></form>${mine ? '' : `<button type="button" class="btn w${u.active ? ' red' : ''}" data-t="${u.active ? 'off' : 'on'}">${u.active ? 'Switch off this login' : 'Switch on this login'}</button>`}` : ''}</div>`;
  };
  return `${made ? `<section class="sec made"><h2>${made.new ? 'Login ready' : 'Password changed'}</h2><dl><dt>Name</dt><dd>${esc(made.name)}</dd><dt>Username</dt><dd>${esc(made.user)}</dd><dt>Password</dt><dd>${esc(made.password)}</dd></dl><p class="sub">Send this to ${esc(made.name)} now. The password is not shown again.</p><button class="btn go w" data-copy>Copy login and app link</button></section>` : ''}
    <section class="sec"><h2>People</h2>${team ? team.map(row).join('') : '<p class="sub">Loading…</p>'}</section>
    <section class="sec"><h2>Add a person</h2><form id="add"><label class="l" for="an">Name</label><input class="f" id="an" autocomplete="off"><label class="l" for="au">Username</label><input class="f" id="au" autocapitalize="none" autocomplete="off" spellcheck="false"><p class="sub">For Arham use the username <b>arham</b>, and for Zeeshan use <b>zeeshan</b>, so their earlier sales and petty cash stay with them.</p><label class="l" for="ap">Password</label>${passBox('ap')}
      <p class="l">What can they open?</p>${switches([])}<button class="btn go w">Create login</button></form></section>`;
}
const picked = f => [...f.querySelectorAll('[data-acc][aria-checked=true]')].map(b => b.dataset.acc);

/* ---------- new APK versions ---------- */
const OLDAPK = native && !full ? { name: '4.0', notes: 'Pages open faster and work from the phone itself. Your login and data stay.', old: 1 } : null;
const info = () => { try { return full ? JSON.parse(native.info()) : {}; } catch { return {}; } };
const newApk = () => OLDAPK || info().update || null;
function updRow() {
  if (!native) return ''; const u = newApk(), i = info();
  return `<section class="sec" id="upr"><h2>App version</h2><div class="pr"><span><b>${u ? 'Version ' + esc(u.name) + ' is ready' : 'Version ' + esc(i.name || '')}</b><small>${u ? esc(u.notes || '') : 'You have the newest version.'}</small></span>${u ? '<button type="button" class="btn go" data-upd>Update</button>' : '<button type="button" class="btn" data-updcheck>Check</button>'}</div></section>`;
}
function updShow() { // once a day until it is installed
  const u = newApk(); if (!u || !S || $('.sheet') || store.get('updlater') === u.name + today()) return;
  const el = document.createElement('div'); el.className = 'sheet low'; el.id = 'upd'; el.innerHTML = `<div class="pbox" role="dialog" aria-modal="true" aria-label="New app version"><h2>EcoPurify One ${esc(u.name)} is ready</h2><p class="sub" id="updt">${esc(u.notes || '')}</p><button type="button" class="btn go w" data-upd>Update now</button><button type="button" class="link" data-updno>Later</button></div>`;
  document.body.append(el);
}
window.epApk = (m, done) => { const t = $('#updt'); if (t) t.textContent = m; else if (m) toast(m); document.querySelectorAll('[data-upd]').forEach(b => { b.disabled = !done; }); if (page === 'more' && done && $('#upr')) $('#upr').outerHTML = updRow(); if (!m) updShow(); };
document.addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  if ('updno' in t.dataset) { const u = newApk(); store.set('updlater', u ? u.name + today() : null); $('#upd').remove(); }
  else if ('updcheck' in t.dataset) { t.disabled = true; toast('Checking…'); native.check(); }
  else if ('upd' in t.dataset) { const u = newApk(); if (!u) return; if (u.old) { location.href = 'EcoPurify-One.apk'; return; } t.disabled = true; native.update(); }
});

/* ---------- this phone: alerts, location and fingerprint ---------- */
const lockNow = () => native && native.lockState ? native.lockState() : 'no', geoOk = () => store.get('geo') === 1, phoneReady = () => !native || (geoOk() && (lockNow() === 'on' || lockNow() === 'no'));
function phoneRows() {
  const l = lockNow(), row = (t, d, on, b) => `<div class="pr"><span><b>${t}</b><small>${d}</small></span>${on ? '<em>On</em>' : b}</div>`;
  return row('Notifications', 'New leads, jobs and approvals. The phone asks the first time the app opens. If you refused, turn them on in the phone settings under Apps, EcoPurify One.', false, '')
    + row('Location', geoBad ? '<span class="wait">Location is blocked. Allow it in the phone settings under Apps, EcoPurify One, Permissions.</span>' : 'Saves where a customer is, only when you tap a location button.', geoOk(), '<button type="button" class="btn go" data-geo>Allow</button>')
    + (l === 'no' ? '' : row('Fingerprint or face', l === 'none' ? "First set a screen lock with fingerprint or face in the phone settings, then come back here." : 'The app asks for it each time you open it.', l === 'on', l === 'none' ? '' : '<button type="button" class="btn go" data-lock="1">Turn on</button>'));
}
let geoBad = false, askedPhone = false;
const phoneCard = () => native ? `<section class="sec" id="ph"><h2>This phone</h2>${phoneRows()}${lockNow() === 'on' ? '<button type="button" class="link" data-lock="0">Turn off fingerprint or face</button>' : ''}</section>` : '';
function phoneSetup() { // shown when the app opens until location and fingerprint are on
  if (!S || !native || askedPhone || phoneReady() || openKey || $('.sheet')) return; askedPhone = true;
  const el = document.createElement('div'); el.className = 'sheet mid'; el.id = 'phs'; el.innerHTML = `<div class="pbox" role="dialog" aria-modal="true" aria-labelledby="pht"><h2 id="pht">Set up this phone</h2><div id="phr">${phoneRows()}</div><button type="button" class="link" data-later>Not now</button></div>`;
  document.body.append(el);
}
function phonePaint() { if ($('#phr')) { $('#phr').innerHTML = phoneRows(); if (phoneReady()) { $('#phs').remove(); toast('This phone is ready'); } } if (page === 'more' && $('#ph')) $('#ph').outerHTML = phoneCard(); }
document.addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.lock) native.lockSet(t.dataset.lock === '1');
  else if ('later' in t.dataset) $('#phs').remove();
  else if ('geo' in t.dataset) { t.disabled = true; navigator.geolocation.getCurrentPosition(() => { store.set('geo', 1); geoBad = false; phonePaint(); }, x => { if (x.code === 1) geoBad = true; else { store.set('geo', 1); geoBad = false; } phonePaint(); }, { enableHighAccuracy: false, timeout: 20000, maximumAge: 600000 }); }
});
function list() {
  const L = match().filter(l => stage === '*' || stageOf(l) === stage);
  const g = (t, x, c = '') => x.length ? `<h2 class="gh ${c}">${t}<b>${x.length}</b></h2><div class="list">${x.map(card).join('')}</div>` : '';
  if (L.length) { // new leads always come first, the newest at the top
    const isNew = L.filter(l => !l.status), call = L.filter(l => l.status && due(l)).sort((a, b) => a.follow < b.follow ? -1 : 1), of = k => L.filter(l => l.status && !due(l) && stageOf(l) === k);
    return g('New leads', isNew, 'isnew') + g('Follow up now', call, 'late') + g('Working', of('work')) + g('Survey booked', of('survey')) + g('Confirmed', of('won')) + g('Declined', of('lost'));
  }
  if (!D.loaded) return `<div class="empty"><strong>${fail ? 'Leads could not load' : 'Loading leads…'}</strong>${fail ? 'Tap the refresh button to try again.' : ''}</div>`;
  return `<div class="empty"><strong>No leads here</strong>${D.leads.length ? stage !== '*' ? 'Tap the same box again to see all leads.' : 'Clear the search or the filters.' : 'New leads will show up by themselves.'}</div>`;
}
const relist = () => { $('#list').innerHTML = list(); $('#flow').innerHTML = flow(); };
function render() {
  if (!S) return login();
  if (page !== 'more' && !(page === 'biz' ? boss() : group().some(g => g[0] === page))) page = home();
  const inBiz = page === 'biz'; bizShow(inBiz); document.body.classList.toggle('inbiz', inBiz);
  const n = document.createElement('div'); n.innerHTML = `${shell()}${inBiz ? '' : `${strip()}<main class="page">${P[page]()}</main>`}`; tidyMenu(n);
  const top = $('#app > .top'); if (!top) { app.innerHTML = ''; app.append(...n.childNodes); center(true); return; }
  // the top bar and the row of buttons stay where they are; only what is different changes
  morph(top, $('.top', n)); const a = $('#app > .strip'), b = $('.strip', n), m = $('#app > main.page'), w = $('main.page', n);
  if (a && b) { morph(a, b); center(); } else { if (a) a.remove(); if (b) { top.after(b); center(true); } }
  if (m) w ? m.replaceWith(w) : m.remove(); else if (w) app.append(w);
}
function morph(a, b) {
  if (a.isEqualNode(b)) return;
  if (a.nodeType !== 1 || a.nodeName !== b.nodeName || a.childNodes.length !== b.childNodes.length || a.nodeName === 'svg') return a.replaceWith(b.cloneNode(true));
  for (const x of [...a.attributes]) if (!b.hasAttribute(x.name)) a.removeAttribute(x.name);
  for (const x of b.attributes) if (a.getAttribute(x.name) !== x.value) a.setAttribute(x.name, x.value);
  const p = [...a.childNodes], q = [...b.childNodes]; p.forEach((c, i) => morph(c, q[i]));
}
let mid = null;
function center(now, p = page) { const s = $('#app > .strip'); if (!s) { mid = null; return; } if (p === mid && !now) return; mid = p; const o = $(`[data-page="${p}"]`, s); if (o) s.scrollTo({ left: o.offsetLeft - s.clientWidth / 2 + o.clientWidth / 2, behavior: now ? 'auto' : 'smooth' }); }

/* ---------- one header and one menu for everything ---------- */
const GROUP = [['leads', 'Leads'], ['day', 'To do'], ['ord', 'Orders'], ['jobs', 'Jobs'], ['cust', 'Customers'], ['rep', 'Reports']], TITLE = { ord: 'Orders', cust: 'Customers', leads: 'Leads', day: 'To do', jobs: 'Jobs', rep: 'Reports', more: 'Account' };
const FULL = '<a href="#overview" id="tBiz">Business</a><a href="#documents">Generate Doc</a><a href="#records">Records</a><a href="#sales">Sales</a><a href="#activity">Activity</a><a href="#petty">Petty cash</a><a href="#downloads">Downloads</a>';
let BZ = store.get('bizmenu') || {}, menuOpen = false;
const newLeads = () => can('leads') ? D.leads.filter(l => !l.status).length : 0; // new: nobody has set a status yet
const num2 = () => ({ leads: newLeads(), day: can('leads') ? D.leads.filter(l => !l.status || due(l)).length : 0, ord: O.on ? O.list.filter(myTurn).length : 0, jobs: J.jobs.filter(j => j.status === 'Assigned' && j.user === S.me.user || can('jobs') && (j.status === 'Problem' || j.status === 'Requested')).length, cust: can('customers') ? K.list.filter(c => c.active && c.units.some(u => u.health !== null && u.health <= 10)).length : 0 });
function shell() {
  const c = num2(), all = c.day + (c.ord || 0) + c.jobs + c.cust + (boss() ? bizN : 0), bz = page === 'biz', G = group(), inG = G.some(g => g[0] === page), jt = isTech() ? 'My jobs' : 'Jobs';
  const nb = c.leads ? `<b class="nb">${c.leads} new</b>` : '', item = (k, t, n) => `<button data-page="${k}"${page === k ? ' class="on" aria-current="page"' : ''}>${t}${k === 'leads' ? nb : n ? ` (${n})` : ''}</button>`;
  const leads = `${can('leads') ? `<button data-page="leads" id="tLead" class="${inG ? 'on' : ''}${c.leads ? ' has' : ''}">Leads${nb}</button>${inG ? `<div class="subs">${G.map(([k, t]) => item(k, k === 'leads' ? 'All leads' : k === 'jobs' ? jt : t, c[k])).join('')}</div>` : ''}` : G.map(([k, t]) => item(k, k === 'jobs' ? jt : t, c[k])).join('')}`, bizs = `${boss() ? `<div id="tabs">${BZ.html || FULL}</div>` : ''}`; // the master login has Business first
  return `<header class="top"><div class="bar"><button id="mb" aria-expanded="${menuOpen}" aria-controls="menu" aria-label="Menu"><i></i><span id="mt">${esc(bz ? BZ.title || 'Business' : page === 'jobs' ? jt : TITLE[page])}</span>${all ? `<b>${all}</b>` : ''}</button>
      <img src="logo.png" alt="EcoPurify"><span class="a">${isAdmin() || can('sales') || can('petty') || can('docs') ? `<button id="bell" class="${bizN ? 'hot' : ''}" data-do="bell" aria-label="${bizN ? bizN + ' waiting for approval' : 'Approvals'}">${I.bell}${bizN ? `<b>${bizN}</b>` : ''}</button>` : ''}${bz ? `${BZ.sale && can('sales') ? '<button class="p" data-do="sale"><s>Add </s>sale</button>' : ''}${BZ.pay ? '<button data-do="pay"><s>Add </s>payment</button>' : ''}` : `${page === 'jobs' && !isTech() ? '<button class="p" data-newjob><s>New </s>job</button>' : ''}<button class="${busy ? 'spin' : ''}" id="ref" aria-label="Refresh">${I.ref}</button>`}</span></div>
    <nav id="menu" aria-label="Pages"${menuOpen ? ' class="open"' : ''}><p id="who">${esc(S.me.name)}${isAdmin() ? ', master access' : ''}</p>
      <div id="lslot">${leads}</div>${bizs}${item('more', isAdmin() ? 'People and access' : 'Account')}<button id="out">Log out</button></nav></header>`;
}
function tidyMenu(root = document) { // outside Business nothing there is marked; the document types show only while making a document
  const t = $('#tabs', root); if (!t) return;
  t.querySelectorAll('a').forEach(a => { const h = a.getAttribute('href').slice(1); if (h === 'lock' || !can(HKEY(h))) a.remove(); });
  if (page !== 'biz') t.querySelectorAll('.on,.son').forEach(e => e.classList.remove('on', 'son'));
  const sub = $('#sub', t), tb = $('#tBiz', t), ls = $('#lslot', root); if (tb && ls && !t.contains(ls)) (sub || tb).after(ls); // Leads sits right below Business
  const ds = $('#dsub', t), g = $('a[href="#documents"]', t);
  if (page !== 'biz' && sub) sub.hidden = true;
  if (ds) ds.hidden = !(page === 'biz' && g && g.classList.contains('on'));
}
function repaint() { const h = $('.top'); if (!h || !S) return; const t = $('#menu').scrollTop; const n = document.createElement('div'); n.innerHTML = shell(); tidyMenu(n); morph(h, $('.top', n)); $('#menu').scrollTop = t; }
function openMenu(o) { menuOpen = o; const m = $('#menu'), b = $('#mb'); if (m) { m.classList.toggle('open', o); b.setAttribute('aria-expanded', o); } }
function strip() { const G = group(), c = num2(); if (G.length < 2 || page === 'more') return ''; return `<div class="strip" role="navigation" aria-label="Leads pages">${G.map(([k, t]) => `<button data-page="${k}"${page === k ? ' class="on" aria-current="page"' : ''}>${k === 'jobs' && isTech() ? 'My jobs' : t}${c[k] ? `<b${k === 'leads' ? ' class="nw"' : ''}>${c[k]}${k === 'leads' ? ' new' : ''}</b>` : ''}</button>`).join('')}</div>`; }
function go(p) { openMenu(false); if (p !== 'more') { made = edit = null; } if (p !== page) { page = p; try { history.pushState({ p }, ''); } catch {} } render(); scrollTo(0, 0); if (p === 'more' && isAdmin()) getTeam(); }
document.addEventListener('click', e => { if (menuOpen && !e.target.closest('#menu') && !e.target.closest('#mb')) openMenu(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && menuOpen) { openMenu(false); $('#mb').focus(); } });
// swipes follow the finger: between the Leads pages, and to the right to close an open lead or job
const G2 = d => { const G = group(); return G[G.findIndex(g => g[0] === page) + d]; };
let peek = null, stale = false; const unpeek = () => { if (peek) { peek.remove(); peek = null; } };
epSwipe(document, {
  on: t => S && !menuOpen && !$('#ask') && !$('#lgn') && (openKey ? !!t.closest('.panel') : group().some(g => g[0] === page) && !!t.closest('main.page')),
  has: d => openKey ? d < 0 : !!G2(d), el: () => openKey ? $('.panel') : $('#app > main.page'),
  begin(d) { unpeek(); if (openKey || !d) return; const was = page, k = G2(d)[0]; page = k; peek = document.createElement('div'); peek.className = 'peek'; peek.style.top = ($('#app > .strip') || $('.top')).getBoundingClientRect().bottom + 'px'; peek.innerHTML = `<main class="page">${P[k]()}</main>`; peek.dataset.d = d; page = was; peek.querySelectorAll('[id]').forEach(e => e.removeAttribute('id')); peek.style.transform = `translate3d(${d * innerWidth}px,0,0)`; app.append(peek); },
  move(x, W) { if (peek) peek.style.transform = `translate3d(${x + peek.dataset.d * W}px,0,0)`; },
  go(d) { if (openKey) { const p = $('#lead'); if (p) p.style.visibility = 'hidden'; history.back(); return; } go(G2(d)[0]); },
  commit(d) { if (openKey) return; const k = G2(d)[0]; document.querySelectorAll('#app > .strip button').forEach(b => { b.classList.toggle('on', b.dataset.page === k); }); center(false, k); },
  after() { unpeek(); if (stale) { stale = false; if (!openKey) render(); } }
});

function login(msg = '', u = '') {
  bizBox.classList.add('off'); document.body.classList.remove('inbiz');
  app.innerHTML = `<div class="login"><form id="login"><img src="logo.png" alt="EcoPurify">
    <label class="l" for="lu">Login</label><input class="f" id="lu" autocapitalize="none" autocomplete="username" value="${esc(u)}" required>
    <label class="l" for="lp">Password</label><input class="f" id="lp" type="password" autocomplete="current-password" required>
    <p class="err" role="alert">${esc(msg)}</p><button class="btn go w">Sign in</button></form></div>`;
  window.epWater && epWater($('.login'));
  $('#login').onsubmit = async e => {
    e.preventDefault();
    const b = $('.btn.go'), user = $('#lu').value, password = $('#lp').value; b.disabled = true; b.textContent = 'Please wait…';
    const r = await api('login', { user, password });
    r.ok ? begin(r) : login(ERR[r.error] || ERR.failed, user);
  };
}

/* ---------- business dashboard, inside the app ---------- */
let bizN = 0, bizAt = 0, bizT = 0;
const bizBox = $('#biz'), bizMsg = $('#bizmsg');
let bizReady = false, bizFail = false, bizWant = null;
function bizShow(on) {
  bizBox.classList.toggle('off', !on); if (on) bizOpen();
}
function bizOpen(quiet) {
  let f = $('iframe', bizBox);
  if (!f) { f = document.createElement('iframe'); f.title = 'Business'; f.src = 'business/#' + (bizWant && bizWant[0] === '#' && can(HKEY(bizWant.slice(1))) ? bizWant.slice(1) : window.epOneHost.first()); f.allow = 'clipboard-write'; bizBox.append(f); window.epOneHost.state('load'); }
  else if (quiet) return;
  else if (bizFail) { const w = f.contentWindow; if (w && w.epOneStart) w.epOneStart(); else { f.remove(); bizFail = false; bizOpen(); } }
  else setTimeout(() => { try { f.contentWindow.epRefresh && f.contentWindow.epRefresh(); } catch {} }, 0);
}
function bizEnd() { clearTimeout(bizT); const f = $('iframe', bizBox); if (f) { try { f.contentWindow.epOneOut(); } catch {} f.remove(); } bizBox.classList.add('off'); bizN = bizAt = 0; bizReady = bizFail = false; bizWant = null; BZ = {}; $('#bizold').hidden = true; store.set('bizmenu', null); store.set('bizdata', null); menuOpen = false; try { sessionStorage.removeItem('ep-one-token'); } catch {} }
async function bizCount(now) { // how many approvals are waiting, shown on the Business tab
  if (!boss() || !now && (page === 'biz' || Date.now() - bizAt < 300000)) return;
  bizAt = Date.now();
  const p = await api('biz'); if (!p.ok) return;
  try { const r = await (await fetch(window.BIZ_API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'oneAlerts', pass: p.pass }) })).json(); if (r.ok) bizBadge(r.items.length); } catch {}
}
function bizBadge(n) { if (n === bizN) return; bizN = n; repaint(); }
/* what: a page in the dashboard's menu (#records) or a button in its header (bell, sale, pay) */
function goBiz(what) { bizWant = what; if (page !== 'biz') go('biz'); else openMenu(false); bizDo(); }
function bizDo() {
  if (!bizReady || !bizWant) return;
  const d = $('iframe', bizBox).contentWindow.document, w = bizWant; bizWant = null;
  const el = d.querySelector(w[0] === '#' ? `#tabs a[href="${w}"]` : { bell: '#bell', sale: '#bSale', pay: '#bPay' }[w]); if (el) el.click();
}
window.epOneHost = {
  can: h => can(HKEY(h)), first: () => { const k = BIZK.find(can); return FIRST[k] || k; }, has: can,
  async pass() { const r = await api('biz'); if (!r.ok && r.error !== 'net') store.set('bizdata', null); return r.ok ? r : { ok: false, net: r.error === 'net', message: ERR[r.error] || ERR.failed }; },
  // the APK keeps the last figures, encrypted, so Business opens at once while the newest are fetched
  keep(o) { if (S && full) store.set('bizdata', { u: S.me.user, at: Date.now(), ...o }); }, cached() { const c = S && full && store.get('bizdata'); return c && c.u === S.me.user && c.docs && c.user ? { docs: c.docs, members: c.members, key: c.key, user: c.user } : null; },
  old(on) { const b = $('#bizold'), c = store.get('bizdata'); b.hidden = !on; if (on) b.textContent = 'No internet. These figures are from ' + (c ? when(c.at) : 'earlier') + '.'; },
  state(s, m) { clearTimeout(bizT); if (s === 'load') bizT = setTimeout(() => window.epOneHost.state('fail', native ? 'Business is taking too long. Check your internet. If it still does not open, update "Android System WebView" and "Chrome" in Play Store.' : 'Business is taking too long. Check your internet and try again.'), 45000);
    bizReady = s === 'ready'; bizFail = s === 'fail'; if (bizReady) setTimeout(bizDo, 0);
    bizMsg.hidden = s === 'ready'; bizMsg.innerHTML = s === 'fail' ? `<p>${esc(m)}</p><button class="btn go">Try again</button>` : '<p>Opening Business…</p>'; const b = $('button', bizMsg); if (b) b.onclick = () => { const f = $('iframe', bizBox); if (f && f.contentWindow.epOneStart) f.contentWindow.epOneStart(); else { f && f.remove(); bizShow(true); } }; },
  shown: () => page === 'biz' && !document.hidden,
  count: n => bizBadge(n),
  menu(o) { const j = JSON.stringify(o); if (!S || j === JSON.stringify(BZ)) return; BZ = o; store.set('bizmenu', o); repaint(); },
  // the Sales page asks where a sale is now, and opens the panel
  routed(id, inv) { if (!O.on || !isAdmin()) return null; const o = ordSale(id, inv); return o ? { st: o.status, t: ({ Approved: 'With ' + offName(o) + ' for details', 'Details complete': offName(o) + ' is choosing a technician', 'With technician': 'With ' + (o.tech || 'technician') })[o.status] || o.status } : { t: '', to: (O.office || []).length === 1 ? O.office[0].name : '' }; },
  route(s) { const o = ordSale(s.sale, s.inv); o ? openOrd(o.id) : routeSale(s); },
  flow(L) { flowB = L.map(b => ({ ...b, phone: num(b.phone || '') })); flowSync(); },
  tap() { if (menuOpen) openMenu(false); },
  account() { go('more'); },
  app: native && native.save ? {
    permission: () => 'granted', askPermission() {}, notify() {}, session() {}, bioState: () => 'unavailable', bioSet() {}, toast,
    getSeen: me => store.get('bizseen_' + me), setSeen(me, j) { store.set('bizseen_' + me, j); try { native.bizSeen(JSON.stringify(Object.entries(JSON.parse(j)).map(([k, v]) => k + ':' + v))); } catch {} },
    save: (n, t, b) => native.save(String(n), String(t), String(b))
  } : null
};
window.epLockDone = phonePaint;

/* ---------- after a call or WhatsApp: how did it go? One tap updates the lead ---------- */
const askEnd = () => { const e = $('#ask'); if (e) e.remove(); };
function askResult(k) {
  const l = find(k); if (!l || !can('leads')) return; askEnd();
  let pick = ''; const el = document.createElement('div'); el.className = 'sheet low'; el.id = 'ask'; document.body.append(el);
  const paint = () => { el.innerHTML = `<div class="pbox" role="dialog" aria-modal="true" aria-label="Result of the call"><h2>${pick ? 'When to try again?' : 'How did it go with ' + esc(l.name || 'this lead') + '?'}</h2><div class="res">${pick ? [['0', 'Later today'], ['1', 'Tomorrow'], ['3', 'In 3 days'], ['7', 'In a week']].map(([d, t]) => `<button type="button" data-day="${d}">${t}</button>`).join('') : D.statuses.map(x => `<button type="button" class="st" data-s="${esc(x)}">${esc(x)}</button>`).join('')}</div><button type="button" class="link" data-no>${pick ? 'Save without a date' : 'Not now'}</button></div>`; };
  const done = async set => {
    askEnd(); const r = await save(find(k) || l, set); if (!r.ok) return;
    toast(`${l.name}: ${set.status}, saved`);
    if (set.status === 'Survey booked' && num(l.phone) && !jobsOf(l).some(j => JOPEN.includes(j.status))) { if (!openKey) render(); return jobForm({ lead: r.lead, booked: true, date: r.lead.follow }); }
    if (set.status === 'Confirmed' && canSend(l)) { if (!openKey) render(); return sendOrd(l); }
    openKey === k ? openLead(k) : openKey || render();
  };
  el.onclick = e => {
    const b = e.target.closest('button'); if (e.target === el) return askEnd(); if (!b) return;
    if (b.dataset.s) { if (b.dataset.s === 'Not responding' || b.dataset.s === 'Follow-up') { pick = b.dataset.s; return paint(); } return done({ status: b.dataset.s }); }
    if (b.dataset.day) return done({ status: pick, follow: plus(+b.dataset.day) });
    pick ? done({ status: pick }) : askEnd();
  };
  paint();
}
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="tel:"],a[href^="https://wa.me/"]'); if (!a || !S) return;
  const c = a.closest('.ld'), k = c ? c.dataset.k : openKey && find(openKey) && a.closest('.panel') ? openKey : '';
  if (k) setTimeout(() => askResult(k), 700); // it waits here until the person comes back from the call
});

/* ---------- one lead ---------- */
const find = k => D.leads.find(l => l.key === k);
const put = l => { D.leads = D.leads.map(x => x.key === l.key ? l : x); store.set('data', D); };
async function save(l, set) {
  const was = {}; for (const f in set) was[f] = l[f];
  if (set.status && !l.person && !('person' in set) && D.people.includes(S.me.name)) { set.person = S.me.name; was.person = ''; }
  const r = await api('save', { key: l.key, set, was });
  if (r.lead) put({ ...r.lead, place: l.place });
  if (!r.ok) toast(r.error === 'changed' ? 'Someone else just changed this lead. Check it and try again.' : ERR[r.error] || ERR.failed);
  return r;
}
const digits = p => num(p) || '-', jobsOf = l => J.jobs.filter(j => j.status !== 'Cancelled' && (j.lead === l.key || digits(j.phone) === num(l.phone))).sort((a, b) => b.created - a.created);
function openLead(k) {
  const l = find(k); if (!l) return;
  const was = !!openKey; closeLead(true); openKey = k; if (!history.state || !history.state.lead) history.pushState({ lead: 1 }, '');
  const n = num(l.phone), el = document.createElement('div'); el.className = 'sheet' + (was ? '' : ' in'); el.id = 'lead';
  const info = [['Phone', l.phone], ['Area', l.area], ['City', l.city], ['Wants', l.product], ['Water now', l.brand], ['Source water', l.water], ['Came from', l.source + (l.page ? ' ' + l.page : '')], ['Received', when(l.at)]].filter(x => x[1]);
  el.innerHTML = `<form class="panel" role="dialog" aria-modal="true" aria-label="Lead details"><div class="bar" style="margin-left:-10px"><button type="button" class="icon" id="back" aria-label="Back to the list">${I.back}</button><h2>${esc(l.name || 'No name')}</h2></div>
    ${n ? `<div class="big"><a class="btn go" href="tel:+${n}">${I.call}Call</a><a class="btn wa" href="https://wa.me/${n}" target="_blank" rel="noopener">${I.chat}WhatsApp</a></div>` : '<p class="note">This phone number is incomplete, so this lead cannot be called.</p>'}
    ${steps(l, true)}<dl>${info.map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl>
    <div class="big"><a class="btn" href="${esc(mapTo(l))}" target="_blank" rel="noopener">${I.pin}${l.place ? 'Directions' : 'Find area'}</a><button type="button" class="btn" id="gps">${I.pin}${l.place ? 'Fix location' : 'Save location'}</button></div>
    <p class="sub">${l.place ? `Location saved by ${esc(l.place.by)}, ${when(l.place.at)}, exact to about ${l.place.acc} m.` : 'At the customer? Save the location, so anyone can find the place next time.'}</p>
    ${jobsOf(l).map(j => `<button type="button" class="mini" data-j="${esc(j.id)}"><span><b>${esc(j.type)}</b>, ${esc(j.tech)}, ${day(j.date)}${j.tdsBefore !== '' ? `<br>TDS ${j.tdsBefore}${j.tdsAfter !== '' ? ' to ' + j.tdsAfter : ''}` : ''}</span><span class="tag" data-s="${esc(j.status)}">${esc(j.status)}</span></button>`).join('')}
    ${ordOf(l) ? `<button type="button" class="mini" id="seeo"><span><b>Order</b> ${esc(ordOf(l).id)}<br>${esc(ordOf(l).dir)}</span><span class="tag" data-s="${esc(ordOf(l).status)}">${esc(ordOf(l).status)}</span></button>` : O.on && n && can('leads') ? `<button type="button" class="btn go w" id="sendo" style="margin-top:12px">Customer said yes: send to ${esc(O.dirs.map(d => first(d.name)).join(' or ') || 'a director')}</button>` : ''}
    ${n ? `<button type="button" class="btn w" id="give" style="margin-top:12px">${I.jobs}Give to technician</button>` : ''}
    <label class="l" for="es">Status</label><select class="st" id="es" data-s="${esc(l.status)}">${opts(D.statuses, l.status, 'New: set status')}</select>
    <label class="l" for="ep">Salesperson</label><select class="f" id="ep">${opts(D.people, l.person, 'Not assigned')}</select>
    <label class="l" for="ef">Next follow-up</label><input class="f" id="ef" type="date" value="${l.follow}"><div class="quick"><button type="button" data-d="0">Today</button><button type="button" data-d="1">Tomorrow</button><button type="button" data-d="3">In 3 days</button><button type="button" data-d="7">In a week</button><button type="button" data-d="">Clear</button></div>
    <label class="l" for="en">Remarks</label><textarea class="f" id="en" maxlength="1000">${esc(l.notes)}</textarea>
    <ul class="hist" id="hist"></ul><div class="save"><button class="btn go w" id="sv">Save</button></div></form>`;
  document.body.append(el); document.body.style.overflow = 'hidden'; $('#back').focus({ preventScroll: true });
  $('#es').onchange = e => { e.target.dataset.s = e.target.value; if (e.target.value && !$('#ep').value && D.people.includes(S.me.name)) $('#ep').value = S.me.name; };
  $('.quick', el).onclick = e => { const d = e.target.dataset.d; if (d != null) $('#ef').value = d === '' ? '' : plus(+d); };
  $('#back').onclick = () => history.back();
  $('#gps').onclick = e => saveGps(e.currentTarget, { lead: k }, p => { l.place = p; put({ ...find(k), place: p }); openLead(k); });
  if ($('#sendo')) $('#sendo').onclick = () => sendOrd(l);
  if ($('#seeo')) $('#seeo').onclick = () => openOrd(ordOf(l).id);
  if ($('#give')) $('#give').onclick = () => jobForm({ lead: l });
  el.querySelectorAll('.mini').forEach(b => b.onclick = () => openJob(b.dataset.j));
  el.onclick = e => { if (e.target === el) history.back(); };
  $('form', el).onsubmit = async e => {
    e.preventDefault();
    const v = { status: $('#es').value, person: $('#ep').value, follow: $('#ef').value, notes: $('#en').value.trim() }, cur = find(k) || l, set = {};
    for (const f in v) if (v[f] !== l[f]) set[f] = v[f];
    if (!Object.keys(set).length) return history.back();
    const b = $('#sv'); b.disabled = true; b.textContent = 'Saving…';
    const r = await save({ ...cur, ...l }, set);
    if (openKey !== k) return;
    if (r.ok) { toast('Saved in the sheet'); if (set.status === 'Survey booked' && n && !jobsOf(l).some(j => JOPEN.includes(j.status))) jobForm({ lead: r.lead, booked: true, date: r.lead.follow }); else if (set.status === 'Confirmed' && canSend(r.lead)) sendOrd(r.lead); else history.back(); }
    else if (r.error === 'changed') openLead(k);
    else { b.disabled = false; b.textContent = 'Save'; }
  };
  if (can('leads')) api('history', { key: k }).then(r => {
    if (openKey === k && r.ok && r.items.length) $('#hist').innerHTML = '<li><b>History</b></li>' + r.items.map(h => `<li>${esc(h.what)}: ${esc(h.what === 'Follow-up' ? day(h.to) || 'cleared' : h.to || 'cleared')}<span>${esc(h.by)}, ${when(h.at)}</span></li>`).join('');
  });
}
/* ---------- jobs ---------- */
const findJob = id => J.jobs.find(j => j.id === id);
const putJob = j => { J.jobs = findJob(j.id) ? J.jobs.map(x => x.id === j.id ? j : x) : [j, ...J.jobs]; if (j.place) D.leads = D.leads.map(l => l.key === j.lead || (num(l.phone) && num(l.phone) === num(j.phone)) ? { ...l, place: j.place } : l); store.set('jobs', J); };
function panel(key, label, html) {
  const was = !!openKey; closeLead(true); openKey = key; if (!history.state || !history.state.lead) history.pushState({ lead: 1 }, '');
  const el = document.createElement('div'); el.className = 'sheet' + (was ? '' : ' in'); el.id = 'lead'; el.innerHTML = `<form class="panel" role="dialog" aria-modal="true" aria-label="${label}">${html}</form>`;
  document.body.append(el); document.body.style.overflow = 'hidden'; $('#back').onclick = () => history.back(); el.onclick = e => { if (e.target === el) history.back(); }; $('#back').focus({ preventScroll: true });
  return el;
}
const top = t => `<div class="bar" style="margin-left:-10px"><button type="button" class="icon" id="back" aria-label="Back">${I.back}</button><h2>${t}</h2></div>`;
// Reads the phone's position for a few seconds and keeps the most exact reading.
function whereAmI() {
  return new Promise((ok, no) => {
    if (!navigator.geolocation) return no('gpsoff');
    let best = null, id, tm; const stop = e => { clearTimeout(tm); navigator.geolocation.clearWatch(id); best && best.acc <= 500 ? ok(best) : no(e || 'gps'); };
    tm = setTimeout(() => stop(), 60000); // time to answer the phone's own question
    id = navigator.geolocation.watchPosition(p => { const c = p.coords; if (!best) { clearTimeout(tm); tm = setTimeout(() => stop(), 8000); } if (!best || c.accuracy < best.acc) best = { lat: c.latitude, lng: c.longitude, acc: Math.round(c.accuracy) }; if (best.acc <= 20) stop(); }, e => { if (e.code === 1) { best = null; stop('gpsoff'); } else if (!best) stop(e.code === 2 ? 'gpsoff' : 'gps'); }, { enableHighAccuracy: true, timeout: 25000, maximumAge: 0 });
  });
}
async function saveGps(b, who, then) {
  const old = b.innerHTML; b.disabled = true; b.textContent = 'Finding you…';
  try {
    const at = await whereAmI(), r = await api('place', { ...who, at });
    if (r.ok) { toast(`Location saved, exact to about ${r.place.acc} m`); return then(r.place); }
    toast(ERR[r.error] || ERR.failed);
  } catch (e) { toast(ERR[e] || ERR.gps); }
  b.disabled = false; b.innerHTML = old;
}
function jobForm({ lead, id, booked, date }) {
  const o = id ? findJob(id) : null, l = lead || {}, v = o && o.status === 'Requested' ? { ...o, date: plus(1), user: J.techs.length === 1 ? J.techs[0].user : '' } : o || { type: l.type || 'Water test', date: date && date >= today() ? date : plus(1), time: '', user: J.techs.length === 1 ? J.techs[0].user : '', name: l.name || '', phone: num(l.phone || '') ? '+' + num(l.phone) : '', address: lead ? place(l) : '', instructions: '' };
  const f = (n, t, x) => `<label class="l" for="${n}">${t}</label>${x}`;
  const el = panel('job:' + (id || 'new'), o ? 'Change job' : 'New job', `${top(o ? 'Change job' : booked ? 'Book the visit' : 'New job')}
    ${J.techs.length ? '' : `<p class="note">There are no technicians yet. ${isAdmin() ? 'Add one first in People and access, with the "My jobs" button on.' : 'Ask the office to add one.'}</p>`}
    ${f('ju', 'Technician', `<select class="f" id="ju"><option value="">Choose</option>${J.techs.map(t => `<option value="${esc(t.user)}"${t.user === v.user ? ' selected' : ''}>${esc(t.name)}</option>`).join('')}</select>`)}
    ${f('jy', 'Work', `<select class="f" id="jy">${J.types.map(t => `<option${t === v.type ? ' selected' : ''}>${t}</option>`).join('')}</select>`)}
    <div id="jpw"${v.type === 'Installation' ? '' : ' hidden'}>${f('jr', 'Product', `<select class="f" id="jr"><option value="">Technician chooses</option>${(J.products || []).map(x => `<option${x === v.product ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select>`)}</div>
    <div class="big" style="margin:0"><div>${f('jd', 'Date', `<input class="f" type="date" id="jd" value="${v.date}" required>`)}</div><div>${f('jh', 'Time', `<input class="f" type="time" id="jh" value="${v.time}">`)}</div></div>
    ${f('jn', 'Customer', `<input class="f" id="jn" value="${esc(v.name)}" maxlength="80" required>`)}${f('jp', 'Phone', `<input class="f" id="jp" type="tel" value="${esc(v.phone)}" required>`)}
    ${f('ja', 'Address', `<input class="f" id="ja" value="${esc(v.address)}" maxlength="200" placeholder="House, street, block, area">`)}${f('ji', 'Instructions for the technician', `<textarea class="f" id="ji" maxlength="500">${esc(v.instructions)}</textarea>`)}
    <p class="err" role="alert" id="je"></p>${booked ? '<button type="button" class="link" id="later">Not now</button>' : ''}<div class="save"><button class="btn go w" id="sv">${o ? 'Save changes' : 'Give to technician'}</button></div>`);
  $('#jy').onchange = e => { $('#jpw').hidden = e.target.value !== 'Installation'; };
  if (booked) $('#later').onclick = () => history.back();
  $('form', el).onsubmit = async e => {
    e.preventDefault(); const b = $('#sv'), was = b.textContent, k = openKey; b.disabled = true; b.textContent = 'Saving…';
    const r = await api('job', { id, set: { user: $('#ju').value, type: $('#jy').value, date: $('#jd').value, time: $('#jh').value, name: $('#jn').value, phone: $('#jp').value, address: $('#ja').value, instructions: $('#ji').value, product: $('#jr').value, lead: o ? o.lead : l.key || '' } });
    if (r.ok) putJob(r.job); if (openKey !== k) return;
    if (r.ok) { toast(`${r.job.id} given to ${r.job.tech}`); history.back(); } else { $('#je').textContent = ERR[r.error] || ERR.failed; b.disabled = false; b.textContent = was; }
  };
}
/* ---------- orders: lead, director, approval by ARZ, details, technician ---------- */
const OSTEP = ['With director', 'Waiting for ARZ', 'Approved', 'Details complete', 'With technician', 'Installed'], first = s => String(s).trim().split(/\s+/)[0] === 'Khawaja' ? String(s).trim().split(/\s+/)[1] : String(s).trim().split(/\s+/)[0];
const findOrd = id => O.list.find(o => o.id === id), putOrd = o => { O.list = findOrd(o.id) ? O.list.map(x => x.id === o.id ? o : x) : [o, ...O.list]; store.set('orders', O); };
const ordLive = o => o.status !== 'Cancelled' && o.status !== 'Installed', ordOf = l => O.list.find(o => o.lead === l.key && o.status !== 'Cancelled'), canSend = l => O.on && can('leads') && !!num(l.phone) && !ordOf(l);
const myTurn = o => o.status === 'With director' ? o.user === S.me.user : o.status === 'Waiting for ARZ' ? isAdmin() : (o.status === 'Approved' || o.status === 'Details complete') && can('jobs') && !can('sales') && (!o.office || o.office === S.me.user);
const turnText = o => ({ 'With director': 'New order: ', 'Waiting for ARZ': 'Order to approve: ', Approved: 'Add the details: ', 'Details complete': 'Give to a technician: ' }[o.status] || '') + o.name;
const now2 = o => ({ 'With director': `${first(o.dir)} makes the invoice and the sale`, 'Waiting for ARZ': 'ARZ checks the payment and approves', Approved: `${offName(o)} adds the full details`, 'Details complete': `${offName(o)} gives it to a technician`, 'With technician': `${o.tech || 'Technician'}: ${o.jobStatus || ''}${o.jobDate ? ', ' + day(o.jobDate) : ''}`, Installed: 'Finished', Cancelled: 'Cancelled' }[o.status]);
const offName = o => !o.office ? 'Office' : o.office === S.me.user ? S.me.name : ((O.office || []).find(x => x.user === o.office) || { name: 'Office' }).name;
const osteps = o => { const n = OSTEP.indexOf(o.status) + 1; return `<span class="steps${n ? '' : ' no'}" style="grid-template-columns:repeat(6,1fr)" aria-hidden="true">${OSTEP.map((t, i) => `<i class="${i < n ? 'on' : ''}${i === n - 1 ? ' now' : ''}"></i>`).join('')}</span>`; };
const ordCard = o => `<article class="lead ld${myTurn(o) ? ' new' : ''}" data-o="${esc(o.id)}"><button class="open" data-ord><span class="row"><span class="nm">${esc(o.full || o.name)}</span><span class="tag" data-s="${esc(o.status)}">${esc(o.status)}</span></span><span class="sub ln"><span>${esc([o.product, o.area, o.city].filter(Boolean).join(' · ') || o.id)}</span></span><span class="sub ln">${esc(now2(o))}</span>${osteps(o)}</button></article>`;
P.ord = () => {
  const L = O.list.filter(o => of === 'open' ? ordLive(o) : !ordLive(o)).sort((a, b) => b.up - a.up), g = (t, x) => x.length ? `<h2 class="gh">${t} (${x.length})</h2><div class="list">${x.map(ordCard).join('')}</div>` : '', mine = L.filter(o => of === 'open' && myTurn(o)), rest = L.filter(o => !mine.includes(o));
  return `${seg('of', [['open', 'Open'], ['done', 'Finished']], of)}${of === 'open' ? g('Your turn', mine) + OSTEP.map(s => g(s, rest.filter(o => o.status === s))).join('') : L.length ? `<div class="list">${L.map(ordCard).join('')}</div>` : ''}${L.length ? '' : `<div class="empty"><strong>No ${of === 'open' ? 'open' : 'finished'} orders</strong>${of === 'open' ? 'When a customer says yes, open the lead and send it to Arham or Zeeshan.' : ''}</div>`}`;
};
async function ordDo(b, body, done) {
  const t = b.textContent, k = openKey; b.disabled = true; b.textContent = 'Saving…'; const r = await api('order', body);
  if (r.ok) { putOrd(r.order); if (r.job) putJob(r.job); done(r); } else { const e = $('#oe'); if (e && openKey === k) e.textContent = ERR[r.error] || ERR.failed; else toast(ERR[r.error] || ERR.failed); b.disabled = false; b.textContent = t; if (r.error === 'step' || r.error === 'goneorder') load(); }
}
function sendOrd(l) {
  const el = panel('sendo', 'Send to director', `${top('Customer said yes')}<p class="sub">${esc(l.name)}. Who makes the sale order?</p>
    <div class="res" style="margin:14px 0">${O.dirs.map(d => `<button type="button" class="btn" data-dir="${esc(d.user)}">${esc(d.name)}</button>`).join('') || '<p class="note">No director has the Sales and Generate Doc buttons yet.</p>'}</div>
    <label class="l" for="on">What does the customer want?</label><textarea class="f" id="on" maxlength="300" placeholder="Product, price agreed, anything important">${esc(l.product || '')}</textarea><p class="err" role="alert" id="oe"></p><button type="button" class="link" id="later">Not now</button>`);
  $('#later').onclick = () => history.back();
  $('form', el).onsubmit = e => e.preventDefault();
  el.querySelectorAll('[data-dir]').forEach(b => b.onclick = () => ordDo(b, { op: 'send', lead: l.key, user: b.dataset.dir, note: $('#on').value }, async r => { toast('Sent to ' + r.order.dir); const cur = find(l.key); history.back(); if (cur && cur.status !== 'Confirmed') { await save(cur, { status: 'Confirmed' }); openKey || render(); } }));
}
// from the Sales page: the master login sends a sale to the office for the customer's details, without any money figures
function routeSale(s) {
  const el = panel('route', 'Send for details', `${top('Send for details')}<div class="row"><b>${esc(s.name)}</b></div><p class="sub">${esc(s.product)}</p><p class="note">They see only the customer and the product. No price, payment, commission or profit is shared.</p>
    <label class="l" for="rp">Customer phone</label><input class="f" id="rp" type="tel" value="${esc(s.phone || '')}" placeholder="If you have it"><p class="l">Who adds the details and gives it to a technician?</p>
    <div class="res" style="margin:8px 0">${(O.office || []).map(d => `<button type="button" class="btn go" data-off="${esc(d.user)}">Send to ${esc(d.name)}</button>`).join('') || '<p class="note">Nobody is set up for this yet. In People and access, make a login with Leads and Jobs on, and Sales off.</p>'}</div><p class="err" role="alert" id="oe"></p>`);
  $('form', el).onsubmit = e => e.preventDefault();
  el.querySelectorAll('[data-off]').forEach(b => b.onclick = () => { if ($('#rp').value.trim() && !num($('#rp').value)) { $('#oe').textContent = ERR.phone; return; } ordDo(b, { op: 'route', user: b.dataset.off, set: { ...s, phone: $('#rp').value } }, r => { toast('Sent to ' + offName(r.order)); history.back(); bizAgain(); }); });
}
const bizAgain = () => { try { $('iframe', bizBox).contentWindow.epRender(); } catch {} }, ordSale = (id, inv) => O.list.find(o => o.status !== 'Cancelled' && (o.lead === 'sale:' + id || inv && o.inv === inv));
function openOrd(id) {
  const o = findOrd(id); if (!o) return; const n = num(o.phone), own = isAdmin() || o.user === S.me.user, st = o.status, rs = v => 'Rs ' + Math.round(v).toLocaleString('en-US'), fl = (k, t, v, x = '') => `<label class="l" for="d-${k}">${t}</label><input class="f" id="d-${k}" value="${esc(v || '')}" ${x}>`;
  const office = can('jobs') && (st === 'Approved' || st === 'Details complete'), B = flowB.find(b => o.inv ? b.inv === o.inv : b.phone && b.phone === n);
  const info = [['Order', o.id], ['Now', now2(o)], ['Sent by', o.by], ['Director', o.dir], ['Invoice', o.inv], ['Product', o.product], ['Total', o.total ? rs(o.total) : ''], ['Payment confirmed', o.paid ? rs(o.paid) : ''], ['Phone', o.phone], ['Other phone', o.alt], ['CNIC', o.cnic], ['Address', o.address], ['Area', o.area], ['City', o.city], ['Details', o.details], ['Note', o.note]].filter(x => x[1]);
  const el = panel('ord:' + id, 'Order', `${top(esc(o.full || o.name))}<div class="row" style="margin:2px 0 6px"><b>${esc(o.product || 'Order')}</b><span class="tag" data-s="${esc(st)}">${esc(st)}</span></div>${osteps(o)}
    ${n ? `<div class="big"><a class="btn go" href="tel:+${n}">${I.call}Call</a><a class="btn wa" href="https://wa.me/${n}" target="_blank" rel="noopener">${I.chat}WhatsApp</a></div>` : '<p class="note">No phone number yet. Ask ARZ or the director for it, then add it below.</p>'}<dl>${info.map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl>
    ${st === 'With director' && own ? `<p class="note">Make the invoice with this same phone number, then add the sale. The order goes to ARZ by itself.</p><button type="button" class="btn go w" id="mk">Make the invoice</button><label class="l" for="oi">Already made? Invoice number</label><input class="f" id="oi" placeholder="EP-INV-…" value="${esc(B ? B.inv : '')}"><button type="button" class="btn w" id="oiv" style="margin-top:8px">Send this invoice to ARZ</button>` : ''}
    ${st === 'Waiting for ARZ' && isAdmin() ? `<p class="note">${B && B.st === 'ok' ? B.paid > 0 ? 'The sale is recorded with this payment.' : 'The sale is approved, but no payment is recorded yet.' : 'Approve the sale in Business with the payment in bank. This order then moves on by itself.'}</p>${B && B.st === 'ok' ? '' : '<button type="button" class="btn go w" id="bz">Open approvals</button>'}${B && B.st === 'ok' ? `<label class="l" for="op">Payment received in bank, Rs</label><input class="f" id="op" type="number" inputmode="numeric" min="1" value="${B.paid || ''}"><button type="button" class="btn go w" id="ok" style="margin-top:8px">Confirm payment and approve</button>` : ''}<button type="button" class="link" id="bk">Send back to ${esc(first(o.dir))}</button>` : ''}
    ${office ? `<h3 class="gh">Customer details</h3>${fl('full', 'Full name', o.full || o.name, 'maxlength="80"')}${fl('cnic', 'CNIC', o.cnic, 'inputmode="numeric" maxlength="15" placeholder="13 numbers"')}${fl('phone', 'Phone', o.phone, 'type="tel"')}${fl('alt', 'Other phone', o.alt, 'type="tel" placeholder="If there is one"')}${fl('address', 'Full address', o.address, 'maxlength="200" placeholder="House, street, block"')}${fl('area', 'Area', o.area, 'maxlength="80"')}${fl('city', 'City', o.city || 'Karachi', 'maxlength="60"')}<label class="l" for="d-details">Details for the technician</label><textarea class="f" id="d-details" maxlength="400" placeholder="Floor, water source, best time, landmark">${esc(o.details)}</textarea>
      <p class="sub">The technician does not see the CNIC.</p><button type="button" class="btn ${st === 'Approved' ? 'go ' : ''}w" id="dt" style="margin-top:8px">Save details</button>` : ''}
    ${office && st === 'Details complete' ? `<h3 class="gh">Give to a technician</h3><label class="l" for="ou">Technician</label><select class="f" id="ou"><option value="">Choose</option>${J.techs.map(t => `<option value="${esc(t.user)}">${esc(t.name)}</option>`).join('')}</select><div class="big" style="margin:0"><div><label class="l" for="od">Date</label><input class="f" type="date" id="od" value="${plus(1)}"></div><div><label class="l" for="oh">Time</label><input class="f" type="time" id="oh"></div></div><button type="button" class="btn go w" id="as" style="margin-top:10px">Give to technician</button>` : ''}
    ${o.job && findJob(o.job) ? `<button type="button" class="mini" id="oj"><span><b>Installation</b> ${esc(o.job)}, ${esc(findJob(o.job).tech)}</span><span class="tag" data-s="${esc(findJob(o.job).status)}">${esc(findJob(o.job).status)}</span></button>` : ''}
    <p class="err" role="alert" id="oe"></p>${own && ['With director', 'Waiting for ARZ', 'Approved', 'Details complete'].includes(st) ? '<button type="button" class="link" id="oc" style="color:var(--red)">Cancel order</button>' : ''}`);
  $('form', el).onsubmit = e => e.preventDefault(); const on = (i, f) => { const b = $('#' + i, el); if (b) b.onclick = () => f(b); }, again = t => () => { toast(t); openOrd(id); };
  on('mk', () => { closeLead(true); goBiz('#doc-invoice'); }); on('bz', () => { closeLead(true); goBiz('bell'); });
  on('oiv', b => ordDo(b, { op: 'sale', id, inv: $('#oi').value.trim().toUpperCase(), product: (B || {}).product, total: (B || {}).total }, again('Sent to ARZ')));
  on('ok', b => ordDo(b, { op: 'approve', id, paid: $('#op').value }, again('Approved. The office can add the details now.')));
  on('bk', b => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Tap again to send back'; return; } ordDo(b, { op: 'back', id }, again('Sent back')); });
  on('dt', b => ordDo(b, { op: 'details', id, set: Object.fromEntries(['full', 'cnic', 'phone', 'alt', 'address', 'area', 'city', 'details'].map(k => [k, $('#d-' + k).value])) }, again('Details saved. Now choose the technician.')));
  on('as', b => { if (!$('#ou').value) { $('#oe').textContent = ERR.notech; return; } ordDo(b, { op: 'assign', id, set: { user: $('#ou').value, date: $('#od').value, time: $('#oh').value } }, r => again('Given to ' + r.job.tech)()); });
  on('oj', () => openJob(o.job)); on('oc', b => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Tap again to cancel this order'; return; } ordDo(b, { op: 'cancel', id }, () => { toast('Order cancelled'); history.back(); }); });
}
// Business tells this app which sales were sent, approved and paid, so nobody has to enter anything twice.
let flowB = [], flowing = false;
async function flowSync() {
  if (flowing || !S || !O.on || !flowB.length) return; flowing = true; let moved = false;
  try {
    for (const o of O.list.slice()) {
      const n = num(o.phone), own = isAdmin() || o.user === S.me.user, used = i => O.list.some(x => x.id !== o.id && x.inv === i && x.status !== 'Cancelled');
      let cur = o; const b = flowB.find(x => cur.inv ? x.inv === cur.inv : x.phone && x.phone === n && x.at >= cur.at && !used(x.inv)); if (!b || !own) continue;
      if (cur.status === 'With director' && b.st !== 'back') { const r = await api('order', { op: 'sale', id: cur.id, inv: b.inv, product: b.product, total: b.total }); if (!r.ok) continue; cur = r.order; putOrd(cur); moved = true; }
      if (cur.status === 'Waiting for ARZ' && isAdmin() && b.st === 'ok' && b.paid > 0) { const r = await api('order', { op: 'approve', id: cur.id, paid: b.paid }); if (r.ok) { putOrd(r.order); moved = true; toast(`${r.order.name}: approved. The office can add the details.`); } }
    }
  } finally { flowing = false; }
  if (moved && !openKey && page !== 'biz') render(); else if (moved) repaint();
}
/* ---------- customers ---------- */
const APPLINK = 'https://dashboard.ecopurify.io', findCust = id => K.list.find(c => c.id === id);
const low = c => { const h = c.units.map(u => u.health).filter(x => x !== null); return h.length ? Math.min(...h) : null; };
const hcol = h => h === null ? 'na' : h > 35 ? 'ok' : h > 10 ? 'mid' : 'bad', hword = u => u.health === null ? 'Date not known' : u.health <= 0 ? 'Change now' : u.health <= 10 ? 'Change now' : u.health <= 35 ? 'Change soon' : 'Good';
const lastTds = u => u.readings.length ? u.readings[u.readings.length - 1] : null;
function custCard(c) {
  const h = low(c), t = c.units.map(lastTds).filter(Boolean).sort((a, b) => b.at - a.at)[0];
  return `<article class="lead ld cu" data-c="${esc(c.id)}"><button class="open" data-cust><span class="row"><span class="nm">${esc(c.name)}</span><span class="tm">${esc(c.id)}</span></span><span class="sub ln"><span>${esc(c.units.map(u => u.p).join(', '))}</span></span>
    <span class="hb"><i class="${hcol(h)}" style="width:${h === null ? 0 : Math.max(3, h)}%"></i></span><span class="sub ln"><span>${h === null ? 'Filter date not known' : `Filters ${h}%`}${t ? ` · TDS ${t.line === '' ? '-' : t.line} to ${t.ep === '' ? '-' : t.ep}` : ''}</span>${!c.active ? '<span class="wait">Switched off</span>' : !c.ready ? '<span class="wait">No login yet</span>' : ''}</span></button></article>`;
}
function custListHtml() {
  const L = K.list.filter(c => (kf === 'all' || (low(c) !== null && low(c) <= 35)) && (!kq || [c.id, c.name, c.phone, num(c.phone), c.address, ...c.units.map(u => u.p + ' ' + u.id)].join(' ').toLowerCase().includes(kq.toLowerCase().replace(/^0(?=3\d)/, '')))).sort((a, b) => (low(a) ?? 101) - (low(b) ?? 101));
  return L.length ? `<div class="list">${L.map(custCard).join('')}</div>` : `<div class="empty"><strong>${!K.loaded ? 'Loading customers…' : K.list.length ? 'No customers here' : 'No customers yet'}</strong>${K.loaded && !K.list.length ? 'A customer is added by itself when a technician completes an installation.' : ''}</div>`;
}
P.cust = () => { const due = K.list.filter(c => low(c) !== null && low(c) <= 35).length; return `<div class="filters two2">${seg('kf', [['all', `All<b>${K.list.length}</b>`], ['due', `Filters due<b>${due}</b>`]], kf)}</div><div class="find"><input id="kq" type="search" placeholder="Search name, phone or ID" aria-label="Search customers" value="${esc(kq)}"><button type="button" data-newcust>${I.plus}Add</button></div><div id="klist">${custListHtml()}</div>`; };
// The password is shown once, right after it is made.
function askLogin(l) {
  const old = $('#lgn'); if (old) old.remove(); if (!l) return;
  const text = `Assalam o Alaikum ${l.name},\n\nYour EcoPurify app is ready. See your water TDS, filter health, visits and invoices.\n\nCustomer ID: ${l.id}\nPassword: ${l.password}\n\nAndroid app: ${APPLINK}/EcoPurify.apk\niPhone or computer: ${APPLINK}\n\nPlease keep the password private. Helpline: 0329 1787439`;
  const el = document.createElement('div'); el.className = 'sheet low'; el.id = 'lgn';
  el.innerHTML = `<div class="pbox" role="dialog" aria-modal="true" aria-label="Customer login"><h2>Login for ${esc(l.name)}</h2><dl><dt>Customer ID</dt><dd>${esc(l.id)}</dd><dt>Password</dt><dd><b>${esc(l.password)}</b></dd></dl><p class="sub">Send it now. The password is not shown again.</p><a class="btn go w" target="_blank" rel="noopener" href="https://wa.me/${num(l.phone)}?text=${encodeURIComponent(text)}">${I.chat}Send on WhatsApp</a><button type="button" class="btn w" data-cp>Copy message</button><button type="button" class="link" data-x>Done</button></div>`;
  el.onclick = async e => { const b = e.target.closest('button'); if (!b) return; if ('x' in b.dataset) return el.remove(); try { await navigator.clipboard.writeText(text); toast('Copied'); } catch { toast('Copy did not work. Use the WhatsApp button.'); } };
  document.body.append(el);
}
const remind = (c, u) => `https://wa.me/${num(c.phone)}?text=${encodeURIComponent(`Assalam o Alaikum ${c.name},\n\nThe filters of your ${u.p} are due for change${u.due ? ' on ' + day(u.due) : ''}. Reply here or tap "Request a visit" in your EcoPurify app and we will arrange it.\n\nEcoPurify helpline: 0329 1787439`)}`;
async function custDo(b, o, done) {
  const t = b.innerHTML; b.disabled = true; b.textContent = 'Saving…';
  const r = await api('custSave', o); if (!r.ok) { toast(ERR[r.error] || ERR.failed); b.disabled = false; b.innerHTML = t; return; }
  K.list = findCust(r.customer.id) ? K.list.map(c => c.id === r.customer.id ? r.customer : c) : [r.customer, ...K.list]; store.set('cust', K); done(r);
}
const unitRow = (u, i) => `<div class="un" data-i="${esc(u.id || '')}"><div class="row"><b>${esc(u.p)}</b><span class="tag h-${hcol(u.health)}">${u.health === null ? '' : u.health + '% '}${hword(u)}</span></div><p class="sub">${esc(u.id)}${u.on ? ', installed ' + day(u.on) : ''}${u.due ? ', filters due ' + day(u.due) : ''}${u.why === 'tds' ? '. EcoPurify TDS has gone up.' : ''}</p>
  <div class="big" style="margin:0"><div><label class="l" for="uc${i}">Filters changed on</label><input class="f" type="date" id="uc${i}" data-k="changed" max="${today()}" value="${esc(u.changed || '')}"></div><div><label class="l" for="um${i}">Filter life, months</label><input class="f" type="number" min="1" max="60" id="um${i}" data-k="months" value="${esc(u.months)}"></div></div></div>`;
function openCust(id) {
  const c = findCust(id); if (!c) return; const n = num(c.phone), rows = c.units.flatMap(u => u.readings.map(x => ({ ...x, p: u.p }))).sort((a, b) => b.at - a.at);
  const el = panel('cust:' + id, 'Customer', `${top(esc(c.name))}
    <div class="big">${n ? `<a class="btn go" href="tel:+${n}">${I.call}Call</a><a class="btn wa" href="https://wa.me/${n}" target="_blank" rel="noopener">${I.chat}WhatsApp</a>` : ''}${can('jobs') ? `<button type="button" class="btn" id="kj" style="grid-column:1/-1">${I.jobs}Give a job to technician</button>` : ''}</div>
    ${c.units.filter(u => u.health !== null && u.health <= 35 && n).map(u => `<a class="btn w" style="margin-bottom:10px" href="${esc(remind(c, u))}" target="_blank" rel="noopener">${I.chat}Remind about filters</a>`).join('')}
    <section class="lg"><b>App login</b><p class="sub">Customer ID <b>${esc(c.id)}</b>. ${!c.active ? 'Switched off.' : !c.ready ? 'No password yet.' : c.last ? 'Last sign-in ' + when(c.last) + '.' : 'Has not signed in yet.'}</p><button type="button" class="btn w" id="kp">${c.ready ? 'Make a new password and send it' : 'Make login and send it'}</button></section>
    <label class="l" for="kn">Name</label><input class="f" id="kn" maxlength="80" value="${esc(c.name)}" required><label class="l" for="kt">Phone</label><input class="f" id="kt" type="tel" value="${esc(c.phone)}" required><label class="l" for="ka">Address</label><input class="f" id="ka" maxlength="200" value="${esc(c.address)}">
    ${c.units.map(unitRow).join('')}
    ${rows.length ? `<h3 class="gh">TDS readings</h3><table><thead><tr><th>Date</th><th>Line</th><th>EcoPurify</th></tr></thead><tbody>${rows.slice(0, 12).map(x => `<tr><td>${new Date(x.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</td><td>${x.line === '' ? '-' : x.line}</td><td>${x.ep === '' ? '-' : x.ep}</td></tr>`).join('')}</tbody></table>` : '<p class="sub" style="margin-top:14px">No TDS readings yet. They come from completed jobs.</p>'}
    <button type="button" class="link" id="ko" style="color:var(--red)">${c.active ? 'Switch off this login' : 'Switch on this login'}</button><div class="save"><button class="btn go w" id="sv">Save</button></div>`);
  if ($('#kj')) $('#kj').onclick = () => jobForm({ lead: { name: c.name, phone: c.phone, area: c.address, city: '', type: 'Service' } });
  $('#kp').onclick = e => { const b = e.currentTarget; if (c.ready && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Tap again: the old password will stop'; return; } custDo(b, { op: 'pass', id }, r => { openCust(id); askLogin(r.login); }); };
  $('#ko').onclick = e => { const b = e.currentTarget; if (c.active && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Tap again to switch off'; return; } custDo(b, { op: c.active ? 'off' : 'on', id }, () => openCust(id)); };
  $('form', el).onsubmit = e => { e.preventDefault(); custDo($('#sv'), { op: 'save', id, set: { name: $('#kn').value, phone: $('#kt').value, address: $('#ka').value, units: [...el.querySelectorAll('.un')].map(x => ({ id: x.dataset.i, changed: $('[data-k=changed]', x).value, months: $('[data-k=months]', x).value })) } }, () => { toast('Saved'); history.back(); }); };
}
function newCust() {
  const el = panel('newcust', 'Add customer', `${top('Add customer')}<p class="sub">For customers who already have a unit. New installations are added by themselves.</p>
    <label class="l" for="kn">Name</label><input class="f" id="kn" maxlength="80" required><label class="l" for="kt">Phone</label><input class="f" id="kt" type="tel" required><label class="l" for="ka">Address</label><input class="f" id="ka" maxlength="200">
    <label class="l" for="ku">Product</label><select class="f" id="ku" required><option value="">Choose</option>${K.products.map(x => `<option>${esc(x)}</option>`).join('')}</select>
    <div class="big" style="margin:0"><div><label class="l" for="ki">Installed on</label><input class="f" type="date" id="ki" max="${today()}" value="${today()}"></div><div><label class="l" for="kc">Filters changed on</label><input class="f" type="date" id="kc" max="${today()}" value="${today()}"></div></div><label class="l" for="km">Filter life, months</label><input class="f" id="km" type="number" min="1" max="60" value="2">
    <div class="save"><button class="btn go w" id="sv">Add and make login</button></div>`);
  $('form', el).onsubmit = e => { e.preventDefault(); custDo($('#sv'), { op: 'add', set: { name: $('#kn').value, phone: $('#kt').value, address: $('#ka').value, units: [{ p: $('#ku').value, on: $('#ki').value, changed: $('#kc').value, months: $('#km').value }] } }, r => { history.back(); setTimeout(() => askLogin(r.login), 300); }); };
}
async function loadPics(j) {
  for (const f of j.files) {
    if (!pics[f.id]) { const r = await api('fileGet', { id: j.id, file: f.id }); if (r.ok) pics[f.id] = 'data:image/jpeg;base64,' + r.data; }
    const im = document.querySelector(`[data-pic="${f.id}"]`); if (im) pics[f.id] ? im.src = pics[f.id] : im.alt = 'Could not load';
  }
}
function shrink(file) {
  return new Promise((ok, no) => {
    const u = URL.createObjectURL(file), im = new Image();
    im.onload = () => { const s = Math.min(1, 1280 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', .7).split(',')[1]); };
    im.onerror = () => no(); im.src = u;
  });
}
function openJob(id) {
  const j = findJob(id); if (!j) return;
  const tech = isTech() || can('myjobs') && j.user === S.me.user, open = JOPEN.includes(j.status), work = tech && open, n = num(j.phone), dk = 'draft_' + id, dr = work && store.get(dk) || {}, val = k => k in dr ? dr[k] : j[k];
  const photos = j.files.filter(f => f.kind === 'photo'), sign = j.files.find(f => f.kind === 'sign'), pic = (f, x) => `<figure><img data-pic="${esc(f.id)}" alt="Loading" ${pics[f.id] ? `src="${pics[f.id]}"` : ''}>${x ? `<button type="button" data-rm="${esc(f.id)}" aria-label="Remove photo">×</button>` : ''}</figure>`;
  const info = [['Job', j.id], ['When', (j.date === today() ? 'Today' : day(j.date)) + (j.time ? ', ' + clock(j.time) : '')], ['Technician', tech ? '' : j.tech], ['Customer ID', j.cust], ['Address', j.address], ['Phone', j.phone], ['Instructions', j.instructions], ['Started', j.started && when(j.started)], ['Finished', j.finished && when(j.finished)], ['Started at', !tech && j.startAt], ...(work ? [] : [['Line TDS', j.tdsBefore], ['EcoPurify TDS', j.tdsAfter], ['Notes', j.notes], ['Signed by', j.signedBy], ['Product', j.product], ['Filters', j.filters ? 'Changed' : '']])].filter(x => x[1] !== '' && x[1]);
  const started = j.status === 'Started';
  const el = panel('job:' + id, 'Job details', `${top(esc(j.name))}<div class="row" style="margin:2px 0 14px"><b>${esc(j.type)}</b><span class="tag" data-s="${esc(j.status)}">${esc(j.status)}</span></div>
    ${open ? `<div class="big"><a class="btn go" href="tel:+${n}">${I.call}Call</a><a class="btn wa" href="https://wa.me/${n}" target="_blank" rel="noopener">${I.chat}WhatsApp</a><a class="btn" href="${esc(mapTo(j))}" target="_blank" rel="noopener">${I.pin}${j.place ? 'Directions' : 'Find area'}</a><button type="button" class="btn" id="gps">${I.pin}${j.place ? 'Fix location' : 'Save location'}</button></div>
    <p class="sub">${j.place ? `Location saved by ${esc(j.place.by)}, exact to about ${j.place.acc} m.` : 'No saved location yet.'}</p>` : ''}
    <dl style="margin-top:14px">${info.map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl>
    ${work && started || work && j.status === 'Problem' ? `<div class="big" style="margin:0"><div><label class="l" for="t1">Line TDS</label><input class="f" id="t1" inputmode="numeric" data-d="tdsBefore" value="${esc(val('tdsBefore'))}"></div><div><label class="l" for="t2">EcoPurify TDS</label><input class="f" id="t2" inputmode="numeric" data-d="tdsAfter" value="${esc(val('tdsAfter'))}"></div></div>` : ''}
    ${work && started && j.type === 'Installation' ? `<label class="l" for="pr">Product installed</label><select class="f" id="pr" data-d="product"><option value="">Choose</option>${(J.products || []).map(x => `<option${x === (dr.product || j.product) ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select>` : ''}
    ${work && started && j.type !== 'Installation' && (j.units || []).length ? `${j.units.length > 1 ? `<label class="l" for="un">Which unit?</label><select class="f" id="un" data-d="unit"><option value="">Choose</option>${j.units.map(u => `<option value="${esc(u.id)}"${u.id === dr.unit ? ' selected' : ''}>${esc(u.p)}, ${esc(u.id)}</option>`).join('')}</select>` : ''}<label class="ck"><input type="checkbox" id="fc" data-d="filters"${dr.filters ? ' checked' : ''}><span><b>Filters changed today</b><small>Starts the customer's filter health again at 100%</small></span></label>` : ''}
    ${work ? `<label class="l" for="tn">Notes</label><textarea class="f" id="tn" data-d="notes" maxlength="1000" placeholder="What you did, or what the problem is">${esc(val('notes'))}</textarea>` : ''}
    ${work && started || photos.length ? `<label class="l">Photos</label><div class="pics" id="pics">${photos.map(f => pic(f, work)).join('')}${work && photos.length < 8 ? `<label class="add">${I.cam}Add photo<input type="file" accept="image/*" id="ph" hidden></label>` : ''}</div>` : ''}
    ${work && started ? `<label class="l" for="sn">Customer signature</label>${sign ? `<div class="pics sg">${pic(sign)}</div>` : ''}<input class="f" id="sn" data-d="signedBy" placeholder="Name of the person signing" maxlength="80" value="${esc(val('signedBy'))}"><canvas id="pad" width="880" height="360" aria-label="Signature area"></canvas><div class="quick"><button type="button" id="clr">Clear</button><button type="button" id="ssv">${sign ? 'Replace signature' : 'Save signature'}</button></div>` : !work && sign ? `<label class="l">Customer signature</label><div class="pics sg">${pic(sign)}</div>` : ''}
    ${work ? `<button type="button" class="link" data-go="Problem" style="color:var(--red)">Report a problem</button>` : ''}
    ${!tech && open ? `<div class="big"><button type="button" class="btn${j.status === 'Requested' ? ' go' : ''}" id="chg">${j.status === 'Requested' ? 'Give to technician' : 'Change'}</button><button type="button" class="btn" id="cnl" style="color:var(--red);border-color:var(--red)">Cancel job</button></div>` : ''}
    ${work ? `<div class="save">${started ? '<button type="button" class="btn go w" data-go="Completed">' + I.done + 'Complete job</button>' : `<div class="big" style="margin:0">${j.status !== 'On the way' ? '<button type="button" class="btn" data-go="On the way">On the way</button>' : ''}<button type="button" class="btn go" data-go="Started" ${j.status === 'On the way' ? 'style="grid-column:1/-1"' : ''}>I have arrived</button></div>`}<p class="sub" style="margin-top:6px">${started ? '' : j.place ? '"I have arrived" records your arrival time and place.' : '"I have arrived" also saves the location of this place.'}</p></div>` : ''}`);
  loadPics(j);
  $('form', el).onsubmit = e => e.preventDefault();
  el.addEventListener('click', e => { if (e.target.dataset.pic) e.target.parentElement.classList.toggle('zoom'); });
  if ($('#gps')) $('#gps').onclick = e => saveGps(e.currentTarget, { job: id }, p => { putJob({ ...findJob(id), place: p }); openJob(id); });
  if ($('#chg')) $('#chg').onclick = () => jobForm({ id });
  if ($('#cnl')) $('#cnl').onclick = async e => { const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Tap again to cancel'; return; } b.disabled = true; const r = await api('job', { id, cancel: true }); if (r.ok) { putJob(r.job); toast('Job cancelled'); history.back(); } else { b.disabled = false; toast(ERR[r.error] || ERR.failed); } };
  if (!work) return;
  const typed = () => { const o = {}; el.querySelectorAll('[data-d]').forEach(i => o[i.dataset.d] = i.type === 'checkbox' ? i.checked : i.value.trim()); return o; };
  el.addEventListener('input', () => store.set(dk, typed()));
  el.querySelectorAll('[data-go]').forEach(b => b.onclick = async () => {
    const to = b.dataset.go, set = { ...typed(), status: to }, old = b.innerHTML;
    if (to === 'Completed' && j.type === 'Installation' && !set.product) { $('#pr').focus(); return toast(ERR.product); }
    if (to === 'Completed' && set.filters && j.units.length > 1 && !set.unit) { $('#un').focus(); return toast('Choose which unit.'); }
    if (to === 'Completed' && !b.dataset.sure) { const miss = [set.tdsBefore === '' && 'Line TDS', set.tdsAfter === '' && 'EcoPurify TDS', !photos.length && 'photo', !sign && 'signature'].filter(Boolean); if (miss.length) { b.dataset.sure = 1; b.textContent = 'Complete anyway'; return toast('Still missing: ' + miss.join(', ')); } }
    b.disabled = true;
    if (to === 'Started') { b.textContent = 'Finding you…'; try { set.at = await whereAmI(); } catch (e) { toast(e === 'gpsoff' ? ERR.gpsoff : 'Location not found. You can save it later on this page.'); } }
    b.textContent = 'Saving…';
    const r = await api('work', { id, set });
    if (r.ok) { putJob(r.job); store.set(dk, null); if (openKey === 'job:' + id) { if (to === 'Completed') { toast('Job completed'); history.back(); if (r.login) setTimeout(() => askLogin(r.login), 300); } else openJob(id); } }
    else { toast(ERR[r.error] || ERR.failed); b.disabled = false; b.innerHTML = old; }
  });
  const redo = job => { putJob(job); store.set(dk, typed()); const y = $('.panel').scrollTop; openJob(id); $('.panel').scrollTop = y; };
  if ($('#ph')) $('#ph').onchange = async e => {
    const f = e.target.files[0]; if (!f) return; const box = $('.add', el); box.classList.add('busy'); box.firstChild.nextSibling.textContent = 'Uploading…';
    let data; try { data = await shrink(f); } catch { toast(ERR.photo); return openJob(id); }
    const r = await api('fileAdd', { id, kind: 'photo', data });
    if (r.ok) { pics[r.file.id] = 'data:image/jpeg;base64,' + data; if (openKey === 'job:' + id) redo(r.job); else putJob(r.job); } else { toast(ERR[r.error] || ERR.failed); if (openKey === 'job:' + id) redo(findJob(id)); }
  };
  el.querySelectorAll('[data-rm]').forEach(b => b.onclick = async () => { b.disabled = true; const r = await api('fileRemove', { id, file: b.dataset.rm }); r.ok ? redo(r.job) : toast(ERR[r.error] || ERR.failed); });
  const pad = $('#pad'); if (!pad) return;
  const g = pad.getContext('2d'); let on = false, ink = 0; const wipe = () => { g.fillStyle = '#fff'; g.fillRect(0, 0, pad.width, pad.height); g.lineWidth = 5; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#1c2433'; ink = 0; }; wipe();
  const pt = e => { const q = pad.getBoundingClientRect(); return [(e.clientX - q.left) * pad.width / q.width, (e.clientY - q.top) * pad.height / q.height]; };
  pad.onpointerdown = e => { on = true; pad.setPointerCapture(e.pointerId); g.beginPath(); g.moveTo(...pt(e)); }; pad.onpointermove = e => { if (on) { g.lineTo(...pt(e)); g.stroke(); ink++; } }; pad.onpointerup = pad.onpointercancel = () => on = false;
  $('#clr').onclick = wipe;
  $('#ssv').onclick = async e => {
    if (ink < 6) return toast('Ask the customer to sign in the box first.');
    if (!$('#sn').value.trim()) { $('#sn').focus(); return toast('Write the name of the person signing.'); }
    const b = e.currentTarget; b.disabled = true; b.textContent = 'Saving…'; const data = pad.toDataURL('image/jpeg', .8).split(',')[1], r = await api('fileAdd', { id, kind: 'sign', data });
    if (r.ok) { pics[r.file.id] = 'data:image/jpeg;base64,' + data; toast('Signature saved'); redo(r.job); } else { toast(ERR[r.error] || ERR.failed); b.disabled = false; b.textContent = 'Save signature'; }
  };
}
function closeLead(keep) { const e = $('#lead'); if (e) e.remove(); document.body.style.overflow = ''; openKey = null; if (!keep && S) render(); }
addEventListener('popstate', e => { if (openKey) return closeLead(); const p = e.state && e.state.p || home(); if (S && p !== page) { page = p; openMenu(false); render(); if (p === 'more' && isAdmin()) getTeam(); } });
addEventListener('keydown', e => { if (e.key === 'Escape' && openKey) history.back(); });

/* ---------- taps ---------- */
app.addEventListener('click', async e => {
  const a = e.target.closest('#tabs a'); if (a) { e.preventDefault(); return goBiz(a.getAttribute('href')); }
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.stage) { stage = stage === t.dataset.stage ? '*' : t.dataset.stage; relist(); }
  else if ('filt' in t.dataset) { showF = !showF; render(); }
  else if ('clear' in t.dataset) { tab = 'All'; fs = fp = '*'; render(); }
  else if ('ord' in t.dataset) openOrd(t.closest('.lead').dataset.o);
  else if (t.dataset.of) { of = t.dataset.of; render(); }
  else if ('job' in t.dataset) openJob(t.closest('.lead').dataset.j);
  else if ('cust' in t.dataset) openCust(t.closest('.lead').dataset.c);
  else if ('newcust' in t.dataset) newCust();
  else if (t.dataset.kf) { kf = t.dataset.kf; render(); }
  else if ('newjob' in t.dataset) jobForm({});
  else if (t.dataset.jf) { jf = t.dataset.jf; render(); }
  else if (t.dataset.tab) { tab = t.dataset.tab; render(); }
  else if (t.id === 'mb') openMenu(!menuOpen);
  else if (t.dataset.do) goBiz(t.dataset.do);
  else if (t.dataset.page) go(t.dataset.page);
  else if ('open' in t.dataset) openLead(t.closest('.lead').dataset.k);
  else if (t.id === 'ref') load(true);
  else if (t.id === 'out') { api('logout'); signOut(); }
  else if (t.dataset.acc) t.setAttribute('aria-checked', t.getAttribute('aria-checked') !== 'true');
  else if (t.dataset.preset) t.closest('form').querySelectorAll('[data-acc]').forEach(b => b.setAttribute('aria-checked', PRESET[t.dataset.preset].includes(b.dataset.acc)));
  else if (t.dataset.make) { const c = 'abcdefghjkmnpqrstuvwxyz23456789', b = crypto.getRandomValues(new Uint32Array(10)); $('#' + t.dataset.make).value = [...b].map(x => c[x % c.length]).join(''); }
  else if ('edit' in t.dataset) { const u = t.closest('.user').dataset.u; edit = edit === u ? null : u; render(); const el = $(`.user.open`); if (el) el.scrollIntoView({ block: 'nearest' }); }
  else if ('copy' in t.dataset) { const x = `EcoPurify One\nApp for Android: https://one.ecopurify.io/EcoPurify-One.apk\niPhone or laptop: https://one.ecopurify.io\nUsername: ${made.user}\nPassword: ${made.password}`; try { await navigator.clipboard.writeText(x); } catch { const a = document.createElement('textarea'); a.value = x; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); } toast('Copied. Paste it in WhatsApp.'); }
  else if (t.dataset.t) {
    const user = t.closest('.user').dataset.u, op = t.dataset.t;
    if (op === 'off' && !t.dataset.sure) { t.dataset.sure = 1; t.textContent = 'Tap again to switch off'; return; }
    t.disabled = true; if (await saveTeam({ op, user })) toast(op === 'off' ? 'Switched off. They are signed out.' : 'Switched on');
  }
});
app.addEventListener('submit', async e => {
  const f = e.target; if (!team || !(f.id === 'add' || 'save' in f.dataset || 'pass' in f.dataset)) return; e.preventDefault();
  const b = $('button.w', f), add = f.id === 'add', user = add ? $('#au').value.trim().toLowerCase() : f.closest('.user').dataset.u, old = team.find(x => x.user === user) || {}; b.disabled = true;
  const o = add ? { op: 'add', user, name: $('#an').value, password: $('#ap').value, access: picked(f) } : 'save' in f.dataset ? { op: 'save', user, name: $('#en').value, access: picked(f) } : { op: 'pass', user, password: $('#ep2').value };
  if (await saveTeam(o)) {
    if (o.password) made = { new: add, user, name: add ? o.name.trim() : old.name, password: o.password }; else toast('Saved. It works at once.');
    edit = null; render(); if (o.password) scrollTo(0, 0); if (user === S.me.user || add) load();
  } else b.disabled = false;
});
async function saveTeam(o) {
  const r = await api('teamSave', o);
  if (!r.ok) { toast(ERR[r.error] || ERR.failed); return false; }
  team = r.team; if (r.warn) toast(ERR[r.warn]); bizAt = 0; bizCount(true); render(); return true; // the count also tells the dashboard about the change
}
async function getTeam() { const r = await api('team'); if (r.ok) { team = r.team; if (page === 'more' && !edit && !($('#an') || {}).value && !($('#ap') || {}).value) render(); } }
app.addEventListener('input', e => { if (e.target.id === 'kq') { kq = e.target.value; $('#klist').innerHTML = custListHtml(); }
  if (e.target.id === 'q') { q = e.target.value; relist(); } });
app.addEventListener('change', async e => {
  const t = e.target;
  if (t.id === 'fs') { fs = t.value; render(); }
  else if (t.id === 'fp') { fp = t.value; render(); }
  else if (t.id === 'fo') { tab = t.value; render(); }
  else if (t.id === 'jt') { jt = t.value; render(); }
  else if (t.id === 'range') { range = t.value; render(); }
  else if ('quick' in t.dataset) {
    const l = find(t.closest('.lead').dataset.k), v = t.value; t.dataset.s = v; t.disabled = true;
    const r = await save(l, { status: v });
    if (r.ok) toast(`${l.name}: ${v || 'New'}, saved`);
    if (r.ok && v === 'Survey booked' && num(l.phone) && !openKey && !jobsOf(l).some(j => JOPEN.includes(j.status))) return render(), jobForm({ lead: r.lead, booked: true, date: r.lead.follow });
    if (r.ok && v === 'Confirmed' && canSend(l) && !openKey) return render(), sendOrd(r.lead);
    if (!openKey) render();
  }
});

/* ---------- staying up to date ---------- */
// new pages are only put in when nobody is in the middle of something
const born = Date.now(); let hid = 0;
const calm = () => !openKey && !$('.sheet') && !edit && !(document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName)) && (page !== 'biz' || Date.now() - born < 9000 || Date.now() - hid < 5000);
window.epNew = () => checkVersion();
async function checkVersion() {
  try { const v = (await (await fetch('version.txt?' + Date.now(), { cache: 'no-store' })).text()).trim(); if (/^[\w.-]{1,20}$/.test(v) && v !== window.APP_VERSION && calm() && sessionStorage.tried !== v) { sessionStorage.tried = v; location.replace('./?v=' + v); } } catch {}
}
setInterval(() => { if (!document.hidden) load(); }, 60000);
setInterval(() => { if (!document.hidden) checkVersion(); }, 600000);
let away = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) { away = Date.now(); return; } if (away && Date.now() - away > 60000) hid = Date.now(); load(); checkVersion(); updShow(); });
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  if (full) navigator.serviceWorker.getRegistrations().then(a => a.forEach(x => x.unregister())).then(() => caches.delete('ep-one')).catch(() => {}); // the APK has the pages itself
  else navigator.serviceWorker.register('sw.js').catch(() => {});
}
updShow();
tellPhone();
if (S) page = home();
render(); if (S) load(!D.leads.length); checkVersion();
})();
