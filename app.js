/* ===== Arranque, temas y menú de datos ===== */
const THEMES = {
  azul: {name: 'Azul real', sky1: '#6cb8ff', sky2: '#2f63e6', deep: '#0b1a4d', bg2: '#0e2268', bg: '#132a72', hi: '#2a55d8', panel: '#1b3590', panel2: '#22409f'},
  carmesi: {name: 'Carmesí', sky1: '#ff7a5c', sky2: '#a3182b', deep: '#1f0508', bg2: '#2e080d', bg: '#3f0b12', hi: '#8c1a26', panel: '#521019', panel2: '#66141f'},
  noche: {name: 'Noche', sky1: '#4a5aa8', sky2: '#1a2040', deep: '#07080d', bg2: '#0d0f17', bg: '#141722', hi: '#2a3150', panel: '#1a1e2c', panel2: '#232940'},
  bosque: {name: 'Bosque', sky1: '#8fdcb0', sky2: '#236e44', deep: '#06190f', bg2: '#0a2416', bg: '#10301e', hi: '#1f6b3d', panel: '#153d26', panel2: '#1c4d30'}
};
function applyTheme(k) {
  const t = THEMES[k] || THEMES.azul, r = document.documentElement.style;
  for (const v of ['deep', 'bg2', 'bg', 'hi', 'panel', 'panel2']) r.setProperty('--' + v, t[v]);
  applySky(THEMES[k] ? k : 'azul');
}
const DL = {downloads: null, desktop: null, pwaPrompt: null};
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); DL.pwaPrompt = e; });
if (IS_PWA && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
function saveFile(name, text) {
  if (DL.downloads) return DL.downloads.save({filename: name, data: text});
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], {type: 'application/json'})); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

