/* ===== Escritura con panel de mundo al costado ===== */
const writeUI = {tab: 'ficha', ent: null, focus: false};
VIEWS.write = {
  render(el) {
    const order = S.meta.chapterOrder;
    if (!order.length) newChapter();
    if (!S.chapters[UI.chapter]) UI.chapter = S.meta.chapterOrder[0];
    const c = S.chapters[UI.chapter];
    el.innerHTML = `<style>
      .wr{flex:1;display:grid;grid-template-columns:220px minmax(0,1fr) 340px;overflow:hidden}
      .wr.focus{grid-template-columns:0 minmax(0,1fr) 0}.wr.focus .wr-ch,.wr.focus .wr-side{background:var(--glass2);backdrop-filter:var(--blur);-webkit-backdrop-filter:var(--blur);visibility:hidden}
      .wr-ch{border-right:1px solid var(--line);overflow:auto;padding:10px 8px;background:var(--glass2);backdrop-filter:var(--blur);-webkit-backdrop-filter:var(--blur)}
      .wr-ch .ci{display:flex;align-items:center;gap:6px;padding:8px 8px;border-radius:9px;cursor:pointer;font-size:14px}
      .wr-ch .ci:hover{background:#ffffff0c}.wr-ch .ci.on{background:#ffcf5a22;color:var(--gold)}
      .wr-ch .ci .n{font:800 13px var(--serif);color:var(--mute);width:18px}
      .wr-ch .ci span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .wr-ch .ci .mv{visibility:hidden;border:0;background:none;color:var(--mute);padding:0 3px}
      .wr-ch .ci:hover .mv{visibility:visible}
      .wr-doc{overflow:auto;background:transparent}
      .wr-paper{max-width:760px;margin:24px auto 120px;padding:clamp(20px,4vw,56px);background:#f7f1e3;color:#2b2418;border-radius:6px;box-shadow:0 20px 60px #0007;min-height:80vh}
      .wr-paper .ttl{font:800 30px/1.15 var(--serif);outline:none;margin:0 0 4px;color:#1a1530}
      .wr-paper .meta{font-size:13px;color:#8a7d66;margin-bottom:20px}
      .wr-ed{font:19px/1.8 var(--serif);outline:none;min-height:60vh}
      .wr-ed h2{font:800 28px/1.2 var(--serif);margin:10px 0 14px}.wr-ed h3{font:700 22px var(--serif)}
      .wr-ed p{margin:0 0 1em}
      .wr-ed a.mention{color:#2340b8;border-color:#2340b8}
      .wr-ed blockquote{border-left:3px solid #c9b88f;margin:0 0 1em;padding-left:14px;font-style:italic}
      .wr-side{border-left:1px solid var(--line);display:flex;flex-direction:column;overflow:hidden;background:var(--bg2)}
      .wr-side .seg{margin:10px}
      .wr-pane{flex:1;overflow:auto;padding:0 12px 16px}
      .mini-ent .hero{border-radius:14px;overflow:hidden;background:var(--deep);aspect-ratio:16/10;display:grid;place-items:center;margin-bottom:10px}
      .mini-ent .hero img{width:100%;height:100%;object-fit:cover}
      .mini-ent h3{font:800 22px var(--serif);margin:0 0 2px}
      .mini-ent p{color:#dbe3ff;font-size:14px}
      .mini-ent .kv{display:grid;grid-template-columns:auto 1fr;gap:3px 10px;font-size:13px}.mini-ent .kv b{color:var(--mute)}
      .pick{display:flex;align-items:center;gap:8px;padding:6px;border-radius:9px;cursor:pointer;font-size:14px}.pick:hover{background:#ffffff0c}
      .mini-map{position:relative;border-radius:12px;overflow:hidden;background:#1b5fae;aspect-ratio:16/10}
      .mini-map canvas{width:100%;height:100%;display:block}
      .wr-notes{width:100%;min-height:300px;resize:vertical}
      @media(max-width:1100px){.wr{grid-template-columns:180px minmax(0,1fr)}.wr-side{display:none}}
      @media(max-width:700px){.wr{grid-template-columns:minmax(0,1fr)}.wr-ch{display:none}}
    </style>
    <div class="vbar"><h1>Escritura</h1>
      <button class="ibtn" data-cmd="bold" title="Negrita"><b>N</b></button><button class="ibtn" data-cmd="italic" title="Cursiva"><i>C</i></button>
      <button class="ibtn" data-cmd="h2" title="Título">T</button><button class="ibtn" data-cmd="blockquote" title="Cita">❝</button><button class="ibtn" data-cmd="p" title="Párrafo">¶</button>
      <button class="ibtn" data-cmd="hr" title="Separador de escena">⁂</button><button class="btn ghost" data-cmd="secret" title="Marcar la selección como secreto">Secreto</button><button class="btn ghost" data-cmd="autolink" title="Enlazar automáticamente los nombres de tus fichas">Enlazar nombres</button>
      <span class="sp"></span><span id="wc" style="color:var(--mute);font-size:13px"></span>
      <button class="btn ${writeUI.focus ? 'on' : ''}" id="wFocus">Modo foco</button>
    </div>
    <div class="wr ${writeUI.focus ? 'focus' : ''}">
      <div class="wr-ch"><button class="btn" id="wNew" style="width:100%;margin-bottom:8px">+ Capítulo</button>
        ${order.map((id, i) => `<div class="ci ${id === c.id ? 'on' : ''}" data-ch="${id}"><span class="n">${i + 1}</span><span>${esc(S.chapters[id].title)}</span><button class="mv" data-up="${i}" title="Subir" aria-label="Subir">↑</button><button class="mv" data-del="${id}" title="Borrar" aria-label="Borrar">×</button></div>`).join('')}
      </div>
      <div class="wr-doc"><div class="wr-paper"><h1 class="ttl" contenteditable="true" id="wTitle" spellcheck="false">${esc(c.title)}</h1><div class="meta">Escribí @ para mencionar personajes, lugares o lo que sea de tu mundo.</div><div class="wr-ed" contenteditable="true" id="wEd">${c.html}</div></div></div>
      <div class="wr-side"><div class="seg">${[['ficha', 'Ficha'], ['mapa', 'Mapa'], ['notas', 'Notas']].map(([k, l]) => `<button data-tab="${k}" class="${writeUI.tab === k ? 'on' : ''}">${l}</button>`).join('')}</div><div class="wr-pane" id="wPane"></div></div>
    </div>`;
    const ed = $('#wEd', el), ti = $('#wTitle', el);
    const wc = () => { const n = ed.innerText.trim().split(/\s+/).filter(Boolean).length; $('#wc', el).textContent = n.toLocaleString('es-AR') + ' palabras'; };
    const save = () => { c.html = ed.innerHTML; c.updated = Date.now(); wc(); commit({side: false}); };
    wc();
    ed.addEventListener('input', save);
    attachMentions(ed, save);
    ed.addEventListener('click', e => { const a = e.target.closest('a.mention'); if (a && S.ents[a.dataset.id]) { writeUI.ent = a.dataset.id; writeUI.tab = 'ficha'; this.pane(el); this.tabs(el); } });
    ti.addEventListener('input', () => { c.title = ti.textContent.trim() || 'Sin título'; commit({side: false}); renderSideDebounced(); const ci = $(`.ci[data-ch="${c.id}"] span:nth-child(2)`, el); if (ci) ci.textContent = c.title; });
    ti.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ed.focus(); } });
    $('.vbar', el).addEventListener('mousedown', e => {
      const b = e.target.closest('[data-cmd]'); if (!b) return; e.preventDefault();
      const k = b.dataset.cmd;
      if (k === 'blockquote') document.execCommand('formatBlock', false, 'BLOCKQUOTE');
      else if (k === 'secret') { if (!toggleSecret(ed)) return; }
      else if (k === 'autolink') { const n = autoLink(ed); toast(n ? `Enlacé ${n} ${n === 1 ? 'nombre' : 'nombres'}` : 'No encontré nombres sin enlazar'); }
      else if (k === 'hr') document.execCommand('insertHTML', false, '<p style="text-align:center">⁂</p><p><br></p>');
      else fmt(k);
      save();
    });
    $('#wFocus', el).onclick = () => { writeUI.focus = !writeUI.focus; rerender(); };
    $('#wNew', el).onclick = () => { const n = newChapter(); go('write', {chapter: n.id}); };
    $('.wr-ch', el).addEventListener('click', async e => {
      const up = e.target.closest('[data-up]');
      if (up) { e.stopPropagation(); const i = +up.dataset.up; if (i > 0) { [order[i - 1], order[i]] = [order[i], order[i - 1]]; commit(); rerender(); } return; }
      const d = e.target.closest('[data-del]');
      if (d) {
        e.stopPropagation(); const ch = S.chapters[d.dataset.del];
        if (await confirmDlg('¿Borrar «' + ch.title + '»?', 'Vas a poder deshacerlo unos segundos.')) {
          const pos = order.indexOf(ch.id); delete S.chapters[ch.id]; order.splice(pos, 1); if (UI.chapter === ch.id) UI.chapter = order[0]; commit(); rerender();
          toast('Capítulo borrado', () => { S.chapters[ch.id] = ch; order.splice(pos, 0, ch.id); commit(); rerender(); });
        }
        return;
      }
      const ci = e.target.closest('[data-ch]'); if (ci) go('write', {chapter: ci.dataset.ch});
    });
    $('.wr-side .seg', el).onclick = e => { const b = e.target.closest('[data-tab]'); if (b) { writeUI.tab = b.dataset.tab; this.tabs(el); this.pane(el); } };
    this.pane(el);
    if (!c.html.replace(/<[^>]+>/g, '').trim()) setTimeout(() => ed.focus(), 50);
  },
  tabs(el) { $$('.wr-side .seg button', el).forEach(b => b.classList.toggle('on', b.dataset.tab === writeUI.tab)); },
  pane(el) {
    const p = $('#wPane', el); const c = S.chapters[UI.chapter];
    if (writeUI.tab === 'ficha') {
      const e = S.ents[writeUI.ent];
      if (e) {
        p.innerHTML = `<div class="mini-ent"><div class="hero"><img src="${esc(entImg(e))}" alt=""></div><span class="chip on" style="color:${TYPES[e.type].color}">${TYPES[e.type].one}</span><h3>${esc(e.name)}</h3><p>${esc(e.summary)}</p>
          ${e.fields?.length ? `<div class="kv">${e.fields.map(f => `<b>${esc(f.k)}</b><span>${esc(f.v)}</span>`).join('')}</div>` : ''}
          <p style="margin-top:12px">${relsOf(e.id).slice(0, 8).map(r => { const o = S.ents[r.a === e.id ? r.b : r.a]; return o ? `<span class="chip" data-o="${o.id}" style="margin:0 4px 4px 0">${esc(r.a === e.id ? r.label : '← ' + r.label)} ${esc(o.name)}</span>` : ''; }).join('')}</p>
          <div style="display:flex;gap:6px"><button class="btn" id="mOpen">Abrir ficha</button><button class="btn ghost" id="mBack">Otras fichas</button></div></div>`;
        $('#mOpen', p).onclick = () => openEntity(e.id);
        $('#mBack', p).onclick = () => { writeUI.ent = null; this.pane(el); };
        p.onclick = ev => { const o = ev.target.closest('[data-o]'); if (o) { writeUI.ent = o.dataset.o; this.pane(el); } };
      } else {
        const inCh = [...new Set([...(c.html.matchAll(/data-id="([^"]+)"/g))].map(m => m[1]))].map(id => S.ents[id]).filter(Boolean);
        p.innerHTML = `<p style="color:var(--mute);font-size:13px;margin:4px 0 8px">${inCh.length ? 'En este capítulo:' : 'Tocá una mención del texto para verla acá.'}</p>${inCh.map(e => `<div class="pick" data-id="${e.id}">${avatar(e, 30)}<span>${esc(e.name)}</span></div>`).join('')}
          <input class="inp" id="mQ" placeholder="Buscar ficha…" style="margin:12px 0 6px"><div id="mL"></div>`;
        const draw = () => { const q = $('#mQ', p).value.toLowerCase(); $('#mL', p).innerHTML = ents().filter(e => e.name.toLowerCase().includes(q)).slice(0, 25).map(e => `<div class="pick" data-id="${e.id}">${avatar(e, 26)}<span>${esc(e.name)}</span></div>`).join(''); };
        $('#mQ', p).oninput = draw; draw();
        p.onclick = ev => { const k = ev.target.closest('.pick'); if (k) { writeUI.ent = k.dataset.id; this.pane(el); } };
      }
    } else if (writeUI.tab === 'mapa') {
      const maps = S.meta.mapOrder.map(id => S.maps[id]).filter(Boolean);
      if (!maps.length) { p.innerHTML = '<p style="color:var(--mute)">Todavía no hay mapas.</p><button class="btn" id="mGo">Crear un mapa</button>'; $('#mGo', p).onclick = () => go('map'); return; }
      const m = S.maps[writeUI.map] || maps[0];
      p.innerHTML = `<select class="inp" id="mSel" style="margin-bottom:8px">${maps.map(x => `<option value="${x.id}" ${x.id === m.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select><div class="mini-map"><canvas id="mCv"></canvas></div><p style="color:var(--mute);font-size:13px">Tocá un pin para ver su ficha.</p><button class="btn" id="mFull">Abrir en el editor</button>`;
      $('#mSel', p).onchange = ev => { writeUI.map = ev.target.value; this.pane(el); };
      $('#mFull', p).onclick = () => go('map', {map: m.id});
      requestAnimationFrame(() => MapView.mini($('#mCv', p), m, id => { writeUI.ent = id; writeUI.tab = 'ficha'; this.tabs(el); this.pane(el); }));
    } else {
      p.innerHTML = `<label class="f" for="wNotes">Notas de este capítulo</label><textarea class="inp wr-notes" id="wNotes" placeholder="Ideas, pendientes, cosas para no olvidar…">${esc(c.notes || '')}</textarea>`;
      $('#wNotes', p).oninput = ev => { c.notes = ev.target.value; commit({side: false}); };
    }
  }
};
