/* ===== Mapas: generador, pinceles, biomas, política, pines, 3D ===== */
const SEA = .4, SC = 3;
const BIOMES = [
  null,
  {n: 'Mar y lagos', c: '#2f86d6', water: true},
  {n: 'Pradera', c: '#9fd35c'}, {n: 'Cultivos', c: '#dccf68'}, {n: 'Bosque', c: '#3e9b42'}, {n: 'Pinar', c: '#2b6f4d'},
  {n: 'Selva', c: '#1e8c3a'}, {n: 'Pantano', c: '#5d8b63'}, {n: 'Desierto', c: '#efc66b'}, {n: 'Tundra', c: '#c7d8cf'},
  {n: 'Montaña', c: '#93714f'}, {n: 'Nieve', c: '#f6f8fb'}, {n: 'Playa', c: '#f2dd98'}, {n: 'Volcánico', c: '#4d3d3a'}
];
const B = Object.fromEntries(BIOMES.map((b, i) => b && [b.n, i]).filter(Boolean));
const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const BRGB = BIOMES.map(b => b && hex(b.c));
const TERR_COLORS = ['#ff5d73', '#ffb13b', '#7a5cff', '#2ec4b6', '#ff7ad9', '#4d9bff', '#c2f04b', '#ff8a3d'];

/* ---- ruido ---- */
function makeNoise(seed) {
  const p = new Uint8Array(512); let s = seed * 9301 + 49297;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const perm = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; }
  for (let i = 0; i < 512; i++) p[i] = perm[i & 255];
  const val = new Float32Array(256).map(() => rnd());
  const sm = t => t * t * (3 - 2 * t);
  const n2 = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, X = xi & 255, Y = yi & 255;
    const a = val[p[p[X] + Y]], b = val[p[p[X + 1] + Y]], c = val[p[p[X] + Y + 1]], d = val[p[p[X + 1] + Y + 1]], u = sm(xf), v = sm(yf);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  return (x, y, oct = 6) => { let f = 1, a = 1, t = 0, n = 0; for (let i = 0; i < oct; i++) { t += n2(x * f, y * f) * a; n += a; f *= 2.03; a *= .5; } return t / n; };
}
function genHeights(w, h, seed, shape) {
  const H = new Float32Array(w * h); if (shape === 'vacio') return H.fill(.25);
  const nz = makeNoise(seed), sc = shape === 'archipielago' ? 9 : 4.2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = x / w, v = y / h, dx = (u - .5) * 2, dy = (v - .5) * 2, d = Math.sqrt(dx * dx * .9 + dy * dy * 1.1);
    let n = nz(u * sc, v * sc * h / w);
    const ridge = 1 - Math.abs(nz(u * 6 + 50, v * 6 + 50, 4) * 2 - 1);
    let mask = shape === 'pangea' ? 1 - d * d * .45 : shape === 'archipielago' ? 1 - d * .9 : 1 - d * d * .95;
    let val = shape === 'archipielago' ? n * .85 + mask * .28 - .05 : n * .62 + mask * .5 - .2 + ridge * .12 * mask;
    H[y * w + x] = clamp(val, 0, 1);
  }
  return H;
}
const enc8 = a => { let s = ''; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192)); return btoa(s); };
const dec8 = (b64, n) => { const s = atob(b64); const a = new Uint8Array(n); for (let i = 0; i < n && i < s.length; i++) a[i] = s.charCodeAt(i); return a; };
const rleEnc = a => { const o = []; for (let i = 0; i < a.length;) { let j = i; while (j < a.length && a[j] === a[i]) j++; o.push(a[i] + ':' + (j - i)); i = j; } return o.join(','); };
const rleDec = (s, n) => { const a = new Uint8Array(n); if (!s) return a; let i = 0; for (const p of s.split(',')) { const [v, c] = p.split(':').map(Number); a.fill(v, i, i + c); i += c; } return a; };

