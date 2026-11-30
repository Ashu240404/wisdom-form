/* WISDOM FORUM — shared site script: navigation, forms → database, events, knowledge hub,
   gallery, ID cards with QR verification, and the admin dashboard. */
{
/* ---- Settings: change these when the site moves to its own domain ---- */
const SITE_URL = 'https://claude.ai/artifact/LHNnQtTDFYvjVE8m9Wdnh2';   // QR codes point here: SITE_URL + '#verify-<ID>'
const CARD_VALID_YEARS = 1;                                    // ID card validity after issue
const QR_LIB = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl = u => /^https:\/\//i.test(String(u || '')) ? String(u) : '';
const fmtDate = d => { if (!d) return ''; const x = new Date(d); return isNaN(x) ? esc(d) : x.toLocaleDateString('en-IN', {day:'numeric', month:'short', year:'numeric'}); };
const page = document.body.dataset.page;

/* ---- mobile menu ---- */
const menu = $('.menu'), mnav = $('#mnav');
if (menu) menu.addEventListener('click', () => { const o = mnav.classList.toggle('open'); menu.setAttribute('aria-expanded', o); menu.textContent = o ? 'CLOSE' : 'MENU'; document.body.style.overflow = o ? 'hidden' : ''; });
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---- text scramble (decode effect) ---- */
const GLYPHS = '/\\^#*{}[]<>=+-_?\u2265|~';
function scramble(el, dur = 1100) {
  if (reduce) return;
  const nodes = []; const walk = n => { for (const c of n.childNodes) { if (c.nodeType === 3 && c.textContent.trim()) nodes.push([c, c.textContent]); else if (c.nodeType === 1) walk(c); } }; walk(el);
  if (!nodes.length || el._scr) return; el._scr = 1;
  const t0 = performance.now();
  const step = now => { const p = Math.min(1, (now - t0) / dur);
    for (const [n, txt] of nodes) { let out = ''; for (let i = 0; i < txt.length; i++) { const ch = txt[i]; if (ch === ' ' || ch === '\n') { out += ch; continue; } const rev = i / txt.length < p * 1.15 - .1; out += rev ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0]; } n.textContent = out; }
    if (p < 1) requestAnimationFrame(step); else { nodes.forEach(([n, t]) => n.textContent = t); el._scr = 0; } };
  requestAnimationFrame(step);
}
const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; const el = e.target; if (el.hasAttribute('data-scramble')) { if (!el.dataset.wait) scramble(el); } else el.classList.add('in'); io.unobserve(el); }), { threshold: .25, rootMargin: '0px 0px -5% 0px' });
$$('[data-scramble],.reveal').forEach(el => io.observe(el));
$$('.navpill>a,.secbar a span').forEach(a => a.addEventListener('mouseenter', () => scramble(a, 450)));

/* ---- header colour over light sections ---- */
const top = $('#top');
const darkSel = '.hero,.pagehead,.dark,.navy,.techsec,.mosaic,.foot,.loader';
const hdr = () => { if (!top) return; top.style.visibility = 'hidden'; const el = document.elementFromPoint(30, 46); top.style.visibility = ''; top.classList.toggle('light', !!el && !el.closest(darkSel)); };
addEventListener('scroll', hdr, { passive: true }); addEventListener('load', hdr); setTimeout(hdr, 300);

/* ---- footer clock (IST) ---- */
const clk = $('[data-clock]');
if (clk) { const tick = () => { try { clk.textContent = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour12: false }); } catch { clk.textContent = new Date().toLocaleTimeString(); } }; tick(); setInterval(tick, 1000); }

/* hash route from QR codes: index.html#verify-WF-2026-0001 */
if (location.hash.startsWith('#verify-') && page !== 'verify') location.replace('verify.html#' + location.hash.slice(8));

/* ---- backend connection (artifact database) ---- */
let B;
function backend() {
  return B ||= (async () => {
    for (let i = 0; i < 30 && !window.claude?.use; i++) await new Promise(r => setTimeout(r, 100));
    if (!window.claude?.use) return {};
    const t = ms => new Promise(r => setTimeout(() => r(null), ms));
    try {
      const [db, user] = await Promise.all([Promise.race([claude.use('db'), t(10000)]), Promise.race([claude.use('user'), t(10000)])]);
      let uid = null, admin = false;
      try { uid = user ? await user.id() : null; } catch {}
      try { admin = user ? !!(await user.canEdit()) : false; } catch {}
      return { db, user, uid, admin };
    } catch { return {}; }
  })();
}

function say(box, ok, text) { if (!box) return; box.className = 'msg show ' + (ok ? 'ok' : 'err'); box.textContent = text; box.scrollIntoView({block:'nearest', behavior:'smooth'}); }
const NO_BACKEND = 'Online submission is not available in this view. Please sign in to claude.ai with an account that has Contributor access, or use the contact details on the Contact page.';

