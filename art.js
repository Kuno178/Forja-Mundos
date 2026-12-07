/* ===== Arte procedural: fondo pintado + ilustraciones de fichas ===== */
function hashStr(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let s = seed || 1; return () => (s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909), ((s ^= s >>> 16) >>> 0) / 4294967296); }
function hsl(h, s, l, a = 1) { return `hsla(${Math.round(h)},${Math.round(s)}%,${Math.round(l)}%,${a})`; }
function hueOf(hex) { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (mx === mn) return 220; const d = mx - mn; let h = mx === r ? (g - b) / d % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return (h * 60 + 360) % 360; }

/* ---- fondo de cielo pintado ---- */
function paintSky(theme) {
  // Se pinta chico (el resultado es puro desenfoque) y el navegador lo agranda: 60x más rápido en celulares.
  const t = THEMES[theme] || THEMES.azul, W = 360, H = 225, K = W / 1600;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, t.sky1 || t.hi); g.addColorStop(.55, t.sky2 || t.panel); g.addColorStop(1, t.panel); x.fillStyle = g; x.fillRect(0, 0, W, H);
  const r = rng(hashStr(theme) + 7), hu = hueOf(t.sky2 || t.hi);
  x.filter = `blur(${Math.round(60 * K)}px)`;
  for (let i = 0; i < 9; i++) { x.fillStyle = hsl(hu + (r() - .5) * 60, 70, 60 + r() * 20, .35); x.beginPath(); x.ellipse(r() * W, r() * H * .7, (200 + r() * 300) * K, (80 + r() * 160) * K, 0, 0, 7); x.fill(); }
  x.filter = `blur(${Math.max(2, Math.round(26 * K))}px)`;
  for (let i = 0; i < 26; i++) { const cx = r() * W, cy = (80 + r() * 1000 * .55) * K, s = (40 + r() * 110) * K; x.fillStyle = `rgba(255,255,255,${.06 + r() * .12})`; for (let k = 0; k < 5; k++) { x.beginPath(); x.ellipse(cx + (k - 2) * s * .6, cy + Math.sin(k) * s * .15, s * (.6 + r() * .5), s * .35, 0, 0, 7); x.fill(); } }
  x.filter = 'none';
  for (let layer = 0; layer < 3; layer++) {
    x.fillStyle = hsl(hu + 10, 40, 30 - layer * 5, .16 + layer * .1); x.beginPath(); x.moveTo(0, H);
    const base = H * (.8 + layer * .07); for (let px = 0; px <= W; px += 9) x.lineTo(px, base - Math.abs(Math.sin(px / K * .004 + layer * 2 + r())) * (140 - layer * 30) * K - r() * 4);
    x.lineTo(W, H); x.fill();
  }
  return c.toDataURL('image/jpeg', .9);
}
function applySky(theme) {
  const key = 'forja-sky3-' + theme; let url = null;
  try { url = localStorage.getItem(key); } catch (e) {}
  const set = u => { document.body.style.backgroundImage = `url(${u})`; };
  if (url) return set(url);
  setTimeout(() => { try { url = paintSky(theme); set(url); localStorage.setItem(key, url); } catch (e) {} }, 30);
}

