/* ===== Forja de Mundos: núcleo ===== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
const clone = o => JSON.parse(JSON.stringify(o));

const TYPES = {
  personaje: {label: 'Personajes', one: 'Personaje', color: '#ff7f5c', glyph: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 3.6-7 8-7s8 3 8 7'},
  lugar:     {label: 'Lugares', one: 'Lugar', color: '#5ce3b4', glyph: 'M12 21s-7-6.2-7-11a7 7 0 0114 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z'},
  faccion:   {label: 'Facciones', one: 'Facción', color: '#c08bff', glyph: 'M5 3v18M5 4h12l-2 4 2 4H5'},
  evento:    {label: 'Eventos', one: 'Evento', color: '#ffcf5a', glyph: 'M4 6h16v14H4zM4 10h16M9 3v5M15 3v5'},
  objeto:    {label: 'Objetos', one: 'Objeto', color: '#7cc4ff', glyph: 'M12 3l3 6 6 1-4.5 4 1 6L12 17l-5.5 3 1-6L3 10l6-1z'},
  criatura:  {label: 'Criaturas', one: 'Criatura', color: '#ff9fc8', glyph: 'M4 14c0-5 4-9 8-9s8 4 8 9-4 6-8 6-8-1-8-6zM9 11v1M15 11v1M9 16c2 1 4 1 6 0'},
  nota:      {label: 'Notas', one: 'Nota', color: '#b8c4e8', glyph: 'M6 3h9l4 4v14H6zM9 12h7M9 16h5'}
};
const REL_KINDS = ['padre/madre de', 'pareja de', 'hermano/a de', 'aliado de', 'enemigo de', 'miembro de', 'lidera', 'vive en', 'gobierna', 'posee', 'mentor de', 'rival de'];

let S = null;
// Fuera de Claude (app instalada o página propia) no hay window.claude y la página no está dentro de un marco
const IS_PWA = (() => { try { return !window.claude && window.top === window.self; } catch (e) { return false; } })();            // estado del mundo
const UI = {view: 'home', sel: null, chapter: null, map: null, board: null};
const VIEWS = {};

/* ---------- avatares ---------- */
function avatar(e, size = 40) {
  if (!e) return '';
  const t = TYPES[e.type] || TYPES.nota;
  return `<img class="av" src="${esc(entImg(e))}" alt="" style="width:${size}px;height:${size}px;border-radius:${size > 60 ? 18 : size > 30 ? 10 : 7}px;object-fit:cover">`;
  const c = e.color || t.color;
  return `<svg class="av" viewBox="0 0 40 40" style="width:${size}px;height:${size}px"><rect width="40" height="40" rx="${size > 60 ? 12 : 9}" fill="${esc(c)}" opacity=".22"/><rect x="1" y="1" width="38" height="38" rx="${size > 60 ? 11 : 8}" fill="none" stroke="${esc(c)}" stroke-opacity=".7"/><g transform="translate(8 8) scale(1)" fill="none" stroke="${esc(c)}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${t.glyph}"/></g></svg>`;
}
function typeDot(type) { return `<i style="background:${(TYPES[type] || TYPES.nota).color}"></i>`; }

/* ---------- imágenes ---------- */
function fileToDataURL(file, maxSide = 640, maxBytes = 150000) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      let side = maxSide, q = .82, out;
      for (let i = 0; i < 8; i++) {
        const k = Math.min(1, side / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        out = c.toDataURL('image/jpeg', q);
        if (out.length < maxBytes) break;
        side *= .8; q = Math.max(.5, q - .06);
      }
      URL.revokeObjectURL(img.src); res(out);
    };
    img.onerror = rej;
    img.src = URL.createObjectURL(file);
  });
}
function pickImage(cb, maxSide, maxBytes) {
  const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*';
  i.onchange = async () => { if (i.files[0]) cb(await fileToDataURL(i.files[0], maxSide, maxBytes)); };
  i.click();
}