/* ---- images ---- */
async function loadImg(src) { const img = new Image(); await new Promise((r, j) => { img.onload = r; img.onerror = j; img.src = src; }); return img; }
async function resizeFile(file, max, q = .82, portrait = false) {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImg(url);
    let sx = 0, sy = 0, sw = img.width, sh = img.height, w, h;
    if (portrait) { const r = 5 / 6; if (sw / sh > r) { sw = sh * r; sx = (img.width - sw) / 2; } else { sh = sw / r; sy = (img.height - sh) / 2; } w = 300; h = 360; }
    else { const s = Math.min(1, max / Math.max(sw, sh)); w = Math.round(sw * s); h = Math.round(sh * s); }
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    c.getContext('2d').drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
    return c.toDataURL('image/jpeg', q);
  } finally { URL.revokeObjectURL(url); }
}
$$('input[type=file][data-photo]').forEach(inp => inp.addEventListener('change', async () => {
  const f = inp.files[0], form = inp.form, pv = form.querySelector('.pv');
  if (!f) return;
  if (!/^image\//.test(f.type)) { inp.value = ''; return; }
  const portrait = inp.dataset.photo === 'portrait';
  const data = await resizeFile(f, portrait ? 360 : 1100, portrait ? .85 : .78, portrait);
  inp.dataset.value = data;
  if (pv) pv.style.backgroundImage = `url("${data}")`;
}));

/* ---- generic form submit ---- */
function collect(form) {
  const o = {};
  for (const el of form.elements) {
    if (!el.name || el.type === 'submit' || el.type === 'button') continue;
    if (el.type === 'file') { if (el.dataset.value) o[el.name] = el.dataset.value; continue; }
    if (el.type === 'checkbox') { if (el.dataset.multi !== undefined) { (o[el.name] ||= []); if (el.checked) o[el.name].push(el.value); } else o[el.name] = el.checked; continue; }
    if (el.type === 'radio') { if (el.checked) o[el.name] = el.value; continue; }
    o[el.name] = el.value.trim();
  }
  return o;
}
async function submitForm(form) {
  const box = form.querySelector('.msg'), btn = form.querySelector('[type=submit]');
  const kind = form.dataset.kind, list = form.dataset.mode === 'list';
  const multi = form.querySelector('[data-multi][data-need]');
  if (multi && !$$(`[name="${multi.name}"]:checked`, form).length) { say(box, false, 'Please select at least one option under “' + (multi.closest('fieldset')?.querySelector('legend')?.textContent || 'categories') + '”.'); return; }
  const photo = form.querySelector('input[type=file][required]');
  if (photo && !photo.dataset.value) { say(box, false, 'Please add your photograph.'); return; }
  btn.disabled = true; const label = btn.textContent; btn.textContent = 'Submitting…';
  try {
    const { db, uid } = await backend();
    if (!db || !uid) { say(box, false, NO_BACKEND); return; }
    const data = collect(form); data.submittedAt = new Date().toISOString();
    const ref = db.doc(kind + '/' + uid);
    const cur = await ref.get(); const old = cur.exists ? cur.data() : null;
    if (list) {
      data.status = 'new';
      const items = [...(old?.items || []), data].slice(-50);
      await ref.set({ items, updatedAt: data.submittedAt });
    } else {
      const keep = old ? { status: old.status, memberId: old.memberId, issuedAt: old.issuedAt, validUntil: old.validUntil } : { status: 'pending' };
      Object.keys(keep).forEach(k => keep[k] === undefined && delete keep[k]);
      await ref.set({ ...data, ...keep, status: keep.status || 'pending' });
    }
    say(box, true, form.dataset.done || 'Thank you. Your submission has been received.');
    if (!list) form.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=hidden]),textarea').forEach(e => { if (e.type !== 'file') e.value = e.value; });
    else form.reset();
    document.dispatchEvent(new CustomEvent('wf:submitted', { detail: { kind } }));
  } catch (e) {
    say(box, false, e?.code === 'invalid_argument' ? 'Your account can view this site but cannot submit forms here. ' + NO_BACKEND.split('. ').slice(1).join('. ') : e?.code === 'quota_exceeded' ? 'The registration store is full. Please contact the WISDOM FORUM team.' : 'Something went wrong while submitting. Please try again in a moment.');
  } finally { btn.disabled = false; btn.textContent = label; }
}
$$('form[data-kind]').forEach(f => f.addEventListener('submit', e => { e.preventDefault(); if (f.reportValidity()) submitForm(f); }));

/* ---- dialogs ---- */
function openDialog(id) { const d = $('#' + id); d.classList.add('open'); d.querySelector('input,button,select,textarea')?.focus(); }
function closeDialog(d) { d.classList.remove('open'); }
$$('.dialog').forEach(d => { d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) closeDialog(d); }); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') $$('.dialog.open').forEach(closeDialog); });

/* ---- live data helper with 10 s time limit ---- */
function live(q, el, render, emptyText) {
  let done = false;
  const timer = setTimeout(() => { if (!done) el.innerHTML = `<div class="empty">${esc(emptyText || 'Content could not be reached yet. Please check back shortly.')}</div>`; }, 10000);
  return q.onSnapshot(s => { if (!s.metadata.fromCache) { done = true; clearTimeout(timer); } render(s.docs.map(d => ({ id: d.id, ...d.data() }))); },
    () => { done = true; clearTimeout(timer); el.innerHTML = `<div class="empty">${esc(emptyText || 'Content is not available right now.')}</div>`; });
}

