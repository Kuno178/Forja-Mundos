/* ===== Línea de tiempo ===== */
const tlUI = {st: null};
VIEWS.timeline = {
  render(el) {
    const cal = S.meta.calendar || '';
    el.innerHTML = `<style>.tl{flex:1;position:relative;overflow:hidden;background:transparent;touch-action:none;user-select:none}
      .tl-eras{position:absolute;left:0;right:0;top:0;height:34px}
      .tl-era{position:absolute;top:6px;height:24px;border-radius:8px;padding:2px 10px;font:700 12px/20px var(--sans);color:var(--deep);overflow:hidden;white-space:nowrap;cursor:pointer}
      .tl-axis{position:absolute;left:0;right:0;top:36px;height:26px;border-bottom:1px solid var(--line)}
      .tl-tick{position:absolute;top:0;height:100%;border-left:1px solid #ffffff30;padding-left:5px;font-size:12px;color:var(--mute);white-space:nowrap}
      .tl-grid{position:absolute;top:62px;bottom:0;border-left:1px dashed #ffffff12}
      .tl-lanes{position:absolute;left:0;right:0;top:66px;bottom:0;overflow-y:auto;overflow-x:hidden}
      .tl-lane{position:relative;border-bottom:1px solid var(--line)}
      .tl-lane h4{position:sticky;left:0;margin:0;padding:8px 14px 0;font:800 14px var(--serif);color:var(--gold);z-index:2;width:max-content}
      .tl-ev{position:absolute;height:52px;display:flex;align-items:center;gap:8px;padding:5px 10px 5px 5px;border-radius:12px;background:var(--glass);backdrop-filter:var(--blur);-webkit-backdrop-filter:var(--blur);border-color:var(--gb);border:1px solid #ffffff30;cursor:grab;white-space:nowrap;box-shadow:0 6px 16px #0005}
      .tl-ev:hover{border-color:var(--gold)}.tl-ev.sel{border-color:var(--gold);box-shadow:0 0 0 2px #ffcf5a55}
      .tl-ev .av{flex:none;width:40px!important;height:40px!important}
      .tl-ev b{font:700 14px var(--serif);display:block;line-height:1.1}.tl-ev small{color:var(--mute);font-size:11px}
      .tl-bar{position:absolute;height:6px;border-radius:4px;background:var(--gold);opacity:.8}
      .tl-dot{position:absolute;width:12px;height:12px;border-radius:50%;background:var(--gold);border:2px solid var(--deep);transform:translate(-50%,0)}
      .tl-help{position:absolute;right:12px;bottom:10px;color:#dbe3ffbb;font-size:12px;background:var(--glass2);backdrop-filter:var(--blur);-webkit-backdrop-filter:var(--blur);padding:5px 9px;border-radius:9px;pointer-events:none}</style>
      <div class="vbar"><h1>Línea de tiempo</h1><button class="btn pri" id="tlNew">+ Evento</button><button class="btn" id="tlEra">+ Era</button>
        <button class="btn" id="tlCal"><svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>Calendario</button>
        <span class="sp"></span><button class="btn ghost" id="tlFit">Ver todo</button></div>
      <div class="tl"><div class="tl-eras"></div><div class="tl-axis"></div><div class="tl-gridw"></div><div class="tl-lanes"></div><div class="tl-help">${IS_TOUCH ? 'Dos dedos: zoom · arrastrá un evento para cambiar su fecha' : 'Rueda: zoom · arrastrar: mover · doble clic en vacío: nuevo evento · arrastrá un evento para cambiar su fecha'}</div></div>`;
    const box = $('.tl', el), erasEl = $('.tl-eras', el), axis = $('.tl-axis', el), lanesEl = $('.tl-lanes', el), gridW = $('.tl-gridw', el);
    const evs = () => byType('evento').map(e => { e.when = e.when || {start: 0, end: null}; return e; });
    const st = tlUI.st || (tlUI.st = {x0: 0, ppy: 1, fit: true});
    const yToX = y => (y - st.x0) * st.ppy, xToY = x => x / st.ppy + st.x0;
    const fit = () => {
      const all = [...evs().flatMap(e => [e.when.start, e.when.end ?? e.when.start]), ...S.meta.eras.flatMap(e => [e.start, e.end])];
      const a = all.length ? Math.min(...all) : 0, b = all.length ? Math.max(...all) : 100;
      const span = Math.max(10, b - a); st.ppy = Math.max(box.clientWidth * .5, box.clientWidth - 260) / span; st.x0 = a - 30 / st.ppy; draw();
    };
    let sel = null;
    function draw() {
      const W = box.clientWidth;
      const steps = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000, 10000];
      const step = steps.find(s => s * st.ppy >= 90) || 10000;
      const first = Math.ceil(xToY(0) / step) * step;
      let ticks = '', grid = '';
      for (let y = first; yToX(y) < W; y += step) { ticks += `<div class="tl-tick" style="left:${yToX(y)}px">${y} ${esc(S.meta.calendar || '')}</div>`; grid += `<div class="tl-grid" style="left:${yToX(y)}px"></div>`; }
      if (st.ppy > 360) {
        const c = calDef(), tot = c.months.reduce((s, m) => s + m[1], 0) || 1;
        for (let y = Math.floor(xToY(0)); yToX(y) < W; y++) { let acc = 0; c.months.forEach((m, i) => { const x = yToX(y + acc / tot); acc += m[1]; if (i && x > 0 && x < W) ticks += `<div class="tl-tick" style="left:${x}px;opacity:.75;font-size:11px">${esc(m[0])}</div>`; }); }
      }
      axis.innerHTML = ticks; gridW.innerHTML = grid;
      erasEl.innerHTML = S.meta.eras.map(e => `<div class="tl-era" data-era="${e.id}" style="left:${yToX(e.start)}px;width:${Math.max(4, (e.end - e.start) * st.ppy)}px;background:${esc(e.color)}">${esc(e.name)}</div>`).join('');
      const lanes = {};
      for (const e of evs()) (lanes[e.lane || 'General'] ||= []).push(e);
      lanesEl.innerHTML = Object.entries(lanes).sort().map(([name, list]) => {
        list.sort((a, b) => a.when.start - b.when.start);
        const rows = []; const placed = list.map(e => {
          const x = yToX(yearPos(e.when)), w = Math.max(170, Math.min(260, 60 + e.name.length * 8)), x2 = Math.max(x + w, e.when.end != null ? yToX(e.when.end) : 0);
          let r = rows.findIndex(end => end < x - 8); if (r < 0) { r = rows.length; rows.push(0); } rows[r] = x2;
          return {e, x, w, r};
        });
        const h = 30 + Math.max(1, rows.length) * 70;
        return `<div class="tl-lane" style="height:${h}px" data-lane="${esc(name)}"><h4>${esc(name)}</h4>${placed.map(({e, x, w, r}) => {
          const top = 32 + r * 70;
          const bar = e.when.end != null ? `<div class="tl-bar" style="left:${x}px;width:${Math.max(4, (e.when.end - e.when.start) * st.ppy)}px;top:${top + 56}px;background:${TYPES.evento.color}"></div>` : `<div class="tl-dot" style="left:${x}px;top:${top + 53}px"></div>`;
          return `${bar}<div class="tl-ev ${sel === e.id ? 'sel' : ''}" data-id="${e.id}" style="left:${x}px;top:${top}px;width:${w}px">${avatar(e, 40)}<div style="overflow:hidden"><b>${esc(e.name)}</b><small>${esc(fmtWhen(e.when))}</small></div></div>`;
        }).join('')}</div>`;
      }).join('') || '<div class="empty"><h2>Sin eventos</h2><p>Hacé doble clic en la línea o tocá «+ Evento».</p></div>';
    }
    const ro = new ResizeObserver(() => { if (st.fit) { st.fit = false; fit(); } else draw(); }); ro.observe(box);
    this.cleanup = () => ro.disconnect();
    box.addEventListener('wheel', e => {
      e.preventDefault();
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { st.x0 += e.deltaX / st.ppy; draw(); return; }
      const r = box.getBoundingClientRect(), mx = e.clientX - r.left, y = xToY(mx);
      st.ppy = clamp(st.ppy * Math.exp(-e.deltaY * .0015), .005, 6000); st.x0 = y - mx / st.ppy; draw();
    }, {passive: false});
    let drag = null;
    addPinch(box, (k, mx, my, dx) => { const y = xToY(mx); st.ppy = clamp(st.ppy * k, .005, 6000); st.x0 = y - (mx + dx) / st.ppy; draw(); }, () => { drag = null; });
    box.addEventListener('pointerdown', e => {
      if (e.target.closest('.tl-era')) return;
      const ev = e.target.closest('.tl-ev');
      drag = ev ? {id: ev.dataset.id, x: e.clientX, s: S.ents[ev.dataset.id].when.start, moved: false, el: ev} : {pan: true, x: e.clientX, y: e.clientY, x0: st.x0, sc: lanesEl.scrollTop, moved: false};
      box.setPointerCapture(e.pointerId);
    });
    box.addEventListener('pointermove', e => {
      if (!drag) return;
      const dx = e.clientX - drag.x; if (Math.abs(dx) > 3) drag.moved = true;
      if (drag.pan) { st.x0 = drag.x0 - dx / st.ppy; lanesEl.scrollTop = drag.sc - (e.clientY - drag.y); draw(); }
      else if (drag.moved) {
        const ent = S.ents[drag.id], len = ent.when.end != null ? ent.when.end - ent.when.start : null;
        ent.when.start = Math.round(drag.s + dx / st.ppy); if (len != null) ent.when.end = ent.when.start + len;
        drag.el.style.left = yToX(yearPos(ent.when)) + 'px'; drag.el.querySelector('small').textContent = fmtWhen(ent.when);
      }
    });
    box.addEventListener('pointerup', () => {
      if (drag && !drag.pan) { if (drag.moved) { commit({side: false}); draw(); } else { sel = drag.id; draw(); } }
      drag = null;
    });
    box.addEventListener('dblclick', async e => {
      const tg = document.elementFromPoint(e.clientX, e.clientY) || e.target;
      const ev = tg.closest('.tl-ev'); if (ev) return openEntity(ev.dataset.id);
      if (tg.closest('.tl-era')) return;
      const r = box.getBoundingClientRect(); const year = Math.round(xToY(e.clientX - r.left));
      const lane = tg.closest('.tl-lane')?.dataset.lane;
      newEventDlg(year, lane);
    });
    erasEl.addEventListener('click', e => { const b = e.target.closest('[data-era]'); if (b) eraDlg(S.meta.eras.find(x => x.id === b.dataset.era)); });
    const newEventDlg = async (year = 0, lane = '') => {
      const lanes = [...new Set(evs().map(x => x.lane).filter(Boolean))];
      const r = await ask({title: 'Nuevo evento', fields: [{k: 'name', label: 'Nombre'}, {k: 'start', label: 'Año', type: 'number', value: year}, {k: 'month', label: 'Mes (opcional)', type: 'select', value: '', options: [['', '—'], ...calDef().months.map((m, i) => [i + 1, m[0]])]}, {k: 'day', label: 'Día (opcional)', type: 'number', value: ''}, {k: 'end', label: 'Hasta (opcional)', type: 'number', value: ''}, {k: 'lane', label: 'Carril', value: lane || lanes[0] || 'General', list: lanes}], ok: 'Crear'});
      if (r?.name.trim()) { newEntity('evento', r.name.trim(), {when: {start: +r.start || 0, end: r.end === '' ? null : +r.end, month: +r.month || null, day: +r.day || null}, lane: r.lane.trim() || 'General'}); draw(); }
    };
    const eraDlg = async era => {
      const r = await ask({title: era ? 'Editar era' : 'Nueva era', fields: [{k: 'name', label: 'Nombre', value: era?.name || ''}, {k: 'start', label: 'Desde', type: 'number', value: era?.start ?? Math.round(xToY(100))}, {k: 'end', label: 'Hasta', type: 'number', value: era?.end ?? Math.round(xToY(400))}, {k: 'color', label: 'Color', type: 'color', value: era?.color || '#7cc4ff'}], ok: 'Guardar', extra: era ? '<button type="button" class="btn danger" id="eraDel" style="margin-top:12px">Borrar era</button>' : ''});
      if (r) { const o = era || {id: uid()}; Object.assign(o, {name: r.name || 'Era', start: +r.start, end: +r.end, color: r.color}); if (!era) S.meta.eras.push(o); commit({side: false}); draw(); }
    };
    document.addEventListener('click', function delEra(e) { if (e.target.id === 'eraDel') { const name = $('#modalRoot input')?.value; S.meta.eras = S.meta.eras.filter(x => x.name !== name); $('#modalRoot').innerHTML = ''; commit({side: false}); draw(); } if (UI.view !== 'timeline') document.removeEventListener('click', delEra); });
    $('#tlNew', el).onclick = () => newEventDlg(Math.round(xToY(box.clientWidth / 2)));
    $('#tlEra', el).onclick = () => eraDlg(null);
    $('#tlFit', el).onclick = fit;
    $('#tlCal', el).onclick = async () => { if (await calendarDlg()) draw(); };
  },
  leave() { this.cleanup?.(); }
};