/* ---------- almacenamiento ---------- */
const IDB = {
  db: null,
  open() { return this.db || (this.db = new Promise((res, rej) => { const q = indexedDB.open('forja', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); })); },
  async get(k) { const db = await this.open(); return new Promise((res, rej) => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); },
  async set(k, v) { const db = await this.open(); return new Promise((res, rej) => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = res; t.onerror = () => rej(t.error); }); }
};
const Store = {
  db: null, col: null, cache: {}, mode: 'local', busy: false, again: false,
  docs() {
    const d = {meta: S.meta};
    for (const [k, v] of Object.entries(S.ents)) d['e_' + k] = v;
    for (const [k, v] of Object.entries(S.chapters)) d['c_' + k] = v;
    for (const [k, v] of Object.entries(S.maps)) d['m_' + k] = v;
    for (const [k, v] of Object.entries(S.boards)) d['b_' + k] = v;
    return d;
  },
  fromDocs(list) {
    const s = {meta: null, ents: {}, chapters: {}, maps: {}, boards: {}};
    for (const [k, v] of list) {
      if (k === 'meta') s.meta = v;
      else { const p = k.slice(0, 2), id = k.slice(2), o = {e_: 'ents', c_: 'chapters', m_: 'maps', b_: 'boards'}[p]; if (o) s[o][id] = v; }
    }
    return s.meta ? s : null;
  },
  async init() {
    let local = null;
    try { const raw = localStorage.getItem('forja-v1'); if (raw) local = JSON.parse(raw); } catch (e) {}
    if (IS_PWA) {
      // App instalada (PWA): todo vive en IndexedDB del dispositivo
      this.mode = 'idb';
      try { const v = await IDB.get('world'); if (v) return v; } catch (e) { console.warn('idb', e); this.mode = 'local'; }
      try { navigator.storage?.persist?.(); } catch (e) {}
      return local;
    }
    try {
      const timeout = new Promise(r => setTimeout(() => r(null), 9000));
      const db = await Promise.race([window.claude?.use?.('db'), timeout]);
      const user = db && await Promise.race([window.claude.use('user'), timeout]);
      const id = user && await user.id();
      if (db && id) {
        this.db = db; this.col = db.collection('data/users/' + id);
        const snap = await Promise.race([this.col.get(), timeout]);
        if (snap) {
          const list = snap.docs.filter(d => d.exists).map(d => [d.id, d.data()]);
          for (const [k, v] of list) this.cache[k] = JSON.stringify(v);
          const remote = this.fromDocs(list.map(([k, v]) => [k, clone(v)]));
          this.mode = 'db';
          if (remote) return remote;
        }
      }
    } catch (e) { console.warn('db', e); }
    return local;
  },
  save: null,
  async flush() {
    if (this.busy) { this.again = true; return; }
    this.busy = true;
    try {
      if (this.mode === 'idb') { try { await IDB.set('world', JSON.parse(JSON.stringify(S))); } catch (e) { console.warn(e); toast('No se pudo guardar en el dispositivo.'); } }
      else try { localStorage.setItem('forja-v1', JSON.stringify(S)); } catch (e) {}
      if (this.mode === 'db') {
        const docs = this.docs();
        for (const [k, v] of Object.entries(docs)) {
          const str = JSON.stringify(v);
          if (this.cache[k] === str) continue;
          if (str.length > 250000) { toast('«' + (v.name || v.title || k) + '» es demasiado grande para guardarse. Probá con una imagen más chica.'); continue; }
          try { await this.col.doc(k).set(JSON.parse(str)); this.cache[k] = str; }
          catch (e) { console.warn(k, e); if (e?.code === 'quota_exceeded') toast('Se llenó el espacio de guardado.'); }
        }
        for (const k of Object.keys(this.cache)) if (!(k in docs)) { try { await this.col.doc(k).delete(); delete this.cache[k]; } catch (e) {} }
      }
      setSaveState(this.mode === 'db' ? 'Guardado en tu cuenta' : this.mode === 'idb' ? 'Guardado en este dispositivo' : 'Guardado en este navegador');
    } finally {
      this.busy = false;
      if (this.again) { this.again = false; this.flush(); }
    }
  }
};
Store.save = debounce(() => Store.flush(), 900);
function setSaveState(t) { const el = $('#saveState'); if (el) el.textContent = t; }
function commit(opts = {}) { setSaveState('Guardando…'); Store.save(); if (opts.side !== false) renderSide(); tabsSoon(); }
const tabsSoon = debounce(() => S && renderTabs(), 500);