/* ---- QR + ID card ---- */
let qrP;
function qrLib() { return qrP ||= new Promise((r, j) => { if (window.QRCode) return r(); const s = document.createElement('script'); s.src = QR_LIB; s.onload = r; s.onerror = j; document.head.appendChild(s); }); }
async function qrCanvas(text) {
  await qrLib(); const d = document.createElement('div');
  new QRCode(d, { text, width: 220, height: 220, colorDark: '#141a24', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.M });
  return d.querySelector('canvas');
}
function rr(x, ctx, X, Y, W, H, R) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(X, Y, W, H, R) : ctx.rect(X, Y, W, H); }
async function drawCard(m, kindLabel) {
  const W = 640, H = 1010, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#141a24'; x.fillRect(0, 0, W, 190);
  x.fillStyle = '#d23b2c'; x.fillRect(0, 190, W, 8);
  x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '500 46px "Inter Tight", Inter, sans-serif'; x.fillText('WISDOM FORUM', W / 2, 92);
  x.fillStyle = '#e5503f'; x.font = '500 20px "JetBrains Mono", monospace'; x.fillText('GLOBAL KNOWLEDGE COLLECTION HUB', W / 2, 132);
  x.fillStyle = '#c9d8ec'; x.font = '600 20px Inter, sans-serif'; x.fillText((kindLabel || 'MEMBER') + ' IDENTITY CARD', W / 2, 168);
  const PW = 220, PH = 264, PX = (W - PW) / 2, PY = 228;
  x.fillStyle = '#d23b2c'; rr(0, x, PX - 7, PY - 7, PW + 14, PH + 14, 18); x.fill();
  x.fillStyle = '#eef3f8'; rr(0, x, PX, PY, PW, PH, 12); x.fill();
  if (m.photo) { try { const img = await loadImg(m.photo); x.save(); rr(0, x, PX, PY, PW, PH, 12); x.clip(); x.drawImage(img, PX, PY, PW, PH); x.restore(); } catch {} }
  x.fillStyle = '#141a24'; x.font = '500 38px "Inter Tight", Inter, sans-serif'; x.fillText(String(m.fullName || '').slice(0, 30), W / 2, 550);
  x.fillStyle = '#d23b2c'; x.font = '500 25px Inter, sans-serif'; x.fillText(String(m.category || m.membershipCategory || '').slice(0, 36), W / 2, 590);
  x.fillStyle = '#4a5b72'; x.font = '22px Inter, sans-serif';
  x.fillText([m.city, m.country].filter(Boolean).join(', ').slice(0, 44), W / 2, 626);
  x.textAlign = 'left'; x.fillStyle = '#10223a'; x.font = '600 22px Inter, sans-serif';
  const rows = [['ID No.', m.memberId], ['Issued', fmtDate(m.issuedAt)], ['Valid until', fmtDate(m.validUntil)]];
  rows.forEach((r, i) => { x.fillStyle = '#4a5b72'; x.font = '20px Inter, sans-serif'; x.fillText(r[0], 50, 690 + i * 52); x.fillStyle = '#141a24'; x.font = '700 24px Inter, sans-serif'; x.fillText(r[1] || '', 50, 716 + i * 52); });
  try { const q = await qrCanvas(SITE_URL + '#verify-' + m.memberId); x.drawImage(q, W - 50 - 190, 666, 190, 190); } catch {}
  x.fillStyle = '#141a24'; x.fillRect(0, H - 92, W, 92); x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '600 21px Inter, sans-serif';
  x.fillText('Scan the QR code to verify this card', W / 2, H - 52); x.font = '18px Inter, sans-serif'; x.fillStyle = '#98a2b3'; x.fillText('Connect Knowledge · Empower People · Build Partnerships', W / 2, H - 24);
  return c;
}
async function showCard(holder, m, kindLabel) {
  holder.innerHTML = '<p class="note">Preparing card…</p>';
  const c = await drawCard(m, kindLabel); c.style.width = '320px'; c.style.maxWidth = '100%'; c.style.borderRadius = '16px'; c.style.boxShadow = '0 10px 30px rgba(0,0,0,.18)';
  c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'WISDOM FORUM ID card for ' + (m.fullName || ''));
  holder.innerHTML = ''; holder.appendChild(c);
  const b = document.createElement('button'); b.className = 'btn green'; b.type = 'button'; b.textContent = 'Download ID card (PNG)'; b.style.marginTop = '14px';
  const note = document.createElement('p'); note.className = 'note';
  b.onclick = async () => {
    try { const dl = await claude.use('downloads'); if (!dl) throw 0; const blob = await new Promise(r => c.toBlob(r, 'image/png'));
      await dl.save({ filename: 'WISDOM-FORUM-' + m.memberId + '.png', data: blob }); note.textContent = 'Saved.'; }
    catch { note.textContent = 'Download is not available here. You can take a screenshot of the card instead.'; }
  };
  const wrap = document.createElement('div'); wrap.append(b, note); holder.appendChild(wrap);
}

