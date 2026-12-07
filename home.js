/* ===== Libro: portada 3D, diseñador y resumen ===== */
const EMBLEMS = {
  luna: '<circle cx="50" cy="50" r="26" fill="currentColor"/><circle cx="62" cy="42" r="24" fill="var(--c1)"/>',
  sol: '<circle cx="50" cy="50" r="16" fill="currentColor"/>' + Array.from({length: 12}, (_, i) => `<rect x="48" y="14" width="4" height="14" rx="2" fill="currentColor" transform="rotate(${i * 30} 50 50)"/>`).join(''),
  faro: '<path d="M42 82l4-46h8l4 46z" fill="currentColor"/><rect x="40" y="28" width="20" height="9" rx="2" fill="currentColor"/><path d="M50 22l-30-8v16zM50 22l30-8v16z" fill="currentColor" opacity=".45"/>',
  espada: '<path d="M50 10l5 50h-10z" fill="currentColor"/><rect x="34" y="60" width="32" height="5" rx="2" fill="currentColor"/><rect x="47" y="65" width="6" height="16" fill="currentColor"/><circle cx="50" cy="85" r="4" fill="currentColor"/>',
  dragon: '<path d="M20 70c10-30 30-46 58-48-8 8-12 14-12 22 8-2 14 0 18 6-12 0-20 6-26 16-6-6-14-6-22 0 2-8-2-12-16 4z" fill="currentColor"/>',
  ninguno: ''
};
const COVER_FONTS = {Alegreya: "'Alegreya',serif", Cinzel: "'Cinzel',serif", 'Uncial Antiqua': "'Uncial Antiqua',serif", 'IM Fell English': "'IM Fell English',serif", 'Nunito': "'Nunito',sans-serif"};
(function loadCoverFonts() { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Cinzel:wght@700&family=IM+Fell+English&family=Uncial+Antiqua&display=swap'; document.head.append(l); })();

function coverHTML(m, w = 260) {
  const c = m.cover; const font = COVER_FONTS[c.font] || COVER_FONTS.Alegreya;
  return `<div class="book" style="--w:${w}px;--c1:${esc(c.c1)};--c2:${esc(c.c2)};--ac:${esc(c.accent)}">
    <div class="b-front" style="${c.img ? `background-image:linear-gradient(180deg,#0000 35%,${esc(c.c2)}ee),url(${esc(c.img)})` : `background-image:linear-gradient(170deg,${esc(c.c1)}99,${esc(c.c2)}f2 75%),url(${esc('"' + artURL({type: 'lugar', name: m.title || 'x'}) + '"')})`}">
      ${!c.img ? `<svg class="b-emb" viewBox="0 0 100 100" style="color:${esc(c.accent)}">${EMBLEMS[c.emblem] || ''}</svg>` : ''}
      <div class="b-txt" style="font-family:${font}"><div class="b-title">${esc(m.title)}</div><div class="b-sub">${esc(m.subtitle)}</div><div class="b-auth">${esc(m.author)}</div></div>
    </div><div class="b-spine"></div><div class="b-pages"></div></div>`;
}

VIEWS.home = {
  render(el) {
    const m = S.meta;
    const words = Object.values(S.chapters).reduce((n, c) => n + (c.html.replace(/<[^>]+>/g, ' ').trim().split(/\s+/).filter(Boolean).length), 0);
    const chs = m.chapterOrder.map(id => S.chapters[id]).filter(Boolean);
    el.innerHTML = `<style>
      .v-home{overflow:auto;display:block;background:transparent}
      .h-wrap{max-width:1180px;margin:0 auto;padding:clamp(18px,3vw,40px);display:grid;grid-template-columns:minmax(0,360px) minmax(0,1fr);gap:clamp(20px,4vw,56px)}
      .h-stage{display:grid;place-items:center;padding:30px 0 10px;perspective:1400px;min-height:440px}
      .book{width:var(--w);aspect-ratio:2/3;position:relative;transform-style:preserve-3d;transform:rotateY(-24deg) rotateX(4deg);transition:transform .6s;filter:drop-shadow(30px 40px 30px #0007)}
      .book:hover{transform:rotateY(-8deg) rotateX(2deg)}
      .b-front{position:absolute;inset:0;border-radius:4px 12px 12px 4px;background:linear-gradient(160deg,var(--c1),var(--c2));background-size:cover;background-position:center;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end;padding:9% 10%;box-shadow:inset 6px 0 10px #0005,inset -1px 0 0 #fff3}
      .b-front::after{content:"";position:absolute;inset:4%;border:1.5px solid var(--ac);border-radius:6px;opacity:.55;pointer-events:none}
      .b-emb{position:absolute;left:22%;top:12%;width:56%}
      .b-txt{position:relative;color:#fff;text-shadow:0 2px 10px #0008}
      .b-title{font-size:calc(var(--w)*.12);line-height:1.02;font-weight:700;color:var(--ac);text-wrap:balance}
      .b-sub{font-size:calc(var(--w)*.055);margin-top:6px;opacity:.95}
      .b-auth{font-size:calc(var(--w)*.045);margin-top:14px;letter-spacing:.04em;opacity:.85}
      .b-spine{position:absolute;left:0;top:0;bottom:0;width:34px;background:linear-gradient(90deg,var(--c2),var(--c1));transform:rotateY(90deg) translateZ(-17px) translateX(-17px);transform-origin:left;border-radius:3px}
      .b-pages{position:absolute;right:-2px;top:3px;bottom:3px;width:30px;background:repeating-linear-gradient(90deg,#f3ead6 0 2px,#d9ccae 2px 3px);transform:rotateY(90deg) translateZ(calc(var(--w) - 16px)) translateX(-15px);transform-origin:left}
      .h-info h1{font:800 clamp(38px,4.6vw,60px)/1.02 var(--serif);margin:10px 0 4px;text-wrap:balance;text-shadow:0 4px 24px #0006}
      .h-info .sub{font:500 20px var(--serif);color:var(--mute);margin:0 0 18px}
      .dock{display:flex;gap:10px;flex-wrap:wrap;margin-top:18px;padding:12px;border-radius:22px;background:var(--glass2);backdrop-filter:var(--blur);-webkit-backdrop-filter:var(--blur);border:1px solid var(--gb);width:max-content;max-width:100%}
      .tool{border:0;background:none;display:flex;flex-direction:column;align-items:center;gap:6px;font-size:12px;font-weight:800;color:#e8eeff;width:62px;padding:2px 0}
      .tool .ic{width:50px;height:50px;border-radius:16px;display:grid;place-items:center;background:linear-gradient(145deg,var(--c),color-mix(in srgb,var(--c) 45%,#000));box-shadow:0 8px 20px color-mix(in srgb,var(--c) 40%,transparent),inset 0 1px 0 #fff7;transition:transform .18s}
      .tool:hover .ic{transform:translateY(-3px) scale(1.05)}
      .tool svg{width:26px;height:26px;fill:none;stroke:#fff;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
      .stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:18px 0}
      .stat{background:var(--glass);backdrop-filter:var(--blur);-webkit-backdrop-filter:var(--blur);border-color:var(--gb);border:1px solid var(--line);border-radius:14px;padding:12px 14px}
      .stat b{display:block;font:800 26px var(--serif);color:var(--gold)}
      .stat span{font-size:13px;color:var(--mute)}
      .h-row{display:flex;gap:8px;flex-wrap:wrap}
      .chlist{margin-top:22px;background:var(--glass);backdrop-filter:var(--blur);-webkit-backdrop-filter:var(--blur);border-color:var(--gb);border:1px solid var(--line);border-radius:16px;overflow:hidden}
      .chlist h2{font:800 18px var(--serif);margin:0;padding:14px 16px;border-bottom:1px solid var(--line);display:flex;align-items:center}
      .chi{display:flex;align-items:center;gap:12px;padding:11px 16px;border-bottom:1px solid var(--line);cursor:pointer}
      .chi:last-child{border:0}.chi:hover{background:#ffffff0a}
      .chi .num{font:800 15px var(--serif);color:var(--gold);width:28px}
      .chi small{margin-left:auto;color:var(--mute)}
      .designer{grid-column:1/-1;background:var(--glass);backdrop-filter:var(--blur);-webkit-backdrop-filter:var(--blur);border-color:var(--gb);border:1px solid var(--line);border-radius:18px;padding:18px 20px}
      .designer h2{font:800 20px var(--serif);margin:0 0 4px}
      .dz{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:4px 16px}
      .sw{display:flex;gap:8px;align-items:center}.sw input[type=color]{width:44px;height:36px;border:1px solid var(--line);border-radius:8px;background:none;padding:2px}
      .embs{display:flex;gap:6px;flex-wrap:wrap}.embs button{width:44px;height:44px;border-radius:10px;border:1px solid var(--line);background:var(--deep);color:var(--gold);padding:6px}
      .embs button.on{border-color:var(--gold);background:#ffcf5a22}
      .sample-note{font-size:13px;color:var(--mute);margin-top:6px}
      @media(max-width:820px){.h-wrap{grid-template-columns:1fr}.stats{grid-template-columns:repeat(2,minmax(0,1fr))}.h-stage{min-height:360px}}
      .reader{position:fixed;inset:0;background:#f6efe1;color:#2b2418;z-index:45;overflow:auto}
      .reader article{max-width:680px;margin:0 auto;padding:60px 24px 120px;font:19px/1.75 var(--serif)}
      .reader h2{font:800 34px/1.1 var(--serif);margin:60px 0 18px}
      .reader a.mention{color:#2340b8;border-color:#2340b8}
      .reader .close{position:fixed;top:14px;right:18px;background:#2b2418;color:#f6efe1;border:0}
    </style>
    <div class="h-wrap">
      <div class="h-stage" id="hStage">${coverHTML(m, 260)}</div>
      <div class="h-info">
        <div class="chip on" style="color:var(--gold)">Tu proyecto</div>
        <h1 contenteditable="true" id="hTitle" spellcheck="false">${esc(m.title)}</h1>
        <p class="sub" contenteditable="true" id="hSub" spellcheck="false">${esc(m.subtitle || 'Agregá un subtítulo')}</p>
        <div class="h-row"><button class="btn pri" id="hWrite"><svg viewBox="0 0 24 24"><path d="M4 20l4-1 11-11-3-3L5 16z"/></svg>Seguir escribiendo</button><button class="btn" id="hRead"><svg viewBox="0 0 24 24"><path d="M3 5h7a2 2 0 012 2v13a2 2 0 00-2-2H3zM21 5h-7a2 2 0 00-2 2v13a2 2 0 012-2h7z"/></svg>Leer el libro</button></div>
        <div class="dock">${[['newent', 'Ficha', '#c08bff', 'wiki'], ['map', 'Mapa', '#2ec4b6', 'map'], ['board', 'Lienzo', '#5ce3b4', 'board'], ['timeline', 'Tiempo', '#ffcf5a', 'timeline'], ['graph', 'Grafo', '#4d9bff', 'graph'], ['tree', 'Árbol', '#ff7ad9', 'tree'], ['plot', 'Tramas', '#ff9f6e', 'plot']].map(([k, l, c, v]) => `<button class="tool" data-go="${k}" style="--c:${c}"><span class="ic"><svg viewBox="0 0 24 24">${$(`#rail [data-view="${v}"] svg`).innerHTML}</svg></span>${l}</button>`).join('')}</div>
        <div class="stats">
          <div class="stat"><b>${words.toLocaleString('es-AR')}</b><span>palabras</span></div>
          <div class="stat"><b>${chs.length}</b><span>capítulos</span></div>
          <div class="stat"><b>${ents().length}</b><span>fichas del mundo</span></div>
          <div class="stat"><b>${m.rels.length}</b><span>conexiones</span></div>
        </div>
        <div class="chlist"><h2>Capítulos<span class="sp" style="flex:1"></span><button class="btn" id="hNewCh">+ Capítulo</button></h2>
          ${chs.map((c, i) => `<div class="chi" data-ch="${c.id}"><span class="num">${i + 1}</span><span>${esc(c.title)}</span><small>${c.html.replace(/<[^>]+>/g, ' ').trim().split(/\s+/).filter(Boolean).length} palabras</small></div>`).join('') || '<div class="chi" style="color:var(--mute)">Todavía no hay capítulos.</div>'}
        </div>
        ${m.sample ? '<p class="sample-note">Este es un mundo de ejemplo para que veas todo funcionando. Podés empezar uno vacío desde «Datos».</p>' : ''}
      </div>
      <section class="designer">
        <h2>Diseñador de portada</h2>
        <div class="dz">
          <div><label class="f" for="cAuthor">Autor</label><input class="inp" id="cAuthor" value="${esc(m.author)}"></div>
          <div><label class="f">Colores</label><div class="sw"><input type="color" id="cC1" value="${esc(m.cover.c1)}" aria-label="Color principal"><input type="color" id="cC2" value="${esc(m.cover.c2)}" aria-label="Color de fondo"><input type="color" id="cAc" value="${esc(m.cover.accent)}" aria-label="Color del título"></div></div>
          <div><label class="f" for="cFont">Tipografía</label><select class="inp" id="cFont">${Object.keys(COVER_FONTS).map(f => `<option ${f === m.cover.font ? 'selected' : ''}>${f}</option>`).join('')}</select></div>
          <div><label class="f">Imagen de portada</label><div class="h-row"><button class="btn" id="cImg">Subir imagen</button>${m.cover.img ? '<button class="btn ghost" id="cImgX">Quitar</button>' : ''}</div></div>
          <div style="grid-column:1/-1"><label class="f">Emblema</label><div class="embs">${Object.keys(EMBLEMS).map(k => `<button data-emb="${k}" class="${k === m.cover.emblem ? 'on' : ''}" title="${k}" aria-label="Emblema ${k}"><svg viewBox="0 0 100 100" style="--c1:#0b1a4d">${EMBLEMS[k] || '<path d="M20 20l60 60" stroke="currentColor" stroke-width="6"/>'}</svg></button>`).join('')}</div></div>
        </div>
      </section>
    </div>`;
    const redrawCover = () => { $('#hStage', el).innerHTML = coverHTML(S.meta, 260); };
    const t = $('#hTitle', el), sub = $('#hSub', el);
    t.addEventListener('input', () => { m.title = t.textContent.trim() || 'Sin título'; redrawCover(); commit({side: false}); $('#projName').textContent = m.title; });
    sub.addEventListener('input', () => { m.subtitle = sub.textContent.trim(); redrawCover(); commit({side: false}); });
    [t, sub].forEach(x => x.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); x.blur(); } }));
    $('#cAuthor', el).addEventListener('input', e => { m.author = e.target.value; redrawCover(); commit({side: false}); });
    [['cC1', 'c1'], ['cC2', 'c2'], ['cAc', 'accent']].forEach(([id, k]) => $('#' + id, el).addEventListener('input', e => { m.cover[k] = e.target.value; redrawCover(); commit({side: false}); }));
    $('#cFont', el).addEventListener('change', e => { m.cover.font = e.target.value; redrawCover(); commit({side: false}); });
    $('.embs', el).addEventListener('click', e => { const b = e.target.closest('[data-emb]'); if (!b) return; m.cover.emblem = b.dataset.emb; m.cover.img = ''; commit(); rerender(); });
    $('#cImg', el).onclick = () => pickImage(src => { m.cover.img = src; commit(); rerender(); }, 900, 200000);
    $('#cImgX', el)?.addEventListener('click', () => { m.cover.img = ''; commit(); rerender(); });
    $('#hWrite', el).onclick = () => go('write', {chapter: UI.chapter || m.chapterOrder[0]});
    $('.dock', el).onclick = async e => {
      const k = e.target.closest('[data-go]')?.dataset.go; if (!k) return;
      if (k !== 'newent') return go(k);
      newEntityDlg();
    };
    $('#hNewCh', el).onclick = () => { const c = newChapter(); go('write', {chapter: c.id}); };
    $('.chlist', el).addEventListener('click', e => { const c = e.target.closest('[data-ch]'); if (c) go('write', {chapter: c.dataset.ch}); });
    $('#hRead', el).onclick = () => {
      const r = document.createElement('div'); r.className = 'reader';
      r.innerHTML = `<button class="btn close">Cerrar</button><article><h1 style="font:800 48px/1.05 var(--serif);text-align:center;margin:40px 0 6px">${esc(m.title)}</h1><p style="text-align:center;font-style:italic">${esc(m.subtitle)}</p>${chs.map(c => `<section>${/<h2/i.test(c.html) ? '' : `<h2>${esc(c.title)}</h2>`}${c.html}</section>`).join('')}</article>`;
      el.append(r); $('.close', r).onclick = () => r.remove();
      r.addEventListener('click', e => { const a = e.target.closest('a.mention'); if (a) { r.remove(); openEntity(a.dataset.id); } });
    };
  }
};