/* ---------- entidades y relaciones ---------- */
function ents() { return Object.values(S.ents); }
function byType(t) { return ents().filter(e => e.type === t).sort((a, b) => a.name.localeCompare(b.name)); }
function newEntity(type, name, extra = {}) {
  const e = {id: uid(), type, name: name || 'Sin nombre', summary: '', body: '', fields: [], img: '', created: Date.now(), ...extra};
  if (type === 'evento' && !e.when) e.when = {start: 0, end: null};
  S.ents[e.id] = e; commit(); return e;
}
function relsOf(id) { return S.meta.rels.filter(r => r.a === id || r.b === id); }
function addRel(a, b, label) { if (a === b) return; const r = {id: uid(), a, b, label}; S.meta.rels.push(r); commit(); return r; }
function deleteEntity(id) {
  const snap = {e: clone(S.ents[id]), rels: clone(relsOf(id)), pins: []};
  delete S.ents[id];
  S.meta.rels = S.meta.rels.filter(r => r.a !== id && r.b !== id);
  for (const m of Object.values(S.maps)) { const before = m.pins.length; snap.pins.push(...m.pins.filter(p => p.ent === id).map(p => [m.id, clone(p)])); m.pins = m.pins.filter(p => p.ent !== id); }
  for (const b of Object.values(S.boards)) b.items.forEach(it => { if (it.ent === id) it.ent = null; });
  if (UI.sel === id) UI.sel = null;
  commit(); rerender();
  toast(`Se borró «${snap.e.name}»`, () => {
    S.ents[snap.e.id] = snap.e; S.meta.rels.push(...snap.rels);
    for (const [mid, p] of snap.pins) S.maps[mid]?.pins.push(p);
    commit(); rerender();
  });
}
function mentionHTML(e) { return `<a class="mention" data-id="${esc(e.id)}" contenteditable="false">${esc(e.name)}</a>`; }
function backlinks(id) {
  const out = [];
  const needle = `data-id="${id}"`;
  for (const e of ents()) if (e.id !== id && (e.body || '').includes(needle)) out.push({kind: 'ent', obj: e});
  for (const c of Object.values(S.chapters)) if ((c.html || '').includes(needle)) out.push({kind: 'chapter', obj: c});
  return out;
}

/* ---------- vistas y navegación ---------- */
function go(view, opts = {}) {
  if (!VIEWS[view]) view = 'home';
  Object.assign(UI, opts);
  if (UI.view !== view) VIEWS[UI.view]?.leave?.();
  UI.view = view;
  if (location.hash !== '#' + view) history.replaceState(null, '', '#' + view);
  $$('#rail button[data-view]').forEach(b => b.classList.toggle('on', b.dataset.view === view));
  const main = $('#main'); main.innerHTML = '';
  const el = document.createElement('div'); el.className = 'view v-' + view; main.append(el);
  VIEWS[view].render(el);
  pushTab(view);
  renderSide();
  document.getElementById('app').classList.remove('side-open');
}
function rerender() { go(UI.view); }