/* ---- runtime de un mapa ---- */
const MapRT = {};
function rt(m) {
  if (MapRT[m.id] && MapRT[m.id].ver === m.ver) return MapRT[m.id];
  const n = m.w * m.h;
  let H;
  if (m.hgt) { const u = dec8(m.hgt, n); H = new Float32Array(n); for (let i = 0; i < n; i++) H[i] = u[i] / 255; }
  else { H = genHeights(m.w, m.h, m.seed, m.shape || 'continente'); m.hgt = enc8(Uint8Array.from(H, v => Math.round(v * 255))); }
  const r = {ver: m.ver, H, bio: rleDec(m.bio, n), terr: rleDec(m.terr, n), moist: null, base: null, terrCv: null, img: null};
  const nz = makeNoise(m.seed + 777); r.moist = new Float32Array(n);
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) r.moist[y * m.w + x] = nz(x / m.w * 3, y / m.h * 3, 4);
  MapRT[m.id] = r; return r;
}
function persist(m, r) {
  m.hgt = enc8(Uint8Array.from(r.H, v => Math.round(clamp(v, 0, 1) * 255)));
  m.bio = rleEnc(r.bio); m.terr = rleEnc(r.terr);
  m.ver = (m.ver || 0) + 1; r.ver = m.ver; commit({side: false});
}
function biomeAt(m, r, i) {
  if (r.bio[i]) { if (BIOMES[r.bio[i]].water) return r.H[i] < SEA ? 1 : r.bio[i]; return r.H[i] < SEA ? 1 : r.bio[i]; }
  const h = r.H[i]; if (h < SEA) return 1; if (h < SEA + .02) return B['Playa'];
  if (h > .82) return B['Nieve']; if (h > .7) return B['Montaña'];
  const y = Math.floor(i / m.w) / m.h, mo = r.moist[i];
  if (y < .1 || y > .93) return B['Tundra'];
  if (h > .62) return B['Pinar'];
  if (mo < .38) return B['Desierto']; if (mo < .47) return B['Pradera']; if (mo < .52) return B['Cultivos']; if (mo < .6) return B['Bosque']; if (mo > .66 && h < .48) return B['Pantano']; return B['Selva'];
}
function renderBase(m, r, decor = true, rect = null) {
  const W = m.w * SC, Hh = m.h * SC;
  if (!r.base) { r.base = document.createElement('canvas'); r.base.width = W; r.base.height = Hh; }
  const ctx = r.base.getContext('2d');
  if (m.img) {
    if (!r.img) { r.img = new Image(); r.img.onload = () => { r.base.getContext('2d').drawImage(r.img, 0, 0, W, Hh); window.dispatchEvent(new Event('forja-map')); }; r.img.src = m.img; }
    if (r.img.complete) ctx.drawImage(r.img, 0, 0, W, Hh); return r.base;
  }
  const w = m.w, h = m.h, Hm = r.H;
  // rect: solo se repinta la zona tocada por el pincel (en celdas)
  const cx0 = rect ? clamp(rect.x0 - 2, 0, w - 1) : 0, cx1 = rect ? clamp(rect.x1 + 2, 0, w - 1) : w - 1, cy0 = rect ? clamp(rect.y0 - 2, 0, h - 1) : 0, cy1 = rect ? clamp(rect.y1 + 2, 0, h - 1) : h - 1;
  const px0 = cx0 * SC, px1 = (cx1 + 1) * SC, py0 = cy0 * SC, py1 = (cy1 + 1) * SC, RW = px1 - px0;
  const img = ctx.createImageData(RW, py1 - py0), d = img.data;
  const bAt = r.bAt && rect ? r.bAt : (r.bAt = new Uint8Array(w * h));
  for (let y = cy0; y <= cy1; y++) for (let x = cx0; x <= cx1; x++) bAt[y * w + x] = biomeAt(m, r, y * w + x);
  const hs = (x, y) => Hm[(y < 0 ? 0 : y >= h ? h - 1 : y) * w + (x < 0 ? 0 : x >= w ? w - 1 : x)];
  for (let py = py0; py < py1; py++) {
    const fy = py / SC - .5, y0 = Math.floor(fy), ty = fy - y0;
    for (let px = px0; px < px1; px++) {
      const fx = px / SC - .5, x0 = Math.floor(fx), tx = fx - x0;
      const a = hs(x0, y0), b = hs(x0 + 1, y0), c = hs(x0, y0 + 1), dd = hs(x0 + 1, y0 + 1);
      const hv = a + (b - a) * tx + (c - a) * ty + (a - b - c + dd) * tx * ty;
      const ci = clamp(Math.round(fy), 0, h - 1) * w + clamp(Math.round(fx), 0, w - 1);
      let R, G, Bc; const o = ((py - py0) * RW + (px - px0)) * 4;
      const jit = ((px * 73856093 ^ py * 19349663) & 15) - 7;
      if (hv < SEA) {
        const t = clamp((SEA - hv) / SEA, 0, 1);
        R = 92 - t * 60; G = 182 - t * 70; Bc = 236 - t * 40;
        if (hv > SEA - .025) { R += 60; G += 45; Bc += 15; }
        R += jit * .4; G += jit * .4; Bc += jit * .4;
      } else {
        let bi = bAt[ci]; if (bi === 1) bi = B['Playa'];
        const bc = BRGB[bi]; R = bc[0]; G = bc[1]; Bc = bc[2];
        const gx = hs(x0 + 1, y0) - hs(x0 - 1, y0), gy = hs(x0, y0 + 1) - hs(x0, y0 - 1);
        const sh = clamp(1 - (gx + gy) * 4.5, .62, 1.3);
        R = R * sh + jit; G = G * sh + jit; Bc = Bc * sh + jit;
        if (hv < SEA + .006) { R = R * .7; G = G * .7; Bc = Bc * .75; }
      }
      d[o] = R; d[o + 1] = G; d[o + 2] = Bc; d[o + 3] = 255;
    }
  }
  ctx.putImageData(img, px0, py0);
  if (!rect) r.baseKey = (m.ver || 0) + (decor ? 'd' : 'n');
  if (decor && !rect) {
    const step = 8; let k = 0;
    for (let py = 6; py < Hh; py += step) for (let px = 6 + ((py / step) % 2) * 4; px < W; px += step) {
      k++; const jx = px + ((k * 37) % 5) - 2, jy = py + ((k * 53) % 5) - 2;
      const ci = clamp(Math.floor(jy / SC), 0, h - 1) * w + clamp(Math.floor(jx / SC), 0, w - 1), bi = bAt[ci], hv = Hm[ci];
      if (bi === 1) { if (hv < SEA - .12 && k % 7 === 0) { ctx.strokeStyle = '#ffffff55'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(jx, jy, 4, Math.PI * 1.1, Math.PI * 1.9); ctx.arc(jx + 7, jy, 4, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); } continue; }
      if ((bi === B['Montaña'] || bi === B['Nieve'] || bi === B['Volcánico']) && k % 2 === 0) {
        const s = 6 + (hv - .7) * 30; ctx.fillStyle = bi === B['Volcánico'] ? '#3a2d2b' : '#a5825c'; ctx.beginPath(); ctx.moveTo(jx - s, jy + s * .6); ctx.lineTo(jx, jy - s); ctx.lineTo(jx + s, jy + s * .6); ctx.fill();
        ctx.fillStyle = '#5e4632'; ctx.beginPath(); ctx.moveTo(jx, jy - s); ctx.lineTo(jx + s, jy + s * .6); ctx.lineTo(jx + s * .2, jy + s * .6); ctx.fill();
        if (bi === B['Nieve'] || hv > .78) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(jx - s * .38, jy - s * .38); ctx.lineTo(jx, jy - s); ctx.lineTo(jx + s * .38, jy - s * .38); ctx.lineTo(jx, jy - s * .5); ctx.fill(); }
      } else if (bi === B['Bosque'] || bi === B['Selva']) {
        ctx.fillStyle = bi === B['Selva'] ? '#13702c' : '#2d7f33'; ctx.beginPath(); ctx.arc(jx, jy, 3.6, 0, 7); ctx.fill(); ctx.fillStyle = '#ffffff30'; ctx.beginPath(); ctx.arc(jx - 1, jy - 1.2, 1.5, 0, 7); ctx.fill();
      } else if (bi === B['Pinar']) {
        ctx.fillStyle = '#1d5139'; ctx.beginPath(); ctx.moveTo(jx - 3, jy + 4); ctx.lineTo(jx, jy - 5); ctx.lineTo(jx + 3, jy + 4); ctx.fill();
      } else if (bi === B['Desierto'] && k % 3 === 0) {
        ctx.strokeStyle = '#c99a45'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(jx, jy + 3, 5, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      } else if (bi === B['Cultivos'] && k % 2 === 0) {
        ctx.strokeStyle = '#b8a84a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(jx - 4, jy); ctx.lineTo(jx + 4, jy); ctx.moveTo(jx - 4, jy + 3); ctx.lineTo(jx + 4, jy + 3); ctx.stroke();
      } else if (bi === B['Pantano'] && k % 3 === 0) {
        ctx.strokeStyle = '#3f6b4a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(jx, jy + 3); ctx.lineTo(jx, jy - 3); ctx.moveTo(jx - 3, jy + 3); ctx.lineTo(jx - 4, jy - 1); ctx.moveTo(jx + 3, jy + 3); ctx.lineTo(jx + 4, jy - 1); ctx.stroke();
      }
    }
  }
  return r.base;
}
function renderTerr(m, r) {
  const W = m.w * SC, Hh = m.h * SC;
  if (!r.terrCv) { r.terrCv = document.createElement('canvas'); r.terrCv.width = W; r.terrCv.height = Hh; }
  const ctx = r.terrCv.getContext('2d'), img = ctx.createImageData(W, Hh), d = img.data, w = m.w, h = m.h;
  const cols = (m.terrs || []).map(t => hex(t.color));
  const T = (x, y) => r.terr[clamp(y, 0, h - 1) * w + clamp(x, 0, w - 1)];
  for (let py = 0; py < Hh; py++) for (let px = 0; px < W; px++) {
    const cx = Math.floor(px / SC), cy = Math.floor(py / SC), t = T(cx, cy); if (!t || !cols[t - 1]) continue;
    const lx = px % SC, ly = py % SC;
    const border = (lx === 0 && T(cx - 1, cy) !== t) || (lx === SC - 1 && T(cx + 1, cy) !== t) || (ly === 0 && T(cx, cy - 1) !== t) || (ly === SC - 1 && T(cx, cy + 1) !== t);
    const o = (py * W + px) * 4, c = cols[t - 1]; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = border ? 235 : 105;
  }
  ctx.putImageData(img, 0, 0); r.terrKey = m.ver || 0; return r.terrCv;
}

