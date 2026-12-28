(() => {
'use strict';
const $ = (s, e = document) => e.querySelector(s), app = $('#app');
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = { get(k) { try { return JSON.parse(localStorage.getItem('eps_' + k)); } catch { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem('eps_' + k) : localStorage.setItem('eps_' + k, JSON.stringify(v)); } catch {} } };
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
  Website: svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>')
};
const SRC = ['Facebook', 'Instagram', 'Website'], DAY = 864e5, OPEN = ['', 'Not responding', 'Follow-up', 'Interested', 'Survey booked'];
const ERR = {
  wrong: 'Username or password is wrong.', locked: 'Too many wrong tries. Wait 15 minutes and try again.', badcode: 'That code is wrong, used or expired. Ask Rahim for a new one.',
  short: 'Use at least 8 characters for the password.', gone: 'This lead is no longer in the sheet. Refresh the list.', invalid: 'That choice is not allowed.', net: 'No connection. Check your internet and try again.',
  failed: 'The sheet did not answer. Try again in a minute.', notallowed: 'Only an admin can do this.', exists: 'That username is already used.', username: 'Username needs 3 or more small letters or numbers, no spaces.',
  wrongpass: 'Wrong password. Use your EcoPurify One password.', bizoff: 'Business is not connected yet. Tell Rahim.', name: 'Enter a name.', full: 'The salesperson list in the sheet is full (5 names).', self: 'You cannot switch yourself off.', nouser: 'User not found.', notech: 'Choose a technician.', phone: 'Enter a complete phone number.', done: 'This job is already closed.', why: 'Write what the problem is in the notes first.', tds: 'TDS must be a number.',
  photo: 'That picture could not be used. Try another one.', many: 'A job can have up to 8 photos.', gps: 'The location was not exact enough. Go outside or near a window and try again.', gpsoff: 'Location is off or not allowed. Turn it on for this app in your phone settings, then try again.'
};
let S = store.get('session'), D = store.get('data') || { leads: [], statuses: [], people: [] }, J = store.get('jobs') || { jobs: [], techs: [], types: [] };
let page = 'leads', tab = 'All', q = '', fs = '*', fp = '*', range = 'all', busy = false, openKey = null, stamp = store.get('stamp') || 0, team = null, newCode = null, jf = 'open', jt = '*';
const isTech = () => S && S.me.role === 'Technician', boss = () => S && (S.me.role === 'Admin' || S.me.role === 'Director');
const ROLE = { Admin: 'admin', Director: 'director', Sales: 'sales', Technician: 'technician' };

async function api(action, body = {}) {
  let r;
  try {
    r = await fetch(window.API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ app: 'sales', action, token: S && S.token, ...body }) });
    r = await r.json();
  } catch { return { ok: false, error: 'net' }; }
  if (r.error === 'signin' && S) { signOut(); toast('Please sign in again.'); }
  return r;
}
let fail = false, pics = {};
let tt; const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3500); };
const native = window.EcoSales;
function tellPhone() { if (!S || !native) return; native.signedIn(S.token, window.API); native.business && native.business(boss() ? window.BIZ_API : ''); }
function begin(r) { S = { token: r.token, me: r.me }; store.set('session', S); tellPhone(); page = r.me.role === 'Technician' ? 'jobs' : 'leads'; render(); load(true); }
function signOut() { bizEnd(); S = null; D = { leads: [], statuses: [], people: [] }; J = { jobs: [], techs: [], types: [] }; pics = {}; team = newCode = openKey = null; stamp = 0;['session', 'data', 'jobs', 'stamp'].forEach(k => store.set(k, null)); try { Object.keys(localStorage).forEach(k => k.indexOf('eps_draft_') === 0 && localStorage.removeItem(k)); } catch {} native && native.signedOut(); render(); }

