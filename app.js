import { ENTRIES, SAFEZONES, ROLES, QUICK_DV } from './data.js';
import { analyze, total, search, parseDN, norm } from './engine.js';

const KEY = 'azurarp.v1';
const BOOKS = { StGB: 'StGB', StVO: 'StVO', DV: 'Dienstvorschriften', REG: 'Regelwerk', SK: 'Strafkatalog', SZ: 'Safezones' };
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const eur = n => n.toLocaleString('de-DE') + ' €';
const uid = () => 'u-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const clone = v => JSON.parse(JSON.stringify(v));

/* ---------- Profilbilder ---------- */
const svg = (bg, body) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="${bg}"/>${body}</svg>`);
const PRESETS = [
  svg('#1b4f9c', '<path d="M32 10l18 7v13c0 13-8 21-18 25-10-4-18-12-18-25V17z" fill="#fff"/><path d="M32 22l3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1z" fill="#1b4f9c"/>'),
  svg('#e8a317', '<path d="M14 12l12 10h12l12-10-3 26-15 16-15-16z" fill="#fff3d0"/><circle cx="25" cy="33" r="3" fill="#2e7d32"/><circle cx="39" cy="33" r="3" fill="#2e7d32"/><path d="M28 42h8l-4 4z" fill="#7a4b00"/>'),
  svg('#101624', '<path d="M32 8C18 18 14 36 18 56h28c4-20 0-38-14-48z" fill="#2b3550"/><path d="M22 32l8 3-7 3zm20 0l-8 3 7 3z" fill="#4fd8ff"/>'),
  svg('#0aa6c9', '<text x="32" y="41" font-family="sans-serif" font-size="24" font-weight="800" text-anchor="middle" fill="#fff">AZ</text>')
];
const safeAvatar = a => typeof a === 'string' && /^data:image\/(png|jpeg|webp|svg\+xml)[;,]/.test(a) ? a : PRESETS[0];
const safeColor = c => /^#[0-9a-f]{6}$/i.test(c) ? c : '#7f8c9d';

/* ---------- Zustand ---------- */
const fresh = () => ({
  profile: { name: 'Silent Shadow', discord: '', handle: '', avatar: PRESETS[0], dn: '[15|5]', roles: ROLES.map((r, i) => ({ id: 'r' + i, ...r })) },
  settings: { view: 'auto', cap: true },
  onboarded: false, dnConfirmed: false, selected: [], entries: null, zones: null
});
function sanitize(raw) {
  const d = fresh(), s = raw && typeof raw === 'object' ? raw : {};
  const p = { ...d.profile, ...s.profile };
  for (const k of ['name', 'discord', 'handle']) p[k] = String(p[k] ?? '').slice(0, 60);
  p.dn = parseDN(p.dn) || d.profile.dn;
  p.avatar = safeAvatar(p.avatar);
  p.roles = (Array.isArray(p.roles) ? p.roles : d.profile.roles).map(r => ({ id: String(r.id || uid()), name: String(r.name || ''), color: safeColor(r.color), active: !!r.active }));
  const list = (v, fn) => Array.isArray(v) ? v.filter(x => x && typeof x === 'object').map(fn) : null;
  return {
    profile: p,
    settings: { ...d.settings, ...s.settings },
    onboarded: !!s.onboarded, dnConfirmed: !!s.dnConfirmed,
    selected: list(s.selected, x => ({ id: String(x.id), half: !!x.half })) || [],
    entries: list(s.entries, e => ({
      id: String(e.id || uid()), book: BOOKS[e.book] ? e.book : 'StGB', cat: String(e.cat || 'Eigene'), par: String(e.par || ''),
      title: String(e.title || ''), he: Math.max(0, +e.he || 0), eur: Math.max(0, +e.eur || 0), fs: !!e.fs,
      desc: String(e.desc || ''), tags: Array.isArray(e.tags) ? e.tags.map(String) : []
    })),
    zones: list(s.zones, z => ({ id: String(z.id || uid()), name: String(z.name || ''), sub: String(z.sub || ''), color: safeColor(z.color), note: String(z.note || '') }))
  };
}
let state;
try { state = sanitize(JSON.parse(localStorage.getItem(KEY))); } catch { state = fresh(); }
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch { toast('Speichern fehlgeschlagen (Speicher voll oder gesperrt).'); }
}
const entries = () => state.entries || ENTRIES;
const zones = () => state.zones || SAFEZONES;
const byId = () => new Map(entries().map(e => [e.id, e]));
const penal = () => entries().filter(e => (e.book === 'StGB' || e.book === 'StVO') && (e.he || e.eur));
const label = e => `${e.book === 'REG' ? 'Regel' : e.book === 'SK' ? '' : e.book} ${e.par}`.trim();
const amount = e => [e.he ? `${e.he} HE` : '', e.eur ? eur(e.eur) : ''].filter(Boolean).join(' · ');
const fsBadge = '<span class="badge warn">FS weg</span>';

/* ---------- Ansicht ---------- */
const forced = new URLSearchParams(location.search).get('view');
const viewMode = () => ['pc', 'mobile'].includes(forced) ? forced
  : state.settings.view !== 'auto' ? state.settings.view
  : matchMedia('(pointer: fine)').matches ? 'pc' : 'mobile';
let route = 'start', kiText = '', kiResult = null, calcFilter = '', calcBook = 'Alle', quickQ = '', editBook = 'StGB', editFilter = '', installEvent = null;

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), 2600);
}

function renderHeader() {
  const p = state.profile, pc = viewMode() === 'pc';
  $('#header').innerHTML = `
    <div class="me">
      <img src="${esc(p.avatar)}" alt="Profilbild">
      <div>
        <div class="name">${esc(p.name)} <span class="dn">${esc(p.dn)}</span></div>
        <div class="sub">${esc([p.discord, p.handle].filter(Boolean).join(' · ') || 'Discord noch nicht eingetragen')}</div>
      </div>
    </div>
    <div class="tools">
      <button class="icon" data-go="settings" aria-label="Einstellungen" title="Einstellungen">⚙️</button>
      <button class="icon" data-act="toggle-view" title="Ansicht wechseln (Alt+O)">${pc ? '📱 Handy' : '🖥️ Overlay'}</button>
    </div>
    <div class="roles">${p.roles.filter(r => r.active).map(r => `<span class="role"><i style="background:${r.color}"></i>${esc(r.name)}</span>`).join('')}</div>`;
}
function renderNav() {
  const items = [['start', '🏠', 'Start'], ['police', '🚓', 'Polizei'], ['dv', '📋', 'Dienstv.'], ['overview', '📚', 'Übersicht']];
  $('#nav').innerHTML = items.map(([r, i, t]) => `<button data-go="${r}" class="${route === r ? 'on' : ''}"><span>${i}</span>${t}</button>`).join('');
}

function go(r) {
  if (r === 'police' && !state.dnConfirmed) return dnPrompt();
  if (location.hash.slice(1) === r) return render();
  location.hash = r;
}
function render() {
  const h = location.hash.slice(1);
  route = ['police', 'dv', 'overview', 'settings'].includes(h) ? h : 'start';
  document.body.className = viewMode();
  renderHeader(); renderNav();
  ({ start: viewStart, police: viewPolice, dv: viewDV, overview: viewOverview, settings: viewSettings })[route]();
}

/* ---------- Start ---------- */
function viewStart() {
  $('#main').innerHTML = `
    <h1>Azura RP</h1><p class="muted">Nur für das Rollenspiel · 1 HE = 1 Minute Haft</p>
    <div class="tiles">
      <button class="tile police" data-go="police"><span>🚓</span><b>Polizei</b><small>Suche, Fall-Assistent, Strafenrechner</small></button>
      <button class="tile" data-go="overview"><span>📚</span><b>Übersicht</b><small>Regelwerk, Safezones, Strafkatalog</small></button>
      <button class="tile locked" disabled><span>🔒</span><b>Admin</b><small class="badge">Coming Soon – noch nicht unterstützt</small></button>
    </div>
    ${installEvent ? '<button class="btn primary wide" data-act="install">📲 App installieren</button>' : ''}
    ${viewMode() === 'pc' ? hotkeyCard() : ''}`;
}
const hotkeyCard = () => `
  <div class="card hint">
    <b>PC-Overlay</b>
    <p>Mini-Fenster öffnen, anklicken, dann <kbd>Win</kbd>+<kbd>Ctrl</kbd>+<kbd>T</kbd> (PowerToys „Always on Top“). Transparenz: <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>+</kbd>/<kbd>−</kbd>. Roblox im Fenstermodus nutzen.</p>
    <p class="muted"><kbd>/</kbd> Suche · <kbd>Alt</kbd>+<kbd>K</kbd> Fall · <kbd>Ctrl</kbd>+<kbd>Enter</kbd> übernehmen · <kbd>Alt</kbd>+<kbd>C</kbd> Bericht · <kbd>Alt</kbd>+<kbd>R</kbd> zurücksetzen · <kbd>Alt</kbd>+<kbd>O</kbd> Ansicht</p>
    <button class="btn" data-act="popup">⧉ Mini-Fenster öffnen</button>
  </div>`;

/* ---------- Polizei ---------- */
function viewPolice() {
  const ex = 'z. B. „er ist in jemanden reingecrasht, er hat jemanden umgebracht“';
  $('#main').innerHTML = `
    <input id="quick" type="search" placeholder="🔎 Schnellsuche: Fahrerflucht, Blitzer, Geisel, RDM …" value="${esc(quickQ)}" autocomplete="off">
    <div id="quickRes"></div>
    <div class="grid">
      <section class="card">
        <h2>🧠 Fall-Assistent <small>lokal, offline</small></h2>
        <textarea id="ki" rows="3" placeholder="${esc(ex)}">${esc(kiText)}</textarea>
        <div id="kiRes"></div>
      </section>
      <section class="card">
        <h2>🧮 Strafenrechner</h2>
        <div id="sum"></div>
        <input id="calcSearch" type="search" placeholder="Verstöße filtern …" value="${esc(calcFilter)}" autocomplete="off">
        <div class="chips">${['Alle', 'StGB', 'StVO'].map(b => `<button class="chip ${calcBook === b ? 'on' : ''}" data-calcbook="${b}">${b}</button>`).join('')}</div>
        <div id="calcList" class="list"></div>
      </section>
      <section class="card">
        <h2>📋 Dienst-Schnellcheck</h2>
        <ul class="check">${QUICK_DV.map(id => byId().get(id)).filter(Boolean).map(e => `<li><b>${esc(e.par)} ${esc(e.title)}:</b> ${esc(e.desc)}</li>`).join('')}</ul>
        <button class="btn wide" data-go="dv">Alle Dienstvorschriften</button>
      </section>
    </div>`;
  renderQuick(); runKi(); renderCalc(); renderSum();
}
function renderQuick() {
  const box = $('#quickRes');
  if (!box) return;
  if (!quickQ.trim()) return (box.innerHTML = '');
  const res = search(quickQ, entries());
  const zs = zones().filter(z => norm(`safezone ${z.name} ${z.sub}`).includes(norm(quickQ.trim())));
  box.innerHTML = `<div class="card results">${zs.map(zoneCard).join('')}${res.map(e => `
    <div class="row">
      <details><summary><b>${esc(label(e))}</b> ${esc(e.title)} <span class="amt">${esc(amount(e))}</span>${e.fs ? fsBadge : ''}</summary>
        <p>${esc(e.cat)}${e.desc ? ' — ' + esc(e.desc) : ''}</p></details>
      ${(e.book === 'StGB' || e.book === 'StVO') && (e.he || e.eur) ? `<button class="btn small" data-add="${esc(e.id)}">+ Rechner</button>` : ''}
    </div>`).join('')}${!res.length && !zs.length ? '<p class="muted">Keine Treffer.</p>' : ''}</div>`;
}

function runKi() {
  const box = $('#kiRes');
  if (!box) return;
  if (!kiText.trim()) { kiResult = null; box.innerHTML = '<p class="muted">Beschreibe den Fall in ganzen Sätzen. Mehrere Taten werden zusammengerechnet.</p>'; return; }
  kiResult = analyze(kiText, entries(), ENTRIES);
  drawKi();
}
function drawKi() {
  const box = $('#kiRes'), map = byId(), { hits, hints, safezone } = kiResult;
  const t = total(hits, map, state.settings.cap);
  box.innerHTML = `
    ${hits.map((h, i) => { const e = map.get(h.id); return `
      <div class="hit">
        <div><b>${esc(label(e))}</b> ${esc(e.title)}${h.half ? ' <span class="badge">½ Versuch</span>' : ''} ${e.fs ? fsBadge : ''}</div>
        <div class="amt">${esc(amount(h.half ? { he: Math.floor(e.he / 2), eur: Math.floor(e.eur / 2) } : e) || 'keine Strafe')}</div>
        <small class="muted">erkannt: ${esc(h.words.join(', '))}${h.note ? ' · ' + esc(h.note) : ''}</small>
        ${h.alts.length ? `<div class="chips">stattdessen: ${h.alts.map(a => `<button class="chip" data-swap="${i}" data-to="${esc(a)}">${esc(map.get(a).par)} ${esc(map.get(a).title)}</button>`).join('')}</div>` : ''}
      </div>`; }).join('')}
    ${hits.length ? `
      <div class="total"><b>${t.he} HE</b><b>${eur(t.eur)}</b>${t.fs ? '<span class="badge warn">Führerschein-Entzug</span>' : ''}</div>
      ${t.limit ? `<p class="alert">§5 StGB: Obergrenze erreicht (Summe ${t.rawHe} HE / ${eur(t.rawEur)}).</p>` : ''}
      <button class="btn primary wide" data-act="take">In Rechner übernehmen</button>` : '<p class="muted">Keine Tat erkannt. Anders formulieren oder im Rechner manuell wählen.</p>'}
    ${hints.length || safezone ? `<div class="hints"><b>Auch beachten</b>${hints.map(id => { const e = map.get(id); return `<p><b>${esc(label(e))} ${esc(e.title)}</b>: ${esc(e.desc)}</p>`; }).join('')}${safezone ? '<p><b>Safezone:</b> Verstöße dort können zum temporären Serverausschluss führen.</p>' : ''}</div>` : ''}
    ${hits.length ? '<p class="muted">Vorschlag per Stichwort-Erkennung – vor dem Verhängen prüfen.</p>' : ''}`;
}

function renderCalc() {
  const box = $('#calcList');
  if (!box) return;
  const sel = new Map(state.selected.map(s => [s.id, s]));
  const q = calcFilter.trim();
  let list = q ? search(q, penal(), 60) : penal();
  if (calcBook !== 'Alle') list = list.filter(e => e.book === calcBook);
  box.innerHTML = list.map(e => `
    <div class="opt ${sel.has(e.id) ? 'on' : ''}">
      <label><input type="checkbox" data-check="${esc(e.id)}" ${sel.has(e.id) ? 'checked' : ''}>
        <span><b>${esc(label(e))}</b> ${esc(e.title)} <span class="amt">${esc(amount(e))}</span>${e.fs ? fsBadge : ''}</span></label>
      ${sel.has(e.id) ? `<button class="chip ${sel.get(e.id).half ? 'on' : ''}" data-half="${esc(e.id)}" title="Versuch/Beihilfe (§3): halbe Strafe">½</button>` : ''}
    </div>`).join('') || '<p class="muted">Keine Treffer.</p>';
}
function renderSum() {
  const box = $('#sum');
  if (!box) return;
  const map = byId(), sel = state.selected.filter(s => map.has(s.id)), t = total(sel, map, state.settings.cap);
  box.innerHTML = `
    <div class="total"><b>${t.he} HE</b><b>${eur(t.eur)}</b><span class="badge ${t.fs ? 'warn' : ''}">${t.fs ? 'Führerschein-Entzug' : 'kein FS-Entzug'}</span></div>
    ${t.limit ? `<p class="alert">⚠️ §5 StGB: Obergrenze 30 HE / 50.000 € erreicht (Summe ${t.rawHe} HE / ${eur(t.rawEur)}).</p>` : ''}
    <label class="inline"><input type="checkbox" id="cap" ${state.settings.cap ? 'checked' : ''}> auf Maximum kappen</label>
    ${sel.length ? `<div class="chips">${sel.map(s => `<button class="chip on" data-remove="${esc(s.id)}" title="Entfernen">${esc(label(map.get(s.id)))}${s.half ? ' ½' : ''} ✕</button>`).join('')}</div>` : ''}
    <div class="actions">
      <button class="btn primary" data-copy="report">📄 Bericht</button>
      <button class="btn primary" data-copy="radio">📻 Funkspruch</button>
      <button class="btn" data-act="reset">Zurücksetzen</button>
    </div>`;
}
function setSelected(list) { state.selected = list; save(); renderSum(); renderCalc(); }
function addSelected(id, half = false) {
  const map = byId(), group = [['stgb-6', 'stgb-7', 'stgb-8'], ['stgb-9', 'stgb-10'], ['stvo-7a', 'stvo-7b', 'stvo-7c', 'stvo-7d']].find(g => g.includes(id)) || [id];
  if (map.has(id)) state.selected = [...state.selected.filter(s => !group.includes(s.id)), { id, half }];
}

async function copy(kind) {
  const map = byId(), sel = state.selected.filter(s => map.has(s.id));
  if (!sel.length) return toast('Erst Verstöße auswählen.');
  const t = total(sel, map, state.settings.cap), p = state.profile;
  const line = s => { const e = map.get(s.id); return { name: `${label(e)} ${e.title}${s.half ? ' (Versuch/Beihilfe, ½)' : ''}`, amt: amount(s.half ? { he: Math.floor(e.he / 2), eur: Math.floor(e.eur / 2) } : e) }; };
  const sum = `${t.he} HE, ${eur(t.eur)}${t.fs ? ', Führerschein-Entzug' : ''}${state.settings.cap && t.limit ? ' (§5-Deckel)' : ''}`;
  const text = kind === 'radio'
    ? `${p.dn} an Zentrale: Verstöße ${sel.map(s => line(s).name).join(', ')}. Strafmaß: ${sum}. Ende.`
    : [`EINSATZBERICHT – Azura RP`, `Beamter: ${p.dn} ${p.name}`, `Datum: ${new Date().toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' })}`, '', 'Verstöße:',
      ...sel.map(s => { const l = line(s); return `• ${l.name} – ${l.amt}`; }), '', `Gesamt: ${sum}`, `Haftzeit: ${t.he} Minute(n)`].join('\n');
  try { await navigator.clipboard.writeText(text); toast('Kopiert ✔'); }
  catch { openModal(`<h2>Text kopieren</h2><textarea rows="10" readonly>${esc(text)}</textarea><button class="btn wide" data-act="close">Schließen</button>`); $('#modal textarea').select(); }
}

