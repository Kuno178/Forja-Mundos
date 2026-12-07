/* ===== Tramas: líneas argumentales por capítulo (Plottr) ===== */
const PLOT_COLORS = ['#ff7f5c', '#5ce3b4', '#7cc4ff', '#ffcf5a', '#c08bff', '#ff9fc8', '#a8f06a'];
const plotUI = {mode: 'grid', focus: null};
function plotData() {
  if (!S.meta.plot) {
    const p = S.meta.plot = {lines: [{id: uid(), name: 'Trama principal', color: PLOT_COLORS[0]}, {id: uid(), name: 'Subtrama', color: PLOT_COLORS[1]}], cards: {}};
    if (S.meta.sample && S.chapters.c1) {
      const m = id => S.ents[id] ? mentionHTML(S.ents[id]) : '';
      p.lines.push({id: uid(), name: 'El misterio del rey', color: PLOT_COLORS[2]});
      p.cards[p.lines[0].id + '|c1'] = {html: `${m('xaren')} descubre el cuerpo del rey y decide investigar.`};
      p.cards[p.lines[1].id + '|c1'] = {html: `${m('xkael')} aparece en el muelle: primera chispa entre ellos.`};
      p.cards[p.lines[2].id + '|c1'] = {html: 'Pista: la corona aparece mojada.'};
      p.cards[p.lines[0].id + '|c2'] = {html: `Viaje a la ${m('xbruma')} en busca de ${m('xsefa')}.`};
      p.cards[p.lines[2].id + '|c2'] = {html: `Primer avistamiento de la ${m('xserp')}.`};
    }
  }
  return S.meta.plot;
}
VIEWS.plot = {
  render(el) {
    const P = plotData(), chs = S.meta.chapterOrder.map(id => S.chapters[id]).filter(Boolean);
    const mentioned = [...new Set(Object.values(P.cards).flatMap(c => [...(c.html || '').matchAll(/data-id="([^"]+)"/g)].map(m => m[1])))].map(id => S.ents[id]).filter(Boolean);
    const hit = c => !plotUI.focus || (c?.html || '').includes(`data-id="${plotUI.focus}"`);
    el.innerHTML = `<style>
      .pl{flex:1;overflow:auto;padding:16px 18px 40px}
      .pl-grid{display:grid;gap:10px;width:max-content}
      .pl-h{font:800 15px var(--serif);padding:10px 12px;border-radius:14px;background:var(--glass);backdrop-filter:var(--blur);border:1px solid var(--gb);cursor:pointer;display:flex;align-items:center;gap:8px;position:sticky;top:0;z-index:2}
      .pl-h small{color:var(--mute);font:700 11px var(--sans);margin-left:auto}
      .pl-line{display:flex;align-items:center;gap:8px;padding:10px 10px;border-radius:14px;background:var(--glass);backdrop-filter:var(--blur);border:1px solid var(--gb);position:sticky;left:0;z-index:1}
      .pl-line i{width:14px;height:14px;border-radius:5px;flex:none;cursor:pointer;box-shadow:inset 0 1px 0 #fff6}
      .pl-line span{flex:1;font-weight:800;outline:none;min-width:0}
      .pl-line button{border:0;background:none;color:var(--mute);border-radius:6px}.pl-line button:hover{color:var(--danger)}
      .pl-cell{min-height:96px;border-radius:14px;border:1.5px dashed rgba(255,255,255,.18);display:grid;place-items:center;color:var(--mute);font-weight:800;cursor:pointer;transition:.15s}
      .pl-cell:hover{border-color:rgba(255,255,255,.4);color:var(--ink)}
      .pl-card{min-height:96px;border-radius:14px;padding:10px 12px 10px 14px;background:linear-gradient(180deg,rgba(255,255,255,.16),rgba(255,255,255,.07));backdrop-filter:var(--blur);border:1px solid var(--gb);box-shadow:inset 4px 0 0 var(--lc),0 8px 20px #0003;font-size:14px;line-height:1.45;position:relative;transition:opacity .2s}
      .pl-card.dim{opacity:.28}
      .pl-card .tx{outline:none;min-height:60px}
      .pl-card .del{position:absolute;top:4px;right:4px;border:0;background:none;color:var(--mute);opacity:0;border-radius:6px}.pl-card:hover .del{opacity:1}
      .ol{max-width:760px;margin:0 auto}
      .ol section{background:var(--glass);backdrop-filter:var(--blur);border:1px solid var(--gb);border-radius:18px;padding:14px 18px;margin-bottom:12px}
      .ol h3{font:800 20px var(--serif);margin:0 0 8px;cursor:pointer}
      .ol p{margin:0 0 8px;padding-left:12px;border-left:4px solid var(--lc)}
      .ol p b{font-size:12px;color:var(--mute);display:block}
    </style>
    <div class="vbar"><h1>Tramas</h1><div class="seg"><button data-m="grid" class="${plotUI.mode === 'grid' ? 'on' : ''}">Tablero</button><button data-m="outline" class="${plotUI.mode === 'outline' ? 'on' : ''}">Esquema</button></div>
      <button class="btn" id="plLine">+ Línea</button><button class="btn" id="plCh">+ Capítulo</button><span class="sp"></span>
      ${mentioned.length ? `<span style="color:var(--mute);font-size:13px;font-weight:700">Seguir a:</span>${mentioned.slice(0, 8).map(e => `<span class="chip ${plotUI.focus === e.id ? 'on' : ''}" data-f="${e.id}">${avatar(e, 18)}${esc(e.name.split(' ').slice(-1)[0])}</span>`).join('')}` : ''}</div>
    <div class="pl">${plotUI.mode === 'grid' ? `<div class="pl-grid" style="--nc:${chs.length};grid-template-columns:200px repeat(${chs.length},250px)">
      <div></div>${chs.map((c, i) => `<div class="pl-h" data-ch="${c.id}"><span style="color:var(--gold)">${i + 1}</span>${esc(c.title)}</div>`).join('')}
      ${P.lines.map(l => `<div class="pl-line" data-l="${l.id}"><i style="background:${esc(l.color)}" data-col title="Cambiar color"></i><span contenteditable="true" data-ln>${esc(l.name)}</span><button data-dl title="Borrar línea" aria-label="Borrar línea">×</button></div>` +
        chs.map(c => { const card = P.cards[l.id + '|' + c.id]; return card ? `<div class="pl-card ${hit(card) ? '' : 'dim'}" style="--lc:${esc(l.color)}" data-k="${l.id}|${c.id}"><div class="tx" contenteditable="true">${card.html}</div><button class="del" data-dc aria-label="Borrar tarjeta">×</button></div>` : `<div class="pl-cell" data-new="${l.id}|${c.id}">+</div>`; }).join('')).join('')}
    </div>` : `<div class="ol">${chs.map((c, i) => `<section><h3 data-ch="${c.id}">${i + 1}. ${esc(c.title)}</h3>${P.lines.map(l => { const card = P.cards[l.id + '|' + c.id]; return card && hit(card) ? `<p style="--lc:${esc(l.color)}"><b>${esc(l.name)}</b>${card.html}</p>` : ''; }).join('') || '<p style="--lc:#ffffff30;color:var(--mute)">Sin tarjetas todavía.</p>'}</section>`).join('')}</div>`}</div>`;
    const save = () => commit({side: false});
    $('.seg', el).onclick = e => { const b = e.target.closest('[data-m]'); if (b) { plotUI.mode = b.dataset.m; rerender(); } };
    $('#plLine', el).onclick = () => { P.lines.push({id: uid(), name: 'Nueva línea', color: PLOT_COLORS[P.lines.length % PLOT_COLORS.length]}); save(); rerender(); };
    $('#plCh', el).onclick = () => { newChapter(); rerender(); };
    $('.vbar', el).addEventListener('click', e => { const f = e.target.closest('[data-f]'); if (f) { plotUI.focus = plotUI.focus === f.dataset.f ? null : f.dataset.f; rerender(); } });
    const pl = $('.pl', el);
    pl.addEventListener('click', async e => {
      const ch = e.target.closest('[data-ch]'); if (ch) return go('write', {chapter: ch.dataset.ch});
      const nw = e.target.closest('[data-new]');
      if (nw) { P.cards[nw.dataset.new] = {html: ''}; save(); rerender(); setTimeout(() => $(`.pl-card[data-k="${nw.dataset.new}"] .tx`, el)?.focus(), 30); return; }
      const dc = e.target.closest('[data-dc]');
      if (dc) { const k = dc.closest('.pl-card').dataset.k, old = P.cards[k]; delete P.cards[k]; save(); rerender(); toast('Tarjeta borrada', () => { P.cards[k] = old; save(); rerender(); }); return; }
      const line = e.target.closest('.pl-line'); if (!line) return;
      const l = P.lines.find(x => x.id === line.dataset.l);
      if (e.target.closest('[data-col]')) { l.color = PLOT_COLORS[(PLOT_COLORS.indexOf(l.color) + 1) % PLOT_COLORS.length]; save(); rerender(); }
      if (e.target.closest('[data-dl]') && await confirmDlg('¿Borrar «' + l.name + '»?', 'Se borran sus tarjetas.')) { P.lines = P.lines.filter(x => x !== l); for (const k in P.cards) if (k.startsWith(l.id + '|')) delete P.cards[k]; save(); rerender(); }
    });
    pl.addEventListener('input', e => {
      const ln = e.target.closest('[data-ln]'); if (ln) { P.lines.find(x => x.id === ln.closest('.pl-line').dataset.l).name = ln.textContent.trim() || 'Línea'; save(); return; }
      const card = e.target.closest('.pl-card'); if (card) { P.cards[card.dataset.k].html = e.target.closest('.tx').innerHTML; save(); }
    });
    pl.addEventListener('click', e => { const a = e.target.closest('a.mention'); if (a && S.ents[a.dataset.id]) openEntity(a.dataset.id); });
    $$('.pl-card .tx', el).forEach(tx => attachMentions(tx, () => { P.cards[tx.parentElement.dataset.k].html = tx.innerHTML; save(); }));
    $$('[data-ln]', el).forEach(x => x.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); x.blur(); } }));
  }
};