/* ---- vista ---- */
const mapUI = {pathKind: 'rio', stamp: 'ciudad', tool: 'pan', size: 6, strength: .5, biome: 2, terr: 1, political: true, st: {}, undo: {}};
const MapView = {
  mini(cv, m, onPin) {
    const r = rt(m); const base = renderBase(m, r);
    const W = cv.clientWidth, Hh = cv.clientHeight, d = devicePixelRatio || 1; cv.width = W * d; cv.height = Hh * d;
    const ctx = cv.getContext('2d'); ctx.scale(d, d);
    const k = Math.max(W / base.width, Hh / base.height), ox = (W - base.width * k) / 2, oy = (Hh - base.height * k) / 2;
    ctx.drawImage(base, ox, oy, base.width * k, base.height * k);
    const pts = m.pins.map(p => ({p, x: ox + p.x * base.width * k, y: oy + p.y * base.height * k}));
    for (const {p, x, y} of pts) { const e = S.ents[p.ent]; if (!e) continue; drawPin(ctx, x, y, e, 1, true); }
    cv.onclick = ev => { const rc = cv.getBoundingClientRect(); const hit = pts.find(q => Math.hypot(q.x - (ev.clientX - rc.left), q.y - 12 - (ev.clientY - rc.top)) < 16); if (hit && S.ents[hit.p.ent]) onPin(hit.p.ent); };
  }
};
function drawPin(ctx, x, y, e, z, label) {
  const c = TYPES[e.type].color;
  ctx.save(); ctx.shadowColor = '#0007'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
  ctx.fillStyle = '#0b1a4d'; ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(x - 4, y - 8, x - 14, y - 14, x - 14, y - 24); ctx.arc(x, y - 24, 14, Math.PI, 0); ctx.bezierCurveTo(x + 14, y - 14, x + 4, y - 8, x, y); ctx.fill();
  ctx.shadowColor = 'transparent'; ctx.strokeStyle = c; ctx.lineWidth = 2.5; ctx.stroke();
  const im = getImg(entImg(e));
  if (im) { ctx.save(); ctx.beginPath(); ctx.arc(x, y - 24, 11, 0, 7); ctx.clip(); const s = Math.max(22 / im.width, 22 / im.height); ctx.drawImage(im, x - im.width * s / 2, y - 24 - im.height * s / 2, im.width * s, im.height * s); ctx.restore(); }
  else { ctx.save(); ctx.translate(x - 8.5, y - 32.5); ctx.scale(17 / 24, 17 / 24); ctx.strokeStyle = c; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(new Path2D(TYPES[e.type].glyph)); ctx.restore(); }
  if (label) { ctx.font = '800 12px Nunito'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = '#0b1a4de0'; ctx.lineJoin = 'round'; ctx.strokeText(e.name, x, y + 14); ctx.fillStyle = '#fff'; ctx.fillText(e.name, x, y + 14); }
  ctx.restore();
}

