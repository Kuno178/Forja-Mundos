/* Mundo de ejemplo: se crea solo la primera vez */
function seedWorld() {
  const s = {meta: {title: 'Las Islas de Velmara', subtitle: 'Crónica de la Marea', author: 'Tu nombre', calendar: 'DA',
    cover: {c1: '#1f4fd1', c2: '#0c1b52', accent: '#ffcf5a', img: '', emblem: 'luna', font: 'Alegreya'},
    eras: [{id: 'er1', name: 'Era de la Fundación', start: 0, end: 400, color: '#5ce3b4'}, {id: 'er2', name: 'Era de la Marea', start: 400, end: 700, color: '#7cc4ff'}, {id: 'er3', name: 'Era de los Varn', start: 700, end: 760, color: '#ffcf5a'}],
    rels: [], graphPos: {}, treeRoot: null, chapterOrder: [], mapOrder: [], boardOrder: [], sample: true},
    ents: {}, chapters: {}, maps: {}, boards: {}};
  const E = {};
  const add = (key, type, name, summary, extra = {}) => { const id = 'x' + key; s.ents[id] = {id, type, name, summary, body: '', fields: [], img: '', created: Date.now(), ...extra}; E[key] = id; return id; };
  add('odo', 'personaje', 'Rey Odo Varn', 'Fundador de la dinastía Varn. Unificó las islas tras la Guerra de la Marea.', {fields: [{k: 'Nacimiento', v: '640 DA'}, {k: 'Muerte', v: '702 DA'}]});
  add('tomas', 'personaje', 'Rey Tomás Varn', 'Hijo de Odo. Murió en circunstancias que nadie quiere investigar.', {fields: [{k: 'Nacimiento', v: '671 DA'}, {k: 'Muerte', v: '720 DA'}]});
  add('ilsa', 'personaje', 'Reina Ilsa Varn', 'Viuda de Tomás, gobierna Puerto Alba con mano firme y pocos aliados.', {fields: [{k: 'Edad', v: '52'}, {k: 'Título', v: 'Reina regente'}]});
  add('aren', 'personaje', 'Princesa Aren Varn', 'Heredera al trono. Cartógrafa, terca, duerme poco.', {fields: [{k: 'Edad', v: '24'}, {k: 'Arma', v: 'Compás de bronce'}]});
  add('dario', 'personaje', 'Príncipe Darío Varn', 'Hermano menor de Aren. Encantador en la corte, peligroso fuera de ella.');
  add('kael', 'personaje', 'Kael Ombra', 'Espía de la Hermandad de la Marea. Le debe la vida a Aren.');
  add('sefa', 'personaje', 'Maestra Sefa Lun', 'Erudita exiliada que estudia la bruma de la Isla Brumosa.');
  add('mira', 'personaje', 'Mira Varn', 'Hija de Aren y Kael. Nacida durante el Eclipse Rojo.');
  add('puerto', 'lugar', 'Puerto Alba', 'Capital del reino, construida sobre los arrecifes del este.', {fields: [{k: 'Población', v: '40.000'}, {k: 'Clima', v: 'Templado y ventoso'}]});
  add('bosque', 'lugar', 'Bosque de Mirth', 'Selva antigua donde los árboles susurran nombres.');
  add('picos', 'lugar', 'Picos de Ceniza', 'Cordillera volcánica del norte, siempre nevada en la cima.');
  add('bruma', 'lugar', 'Isla Brumosa', 'Isla cubierta por una niebla que no se disipa nunca.');
  add('casa', 'faccion', 'Casa Varn', 'La familia real de Velmara.');
  add('herm', 'faccion', 'Hermandad de la Marea', 'Gremio de contrabandistas y espías que controla los puertos menores.');
  add('corona', 'objeto', 'La Corona de Sal', 'Corona cristalizada del mar. Dicen que elige a quien la porta.');
  add('serp', 'criatura', 'Serpiente de bruma', 'Criatura que solo se ve de reojo, cerca de la Isla Brumosa.');
  add('fund', 'evento', 'Fundación de Puerto Alba', 'Los primeros colonos levantan el faro sobre el arrecife.', {when: {start: 0, end: null}});
  add('guerra', 'evento', 'Guerra de la Marea', 'Siete años de guerra entre las islas por el control de las rutas.', {when: {start: 412, end: 419}});
  add('union', 'evento', 'Unificación de las islas', 'Odo Varn se corona con la Corona de Sal.', {when: {start: 700, end: null}});
  add('muerte', 'evento', 'Muerte del Rey Tomás', 'El rey aparece ahogado en su propio puerto.', {when: {start: 720, end: null}});
  add('coron', 'evento', 'Regencia de Ilsa', 'Ilsa asume la regencia hasta que Aren cumpla la mayoría.', {when: {start: 721, end: 742}});
  add('eclipse', 'evento', 'El Eclipse Rojo', 'Durante tres días el sol se vuelve rojo sobre Velmara.', {when: {start: 745, end: null}});
  add('nota1', 'nota', 'Ideas sueltas', '¿Quién mató a Tomás? Pistas a sembrar en los primeros capítulos.');
  for (const e of Object.values(s.ents)) if (e.type === 'evento') e.lane = ['guerra', 'fund'].includes(Object.keys(E).find(k => E[k] === e.id)) ? 'Historia antigua' : 'Corte de Velmara';
  const R = (a, b, label) => s.meta.rels.push({id: 'r' + s.meta.rels.length, a: E[a], b: E[b], label});
  R('odo', 'tomas', 'padre/madre de'); R('tomas', 'ilsa', 'pareja de'); R('tomas', 'aren', 'padre/madre de'); R('tomas', 'dario', 'padre/madre de');
  R('ilsa', 'aren', 'padre/madre de'); R('ilsa', 'dario', 'padre/madre de'); R('aren', 'kael', 'pareja de'); R('aren', 'mira', 'padre/madre de'); R('kael', 'mira', 'padre/madre de');
  R('aren', 'dario', 'hermano/a de'); R('kael', 'herm', 'miembro de'); R('ilsa', 'puerto', 'gobierna'); R('sefa', 'bruma', 'vive en'); R('sefa', 'aren', 'mentor de');
  R('odo', 'casa', 'lidera'); R('ilsa', 'casa', 'miembro de'); R('aren', 'casa', 'miembro de'); R('dario', 'herm', 'enemigo de'); R('ilsa', 'corona', 'posee');
  R('serp', 'bruma', 'vive en'); R('dario', 'aren', 'rival de'); R('odo', 'union', 'lidera'); R('tomas', 'muerte', 'miembro de'); R('herm', 'guerra', 'miembro de');
  s.meta.treeRoot = E.odo;
  const m = id => `<a class="mention" data-id="${E[id]}" contenteditable="false">${s.ents[E[id]].name}</a>`;
  s.ents[E.aren].body = `<p>${m('aren')} creció entre mapas. Desde la torre más alta de ${m('puerto')} dibujaba las costas que su abuelo ${m('odo')} había conquistado.</p><p>Tras la muerte de su padre, su mentora ${m('sefa')} le enseñó a desconfiar de la corte, y de su hermano ${m('dario')}.</p>`;
  s.ents[E.puerto].body = `<p>Ciudad de piedra blanca levantada sobre el arrecife. El faro de la fundación todavía funciona. Allí se custodia ${m('corona')}.</p>`;
  const c1 = {id: 'c1', title: 'I. El puerto ahogado', updated: Date.now(), html: `<h2>El puerto ahogado</h2><p>La marea trajo el cuerpo del rey al amanecer. ${m('aren')} lo vio primero desde la torre, una mancha oscura entre los botes de pesca de ${m('puerto')}.</p><p>Nadie gritó. En Velmara la gente aprende pronto que el mar devuelve lo que quiere y cuando quiere. Bajó las escaleras de dos en dos, con el compás todavía en la mano.</p><p>En el muelle la esperaba ${m('kael')}, empapado, con la mirada de quien ya sabe demasiado.</p><p>—No fue un accidente —dijo antes de que ella pudiera preguntar.</p>`};
  const c2 = {id: 'c2', title: 'II. La isla sin sol', updated: Date.now(), html: `<h2>La isla sin sol</h2><p>La barca cruzó la bruma durante horas. ${m('sefa')} no había respondido ninguna de sus cartas, pero el faro de la ${m('bruma')} seguía encendido.</p><p>Algo se movió bajo el agua. Largo, pálido, imposible. Kael dejó de remar.</p>`};
  s.chapters.c1 = c1; s.chapters.c2 = c2; s.meta.chapterOrder = ['c1', 'c2'];
  s.maps.m1 = {id: 'm1', name: 'Velmara', seed: 7, w: 320, h: 200, hgt: '', bio: '', img: '', labels: [
    {id: 'l1', x: .52, y: .14, text: 'Picos de Ceniza', size: 18}, {id: 'l2', x: .2, y: .82, text: 'Mar de las Sirenas', size: 22, sea: true}, {id: 'l3', x: .86, y: .5, text: 'Golfo del Alba', size: 16, sea: true}],
    pins: [{id: 'p1', x: .66, y: .52, ent: E.puerto}, {id: 'p2', x: .38, y: .5, ent: E.bosque}, {id: 'p3', x: .5, y: .27, ent: E.picos}, {id: 'p4', x: .12, y: .3, ent: E.bruma}]};
  s.meta.mapOrder = ['m1'];
  s.boards.b1 = {id: 'b1', name: 'Lluvia de ideas', items: [
    {id: 'i1', kind: 'note', x: 60, y: 60, w: 220, h: 120, text: '¿Quién mató al rey Tomás?', color: '#ffcf5a'},
    {id: 'i2', kind: 'ent', x: 380, y: 30, w: 200, h: 90, ent: E.dario},
    {id: 'i3', kind: 'ent', x: 380, y: 170, w: 200, h: 90, ent: E.herm},
    {id: 'i4', kind: 'note', x: 680, y: 90, w: 220, h: 120, text: 'Pista: la corona aparece mojada la mañana del crimen', color: '#5ce3b4'},
    {id: 'i5', kind: 'note', x: 120, y: 300, w: 240, h: 110, text: 'Giro: Ilsa lo sabía desde el principio', color: '#ff9fc8'},
    {id: 'i6', kind: 'ent', x: 470, y: 330, w: 200, h: 90, ent: E.corona}],
    links: [{id: 'k1', a: 'i1', b: 'i2', label: 'sospechoso'}, {id: 'k2', a: 'i1', b: 'i3', label: 'sospechoso'}, {id: 'k3', a: 'i4', b: 'i6', label: ''}, {id: 'k4', a: 'i1', b: 'i5', label: 'giro'}],
    view: {x: 40, y: 40, z: 1}};
  s.meta.boardOrder = ['b1'];
  return s;
}
function emptyWorld() {
  return {meta: {title: 'Mi mundo', subtitle: '', author: '', calendar: 'DA', cover: {c1: '#1f4fd1', c2: '#0c1b52', accent: '#ffcf5a', img: '', emblem: 'luna', font: 'Alegreya'},
    eras: [], rels: [], graphPos: {}, treeRoot: null, chapterOrder: [], mapOrder: [], boardOrder: []}, ents: {}, chapters: {}, maps: {}, boards: {}};
}