/* ---- member / advisor status panels ---- */
async function statusPanel(kind, el, label) {
  if (!el) return;
  const { db, uid } = await backend(); if (!db || !uid) return;
  db.doc(kind + '/' + uid).onSnapshot(s => {
    if (!s.exists) { el.hidden = true; return; }
    const m = s.data(); el.hidden = false;
    if (m.status === 'approved' && m.memberId) {
      el.innerHTML = `<h3>Your ${esc(label.toLowerCase())} registration is approved</h3><p>ID number <b>${esc(m.memberId)}</b>. Your ID card is below.</p><div class="cardhold"></div>`;
      showCard(el.querySelector('.cardhold'), { ...m, category: kind === 'advisors' ? 'Global Advisor' : m.membershipCategory }, label.toUpperCase());
    } else if (m.status === 'revoked') el.innerHTML = `<h3>Registration status: not active</h3><p>Please contact the WISDOM FORUM team for details.</p>`;
    else el.innerHTML = `<h3>Your ${esc(label.toLowerCase())} registration has been received</h3><p><span class="pill wait">Under review</span> Submitted ${fmtDate(m.submittedAt)}. After review, your ID card will appear here and you will be informed about ID card issuance. You can update your details by submitting the form again.</p>`;
  }, () => {});
}

window.WF = { backend, esc, fmtDate, safeUrl, scramble, reduce };

/* ======================= PAGE: membership / advisors ======================= */
if (page === 'membership') statusPanel('members', $('#mystatus'), 'Member');
if (page === 'advisors') statusPanel('advisors', $('#mystatus'), 'Advisor');

/* ======================= PAGE: events ======================= */
if (page === 'events') (async () => {
  const up = $('#upcoming'), past = $('#previous');
  const { db, uid } = await backend();
  if (!db) { [up, past].forEach(e => e.innerHTML = '<div class="empty">Event listings will appear here once the events calendar is connected.</div>'); return; }
  let events = [], mine = new Set();
  const render = () => {
    const today = new Date().toISOString().slice(0, 10);
    const u = events.filter(e => (e.date || '') >= today).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    const p = events.filter(e => (e.date || '') < today).sort((a, b) => b.date.localeCompare(a.date));
    up.innerHTML = u.length ? u.map(ev => eventCard(ev, true)).join('') : '<div class="empty">No upcoming events are scheduled right now. New sessions are announced here — please check back soon.</div>';
    past.innerHTML = p.length ? p.map(ev => eventCard(ev, false)).join('') : '<div class="empty">Previous events will be listed here after they take place.</div>';
    const sel = $('#evsel'); if (sel) sel.innerHTML = u.map(e => `<option value="${esc(e.id)}">${esc(e.title)} — ${fmtDate(e.date)}</option>`).join('');
  };
  const eventCard = (ev, upcoming) => {
    const d = new Date(ev.date + 'T00:00'); const link = safeUrl(ev.meetLink);
    return `<article class="event"><div class="date"><span>${isNaN(d) ? '' : d.toLocaleDateString('en-IN', { month: 'short' })}</span><b>${isNaN(d) ? '' : d.getDate()}</b><span>${isNaN(d) ? '' : d.getFullYear()}</span></div><div>
      <span class="pill">${esc(ev.category || 'Event')}</span><h3 style="margin-top:8px">${esc(ev.title)}</h3>
      <div class="meta">${fmtDate(ev.date)}${ev.time ? ' · ' + esc(ev.time) : ''}${ev.timezone ? ' ' + esc(ev.timezone) : ''} · ${esc(ev.mode || 'Google Meet')}</div>
      ${ev.topic ? `<p><b>Subject:</b> ${esc(ev.topic)}</p>` : ''}${ev.speakers ? `<p><b>Guest speakers:</b> ${esc(ev.speakers)}</p>` : ''}
      ${upcoming ? (mine.has(ev.id) ? `<p><span class="pill ok">You are registered</span> ${link ? `<a class="btn green sm" href="${esc(link)}" target="_blank" rel="noopener">Join on Google Meet</a>` : 'The meeting link will be shared before the session.'}</p>` : `<button class="btn gold sm" type="button" data-reg="${esc(ev.id)}">Register for this event</button>`) : ''}
    </div></article>`;
  };
  live(db.collection('events'), up, list => { events = list; render(); });
  if (uid) db.doc('eventregs/' + uid).onSnapshot(s => { mine = new Set((s.exists ? s.data().items || [] : []).map(i => i.eventId)); render(); }, () => {});
  document.addEventListener('click', e => { const b = e.target.closest('[data-reg]'); if (!b) return; $('#evsel').value = b.dataset.reg; openDialog('regdlg'); });
  $('#evsel')?.addEventListener('change', () => {});
  const f = $('#regform'); f?.addEventListener('submit', () => { const ev = events.find(x => x.id === $('#evsel').value); f.eventTitle.value = ev ? ev.title : ''; f.eventId.value = ev ? ev.id : ''; }, true);
})();