/* ---------- pestañas ---------- */
const VIEW_LABEL = {home: 'Libro', write: 'Escritura', wiki: 'Explorar', map: 'Mapas', graph: 'Grafo', tree: 'Árbol', timeline: 'Línea de tiempo', plot: 'Tramas', board: 'Lienzo'};
let TABS = []; try { TABS = JSON.parse(localStorage.getItem('forja-tabs') || '[]'); } catch (e) {}
let activeTab = null;
function tabOf(view) {
  if (view === 'wiki' && UI.sel) return {k: 'e:' + UI.sel, view, opts: {sel: UI.sel}};
  if (view === 'write' && UI.chapter) return {k: 'c:' + UI.chapter, view, opts: {chapter: UI.chapter}};
  if (view === 'map' && UI.map) return {k: 'm:' + UI.map, view, opts: {map: UI.map}};
  if (view === 'board' && UI.board) return {k: 'b:' + UI.board, view, opts: {board: UI.board}};
  return {k: view, view, opts: view === 'wiki' ? {sel: null} : {}};
}
function pushTab(view) {
  const t = tabOf(view); activeTab = t.k;
  if (!TABS.some(x => x.k === t.k)) { TABS.push(t); while (TABS.length > 9) TABS.splice(TABS.findIndex(x => x.k !== t.k), 1); }
  renderTabs();
}
function tabInfo(t) {
  const viewSvg = $(`#rail [data-view="${t.view}"] svg`)?.innerHTML || '';
  const col = $(`#rail [data-view="${t.view}"]`)?.style.getPropertyValue('--c') || '#ffcf5a';
  const [kind, id] = t.k.split(':');
  if (kind === 'e') { const e = S.ents[id]; return e && {label: e.name, icon: `<img src="${esc(entImg(e))}" alt="">`, col: TYPES[e.type].color}; }
  if (kind === 'c') { const c = S.chapters[id]; return c && {label: c.title, icon: `<svg viewBox="0 0 24 24">${viewSvg}</svg>`, col}; }
  if (kind === 'm') { const m = S.maps[id]; return m && {label: m.name, icon: `<svg viewBox="0 0 24 24">${viewSvg}</svg>`, col}; }
  if (kind === 'b') { const b = S.boards[id]; return b && {label: b.name, icon: `<svg viewBox="0 0 24 24">${viewSvg}</svg>`, col}; }
  return {label: VIEW_LABEL[t.view] || t.view, icon: `<svg viewBox="0 0 24 24">${viewSvg}</svg>`, col};
}
function renderTabs() {
  TABS = TABS.filter(t => tabInfo(t));
  try { localStorage.setItem('forja-tabs', JSON.stringify(TABS)); } catch (e) {}
  $('#tabs').innerHTML = TABS.map(t => { const i = tabInfo(t); return `<div class="tab ${t.k === activeTab ? 'on' : ''}" role="tab" aria-selected="${t.k === activeTab}" data-k="${esc(t.k)}" title="${esc(i.label)}"><span class="ti" style="--c:${i.col}">${i.icon}</span><span>${esc(i.label)}</span><button class="x" data-close aria-label="Cerrar pestaña">×</button></div>`; }).join('');
}
function bindTabs() {
  $('#tabs').addEventListener('click', e => {
    const tab = e.target.closest('.tab'); if (!tab) return;
    const i = TABS.findIndex(t => t.k === tab.dataset.k), t = TABS[i];
    if (e.target.closest('[data-close]')) {
      TABS.splice(i, 1);
      if (t.k === activeTab) { const n = TABS[Math.min(i, TABS.length - 1)]; n ? go(n.view, n.opts) : go('home'); } else renderTabs();
      return;
    }
    go(t.view, t.opts);
  });
  $('#tabs').addEventListener('auxclick', e => { if (e.button === 1) e.target.closest('.tab')?.querySelector('[data-close]')?.click(); });
}
function openEntity(id) { go('wiki', {sel: id}); }

/* ---------- barra lateral ---------- */
const closedGroups = new Set();
function renderSide() {
  if (!S) return;
  $('#projName').textContent = S.meta.title || 'Mi mundo';
  const q = $('#sideFilter').value.trim().toLowerCase();
  let html = '';
  const chs = S.meta.chapterOrder.map(id => S.chapters[id]).filter(Boolean);
  html += group('cap', 'Capítulos', '#ffb13b', chs.filter(c => !q || c.title.toLowerCase().includes(q)).map(c =>
    `<div class="item ${UI.view === 'write' && UI.chapter === c.id ? 'on' : ''}" data-ch="${c.id}"><svg class="av" viewBox="0 0 24 24" fill="none" stroke="#aebde9" stroke-width="1.8"><path d="M6 3h9l4 4v14H6z"/></svg><span>${esc(c.title)}</span></div>`).join(''), chs.length);
  for (const [t, def] of Object.entries(TYPES)) {
    const list = byType(t).filter(e => !q || e.name.toLowerCase().includes(q));
    html += group(t, def.label, def.color, list.map(e =>
      `<div class="item ${UI.view === 'wiki' && UI.sel === e.id ? 'on' : ''}" data-ent="${e.id}" draggable="true">${avatar(e, 22)}<span>${esc(e.name)}</span></div>`).join(''), list.length);
  }
  $('#tree').innerHTML = html;
  function group(key, label, color, inner, n) {
    return `<div class="grp ${closedGroups.has(key) && !q ? 'closed' : ''}" data-g="${key}"><div class="grp-h"><svg class="chev" viewBox="0 0 10 10"><path d="M2 3.5l3 3 3-3"/></svg><span class="dot" style="--dc:${color}"></span>${label}<span class="n">${n}</span><button class="add" data-add="${key}" title="Agregar" aria-label="Agregar en ${label}">+</button></div>${inner}</div>`;
  }
}
function bindSide() {
  $('#sideFilter').addEventListener('input', renderSide);
  $('#tree').addEventListener('click', async ev => {
    const add = ev.target.closest('[data-add]');
    if (add) {
      ev.stopPropagation();
      const k = add.dataset.add;
      if (k === 'cap') { const c = newChapter(); go('write', {chapter: c.id}); return; }
      newEntityDlg(k);
      return;
    }
    const it = ev.target.closest('.item');
    if (it?.dataset.ent) { openEntity(it.dataset.ent); return; }
    if (it?.dataset.ch) { go('write', {chapter: it.dataset.ch}); return; }
    const gh = ev.target.closest('.grp-h');
    if (gh) { const g = gh.parentElement.dataset.g; closedGroups.has(g) ? closedGroups.delete(g) : closedGroups.add(g); renderSide(); }
  });
  $('#tree').addEventListener('dragstart', ev => {
    const it = ev.target.closest('[data-ent]');
    if (it) ev.dataTransfer.setData('text/forja-ent', it.dataset.ent);
  });
}
function newChapter(title) {
  const c = {id: uid(), title: title || 'Capítulo ' + (S.meta.chapterOrder.length + 1), html: '<p></p>', updated: Date.now()};
  S.chapters[c.id] = c; S.meta.chapterOrder.push(c.id); commit(); return c;
}

