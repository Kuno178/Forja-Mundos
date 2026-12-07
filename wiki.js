/* ===== Wiki: explorar + página de ficha ===== */
const wikiFilter = {type: null};
VIEWS.wiki = {
  render(el) { UI.sel && S.ents[UI.sel] ? this.page(el, S.ents[UI.sel]) : this.explore(el); },

  explore(el) {
    const t = wikiFilter.type;
    const groups = Object.entries(TYPES).filter(([k]) => !t || k === t);
    el.innerHTML = `<style>
      .v-wiki{overflow:auto;display:block}
      .ex-hero{padding:clamp(20px,3vw,40px) clamp(16px,3vw,40px) 10px;background:transparent}
      .ex-hero h1{font:800 clamp(32px,4vw,48px)/1.05 var(--serif);margin:0 0 4px}
      .ex-hero p{color:var(--mute);margin:0 0 14px}
      .ex-bar{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
      .ex-body{padding:10px clamp(16px,3vw,40px) 60px;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,420px),1fr));gap:18px}
      .ex-g{background:var(--glass);backdrop-filter:var(--blur);-webkit-backdrop-filter:var(--blur);border-color:var(--gb);border:1px solid var(--line);border-radius:18px;padding:14px 14px 8px}
      .ex-g h2{font:800 20px var(--serif);margin:0 0 8px;display:flex;align-items:center;gap:8px}
      .ex-g h2 i{width:12px;height:12px;border-radius:4px}
      .ex-g h2 button{margin-left:auto}
      .cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
      .card{border-radius:14px;overflow:hidden;background:var(--glass);border:1px solid var(--line);cursor:pointer;transition:transform .15s}
      .card:hover{transform:translateY(-2px);border-color:#ffffff40}
      .card .art{aspect-ratio:4/3;display:grid;place-items:center;background:linear-gradient(135deg,var(--tc,#555)33,var(--deep))}
      .card .art img{width:100%;height:100%;object-fit:cover}
      .card .art .av{width:52px!important;height:52px!important}
      .card b{display:block;padding:8px 10px 0;font:700 15px/1.2 var(--serif)}
      .card small{display:block;padding:2px 10px 9px;color:var(--mute);font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .qs{display:inline-block;padding:0 7px;border-radius:99px;font-weight:800;font-size:11px;background:#ffcf5a33;color:#ffe08a}.qs-1{background:#7cc4ff33;color:#bfe0ff}.qs-2{background:#5ce3b433;color:#a5f3d6}.qs-3{background:#ff6b7d33;color:#ffb3bd}
      .ex-empty{color:var(--mute);font-size:14px;padding:6px 2px 12px}
    </style>
    <div class="ex-hero"><h1>Explorar el mundo</h1><p>${ents().length} fichas en ${esc(S.meta.title)}. Escribí @ en cualquier texto para enlazarlas.</p>
      <div class="ex-bar"><span class="chip ${!t ? 'on' : ''}" data-t="">Todo</span>${Object.entries(TYPES).map(([k, v]) => `<span class="chip ${t === k ? 'on' : ''}" data-t="${k}" style="${t === k ? 'color:' + v.color : ''}">${typeDot(k)}${v.label}</span>`).join('')}</div></div>
    <div class="ex-body">${groups.map(([k, v]) => {
      const list = byType(k);
      return `<section class="ex-g"><h2><i style="background:${v.color}"></i>${v.label}<button class="btn ghost" data-new="${k}">+ ${v.one}</button></h2>
        ${list.length ? `<div class="cards">${list.map(e => `<div class="card" data-id="${e.id}" style="--tc:${v.color}"><div class="art"><img src="${esc(entImg(e))}" alt=""></div><b>${esc(e.name)}</b><small>${e.type === 'mision' ? `<span class="qs qs-${QUEST_STATES.indexOf((e.fields || []).find(f => f.k === 'Estado')?.v)}">${esc((e.fields || []).find(f => f.k === 'Estado')?.v || 'Pendiente')}</span> ` : e.type === 'evento' && e.when ? esc(fmtWhen(e.when)) + ' · ' : ''}${esc(e.summary || TYPES[e.type].one)}</small></div>`).join('')}</div>` : `<div class="ex-empty">Sin ${v.label.toLowerCase()} todavía.</div>`}</section>`;
    }).join('')}</div>`;
    $('.ex-bar', el).onclick = e => { const c = e.target.closest('[data-t]'); if (c) { wikiFilter.type = c.dataset.t || null; rerender(); } };
    el.addEventListener('click', async e => {
      const c = e.target.closest('.card'); if (c) return openEntity(c.dataset.id);
      const n = e.target.closest('[data-new]');
      if (n) newEntityDlg(n.dataset.new);
    });
  },

  page(el, e) {
    const t = TYPES[e.type];
    const rels = relsOf(e.id);
    const back = backlinks(e.id);
    const pinMaps = Object.values(S.maps).filter(m => m.pins.some(p => p.ent === e.id));
    const cal = S.meta.calendar || '';
    el.innerHTML = `<style>
      .v-wiki{overflow:auto;display:block}
      .wp-hero{position:relative;min-height:230px;display:flex;align-items:flex-end;padding:24px clamp(16px,3vw,40px);background:linear-gradient(135deg,${t.color}55,var(--bg) 70%);overflow:hidden}
      .wp-hero .bgimg{position:absolute;inset:-30px;background-size:cover;background-position:center;filter:blur(26px) saturate(1.3);opacity:.55}
      .wp-hero::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,#0000,var(--bg))}
      .wp-head{position:relative;z-index:1;display:flex;gap:20px;align-items:flex-end;width:100%;flex-wrap:wrap}
      .wp-portrait{width:150px;height:150px;border-radius:20px;overflow:hidden;box-shadow:0 14px 40px #0008;cursor:pointer;flex:none;border:2px solid #ffffff30;background:var(--deep);display:grid;place-items:center}
      .wp-portrait img{width:100%;height:100%;object-fit:cover}
      .wp-title{flex:1;min-width:220px}
      .wp-title h1{font:800 clamp(32px,4vw,50px)/1.03 var(--serif);margin:4px 0;outline:none}
      .wp-title .sum{color:#dfe6ff;font-size:16px;outline:none;max-width:70ch}
      .wp-acts{display:flex;gap:6px;flex-wrap:wrap}
      .wp-body{display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:24px;padding:20px clamp(16px,3vw,40px) 80px;max-width:1300px}
      .wp-text{background:var(--glass);backdrop-filter:var(--blur);-webkit-backdrop-filter:var(--blur);border-color:var(--gb);border:1px solid var(--line);border-radius:16px;padding:6px 22px 22px;min-height:280px}
      .wp-text .tb{display:flex;gap:4px;padding:8px 0;border-bottom:1px solid var(--line);margin-bottom:6px;position:sticky;top:0;background:var(--bg2);z-index:1}
      .prose{font:18px/1.7 var(--serif);outline:none;min-height:220px}
      .prose h2{font:800 26px/1.2 var(--serif);margin:22px 0 6px}.prose h3{font:700 21px var(--serif);margin:18px 0 4px}
      .prose:empty::before{content:"Escribí la historia de esta ficha. Usá @ para enlazar otras.";color:var(--mute)}
      .box{background:var(--glass);backdrop-filter:var(--blur);-webkit-backdrop-filter:var(--blur);border-color:var(--gb);border:1px solid var(--line);border-radius:16px;padding:14px;margin-bottom:14px}
      .box h3{font:800 16px var(--serif);margin:0 0 8px;display:flex;align-items:center;gap:6px}
      .box h3 button{margin-left:auto}
      .fld{display:grid;grid-template-columns:110px 1fr 24px;gap:6px;margin-bottom:6px;align-items:center}
      .fld input{background:var(--deep);border:1px solid var(--line);border-radius:7px;padding:5px 7px;font-size:14px}
      .fld input:first-child{color:var(--mute);font-weight:700}
      .x{border:0;background:none;color:var(--mute);font-size:16px;border-radius:6px}.x:hover{color:var(--danger);background:#ffffff10}
      .rel{display:flex;align-items:center;gap:8px;padding:5px 4px;border-radius:9px;cursor:pointer;font-size:14px}
      .rel:hover{background:#ffffff0c}.rel .av{flex:none}
      .rel small{color:var(--mute);display:block;font-size:12px}
      .rel .x{margin-left:auto}
      .ev-when{display:flex;gap:8px;align-items:center}.ev-when input{width:90px}
      @media(max-width:1000px){.wp-body{grid-template-columns:1fr}}
    </style>
    <div class="wp-hero"><div class="bgimg" style="background-image:url(${esc('"' + entImg(e) + '"')})"></div>
      <div class="wp-head">
        <div class="wp-portrait" id="wpImg" title="Cambiar imagen"><img src="${esc(entImg(e))}" alt=""></div>
        <div class="wp-title"><span class="chip on" style="color:${t.color}">${typeDot(e.type)}${t.one}</span>
          <h1 contenteditable="true" id="wpName" spellcheck="false">${esc(e.name)}</h1>
          <div class="sum" contenteditable="true" id="wpSum">${esc(e.summary || '')}</div></div>
        <div class="wp-acts">
          <button class="btn ghost" id="wpBack">← Explorar</button>
          <button class="btn" id="wpGraph">Ver en grafo</button>
          ${e.img ? '<button class="btn ghost" id="wpImgX">Quitar imagen</button>' : ''}
          <button class="btn danger" id="wpDel">Borrar</button>
        </div>
      </div></div>
    <div class="wp-body">
      <div class="wp-text"><div class="tb">
        <button class="ibtn" data-cmd="bold" title="Negrita"><b>N</b></button><button class="ibtn" data-cmd="italic" title="Cursiva"><i>C</i></button>
        <button class="ibtn" data-cmd="h2" title="Título">T</button><button class="ibtn" data-cmd="h3" title="Subtítulo">t</button>
        <button class="ibtn" data-cmd="insertUnorderedList" title="Lista">•</button><button class="ibtn" data-cmd="p" title="Párrafo">¶</button>
        <span style="flex:1"></span><button class="btn ghost" data-cmd="secret" title="Marcar la selección como secreto">Secreto</button><button class="btn ghost" data-cmd="autolink" title="Enlazar automáticamente los nombres de otras fichas">Enlazar nombres</button>
      </div><div class="prose" contenteditable="true" id="wpBody">${e.body || ''}</div></div>
      <aside>
        <div class="box"><h3>Tipo y detalles</h3>
          <select class="inp" id="wpType" style="margin-bottom:10px">${Object.entries(TYPES).map(([k, v]) => `<option value="${k}" ${k === e.type ? 'selected' : ''}>${v.one}</option>`).join('')}</select>
          ${e.type === 'evento' ? `<label class="f">Cuándo (${esc(cal)})</label><div class="ev-when"><input class="inp" type="number" id="wpDay" value="${e.when?.day ?? ''}" placeholder="Día" aria-label="Día" style="width:64px"><select class="inp" id="wpMonth" aria-label="Mes"><option value="">— mes —</option>${calDef().months.map((m, i) => `<option value="${i + 1}" ${e.when?.month === i + 1 ? 'selected' : ''}>${esc(m[0])}</option>`).join('')}</select></div><div class="ev-when" style="margin-top:6px">Año <input class="inp" type="number" id="wpStart" value="${e.when?.start ?? 0}" aria-label="Año de inicio"> a <input class="inp" type="number" id="wpEnd" value="${e.when?.end ?? ''}" placeholder="—" aria-label="Año de fin"></div><label class="f" for="wpLane">Carril de la línea de tiempo</label><input class="inp" id="wpLane" value="${esc(e.lane || '')}" list="laneList"><datalist id="laneList">${[...new Set(ents().map(x => x.lane).filter(Boolean))].map(l => `<option value="${esc(l)}">`).join('')}</datalist>` : ''}
          <label class="f">Campos</label><div id="wpFields">${(e.fields || []).map((f, i) => `<div class="fld" data-i="${i}"><input value="${esc(f.k)}" data-k="k" aria-label="Campo">${e.type === 'mision' && f.k === 'Estado' ? `<select class="inp" data-k="v" aria-label="Estado" style="padding:5px 7px;font-size:14px">${QUEST_STATES.map(s => `<option ${s === f.v ? 'selected' : ''}>${s}</option>`).join('')}</select>` : `<input value="${esc(f.v)}" data-k="v" aria-label="Valor">`}<button class="x" data-delf="${i}" aria-label="Quitar campo">×</button></div>`).join('')}</div>
          <button class="btn ghost" id="wpAddF">+ Campo</button>
        </div>
        <div class="box"><h3>Relaciones<button class="btn ghost" id="wpAddR">+ Conectar</button></h3>
          ${rels.map(r => { const other = S.ents[r.a === e.id ? r.b : r.a]; if (!other) return ''; const lbl = r.a === e.id ? r.label : '← ' + r.label; return `<div class="rel" data-open="${other.id}">${avatar(other, 30)}<div><b>${esc(other.name)}</b><small>${esc(lbl)}</small></div><button class="x" data-delr="${r.id}" aria-label="Quitar relación">×</button></div>`; }).join('') || '<p style="color:var(--mute);font-size:14px;margin:0">Sin conexiones todavía.</p>'}
        </div>
        ${back.length ? `<div class="box"><h3>Se menciona en</h3>${back.map(b => b.kind === 'ent' ? `<div class="rel" data-open="${b.obj.id}">${avatar(b.obj, 26)}<b>${esc(b.obj.name)}</b></div>` : `<div class="rel" data-chap="${b.obj.id}"><svg class="av" viewBox="0 0 24 24" width="26" fill="none" stroke="#aebde9" stroke-width="1.8"><path d="M6 3h9l4 4v14H6z"/></svg><b>${esc(b.obj.title)}</b></div>`).join('')}</div>` : ''}
        ${pinMaps.length ? `<div class="box"><h3>En el mapa</h3>${pinMaps.map(m => `<div class="rel" data-map="${m.id}"><svg class="av" viewBox="0 0 24 24" width="26" fill="none" stroke="#5ce3b4" stroke-width="1.8"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/></svg><b>${esc(m.name)}</b></div>`).join('')}</div>` : ''}
      </aside>
    </div>`;
    const save = () => { e.updated = Date.now(); commit({side: false}); };
    const name = $('#wpName', el), sum = $('#wpSum', el), body = $('#wpBody', el);
    name.addEventListener('input', () => { e.name = name.textContent.trim() || 'Sin nombre'; save(); renderSideDebounced(); });
    name.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); name.blur(); } });
    sum.addEventListener('input', () => { e.summary = sum.textContent; save(); });
    body.addEventListener('input', () => { e.body = body.innerHTML; save(); });
    attachMentions(body, () => { e.body = body.innerHTML; save(); });
    body.addEventListener('click', ev => { const a = ev.target.closest('a.mention'); if (a && S.ents[a.dataset.id]) openEntity(a.dataset.id); });
    $('.tb', el).addEventListener('mousedown', ev => {
      const b = ev.target.closest('[data-cmd]'); if (!b) return; ev.preventDefault();
      const k = b.dataset.cmd;
      if (k === 'secret') { if (!toggleSecret(body)) return; }
      else if (k === 'autolink') { const n = autoLink(body, e.id); toast(n ? `Enlacé ${n} ${n === 1 ? 'nombre' : 'nombres'}` : 'No encontré nombres sin enlazar'); }
      else fmt(k);
      e.body = body.innerHTML; save();
    });
    $('#wpImg', el).onclick = () => pickImage(src => { e.img = src; commit(); rerender(); });
    $('#wpImgX', el)?.addEventListener('click', () => { e.img = ''; commit(); rerender(); });
    $('#wpBack', el).onclick = () => { UI.sel = null; rerender(); };
    $('#wpGraph', el).onclick = () => go('graph', {focus: e.id});
    $('#wpDel', el).onclick = async () => { if (await confirmDlg('¿Borrar «' + e.name + '»?', 'También se quitan sus relaciones y pines. Vas a poder deshacerlo unos segundos.')) deleteEntity(e.id); };
    $('#wpType', el).onchange = ev => { e.type = ev.target.value; if (e.type === 'evento' && !e.when) e.when = {start: 0, end: null}; commit(); rerender(); };
    const ws = $('#wpStart', el), we = $('#wpEnd', el), wl = $('#wpLane', el);
    ws?.addEventListener('input', () => { e.when.start = +ws.value || 0; save(); });
    we?.addEventListener('input', () => { e.when.end = we.value === '' ? null : +we.value; save(); });
    wl?.addEventListener('input', () => { e.lane = wl.value; save(); });
    $('#wpMonth', el)?.addEventListener('change', ev => { e.when.month = +ev.target.value || null; save(); });
    $('#wpDay', el)?.addEventListener('input', ev => { e.when.day = +ev.target.value || null; save(); });
    const fl = $('#wpFields', el);
    fl.addEventListener('change', ev => { if (ev.target.tagName === 'SELECT') { const row = ev.target.closest('.fld'); e.fields[+row.dataset.i].v = ev.target.value; save(); } });
    fl.addEventListener('input', ev => { const row = ev.target.closest('.fld'); if (!row) return; e.fields[+row.dataset.i][ev.target.dataset.k] = ev.target.value; save(); });
    fl.addEventListener('click', ev => { const d = ev.target.closest('[data-delf]'); if (d) { e.fields.splice(+d.dataset.delf, 1); save(); rerender(); } });
    $('#wpAddF', el).onclick = () => { e.fields = e.fields || []; e.fields.push({k: 'Campo', v: ''}); save(); rerender(); setTimeout(() => $$('#wpFields .fld:last-child input', document)[0]?.select(), 30); };
    $('#wpAddR', el).onclick = () => relDialog(e.id);
    $('aside', el).addEventListener('click', ev => {
      const d = ev.target.closest('[data-delr]');
      if (d) { ev.stopPropagation(); const r = S.meta.rels.find(x => x.id === d.dataset.delr); S.meta.rels = S.meta.rels.filter(x => x !== r); commit(); rerender(); toast('Relación quitada', () => { S.meta.rels.push(r); commit(); rerender(); }); return; }
      const o = ev.target.closest('[data-open]'); if (o) return openEntity(o.dataset.open);
      const c = ev.target.closest('[data-chap]'); if (c) return go('write', {chapter: c.dataset.chap});
      const m = ev.target.closest('[data-map]'); if (m) return go('map', {map: m.dataset.map, focusEnt: e.id});
    });
  }
};
const renderSideDebounced = debounce(renderSide, 400);
function fmt(cmd) {
  if (cmd === 'h2' || cmd === 'h3' || cmd === 'p') document.execCommand('formatBlock', false, cmd.toUpperCase());
  else document.execCommand(cmd);
}
async function relDialog(fromId, toId) {
  const others = ents().filter(x => x.id !== fromId).sort((a, b) => a.name.localeCompare(b.name));
  const r = await ask({title: 'Nueva conexión', text: `Desde «${S.ents[fromId].name}»`, fields: [
    {k: 'label', label: 'Relación', value: 'aliado de', list: REL_KINDS, ph: 'escribí o elegí'},
    {k: 'to', label: 'Con', type: 'select', value: toId || others[0]?.id, options: others.map(o => [o.id, o.name + ' · ' + TYPES[o.type].one])}
  ], ok: 'Conectar'});
  if (r && r.to) { addRel(fromId, r.to, r.label.trim() || 'conectado con'); rerender(); }
}