/* ---- ilustración de una ficha ---- */
const artCache = {};
function artURL(e) {
  const key = e.type + '|' + e.name + '|' + (e.color || '');
  if (artCache[key]) return artCache[key];
  const r = rng(hashStr(e.name + e.type)), base = hueOf(e.color || (TYPES[e.type] || TYPES.nota).color), hu = base + (r() - .5) * 50, hu2 = hu + 30 + r() * 60;
  const sky = `<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${hsl(hu2, 70, 70)}"/><stop offset=".6" stop-color="${hsl(hu, 65, 52)}"/><stop offset="1" stop-color="${hsl(hu - 20, 60, 28)}"/></linearGradient>`;
  const tex = `<filter id="p"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="${Math.floor(r() * 99)}"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .09 0"/><feComposite in2="SourceGraphic" operator="in"/><feBlend in="SourceGraphic" mode="overlay"/></filter><filter id="b"><feGaussianBlur stdDeviation="3"/></filter>`;
  const clouds = Array.from({length: 3}, () => { const cx = r() * 120, cy = 10 + r() * 40; return `<ellipse cx="${cx}" cy="${cy}" rx="${14 + r() * 18}" ry="${4 + r() * 5}" fill="#fff" opacity="${.25 + r() * .3}" filter="url(#b)"/>`; }).join('');
  let fg = '';
  const dark = hsl(hu - 20, 50, 14), mid = hsl(hu - 10, 45, 28);
  if (e.type === 'personaje') {
    const hair = Math.floor(r() * 4), skin = hsl(20 + r() * 20, 30 + r() * 30, 20 + r() * 15);
    fg = `<circle cx="${60 + (r() - .5) * 10}" cy="44" r="${30 + r() * 8}" fill="${hsl(hu2, 90, 85)}" opacity=".55" filter="url(#b)"/>
      <path d="M18 120c2-26 18-38 42-38s40 12 42 38z" fill="${dark}"/><path d="M22 120c3-22 17-33 38-33s35 11 38 33" fill="none" stroke="${hsl(hu2, 90, 75)}" stroke-width="1.5" opacity=".7"/>
      <rect x="53" y="66" width="14" height="18" rx="5" fill="${skin}"/><ellipse cx="60" cy="52" rx="16" ry="19" fill="${skin}"/>
      ${['<path d="M43 52c-2-18 8-26 17-26s20 6 17 26c-3-8-8-13-17-13s-14 5-17 13z"', '<path d="M42 56c-4-22 6-31 18-31s23 9 18 31c-1 16-4 24-6 28l-3-30c-3-6-15-6-18 0l-3 30c-3-4-6-12-6-28z"', '<path d="M44 50c0-15 7-22 16-22s16 7 16 22c-4-4-10-6-16-6s-12 2-16 6z"', '<path d="M40 60c-4-26 8-34 20-34s24 8 20 34l-4 40H44z"'][hair]} fill="${hsl(hu + 180 * r(), 30, 12 + r() * 30)}"/>`;
  } else if (e.type === 'lugar') {
    const sunx = 20 + r() * 80;
    fg = `<circle cx="${sunx}" cy="${28 + r() * 14}" r="${9 + r() * 6}" fill="${hsl(45, 100, 88)}"/><circle cx="${sunx}" cy="34" r="22" fill="${hsl(45, 100, 80)}" opacity=".35" filter="url(#b)"/>` +
      [0, 1, 2].map(l => { let d = `M0 120V${70 + l * 12}`; for (let x = 0; x <= 120; x += 12) d += `L${x} ${62 + l * 14 - r() * (26 - l * 6)}`; return `<path d="${d}L120 120z" fill="${hsl(hu - l * 10, 40 - l * 5, 45 - l * 12)}"/>`; }).join('') +
      Array.from({length: 6}, () => { const tx = r() * 120, ty = 98 + r() * 16; return `<path d="M${tx - 4} ${ty + 6}L${tx} ${ty - 8}L${tx + 4} ${ty + 6}z" fill="${dark}"/>`; }).join('');
  } else if (e.type === 'faccion') {
    fg = `<path d="M30 120V36h60v84" fill="${mid}" opacity=".35"/><path d="M38 22h44v58l-22 18-22-18z" fill="${hsl(hu, 70, 45)}" stroke="${hsl(45, 90, 75)}" stroke-width="3"/>
      <path d="M38 22h44v18H38z" fill="${hsl(hu2, 70, 60)}"/><circle cx="60" cy="58" r="10" fill="${hsl(45, 90, 75)}"/><path d="M60 46l3 8h8l-6 5 2 8-7-5-7 5 2-8-6-5h8z" fill="${hsl(hu, 70, 35)}"/>`;
  } else if (e.type === 'evento') {
    fg = Array.from({length: 12}, (_, i) => `<path d="M60 86L${60 + Math.cos(i * .52 - Math.PI) * 90} ${86 + Math.sin(i * .52 - Math.PI) * 90}" stroke="${hsl(45, 100, 85)}" stroke-width="${3 + r() * 4}" opacity=".25"/>`).join('') +
      `<circle cx="60" cy="86" r="22" fill="${hsl(40, 100, 75)}"/><path d="M0 86h120v34H0z" fill="${dark}"/><path d="M0 92q30-8 60 0t60 0v28H0z" fill="${mid}"/>`;
  } else if (e.type === 'objeto') {
    fg = `<circle cx="60" cy="62" r="34" fill="${hsl(hu2, 100, 80)}" opacity=".5" filter="url(#b)"/><path d="M60 30l20 22-20 40-20-40z" fill="${hsl(hu2, 80, 62)}"/><path d="M60 30l20 22H40z" fill="${hsl(hu2, 90, 80)}"/><path d="M60 52l20 0-20 40z" fill="${hsl(hu2, 70, 45)}"/>
      ${Array.from({length: 5}, () => { const sx = 15 + r() * 90, sy = 15 + r() * 90; return `<path d="M${sx} ${sy - 4}L${sx + 1} ${sy - 1}L${sx + 4} ${sy}L${sx + 1} ${sy + 1}L${sx} ${sy + 4}L${sx - 1} ${sy + 1}L${sx - 4} ${sy}L${sx - 1} ${sy - 1}z" fill="#fff" opacity=".8"/>`; }).join('')}`;
  } else if (e.type === 'criatura') {
    fg = `<path d="M-5 100C20 70 40 110 62 84s34-30 64-6v50H-5z" fill="${dark}"/><path d="M10 120c10-30 30-50 50-44 22 6 20 30 40 20" fill="none" stroke="${mid}" stroke-width="10" stroke-linecap="round"/>
      <ellipse cx="48" cy="60" rx="6" ry="3.4" fill="${hsl(55, 100, 70)}"/><ellipse cx="72" cy="60" rx="6" ry="3.4" fill="${hsl(55, 100, 70)}"/><circle cx="48" cy="60" r="1.6" fill="#000"/><circle cx="72" cy="60" r="1.6" fill="#000"/>`;
  } else if (e.type === 'cultura') {
    fg = `<path d="M0 104h120v16H0z" fill="${dark}"/>` + [[34, 1], [60, 1.18], [86, .95]].map(([x, s]) => `<g transform="translate(${x} 104) scale(${s})"><circle cy="-38" r="9" fill="${dark}"/><path d="M-15 0c0-18 6-27 15-27s15 9 15 27z" fill="${dark}"/></g>`).join('') +
      `<circle cx="60" cy="40" r="26" fill="${hsl(35, 100, 75)}" opacity=".45" filter="url(#b)"/><path d="M20 104q40-18 80 0" stroke="${hsl(hu2, 90, 75)}" stroke-width="2" fill="none" opacity=".7"/>`;
  } else if (e.type === 'religion') {
    fg = Array.from({length: 9}, (_, i) => `<path d="M60 30L${60 + Math.cos(-Math.PI + i * Math.PI / 8) * 80} ${30 + Math.sin(-Math.PI + i * Math.PI / 8) * 80}" stroke="#fff" stroke-width="3" opacity=".18"/>`).join('') +
      `<path d="M26 104h68v-8H26z" fill="${dark}"/><path d="M32 96V58h56v38" fill="${mid}"/>${[38, 50, 62, 74].map(x => `<rect x="${x}" y="60" width="6" height="36" fill="${hsl(hu2, 40, 80)}" opacity=".8"/>`).join('')}<path d="M26 58l34-22 34 22z" fill="${dark}"/><circle cx="60" cy="30" r="6" fill="${hsl(45, 100, 85)}"/><path d="M0 104h120v16H0z" fill="${dark}"/>`;
  } else if (e.type === 'magia') {
    fg = `<circle cx="60" cy="60" r="40" fill="${hsl(hu2, 100, 70)}" opacity=".35" filter="url(#b)"/>` + [0, 1, 2].map(i => `<path d="M60 60m-${14 + i * 12} 0a${14 + i * 12} ${14 + i * 12} 0 1 1 ${(14 + i * 12) * 2} 0" fill="none" stroke="${hsl(hu2 + i * 30, 100, 80)}" stroke-width="${3 - i * .6}" stroke-dasharray="${8 + i * 6} ${5 + i * 3}" transform="rotate(${i * 50} 60 60)"/>`).join('') +
      `<path d="M60 44l4 12 12 4-12 4-4 12-4-12-12-4 12-4z" fill="#fff"/>`;
  } else if (e.type === 'mision') {
    fg = `<rect x="26" y="26" width="68" height="70" rx="4" fill="#f3e6c4"/><rect x="20" y="20" width="80" height="10" rx="5" fill="#d9c08a"/><rect x="20" y="92" width="80" height="10" rx="5" fill="#d9c08a"/>` + [0, 1, 2, 3].map(i => `<path d="M36 ${42 + i * 10}h${36 + r() * 12}" stroke="#8a6b3e" stroke-width="2.5" stroke-linecap="round" opacity=".55"/>`).join('') + `<circle cx="80" cy="84" r="9" fill="${hsl(0, 70, 45)}"/>`;
  } else {
    fg = `<rect x="30" y="20" width="60" height="84" rx="6" fill="#f6efe1" transform="rotate(${(r() - .5) * 10} 60 60)"/>` + [0, 1, 2, 3, 4].map(i => `<path d="M40 ${38 + i * 12}h${30 + r() * 12}" stroke="${mid}" stroke-width="3" stroke-linecap="round" opacity=".6"/>`).join('');
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs>${sky}${tex}</defs><g filter="url(#p)"><rect width="120" height="120" fill="url(#s)"/>${clouds}${fg}</g></svg>`;
  return (artCache[key] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
}
const entImg = e => e.img || artURL(e);