/* ---------- modal ---------- */
function ask({title, text = '', fields = [], ok = 'Aceptar', cancel = 'Cancelar', danger = false, extra = null}) {
  return new Promise(res => {
    const root = $('#modalRoot');
    root.innerHTML = `<div class="modal-bg"><form class="modal" role="dialog" aria-modal="true"><h3>${esc(title)}</h3>${text ? `<p>${esc(text)}</p>` : ''}${fields.map((f, i) => {
      const id = 'mf' + i;
      if (f.type === 'select') return `<label class="f" for="${id}">${esc(f.label)}</label><select class="inp" id="${id}" name="${f.k}">${f.options.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${String(v) === String(f.value) ? 'selected' : ''}>${esc(l)}</option>`; }).join('')}</select>`;
      if (f.type === 'textarea') return `<label class="f" for="${id}">${esc(f.label)}</label><textarea class="inp" id="${id}" name="${f.k}" rows="4">${esc(f.value)}</textarea>`;
      return `<label class="f" for="${id}">${esc(f.label)}</label><input class="inp" id="${id}" name="${f.k}" type="${f.type || 'text'}" value="${esc(f.value ?? '')}" ${f.list ? `list="${id}l"` : ''} placeholder="${esc(f.ph || '')}">${f.list ? `<datalist id="${id}l">${f.list.map(o => `<option value="${esc(o)}">`).join('')}</datalist>` : ''}`;
    }).join('')}${extra || ''}<div class="acts">${cancel ? `<button type="button" class="btn ghost" data-x>${esc(cancel)}</button>` : ''}<button class="btn ${danger ? 'danger' : 'pri'}">${esc(ok)}</button></div></form></div>`;
    const form = $('form', root);
    const done = v => { root.innerHTML = ''; res(v); };
    form.addEventListener('submit', e => { e.preventDefault(); const o = {}; fields.forEach(f => o[f.k] = form.elements[f.k].value); done(o); });
    $('[data-x]', root)?.addEventListener('click', () => done(null));
    $('.modal-bg', root).addEventListener('mousedown', e => { if (e.target.classList.contains('modal-bg')) done(null); });
    form.addEventListener('keydown', e => { if (e.key === 'Escape') done(null); });
    setTimeout(() => (form.querySelector('input,select,textarea') || form.querySelector('.btn.pri,.btn.danger'))?.focus(), 30);
  });
}
const confirmDlg = (title, text, ok = 'Borrar') => ask({title, text, ok, danger: true}).then(r => !!r);

/* ---------- toast ---------- */
let toastT;
function toast(msg, undo) {
  const t = $('#toast');
  t.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button>Deshacer</button>' : ''}`;
  t.classList.add('show');
  if (undo) $('button', t).onclick = () => { undo(); t.classList.remove('show'); };
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), undo ? 6000 : 3200);
}

