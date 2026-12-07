/* ===== Mecánicas inspiradas en otras apps ===== */
/* Tipos nuevos (Campfire: culturas, religiones, magia; Kanka: misiones) */
Object.assign(TYPES, {
  cultura:  {label: 'Culturas', one: 'Cultura', color: '#ffa24c', glyph: 'M7 10a3 3 0 106 0 3 3 0 00-6 0M3 20c0-3 3-5 7-5s7 2 7 5M16 7.5a2.5 2.5 0 110 5M18 15c2 .5 3 2 3 4'},
  religion: {label: 'Religiones', one: 'Religión', color: '#f3d9ff', glyph: 'M4 21h16M6 21V11M18 21V11M10 21v-5h4v5M12 3l8 6H4z'},
  magia:    {label: 'Magia', one: 'Sistema de magia', color: '#5cf2ff', glyph: 'M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM19 15l1 2 2 1-2 1-1 2-1-2-2-1 2-1z'},
  mision:   {label: 'Misiones y tramas', one: 'Misión', color: '#a8f06a', glyph: 'M5 4h11l3 3v13H5zM9 12l2 2 4-4'}
});
{ const n = TYPES.nota; delete TYPES.nota; TYPES.nota = n; }

/* Plantillas con preguntas guía (World Anvil / Campfire) */
const TEMPLATES = {
  personaje: {fields: ['Edad', 'Especie', 'Ocupación', 'Apariencia', 'Lealtad'], prompts: ['¿Qué quiere más que nada?', '¿Qué le da miedo?', '¿Qué secreto esconde?', '¿Cómo habla y se mueve?']},
  lugar: {fields: ['Región', 'Clima', 'Población', 'Gobierno'], prompts: ['¿Qué se ve, se oye y se huele al llegar?', '¿Quién manda y quién está en contra?', '¿Qué peligro o tesoro esconde?']},
  faccion: {fields: ['Líder', 'Sede', 'Miembros', 'Lema'], prompts: ['¿Qué persigue la facción?', '¿Con quién compite?', '¿Cómo se entra y cómo se sale?']},
  evento: {fields: ['Lugar', 'Bandos', 'Resultado'], prompts: ['¿Qué lo desencadenó?', '¿Quién ganó y quién perdió?', '¿Cómo se recuerda hoy?']},
  objeto: {fields: ['Material', 'Origen', 'Dueño actual', 'Rareza'], prompts: ['¿Quién lo creó y para qué?', '¿Qué poder o costo tiene?']},
  criatura: {fields: ['Hábitat', 'Tamaño', 'Dieta', 'Peligro'], prompts: ['¿Cómo caza o se defiende?', '¿Qué leyendas hay sobre ella?']},
  cultura: {fields: ['Idioma', 'Región', 'Valores', 'Gastronomía'], prompts: ['¿Cómo celebran y cómo despiden a sus muertos?', '¿Qué es tabú?', '¿Cómo ven a los extranjeros?']},
  religion: {fields: ['Deidades', 'Clero', 'Símbolo', 'Fieles'], prompts: ['¿Qué promete a sus fieles?', '¿Qué rituales practica?', '¿Quiénes son sus herejes?']},
  magia: {fields: ['Fuente', 'Costo', 'Límites', 'Quién puede usarla'], prompts: ['¿Qué pasa cuando sale mal?', '¿Cómo se aprende?', '¿Qué no puede hacer nunca?']},
  mision: {fields: ['Estado', 'Quién la encarga', 'Recompensa', 'Capítulo'], prompts: ['¿Cuál es el objetivo?', '¿Qué obstáculos hay?', '¿Qué cambia si fracasa?']},
  nota: {fields: [], prompts: []}
};
const QUEST_STATES = ['Pendiente', 'En curso', 'Completada', 'Fallida'];
const _newEntity = newEntity;
newEntity = function (type, name, extra = {}) {
  const t = TEMPLATES[type];
  if (t && !extra.fields) extra.fields = t.fields.map(k => ({k, v: k === 'Estado' ? 'Pendiente' : ''}));
  if (t && extra.body == null && t.prompts.length) extra.body = t.prompts.map(p => `<h3>${esc(p)}</h3><p><br></p>`).join('');
  return _newEntity(type, name, extra);
};