/* ---------- Dienstvorschriften & Übersicht ---------- */
function accordion(book, open = false) {
  const groups = {};
  entries().filter(e => e.book === book).forEach(e => (groups[e.cat] ||= []).push(e));
  return Object.entries(groups).map(([cat, list]) => `
    <details class="card" ${open ? 'open' : ''}><summary><b>${esc(cat)}</b> <span class="muted">${list.length}</span></summary>
      ${list.map(e => `<p><b>${book === 'SK' && e.par === '•' ? '•' : esc(e.par)} ${esc(e.title)}</b>${amount(e) ? ` <span class="amt">${esc(amount(e))}</span>` : ''}${e.fs ? fsBadge : ''}${e.desc ? `<br>${book === 'SK' && e.par === '•' ? '➜ ' : ''}${esc(e.desc)}` : ''}</p>`).join('')}
    </details>`).join('') || '<p class="muted">Keine Einträge.</p>';
}
const zoneCard = z => `<div class="zone" style="--z:${z.color}"><b>${esc(z.name)}</b><span>${esc(z.sub)}</span><small>${esc(z.note)}</small></div>`;
function viewDV() {
  $('#main').innerHTML = `<h1>Dienstvorschriften</h1><p class="muted">§1–§28 und RP-Regeln</p>${accordion('DV', true)}`;
}
function viewOverview() {
  $('#main').innerHTML = `
    <h1>Übersicht</h1>
    <h2>🛑 Safezones</h2><div class="zones">${zones().map(zoneCard).join('')}</div>
    <h2>📕 Regelwerk</h2>${accordion('REG')}
    <h2>⚖️ Strafkatalog (Serverteam)</h2>${accordion('SK')}
    <h2>📘 Gesetze zum Nachschlagen</h2>
    <details class="card"><summary><b>StGB</b></summary>${accordion('StGB')}</details>
    <details class="card"><summary><b>StVO</b></summary>${accordion('StVO')}</details>`;
}