/* ---------- buscador (Ctrl+K) ---------- */
function openPalette() {
  const p = $('#palette'), inp = $('#palInput'), list = $('#palList');
  p.hidden = false; inp.value = ''; let idx = 0, items = [];
  const views = [['home', 'Libro y portada'], ['write', 'Escritura'], ['wiki', 'Wiki'], ['map', 'Mapas'], ['graph', 'Grafo del mundo'], ['tree', 'Árbol de relaciones'], ['timeline', 'Línea de tiempo'], ['plot', 'Tramas'], ['board', 'Lienzo']];
  const draw = () => {
    const q = inp.value.trim().toLowerCase();
    items = [
      ...ents().filter(e => !q || e.name.toLowerCase().includes(q) || (e.summary || '').toLowerCase().includes(q)).slice(0, 30).map(e => ({html: avatar(e, 26) + esc(e.name) + `<small>${TYPES[e.type].one}</small>`, go: () => openEntity(e.id)})),
      ...Object.values(S.chapters).filter(c => !q || c.title.toLowerCase().includes(q) || c.html.toLowerCase().includes(q)).map(c => ({html: '<span class="av"></span>' + esc(c.title) + '<small>Capítulo</small>', go: () => go('write', {chapter: c.id})})),
      ...views.filter(([, l]) => !q || l.toLowerCase().includes(q)).map(([v, l]) => ({html: '<span class="av"></span>' + l + '<small>Ir a</small>', go: () => go(v)}))
    ];
    idx = clamp(idx, 0, items.length - 1);
    list.innerHTML = items.map((it, i) => `<div class="pal-it ${i === idx ? 'on' : ''}" data-i="${i}">${it.html}</div>`).join('') || '<p style="padding:12px;color:var(--mute)">Nada por acá.</p>';
  };
  const close = () => { p.hidden = true; };
  inp.oninput = () => { idx = 0; draw(); };
  inp.onkeydown = e => {
    if (e.key === 'ArrowDown') { idx++; draw(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { idx--; draw(); e.preventDefault(); }
    else if (e.key === 'Enter') { items[idx]?.go(); close(); }
    else if (e.key === 'Escape') close();
  };
  list.onclick = e => { const it = e.target.closest('.pal-it'); if (it) { items[+it.dataset.i].go(); close(); } };
  p.onmousedown = e => { if (e.target === p) close(); };
  draw(); setTimeout(() => inp.focus(), 20);
}

/* ---------- menciones @ en editores ---------- */
function attachMentions(el, onChange) {
  let pop = null, startRange = null, query = '', idx = 0, list = [];
  const close = () => { pop?.remove(); pop = null; };
  const draw = () => {
    list = ents().filter(e => e.name.toLowerCase().includes(query.toLowerCase())).slice(0, 8);
    if (!pop) { pop = document.createElement('div'); pop.className = 'mention-pop'; document.body.append(pop); }
    const r = window.getSelection().getRangeAt(0).getBoundingClientRect();
    pop.style.left = Math.min(r.left, innerWidth - 240) + 'px'; pop.style.top = (r.bottom + 6) + 'px';
    idx = clamp(idx, 0, list.length - 1);
    pop.innerHTML = list.map((e, i) => `<div class="pal-it ${i === idx ? 'on' : ''}" data-i="${i}">${avatar(e, 22)}${esc(e.name)}<small>${TYPES[e.type].one}</small></div>`).join('') +
      `<div class="pal-it" data-new="1"><span class="av"></span>Crear «${esc(query || 'nuevo')}»…</div>`;
    pop.onmousedown = ev => { ev.preventDefault(); const it = ev.target.closest('.pal-it'); if (!it) return; if (it.dataset.new) createAndInsert(); else insert(list[+it.dataset.i]); };
  };
  const insert = e => {
    const sel = window.getSelection(); const r = sel.getRangeAt(0);
    const rr = document.createRange(); rr.setStart(startRange.startContainer, startRange.startOffset); rr.setEnd(r.endContainer, r.endOffset);
    rr.deleteContents();
    const tpl = document.createElement('template'); tpl.innerHTML = mentionHTML(e) + ' ';
    const frag = tpl.content; const last = frag.lastChild; rr.insertNode(frag);
    const nr = document.createRange(); nr.setStartAfter(last); nr.collapse(true); sel.removeAllRanges(); sel.addRange(nr);
    close(); onChange?.();
  };
  const createAndInsert = async () => {
    const saved = window.getSelection().getRangeAt(0).cloneRange(); const st = startRange; close();
    const r = await ask({title: 'Nueva ficha', fields: [{k: 'name', label: 'Nombre', value: query}, {k: 'type', label: 'Tipo', type: 'select', value: 'personaje', options: Object.entries(TYPES).map(([k, v]) => [k, v.one])}], ok: 'Crear y mencionar'});
    el.focus(); const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(saved); startRange = st;
    if (r && r.name.trim()) insert(newEntity(r.type, r.name.trim()));
  };
  el.addEventListener('keydown', e => {
    if (!pop) return;
    if (e.key === 'ArrowDown') { idx++; draw(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { idx--; draw(); e.preventDefault(); }
    else if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); list[idx] ? insert(list[idx]) : createAndInsert(); }
    else if (e.key === 'Escape') close();
  });
  el.addEventListener('input', e => {
    const sel = window.getSelection(); if (!sel.rangeCount) return;
    const r = sel.getRangeAt(0); const node = r.startContainer;
    if (e.data === '@') { startRange = r.cloneRange(); startRange.setStart(node, r.startOffset - 1); query = ''; idx = 0; draw(); return; }
    if (pop) {
      if (node !== startRange.startContainer || r.startOffset <= startRange.startOffset) { close(); return; }
      query = node.textContent.slice(startRange.startOffset + 1, r.startOffset);
      if (query.length > 30 || query.includes('\n')) close(); else draw();
    }
  });
  el.addEventListener('blur', () => setTimeout(close, 150));
}

/* ---------- pan/zoom genérico ---------- */
function panZoom(el, st, redraw, {minZ = .2, maxZ = 4, onBgDown} = {}) {
  let drag = null;
  addPinch(el, (k, mx, my, dx, dy) => { zoomSt(st, k, mx, my, dx, dy, minZ, maxZ); redraw(); }, () => { drag = null; });
  el.addEventListener('wheel', e => {
    e.preventDefault();
    const r = el.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
    const k = Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0015)); const nz = clamp(st.z * k, minZ, maxZ);
    st.x = mx - (mx - st.x) * nz / st.z; st.y = my - (my - st.y) * nz / st.z; st.z = nz; redraw();
  }, {passive: false});
  el.addEventListener('pointerdown', e => {
    if (onBgDown && onBgDown(e) === false) return;
    drag = {x: e.clientX, y: e.clientY, sx: st.x, sy: st.y}; el.setPointerCapture(e.pointerId); el.style.cursor = 'grabbing';
  });
  el.addEventListener('pointermove', e => { if (!drag) return; st.x = drag.sx + e.clientX - drag.x; st.y = drag.sy + e.clientY - drag.y; redraw(); });
  const up = () => { drag = null; el.style.cursor = ''; };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
}