async function dataMenu() {
  const inst = DL.desktop && await DL.desktop.install?.state?.().catch(() => null);
  const extra = `<label class="f">Tema de color</label><div class="seg" style="flex-wrap:wrap">${Object.entries(THEMES).map(([k, t]) => `<button type="button" data-th="${k}" class="${(S.meta.theme || 'azul') === k ? 'on' : ''}">${t.name}</button>`).join('')}</div>
    <label class="f">Copia de seguridad</label><div style="display:flex;gap:6px;flex-wrap:wrap">
      ${DL.downloads || IS_PWA ? '<button type="button" class="btn" data-d="export">Descargar copia (.json)</button>' : ''}<button type="button" class="btn" data-d="copy">Copiar datos</button><button type="button" class="btn" data-d="import">Importar copia</button></div>
    <label class="f">Proyecto</label><div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn" data-d="empty">Empezar un mundo vacío</button><button type="button" class="btn ghost" data-d="sample">Cargar el mundo de ejemplo</button></div>
    ${DL.pwaPrompt ? '<label class="f">App para el celular</label><button type="button" class="btn pri" data-d="pwa">Instalar en este dispositivo</button>' : ''}
    ${inst === 'available' ? '<label class="f">App de escritorio</label><button type="button" class="btn pri" data-d="install">Instalar como app</button>' : inst === 'installed' ? '<label class="f">App de escritorio</label><button type="button" class="btn" data-d="openapp">Abrir la app instalada</button>' : ''}
    <p style="font-size:13px;margin-top:14px">${Store.mode === 'db' ? 'Todo se guarda solo en tu cuenta de Claude y es privado: solo vos lo ves.' : Store.mode === 'idb' ? 'Todo se guarda en este dispositivo y funciona sin internet. Descargá copias de vez en cuando por las dudas.' : 'Ahora se guarda en este navegador. Descargá copias seguido.'}</p>`;
  const p = ask({title: 'Datos y ajustes', fields: [], ok: 'Listo', cancel: '', extra});
  const root = $('#modalRoot');
  $('.modal', root).addEventListener('click', async e => {
    const th = e.target.closest('[data-th]');
    if (th) { S.meta.theme = th.dataset.th; applyTheme(th.dataset.th); $$('[data-th]', root).forEach(b => b.classList.toggle('on', b === th)); commit({side: false}); return; }
    const d = e.target.closest('[data-d]')?.dataset.d; if (!d) return;
    const json = JSON.stringify(S);
    if (d === 'export') {
      try { await saveFile((S.meta.title || 'mundo').replace(/[^\p{L}\p{N} _-]/gu, '').trim() + ' - copia.json', json); toast('Copia descargada'); }
      catch (err) { toast('No se pudo descargar. Probá con «Copiar datos».'); }
    }
    if (d === 'copy') { try { await navigator.clipboard.writeText(json); toast('Datos copiados. Pegalos en un archivo .json para guardarlos.'); } catch (err) { toast('No se pudo copiar.'); } }
    if (d === 'import') {
      const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json';
      i.onchange = async () => {
        try { const o = JSON.parse(await i.files[0].text()); if (!o.meta || !o.ents) throw 0; root.innerHTML = ''; if (await confirmDlg('¿Reemplazar el mundo actual?', `Se carga «${o.meta.title}». Lo que tenés ahora se reemplaza.`, 'Reemplazar')) loadWorld(o); }
        catch (err) { toast('Ese archivo no es una copia válida.'); }
      };
      i.click();
    }
    if (d === 'empty' || d === 'sample') {
      root.innerHTML = '';
      if (await confirmDlg(d === 'empty' ? '¿Empezar un mundo vacío?' : '¿Cargar el ejemplo?', 'Se reemplaza todo lo que tenés ahora. Si querés conservarlo, descargá una copia antes.', 'Reemplazar')) loadWorld(d === 'empty' ? emptyWorld() : seedWorld());
    }
    if (d === 'pwa') { DL.pwaPrompt.prompt(); const c = await DL.pwaPrompt.userChoice.catch(() => null); if (c?.outcome === 'accepted') toast('¡Instalada! Buscala en tu pantalla de inicio.'); DL.pwaPrompt = null; }
    if (d === 'install') { try { await DL.desktop.install.request(); } catch (err) { toast('No se pudo instalar desde acá.'); } }
    if (d === 'openapp') DL.desktop.install.open?.();
  });
  await p;
}
function loadWorld(o) {
  for (const k in MapRT) delete MapRT[k];
  S = o; normalize(); UI.sel = UI.chapter = UI.map = UI.board = null; mapUI.st = {}; tlUI.st = null; treeUI.st = null; graphUI.st = null;
  applyTheme(S.meta.theme); commit(); go('home');
}
function normalize() {
  const m = S.meta;
  m.rels ||= []; m.eras ||= []; m.graphPos ||= {}; m.chapterOrder ||= []; m.mapOrder ||= []; m.boardOrder ||= []; m.cover ||= emptyWorld().meta.cover;
  S.ents ||= {}; S.chapters ||= {}; S.maps ||= {}; S.boards ||= {};
  m.chapterOrder = m.chapterOrder.filter(id => S.chapters[id]); for (const id in S.chapters) if (!m.chapterOrder.includes(id)) m.chapterOrder.push(id);
  m.mapOrder = m.mapOrder.filter(id => S.maps[id]); for (const id in S.maps) if (!m.mapOrder.includes(id)) m.mapOrder.push(id);
  m.boardOrder = m.boardOrder.filter(id => S.boards[id]); for (const id in S.boards) if (!m.boardOrder.includes(id)) m.boardOrder.push(id);
}

{
  bindSide(); bindTabs();
  $('#rail').addEventListener('click', e => { const b = e.target.closest('[data-view]'); if (b) go(b.dataset.view, b.dataset.view === 'wiki' && UI.view === 'wiki' ? {sel: null} : {}); });
  $('#btnSearch').onclick = openPalette;
  $('#btnData').onclick = dataMenu;
  $('#projName').onclick = () => { if (innerWidth <= 900) document.getElementById('app').classList.toggle('side-open'); };
  $('#btnMenu').onclick = () => document.getElementById('app').classList.toggle('side-open');
  $('#scrim').onclick = () => document.getElementById('app').classList.remove('side-open');
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openPalette(); }
  });
  window.addEventListener('hashchange', () => { const v = location.hash.slice(1); if (S && VIEWS[v] && v !== UI.view) go(v); });
  (async () => {
    const data = await Store.init();
    S = data || seedWorld(); normalize(); applyTheme(S.meta.theme);
    setSaveState(Store.mode === 'db' ? 'Guardado en tu cuenta' : Store.mode === 'idb' ? 'Guardado en este dispositivo' : 'Guardado en este navegador');
    if (!data) Store.flush();
    const v = location.hash.slice(1);
    go(VIEWS[v] ? v : 'home');
    try { DL.downloads = await Promise.race([window.claude?.use?.('downloads'), new Promise(r => setTimeout(() => r(null), 8000))]); } catch (e) {}
    try { DL.desktop = await Promise.race([window.claude?.use?.('desktop'), new Promise(r => setTimeout(() => r(null), 8000))]); } catch (e) {}
  })();
}