/* ---------- Einstellungen ---------- */
function avatarPicker(current) {
  return `<div class="avatars">${PRESETS.map((a, i) => `<button type="button" class="av ${a === current ? 'on' : ''}" data-preset="${i}"><img src="${esc(a)}" alt="Preset ${i + 1}"></button>`).join('')}
    <label class="btn">Eigenes Bild<input type="file" accept="image/png,image/jpeg,image/webp" id="upload" hidden></label></div>`;
}
const field = (id, text, value, extra = '') => `<label>${text}<input id="${id}" value="${esc(value)}" ${extra}></label>`;
function profileFields() {
  const p = state.profile;
  return field('pName', 'Name', p.name) + field('pDiscord', 'Discord-Name', p.discord, 'placeholder="dein Discord-Name"') +
    field('pHandle', 'Discord @-Handle', p.handle, 'placeholder="@jaydo_yt" autocapitalize="off"') + avatarPicker(p.avatar);
}
function readProfile() {
  const p = state.profile, h = $('#pHandle').value.trim().replace(/^@+/, '').replace(/\s/g, '');
  p.name = $('#pName').value.trim() || 'Silent Shadow';
  p.discord = $('#pDiscord').value.trim();
  p.handle = h ? '@' + h : '';
}

function viewSettings() {
  const p = state.profile;
  $('#main').innerHTML = `
    <h1>Einstellungen</h1>
    <details class="card" open><summary><b>Profil</b></summary>
      ${profileFields()}
      ${field('pDn', 'Dienstnummer', p.dn)}
      <label>Standard-Ansicht<select id="pView">${[['auto', 'Automatisch'], ['mobile', 'Handy'], ['pc', 'PC-Overlay']].map(([v, t]) => `<option value="${v}" ${state.settings.view === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <button class="btn primary wide" data-act="save-profile">Speichern</button>
      <button class="btn wide" data-act="onboard">Einrichtung neu starten</button>
    </details>
    <details class="card"><summary><b>Dienste &amp; Rollen</b></summary>
      ${p.roles.map(r => `<div class="row role-edit">
        <input type="checkbox" data-role="${esc(r.id)}" data-key="active" ${r.active ? 'checked' : ''} aria-label="aktiv">
        <input type="color" data-role="${esc(r.id)}" data-key="color" value="${r.color}" aria-label="Farbe">
        <input data-role="${esc(r.id)}" data-key="name" value="${esc(r.name)}" aria-label="Name">
        <button class="btn small" data-delrole="${esc(r.id)}" aria-label="Löschen">🗑️</button></div>`).join('')}
      <button class="btn wide" data-act="add-role">+ Rolle</button>
    </details>
    <details class="card" id="editor" ${sessionOpen ? 'open' : ''}><summary><b>Gesetze, Regeln &amp; Safezones bearbeiten</b></summary>
      <div class="chips">${Object.entries(BOOKS).map(([k, v]) => `<button class="chip ${editBook === k ? 'on' : ''}" data-editbook="${k}">${v}</button>`).join('')}</div>
      <input id="editSearch" type="search" placeholder="Einträge filtern …" value="${esc(editFilter)}">
      <div id="editList" class="list"></div>
      <button class="btn primary wide" data-edit="new">+ Neuer Eintrag</button>
      <button class="btn danger wide" data-act="reset-data">Reset auf Screenshot-Stand</button>
    </details>
    <details class="card"><summary><b>Daten &amp; App</b></summary>
      <p class="muted">Alles bleibt nur auf diesem Gerät (localStorage).</p>
      <button class="btn wide" data-act="export">⬇️ JSON exportieren</button>
      <label class="btn wide">⬆️ JSON importieren<input type="file" accept=".json,application/json" id="import" hidden></label>
      ${installEvent ? '<button class="btn wide" data-act="install">📲 App installieren</button>' : ''}
    </details>
    ${viewMode() === 'pc' ? hotkeyCard() : ''}`;
  renderEditList();
}
let sessionOpen = false;
function renderEditList() {
  const box = $('#editList');
  if (!box) return;
  const q = norm(editFilter);
  const list = editBook === 'SZ' ? zones().map(z => ({ id: z.id, text: `${z.name} – ${z.sub}` }))
    : entries().filter(e => e.book === editBook).map(e => ({ id: e.id, text: `${e.par} ${e.title} ${amount(e)}` }));
  box.innerHTML = list.filter(x => norm(x.text).includes(q)).map(x => `<div class="row"><span>${esc(x.text)}</span><button class="btn small" data-edit="${esc(x.id)}">✏️</button></div>`).join('');
}

function editor(id) {
  const isZone = editBook === 'SZ', isNew = id === 'new';
  const item = isNew ? (isZone ? { id: uid(), name: '', sub: '', color: '#7f8c9d', note: SAFEZONES[0].note }
    : { id: uid(), book: editBook, cat: 'Eigene', par: '§', title: '', he: 0, eur: 0, fs: false, tags: [], desc: '' })
    : (isZone ? zones() : entries()).find(x => x.id === id);
  if (!item) return;
  openModal(`<h2>${isNew ? 'Neuer Eintrag' : 'Bearbeiten'} · ${BOOKS[editBook]}</h2>
    <form id="editForm" data-id="${esc(item.id)}">
    ${isZone ? `<label>Name<input name="name" required value="${esc(item.name)}"></label>
      <label>Fraktion<input name="sub" value="${esc(item.sub)}"></label>
      <label>Farbe<input type="color" name="color" value="${item.color}"></label>
      <label>Hinweis<textarea name="note" rows="3">${esc(item.note)}</textarea></label>`
    : `<label>Paragraf<input name="par" value="${esc(item.par)}"></label>
      <label>Titel<input name="title" required value="${esc(item.title)}"></label>
      <label>Kategorie<input name="cat" value="${esc(item.cat)}"></label>
      <div class="two"><label>HE<input type="number" name="he" min="0" value="${item.he}"></label>
      <label>Bußgeld €<input type="number" name="eur" min="0" value="${item.eur}"></label></div>
      <label class="inline"><input type="checkbox" name="fs" ${item.fs ? 'checked' : ''}> Führerschein-Entzug</label>
      <label>Beschreibung<textarea name="desc" rows="4">${esc(item.desc)}</textarea></label>
      <label>Suchwörter (mit Komma)<input name="tags" value="${esc(item.tags.join(', '))}"></label>`}
    <button class="btn primary wide">Speichern</button></form>
    ${isNew ? '' : `<button class="btn danger wide" data-del="${esc(item.id)}">Löschen</button>`}
    ${!isNew && (isZone ? SAFEZONES : ENTRIES).some(x => x.id === item.id) ? `<button class="btn wide" data-orig="${esc(item.id)}">Original wiederherstellen</button>` : ''}
    <button class="btn wide" data-act="close">Abbrechen</button>`);
}
function writeList(fn) {
  const key = editBook === 'SZ' ? 'zones' : 'entries';
  const list = clone(state[key] || (key === 'zones' ? SAFEZONES : ENTRIES));
  state[key] = fn(list);
  save(); closeModal(); renderEditList();
}
const upsert = item => list => list.some(x => x.id === item.id) ? list.map(x => x.id === item.id ? item : x) : [...list, item];

/* ---------- Modals ---------- */
function openModal(html) {
  const m = $('#modal');
  m.innerHTML = html;
  if (!m.open) m.showModal();
}
function closeModal() { $('#modal').close(); }
function onboarding() {
  openModal(`<h2>Willkommen bei Azura RP</h2><p class="muted">Alles wird nur lokal auf deinem Gerät gespeichert.</p>
    ${profileFields()}<button class="btn primary wide" data-act="finish">Los geht's</button>`);
}
function dnPrompt() {
  openModal(`<h2>Dienstnummer</h2><p>Hast du eine Dienstnummer? Trage sie hier ein (z. B. <b>[15|5]</b>) oder überspringe den Schritt.</p>
    <form id="dnForm"><input id="dnInput" value="${esc(state.profile.dn)}" inputmode="text" aria-label="Dienstnummer">
    <button class="btn primary wide">Speichern &amp; öffnen</button></form>
    <button class="btn wide" data-act="skip-dn">Überspringen</button>`);
}
function confirmDN() { state.dnConfirmed = true; save(); closeModal(); go('police'); }

function toggleView() {
  state.settings.view = viewMode() === 'pc' ? 'mobile' : 'pc';
  if (forced) history.replaceState(null, '', location.pathname + location.hash);
  save(); location.search ? location.reload() : render();
}

/* ---------- Events ---------- */
const actions = {
  'toggle-view': toggleView,
  popup: () => { if (!window.open(location.pathname + '?view=pc#police', 'azura-mini', 'popup,width=430,height=820')) toast('Popup wurde blockiert.'); },
  install: async () => { if (!installEvent) return; installEvent.prompt(); await installEvent.userChoice; installEvent = null; render(); },
  take: () => { kiResult.hits.forEach(h => addSelected(h.id, h.half)); setSelected(state.selected); toast(`${kiResult.hits.length} Treffer übernommen`); },
  reset: () => { kiText = ''; if ($('#ki')) $('#ki').value = ''; runKi(); setSelected([]); },
  close: closeModal,
  finish: () => { readProfile(); state.onboarded = true; save(); closeModal(); render(); },
  onboard: onboarding,
  'skip-dn': confirmDN,
  'save-profile': () => {
    const dn = parseDN($('#pDn').value);
    if (!dn) return toast('Dienstnummer bitte als [15|5] eingeben.');
    readProfile(); state.profile.dn = dn; state.settings.view = $('#pView').value; save(); render(); toast('Gespeichert ✔');
  },
  'add-role': () => { state.profile.roles.push({ id: uid(), name: 'Neue Rolle', color: '#7f8c9d', active: true }); save(); render(); document.querySelector('.role-edit')?.closest('details').setAttribute('open', ''); },
  'reset-data': () => { if (!confirm('Alle Gesetze, Regeln und Safezones auf den Screenshot-Stand zurücksetzen?')) return; state.entries = state.zones = null; save(); renderEditList(); toast('Zurückgesetzt'); },
  export: () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }));
    a.download = 'azura-rp-backup.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
};