/* Generador de nombres (generadores de World Anvil / Azgaar) */
const NAME_STYLES = {
  'Élfico': {a: ['Ae', 'Ela', 'Ith', 'Lu', 'Syl', 'Thal', 'Ny', 'Ara', 'Fae', 'Il'], b: ['ri', 'lan', 'mi', 'the', 'rae', 'va', 'nel', 'si'], c: ['el', 'wen', 'dril', 'iel', 'oth', 'ara', 'ien', 'is']},
  'Enano': {a: ['Bal', 'Dur', 'Thor', 'Gim', 'Kaz', 'Brom', 'Har', 'Dw'], b: ['in', 'ga', 'ru', 'ok', 'um', 'ar'], c: ['dain', 'grim', 'rak', 'li', 'bur', 'dum', 'nar']},
  'Nórdico': {a: ['Bjor', 'Sig', 'Ulf', 'Ra', 'Hal', 'Ey', 'Thy', 'Asv'], b: ['n', 'ga', 'ri', 'ol', 'va', 'st'], c: ['rid', 'mund', 'ald', 'hild', 'ar', 'ra', 'ulf']},
  'Latino': {a: ['Val', 'Cor', 'Aure', 'Mar', 'Luc', 'Oct', 'Ser', 'Flav'], b: ['e', 'i', 'ia', 'en', 'el', 'on'], c: ['ius', 'ia', 'ano', 'ina', 'ora', 'ens']},
  'Oriental': {a: ['Ka', 'Ri', 'Shi', 'Mei', 'Ta', 'Hi', 'Yu', 'Ren'], b: ['ze', 'mi', 'ko', 'ra', 'ji', 'n'], c: ['ru', 'ka', 'shi', 'ne', 'to', 'mo']},
  'Oscuro': {a: ['Mor', 'Vex', 'Zar', 'Dra', 'Mal', 'Xyr', 'Nok', 'Gor'], b: ['ath', 'ul', 'ag', 'ex', 'or'], c: ['oth', 'gul', 'rax', 'ith', 'mor', 'ezz']},
  'Lugar': {a: ['Puerto ', 'Valle ', 'Monte ', 'Bahía ', 'Torre ', 'Paso ', 'Lago '], b: [''], c: ['Ceniza', 'del Alba', 'Sombrío', 'de Hierro', 'Lunar', 'de los Ecos', 'Brumoso', 'Dorado', 'de Sal']}
};
let nameStyle = 'Élfico';
function genName(style = nameStyle) {
  const s = NAME_STYLES[style], p = a => a[Math.floor(Math.random() * a.length)];
  if (style === 'Lugar') return p(s.a) + p(s.c);
  const n = p(s.a) + (Math.random() < .6 ? p(s.b) : '') + p(s.c);
  return n.charAt(0).toUpperCase() + n.slice(1).toLowerCase();
}
const diceHTML = () => `<div style="display:flex;gap:6px;align-items:center;margin-top:8px;flex-wrap:wrap"><button type="button" class="btn" data-dice><svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1" fill="currentColor"/><circle cx="15" cy="15" r="1" fill="currentColor"/><circle cx="15" cy="9" r="1" fill="currentColor"/><circle cx="9" cy="15" r="1" fill="currentColor"/></svg>Nombre al azar</button><select class="inp" data-dstyle style="width:auto">${Object.keys(NAME_STYLES).map(k => `<option ${k === nameStyle ? 'selected' : ''}>${k}</option>`).join('')}</select></div>`;
document.addEventListener('click', e => {
  if (!e.target.closest('[data-dice]')) return;
  const form = e.target.closest('form'); const st = form.querySelector('[data-dstyle]'); nameStyle = st.value;
  const inp = form.querySelector('input[name=name]'); if (inp) { inp.value = genName(); inp.focus(); }
});
async function newEntityDlg(type) {
  const fields = [{k: 'name', label: 'Nombre'}];
  if (!type) fields.push({k: 'type', label: 'Tipo', type: 'select', value: 'personaje', options: Object.entries(TYPES).map(([a, b]) => [a, b.one])});
  const r = await ask({title: type ? 'Nuevo: ' + TYPES[type].one : 'Nueva ficha', fields, ok: 'Crear', extra: diceHTML()});
  if (r?.name.trim()) { const e = newEntity(type || r.type, r.name.trim()); openEntity(e.id); return e; }
}