/* ======================= PAGE: knowledge hub ======================= */
if (page === 'knowledge') (async () => {
  const el = $('#articles'), tabs = $('#ktabs'); let all = [], cat = 'All';
  const { db } = await backend();
  if (!db) { el.innerHTML = '<div class="empty">Articles, videos and resources will appear here once publishing is connected.</div>'; return; }
  const render = () => {
    const l = all.filter(a => cat === 'All' || a.category === cat).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    el.innerHTML = l.length ? `<div class="grid two">${l.map(a => `<article class="card"><span class="pill">${esc(a.category)}</span> <span class="pill">${esc(a.type || 'Article')}</span><h3 style="margin-top:10px">${esc(a.title)}</h3><p>${esc(a.summary)}</p><p class="note" style="margin-top:8px">${esc(a.author || 'WISDOM FORUM')} · ${fmtDate(a.date)}</p><div class="btns" style="margin-top:12px"><button class="btn line sm" data-read="${esc(a.id)}">Read</button>${safeUrl(a.link) ? `<a class="btn line sm" href="${esc(safeUrl(a.link))}" target="_blank" rel="noopener">Open resource</a>` : ''}</div></article>`).join('')}</div>`
      : `<div class="empty">No ${cat === 'All' ? '' : esc(cat) + ' '}content has been published yet. Approved contributors' articles, videos and interviews will appear here.</div>`;
  };
  tabs.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; cat = b.dataset.cat; $$('button', tabs).forEach(x => x.setAttribute('aria-pressed', x === b)); render(); });
  el.addEventListener('click', e => { const b = e.target.closest('[data-read]'); if (!b) return; const a = all.find(x => x.id === b.dataset.read); const box = $('#readdlg .body');
    box.innerHTML = `<span class="pill">${esc(a.category)}</span><h2 style="margin-top:10px">${esc(a.title)}</h2><p class="note">${esc(a.author || 'WISDOM FORUM')} · ${fmtDate(a.date)}</p>${String(a.body || a.summary || '').split(/\n{2,}/).map(p => `<p>${esc(p)}</p>`).join('')}`; openDialog('readdlg'); });
  live(db.collection('articles'), el, l => { all = l; render(); });
})();

/* ======================= PAGE: gallery ======================= */
if (page === 'gallery') (async () => {
  const el = $('#gallery'), tabs = $('#gtabs'); let all = [], f = 'All';
  const { db } = await backend();
  if (!db) { el.innerHTML = '<div class="empty">Photographs and videos will be added after events take place.</div>'; return; }
  const render = () => {
    const l = all.filter(g => f === 'All' || (f === 'Videos' ? g.video : f === 'Photos' ? g.image : g.category === f)).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    el.innerHTML = l.length ? `<div class="gal">${l.map(g => `<figure>${g.image ? `<img src="${esc(g.image)}" alt="${esc(g.caption)}" loading="lazy">` : `<a href="${esc(safeUrl(g.video))}" target="_blank" rel="noopener" style="display:grid;place-items:center;aspect-ratio:4/3;background:var(--space);color:#fff;text-decoration:none;font:500 12px var(--mono);letter-spacing:.1em">▶ WATCH VIDEO</a>`}<figcaption><b>${esc(g.caption)}</b><br><span class="note">${esc(g.category)}${g.event ? ' · ' + esc(g.event) : ''}${g.date ? ' · ' + fmtDate(g.date) : ''}</span></figcaption></figure>`).join('')}</div>`
      : '<div class="empty">Photographs and videos from summits, MOU ceremonies, digital meetings and recognition events will be published here after they take place.</div>';
  };
  tabs.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; f = b.dataset.f; $$('button', tabs).forEach(x => x.setAttribute('aria-pressed', x === b)); render(); });
  live(db.collection('gallery'), el, l => { all = l.filter(g => g.image || safeUrl(g.video)); render(); });
})();

/* ======================= PAGE: verify ======================= */
if (page === 'verify') {
  const inp = $('#vid'), out = $('#vout');
  const check = async () => {
    const id = inp.value.trim().toUpperCase(); if (!id) return;
    out.innerHTML = '<p class="note">Checking…</p>';
    if (!/^[A-Z0-9-]{4,30}$/.test(id)) { out.innerHTML = '<div class="msg show err">Please enter the ID exactly as printed on the card, for example WF-2026-0001.</div>'; return; }
    const { db } = await backend();
    if (!db) { out.innerHTML = '<div class="msg show err">Verification is not available in this view. Please contact WISDOM FORUM to verify this card.</div>'; return; }
    try {
      const s = await db.doc('verified/' + id).get();
      if (!s.exists) { out.innerHTML = `<div class="msg show err">No issued card was found with ID ${esc(id)}. Please check the number or contact WISDOM FORUM.</div>`; return; }
      const v = s.data(); const expired = v.validUntil && new Date(v.validUntil) < new Date(); const ok = v.status === 'valid' && !expired;
      out.innerHTML = `<div class="card" style="display:grid;grid-template-columns:120px minmax(0,1fr);gap:18px;align-items:center;max-width:620px">
        <div style="width:120px;height:144px;border-radius:12px;border:3px solid var(--gold);background:var(--bg2) center/cover;${v.photo ? `background-image:url('${esc(v.photo)}')` : ''}"></div>
        <div><span class="pill ${ok ? 'ok' : 'wait'}">${ok ? 'Valid card' : expired ? 'Expired' : 'Not active'}</span><h3 style="margin-top:10px">${esc(v.fullName)}</h3>
        <p style="color:var(--muted)">${esc(v.category)}<br>${esc([v.city, v.country].filter(Boolean).join(', '))}<br>ID ${esc(id)} · Issued ${fmtDate(v.issuedAt)} · Valid until ${fmtDate(v.validUntil)}</p></div></div>`;
    } catch { out.innerHTML = '<div class="msg show err">Verification could not be completed right now. Please try again.</div>'; }
  };
  $('#vform').addEventListener('submit', e => { e.preventDefault(); check(); });
  const h = decodeURIComponent(location.hash.slice(1)); if (h) { inp.value = h; check(); }
}

