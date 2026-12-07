/* ===== Grafo del mundo (fuerzas) ===== */
const imgCache = {};
function getImg(src) {
  if (!src) return null;
  if (!imgCache[src]) { const i = new Image(); i.src = src; i.onload = () => window.dispatchEvent(new Event('forja-img')); imgCache[src] = i; }
  return imgCache[src].complete && imgCache[src].naturalWidth ? imgCache[src] : null;
}
/* Cada nodo se dibuja una sola vez en un lienzo aparte (sombra + retrato + aro) y después solo se copia: mucho más liviano en celulares. */
const SPR_Q = Math.min(3, (devicePixelRatio || 1) * 1.5);
function nodeSprite(n) {
  const src = entImg(n.e), key = src + n.r;
  if (n._spr && n._spr.key === key) return n._spr;
  const im = getImg(src); if (!im) return null;
  const pad = 10, S = (n.r + pad) * 2, c = document.createElement('canvas'); c.width = c.height = Math.ceil(S * SPR_Q);
  const x = c.getContext('2d'); x.scale(SPR_Q, SPR_Q); const cx = S / 2, col = TYPES[n.e.type].color;
  x.shadowColor = '#0008'; x.shadowBlur = 10; x.shadowOffsetY = 3; x.beginPath(); x.arc(cx, cx, n.r, 0, 7); x.fillStyle = '#0b1a4d'; x.fill(); x.shadowColor = 'transparent';
  x.save(); x.beginPath(); x.arc(cx, cx, n.r - 2, 0, 7); x.clip(); const k = Math.max((n.r * 2) / im.width, (n.r * 2) / im.height); x.drawImage(im, cx - im.width * k / 2, cx - im.height * k / 2, im.width * k, im.height * k); x.restore();
  x.lineWidth = 2.5; x.strokeStyle = col; x.beginPath(); x.arc(cx, cx, n.r, 0, 7); x.stroke();
  return (n._spr = {key, c, w: S, h: S, ox: cx, oy: cx});
}
function nodeLabel(n) {
  const fs = n.deg > 4 ? 14 : 12, key = n.e.name + fs;
  if (n._lbl && n._lbl.key === key) return n._lbl;
  const m = document.createElement('canvas').getContext('2d'); m.font = `700 ${fs}px Nunito`; const w = Math.ceil(m.measureText(n.e.name).width) + 10, h = fs + 10;
  const c = document.createElement('canvas'); c.width = Math.ceil(w * SPR_Q); c.height = Math.ceil(h * SPR_Q); const x = c.getContext('2d'); x.scale(SPR_Q, SPR_Q);
  x.font = `700 ${fs}px Nunito`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 4; x.strokeStyle = '#0b1a4dcc'; x.strokeText(n.e.name, w / 2, h / 2); x.fillStyle = '#fff'; x.fillText(n.e.name, w / 2, h / 2);
  return (n._lbl = {key, c, w, h});
}
const graphUI = {hidden: new Set(), mentions: true, connect: false, st: null, only: null};

