const io_ = io(), $ = id => document.getElementById(id);
const store = { get: k => { try { return localStorage.getItem(k) } catch { return null } }, set: (k, v) => { try { localStorage.setItem(k, v) } catch {} } };
let lang = store.get('lang') || 'tr', state = null, screen = 'menu', deadline = 0, key = '';
const t = k => LANG[lang][KEYS.indexOf(k) + 1];
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const btn = (act, label, cls = '', id = '') => `<button class="${cls}" data-act="${act}" data-id="${id}">${label}</button>`;
function toast(msg) { const e = $('toast'); e.textContent = msg; e.hidden = false; clearTimeout(e.t); e.t = setTimeout(() => e.hidden = true, 3000); }
const field = (id, label, value) => `<label class="dim">${label}<input id="${id}" type="number" value="${value}"></label>`;
const people = s => `<div class="card"><h2>${t('players')} (${s.players.length})</h2>${s.players.map(p =>
  `<div class="row"><span>${p.done ? `<span class="ok">✔ ${p.rank}.</span> ` : ''}${esc(p.name)}${p.host ? ' 👑' : ''}${p.on ? '' : ' 💤'}</span>${s.host && p.id !== s.me ? btn('kick', t('kick'), '', p.id) : ''}</div>`).join('')}</div>`;
const ready = s => people({ ...s, players: s.players.filter(p => p.done).sort((a, b) => a.rank - b.rank) });
const box = (label, act) => `<h2>${label}</h2><textarea id="text" rows="4" maxlength="${act === 'question' ? 200 : 400}"></textarea>${btn(act, t('send'), 'p')}`;