/* ======================= PAGE: admin ======================= */
if (page === 'admin') (async () => {
  const root = $('#admin');
  const { db, admin } = await backend();
  if (!db || !admin) { root.innerHTML = '<div class="empty"><h3>Administrators only</h3><p style="margin:0 auto">This dashboard opens for the site owner and invited Editors. Sign in to claude.ai with an administrator account to manage members, advisors, events and content.</p></div>'; return; }
  $('#adminTabs').hidden = false;
  const panes = { members: 'Members', advisors: 'Advisors', requests: 'Advisory requests', eventregs: 'Event registrations', partners: 'Partnership proposals', enquiries: 'Enquiries', events: 'Events', articles: 'Knowledge hub', gallery: 'Gallery' };
  let cur = 'members', data = {}, unsub = null, lastCSV = '';
  const tabs = $('#adminTabs');
  tabs.innerHTML = Object.entries(panes).map(([k, v]) => `<button type="button" data-t="${k}" aria-pressed="${k === cur}">${v}</button>`).join('');
  tabs.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; cur = b.dataset.t; $$('button', tabs).forEach(x => x.setAttribute('aria-pressed', x === b)); load(); });
  const csv = rows => rows.map(r => r.map(c => '"' + String(c ?? '').replace(/"/g, '""') + '"').join(',')).join('\n');
  const toolbar = (n, extra = '') => `<div class="btns" style="margin:0 0 14px;align-items:center"><b>${n} record${n === 1 ? '' : 's'}</b><button class="btn line sm" data-act="csv">Copy as CSV</button>${extra}<span class="note" id="anote"></span></div>`;

  function load() {
    unsub?.(); root.innerHTML = '<p class="note">Loading…</p>';
    const col = db.collection(cur);
    unsub = live(col, root, list => { data[cur] = list; render(); }, 'Records could not be loaded.');
  }
  function render() {
    const l = data[cur] || [];
    if (cur === 'members' || cur === 'advisors') {
      const rows = l.sort((a, b) => (b.submittedAt || '').localeCompare(a.submittedAt || ''));
      lastCSV = csv([['Name', 'ID', 'Status', 'Category', 'Email', 'Mobile', 'Country', 'State', 'City', 'Profession/Designation', 'Organization', 'Expertise', 'Submitted'],
        ...rows.map(m => [m.fullName, m.memberId, m.status, cur === 'advisors' ? (m.advisoryCategories || []).join('; ') : m.membershipCategory, m.email, m.mobile, m.country, m.state, m.city, m.profession || m.designation, m.organization, m.expertise, m.submittedAt])]);
      root.innerHTML = toolbar(rows.length) + (rows.length ? `<div class="scroll"><table class="stack"><thead><tr><th>Photo</th><th>Name</th><th>${cur === 'advisors' ? 'Advisory areas' : 'Category'}</th><th>Contact</th><th>Location</th><th>Status</th><th>Actions</th></tr></thead><tbody>${rows.map(m => `<tr>
        <td><div style="width:48px;height:58px;border-radius:8px;background:var(--bg2) center/cover;${m.photo ? `background-image:url('${esc(m.photo)}')` : ''}"></div></td>
        <td><b>${esc(m.fullName)}</b><br><span class="note">${esc(m.profession || m.designation)}${m.organization ? ', ' + esc(m.organization) : ''}</span>${m.experience ? `<br><span class="note">${esc(m.experience)} yrs experience</span>` : ''}</td>
        <td>${esc(cur === 'advisors' ? (m.advisoryCategories || []).join(', ') : m.membershipCategory)}${m.expertise ? `<br><span class="note">${esc(m.expertise)}</span>` : ''}</td>
        <td>${esc(m.email)}<br>${esc(m.mobile)}</td><td>${esc([m.city, m.state, m.country].filter(Boolean).join(', '))}</td>
        <td><span class="pill ${m.status === 'approved' ? 'ok' : 'wait'}">${esc(m.status || 'pending')}</span>${m.memberId ? `<br><b>${esc(m.memberId)}</b>` : ''}</td>
        <td><div class="btns" style="margin:0;gap:6px">${m.status === 'approved' ? `<button class="btn line sm" data-act="card" data-id="${esc(m.id)}">ID card</button><button class="btn line sm" data-act="revoke" data-id="${esc(m.id)}">Revoke</button>` : `<button class="btn green sm" data-act="approve" data-id="${esc(m.id)}">Approve &amp; issue ID</button>`}<button class="btn line sm" data-act="view" data-id="${esc(m.id)}">Details</button></div></td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">No registrations yet.</div>');
      return;
    }
    if (['requests', 'eventregs', 'partners', 'enquiries'].includes(cur)) {
      const items = l.flatMap(d => (d.items || []).map((it, i) => ({ ...it, _doc: d.id, _i: i }))).sort((a, b) => (b.submittedAt || '').localeCompare(a.submittedAt || ''));
      const keys = [...new Set(items.flatMap(it => Object.keys(it)))].filter(k => !k.startsWith('_') && k !== 'consent');
      lastCSV = csv([keys, ...items.map(it => keys.map(k => Array.isArray(it[k]) ? it[k].join('; ') : it[k]))]);
      root.innerHTML = toolbar(items.length) + (items.length ? `<div class="grid two">${items.map(it => `<div class="card"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><span class="pill ${it.status === 'handled' ? 'ok' : 'wait'}">${esc(it.status || 'new')}</span><span class="note">${fmtDate(it.submittedAt)}</span></div>
        <dl style="margin:12px 0;display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 12px;font-size:14.5px">${keys.filter(k => it[k] !== undefined && it[k] !== '' && !['status', 'submittedAt', 'eventId'].includes(k)).map(k => `<dt style="color:var(--muted)">${esc(label(k))}</dt><dd style="margin:0;overflow-wrap:anywhere">${esc(Array.isArray(it[k]) ? it[k].join(', ') : it[k])}</dd>`).join('')}</dl>
        <button class="btn line sm" data-act="handled" data-doc="${esc(it._doc)}" data-i="${it._i}">${it.status === 'handled' ? 'Mark as new' : 'Mark as handled'}</button></div>`).join('')}</div>` : '<div class="empty">Nothing received yet.</div>');
      return;
    }
    if (cur === 'events') return contentPane(l, 'Event', [['title', 'Event title', 'text', 1], ['category', 'Category', ['Global Knowledge Meeting', 'Entrepreneur Advisory Session', 'Technology Webinar', 'Industry Partnership Summit', 'Educational Discussion', 'Startup Networking', 'Expert Interaction Session'], 1], ['date', 'Date', 'date', 1], ['time', 'Time', 'time', 1], ['timezone', 'Time zone', 'text', 0, 'IST'], ['mode', 'Mode', ['Google Meet', 'In person', 'Hybrid'], 1], ['topic', 'Subject / topic', 'text', 1], ['speakers', 'Guest speakers', 'text', 0], ['meetLink', 'Google Meet link (https://…)', 'url', 0]], e => `<b>${esc(e.title)}</b><br><span class="note">${fmtDate(e.date)} ${esc(e.time)} · ${esc(e.category)}</span>`);
    if (cur === 'articles') return contentPane(l, 'Item', [['title', 'Title', 'text', 1], ['category', 'Category', ['Business & Entrepreneurship', 'AI & Technology', 'Agriculture', 'Food Processing', 'Manufacturing', 'Education', 'Research & Innovation', 'Government Schemes', 'Global Business Trends', 'Social Development'], 1], ['type', 'Type', ['Article', 'Video', 'Interview', 'Educational resource'], 1], ['author', 'Author / contributor', 'text', 0], ['date', 'Publish date', 'date', 1], ['summary', 'Summary', 'text', 1], ['body', 'Full text', 'textarea', 0], ['link', 'Video or resource link (https://…)', 'url', 0]], a => `<b>${esc(a.title)}</b><br><span class="note">${esc(a.category)} · ${esc(a.type)} · ${fmtDate(a.date)}</span>`);
    if (cur === 'gallery') return contentPane(l, 'Media', [['caption', 'Caption', 'text', 1], ['category', 'Category', ['Partnership Summits', 'MOU Signing Ceremonies', 'Digital Meetings', 'Advisor Interactions', 'Technology Demonstrations', 'Business Meetings', 'Recognition Ceremonies', 'Institutional Visits'], 1], ['event', 'Event name', 'text', 0], ['date', 'Date', 'date', 0], ['image', 'Photograph', 'image', 0], ['video', 'or video link (https://…)', 'url', 0]], g => `<div style="display:flex;gap:12px;align-items:center">${g.image ? `<img src="${esc(g.image)}" alt="" style="width:72px;height:54px;object-fit:cover;border-radius:8px">` : ''}<div><b>${esc(g.caption)}</b><br><span class="note">${esc(g.category)}</span></div></div>`);
  }
  const label = k => ({ fullName: 'Name', eventTitle: 'Event', businessName: 'Business', orgName: 'Organization', orgType: 'Type', areas: 'Areas', enquiryType: 'Enquiry type' })[k] || k.replace(/([A-Z])/g, ' $1').replace(/^./, c => c.toUpperCase());
  function contentPane(l, noun, fields, line) {
    lastCSV = csv([fields.map(f => f[1]), ...l.map(r => fields.map(f => f[2] === 'image' ? (r[f[0]] ? 'yes' : '') : r[f[0]]))]);
    const input = f => { const [n, lab, t, req, ph] = f; const r = req ? ' required' : '';
      if (Array.isArray(t)) return `<label>${esc(lab)}<select name="${n}"${r}>${t.map(o => `<option>${esc(o)}</option>`).join('')}</select></label>`;
      if (t === 'textarea') return `<label>${esc(lab)}<textarea name="${n}"${r}></textarea></label>`;
      if (t === 'image') return `<label>${esc(lab)}<input type="file" accept="image/*" name="${n}"></label>`;
      return `<label>${esc(lab)}<input type="${t}" name="${n}"${r}${ph ? ` value="${esc(ph)}"` : ''}></label>`; };
    root.innerHTML = `<div class="split"><form class="form card" id="cform"><h3>Add ${noun.toLowerCase()}</h3>${fields.map(input).join('')}<button class="btn green" type="submit">Publish</button><div class="msg"></div></form>
      <div>${toolbar(l.length)}${l.length ? `<div style="display:grid;gap:10px">${l.sort((a, b) => (b.date || '').localeCompare(a.date || '')).map(r => `<div class="card" style="display:flex;justify-content:space-between;gap:12px;align-items:center;padding:14px">${line(r)}<button class="btn line sm" data-act="del" data-id="${esc(r.id)}">Delete</button></div>`).join('')}</div>` : '<div class="empty">Nothing published yet.</div>'}</div></div>`;
    $('#cform').addEventListener('submit', async e => {
      e.preventDefault(); const f = e.target, box = f.querySelector('.msg'), o = {};
      for (const fl of fields) { const el = f.elements[fl[0]]; if (fl[2] === 'image') { if (el.files[0]) o.image = await resizeFile(el.files[0], 1100, .76); } else o[fl[0]] = el.value.trim(); }
      for (const k of ['meetLink', 'link', 'video']) if (o[k] && !safeUrl(o[k])) { say(box, false, 'Links must start with https://'); return; }
      if (cur === 'gallery' && !o.image && !o.video) { say(box, false, 'Add a photograph or a video link.'); return; }
      try { await db.collection(cur).add({ ...o, createdAt: new Date().toISOString() }); f.reset(); say(box, true, 'Published.'); }
      catch (err) { say(box, false, err?.code === 'quota_exceeded' ? 'Storage is full; delete older items first.' : 'Could not publish. Please try again.'); }
    });
  }
  root.addEventListener('click', async e => {
    const b = e.target.closest('[data-act]'); if (!b) return; const act = b.dataset.act, nt = $('#anote');
    if (act === 'csv') { try { await navigator.clipboard.writeText(lastCSV); if (nt) nt.textContent = 'Copied — paste into Sheets or Excel.'; } catch { if (nt) nt.textContent = 'Copy was blocked by the browser.'; } return; }
    if (act === 'del') { if (b.dataset.sure) { await db.doc(cur + '/' + b.dataset.id).delete(); } else { b.dataset.sure = 1; b.textContent = 'Confirm delete'; } return; }
    const rec = (data[cur] || []).find(r => r.id === b.dataset.id);
    if (act === 'view') { $('#admdlg .body').innerHTML = `<h3>${esc(rec.fullName)}</h3><dl style="display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 12px">${Object.entries(rec).filter(([k]) => !['photo', 'id', 'consent'].includes(k)).map(([k, v]) => `<dt style="color:var(--muted)">${esc(label(k))}</dt><dd style="margin:0;overflow-wrap:anywhere">${esc(Array.isArray(v) ? v.join(', ') : v)}</dd>`).join('')}</dl>`; openDialog('admdlg'); return; }
    if (act === 'card') { $('#admdlg .body').innerHTML = '<div class="cardhold"></div>'; openDialog('admdlg'); showCard($('#admdlg .cardhold'), { ...rec, category: cur === 'advisors' ? 'Global Advisor' : rec.membershipCategory }, cur === 'advisors' ? 'ADVISOR' : 'MEMBER'); return; }
    if (act === 'approve') {
      b.disabled = true; b.textContent = 'Issuing…';
      try {
        const cref = db.doc('meta/counter'); const cs = await cref.get(); const c = cs.exists ? cs.data() : {};
        const key = cur === 'advisors' ? 'advisor' : 'member'; const n = (c[key] || 0) + 1; await cref.set({ ...c, [key]: n });
        const yr = new Date().getFullYear(); const memberId = (cur === 'advisors' ? 'WFA-' : 'WF-') + yr + '-' + String(n).padStart(4, '0');
        const issuedAt = new Date().toISOString(); const vu = new Date(); vu.setFullYear(vu.getFullYear() + CARD_VALID_YEARS);
        await db.doc(cur + '/' + rec.id).update({ status: 'approved', memberId, issuedAt, validUntil: vu.toISOString() });
        await db.doc('verified/' + memberId).set({ fullName: rec.fullName, category: cur === 'advisors' ? 'Global Advisor' : (rec.membershipCategory || 'Member'), city: rec.city || '', country: rec.country || '', photo: rec.photo || '', issuedAt, validUntil: vu.toISOString(), status: 'valid', holder: cur + '/' + rec.id });
      } catch { b.disabled = false; b.textContent = 'Try again'; }
      return;
    }
    if (act === 'revoke') {
      if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Confirm revoke'; return; }
      await db.doc(cur + '/' + rec.id).update({ status: 'revoked' });
      if (rec.memberId) await db.doc('verified/' + rec.memberId).update({ status: 'revoked' }).catch(() => {});
      return;
    }
    if (act === 'handled') {
      const d = (data[cur] || []).find(r => r.id === b.dataset.doc); const items = structuredClone(d.items); const it = items[+b.dataset.i];
      it.status = it.status === 'handled' ? 'new' : 'handled'; await db.doc(cur + '/' + d.id).update({ items });
    }
  });
  load();
})();
}