async function load(show) {
  if (!S || busy) return;
  busy = true; $('#ref') && $('#ref').classList.add('spin');
  const [r, j] = await Promise.all([isTech() ? { ok: true, leads: [] } : api('leads'), api('jobs')]);
  busy = false; $('#ref') && $('#ref').classList.remove('spin');
  if (!S) return;
  if (!r.ok || !j.ok) { if (show) toast(ERR[r.error || j.error] || ERR.failed); if (show) { fail = true; render(); } return; }
  fail = false;
  const tech = isTech(), news = tech ? j.jobs.filter(x => x.status === 'Assigned').map(x => ({ at: x.assigned, t: `New job: ${x.type}, ${x.name}` }))
    : [...r.leads.map(l => ({ at: l.at, t: `New lead: ${l.name}` })), ...j.jobs.filter(x => x.finished).map(x => ({ at: x.finished, t: `Job completed: ${x.name}` }))];
  const fresh = stamp ? news.filter(n => n.at > stamp) : [];
  D = { leads: r.leads.sort((a, b) => b.at - a.at), statuses: r.statuses || [], people: r.people || [], loaded: Date.now() };
  J = { jobs: j.jobs, techs: j.techs || [], types: j.types || [], loaded: Date.now() };
  S.me = j.me; stamp = Math.max(stamp, 1, ...news.map(n => n.at)); store.set('session', S); store.set('data', D); store.set('jobs', J); store.set('stamp', stamp);
  native && native.seen(stamp); bizCount(); if (boss()) setTimeout(() => S && boss() && bizOpen(true), 1500);
  if (fresh.length) toast(fresh.length === 1 ? fresh[0].t : `${fresh.length} new updates`);
  const typing = document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
  if (!openKey && !typing) render();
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

function card(l) {
  const n = num(l.phone), sub = [place(l), l.product].filter(Boolean).join(' · ');
  return `<article class="lead${l.status ? '' : ' new'}" data-k="${esc(l.key)}">
    <button class="open" data-open><span class="row"><span class="nm">${esc(l.name || 'No name')}</span>${src(l.source)}</span>
      <span class="sub">${esc(sub || 'No area given')}</span><br>
      <span class="sub">${l.status ? ago(l.at) + ' ago' + (l.person ? ' · ' + esc(l.person) : '') : `<span class="wait">Not contacted, waiting ${ago(l.at)}</span>`}${l.follow ? ` · <span class="${due(l) ? 'wait' : ''}">Follow up ${day(l.follow)}</span>` : ''}</span></button>
    <div class="act"><select class="st" data-s="${esc(l.status)}" data-quick aria-label="Status for ${esc(l.name)}">${opts(D.statuses, l.status, 'New: set status')}</select>
    ${n ? `<a href="tel:+${n}" aria-label="Call ${esc(l.name)}">${I.call}</a><a class="wa" href="https://wa.me/${n}" target="_blank" rel="noopener" aria-label="WhatsApp ${esc(l.name)}">${I.chat}</a>` : `<span class="off" title="Phone number is incomplete">${I.call}</span><span class="off" title="Phone number is incomplete">${I.chat}</span>`}</div></article>`;
}
const shown = () => D.leads.filter(l => (tab === 'All' || l.source === tab) && (fs === '*' || l.status === fs) && (fp === '*' || l.person === fp) &&
  (!q || [l.name, l.phone, num(l.phone), l.area, l.city, l.brand, l.product, l.notes].join(' ').toLowerCase().includes(q.toLowerCase().replace(/^0(?=3\d)/, ''))));

/* ---------- pages ---------- */
const JOPEN = ['Assigned', 'On the way', 'Started', 'Problem'];
const clock = s => { if (!s) return ''; const [h, m] = s.split(':'); return `${h % 12 || 12}:${m} ${h < 12 ? 'am' : 'pm'}`; };
const mapTo = x => x.place ? `https://www.google.com/maps/dir/?api=1&destination=${x.place.lat},${x.place.lng}&travelmode=driving` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([x.address || x.area, x.city || 'Karachi'].filter(Boolean).join(', '))}`;
function jobCard(j) {
  const n = num(j.phone), late = JOPEN.includes(j.status) && j.date < today();
  return `<article class="lead${j.status === 'Assigned' && isTech() ? ' new' : ''}" data-j="${esc(j.id)}"><button class="open" data-job><span class="row"><span class="nm">${esc(j.name)}</span><span class="tag" data-s="${esc(j.status)}">${esc(j.status)}</span></span>
    <span class="sub">${esc(j.type)}${j.address ? ' · ' + esc(j.address) : ''}</span><br><span class="sub"><span class="${late ? 'wait' : ''}">${j.date === today() ? 'Today' : day(j.date)}${j.time ? ', ' + clock(j.time) : ''}${late ? ', overdue' : ''}</span>${isTech() ? '' : ' · ' + esc(j.tech)}</span></button>
    ${JOPEN.includes(j.status) ? `<div class="big" style="margin:0"><a class="btn" href="tel:+${n}">${I.call}Call</a><a class="btn" href="${esc(mapTo(j))}" target="_blank" rel="noopener">${I.pin}${j.place ? 'Directions' : 'Find area'}</a></div>` : ''}</article>`;
}
const seg = (key, list, v) => `<div class="seg" role="tablist">${list.map(([k, t]) => `<button role="tab" aria-selected="${v === k}" data-${key}="${k}">${t}</button>`).join('')}</div>`;
const P = {
  jobs() {
    const open = J.jobs.filter(j => JOPEN.includes(j.status) && (jt === '*' || j.user === jt)).sort((a, b) => (a.date + (a.time || '24')) < (b.date + (b.time || '24')) ? -1 : 1);
    const done = J.jobs.filter(j => !JOPEN.includes(j.status) && (jt === '*' || j.user === jt)).sort((a, b) => (b.finished || b.created) - (a.finished || a.created)).slice(0, 100);
    const g = (t, x) => x.length ? `<h2 class="gh">${t} (${x.length})</h2><div class="list">${x.map(jobCard).join('')}</div>` : '', T = today();
    const body = jf === 'open' ? g('Problems', open.filter(j => j.status === 'Problem')) + g('Overdue', open.filter(j => j.status !== 'Problem' && j.date < T)) + g('Today', open.filter(j => j.status !== 'Problem' && j.date === T)) + g('Coming up', open.filter(j => j.status !== 'Problem' && j.date > T)) : done.length ? `<div class="list">${done.map(jobCard).join('')}</div>` : '';
    return `${isTech() ? '' : `<div class="filters two2">${seg('jf', [['open', 'Open'], ['done', 'Finished']], jf)}<select id="jt" aria-label="Filter by technician"><option value="*">All technicians</option>${J.techs.map(x => `<option value="${esc(x.user)}"${jt === x.user ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select></div>`}${isTech() ? seg('jf', [['open', 'Open'], ['done', 'Finished']], jf) : ''}
      ${body || `<div class="empty"><strong>${!J.loaded ? fail ? 'Jobs could not load' : 'Loading jobs…' : jf === 'open' ? 'No open jobs' : 'No finished jobs yet'}</strong>${!J.loaded ? '' : jf !== 'open' ? '' : isTech() ? 'New jobs will show here by themselves.' : 'Open a lead and tap "Give to technician", or tap the Job button at the top.'}</div>`}`;
  },
  leads() {
    const count = s => D.leads.filter(l => s === 'All' || l.source === s).length;
    return `${seg('tab', ['All', ...SRC].map(s => [s, `${s}<b>${count(s)}</b>`]), tab)}<div class="filters"><input id="q" type="search" placeholder="Search name, phone or area" aria-label="Search leads" value="${esc(q)}">
      <select id="fs" aria-label="Filter by status"><option value="*">All statuses</option><option value=""${fs === '' ? ' selected' : ''}>New</option>${D.statuses.map(s => `<option${fs === s ? ' selected' : ''}>${s}</option>`).join('')}</select>
      <select id="fp" aria-label="Filter by salesperson"><option value="*">All salespeople</option><option value=""${fp === '' ? ' selected' : ''}>Not assigned</option>${D.people.map(s => `<option${fp === s ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select></div><div class="list" id="list">${list()}</div>`;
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
    const me = S.me, ad = me.role === 'Admin';
    return `<section class="sec"><h2>${esc(me.name)}</h2><p class="sub">Signed in as ${esc(me.user)} (${ROLE[me.role]})</p></section>${lockCard()}
      ${ad ? `<section class="sec"><h2>Team</h2>${newCode ? `<div class="note">Give this one-time code to <b>${esc(newCode.user)}</b>. They tap "First time? Use your code" and choose their own password. It works once, for 7 days.<div class="code">${newCode.code}</div>It will not be shown again.</div>` : ''}
        ${team ? team.map(u => `<div class="user" data-u="${esc(u.user)}"><div><b>${esc(u.name)}</b><br><span class="sub">${esc(u.user)}, ${ROLE[u.role]}${!u.active ? ', switched off' : u.ready ? '' : ', no password yet'}</span></div>${u.active ? '<button class="btn" data-t="code">New code</button>' : ''}${u.user === me.user ? '' : `<select class="f" data-role="${esc(u.user)}" aria-label="Access for ${esc(u.name)}">${['Technician', 'Sales', 'Director'].map(x => `<option${x === u.role ? ' selected' : ''}>${x}</option>`).join('')}</select><button class="btn" data-t="${u.active ? 'off' : 'on'}">${u.active ? 'Switch off' : 'Switch on'}</button>`}</div>`).join('') : '<p class="sub">Loading…</p>'}
        <form id="add"><label class="l" for="an">Add a person</label><input class="f" id="an" placeholder="Full name or short name" autocomplete="off"><label class="l" for="au">Username</label><input class="f" id="au" autocapitalize="none" autocomplete="off"><label class="l" for="ar">Access</label><select class="f" id="ar"><option value="Technician">Technician: only their own jobs</option><option value="Sales">Sales: leads and jobs</option><option value="Director">Director: sales, jobs and Business</option></select><button class="btn go w" style="margin-top:14px">Add and get code</button></form></section>` : ''}
      <p class="sub" style="text-align:center">EcoPurify One, version ${window.APP_VERSION}<br>© 2026 All rights reserved by EcoPurify.<br>Powered by ARZ</p>`;
  }
};
function list() {
  const L = shown();
  if (L.length) return L.map(card).join('');
  if (!D.loaded) return `<div class="empty"><strong>${fail ? 'Leads could not load' : 'Loading leads…'}</strong>${fail ? 'Tap the refresh button to try again.' : ''}</div>`;
  return `<div class="empty"><strong>No leads here</strong>${D.leads.length ? 'Try another tab or clear the filters.' : 'New leads will show up by themselves.'}</div>`;
}
function render() {
  if (!S) return login(false);
  if (isTech() && page !== 'more') page = 'jobs';
  if (page === 'biz' && !boss()) page = 'leads';
  const inBiz = page === 'biz'; bizShow(inBiz); document.body.classList.toggle('inbiz', inBiz);
  app.innerHTML = `${shell()}${inBiz ? '' : `<main class="page">${strip()}${P[page]()}</main>`}`;
  tidyMenu();
}

/* ---------- one header and one menu for everything ---------- */
const GROUP = [['leads', 'Leads'], ['day', 'To do'], ['jobs', 'Jobs'], ['rep', 'Reports']], TITLE = { leads: 'Leads', day: 'To do', jobs: 'Jobs', rep: 'Reports', more: 'Account' };
const FULL = '<a href="#overview" id="tBiz">Business</a><a href="#documents">Generate Doc</a><a href="#records">Records</a><a href="#sales">Sales</a><a href="#activity">Activity</a><a href="#petty">Petty cash</a><a href="#downloads">Downloads</a>';
let BZ = store.get('bizmenu') || {}, menuOpen = false;
const num2 = () => ({ day: D.leads.filter(l => !l.status || due(l)).length, jobs: J.jobs.filter(j => isTech() ? j.status === 'Assigned' : j.status === 'Problem').length });
function shell() {
  const c = num2(), all = isTech() ? c.jobs : c.day + c.jobs + (boss() ? bizN : 0), bz = page === 'biz', role = { Admin: 'master access', Director: 'director', Sales: 'sales', Technician: 'technician' }[S.me.role];
  const item = (k, t, n) => `<button data-page="${k}"${page === k ? ' class="on" aria-current="page"' : ''}>${t}${n ? ` (${n})` : ''}</button>`;
  return `<header class="top"><div class="bar"><button id="mb" aria-expanded="${menuOpen}" aria-controls="menu" aria-label="Menu"><i></i><span id="mt">${esc(bz ? BZ.title || 'Business' : isTech() && page === 'jobs' ? 'My jobs' : TITLE[page])}</span>${all ? `<b>${all}</b>` : ''}</button>
      <img src="logo.png" alt="EcoPurify"><span class="a">${boss() ? `<button id="bell" class="${bizN ? 'hot' : ''}" data-do="bell" aria-label="${bizN ? bizN + ' waiting for approval' : 'Approvals'}">${I.bell}${bizN ? `<b>${bizN}</b>` : ''}</button>` : ''}${bz ? `${BZ.sale ? '<button class="p" data-do="sale"><s>Add </s>sale</button>' : ''}${BZ.pay ? '<button data-do="pay"><s>Add </s>payment</button>' : ''}` : `${page === 'jobs' && !isTech() ? '<button class="p" data-newjob><s>New </s>job</button>' : ''}<button class="${busy ? 'spin' : ''}" id="ref" aria-label="Refresh">${I.ref}</button>`}</span></div>
    <nav id="menu" aria-label="Pages"${menuOpen ? ' class="open"' : ''}><p id="who">${esc(S.me.name)}, ${role}</p>
      ${isTech() ? item('jobs', 'My jobs', c.jobs) : `<button data-page="leads" id="tLead"${GROUP.some(g => g[0] === page) ? ' class="on"' : ''}>Leads</button>${GROUP.some(g => g[0] === page) ? `<div class="subs">${GROUP.map(([k, t]) => item(k, k === 'leads' ? 'All leads' : t, c[k])).join('')}</div>` : ''}`}
      ${boss() ? `<div id="tabs">${BZ.html || FULL}</div>` : ''}${item('more', S.me.role === 'Admin' ? 'Account and team' : 'Account')}<button id="out">Log out</button></nav></header>`;
}
function tidyMenu() { // outside Business nothing there is marked; the document types show only while making a document
  const t = $('#tabs'); if (!t) return;
  if (page !== 'biz') t.querySelectorAll('.on,.son').forEach(e => e.classList.remove('on', 'son'));
  const sub = $('#sub', t), ds = $('#dsub', t), g = $('a[href="#documents"]', t);
  if (page !== 'biz' && sub) sub.hidden = true;
  if (ds) ds.hidden = !(page === 'biz' && g && g.classList.contains('on'));
}
function repaint() { const h = $('.top'); if (!h || !S) return; const t = $('#menu').scrollTop; h.outerHTML = shell(); tidyMenu(); $('#menu').scrollTop = t; }
function openMenu(o) { menuOpen = o; const m = $('#menu'), b = $('#mb'); if (m) { m.classList.toggle('open', o); b.setAttribute('aria-expanded', o); } }
function strip() { if (isTech() || page === 'more') return ''; const c = num2(); return `<div class="strip" role="navigation" aria-label="Leads pages">${GROUP.map(([k, t]) => `<button data-page="${k}"${page === k ? ' class="on" aria-current="page"' : ''}>${t}${c[k] ? `<b>${c[k]}</b>` : ''}</button>`).join('')}</div>`; }
function go(p) { openMenu(false); if (p !== 'more') newCode = null; if (p !== page) { page = p; try { history.pushState({ p }, ''); } catch {} } render(); scrollTo(0, 0); if (p === 'more' && S.me.role === 'Admin') getTeam(); }
document.addEventListener('click', e => { if (menuOpen && !e.target.closest('#menu') && !e.target.closest('#mb')) openMenu(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && menuOpen) { openMenu(false); $('#mb').focus(); } });
// swipe between the Leads pages, the same way as in Business
let sx = 0, sy = 0, sT = 0, sOk = false;
const sideways = el => { for (let e = el; e && e !== document.body; e = e.parentElement) { if (e.scrollWidth > e.clientWidth + 4 && /(auto|scroll)/.test(getComputedStyle(e).overflowX)) return true; } return false; };
app.addEventListener('touchstart', e => { sOk = false; if (e.touches.length !== 1 || !S || openKey || isTech() || !GROUP.some(g => g[0] === page) || !e.target.closest('.page') || e.target.closest('input,select,textarea') || sideways(e.target)) return; sx = e.touches[0].clientX; sy = e.touches[0].clientY; sT = Date.now(); sOk = true; }, { passive: true });
app.addEventListener('touchend', e => {
  if (!sOk) return; sOk = false; const p = e.changedTouches[0], dx = p.clientX - sx, dy = p.clientY - sy;
  if (Math.abs(dx) < 70 || Math.abs(dx) < 2 * Math.abs(dy) || Date.now() - sT > 800) return;
  const n = GROUP[GROUP.findIndex(g => g[0] === page) + (dx < 0 ? 1 : -1)]; if (!n) return; go(n[0]);
  const m = $('.page'); if (m.animate && !matchMedia('(prefers-reduced-motion:reduce)').matches) m.animate([{ transform: `translateX(${dx < 0 ? 48 : -48}px)`, opacity: .35 }, { transform: 'none', opacity: 1 }], { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' });
}, { passive: true });

function login(first, msg = '', u = '') {
  bizBox.classList.add('off'); document.body.classList.remove('inbiz');
  app.innerHTML = `<div class="login"><form id="login"><img src="logo.png" alt="EcoPurify"><h1>${first ? 'Choose your password' : 'EcoPurify One'}</h1>
    <label class="l" for="lu">Username</label><input class="f" id="lu" autocapitalize="none" autocomplete="username" value="${esc(u)}" required>
    ${first ? '<label class="l" for="lc">One-time code</label><input class="f" id="lc" autocapitalize="characters" autocomplete="off" required>' : ''}
    <label class="l" for="lp">${first ? 'New password (8 or more characters)' : 'Password'}</label><input class="f" id="lp" type="password" autocomplete="${first ? 'new-password' : 'current-password'}" required>
    <p class="err" role="alert">${esc(msg)}</p><button class="btn go w">${first ? 'Save and sign in' : 'Sign in'}</button>
    <button type="button" class="link" id="sw">${first ? 'Back to sign in' : 'First time? Use your code'}</button></form></div>`;
  window.epWater && epWater($('.login'));
  $('#sw').onclick = () => login(!first, '', $('#lu').value);
  $('#login').onsubmit = async e => {
    e.preventDefault();
    const b = $('.btn.go'), user = $('#lu').value, password = $('#lp').value; b.disabled = true; b.textContent = 'Please wait…';
    const r = await api(first ? 'setup' : 'login', { user, password, code: first ? $('#lc').value : undefined });
    r.ok ? begin(r) : login(first, ERR[r.error] || ERR.failed, user);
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
  if (!f) { f = document.createElement('iframe'); f.title = 'Business'; f.src = 'business/'; f.allow = 'clipboard-write'; bizBox.append(f); window.epOneHost.state('load'); }
  else if (quiet) return;
  else if (bizFail) { const w = f.contentWindow; if (w && w.epOneStart) w.epOneStart(); else { f.remove(); bizFail = false; bizOpen(); } }
  else setTimeout(() => { try { f.contentWindow.epRefresh && f.contentWindow.epRefresh(); } catch {} }, 0);
}
function bizEnd() { clearTimeout(bizT); const f = $('iframe', bizBox); if (f) { try { f.contentWindow.epOneOut(); } catch {} f.remove(); } bizBox.classList.add('off'); bizN = bizAt = 0; bizReady = bizFail = false; bizWant = null; BZ = {}; store.set('bizmenu', null); menuOpen = false; try { sessionStorage.removeItem('ep-one-token'); } catch {} }
async function bizCount() { // how many approvals are waiting, shown on the Business tab
  if (!boss() || page === 'biz' || Date.now() - bizAt < 300000) return;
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
  async pass(password) { const r = await api('biz', password == null ? {} : { password }); return r.ok ? r : { ok: false, message: ERR[r.error] || ERR.failed }; },
  state(s, m) { clearTimeout(bizT); if (s === 'load') bizT = setTimeout(() => window.epOneHost.state('fail', native ? 'Business is taking too long. Check your internet. If it still does not open, update "Android System WebView" and "Chrome" in Play Store.' : 'Business is taking too long. Check your internet and try again.'), 45000);
    bizReady = s === 'ready'; bizFail = s === 'fail'; if (bizReady) setTimeout(bizDo, 0);
    bizMsg.hidden = s === 'ready'; bizMsg.innerHTML = s === 'fail' ? `<p>${esc(m)}</p><button class="btn go">Try again</button>` : '<p>Opening Business…</p>'; const b = $('button', bizMsg); if (b) b.onclick = () => { const f = $('iframe', bizBox); if (f && f.contentWindow.epOneStart) f.contentWindow.epOneStart(); else { f && f.remove(); bizShow(true); } }; },
  shown: () => page === 'biz' && !document.hidden,
  count: n => bizBadge(n),
  menu(o) { const j = JSON.stringify(o); if (!S || j === JSON.stringify(BZ)) return; BZ = o; store.set('bizmenu', o); repaint(); },
  tap() { if (menuOpen) openMenu(false); },
  account() { go('more'); },
  app: native && native.save ? {
    permission: () => 'granted', askPermission() {}, notify() {}, session() {}, bioState: () => 'unavailable', bioSet() {}, toast,
    getSeen: me => store.get('bizseen_' + me), setSeen(me, j) { store.set('bizseen_' + me, j); try { native.bizSeen(JSON.stringify(Object.entries(JSON.parse(j)).map(([k, v]) => k + ':' + v))); } catch {} },
    save: (n, t, b) => native.save(String(n), String(t), String(b))
  } : null
};
/* ---------- fingerprint lock (phone app only) ---------- */
function lockCard() {
  if (!native || !native.lockState) return '';
  const s = native.lockState();
  return `<section class="sec"><h2>Lock this app</h2><p class="sub">${s === 'on' ? 'On. The phone asks for your fingerprint, face or screen lock when you open the app.' : s === 'off' ? 'Ask for your fingerprint, face or screen lock each time the app is opened.' : "Set a screen lock in your phone's settings first, then come back here."}</p>${s === 'none' ? '' : `<button class="btn w" data-lock="${s === 'on' ? 0 : 1}" style="margin-top:14px">${s === 'on' ? 'Turn off' : 'Turn on'}</button>`}</section>`;
}
window.epLockDone = () => { if (page === 'more') render(); };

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
  closeLead(true); openKey = k; if (!history.state || !history.state.lead) history.pushState({ lead: 1 }, '');
  const n = num(l.phone), el = document.createElement('div'); el.className = 'sheet'; el.id = 'lead';
  const info = [['Phone', l.phone], ['Area', l.area], ['City', l.city], ['Wants', l.product], ['Water now', l.brand], ['Source water', l.water], ['Came from', l.source + (l.page ? ' ' + l.page : '')], ['Received', when(l.at)]].filter(x => x[1]);
  el.innerHTML = `<form class="panel" role="dialog" aria-modal="true" aria-label="Lead details"><div class="bar" style="margin-left:-10px"><button type="button" class="icon" id="back" aria-label="Back to the list">${I.back}</button><h2>${esc(l.name || 'No name')}</h2></div>
    ${n ? `<div class="big"><a class="btn go" href="tel:+${n}">${I.call}Call</a><a class="btn wa" href="https://wa.me/${n}" target="_blank" rel="noopener">${I.chat}WhatsApp</a></div>` : '<p class="note">This phone number is incomplete, so this lead cannot be called.</p>'}
    <dl>${info.map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl>
    <div class="big"><a class="btn" href="${esc(mapTo(l))}" target="_blank" rel="noopener">${I.pin}${l.place ? 'Directions' : 'Find area'}</a><button type="button" class="btn" id="gps">${I.pin}${l.place ? 'Fix location' : 'Save location'}</button></div>
    <p class="sub">${l.place ? `Location saved by ${esc(l.place.by)}, ${when(l.place.at)}, exact to about ${l.place.acc} m.` : 'At the customer? Save the location, so anyone can find the place next time.'}</p>
    ${jobsOf(l).map(j => `<button type="button" class="mini" data-j="${esc(j.id)}"><span><b>${esc(j.type)}</b>, ${esc(j.tech)}, ${day(j.date)}${j.tdsBefore !== '' ? `<br>TDS ${j.tdsBefore}${j.tdsAfter !== '' ? ' to ' + j.tdsAfter : ''}` : ''}</span><span class="tag" data-s="${esc(j.status)}">${esc(j.status)}</span></button>`).join('')}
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
    if (r.ok) { toast('Saved in the sheet'); if (set.status === 'Survey booked' && n && !jobsOf(l).some(j => JOPEN.includes(j.status))) jobForm({ lead: r.lead, booked: true, date: r.lead.follow }); else history.back(); }
    else if (r.error === 'changed') openLead(k);
    else { b.disabled = false; b.textContent = 'Save'; }
  };
  if (!isTech()) api('history', { key: k }).then(r => {
    if (openKey === k && r.ok && r.items.length) $('#hist').innerHTML = '<li><b>History</b></li>' + r.items.map(h => `<li>${esc(h.what)}: ${esc(h.what === 'Follow-up' ? day(h.to) || 'cleared' : h.to || 'cleared')}<span>${esc(h.by)}, ${when(h.at)}</span></li>`).join('');
  });
}
/* ---------- jobs ---------- */
const findJob = id => J.jobs.find(j => j.id === id);
const putJob = j => { J.jobs = findJob(j.id) ? J.jobs.map(x => x.id === j.id ? j : x) : [j, ...J.jobs]; if (j.place) D.leads = D.leads.map(l => l.key === j.lead || (num(l.phone) && num(l.phone) === num(j.phone)) ? { ...l, place: j.place } : l); store.set('jobs', J); };
function panel(key, label, html) {
  closeLead(true); openKey = key; if (!history.state || !history.state.lead) history.pushState({ lead: 1 }, '');
  const el = document.createElement('div'); el.className = 'sheet'; el.id = 'lead'; el.innerHTML = `<form class="panel" role="dialog" aria-modal="true" aria-label="${label}">${html}</form>`;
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
  const o = id ? findJob(id) : null, l = lead || {}, v = o || { type: 'Water test', date: date && date >= today() ? date : plus(1), time: '', user: J.techs.length === 1 ? J.techs[0].user : '', name: l.name || '', phone: num(l.phone || '') ? '+' + num(l.phone) : '', address: lead ? place(l) : '', instructions: '' };
  const f = (n, t, x) => `<label class="l" for="${n}">${t}</label>${x}`;
  const el = panel('job:' + (id || 'new'), o ? 'Change job' : 'New job', `${top(o ? 'Change job' : booked ? 'Book the visit' : 'New job')}
    ${J.techs.length ? '' : `<p class="note">There are no technicians yet. ${S.me.role === 'Admin' ? 'Add one first in Account, with "Technician" access.' : 'Ask Rahim to add one.'}</p>`}
    ${f('ju', 'Technician', `<select class="f" id="ju"><option value="">Choose</option>${J.techs.map(t => `<option value="${esc(t.user)}"${t.user === v.user ? ' selected' : ''}>${esc(t.name)}</option>`).join('')}</select>`)}
    ${f('jy', 'Work', `<select class="f" id="jy">${J.types.map(t => `<option${t === v.type ? ' selected' : ''}>${t}</option>`).join('')}</select>`)}
    <div class="big" style="margin:0"><div>${f('jd', 'Date', `<input class="f" type="date" id="jd" value="${v.date}" required>`)}</div><div>${f('jh', 'Time', `<input class="f" type="time" id="jh" value="${v.time}">`)}</div></div>
    ${f('jn', 'Customer', `<input class="f" id="jn" value="${esc(v.name)}" maxlength="80" required>`)}${f('jp', 'Phone', `<input class="f" id="jp" type="tel" value="${esc(v.phone)}" required>`)}
    ${f('ja', 'Address', `<input class="f" id="ja" value="${esc(v.address)}" maxlength="200" placeholder="House, street, block, area">`)}${f('ji', 'Instructions for the technician', `<textarea class="f" id="ji" maxlength="500">${esc(v.instructions)}</textarea>`)}
    <p class="err" role="alert" id="je"></p>${booked ? '<button type="button" class="link" id="later">Not now</button>' : ''}<div class="save"><button class="btn go w" id="sv">${o ? 'Save changes' : 'Give to technician'}</button></div>`);
  if (booked) $('#later').onclick = () => history.back();
  $('form', el).onsubmit = async e => {
    e.preventDefault(); const b = $('#sv'), was = b.textContent, k = openKey; b.disabled = true; b.textContent = 'Saving…';
    const r = await api('job', { id, set: { user: $('#ju').value, type: $('#jy').value, date: $('#jd').value, time: $('#jh').value, name: $('#jn').value, phone: $('#jp').value, address: $('#ja').value, instructions: $('#ji').value, lead: o ? o.lead : l.key || '' } });
    if (r.ok) putJob(r.job); if (openKey !== k) return;
    if (r.ok) { toast(`${r.job.id} given to ${r.job.tech}`); history.back(); } else { $('#je').textContent = ERR[r.error] || ERR.failed; b.disabled = false; b.textContent = was; }
  };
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
  const tech = isTech(), open = JOPEN.includes(j.status), work = tech && open, n = num(j.phone), dk = 'draft_' + id, dr = work && store.get(dk) || {}, val = k => k in dr ? dr[k] : j[k];
  const photos = j.files.filter(f => f.kind === 'photo'), sign = j.files.find(f => f.kind === 'sign'), pic = (f, x) => `<figure><img data-pic="${esc(f.id)}" alt="Loading" ${pics[f.id] ? `src="${pics[f.id]}"` : ''}>${x ? `<button type="button" data-rm="${esc(f.id)}" aria-label="Remove photo">×</button>` : ''}</figure>`;
  const info = [['Job', j.id], ['When', (j.date === today() ? 'Today' : day(j.date)) + (j.time ? ', ' + clock(j.time) : '')], ['Technician', tech ? '' : j.tech], ['Address', j.address], ['Phone', j.phone], ['Instructions', j.instructions], ['Started', j.started && when(j.started)], ['Finished', j.finished && when(j.finished)], ['Started at', !tech && j.startAt], ...(work ? [] : [['TDS before', j.tdsBefore], ['TDS after', j.tdsAfter], ['Notes', j.notes], ['Signed by', j.signedBy]])].filter(x => x[1] !== '' && x[1]);
  const started = j.status === 'Started';
  const el = panel('job:' + id, 'Job details', `${top(esc(j.name))}<div class="row" style="margin:2px 0 14px"><b>${esc(j.type)}</b><span class="tag" data-s="${esc(j.status)}">${esc(j.status)}</span></div>
    ${open ? `<div class="big"><a class="btn go" href="tel:+${n}">${I.call}Call</a><a class="btn wa" href="https://wa.me/${n}" target="_blank" rel="noopener">${I.chat}WhatsApp</a><a class="btn" href="${esc(mapTo(j))}" target="_blank" rel="noopener">${I.pin}${j.place ? 'Directions' : 'Find area'}</a><button type="button" class="btn" id="gps">${I.pin}${j.place ? 'Fix location' : 'Save location'}</button></div>
    <p class="sub">${j.place ? `Location saved by ${esc(j.place.by)}, exact to about ${j.place.acc} m.` : 'No saved location yet.'}</p>` : ''}
    <dl style="margin-top:14px">${info.map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl>
    ${work && started || work && j.status === 'Problem' ? `<div class="big" style="margin:0"><div><label class="l" for="t1">TDS before</label><input class="f" id="t1" inputmode="numeric" data-d="tdsBefore" value="${esc(val('tdsBefore'))}"></div><div><label class="l" for="t2">TDS after</label><input class="f" id="t2" inputmode="numeric" data-d="tdsAfter" value="${esc(val('tdsAfter'))}"></div></div>` : ''}
    ${work ? `<label class="l" for="tn">Notes</label><textarea class="f" id="tn" data-d="notes" maxlength="1000" placeholder="What you did, or what the problem is">${esc(val('notes'))}</textarea>` : ''}
    ${work && started || photos.length ? `<label class="l">Photos</label><div class="pics" id="pics">${photos.map(f => pic(f, work)).join('')}${work && photos.length < 8 ? `<label class="add">${I.cam}Add photo<input type="file" accept="image/*" id="ph" hidden></label>` : ''}</div>` : ''}
    ${work && started ? `<label class="l" for="sn">Customer signature</label>${sign ? `<div class="pics sg">${pic(sign)}</div>` : ''}<input class="f" id="sn" data-d="signedBy" placeholder="Name of the person signing" maxlength="80" value="${esc(val('signedBy'))}"><canvas id="pad" width="880" height="360" aria-label="Signature area"></canvas><div class="quick"><button type="button" id="clr">Clear</button><button type="button" id="ssv">${sign ? 'Replace signature' : 'Save signature'}</button></div>` : !work && sign ? `<label class="l">Customer signature</label><div class="pics sg">${pic(sign)}</div>` : ''}
    ${work ? `<button type="button" class="link" data-go="Problem" style="color:var(--red)">Report a problem</button>` : ''}
    ${!tech && open ? `<div class="big"><button type="button" class="btn" id="chg">Change</button><button type="button" class="btn" id="cnl" style="color:var(--red);border-color:var(--red)">Cancel job</button></div>` : ''}
    ${work ? `<div class="save">${started ? '<button type="button" class="btn go w" data-go="Completed">' + I.done + 'Complete job</button>' : `<div class="big" style="margin:0">${j.status !== 'On the way' ? '<button type="button" class="btn" data-go="On the way">On the way</button>' : ''}<button type="button" class="btn go" data-go="Started" ${j.status === 'On the way' ? 'style="grid-column:1/-1"' : ''}>I have arrived</button></div>`}<p class="sub" style="margin-top:6px">${started ? '' : j.place ? '"I have arrived" records your arrival time and place.' : '"I have arrived" also saves the location of this place.'}</p></div>` : ''}`);
  loadPics(j);
  $('form', el).onsubmit = e => e.preventDefault();
  el.addEventListener('click', e => { if (e.target.dataset.pic) e.target.parentElement.classList.toggle('zoom'); });
  if ($('#gps')) $('#gps').onclick = e => saveGps(e.currentTarget, { job: id }, p => { putJob({ ...findJob(id), place: p }); openJob(id); });
  if ($('#chg')) $('#chg').onclick = () => jobForm({ id });
  if ($('#cnl')) $('#cnl').onclick = async e => { const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Tap again to cancel'; return; } b.disabled = true; const r = await api('job', { id, cancel: true }); if (r.ok) { putJob(r.job); toast('Job cancelled'); history.back(); } else { b.disabled = false; toast(ERR[r.error] || ERR.failed); } };
  if (!work) return;
  const typed = () => { const o = {}; el.querySelectorAll('[data-d]').forEach(i => o[i.dataset.d] = i.value.trim()); return o; };
  el.addEventListener('input', () => store.set(dk, typed()));
  el.querySelectorAll('[data-go]').forEach(b => b.onclick = async () => {
    const to = b.dataset.go, set = { ...typed(), status: to }, old = b.innerHTML;
    if (to === 'Completed' && !b.dataset.sure) { const miss = [set.tdsBefore === '' && 'TDS before', set.tdsAfter === '' && 'TDS after', !photos.length && 'photo', !sign && 'signature'].filter(Boolean); if (miss.length) { b.dataset.sure = 1; b.textContent = 'Complete anyway'; return toast('Still missing: ' + miss.join(', ')); } }
    b.disabled = true;
    if (to === 'Started') { b.textContent = 'Finding you…'; try { set.at = await whereAmI(); } catch (e) { toast(e === 'gpsoff' ? ERR.gpsoff : 'Location not found. You can save it later on this page.'); } }
    b.textContent = 'Saving…';
    const r = await api('work', { id, set });
    if (r.ok) { putJob(r.job); store.set(dk, null); if (openKey === 'job:' + id) { if (to === 'Completed') { toast('Job completed'); history.back(); } else openJob(id); } }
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
addEventListener('popstate', e => { if (openKey) return closeLead(); const p = e.state && e.state.p || (isTech() ? 'jobs' : 'leads'); if (S && p !== page) { page = p; openMenu(false); render(); if (p === 'more' && S.me.role === 'Admin') getTeam(); } });
addEventListener('keydown', e => { if (e.key === 'Escape' && openKey) history.back(); });

/* ---------- taps ---------- */
app.addEventListener('click', async e => {
  const a = e.target.closest('#tabs a'); if (a) { e.preventDefault(); return goBiz(a.getAttribute('href')); }
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.lock) native.lockSet(t.dataset.lock === "1");
  else if ('job' in t.dataset) openJob(t.closest('.lead').dataset.j);
  else if ('newjob' in t.dataset) jobForm({});
  else if (t.dataset.jf) { jf = t.dataset.jf; render(); }
  else if (t.dataset.tab) { tab = t.dataset.tab; render(); }
  else if (t.id === 'mb') openMenu(!menuOpen);
  else if (t.dataset.do) goBiz(t.dataset.do);
  else if (t.dataset.page) go(t.dataset.page);
  else if ('open' in t.dataset) openLead(t.closest('.lead').dataset.k);
  else if (t.id === 'ref') load(true);
  else if (t.id === 'out') { api('logout'); signOut(); }
  else if (t.dataset.t) {
    const user = t.closest('.user').dataset.u, op = t.dataset.t;
    if (op === 'code' && !t.dataset.sure) { t.dataset.sure = 1; t.textContent = 'Tap again to confirm'; return; }
    t.disabled = true; teamDone(await api('teamSave', { op, user }), user);
  }
});
app.addEventListener('submit', async e => {
  if (e.target.id !== 'add') return; e.preventDefault();
  const user = $('#au').value.trim().toLowerCase(); $('#add button').disabled = true;
  const r = await api('teamSave', { op: 'add', user, name: $('#an').value, role: $('#ar').value });
  if (r.ok) { teamDone(r, user); load(); } else { $('#add button').disabled = false; toast(ERR[r.error] || ERR.failed); }
});
app.addEventListener('change', async e => {
  const user = e.target.dataset.role; if (!user) return;
  e.target.disabled = true;
  const r = await api('teamSave', { op: 'role', user, role: e.target.value });
  if (r.ok) { teamDone(r, user); load(); toast('Access changed. They sign in again to use it.'); } else { toast(ERR[r.error] || ERR.failed); getTeam(); }
});
async function getTeam() { const r = await api('team'); if (r.ok) { team = r.team; if (page === 'more' && !($('#an') || {}).value) render(); } }
function teamDone(r, user) { if (!r.ok) return toast(ERR[r.error] || ERR.failed), render(); team = r.team; newCode = r.code ? { user, code: r.code } : null; if (S) { render(); scrollTo(0, 0); } }
app.addEventListener('input', e => { if (e.target.id === 'q') { q = e.target.value; $('#list').innerHTML = list(); } });
app.addEventListener('change', async e => {
  const t = e.target;
  if (t.id === 'fs') { fs = t.value; $('#list').innerHTML = list(); }
  else if (t.id === 'fp') { fp = t.value; $('#list').innerHTML = list(); }
  else if (t.id === 'jt') { jt = t.value; render(); }
  else if (t.id === 'range') { range = t.value; render(); }
  else if ('quick' in t.dataset) {
    const l = find(t.closest('.lead').dataset.k), v = t.value; t.dataset.s = v; t.disabled = true;
    const r = await save(l, { status: v });
    if (r.ok) toast(`${l.name}: ${v || 'New'}, saved`);
    if (r.ok && v === 'Survey booked' && num(l.phone) && !openKey && !jobsOf(l).some(j => JOPEN.includes(j.status))) return render(), jobForm({ lead: r.lead, booked: true, date: r.lead.follow });
    if (!openKey) render();
  }
});

/* ---------- staying up to date ---------- */
async function checkVersion() {
  try { const v = (await (await fetch('version.txt?' + Date.now(), { cache: 'no-store' })).text()).trim(); if (/^[\w.-]{1,20}$/.test(v) && v !== window.APP_VERSION && !openKey && sessionStorage.tried !== v) { sessionStorage.tried = v; location.replace('./?v=' + v); } } catch {}
}
setInterval(() => { if (!document.hidden) load(); }, 60000);
setInterval(() => { if (!document.hidden) checkVersion(); }, 600000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { load(); checkVersion(); } });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
tellPhone();
render(); if (S) load(!D.leads.length); checkVersion();
})();