VIEWS.map = {
  render(el) {
    const maps = S.meta.mapOrder.map(id => S.maps[id]).filter(Boolean);
    if (!maps.length) { this.empty(el); return; }
    if (!S.maps[UI.map]) UI.map = maps[0].id;
    const m = S.maps[UI.map]; m.terrs = m.terrs || []; m.paths ||= []; m.stamps ||= []; const r = rt(m);
    const parent = Object.values(S.maps).find(x => x.id !== m.id && x.pins.some(p => p.sub === m.id));
    const parch = m.style === 'pergamino';
    const st = mapUI.st[m.id] || (mapUI.st[m.id] = {x: 0, y: 0, z: 1, fit: true});
    const isImg = !!m.img;
    const tools = [['pan', 'Mover'], ...(!isImg ? [['raise', 'Elevar'], ['lower', 'Bajar'], ['smooth', 'Suavizar'], ['biome', 'Bioma']] : []), ['terr', 'Territorio'], ['path', 'Ríos y caminos'], ['stamp', 'Sellos'], ['label', 'Texto'], ['pin', 'Pin'], ['erase', 'Quitar']];
    el.innerHTML = `<style>.mp{flex:1;position:relative;overflow:hidden;background:transparent;touch-action:none}.mp canvas{position:absolute;inset:0;width:100%;height:100%}
      .mp-dock{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);background:var(--glass);backdrop-filter:var(--blur);-webkit-backdrop-filter:var(--blur);border-color:var(--gb);border:1px solid var(--line);border-radius:16px;padding:8px 10px;display:flex;flex-direction:column;gap:8px;max-width:calc(100% - 24px);box-shadow:0 14px 40px #0007}
      .mp-row{display:flex;gap:6px;align-items:center;flex-wrap:wrap;justify-content:center}
      .bio{display:inline-flex;align-items:center;gap:5px;padding:4px 9px 4px 4px;border-radius:9px;border:1.5px solid transparent;background:#ffffff10;font-size:12px;font-weight:700;cursor:pointer}
      .bio i{width:18px;height:18px;border-radius:5px;display:block;border:1px solid #0003}
      .bio.on{border-color:var(--gold);background:#ffcf5a22}
      .mp-row input[type=range]{width:110px;accent-color:var(--gold)}
      .mp-pop{position:absolute;z-index:3;background:var(--glass);backdrop-filter:var(--blur);-webkit-backdrop-filter:var(--blur);border-color:var(--gb);border:1px solid var(--line);border-radius:14px;padding:12px;width:240px;box-shadow:0 14px 40px #0008}
      .mp-pop h4{margin:4px 0 2px;font:800 18px var(--serif)}.mp-pop p{margin:0 0 8px;font-size:13px;color:#dbe3ff}
      .mp-3d{position:absolute;inset:0;background:transparent;z-index:4}.mp-3d canvas{position:absolute;inset:0}
      .mp-3d .btn{position:absolute;top:12px;right:12px}.mp-3d .hint{position:absolute;left:12px;bottom:12px;color:#dbe3ffcc;font-size:12px}</style>
      <div class="vbar"><h1>Mapas</h1><select class="inp" id="mSel" style="width:auto">${maps.map(x => `<option value="${x.id}" ${x.id === m.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>
        ${parent ? `<button class="btn" id="mUp">← ${esc(parent.name)}</button>` : ''}<button class="ibtn" id="mNew" title="Nuevo mapa">+</button><button class="ibtn" id="mOpt" title="Opciones del mapa">⚙</button>
        <span class="sp"></span><span class="chip ${mapUI.political ? 'on' : ''}" id="mPol" style="${mapUI.political ? 'color:#ff5d73' : ''}">Vista política</span>
        ${!isImg ? '<button class="btn pri" id="m3d">Ver en 3D</button>' : ''}<button class="btn ghost" id="mFit">Centrar</button></div>
      <div class="mp"><canvas></canvas><div class="mp-dock">
        <div class="mp-row seg" style="background:none;border:0">${tools.map(([k, l]) => `<button data-tool="${k}" class="${mapUI.tool === k ? 'on' : ''}">${l}</button>`).join('')}</div>
        <div class="mp-row" id="mOpts"></div></div></div>`;
    const wrap = $('.mp', el), cv = $('canvas', wrap), ctx = cv.getContext('2d');
    let W = 0, Hh = 0, base = r.base && r.baseKey === (m.ver || 0) + 'd' && !m.img ? r.base : renderBase(m, r), terrCv = r.terrCv && r.terrKey === (m.ver || 0) ? r.terrCv : renderTerr(m, r), cursor = null, dirty = null, popEl = null;
    const fit = () => { st.z = Math.min(W / base.width, Hh / base.height) * .96; st.x = (W - base.width * st.z) / 2; st.y = (Hh - base.height * st.z) / 2 - 30; draw(); };
    const ro = new ResizeObserver(() => { const d = devicePixelRatio || 1; W = wrap.clientWidth; Hh = wrap.clientHeight; cv.width = W * d; cv.height = Hh * d; ctx.setTransform(d, 0, 0, d, 0, 0); if (st.fit) { st.fit = false; fit(); } else draw(); }); ro.observe(wrap);
    const onMapImg = () => { base = renderBase(m, r); draw(); }; window.addEventListener('forja-map', onMapImg); window.addEventListener('forja-img', draw);
    this.cleanup = () => { ro.disconnect(); window.removeEventListener('forja-map', onMapImg); window.removeEventListener('forja-img', draw); document.removeEventListener('keydown', onKey); };
    const toMap = (cx, cy) => ({x: (cx - st.x) / st.z / base.width, y: (cy - st.y) / st.z / base.height});
    const toScr = (u, v) => ({x: st.x + u * base.width * st.z, y: st.y + v * base.height * st.z});
    let drawingPath = null;
    const PATH_STYLE = {rio: ['#2a6fc0', 3.2, []], camino: ['#7a4b22', 2.4, [7, 5]], frontera: ['#c0392b', 2.2, [2, 6]], mar: ['#ffffff', 2, [5, 7]]};
    function drawPath(pth) {
      if (pth.pts.length < 2) return;
      const [col, w, dash] = PATH_STYLE[pth.kind] || PATH_STYLE.rio, pts = pth.pts.map(([u, v]) => toScr(u, v)), lw = w * Math.sqrt(st.z);
      const trace = () => { ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); for (let i = 1; i < pts.length - 1; i++) { const mx = (pts[i].x + pts[i + 1].x) / 2, my = (pts[i].y + pts[i + 1].y) / 2; ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my); } const l = pts[pts.length - 1]; ctx.lineTo(l.x, l.y); };
      ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (pth.kind === 'rio') { trace(); ctx.strokeStyle = parch ? '#5a6f80' : '#1d4f8f'; ctx.lineWidth = lw + 2; ctx.stroke(); trace(); ctx.strokeStyle = parch ? '#8fa3b0' : '#5fb0ff'; ctx.lineWidth = lw; ctx.stroke(); }
      else { trace(); ctx.setLineDash(dash.map(d => d * Math.sqrt(st.z))); ctx.strokeStyle = pth.kind === 'mar' ? 'rgba(255,255,255,.85)' : col; ctx.lineWidth = lw; ctx.stroke(); }
      ctx.restore();
    }
    function draw() {
      ctx.clearRect(0, 0, W, Hh);
      ctx.fillStyle = '#1d5fae'; ctx.fillRect(0, 0, W, Hh);
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      ctx.save(); ctx.shadowColor = '#0006'; ctx.shadowBlur = 30; if (parch) ctx.filter = 'sepia(.85) saturate(.65) brightness(1.06) contrast(.92)'; ctx.drawImage(base, st.x, st.y, base.width * st.z, base.height * st.z); ctx.restore();
      if (parch) { const bw = base.width * st.z, bh = base.height * st.z, g = ctx.createRadialGradient(st.x + bw / 2, st.y + bh / 2, Math.min(bw, bh) * .35, st.x + bw / 2, st.y + bh / 2, Math.max(bw, bh) * .75); g.addColorStop(0, 'rgba(120,80,30,0)'); g.addColorStop(1, 'rgba(90,55,20,.55)'); ctx.fillStyle = g; ctx.fillRect(st.x, st.y, bw, bh); ctx.strokeStyle = '#4a3218'; ctx.lineWidth = 3; ctx.strokeRect(st.x + 6, st.y + 6, bw - 12, bh - 12); ctx.lineWidth = 1; ctx.strokeRect(st.x + 12, st.y + 12, bw - 24, bh - 24); }
      if (mapUI.political && m.terrs.length) ctx.drawImage(terrCv, st.x, st.y, base.width * st.z, base.height * st.z);
      for (const pth of m.paths) drawPath(pth);
      if (drawingPath) drawPath(drawingPath);
      for (const s of m.stamps) { const p = toScr(s.x, s.y); drawStamp(ctx, p.x, p.y, s.kind, clamp(14 * Math.sqrt(st.z), 9, 30), parch); }
      if (m.compass !== false) drawCompass(ctx, st.x + base.width * st.z - 60 * Math.min(1.4, Math.sqrt(st.z)), st.y + base.height * st.z - 60 * Math.min(1.4, Math.sqrt(st.z)), 38 * Math.min(1.4, Math.sqrt(st.z)), parch);
      for (const l of m.labels) {
        const p = toScr(l.x, l.y), fs = l.size * Math.sqrt(st.z) * 1.1;
        ctx.font = `${l.sea ? 'italic 600' : '800'} ${fs}px Alegreya`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(3, fs / 5); ctx.strokeStyle = parch ? '#f3e6c4cc' : l.sea ? '#0b3d7aaa' : '#2a1d10cc'; ctx.strokeText(l.text, p.x, p.y);
        ctx.fillStyle = parch ? (l.sea ? '#2e4a6a' : '#3a2614') : l.sea ? '#d9ecff' : '#fff6dc'; ctx.fillText(l.text, p.x, p.y);
      }
      ctx.textBaseline = 'alphabetic';
      if (mapUI.political) for (const t of m.terrs) { if (t.cx == null) continue; const p = toScr(t.cx, t.cy); ctx.font = `800 ${13 * Math.sqrt(st.z) + 4}px Nunito`; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = '#000a'; ctx.strokeText(t.name.toUpperCase(), p.x, p.y); ctx.fillStyle = t.color; ctx.fillText(t.name.toUpperCase(), p.x, p.y); }
      for (const p of m.pins) { const e = S.ents[p.ent]; if (!e) continue; const s = toScr(p.x, p.y); drawPin(ctx, s.x, s.y, e, st.z, st.z > .45); }
      if (cursor && ['raise', 'lower', 'smooth', 'biome', 'terr'].includes(mapUI.tool)) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(cursor.x, cursor.y, mapUI.size * SC * st.z, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
    }
    const opts = () => {
      const o = $('#mOpts', el); const t = mapUI.tool;
      if (t === 'biome') o.innerHTML = BIOMES.map((b, i) => b && `<span class="bio ${mapUI.biome === i ? 'on' : ''}" data-b="${i}"><i style="background:${b.c}"></i>${b.n}</span>`).join('') + `<span class="bio ${mapUI.biome === 0 ? 'on' : ''}" data-b="0"><i style="background:conic-gradient(#9fd35c,#efc66b,#3e9b42,#9fd35c)"></i>Automático</span>` + sizeCtl();
      else if (t === 'terr') o.innerHTML = m.terrs.map((x, i) => `<span class="bio ${mapUI.terr === i + 1 ? 'on' : ''}" data-tr="${i + 1}"><i style="background:${x.color}"></i>${esc(x.name)}</span>`).join('') + `<span class="bio ${mapUI.terr === 0 ? 'on' : ''}" data-tr="0"><i style="background:repeating-linear-gradient(45deg,#fff 0 3px,#0000 3px 6px)"></i>Borrar</span><button class="btn" id="tAdd">+ Territorio</button>` + sizeCtl();
      else if (['raise', 'lower', 'smooth'].includes(t)) o.innerHTML = sizeCtl() + `<label style="font-size:12px;font-weight:700;color:var(--mute)">Fuerza <input type="range" id="mStr" min=".1" max="1" step=".05" value="${mapUI.strength}"></label>`;
      else if (t === 'path') o.innerHTML = [['rio', 'Río', '#5fb0ff'], ['camino', 'Camino', '#a0703c'], ['frontera', 'Frontera', '#e0566a'], ['mar', 'Ruta marítima', '#ffffff']].map(([k, l, c]) => `<span class="bio ${mapUI.pathKind === k ? 'on' : ''}" data-pk="${k}"><i style="background:${c}"></i>${l}</span>`).join('') + '<span style="font-size:12px;color:var(--mute)">Arrastrá para dibujar el trazo.</span>';
      else if (t === 'stamp') o.innerHTML = STAMPS.map(([k, l]) => `<span class="bio ${mapUI.stamp === k ? 'on' : ''}" data-sk="${k}"><canvas width="36" height="36" data-ic="${k}" style="width:18px;height:18px"></canvas>${l}</span>`).join('');
      else o.innerHTML = `<span style="font-size:13px;color:var(--mute)">${{pan: IS_TOUCH ? 'Arrastrá para moverte, dos dedos para zoom. Tocá un pin para ver su ficha.' : 'Arrastrá para moverte, rueda para zoom. Tocá un pin para ver su ficha; arrastralo para moverlo.', label: 'Tocá el mapa para escribir un nombre. Arrastrá los textos con «Mover».', pin: 'Tocá donde quieras poner un pin y elegí la ficha.', erase: 'Tocá un pin, texto, sello o trazo para quitarlo.'}[t]}</span>`;
      $$('[data-ic]', o).forEach(c => drawStamp(c.getContext('2d'), 18, 20, c.dataset.ic, 13, false));
      $('#tAdd', o)?.addEventListener('click', addTerr);
    };
    const sizeCtl = () => `<label style="font-size:12px;font-weight:700;color:var(--mute)">Pincel <input type="range" id="mSize" min="1" max="30" value="${mapUI.size}"></label>`;
    const addTerr = async () => {
      const fs = byType('faccion');
      const r2 = await ask({title: 'Nuevo territorio', text: 'Pintalo después sobre el mapa.', fields: [{k: 'ent', label: 'Facción (opcional)', type: 'select', value: '', options: [['', '— Ninguna —'], ...fs.map(f => [f.id, f.name])]}, {k: 'name', label: 'Nombre', value: ''}, {k: 'color', label: 'Color', type: 'color', value: TERR_COLORS[m.terrs.length % TERR_COLORS.length]}], ok: 'Crear'});
      if (!r2) return;
      const name = r2.name.trim() || S.ents[r2.ent]?.name || 'Territorio ' + (m.terrs.length + 1);
      if (m.terrs.length >= 250) return;
      m.terrs.push({id: uid(), name, color: r2.color, ent: r2.ent || null}); mapUI.terr = m.terrs.length; mapUI.political = true; commit({side: false}); opts(); draw();
    };
    opts();
    $('#mOpts', el).addEventListener('click', e => { const pk = e.target.closest('[data-pk]'); if (pk) { mapUI.pathKind = pk.dataset.pk; opts(); } const sk = e.target.closest('[data-sk]'); if (sk) { mapUI.stamp = sk.dataset.sk; opts(); } const b = e.target.closest('[data-b]'); if (b) { mapUI.biome = +b.dataset.b; opts(); } const t = e.target.closest('[data-tr]'); if (t) { mapUI.terr = +t.dataset.tr; opts(); } });
    $('#mOpts', el).addEventListener('input', e => { if (e.target.id === 'mSize') mapUI.size = +e.target.value; if (e.target.id === 'mStr') mapUI.strength = +e.target.value; });
    $('.mp-row.seg', el).onclick = e => { const b = e.target.closest('[data-tool]'); if (!b) return; mapUI.tool = b.dataset.tool; $$('[data-tool]', el).forEach(x => x.classList.toggle('on', x === b)); opts(); closePop(); };
    /* pinceles */
    const pushUndo = () => { const u = mapUI.undo[m.id] ||= []; u.push({H: r.H.slice(), bio: r.bio.slice(), terr: r.terr.slice()}); if (u.length > 25) u.shift(); };
    dirty = null;
    const stroke = (u, v) => {
      const cx = u * m.w, cy = v * m.h, R = mapUI.size, R2 = R * R, t = mapUI.tool, k = mapUI.strength * .05;
      const bx0 = Math.floor(cx - R), bx1 = Math.ceil(cx + R), by0 = Math.floor(cy - R), by1 = Math.ceil(cy + R);
      dirty = dirty ? {x0: Math.min(dirty.x0, bx0), x1: Math.max(dirty.x1, bx1), y0: Math.min(dirty.y0, by0), y1: Math.max(dirty.y1, by1)} : {x0: bx0, x1: bx1, y0: by0, y1: by1};
      for (let y = Math.max(0, Math.floor(cy - R)); y <= Math.min(m.h - 1, Math.ceil(cy + R)); y++) for (let x = Math.max(0, Math.floor(cx - R)); x <= Math.min(m.w - 1, Math.ceil(cx + R)); x++) {
        const dd = (x - cx) ** 2 + (y - cy) ** 2; if (dd > R2) continue; const f = Math.exp(-dd / (R2 * .35)), i = y * m.w + x;
        if (t === 'raise') r.H[i] = clamp(r.H[i] + k * f, 0, 1);
        else if (t === 'lower') r.H[i] = clamp(r.H[i] - k * f, 0, 1);
        else if (t === 'smooth') { let s = 0, n = 0; for (let j = -1; j <= 1; j++) for (let l = -1; l <= 1; l++) { const xx = x + l, yy = y + j; if (xx >= 0 && yy >= 0 && xx < m.w && yy < m.h) { s += r.H[yy * m.w + xx]; n++; } } r.H[i] += (s / n - r.H[i]) * f * mapUI.strength; }
        else if (t === 'biome') { if (mapUI.biome === 1) { r.H[i] = Math.min(r.H[i], SEA - .05 * f); r.bio[i] = 0; } else { if (mapUI.biome && r.H[i] < SEA) r.H[i] = SEA + .03; r.bio[i] = mapUI.biome; } }
        else if (t === 'terr') { if (r.H[i] >= SEA || m.img) r.terr[i] = mapUI.terr; }
      }
    };
    const terrCenters = () => { const acc = m.terrs.map(() => [0, 0, 0]); for (let i = 0; i < r.terr.length; i++) { const t = r.terr[i]; if (t && acc[t - 1]) { acc[t - 1][0] += i % m.w; acc[t - 1][1] += Math.floor(i / m.w); acc[t - 1][2]++; } } m.terrs.forEach((t, i) => { const a = acc[i]; if (a[2] > 20) { t.cx = a[0] / a[2] / m.w; t.cy = a[1] / a[2] / m.h; } else t.cx = null; }); };
    let drag = null, raf = 0;
    const redrawSoon = (decor) => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; if (mapUI.tool === 'terr') terrCv = renderTerr(m, r); else { base = renderBase(m, r, decor, decor ? null : dirty); dirty = null; } draw(); }); };
    const hitPin = (cx, cy) => m.pins.slice().reverse().find(p => { const s = toScr(p.x, p.y); return Math.hypot(s.x - cx, s.y - 24 - cy) < 16; });
    const hitLabel = (cx, cy) => m.labels.slice().reverse().find(l => { const s = toScr(l.x, l.y), fs = l.size * Math.sqrt(st.z) * 1.1; ctx.font = `800 ${fs}px Alegreya`; const w = ctx.measureText(l.text).width; return Math.abs(cx - s.x) < w / 2 + 4 && Math.abs(cy - s.y) < fs * .7; });
    addPinch(cv, (k, mx, my, dx, dy) => { zoomSt(st, k, mx, my, dx, dy, .15, 8); closePop(); draw(); }, () => { if (drag?.paint) { persist(m, r); base = renderBase(m, r, true); } drag = null; drawingPath = null; });
    cv.addEventListener('wheel', e => { e.preventDefault(); const rc = cv.getBoundingClientRect(), mx = e.clientX - rc.left, my = e.clientY - rc.top, nz = clamp(st.z * Math.exp(-e.deltaY * .0015), .15, 8); st.x = mx - (mx - st.x) * nz / st.z; st.y = my - (my - st.y) * nz / st.z; st.z = nz; closePop(); draw(); }, {passive: false});
    cv.addEventListener('pointerdown', async e => {
      const rc = cv.getBoundingClientRect(), cx = e.clientX - rc.left, cy = e.clientY - rc.top, t = mapUI.tool, mp = toMap(cx, cy);
      closePop(); cv.setPointerCapture(e.pointerId);
      if (t === 'pan' || e.button === 1 || e.altKey) {
        const pin = hitPin(cx, cy), lab = !pin && hitLabel(cx, cy);
        drag = pin ? {pin, moved: false} : lab ? {lab, moved: false} : {pan: true, x: e.clientX, y: e.clientY, sx: st.x, sy: st.y};
        return;
      }
      if (['raise', 'lower', 'smooth', 'biome', 'terr'].includes(t)) { if (mp.x < 0 || mp.y < 0 || mp.x > 1 || mp.y > 1) return; pushUndo(); drag = {paint: true}; stroke(mp.x, mp.y); redrawSoon(false); return; }
      if (t === 'path') { drawingPath = {id: uid(), kind: mapUI.pathKind, pts: [[mp.x, mp.y]]}; drag = {path: true}; return; }
      if (t === 'stamp') { if (mp.x < 0 || mp.y < 0 || mp.x > 1 || mp.y > 1) return; m.stamps.push({id: uid(), x: mp.x, y: mp.y, kind: mapUI.stamp}); commit({side: false}); draw(); return; }
      if (t === 'erase') {
        const st2 = m.stamps.find(s => { const p = toScr(s.x, s.y); return Math.hypot(p.x - cx, p.y - cy) < 16; });
        if (st2) { m.stamps = m.stamps.filter(s => s !== st2); commit({side: false}); draw(); toast('Sello quitado', () => { m.stamps.push(st2); commit({side: false}); draw(); }); return; }
        const ph = m.paths.find(pth => pth.pts.some(([u, v]) => { const p = toScr(u, v); return Math.hypot(p.x - cx, p.y - cy) < 9; }));
        if (ph) { m.paths = m.paths.filter(x => x !== ph); commit({side: false}); draw(); toast('Trazo quitado', () => { m.paths.push(ph); commit({side: false}); draw(); }); return; }
        const pin = hitPin(cx, cy); if (pin) { m.pins = m.pins.filter(p => p !== pin); commit({side: false}); draw(); toast('Pin quitado', () => { m.pins.push(pin); commit({side: false}); draw(); }); return; }
        const lab = hitLabel(cx, cy); if (lab) { m.labels = m.labels.filter(l => l !== lab); commit({side: false}); draw(); toast('Texto quitado', () => { m.labels.push(lab); commit({side: false}); draw(); }); }
        return;
      }
      if (t === 'label') {
        const lab = hitLabel(cx, cy);
        const r2 = await ask({title: lab ? 'Editar texto' : 'Nuevo texto en el mapa', fields: [{k: 'text', label: 'Texto', value: lab?.text || ''}, {k: 'size', label: 'Tamaño', type: 'number', value: lab?.size || 18}, {k: 'sea', label: 'Estilo', type: 'select', value: lab?.sea ? '1' : '0', options: [['0', 'Tierra'], ['1', 'Mar (cursiva)']]}], ok: 'Guardar'});
        if (r2?.text.trim()) { const o = lab || {id: uid(), x: mp.x, y: mp.y}; Object.assign(o, {text: r2.text.trim(), size: clamp(+r2.size || 18, 8, 80), sea: r2.sea === '1'}); if (!lab) m.labels.push(o); commit({side: false}); draw(); }
        return;
      }
      if (t === 'pin') {
        if (mp.x < 0 || mp.y < 0 || mp.x > 1 || mp.y > 1) return;
        const list = ents().sort((a, b) => (a.type === 'lugar' ? -1 : 0) - (b.type === 'lugar' ? -1 : 0) || a.name.localeCompare(b.name));
        const r2 = await ask({title: 'Nuevo pin', fields: [{k: 'ent', label: 'Ficha', type: 'select', value: '__new', options: [['__new', '— Crear lugar nuevo —'], ...list.map(x => [x.id, x.name + ' · ' + TYPES[x.type].one])]}, {k: 'name', label: 'Nombre (si es nuevo)'}], ok: 'Poner pin'});
        if (!r2) return; let id = r2.ent;
        if (id === '__new') { if (!r2.name.trim()) return; id = newEntity('lugar', r2.name.trim()).id; }
        m.pins.push({id: uid(), x: mp.x, y: mp.y, ent: id}); commit({side: false}); draw();
      }
    });
    cv.addEventListener('pointermove', e => {
      const rc = cv.getBoundingClientRect(), cx = e.clientX - rc.left, cy = e.clientY - rc.top; cursor = {x: cx, y: cy};
      if (!drag) { cv.style.cursor = mapUI.tool === 'pan' ? (hitPin(cx, cy) || hitLabel(cx, cy) ? 'pointer' : 'grab') : 'crosshair'; if (mapUI.tool !== 'pan') draw(); return; }
      if (drag.pan) { st.x = drag.sx + e.clientX - drag.x; st.y = drag.sy + e.clientY - drag.y; draw(); return; }
      const mp = toMap(cx, cy);
      if (drag.pin) { drag.moved = true; drag.pin.x = clamp(mp.x, 0, 1); drag.pin.y = clamp(mp.y + 24 / (base.height * st.z) * 0, 0, 1); draw(); return; }
      if (drag.lab) { drag.moved = true; drag.lab.x = mp.x; drag.lab.y = mp.y; draw(); return; }
      if (drag.path) { const lp = drawingPath.pts[drawingPath.pts.length - 1], ls = toScr(lp[0], lp[1]); if (Math.hypot(ls.x - cx, ls.y - cy) > 7) { drawingPath.pts.push([+mp.x.toFixed(4), +mp.y.toFixed(4)]); draw(); } return; }
      if (drag.paint) { stroke(mp.x, mp.y); redrawSoon(false); }
    });
    cv.addEventListener('pointerup', e => {
      if (drag?.path) { if (drawingPath.pts.length > 1) { m.paths.push(drawingPath); commit({side: false}); } drawingPath = null; draw(); }
      else if (drag?.paint) { if (mapUI.tool === 'terr') terrCenters(); persist(m, r); base = renderBase(m, r, true); terrCv = renderTerr(m, r); draw(); }
      else if (drag?.pin || drag?.lab) { if (drag.moved) commit({side: false}); else if (drag.pin) showPop(drag.pin); else if (drag.lab) mapUI.tool === 'pan' && null; }
      drag = null;
    });
    cv.addEventListener('pointerleave', () => { cursor = null; if (!drag) draw(); });
    const closePop = () => { popEl?.remove(); popEl = null; };
    const showPop = pin => {
      const e = S.ents[pin.ent]; if (!e) return; closePop(); const s = toScr(pin.x, pin.y);
      popEl = document.createElement('div'); popEl.className = 'mp-pop';
      popEl.style.left = clamp(s.x - 120, 8, W - 250) + 'px'; popEl.style.top = clamp(s.y + 12, 8, Hh - 220) + 'px';
      popEl.innerHTML = `<img src="${esc(entImg(e))}" alt="" style="width:100%;height:110px;object-fit:cover;border-radius:10px"><span class="chip on" style="color:${TYPES[e.type].color}">${TYPES[e.type].one}</span><h4>${esc(e.name)}</h4><p>${esc((e.summary || '').slice(0, 160))}</p><div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn" data-o>Abrir ficha</button>${pin.sub && S.maps[pin.sub] ? `<button class="btn pri" data-in>Entrar al mapa ›</button>` : '<button class="btn ghost" data-sub>Vincular submapa</button>'}<button class="btn ghost" data-c>Cerrar</button></div>`;
      wrap.append(popEl);
      $('[data-o]', popEl).onclick = () => openEntity(e.id); $('[data-c]', popEl).onclick = closePop;
      $('[data-in]', popEl)?.addEventListener('click', () => go('map', {map: pin.sub}));
      $('[data-sub]', popEl)?.addEventListener('click', async () => {
        closePop();
        const others = Object.values(S.maps).filter(x => x.id !== m.id);
        const r2 = await ask({title: 'Submapa de «' + e.name + '»', text: 'Como en un atlas: al tocar este pin vas a poder entrar a un mapa más detallado (una ciudad, una región, una mazmorra).', fields: [{k: 'map', label: 'Mapa', type: 'select', value: '__new', options: [['__new', '— Crear mapa nuevo —'], ...others.map(x => [x.id, x.name])]}, {k: 'shape', label: 'Si es nuevo, forma', type: 'select', value: 'pangea', options: [['pangea', 'Región de tierra'], ['continente', 'Isla'], ['archipielago', 'Archipiélago'], ['vacio', 'En blanco'], ['imagen', 'Subir una imagen (ciudad, mazmorra…)']]}], ok: 'Vincular'});
        if (!r2) return;
        if (r2.map !== '__new') { pin.sub = r2.map; commit({side: false}); return showPop(pin); }
        const nm = {id: uid(), name: e.name, seed: Math.floor(Math.random() * 1e5), w: 224, h: 140, shape: r2.shape === 'imagen' ? 'vacio' : r2.shape, hgt: '', bio: '', terr: '', img: '', labels: [], pins: [], terrs: [], paths: [], stamps: [], ver: 1};
        const fin = () => { S.maps[nm.id] = nm; S.meta.mapOrder.push(nm.id); pin.sub = nm.id; rt(nm); commit({side: false}); go('map', {map: nm.id}); };
        r2.shape === 'imagen' ? pickImage(src => { nm.img = src; fin(); }, 1400, 200000) : fin();
      });
    };
    const onKey = e => {
      if (UI.view !== 'map' || e.target.closest('input,textarea,[contenteditable=true]')) return;
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') { const u = mapUI.undo[m.id]; const s = u?.pop(); if (!s) return; e.preventDefault(); r.H = s.H; r.bio = s.bio; r.terr = s.terr; terrCenters(); persist(m, r); base = renderBase(m, r); terrCv = renderTerr(m, r); draw(); toast('Trazo deshecho'); }
    };
    document.addEventListener('keydown', onKey);
    if (UI.focusEnt) { const p = m.pins.find(x => x.ent === UI.focusEnt); UI.focusEnt = null; if (p) setTimeout(() => { st.z = Math.max(st.z, 1.4); const s = toScr(p.x, p.y); st.x += W / 2 - s.x; st.y += Hh / 2 - s.y; draw(); showPop(p); }, 60); }
    $('#mSel', el).onchange = e => go('map', {map: e.target.value});
    $('#mNew', el).onclick = () => this.newDlg();
    $('#mFit', el).onclick = fit;
    $('#mUp', el)?.addEventListener('click', () => go('map', {map: parent.id}));
    $('#mPol', el).onclick = () => { mapUI.political = !mapUI.political; rerender(); };
    $('#m3d', el)?.addEventListener('click', () => open3D(wrap, m, r, base));
    $('#mOpt', el).onclick = async () => {
      const r2 = await ask({title: 'Opciones del mapa', fields: [{k: 'name', label: 'Nombre', value: m.name}, {k: 'style', label: 'Estilo', type: 'select', value: m.style || 'pintado', options: [['pintado', 'Atlas pintado'], ['pergamino', 'Pergamino antiguo']]}, {k: 'compass', label: 'Rosa de los vientos', type: 'select', value: m.compass === false ? '0' : '1', options: [['1', 'Mostrar'], ['0', 'Ocultar']]}], ok: 'Guardar', extra: `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:14px">${!isImg ? '<button type="button" class="btn" id="oRe">Regenerar terreno</button>' : ''}<button type="button" class="btn" id="oImg">${isImg ? 'Cambiar imagen' : 'Usar una imagen propia'}</button>${isImg ? '<button type="button" class="btn" id="oNoImg">Volver al terreno</button>' : ''}<button type="button" class="btn danger" id="oDel">Borrar mapa</button></div>`});
      if (r2) { m.name = r2.name || m.name; m.style = r2.style; m.compass = r2.compass === '1'; commit({side: false}); rerender(); }
    };
    $('#modalRoot').onclick = async e => {
      if (UI.view !== 'map') return;
      const id = e.target.id; if (!['oRe', 'oImg', 'oNoImg', 'oDel'].includes(id)) return;
      $('#modalRoot').innerHTML = '';
      if (id === 'oRe') { if (await confirmDlg('¿Regenerar el terreno?', 'Se crea una costa nueva. Los pines y textos se mantienen.', 'Regenerar')) { pushUndo(); m.seed = Math.floor(Math.random() * 1e5); m.hgt = ''; m.bio = ''; m.terr = ''; delete MapRT[m.id]; const rr = rt(m); persist(m, rr); rerender(); } }
      if (id === 'oImg') pickImage(src => { m.img = src; m.ver = (m.ver || 0) + 1; delete MapRT[m.id]; commit({side: false}); rerender(); }, 1400, 200000);
      if (id === 'oNoImg') { m.img = ''; m.ver = (m.ver || 0) + 1; delete MapRT[m.id]; commit({side: false}); rerender(); }
      if (id === 'oDel' && await confirmDlg('¿Borrar «' + m.name + '»?', 'Se pierden el terreno, los pines y los textos. Las fichas no se tocan.')) { delete S.maps[m.id]; S.meta.mapOrder = S.meta.mapOrder.filter(x => x !== m.id); UI.map = null; commit({side: false}); rerender(); }
    };
  },
  empty(el) {
    el.innerHTML = `<div class="vbar"><h1>Mapas</h1></div><div class="empty"><h2>Tu primer mapa</h2><p>Generá un continente, un archipiélago o empezá desde el océano y dibujá las costas a mano. También podés subir una imagen propia.</p><button class="btn pri" id="mNew">Crear mapa</button></div>`;
    $('#mNew', el).onclick = () => this.newDlg();
  },
  async newDlg() {
    const r = await ask({title: 'Nuevo mapa', fields: [{k: 'name', label: 'Nombre', value: 'Mapa ' + (S.meta.mapOrder.length + 1)},
      {k: 'shape', label: 'Forma', type: 'select', value: 'continente', options: [['continente', 'Continente'], ['archipielago', 'Archipiélago'], ['pangea', 'Gran masa de tierra'], ['vacio', 'Océano vacío (dibujar a mano)'], ['imagen', 'Subir una imagen propia']]},
      {k: 'size', label: 'Tamaño', type: 'select', value: 'm', options: [['s', 'Chico'], ['m', 'Mediano'], ['l', 'Grande']]}], ok: 'Crear'});
    if (!r) return;
    const [w, h] = {s: [224, 140], m: [288, 180], l: [352, 220]}[r.size];
    const m = {id: uid(), name: r.name || 'Mapa', seed: Math.floor(Math.random() * 1e5), w, h, shape: r.shape === 'imagen' ? 'vacio' : r.shape, hgt: '', bio: '', terr: '', img: '', labels: [], pins: [], terrs: [], ver: 1};
    const finish = () => { S.maps[m.id] = m; S.meta.mapOrder.push(m.id); rt(m); commit({side: false}); go('map', {map: m.id}); };
    if (r.shape === 'imagen') pickImage(src => { m.img = src; finish(); }, 1400, 200000); else finish();
  },
  leave() { this.cleanup?.(); $('#modalRoot').onclick = null; }
};

