/* ===== Lienzo: lluvia de ideas y mapas mentales ===== */
const NOTE_COLORS = ['#ffcf5a', '#5ce3b4', '#ff9fc8', '#7cc4ff', '#c08bff', '#ff7f5c', '#f1f4ff'];
const boardUI = {tool: 'select', sel: null, selLink: null, from: null};
VIEWS.board = {
  render(el) {
    if (!S.meta.boardOrder.length) { const b = {id: uid(), name: 'Lienzo 1', items: [], links: [], view: {x: 60, y: 60, z: 1}}; S.boards[b.id] = b; S.meta.boardOrder.push(b.id); commit(); }
    if (!S.boards[UI.board]) UI.board = S.meta.boardOrder[0];
    const B = S.boards[UI.board]; const st = B.view;
    el.innerHTML = `<style>.bd{flex:1;position:relative;overflow:hidden;background-color:transparent;background-image:radial-gradient(#ffffff22 1.2px,transparent 1.2px);touch-action:none}
      .bd-layer{position:absolute;left:0;top:0;transform-origin:0 0}
      .bd-links{position:absolute;left:0;top:0;overflow:visible;pointer-events:none}
      .bd-links path{pointer-events:stroke;cursor:pointer}
      .bi{position:absolute;border-radius:14px;box-shadow:0 10px 26px #0006;cursor:grab;display:flex;flex-direction:column}
      .bi.sel{outline:3px solid #fff;outline-offset:2px}.bi.from{outline:3px dashed var(--gold);outline-offset:3px}
      .bi.note{color:#1b1a3a;padding:12px 14px;font:700 16px/1.35 var(--sans)}
      .bi.note .tx{flex:1;outline:none;overflow:hidden;white-space:pre-wrap}
      .bi.text{background:none;box-shadow:none;color:#fff;font:800 28px/1.1 var(--serif);padding:4px}
      .bi.text .tx{outline:none;white-space:pre-wrap}
      .bi.ent{background:var(--glass);backdrop-filter:var(--blur);-webkit-backdrop-filter:var(--blur);border-color:var(--gb);border:1.5px solid var(--tc);color:#fff;flex-direction:row;align-items:center;gap:10px;padding:10px}
      .bi.ent .av{width:56px!important;height:56px!important;flex:none}
      .bi.ent b{font:800 16px/1.15 var(--serif);display:block}.bi.ent small{color:var(--mute);font-size:12px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
      .bi .rs{position:absolute;right:-6px;bottom:-6px;width:16px;height:16px;border-radius:5px;background:#fff;border:2px solid var(--deep);cursor:nwse-resize;display:none}
      .bi.sel .rs{display:block}
      .bd-pop{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);display:flex;gap:6px;align-items:center;background:var(--glass);backdrop-filter:var(--blur);-webkit-backdrop-filter:var(--blur);border-color:var(--gb);border:1px solid var(--line);padding:7px;border-radius:14px;flex-wrap:wrap;justify-content:center;max-width:94%}
      .bd-pop .cs{width:26px;height:26px;border-radius:8px;border:2px solid var(--deep);cursor:pointer}
      .bd-help{position:absolute;left:12px;top:10px;color:#dbe3ffcc;font-size:12px;background:var(--glass2);backdrop-filter:var(--blur);-webkit-backdrop-filter:var(--blur);padding:5px 9px;border-radius:9px;pointer-events:none}</style>
      <div class="vbar"><h1>Lienzo</h1><select class="inp" id="bSel" style="width:auto">${S.meta.boardOrder.map(id => `<option value="${id}" ${id === B.id ? 'selected' : ''}>${esc(S.boards[id].name)}</option>`).join('')}</select>
        <button class="ibtn" id="bNew" title="Nuevo lienzo">+</button><button class="ibtn" id="bRen" title="Renombrar">✎</button><button class="ibtn" id="bDelB" title="Borrar lienzo">×</button>
        <div class="seg">${[['select', 'Mover'], ['note', 'Nota'], ['text', 'Texto'], ['ent', 'Ficha'], ['link', 'Conectar']].map(([k, l]) => `<button data-tool="${k}" class="${boardUI.tool === k ? 'on' : ''}">${l}</button>`).join('')}</div>
        <span class="sp"></span><button class="btn ghost" id="bFit">Centrar</button></div>
      <div class="bd"><div class="bd-layer"><svg class="bd-links" width="1" height="1"></svg></div><div class="bd-help">${IS_TOUCH ? 'Tocá una nota para editarla o crear ideas hijas · dos dedos para zoom' : 'Elegí una nota y apretá Tab para crear una idea hija, o Enter para una hermana. Arrastrá fichas desde la barra lateral.'}</div><div class="bd-pop" id="bPop" hidden></div></div>`;
    const bd = $('.bd', el), layer = $('.bd-layer', el), svg = $('.bd-links', el);
    const apply = () => { layer.style.transform = `translate(${st.x}px,${st.y}px) scale(${st.z})`; bd.style.backgroundPosition = `${st.x}px ${st.y}px`; bd.style.backgroundSize = `${24 * st.z}px ${24 * st.z}px`; };
    const save = () => commit({side: false});
    const item = id => B.items.find(i => i.id === id);
    const center = it => ({x: it.x + it.w / 2, y: it.y + it.h / 2});
    function edge(a, b) { // punto del borde de a hacia b
      const ca = center(a), cb = center(b), dx = cb.x - ca.x, dy = cb.y - ca.y;
      const sx = (a.w / 2) / Math.abs(dx || 1e-6), sy = (a.h / 2) / Math.abs(dy || 1e-6), s = Math.min(sx, sy);
      return {x: ca.x + dx * s, y: ca.y + dy * s};
    }
    function drawLinks() {
      svg.innerHTML = `<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#f1f4ff"/></marker></defs>` + B.links.map(l => {
        const a = item(l.a), b = item(l.b); if (!a || !b) return '';
        const p1 = edge(a, b), p2 = edge(b, a), mx = (p1.x + p2.x) / 2, my = (p1.y + p2.y) / 2;
        const d = `M${p1.x} ${p1.y} C${(p1.x + mx) / 2} ${p1.y} ${(p2.x + mx) / 2} ${p2.y} ${p2.x} ${p2.y}`;
        return `<path d="${d}" fill="none" stroke="${boardUI.selLink === l.id ? '#ffcf5a' : '#f1f4ffcc'}" stroke-width="${boardUI.selLink === l.id ? 4 : 2.5}" marker-end="url(#ah)" data-link="${l.id}"/>
          <path d="${d}" fill="none" stroke="transparent" stroke-width="14" data-link="${l.id}"/>
          ${l.label ? `<g data-link="${l.id}" style="pointer-events:all;cursor:pointer"><rect x="${mx - l.label.length * 3.6 - 8}" y="${my - 12}" width="${l.label.length * 7.2 + 16}" height="22" rx="11" fill="#0b1a4d" stroke="#ffffff40"/><text x="${mx}" y="${my + 4}" text-anchor="middle" fill="#fff" font-size="12" font-weight="700" font-family="Nunito">${esc(l.label)}</text></g>` : ''}`;
      }).join('');
    }
    function itemHTML(it) {
      const sel = boardUI.sel === it.id ? 'sel' : '', fr = boardUI.from === it.id ? 'from' : '';
      if (it.kind === 'ent') {
        const e = S.ents[it.ent];
        return `<div class="bi ent ${sel} ${fr}" data-id="${it.id}" style="left:${it.x}px;top:${it.y}px;width:${it.w}px;height:${it.h}px;--tc:${e ? TYPES[e.type].color : '#888'}">${e ? avatar(e, 56) + `<div><b>${esc(e.name)}</b><small>${esc(e.summary || TYPES[e.type].one)}</small></div>` : '<small>Ficha borrada</small>'}<span class="rs"></span></div>`;
      }
      return `<div class="bi ${it.kind} ${sel} ${fr}" data-id="${it.id}" style="left:${it.x}px;top:${it.y}px;width:${it.w}px;${it.kind === 'note' ? `height:${it.h}px;background:${esc(it.color)}` : `color:${esc(it.color || '#fff')}`}"><div class="tx">${esc(it.text)}</div><span class="rs"></span></div>`;
    }
    function draw() { $$('.bi', layer).forEach(x => x.remove()); layer.insertAdjacentHTML('beforeend', B.items.map(itemHTML).join('')); B.items.forEach(it => { if (it.kind === 'text') it.h = layer.querySelector(`[data-id="${it.id}"]`).offsetHeight; }); drawLinks(); pop(); }
    function pop() {
      const p = $('#bPop', el); const it = item(boardUI.sel); const l = B.links.find(x => x.id === boardUI.selLink);
      if (l) { p.hidden = false; p.innerHTML = `<button class="btn" data-p="lbl">Etiqueta</button><button class="btn" data-p="flip">Invertir</button><button class="btn danger" data-p="dell">Borrar conexión</button>`; return; }
      if (!it) { p.hidden = true; return; }
      p.hidden = false;
      p.innerHTML = (it.kind !== 'ent' ? NOTE_COLORS.map(c => `<span class="cs" data-c="${c}" style="background:${c}" title="Color"></span>`).join('') : `<button class="btn" data-p="open">Abrir ficha</button>`) +
        `<button class="btn" data-p="child">+ Idea hija</button>${it.kind === 'note' ? '<button class="btn" data-p="toent">Convertir en ficha</button>' : ''}<button class="btn danger" data-p="del">Borrar</button>`;
    }
    const addItem = (kind, x, y, extra = {}) => {
      const it = {id: uid(), kind, x: Math.round(x), y: Math.round(y), w: kind === 'ent' ? 220 : kind === 'text' ? 300 : 200, h: kind === 'ent' ? 86 : kind === 'text' ? 40 : 110, text: kind === 'text' ? 'Título' : '', color: kind === 'note' ? NOTE_COLORS[B.items.length % NOTE_COLORS.length] : '#ffffff', ...extra};
      B.items.push(it); boardUI.sel = it.id; boardUI.selLink = null; save(); draw(); return it;
    };
    const editText = it => {
      const tx = $(`.bi[data-id="${it.id}"] .tx`, layer); if (!tx) return;
      tx.contentEditable = 'true'; tx.focus(); document.getSelection().selectAllChildren(tx);
      tx.onkeydown = e => { if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) tx.blur(); e.stopPropagation(); };
      tx.onblur = () => { tx.contentEditable = 'false'; it.text = tx.innerText; save(); drawLinks(); };
    };
    const child = (parent, sibling) => {
      const base = sibling ? item(B.links.find(l => l.b === parent.id)?.a) : parent;
      const kids = base ? B.links.filter(l => l.a === base.id).map(l => item(l.b)).filter(Boolean) : [];
      const x = sibling ? parent.x : parent.x + parent.w + 80;
      const y = sibling ? parent.y + parent.h + 30 : (kids.length ? Math.max(...kids.map(k => k.y + k.h)) + 30 : parent.y);
      const n = addItem('note', x, y, {color: parent.kind === 'note' ? parent.color : '#7cc4ff'});
      if (base) B.links.push({id: uid(), a: base.id, b: n.id, label: ''}); save(); draw(); editText(n);
    };
    const toWorld = (cx, cy) => { const r = bd.getBoundingClientRect(); return {x: (cx - r.left - st.x) / st.z, y: (cy - r.top - st.y) / st.z}; };
    apply(); draw();
    bd.addEventListener('wheel', e => { e.preventDefault(); const r = bd.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top, nz = clamp(st.z * Math.exp(-e.deltaY * .0015), .2, 3); st.x = mx - (mx - st.x) * nz / st.z; st.y = my - (my - st.y) * nz / st.z; st.z = nz; apply(); saveView(); }, {passive: false});
    const saveView = debounce(save, 800);
    let drag = null;
    addPinch(bd, (k, mx, my, dx, dy) => { zoomSt(st, k, mx, my, dx, dy, .2, 3); apply(); saveView(); }, () => { drag = null; });
    bd.addEventListener('pointerdown', async e => {
      if (e.target.closest('.bd-pop')) return;
      const bi = e.target.closest('.bi'), lk = e.target.closest('[data-link]');
      if (bi?.querySelector('.tx[contenteditable=true]')) return;
      if (lk && !bi) { boardUI.selLink = lk.dataset.link; boardUI.sel = null; draw(); return; }
      if (bi) {
        const it = item(bi.dataset.id);
        if (boardUI.tool === 'link' || e.shiftKey) {
          if (!boardUI.from) { boardUI.from = it.id; draw(); }
          else if (boardUI.from !== it.id) { B.links.push({id: uid(), a: boardUI.from, b: it.id, label: ''}); boardUI.from = null; save(); draw(); }
          return;
        }
        boardUI.sel = it.id; boardUI.selLink = null; $$('.bi', layer).forEach(x => x.classList.toggle('sel', x === bi)); pop();
        const p = toWorld(e.clientX, e.clientY);
        drag = e.target.classList.contains('rs') ? {it, rs: true, ox: p.x, oy: p.y, w: it.w, h: it.h, el: bi} : {it, ox: p.x - it.x, oy: p.y - it.y, el: bi};
        bd.setPointerCapture(e.pointerId); return;
      }
      boardUI.selLink = null;
      if (['note', 'text'].includes(boardUI.tool)) { const p = toWorld(e.clientX, e.clientY); const it = addItem(boardUI.tool, p.x - 100, p.y - 30); boardUI.tool = 'select'; $$('[data-tool]', el).forEach(b => b.classList.toggle('on', b.dataset.tool === 'select')); editText(it); return; }
      if (boardUI.tool === 'ent') {
        const p = toWorld(e.clientX, e.clientY);
        const r = await ask({title: 'Agregar ficha al lienzo', fields: [{k: 'id', label: 'Ficha', type: 'select', options: ents().sort((a, b) => a.name.localeCompare(b.name)).map(x => [x.id, x.name + ' · ' + TYPES[x.type].one])}], ok: 'Agregar'});
        if (r?.id) addItem('ent', p.x - 110, p.y - 43, {ent: r.id});
        return;
      }
      if (boardUI.sel || boardUI.from) { boardUI.sel = null; boardUI.from = null; draw(); }
      drag = {pan: true, x: e.clientX, y: e.clientY, sx: st.x, sy: st.y}; bd.setPointerCapture(e.pointerId);
    });
    bd.addEventListener('pointermove', e => {
      if (!drag) return;
      if (drag.pan) { st.x = drag.sx + e.clientX - drag.x; st.y = drag.sy + e.clientY - drag.y; apply(); return; }
      const p = toWorld(e.clientX, e.clientY); drag.moved = true;
      if (drag.rs) { drag.it.w = Math.max(120, Math.round(drag.w + p.x - drag.ox)); drag.it.h = Math.max(50, Math.round(drag.h + p.y - drag.oy)); drag.el.style.width = drag.it.w + 'px'; if (drag.it.kind !== 'text') drag.el.style.height = drag.it.h + 'px'; }
      else { drag.it.x = Math.round(p.x - drag.ox); drag.it.y = Math.round(p.y - drag.oy); drag.el.style.left = drag.it.x + 'px'; drag.el.style.top = drag.it.y + 'px'; }
      drawLinks();
    });
    bd.addEventListener('pointerup', () => { if (drag?.pan) saveView(); else if (drag?.moved) save(); drag = null; });
    bd.addEventListener('dblclick', e => {
      const tg = document.elementFromPoint(e.clientX, e.clientY) || e.target;
      const bi = tg.closest('.bi'); const lk = tg.closest('[data-link]');
      if (bi) { const it = item(bi.dataset.id); it.kind === 'ent' ? (it.ent && S.ents[it.ent] && openEntity(it.ent)) : editText(it); return; }
      if (lk) { linkLabel(B.links.find(l => l.id === lk.dataset.link)); return; }
      const p = toWorld(e.clientX, e.clientY); editText(addItem('note', p.x - 100, p.y - 55));
    });
    const linkLabel = async l => { const r = await ask({title: 'Etiqueta de la conexión', fields: [{k: 'label', label: 'Texto', value: l.label}], ok: 'Guardar'}); if (r) { l.label = r.label; save(); drawLinks(); } };
    $('#bPop', el).addEventListener('click', async e => {
      const it = item(boardUI.sel), l = B.links.find(x => x.id === boardUI.selLink);
      const c = e.target.closest('[data-c]'); if (c && it) { it.color = c.dataset.c; save(); draw(); return; }
      const k = e.target.closest('[data-p]')?.dataset.p; if (!k) return;
      if (k === 'del' && it) { const snap = clone({it, links: B.links.filter(x => x.a === it.id || x.b === it.id)}); B.items = B.items.filter(x => x !== it); B.links = B.links.filter(x => x.a !== it.id && x.b !== it.id); boardUI.sel = null; save(); draw(); toast('Elemento borrado', () => { B.items.push(snap.it); B.links.push(...snap.links); save(); draw(); }); }
      if (k === 'child' && it) child(it, false);
      if (k === 'open' && it?.ent) openEntity(it.ent);
      if (k === 'toent' && it) { const r = await ask({title: 'Convertir en ficha', fields: [{k: 'name', label: 'Nombre', value: it.text.split('\n')[0].slice(0, 60)}, {k: 'type', label: 'Tipo', type: 'select', value: 'nota', options: Object.entries(TYPES).map(([a, b]) => [a, b.one])}], ok: 'Crear ficha'}); if (r?.name) { const en = newEntity(r.type, r.name, {summary: it.text}); Object.assign(it, {kind: 'ent', ent: en.id, w: 220, h: 86}); save(); draw(); } }
      if (k === 'lbl' && l) linkLabel(l);
      if (k === 'flip' && l) { [l.a, l.b] = [l.b, l.a]; save(); drawLinks(); }
      if (k === 'dell' && l) { B.links = B.links.filter(x => x !== l); boardUI.selLink = null; save(); draw(); }
    });
    const onKey = e => {
      if (UI.view !== 'board' || e.target.closest('input,textarea,[contenteditable=true]') || $('#modalRoot').innerHTML) return;
      const it = item(boardUI.sel);
      if ((e.key === 'Delete' || e.key === 'Backspace') && (it || boardUI.selLink)) { e.preventDefault(); $(`#bPop [data-p="${it ? 'del' : 'dell'}"]`, el)?.click(); }
      else if (e.key === 'Tab' && it) { e.preventDefault(); child(it, false); }
      else if (e.key === 'Enter' && it) { e.preventDefault(); child(it, true); }
      else if (e.key === 'F2' && it && it.kind !== 'ent') editText(it);
    };
    document.addEventListener('keydown', onKey);
    bd.addEventListener('dragover', e => { if (e.dataTransfer.types.includes('text/forja-ent')) e.preventDefault(); });
    bd.addEventListener('drop', e => { const id = e.dataTransfer.getData('text/forja-ent'); if (!id) return; e.preventDefault(); const p = toWorld(e.clientX, e.clientY); addItem('ent', p.x - 110, p.y - 43, {ent: id}); });
    $$('[data-tool]', el).forEach(b => b.onclick = () => { boardUI.tool = b.dataset.tool; boardUI.from = null; $$('[data-tool]', el).forEach(x => x.classList.toggle('on', x === b)); bd.style.cursor = boardUI.tool === 'select' ? '' : 'crosshair'; });
    $('#bSel', el).onchange = e => go('board', {board: e.target.value});
    $('#bNew', el).onclick = async () => { const r = await ask({title: 'Nuevo lienzo', fields: [{k: 'name', label: 'Nombre', value: 'Lienzo ' + (S.meta.boardOrder.length + 1)}], ok: 'Crear'}); if (r) { const b = {id: uid(), name: r.name || 'Lienzo', items: [], links: [], view: {x: 60, y: 60, z: 1}}; S.boards[b.id] = b; S.meta.boardOrder.push(b.id); commit({side: false}); go('board', {board: b.id}); } };
    $('#bRen', el).onclick = async () => { const r = await ask({title: 'Renombrar lienzo', fields: [{k: 'name', label: 'Nombre', value: B.name}], ok: 'Guardar'}); if (r) { B.name = r.name || B.name; save(); rerender(); } };
    $('#bDelB', el).onclick = async () => { if (await confirmDlg('¿Borrar «' + B.name + '»?', 'Se borran sus notas y conexiones. Las fichas del mundo no se tocan.')) { delete S.boards[B.id]; S.meta.boardOrder = S.meta.boardOrder.filter(x => x !== B.id); UI.board = null; commit({side: false}); rerender(); } };
    $('#bFit', el).onclick = () => { if (!B.items.length) return; const x1 = Math.min(...B.items.map(i => i.x)), y1 = Math.min(...B.items.map(i => i.y)), x2 = Math.max(...B.items.map(i => i.x + i.w)), y2 = Math.max(...B.items.map(i => i.y + i.h)); st.z = clamp(Math.min((bd.clientWidth - 80) / (x2 - x1), (bd.clientHeight - 80) / (y2 - y1)), .2, 1.5); st.x = (bd.clientWidth - (x2 - x1) * st.z) / 2 - x1 * st.z; st.y = (bd.clientHeight - (y2 - y1) * st.z) / 2 - y1 * st.z; apply(); save(); };
    this.cleanup = () => document.removeEventListener('keydown', onKey);
  },
  leave() { this.cleanup?.(); }
};
