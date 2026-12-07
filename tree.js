/* ===== Árbol de relaciones ===== */
const treeUI = {mode: 'familia', sel: null, st: null};
VIEWS.tree = {
  render(el) {
    const fam = treeUI.mode === 'familia';
    const people = ents().filter(e => fam ? e.type === 'personaje' || e.type === 'criatura' : true).sort((a, b) => a.name.localeCompare(b.name));
    const R = S.meta.rels;
    const childrenOf = id => fam
      ? R.filter(r => r.label === 'padre/madre de' && r.a === id).map(r => r.b)
      : [...R.filter(r => (r.label === 'miembro de') && r.b === id).map(r => r.a), ...R.filter(r => (r.label === 'lidera' || r.label === 'gobierna' || r.label === 'mentor de') && r.a === id).map(r => r.b)];
    const partnersOf = id => fam ? R.filter(r => r.label === 'pareja de' && (r.a === id || r.b === id)).map(r => r.a === id ? r.b : r.a) : [];
    const parentsOf = id => R.filter(r => r.label === 'padre/madre de' && r.b === id).map(r => r.a);
    let root = S.meta.treeRoot && S.ents[S.meta.treeRoot] ? S.meta.treeRoot : null;
    if (!fam) root = treeUI.orgRoot && S.ents[treeUI.orgRoot] ? treeUI.orgRoot : (byType('faccion')[0]?.id || null);
    if (fam && !root) root = people.find(p => !parentsOf(p.id).length && childrenOf(p.id).length)?.id || people[0]?.id;

    el.innerHTML = `<style>.t-wrap{flex:1;position:relative;overflow:hidden;background:transparent;touch-action:none}
      .t-wrap svg{position:absolute;inset:0;width:100%;height:100%}
      .tcard{cursor:pointer}.tcard rect.bg{fill:var(--bg2);stroke:#ffffff30;stroke-width:1.5}.tcard:hover rect.bg{stroke:#ffcf5a}.tcard.sel rect.bg{stroke:#ffcf5a;stroke-width:3}
      .tcard text{fill:#fff;font:700 13px 'Nunito'}.tcard text.sm{fill:#aebde9;font:600 11px 'Nunito'}
      .t-act{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);display:flex;gap:6px;background:var(--glass);backdrop-filter:var(--blur);-webkit-backdrop-filter:var(--blur);border-color:var(--gb);border:1px solid var(--line);padding:8px;border-radius:14px;flex-wrap:wrap;justify-content:center;max-width:94%}</style>
      <div class="vbar"><h1>Árbol de relaciones</h1><div class="seg"><button data-m="familia" class="${fam ? 'on' : ''}">Familia</button><button data-m="org" class="${!fam ? 'on' : ''}">Organización</button></div>
        <label for="tRoot" style="color:var(--mute);font-size:13px;font-weight:700">Desde</label><select class="inp" id="tRoot" style="width:auto">${(fam ? people : ents().sort((a, b) => a.name.localeCompare(b.name))).map(p => `<option value="${p.id}" ${p.id === root ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>
        <span class="sp"></span><button class="btn ghost" id="tFit">Centrar</button></div>
      <div class="t-wrap"><svg><g id="tg"></g></svg>${root ? '' : '<div class="empty"><h2>Sin árbol todavía</h2><p>Creá personajes y conectalos con «padre/madre de» o «pareja de».</p></div>'}<div class="t-act" id="tAct" hidden></div></div>`;
    if (!root) return;
    const CW = 150, CH = 64, GX = 26, GY = 70, PG = 14;
    const visited = new Set(); const nodes = []; const edges = []; const couples = [];
    function measure(id) {
      if (visited.has(id)) return null; visited.add(id);
      const partners = partnersOf(id).filter(p => !visited.has(p) && S.ents[p]); partners.forEach(p => visited.add(p));
      const unit = [id, ...partners];
      const kids = [...new Set(unit.flatMap(childrenOf))].filter(k => !visited.has(k) && S.ents[k]);
      const sub = kids.map(measure).filter(Boolean);
      const uw = unit.length * CW + (unit.length - 1) * PG;
      const cw = sub.reduce((s, t) => s + t.w, 0) + Math.max(0, sub.length - 1) * GX;
      return {unit, sub, w: Math.max(uw, cw), uw};
    }
    function place(t, x, depth) {
      const y = depth * (CH + GY);
      const ux = x + (t.w - t.uw) / 2;
      t.unit.forEach((id, i) => nodes.push({id, x: ux + i * (CW + PG), y, partner: i > 0}));
      if (t.unit.length > 1) couples.push({x1: ux + CW, x2: ux + CW + PG, y: y + CH / 2});
      const anchorX = t.unit.length > 1 ? ux + CW + PG / 2 : ux + CW / 2;
      let cx = x + (t.w - (t.sub.reduce((s, c) => s + c.w, 0) + Math.max(0, t.sub.length - 1) * GX)) / 2;
      for (const c of t.sub) { const kidX = cx + (c.w - c.uw) / 2 + CW / 2; edges.push({x1: anchorX, y1: y + CH, x2: kidX, y2: y + CH + GY}); place(c, cx, depth + 1); cx += c.w + GX; }
    }
    const T = measure(root); place(T, 0, 0);
    const g = $('#tg', el);
    g.innerHTML = edges.map(e => { const my = e.y1 + GY / 2; return `<path d="M${e.x1} ${e.y1}V${my}H${e.x2}V${e.y2}" fill="none" stroke="#ffffff70" stroke-width="2"/>`; }).join('') +
      couples.map(c => `<path d="M${c.x1} ${c.y}H${c.x2}" stroke="#ff9fc8" stroke-width="3"/>`).join('') +
      nodes.map(n => {
        const e = S.ents[n.id]; const col = TYPES[e.type].color;
        const sub = fam ? (e.fields || []).find(f => /nac|edad|título/i.test(f.k))?.v || TYPES[e.type].one : relsOf(e.id).find(r => r.a === e.id)?.label || TYPES[e.type].one;
        return `<g class="tcard ${treeUI.sel === n.id ? 'sel' : ''}" data-id="${n.id}" transform="translate(${n.x} ${n.y})"><rect class="bg" width="${CW}" height="${CH}" rx="14"/><rect x="0" y="0" width="5" height="${CH}" rx="2" fill="${col}"/>
          ${true ? `<clipPath id="cp${n.id}"><rect x="10" y="10" width="44" height="44" rx="10"/></clipPath><image href="${esc(entImg(e))}" x="10" y="10" width="44" height="44" preserveAspectRatio="xMidYMid slice" clip-path="url(#cp${n.id})"/>` : `<rect x="10" y="10" width="44" height="44" rx="10" fill="${col}33"/><g transform="translate(20 20) scale(1)" fill="none" stroke="${col}" stroke-width="2" stroke-linecap="round"><path d="${TYPES[e.type].glyph}"/></g>`}
          <text x="62" y="29">${esc(e.name.length > 13 ? e.name.slice(0, 12) + '…' : e.name)}</text><text class="sm" x="62" y="46">${esc(String(sub).slice(0, 16))}</text></g>`;
      }).join('');
    const wrap = $('.t-wrap', el), svg = $('svg', wrap);
    const st = treeUI.st && treeUI.st.root === root + treeUI.mode ? treeUI.st : (treeUI.st = {x: 0, y: 0, z: 1, root: root + treeUI.mode, fit: true});
    const apply = () => g.setAttribute('transform', `translate(${st.x} ${st.y}) scale(${st.z})`);
    const fit = () => { const W = wrap.clientWidth, H = wrap.clientHeight, tw = T.w, th = (Math.max(...nodes.map(n => n.y)) + CH); st.z = clamp(Math.min((W - 60) / tw, (H - 120) / th), .3, 1.3); st.x = (W - tw * st.z) / 2; st.y = 40; apply(); };
    if (st.fit) { st.fit = false; requestAnimationFrame(fit); } else apply();
    panZoom(wrap, st, apply, {onBgDown: e => !e.target.closest('.tcard') && !e.target.closest('.t-act')});
    $('#tFit', el).onclick = fit;
    $('.seg', el).onclick = e => { const b = e.target.closest('[data-m]'); if (b) { treeUI.mode = b.dataset.m; treeUI.sel = null; rerender(); } };
    $('#tRoot', el).onchange = e => { if (fam) S.meta.treeRoot = e.target.value; else treeUI.orgRoot = e.target.value; treeUI.st = null; commit({side: false}); rerender(); };
    wrap.addEventListener('click', e => { const c = e.target.closest('.tcard'); if (c) { treeUI.sel = c.dataset.id; $$('.tcard', g).forEach(x => x.classList.toggle('sel', x === c)); actions(); } });
    wrap.addEventListener('dblclick', e => { const c = e.target.closest('.tcard'); if (c) openEntity(c.dataset.id); });
    const actions = () => {
      const a = $('#tAct', el); const e = S.ents[treeUI.sel]; if (!e) { a.hidden = true; return; }
      a.hidden = false;
      a.innerHTML = `<b style="align-self:center;padding:0 6px;font-family:var(--serif)">${esc(e.name)}</b><button class="btn" data-a="open">Abrir ficha</button>${fam ? '<button class="btn" data-a="kid">+ Hijo/a</button><button class="btn" data-a="partner">+ Pareja</button><button class="btn" data-a="parent">+ Padre/madre</button>' : '<button class="btn" data-a="member">+ Miembro</button>'}<button class="btn ghost" data-a="root">Ver desde acá</button>`;
      a.onclick = async ev => {
        const k = ev.target.closest('[data-a]')?.dataset.a; if (!k) return;
        if (k === 'open') return openEntity(e.id);
        if (k === 'root') { if (fam) S.meta.treeRoot = e.id; else treeUI.orgRoot = e.id; treeUI.st = null; commit({side: false}); return rerender(); }
        const label = {kid: 'Nuevo hijo/a de ', partner: 'Pareja de ', parent: 'Padre o madre de ', member: 'Nuevo miembro de '}[k] + e.name;
        const opts = [['__new', '— Crear personaje nuevo —'], ...people.filter(p => p.id !== e.id).map(p => [p.id, p.name])];
        const r = await ask({title: label, fields: [{k: 'who', label: 'Elegí', type: 'select', value: '__new', options: opts}, {k: 'name', label: 'Nombre (si es nuevo)'}], ok: 'Agregar'});
        if (!r) return;
        let id = r.who;
        if (id === '__new') { if (!r.name.trim()) return; id = newEntity('personaje', r.name.trim()).id; }
        if (k === 'kid') { addRel(e.id, id, 'padre/madre de'); partnersOf(e.id).forEach(p => addRel(p, id, 'padre/madre de')); }
        if (k === 'partner') addRel(e.id, id, 'pareja de');
        if (k === 'parent') { addRel(id, e.id, 'padre/madre de'); if (S.meta.treeRoot === e.id) S.meta.treeRoot = id; }
        if (k === 'member') addRel(id, e.id, 'miembro de');
        rerender();
      };
    };
    actions();
  }
};