/* ---- vista 3D (three.js) ---- */
function loadThree() {
  if (window.THREE) return Promise.resolve();
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'; s.onload = res; s.onerror = rej; document.head.append(s); });
}
async function open3D(wrap, m, r, base) {
  const ov = document.createElement('div'); ov.className = 'mp-3d'; ov.innerHTML = '<div class="loading"><div class="spin"></div><p>Levantando montañas…</p></div>'; wrap.append(ov);
  try { await loadThree(); } catch (e) { ov.innerHTML = '<div class="empty"><h2>No se pudo cargar el 3D</h2><p>Revisá la conexión e intentá de nuevo.</p></div><button class="btn">Cerrar</button>'; $('.btn', ov).onclick = () => ov.remove(); return; }
  ov.innerHTML = '<button class="btn">Volver al 2D</button><div class="hint">Arrastrá para girar · rueda para acercar</div>';
  const T = THREE, W = ov.clientWidth, H = ov.clientHeight;
  const ren = new T.WebGLRenderer({antialias: true, alpha: true}); ren.setPixelRatio(Math.min(2, devicePixelRatio)); ren.setSize(W, H); ov.prepend(ren.domElement);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(40, W / H, 1, 5000);
  scene.add(new T.HemisphereLight(0xdde8ff, 0x3a2a18, .75)); const sun = new T.DirectionalLight(0xfff2d6, .95); sun.position.set(-300, 400, 200); scene.add(sun);
  const sx = 600, sz = sx * m.h / m.w, seg = 2, gx = Math.floor(m.w / seg), gz = Math.floor(m.h / seg);
  const geo = new T.PlaneGeometry(sx, sz, gx, gz); geo.rotateX(-Math.PI / 2);
  const bctx = base.getContext('2d'), pix = bctx.getImageData(0, 0, base.width, base.height).data;
  const pos = geo.attributes.position, cols = new Float32Array(pos.count * 3), VS = 70;
  for (let i = 0; i < pos.count; i++) {
    const ix = i % (gx + 1), iz = Math.floor(i / (gx + 1)), cx = Math.min(m.w - 1, Math.round(ix / gx * (m.w - 1))), cz = Math.min(m.h - 1, Math.round(iz / gz * (m.h - 1)));
    const hv = r.H[cz * m.w + cx]; pos.setY(i, hv >= SEA ? (hv - SEA) * VS * 2.2 + 1 : (hv - SEA) * VS * .6);
    const px = Math.min(base.width - 1, Math.round(ix / gx * (base.width - 1))), pz = Math.min(base.height - 1, Math.round(iz / gz * (base.height - 1))), o = (pz * base.width + px) * 4;
    cols[i * 3] = pix[o] / 255; cols[i * 3 + 1] = pix[o + 1] / 255; cols[i * 3 + 2] = pix[o + 2] / 255;
  }
  geo.setAttribute('color', new T.BufferAttribute(cols, 3)); geo.computeVertexNormals();
  const land = new T.Mesh(geo, new T.MeshLambertMaterial({vertexColors: true, flatShading: true})); scene.add(land);
  const water = new T.Mesh(new T.BoxGeometry(sx, 3, sz), new T.MeshPhongMaterial({color: 0x2f86d6, transparent: true, opacity: .55, shininess: 90})); water.position.y = -1; scene.add(water);
  const slab = new T.Mesh(new T.BoxGeometry(sx, 26, sz), new T.MeshLambertMaterial({color: 0x7a5534})); slab.position.y = -VS * .6 * SEA - 13; scene.add(slab);
  for (const p of m.pins) { const e = S.ents[p.ent]; if (!e) continue; const cx = clamp(Math.round(p.x * (m.w - 1)), 0, m.w - 1), cz = clamp(Math.round(p.y * (m.h - 1)), 0, m.h - 1), hv = Math.max(SEA, r.H[cz * m.w + cx]);
    const pin = new T.Mesh(new T.ConeGeometry(3, 12, 10), new T.MeshLambertMaterial({color: new T.Color(TYPES[e.type].color)})); pin.rotation.x = Math.PI; pin.position.set((p.x - .5) * sx, (hv - SEA) * VS * 2.2 + 10, (p.y - .5) * sz); scene.add(pin);
    const lc = document.createElement('canvas'); lc.width = 256; lc.height = 64; const lx = lc.getContext('2d'); lx.font = '800 30px Nunito'; lx.textAlign = 'center'; lx.lineWidth = 7; lx.strokeStyle = '#0b1a4d'; lx.strokeText(e.name, 128, 42); lx.fillStyle = '#fff'; lx.fillText(e.name, 128, 42);
    const spr = new T.Sprite(new T.SpriteMaterial({map: new T.CanvasTexture(lc), depthTest: false})); spr.scale.set(64, 16, 1); spr.position.set(pin.position.x, pin.position.y + 14, pin.position.z); scene.add(spr);
  }
  let th = .6, ph = .95, rad = 720, dragging = null, alive = true;
  const place = () => { cam.position.set(Math.sin(th) * Math.sin(ph) * rad, Math.cos(ph) * rad, Math.cos(th) * Math.sin(ph) * rad); cam.lookAt(0, 0, 0); };
  const cv = ren.domElement;
  cv.addEventListener('pointerdown', e => { dragging = {x: e.clientX, y: e.clientY, th, ph}; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!dragging) return; th = dragging.th - (e.clientX - dragging.x) * .006; ph = clamp(dragging.ph - (e.clientY - dragging.y) * .005, .25, 1.45); });
  cv.addEventListener('pointerup', () => dragging = null);
  cv.addEventListener('wheel', e => { e.preventDefault(); rad = clamp(rad * Math.exp(e.deltaY * .001), 200, 1600); }, {passive: false});
  const loop = () => { if (!alive) return; if (!dragging) th += .0008; place(); ren.render(scene, cam); requestAnimationFrame(loop); }; loop();
  const ro = new ResizeObserver(() => { const w = ov.clientWidth, h = ov.clientHeight; if (!w) return; ren.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); }); ro.observe(ov);
  $('.btn', ov).onclick = () => { alive = false; ro.disconnect(); ren.dispose(); ov.remove(); };
}