function render() {
  // yazılan taslağı koru
  const drafts = {}; document.querySelectorAll('input,textarea,select').forEach(e => drafts[e.id] = e.type === 'checkbox' ? null : e.value);
  const focus = document.activeElement.id, s = state;
  let h = '';
  if (!s && screen === 'menu') h = `<h1>MASKE</h1><input id="name" maxlength="20" placeholder="${t('name')}" value="${esc(store.get('name') || '')}">${btn('create', t('create'), 'p')}${btn('joinScreen', t('join'))}${btn('about', t('about'))}${btn('settings', t('settings'))}`;
  else if (!s) {
    h = btn('menu', '← ' + t('back'));
    if (screen === 'join') h += `<input id="code" inputmode="numeric" maxlength="6" placeholder="${t('code')}">${btn('join', t('join'), 'p')}`;
    if (screen === 'about') h += `<div class="card"><h2>${t('about')}</h2><p>${t('aboutText')}</p></div>${btn('maker', t('maker'))}`;
    if (screen === 'settings') h += `<label>${t('theme')}<select id="theme">${['dark', 'light'].map(k => `<option value="${k}" ${k === document.documentElement.dataset.theme ? 'selected' : ''}>${t(k)}</option>`).join('')}</select></label><label>${t('lang')}<select id="lang">${Object.keys(LANG).map(k => `<option value="${k}" ${k === lang ? 'selected' : ''}>${LANG[k][0]}</option>`).join('')}</select></label>`;
  } else {
    const me = s.players.find(p => p.id === s.me);
    if (s.phase === 'lobby') {
      h += `${btn('copy', s.code + ' ⧉', 'codepill')}${people(s)}`;
      if (s.host) h += `<div class="card">${field('qTime', t('qTime'), 90)}${field('aTime', t('aTime'), 180)}</div>${btn('start', t('start'), 'p')}`;
    }
    const head = (title, sub = '') => `<h3>${title}</h3>` + (sub && `<p class="dim">${sub}</p>`);
    const chips = () => `<div class="chips">${s.players.map(p => `<span class="pill ${p.done ? 'done' : ''}">${esc(p.name)}${p.host ? ' 👑' : ''}${p.done ? ' ✓' : ''}</span>`).join('')}</div>`;
    const area = (ph, max) => `<textarea id="text" rows="5" maxlength="${max}" placeholder="${ph}"></textarea>`;
    if (s.phase === 'write') h += me.done ? head(t('collecting'), t('waitSub')) + chips() : head(t('writeTitle'), t('writeSub')) + area(t('example'), 200) + btn('question', t('sendQ'), 'p');
    if (s.phase === 'answer') h += s.question ? `<p class="dim">${t('leftN').replace('#', s.total - s.index)}</p><div class="q">${esc(s.question.text)}</div>` + area(t('privacy'), 400) + `<div class="two">${btn('skip', t('skip'))}${btn('answer', t('reply'), 'p')}</div>` : head(t('answering'), t('waitSub')) + chips();
    if (s.phase === 'results') {
      const n = s.results.length, i = Math.min(+store.get('page') || 0, Math.max(0, n - 1)), x = s.results[i];
      if (x) h += `<p class="dim">${i + 1}/${n}</p><div class="q">${esc(x.q)}</div>` + x.a.map(a => `<div class="card">${esc(a)}</div>`).join('');
      h += i < n - 1 ? btn('next', t('next'), 'p') : (s.host ? btn('again', t('again'), 'p') : `<p class="dim">${t('waitHost')}</p>`) + btn('leave', t('leave'));
    } else store.set('page', 0);
    if (s.phase === 'lobby') h += btn('leave', t('leave'));
    else h = `<div class="row">${btn('copy', s.code + ' ⧉', 'codepill')}<span class="logo">maske</span><span id="clock" class="clock"></span></div>` + h;
  }
  // yeni soruya geçince eski cevap taslağı taşınmasın
  const newKey = s ? s.phase + (s.question?.id || '') + (s.mine?.length || 0) : '';
  const draftKey = s && 'draft_' + s.code + s.me + newKey;
  document.body.classList.toggle('game', !!s && s.phase !== 'lobby');
  $('app').innerHTML = h;
  for (const id in drafts) if (drafts[id] !== null && $(id) && (id !== 'text' || key === newKey)) $(id).value = drafts[id];
  if ($('text')) { if (key !== newKey) $('text').value = store.get(draftKey) || ''; $('text').oninput = e => store.set(draftKey, e.target.value); }
  key = newKey;
  if (focus) $(focus)?.focus();
  tick();
}
function tick() { const c = $('clock'); if (c) { const n = Math.max(0, Math.ceil((deadline - Date.now()) / 1000)); c.textContent = Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0'); } }
setInterval(tick, 250);

document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act;
  if (['menu', 'about', 'settings', 'joinScreen'].includes(a)) { screen = a === 'joinScreen' ? 'join' : a; if (screen === 'join' && !saveName()) screen = 'menu'; return render(); }
  if (a === 'copy') return copy(state.code);
  if (a === 'maker') return toast(t('maker'));
  if (a === 'create') { if (saveName()) io_.emit('create', { name: store.get('name') || window.nick }); return; }
  if (a === 'join') return io_.emit('join', { name: window.nick, code: $('code').value.trim() });
  if (a === 'start') return io_.emit('start', { qTime: $('qTime').value, aTime: $('aTime').value });
  if (a === 'next') { store.set('page', (+store.get('page') || 0) + 1); return render(); }
  if (a === 'skip') return io_.emit('answer', { skip: true, id: state.question?.id });
  if (a === 'question' || a === 'answer') return io_.emit(a, { text: $('text').value, id: state.question?.id });
  io_.emit(a, { id: b.dataset.id });
});
async function copy(text) {
  try { await navigator.clipboard.writeText(text); }
  catch { const x = document.createElement('textarea'); x.value = text; document.body.append(x); x.select(); const ok = document.execCommand('copy'); x.remove(); if (!ok) return; }
  toast(t('copied'));
}
function saveName() { const n = $('name').value.trim(); if (!n) { toast(t('needName')); return false; } window.nick = n; store.set('name', n); return true; }
document.addEventListener('input', e => { if (e.target.id === 'name') store.set('name', e.target.value.trim()); });
document.addEventListener('change', e => {
  if (e.target.id === 'theme') { document.documentElement.dataset.theme = e.target.value; store.set('theme', e.target.value); }
  if (e.target.id === 'lang') { lang = e.target.value; store.set('lang', lang); render(); }
});
io_.on('connect', () => { const s = JSON.parse(store.get('session') || 'null'); if (s) io_.emit('resume', s); });
io_.on('session', s => store.set('session', JSON.stringify(s)));
io_.on('state', s => { state = s; deadline = Date.now() + s.left; render(); });
io_.on('gone', why => { store.set('session', 'null'); state = null; screen = 'menu'; render(); if (why) toast(t(why)); });
io_.on('fail', why => toast(t(why)));
document.documentElement.dataset.theme = store.get('theme') || 'dark';
render();