/* Autoenlace de nombres (LegendKeeper auto-link) */
function autoLink(root, selfId) {
  const list = ents().filter(e => e.id !== selfId && e.name.length >= 3).sort((a, b) => b.name.length - a.name.length);
  const linked = new Set($$('a.mention', root).map(a => a.dataset.id)); let count = 0;
  for (const e of list) {
    if (linked.has(e.id)) continue;
    const re = new RegExp('(^|[^\\p{L}\\p{N}])(' + e.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![\\p{L}\\p{N}])', 'u');
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {acceptNode: n => n.parentElement.closest('a.mention,.secret-h') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT});
    let node;
    while ((node = walker.nextNode())) {
      const m = re.exec(node.data); if (!m) continue;
      const start = m.index + m[1].length, r = document.createRange(); r.setStart(node, start); r.setEnd(node, start + m[2].length);
      const a = document.createElement('a'); a.className = 'mention'; a.dataset.id = e.id; a.contentEditable = 'false'; a.textContent = m[2];
      r.deleteContents(); r.insertNode(a); linked.add(e.id); count++; break;
    }
  }
  return count;
}

/* Secretos y spoilers (World Anvil secrets) */
function toggleSecret(editor) {
  const sel = getSelection(); if (!sel.rangeCount) return false;
  const r = sel.getRangeAt(0); if (!editor.contains(r.commonAncestorContainer)) return false;
  const inside = (r.commonAncestorContainer.nodeType === 1 ? r.commonAncestorContainer : r.commonAncestorContainer.parentElement).closest('.secret');
  if (inside) { inside.replaceWith(...inside.childNodes); return true; }
  if (r.collapsed) { toast('Seleccioná el texto que querés marcar como secreto.'); return false; }
  const span = document.createElement('span'); span.className = 'secret'; span.title = 'Secreto: solo vos lo ves al pasar el mouse';
  span.append(r.extractContents()); r.insertNode(span); sel.removeAllRanges(); return true;
}
document.addEventListener('click', e => { const s = e.target.closest('.secret'); if (s && (s.closest('.reader') || matchMedia('(pointer:coarse)').matches)) s.classList.toggle('open'); });

/* Calendario propio (Campfire / Kanka) */
const DEFAULT_CAL = {months: [['Hielo', 30], ['Deshielo', 30], ['Siembra', 30], ['Flor', 30], ['Sol Alto', 30], ['Cosecha', 30], ['Bruma', 30], ['Ceniza', 30], ['Marea', 30], ['Sombra', 30], ['Escarcha', 30], ['Vigilia', 30]], week: ['Lunadía', 'Fuegodía', 'Aguadía', 'Vientodía', 'Tierradía', 'Estrelladía']};
function calDef() { return S.meta.cal || DEFAULT_CAL; }
function fmtWhen(w, withEnd = true) {
  if (!w) return '';
  const c = calDef(), era = S.meta.calendar || '';
  const one = (y, m, d) => (m ? `${d ? d + ' de ' : ''}${c.months[m - 1]?.[0] || 'mes ' + m}, ` : '') + `${y} ${era}`.trim();
  return one(w.start, w.month, w.day) + (withEnd && w.end != null ? ' – ' + `${w.end} ${era}`.trim() : '');
}
function yearPos(w) {
  const c = calDef(); if (!w.month) return w.start;
  const total = c.months.reduce((s, m) => s + m[1], 0) || 1; let before = 0;
  for (let i = 0; i < w.month - 1; i++) before += c.months[i]?.[1] || 0;
  return w.start + (before + (w.day ? w.day - 1 : 0)) / total;
}
async function calendarDlg() {
  const c = calDef();
  const r = await ask({title: 'Calendario del mundo', text: 'Un mes por línea, con sus días. Así se muestran las fechas en la línea de tiempo y las fichas.', fields: [
    {k: 'era', label: 'Sigla de la era', value: S.meta.calendar || ''},
    {k: 'months', label: 'Meses (nombre, días)', type: 'textarea', value: c.months.map(m => m[0] + ', ' + m[1]).join('\n')},
    {k: 'week', label: 'Días de la semana (separados por coma)', value: c.week.join(', ')}], ok: 'Guardar'});
  if (!r) return false;
  const months = r.months.split('\n').map(l => l.split(',')).filter(p => p[0].trim()).map(([n, d]) => [n.trim(), clamp(parseInt(d) || 30, 1, 400)]);
  S.meta.cal = {months: months.length ? months : DEFAULT_CAL.months, week: r.week.split(',').map(s => s.trim()).filter(Boolean)};
  S.meta.calendar = r.era.trim(); commit({side: false}); return true;
}