/* ---- sellos y rosa de los vientos (estilo Inkarnate/Wonderdraft) ---- */
const STAMPS = [['ciudad', 'Ciudad'], ['aldea', 'Aldea'], ['castillo', 'Castillo'], ['torre', 'Torre'], ['templo', 'Templo'], ['puerto', 'Puerto'], ['ruinas', 'Ruinas'], ['cueva', 'Cueva']];
function drawStamp(ctx, x, y, kind, s, parch) {
  const ink = parch ? '#3a2614' : '#22180f', fill = parch ? '#e9d6aa' : '#f7efdd', k = s / 14;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.lineWidth = 1.6; ctx.lineJoin = 'round'; ctx.strokeStyle = ink; ctx.fillStyle = fill;
  if (!parch) { ctx.shadowColor = '#0007'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 1.5; }
  const P = d => { const p = new Path2D(d); ctx.fill(p); ctx.shadowColor = 'transparent'; ctx.stroke(p); };
  const house = (dx, dy, w, h) => P(`M${dx - w / 2} ${dy}v${-h}l${w / 2} ${-w * .55}l${w / 2} ${w * .55}v${h}z`);
  if (kind === 'ciudad') { house(-7, 6, 8, 7); house(7, 6, 8, 9); house(0, 4, 9, 12); }
  else if (kind === 'aldea') { house(0, 6, 12, 8); }
  else if (kind === 'castillo') { P('M-12 8V-4h3v-3h3v3h3v-3h3v3h3v-3h3v3h3V8z'); P('M-15 8V-10h5v18zM10 8V-10h5v18z'); ctx.fillStyle = ink; ctx.fillRect(-2, 2, 4, 6); }
  else if (kind === 'torre') { P('M-5 9V-6h10V9z'); P('M-7 -6L0 -15 7 -6z'); }
  else if (kind === 'templo') { P('M-12 8h24v-3h-24z'); P('M-11 -5L0 -12 11 -5z'); for (const dx of [-8, -3, 2, 7]) P(`M${dx} 5V-5h2V5z`); }
  else if (kind === 'puerto') { ctx.fillStyle = 'transparent'; ctx.lineWidth = 2.4; ctx.strokeStyle = parch ? ink : '#fff'; const a = new Path2D('M0 -11v20M-8 2c0 6 4 8 8 8s8-2 8-8M-5 -6h10'); ctx.stroke(a); ctx.strokeStyle = ink; ctx.lineWidth = 1.2; ctx.stroke(a); ctx.beginPath(); ctx.arc(0, -13, 2.5, 0, 7); ctx.stroke(); }
  else if (kind === 'ruinas') { P('M-11 8V-2h4V8zM-3 8V-8h4V8zM5 8V2h4V8z'); P('M-12 8h22v2h-22z'); }
  else if (kind === 'cueva') { P('M-13 8C-13 -6 -5 -11 0 -11S13 -6 13 8z'); ctx.fillStyle = ink; ctx.beginPath(); ctx.moveTo(-6, 8); ctx.quadraticCurveTo(0, -8, 6, 8); ctx.fill(); }
  ctx.restore();
}
function drawCompass(ctx, x, y, r, parch) {
  ctx.save(); ctx.translate(x, y); const ink = parch ? '#3a2614' : '#ffffff', dark = parch ? '#7a5a30' : '#0b1a4d';
  ctx.globalAlpha = .92; ctx.strokeStyle = ink; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(0, 0, r * .62, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, r * .7, 0, 7); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, long = i % 2 === 0, L = long ? r : r * .55, w = long ? r * .16 : r * .11;
    for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * L, Math.sin(a) * L); ctx.lineTo(Math.cos(a + side * Math.PI / 2) * w, Math.sin(a + side * Math.PI / 2) * w); ctx.closePath(); ctx.fillStyle = side < 0 ? ink : dark; ctx.fill(); ctx.strokeStyle = dark; ctx.lineWidth = .6; ctx.stroke(); }
  }
  ctx.font = `800 ${Math.round(r * .34)}px Alegreya`; ctx.textAlign = 'center'; ctx.fillStyle = ink; ctx.lineWidth = 3; ctx.strokeStyle = dark; ctx.strokeText('N', 0, -r - 4); ctx.fillText('N', 0, -r - 4);
  ctx.restore();
}