/* ---------- pellizco con dos dedos (táctil) ---------- */
function addPinch(el, zoomAt, onStart) {
  const pts = new Map(); let last = null;
  const measure = () => { const [a, b] = [...pts.values()]; return {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) || 1}; };
  el.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch') return;
    pts.set(e.pointerId, {x: e.clientX, y: e.clientY});
    if (pts.size === 2) { el._pinch = true; last = measure(); onStart?.(); e.stopImmediatePropagation(); }
  }, true);
  el.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, {x: e.clientX, y: e.clientY});
    if (pts.size >= 2 && last) { const m = measure(), r = el.getBoundingClientRect(); zoomAt(m.d / last.d, m.x - r.left, m.y - r.top, m.x - last.x, m.y - last.y); last = m; e.stopImmediatePropagation(); }
  }, true);
  const up = e => { pts.delete(e.pointerId); if (pts.size < 2) last = null; if (!pts.size) setTimeout(() => el._pinch = false, 0); if (el._pinch) e.stopImmediatePropagation(); };
  el.addEventListener('pointerup', up, true); el.addEventListener('pointercancel', up, true);
}
const zoomSt = (st, k, mx, my, dx, dy, min, max) => { const nz = clamp(st.z * k, min, max); st.x = mx - (mx - st.x) * nz / st.z + dx; st.y = my - (my - st.y) * nz / st.z + dy; st.z = nz; };
const IS_TOUCH = matchMedia('(pointer:coarse)').matches;