document.addEventListener('click', ev => {
  const t = ev.target.closest('button');
  if (!t) return;
  const d = t.dataset;
  if (d.go) go(d.go);
  else if (d.act) actions[d.act]();
  else if (d.add) { addSelected(d.add); setSelected(state.selected); toast('Hinzugefügt'); }
  else if (d.remove) setSelected(state.selected.filter(s => s.id !== d.remove));
  else if (d.half) setSelected(state.selected.map(s => s.id === d.half ? { ...s, half: !s.half } : s));
  else if (d.copy) copy(d.copy);
  else if (d.calcbook) { calcBook = d.calcbook; document.querySelectorAll('[data-calcbook]').forEach(b => b.classList.toggle('on', b === t)); renderCalc(); }
  else if (d.swap) {
    const h = kiResult.hits[+d.swap], old = h.id;
    h.alts = [old, ...h.alts.filter(a => a !== d.to)]; h.id = d.to; delete h.note; drawKi();
  }
  else if (d.editbook) { editBook = d.editbook; document.querySelectorAll('[data-editbook]').forEach(b => b.classList.toggle('on', b === t)); renderEditList(); }
  else if (d.edit) editor(d.edit);
  else if (d.del) { if (confirm('Eintrag löschen?')) writeList(list => list.filter(x => x.id !== d.del)); }
  else if (d.orig) writeList(upsert(clone((editBook === 'SZ' ? SAFEZONES : ENTRIES).find(x => x.id === d.orig))));
  else if (d.delrole) { state.profile.roles = state.profile.roles.filter(r => r.id !== d.delrole); save(); t.closest('.role-edit').remove(); renderHeader(); }
  else if (d.preset) {
    state.profile.avatar = PRESETS[+d.preset]; save(); renderHeader();
    document.querySelectorAll('.av').forEach(b => b.classList.toggle('on', b === t));
  }
});