VIEWS.graph = {
  render(el) {
    el.innerHTML = `<style>.g-wrap{flex:1;position:relative;background:transparent}.g-wrap canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
      .g-tip{position:absolute;pointer-events:none;background:var(--glass);backdrop-filter:var(--blur);-webkit-backdrop-filter:var(--blur);border-color:var(--gb);border:1px solid var(--line);border-radius:12px;padding:10px 12px;max-width:260px;font-size:13px;display:none;z-index:2}
      .g-tip b{font:800 16px var(--serif);display:block}.g-help{position:absolute;left:14px;bottom:12px;color:#dbe3ffcc;font-size:13px;background:color-mix(in srgb,var(--deep) 60%,transparent);padding:6px 10px;border-radius:10px}</style>
      <div class="vbar"><h1>Grafo del mundo</h1>${Object.entries(TYPES).map(([k, v]) => `<span class="chip ${graphUI.hidden.has(k) ? '' : 'on'}" data-t="${k}" style="${graphUI.hidden.has(k) ? '' : 'color:' + v.color}">${typeDot(k)}${v.label}</span>`).join('')}
        <span class="sp"></span>${graphUI.only && S.ents[graphUI.only] ? `<span class="chip on" id="gOnly" style="color:var(--gold)">Conexiones de ${esc(S.ents[graphUI.only].name)} ×</span>` : ''}<label class="chip ${graphUI.mentions ? 'on' : ''}" id="gMen">Menciones</label>
        <button class="btn ${graphUI.connect ? 'on' : ''}" id="gCon">Conectar</button><button class="btn ghost" id="gRe">Reacomodar</button></div>
      <div class="g-wrap"><canvas></canvas><div class="g-tip"></div><div class="g-help">${IS_TOUCH ? 'Tocá un nodo para ver opciones · dos dedos para zoom · «Conectar» une dos fichas' : 'Arrastrá para mover · rueda para zoom · doble clic abre la ficha · Shift+arrastrar o «Conectar» une dos fichas'}</div></div>`;
    const wrap = $('.g-wrap', el), cv = $('canvas', wrap), ctx = cv.getContext('2d'), tip = $('.g-tip', wrap);
    const st = graphUI.st || (graphUI.st = {x: 0, y: 0, z: 1, init: false});
    const pos = S.meta.graphPos;
    const N = ents().filter(e => !graphUI.hidden.has(e.type)).map(e => {
      const p = pos[e.id];
      return {e, x: p ? p.x : (Math.random() - .5) * 600, y: p ? p.y : (Math.random() - .5) * 400, vx: 0, vy: 0, pinned: !!p, deg: 0};
    });
    const idx = Object.fromEntries(N.map(n => [n.e.id, n]));
    const L = S.meta.rels.filter(r => idx[r.a] && idx[r.b]).map(r => ({a: idx[r.a], b: idx[r.b], label: r.label, rel: true}));
    if (graphUI.mentions) {
      const seen = new Set(L.map(l => l.a.e.id + l.b.e.id));
      for (const n of N) for (const m of (n.e.body || '').matchAll(/data-id="([^"]+)"/g)) {
        const o = idx[m[1]]; if (o && o !== n && !seen.has(n.e.id + o.e.id) && !seen.has(o.e.id + n.e.id)) { L.push({a: n, b: o, label: 'menciona', rel: false}); seen.add(n.e.id + o.e.id); }
      }
    }
    if (graphUI.only && idx[graphUI.only]) {
      const keep = new Set([idx[graphUI.only], ...L.filter(l => l.a.e.id === graphUI.only || l.b.e.id === graphUI.only).flatMap(l => [l.a, l.b])]);
      for (let i = N.length - 1; i >= 0; i--) if (!keep.has(N[i])) { delete idx[N[i].e.id]; N.splice(i, 1); }
      for (let i = L.length - 1; i >= 0; i--) if (!keep.has(L[i].a) || !keep.has(L[i].b)) L.splice(i, 1);
      const c = idx[graphUI.only]; c.x = 0; c.y = 0; c.pinned = true; N.forEach((n, i) => { if (n !== c) { const a = i / N.length * Math.PI * 2; n.x = Math.cos(a) * 220; n.y = Math.sin(a) * 160; n.pinned = false; } });
    }
    L.forEach(l => { l.a.deg++; l.b.deg++; });
    N.forEach(n => n.r = 18 + Math.min(16, Math.sqrt(n.deg) * 4));
    let alpha = 1, hover = null, drag = null, link = null, W = 0, H = 0, raf;
    const resize = () => {
      const d = devicePixelRatio || 1; W = wrap.clientWidth; H = wrap.clientHeight; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
      if (!st.init) { st.z = clamp(Math.min(W / 820, H / 620), .38, 1); st.x = W / 2; st.y = H / 2; st.init = true; }
      draw();
    };
    const ro = new ResizeObserver(resize); ro.observe(wrap);
    if (UI.focus && idx[UI.focus]) { setTimeout(() => { const n = idx[UI.focus]; st.x = W / 2 - n.x * st.z; st.y = H / 2 - n.y * st.z; hover = n; draw(); UI.focus = null; }, 400); }
    const tick = () => {
      if (alpha > .02) {
        for (let i = 0; i < N.length; i++) for (let j = i + 1; j < N.length; j++) {
          const a = N[i], b = N[j]; let dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy + .01;
          if (d2 > 250000) continue;
          const f = 2600 / d2 * alpha, d = Math.sqrt(d2); dx /= d; dy /= d;
          a.vx -= dx * f; a.vy -= dy * f; b.vx += dx * f; b.vy += dy * f;
        }
        for (const l of L) { const dx = l.b.x - l.a.x, dy = l.b.y - l.a.y, d = Math.hypot(dx, dy) || 1, f = (d - 130) * .02 * alpha; l.a.vx += dx / d * f; l.a.vy += dy / d * f; l.b.vx -= dx / d * f; l.b.vy -= dy / d * f; }
        for (const n of N) { n.vx -= n.x * .004 * alpha; n.vy -= n.y * .004 * alpha; if (!n.pinned && n !== drag) { n.x += n.vx; n.y += n.vy; } n.vx *= .82; n.vy *= .82; }
        alpha *= .99; draw();
      }
      raf = requestAnimationFrame(tick);
    };
    const toW = (cx, cy) => ({x: (cx - st.x) / st.z, y: (cy - st.y) / st.z});
    const hit = (cx, cy) => { const p = toW(cx, cy); for (let i = N.length - 1; i >= 0; i--) { const n = N[i]; if (Math.hypot(n.x - p.x, n.y - p.y) < n.r + 3) return n; } return null; };
    function draw() {
      ctx.clearRect(0, 0, W, H);
      ctx.save(); ctx.translate(st.x, st.y); ctx.scale(st.z, st.z);
      const nb = hover ? new Set(L.filter(l => l.a === hover || l.b === hover).flatMap(l => [l.a, l.b])) : null;
      for (const l of L) {
        const on = hover && (l.a === hover || l.b === hover);
        ctx.strokeStyle = on ? '#5ce3b4' : l.rel ? 'rgba(255,255,255,.32)' : 'rgba(255,255,255,.13)';
        ctx.lineWidth = (on ? 2.2 : 1.2) / Math.sqrt(st.z); ctx.setLineDash(l.rel ? [] : [5, 5]);
        ctx.globalAlpha = hover && !on ? .35 : 1;
        ctx.beginPath(); ctx.moveTo(l.a.x, l.a.y); ctx.lineTo(l.b.x, l.b.y); ctx.stroke();
        if ((on || st.z > 1.6) && l.rel) { ctx.setLineDash([]); ctx.font = '600 11px Nunito'; ctx.fillStyle = on ? '#5ce3b4' : '#cfd9ff'; ctx.textAlign = 'center'; ctx.fillText(l.label, (l.a.x + l.b.x) / 2, (l.a.y + l.b.y) / 2 - 4); }
      }
      ctx.setLineDash([]); ctx.globalAlpha = 1;
      if (link) { ctx.strokeStyle = '#ffcf5a'; ctx.lineWidth = 2.5; ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.moveTo(link.from.x, link.from.y); ctx.lineTo(link.x, link.y); ctx.stroke(); ctx.setLineDash([]); }
      const lbl = st.z > .55;
      for (const n of N) {
        ctx.globalAlpha = nb && !nb.has(n) ? .35 : 1;
        const sp = nodeSprite(n);
        if (sp) ctx.drawImage(sp.c, n.x - sp.ox, n.y - sp.oy, sp.w, sp.h);
        if (n === hover) { ctx.lineWidth = 3.5; ctx.strokeStyle = '#ffcf5a'; ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, 7); ctx.stroke(); }
        if (lbl || n === hover) { const L = nodeLabel(n); ctx.drawImage(L.c, n.x - L.w / 2, n.y + n.r + 3, L.w, L.h); }
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    }
    const onImg = () => draw(); window.addEventListener('forja-img', onImg);
    cv.addEventListener('wheel', e => { e.preventDefault(); const r = cv.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top, nz = clamp(st.z * Math.exp(-e.deltaY * .0015), .2, 4); st.x = mx - (mx - st.x) * nz / st.z; st.y = my - (my - st.y) * nz / st.z; st.z = nz; draw(); }, {passive: false});
    let pan = null, moved = false;
    addPinch(cv, (k, mx, my, dx, dy) => { zoomSt(st, k, mx, my, dx, dy, .2, 4); draw(); }, () => { pan = null; drag = null; link = null; });
    cv.addEventListener('pointerdown', e => {
      const r = cv.getBoundingClientRect(), cx = e.clientX - r.left, cy = e.clientY - r.top, n = hit(cx, cy); moved = false;
      cv.setPointerCapture(e.pointerId);
      if (n && (e.shiftKey || graphUI.connect)) { const p = toW(cx, cy); link = {from: n, x: p.x, y: p.y}; }
      else if (n) { drag = n; }
      else pan = {x: e.clientX, y: e.clientY, sx: st.x, sy: st.y};
    });
    cv.addEventListener('pointermove', e => {
      const r = cv.getBoundingClientRect(), cx = e.clientX - r.left, cy = e.clientY - r.top; moved = true;
      if (pan) { st.x = pan.sx + e.clientX - pan.x; st.y = pan.sy + e.clientY - pan.y; draw(); return; }
      if (drag) { const p = toW(cx, cy); drag.x = p.x; drag.y = p.y; alpha = Math.max(alpha, .3); draw(); return; }
      if (link) { const p = toW(cx, cy); link.x = p.x; link.y = p.y; draw(); return; }
      const h = hit(cx, cy);
      if (h !== hover) { hover = h; draw(); }
      cv.style.cursor = h ? 'pointer' : 'grab';
      if (h) { tip.style.display = 'block'; tip.style.left = Math.min(cx + 16, W - 270) + 'px'; tip.style.top = (cy + 16) + 'px'; tip.innerHTML = `<b>${esc(h.e.name)}</b><span style="color:${TYPES[h.e.type].color}">${TYPES[h.e.type].one}</span> · ${h.deg} conexiones<br>${esc((h.e.summary || '').slice(0, 140))}`; }
      else tip.style.display = 'none';
    });
    cv.addEventListener('pointerup', async e => {
      const r = cv.getBoundingClientRect();
      if (drag) { if (moved) { if (!graphUI.only) { drag.pinned = true; pos[drag.e.id] = {x: Math.round(drag.x), y: Math.round(drag.y)}; commit({side: false}); } } else showCard(drag, e.clientX - r.left, e.clientY - r.top); drag = null; }
      if (link) { const to = hit(e.clientX - r.left, e.clientY - r.top); const from = link.from; link = null; draw(); if (to && to !== from) relDialog(from.e.id, to.e.id); }
      pan = null;
    });
    const card = document.createElement('div'); card.className = 'g-tip'; card.style.pointerEvents = 'auto'; wrap.append(card);
    function showCard(n, x, y) {
      tip.style.display = 'none'; card.style.display = 'block'; card.style.left = Math.min(x + 14, W - 280) + 'px'; card.style.top = Math.min(y + 14, H - 200) + 'px';
      card.innerHTML = `<div style="display:flex;gap:10px;align-items:center">${avatar(n.e, 46)}<div><b>${esc(n.e.name)}</b><span style="color:${TYPES[n.e.type].color}">${TYPES[n.e.type].one}</span> · ${n.deg} conexiones</div></div><p style="margin:8px 0">${esc((n.e.summary || '').slice(0, 140))}</p><div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn" data-go>Abrir ficha</button>${graphUI.only === n.e.id ? '' : '<button class="btn pri" data-only>Ver solo sus conexiones</button>'}</div>`;
      $('[data-go]', card).onclick = () => openEntity(n.e.id);
      $('[data-only]', card)?.addEventListener('click', () => { graphUI.only = n.e.id; rerender(); });
    }
    cv.addEventListener('pointerdown', () => { card.style.display = 'none'; });
    cv.addEventListener('dblclick', e => { const r = cv.getBoundingClientRect(), n = hit(e.clientX - r.left, e.clientY - r.top); if (n) openEntity(n.e.id); });
    $('.vbar', el).addEventListener('click', e => {
      const c = e.target.closest('[data-t]'); if (c) { const t = c.dataset.t; graphUI.hidden.has(t) ? graphUI.hidden.delete(t) : graphUI.hidden.add(t); rerender(); }
    });
    $('#gOnly', el)?.addEventListener('click', () => { graphUI.only = null; rerender(); });
    $('#gMen', el).onclick = () => { graphUI.mentions = !graphUI.mentions; rerender(); };
    $('#gCon', el).onclick = () => { graphUI.connect = !graphUI.connect; $('#gCon', el).classList.toggle('on', graphUI.connect); };
    $('#gRe', el).onclick = () => { S.meta.graphPos = {}; commit({side: false}); rerender(); };
    raf = requestAnimationFrame(tick);
    this.cleanup = () => { cancelAnimationFrame(raf); ro.disconnect(); window.removeEventListener('forja-img', onImg); };
  },
  leave() { this.cleanup?.(); }
};