let kiTimer;
document.addEventListener('input', ev => {
  const t = ev.target;
  if (t.id === 'quick') { quickQ = t.value; renderQuick(); }
  else if (t.id === 'ki') { kiText = t.value; clearTimeout(kiTimer); kiTimer = setTimeout(runKi, 180); }
  else if (t.id === 'calcSearch') { calcFilter = t.value; renderCalc(); }
  else if (t.id === 'editSearch') { editFilter = t.value; renderEditList(); }
  else if (t.dataset.role) {
    const r = state.profile.roles.find(x => x.id === t.dataset.role);
    if (r) { r[t.dataset.key] = t.type === 'checkbox' ? t.checked : t.value; save(); renderHeader(); }
  }
});
document.addEventListener('change', ev => {
  const t = ev.target;
  if (t.dataset.check) { if (t.checked) addSelected(t.dataset.check); else state.selected = state.selected.filter(s => s.id !== t.dataset.check); setSelected(state.selected); }
  else if (t.id === 'cap') { state.settings.cap = t.checked; save(); renderSum(); if (kiResult) drawKi(); }
  else if (t.id === 'upload' && t.files[0]) {
    const img = new Image(), url = URL.createObjectURL(t.files[0]);
    img.onload = () => {
      const c = document.createElement('canvas'), s = Math.min(img.width, img.height);
      c.width = c.height = 192;
      c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 192, 192);
      URL.revokeObjectURL(url);
      state.profile.avatar = c.toDataURL('image/jpeg', .85); save(); renderHeader(); toast('Profilbild gespeichert');
    };
    img.onerror = () => toast('Bild konnte nicht gelesen werden.');
    img.src = url;
  }
  else if (t.id === 'import' && t.files[0]) {
    t.files[0].text().then(txt => {
      const data = JSON.parse(txt);
      if (!data?.profile) throw new Error();
      if (!confirm('Aktuelle Daten durch den Import ersetzen?')) return;
      state = sanitize(data); save(); render(); toast('Import erfolgreich');
    }).catch(() => toast('Keine gültige Azura-Backup-Datei.'));
  }
});
document.addEventListener('submit', ev => {
  ev.preventDefault();
  if (ev.target.id === 'dnForm') {
    const dn = parseDN($('#dnInput').value);
    if (!dn) return toast('Format: [15|5]');
    state.profile.dn = dn; confirmDN(); renderHeader();
  } else if (ev.target.id === 'editForm') {
    const v = Object.fromEntries(new FormData(ev.target)), id = ev.target.dataset.id;
    if (editBook === 'SZ') return writeList(upsert({ id, ...v }));
    writeList(upsert({ id, book: editBook, par: v.par, title: v.title, cat: v.cat || 'Eigene', he: Math.max(0, +v.he || 0), eur: Math.max(0, +v.eur || 0), fs: !!v.fs, desc: v.desc, tags: v.tags.split(',').map(s => s.trim()).filter(Boolean) }));
  }
});
document.addEventListener('toggle', ev => { if (ev.target.id === 'editor') sessionOpen = ev.target.open; }, true);
document.addEventListener('keydown', ev => {
  if ($('#modal').open) return;
  const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
  const focus = async sel => { ev.preventDefault(); if (route !== 'police') { go('police'); await new Promise(r => setTimeout(r, 50)); } $(sel)?.focus(); };
  if (ev.key === '/' && !typing) focus('#quick');
  else if (ev.ctrlKey && ev.key === 'Enter' && kiText.trim()) { clearTimeout(kiTimer); runKi(); if (kiResult?.hits.length) actions.take(); }
  else if (ev.key === 'Escape' && route === 'police' && quickQ) { quickQ = $('#quick').value = ''; renderQuick(); }
  else if (ev.altKey && !ev.ctrlKey) {
    const map = { KeyK: () => focus('#ki'), KeyR: actions.reset, KeyC: () => copy('report'), KeyO: toggleView };
    if (map[ev.code]) { ev.preventDefault(); map[ev.code](); }
  }
});
$('#modal').addEventListener('cancel', () => { if (!state.onboarded) { state.onboarded = true; save(); } });
addEventListener('hashchange', () => {
  if (location.hash === '#police' && !state.dnConfirmed) { history.replaceState(null, '', location.pathname + location.search); render(); return dnPrompt(); }
  render(); scrollTo(0, 0);
});
addEventListener('beforeinstallprompt', ev => { ev.preventDefault(); installEvent = ev; if (route === 'start') render(); });

if (location.hash === '#police' && !state.dnConfirmed) history.replaceState(null, '', location.pathname + location.search);
render();
if (!state.onboarded) onboarding();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
