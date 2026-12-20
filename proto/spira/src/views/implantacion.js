import { esc, precio, m2, estado, plural } from '../format.js';
import { pasos, badgeEstado, aviso, cabeceraPaso } from '../ui.js';
import { leyenda } from '../components/masterplan.js';
import { leyendaEmplazamiento } from '../components/emplazamiento.js';
import { conjunto, edificioSpira } from '../components/edificio.js';
import { reemplazarQuery, url } from '../router.js';
import * as comparar from '../comparar.js';

// Filtros que viven en la URL (enlace compartible): tipo, fase, dorm, precioMax, disponibles, vista.
const FILTROS = ['tipo', 'fase', 'planta', 'dorm', 'precioMax', 'disponibles'];

// Con pocas tipologías se filtra por tipología; con muchas, por categoría (pisos, áticos…).
function opcionesTipo(m) {
  return m.tiposCompra().map((g) => ({ id: g.id, nombre: g.nombre }));
}

function cumple(m, f) {
  return (v) => {
    if (!m.publica(v)) return false;
    if (f.tipo && f.tipo !== 'todos') {
      const g = m.tipoCompra(f.tipo);
      if (g ? !g.tipologias.some((t) => t.id === v.tipologia) : (v.tipologia !== f.tipo && m.tipologia(v).categoria !== f.tipo)) return false;
    }
    if (f.planta && v.planta !== f.planta && !(m.tipologia(v).plantas || []).some((p) => p.id === f.planta)) return false;
    if (f.fase && v.zona !== f.fase) return false;
    if (f.dorm && (v.dormitorios ?? 0) < Number(f.dorm)) return false;
    if (f.precioMax && (v.precio ?? Infinity) > Number(f.precioMax)) return false;
    if (f.disponibles === '1' && v.estado !== 'disponible') return false;
    return true;
  };
}

const NOMBRES_FILTRO = { tipo: 'tipo', fase: 'fase', planta: 'planta', dorm: 'dormitorios', precioMax: 'precio máximo', disponibles: 'solo disponibles' };

// Estado vacío: propone quitar el filtro que más resultados recupera.
function sugerencia(m, f) {
  let mejor = null;
  for (const k of FILTROS) {
    if (!f[k]) continue;
    const sin = { ...f, [k]: '' };
    const n = m.viviendas.filter(cumple(m, sin)).length;
    if (n && (!mejor || n > mejor.n)) mejor = { k, n };
  }
  return mejor;
}

function precios(m) {
  const ps = m.viviendas.map((v) => v.precio).filter(Boolean);
  const min = Math.ceil(Math.min(...ps) / 50000) * 50000;
  const max = Math.ceil(Math.max(...ps) / 50000) * 50000;
  const out = [];
  for (let p = min; p <= max; p += 50000) out.push(p);
  return out;
}

// Web de Spira: el tipo de casa se elige con pestañas con foto, desde y casas libres (sin filtros).
function pestanasTipo(m, actual) {
  return `<nav class="tipo-tabs" aria-label="Tipo de ${m.esBloque ? 'vivienda' : 'casa'}"><ul>${m.tiposCompra().map((g) => `<li>
    <a class="tipo-tab${g.id === actual ? ' is-on' : ''}" href="${url(['implantacion'], { tipo: g.id })}"${g.id === actual ? ' aria-current="page"' : ''}>
      ${g.imagen ? `<span class="tipo-tab__img"><img src="${esc(g.imagen)}" alt="" loading="lazy"></span>` : ''}
      <span class="tipo-tab__txt"><strong>${esc(g.nombre)}</strong><span>desde ${precio(g.desde)} · ${g.disponibles ? plural(g.disponibles, 'libre', 'libres') : 'sin casas libres'}</span></span>
    </a></li>`).join('')}</ul></nav>`;
}

export function render({ m, query }) {
  const f = query;
  const vista = f.vista === 'lista' ? 'lista' : 'plano';
  const sel = (name, etiqueta, vacio, opciones) => `<label class="filter"><span class="filter__label">${etiqueta}</span>
    <select name="${name}" class="input input--s"><option value="">${vacio}</option>${opciones}</select></label>`;
  const g = m.conPasoTipo ? m.tipoCompra(f.tipo) : null;
  const todos = m.conPasoTipo ? 'todos' : '';
  return `${pasos('implantacion', { m, tipo: g?.id })}
  ${m.promo.webSpira ? cabeceraPaso({
    titulo: m.esBloque ? 'Elige tu vivienda' : 'Elige tu casa',
    meta: `${m.promo.nombre} · ${m.promo.ubicacion}`,
    lado: '<p class="step-head__count" id="impl-cuenta" aria-live="polite" hidden></p>',
  }) + (m.conPasoTipo ? pestanasTipo(m, f.tipo) : '') : cabeceraPaso({
    titulo: g ? `Elige tu ${g.singular.toLowerCase()}` : m.t.elige,
    meta: g ? `${g.nombre} de ${m.promo.nombre} · desde ${precio(g.desde)}` : `${m.promo.nombre} · ${m.promo.ubicacion}`,
    lado: '<p class="step-head__count" id="impl-cuenta" aria-live="polite"></p>',
  })}
  <form class="filter-bar" id="filtros" aria-label="Filtros"${m.promo.webSpira ? ' hidden' : ''}>
    <button type="button" class="btn btn--secondary btn--s filter-bar__toggle" data-accion="ver-filtros" aria-expanded="false">Filtros<span id="filtros-activos"></span></button>
    <div class="filter-bar__fields">
      <fieldset class="filter filter--chips">
        <legend class="filter__label">Tipo</legend>
        <div class="chips chips--s">
          <label class="chip"><input type="radio" name="tipo" value="${todos}" ${!f.tipo || f.tipo === 'todos' ? 'checked' : ''}><span>${m.conPasoTipo ? 'Todas' : 'Todos'}</span></label>
          ${opcionesTipo(m).map((t) => `<label class="chip"><input type="radio" name="tipo" value="${esc(t.id)}" ${f.tipo === t.id ? 'checked' : ''}><span>${esc(t.nombre)}</span></label>`).join('')}
        </div>
      </fieldset>
      ${m.zonas.size > 1 ? sel('fase', m.t.zona || 'Fase', m.porPortales ? 'Todos' : 'Todas', [...m.zonas.values()].map((z) => `<option value="${esc(z.id)}" ${f.fase === z.id ? 'selected' : ''}>${esc(z.nombre)}</option>`).join('')) : ''}
      ${m.plantas ? sel('planta', 'Planta', 'Todas', m.plantas.niveles.slice().reverse().map((n) => `<option value="${esc(n.id)}" ${f.planta === n.id ? 'selected' : ''}>${esc(n.nombre)}</option>`).join('')) : ''}
      ${sel('dorm', 'Dormitorios', 'Indiferente', [2, 3, 4].map((n) => `<option value="${n}" ${f.dorm == n ? 'selected' : ''}>${n} o más</option>`).join(''))}
      ${sel('precioMax', 'Precio máximo', 'Sin límite', precios(m).map((p) => `<option value="${p}" ${f.precioMax == p ? 'selected' : ''}>${precio(p)}</option>`).join(''))}
      <label class="filter filter--check"><input type="checkbox" name="disponibles" value="1" ${f.disponibles === '1' ? 'checked' : ''}><span>Solo disponibles</span></label>
      <button type="button" class="link-btn filter-bar__clear" data-accion="limpiar" hidden>Quitar filtros</button>
    </div>
    <div class="segmented filter-bar__view" role="tablist" aria-label="Vista">
      <button type="button" role="tab" class="segmented__item" data-vista="plano" aria-selected="${vista === 'plano'}">Plano</button>
      <button type="button" role="tab" class="segmented__item" data-vista="lista" aria-selected="${vista === 'lista'}">Listado</button>
    </div>
  </form>
  <div class="layout-split layout-split--wide${vista === 'lista' ? ' layout-split--full' : ''}" id="impl-layout">
    <section class="layout-split__main" aria-label="${vista === 'lista' ? 'Listado' : 'Plano'} de viviendas">
      <p class="scroll-hint" id="impl-desliza">Desliza el plano hacia los lados para ver todas las viviendas.</p>
      <div id="impl-contenido"></div>
      <div id="impl-legend">${m.masterplan?.emplazamiento || (m.promo.webSpira && m.plantas) ? leyendaEmplazamiento() : leyenda()}</div>
      ${m.promo.webSpira ? '<div id="impl-lista" class="casas"></div>' : ''}
    </section>
    <aside class="layout-split__panel" aria-label="Vivienda seleccionada">
      <div id="impl-detalle"></div>
    </aside>
  </div>
  <div id="barra-comparar"></div>`;
}

function fichaCorta(m, v) {
  const t = m.tipologia(v);
  const enComparar = comparar.leer().includes(v.id);
  return `<article class="card card--detail">
    <div class="card__body">
      <div class="row row--between"><h2 class="title-s">${esc(m.nombre(v))}</h2>${badgeEstado(v.estado)}</div>
      <p class="text-muted">${esc(t.nombre)} · ${v.dormitorios} dormitorios · ${v.banos} baños</p>
      <dl class="facts facts--2">
        <div><dt>Construida</dt><dd>${m2(v.m2Construidos)}</dd></div>
        ${m.esBloque
          ? `<div><dt>Planta</dt><dd>${esc(m.nivel(v.planta))}</dd></div><div><dt>${v.m2Terraza ? 'Terraza' : 'Orientación'}</dt><dd>${v.m2Terraza ? m2(v.m2Terraza) : esc(v.orientacion || '—')}</dd></div>`
          : `<div><dt>Parcela</dt><dd>${m2(v.m2Parcela)}</dd></div><div><dt>Jardín</dt><dd>${esc(v.orientacion || '—')}</dd></div>`}
        <div><dt>Precio</dt><dd class="price">${precio(v.precio)}</dd></div>
      </dl>
      <div class="row">
        <a class="btn btn--primary btn--next" href="#/vivienda/${esc(v.id)}">Ver vivienda</a>
        <label class="checkbox"><input type="checkbox" data-comparar="${esc(v.id)}" ${enComparar ? 'checked' : ''}><span>Añadir a comparar</span></label>
      </div>
    </div>
  </article>`;
}

// Web de Spira: ficha con foto, datos con icono, precio y una sola acción.
const ICO = {
  m2: '<path d="M4 4h16v16H4z"/><path d="M4 9h5V4"/>',
  parcela: '<path d="M3 21h18M5 21V11l7-5 7 5v10"/>',
  dorm: '<path d="M3 18v-6a2 2 0 012-2h14a2 2 0 012 2v6M3 15h18M6 10V7h5v3"/>',
  bano: '<path d="M4 12h16v3a4 4 0 01-4 4H8a4 4 0 01-4-4zM6 12V6a2 2 0 014 0"/>',
};
const ico = (k) => `<svg class="ficha-casa__ico" viewBox="0 0 24 24" aria-hidden="true">${ICO[k]}</svg>`;
function fichaSpira(m, v, vs = []) {
  const t = m.tipologia(v);
  const s = estado(v.estado);
  const img = t.imagen || m.promo.portada?.src;
  // Escritorio: se elige en el plano; las flechas pasan a la casa anterior o siguiente sin tener que leerlo.
  const i = vs.findIndex((x) => x.id === v.id);
  const num = (x) => esc(x.id.replace(/^P-/, ''));
  const nav = vs.length > 1 && i >= 0 ? (() => {
    const ant = vs[(i - 1 + vs.length) % vs.length], sig = vs[(i + 1) % vs.length];
    return `<nav class="ficha-casa__nav" aria-label="Otras casas">
      <button type="button" data-ir="${esc(ant.id)}" aria-label="Casa anterior, ${num(ant)}"><span aria-hidden="true">←</span> ${num(ant)}</button>
      <span>${m.esBloque ? 'Vivienda' : 'Casa'} ${i + 1} de ${vs.length}</span>
      <button type="button" data-ir="${esc(sig.id)}" aria-label="Casa siguiente, ${num(sig)}">${num(sig)} <span aria-hidden="true">→</span></button>
    </nav>`;
  })() : '';
  return `<article class="ficha-casa">${nav}
    ${img ? `<div class="ficha-casa__media"><img src="${esc(img)}" alt="" loading="lazy"><span class="ficha-casa__estado ficha-casa__estado--${s.clase}">${s.etiqueta}</span></div>` : ''}
    <div class="ficha-casa__cuerpo">
      <h2 class="ficha-casa__titulo">${esc(m.nombre(v))} · ${esc(t.nombre)}</h2>
      <ul class="ficha-casa__datos">
        <li>${ico('m2')}${m2(v.m2Construidos)} construidos</li>
        ${m.esBloque ? `<li>${ico('parcela')}${esc(m.nivel(v.planta))}</li>` : `<li>${ico('parcela')}${m2(v.m2Parcela)} de parcela</li>`}
        <li>${ico('dorm')}${plural(v.dormitorios, 'dormitorio', 'dormitorios')}</li>
        <li>${ico('bano')}${plural(v.banos, 'baño', 'baños')}${v.piscina ? ' · piscina' : ''}</li>
      </ul>
      <p class="ficha-casa__precio"><span>Precio</span> <strong>${precio(v.precio)}</strong></p>
      <a class="btn btn--primary btn--next btn--block" href="#/vivienda/${esc(v.id)}">${m.esBloque ? 'Ver esta vivienda' : 'Ver esta casa'}</a>
    </div>
  </article>`;
}

const desdeLibres = (g) => { const l = g.filter((v) => v.estado === 'disponible'); return Math.min(...(l.length ? l : g).map((v) => v.precio)); };

// Lista de casas junto al plano, agrupada por tipo y sincronizada con él.
function listaCasas(m, vs, sel) {
  const grupos = new Map();
  for (const v of vs) { const t = m.tipologia(v); if (!grupos.has(t.id)) grupos.set(t.id, { t, vs: [] }); grupos.get(t.id).vs.push(v); }
  const libres = vs.filter((v) => v.estado === 'disponible').length;
  const [uno, varios] = m.esBloque ? ['vivienda', 'viviendas'] : ['casa', 'casas'];
  const detalle = (v, t) => (m.esBloque
    ? [m.porPortales && v.zona ? m.zonas.get(v.zona)?.nombre || v.zona : '', m.nivel(v.planta), v.m2Terraza ? `terraza de ${m2(v.m2Terraza)}` : v.m2Jardin ? `jardín de ${m2(v.m2Jardin)}` : v.orientacion].filter(Boolean).map(esc).join(' · ')
    : `${v.m2Parcela ? `Parcela de ${v.m2Parcela} m²` : esc(t.nombre)}${v.piscina ? ' · piscina' : ''}`);
  return `<header class="casas__cab"><h2>${plural(vs.length, uno, varios)}</h2><span>${plural(libres, 'libre', 'libres')}</span></header>
  ${[...grupos.values()].map(({ t, vs: g }) => `<p class="casas__grupo"><span>${esc(t.nombre)}</span><span>desde ${precio(desdeLibres(g))}</span></p>
  <ul class="casas__lista">${g.map((v) => { const s = estado(v.estado); return `<li><a class="casa${v.id === sel ? ' is-sel' : ''}${v.estado === 'vendida' ? ' is-off' : ''}" href="#/vivienda/${esc(v.id)}" data-casa="${esc(v.id)}">
    <span class="casa__n${v.id.replace(/^P-/, '').length > 3 ? ' casa__n--largo' : ''}">${esc(v.id.replace(/^P-/, ''))}</span>
    <span class="casa__t">${m2(v.m2Construidos)} · ${plural(v.dormitorios, 'dormitorio', 'dormitorios')}</span><span class="casa__p">${precio(v.precio)}</span>
    <span class="casa__d">${detalle(v, t)}</span><span class="casa__e casa__e--${s.clase}">${s.etiqueta}</span>
  </a></li>`; }).join('')}</ul>`).join('')}`;
}

const ORDENES = { '': 'Número de vivienda', precio: 'Precio: de menor a mayor', 'precio-desc': 'Precio: de mayor a menor', m2: 'Superficie: de mayor a menor' };
function ordenar(vs, orden) {
  const c = [...vs];
  if (orden === 'precio') c.sort((a, b) => (a.precio ?? Infinity) - (b.precio ?? Infinity));
  if (orden === 'precio-desc') c.sort((a, b) => (b.precio ?? 0) - (a.precio ?? 0));
  if (orden === 'm2') c.sort((a, b) => (b.m2Construidos ?? 0) - (a.m2Construidos ?? 0));
  return c;
}

// Listado a todo el ancho: se puede ordenar, cada fila abre la vivienda y las vendidas van atenuadas.
function lista(m, vs, orden = '') {
  const cmp = comparar.leer();
  vs = ordenar(vs, orden);
  return `<div class="list-tools">
    <label class="filter filter--inline"><span class="filter__label">Ordenar por</span>
      <select class="input input--s" id="orden">${Object.entries(ORDENES).map(([k, n]) => `<option value="${k}" ${orden === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
  </div>
  <div class="table-wrap"><table class="table table--rows">
    <caption class="sr-only">Listado de viviendas</caption>
    <thead><tr><th scope="col">${m.t.unidad}</th><th scope="col">Tipo</th><th scope="col">Dorm.</th><th scope="col">Construida</th>${m.esBloque ? '<th scope="col">Planta</th><th scope="col">Terraza</th><th scope="col">Orientación</th>' : '<th scope="col">Parcela</th><th scope="col">Jardín</th>'}<th scope="col">Estado</th><th scope="col" class="num">Precio</th><th scope="col"><span class="sr-only">Abrir</span></th><th scope="col">Comparar</th></tr></thead>
    <tbody>${vs.map((v) => `<tr class="${v.estado === 'disponible' ? '' : 'is-muted'}" data-fila="${esc(v.id)}">
      <th scope="row">${esc(v.id)}</th>
      <td>${esc(m.tipologia(v).nombre)}</td><td>${v.dormitorios}</td><td>${m2(v.m2Construidos)}</td>${m.esBloque ? `<td>${esc(m.nivel(v.planta))}</td><td>${v.m2Terraza ? m2(v.m2Terraza) : '—'}</td>` : `<td>${m2(v.m2Parcela)}</td>`}<td>${esc(v.orientacion || '—')}</td>
      <td>${badgeEstado(v.estado)}</td><td class="num price">${precio(v.precio)}</td>
      <td><a class="btn btn--secondary btn--s" href="#/vivienda/${esc(v.id)}">Ver vivienda</a></td>
      <td><label class="checkbox"><input type="checkbox" data-comparar="${esc(v.id)}" ${cmp.includes(v.id) ? 'checked' : ''} aria-label="Comparar ${esc(v.id)}"><span class="sr-only">Comparar</span></label></td>
    </tr>`).join('')}</tbody>
  </table></div>`;
}

export function barraComparar() {
  const ids = comparar.leer();
  if (!ids.length) return '';
  return `<div class="compare-bar" role="region" aria-label="Comparar viviendas">
    <span>${plural(ids.length, 'vivienda', 'viviendas')} para comparar: <strong>${ids.map(esc).join(', ')}</strong></span>
    <div class="row">
      <button type="button" class="btn btn--ghost btn--s" data-accion="vaciar-comparar">Quitar todas</button>
      ${ids.length >= 2 ? `<a class="btn btn--primary btn--s" href="${url(['comparar'], { ids: ids.join(',') })}">Comparar</a>` : '<span class="text-muted text-s">Elige al menos 2</span>'}
    </div>
  </div>`;
}

export function mount(el, ctx) {
  const { m } = ctx;
  // Pestañas de tipo en móvil: la elegida siempre a la vista.
  const on = el.querySelector('.tipo-tab.is-on');
  if (on) { const ul = on.closest('ul'); if (ul.scrollWidth > ul.clientWidth) ul.scrollLeft = on.parentElement.offsetLeft - 20; }
  let f = { ...ctx.query };
  let seleccion = f.sel || null;
  let visibles = [];
  const ficha = (id) => (m.promo.webSpira ? fichaSpira(m, m.vivienda(id), visibles) : fichaCorta(m, m.vivienda(id)));
  const spiraBloque = m.promo.webSpira && m.plantas;
  // En varios bloques se ve un portal cada vez: la ficha pasa de vivienda en vivienda dentro de él.
  if (spiraBloque && m.porPortales && !f.fase && !matchMedia('(max-width: 760px)').matches) f.fase = (f.sel && m.vivienda(f.sel)?.zona) || [...m.zonas.keys()].find((z) => m.viviendas.some((x) => x.zona === z && x.estado === 'disponible')) || '';
  const elegir = (id) => {
    const antes = seleccion && m.vivienda(seleccion);
    seleccion = id;
    const v = m.vivienda(id);
    // Otra planta: se cambia la planta entera (pestañas, título y plano).
    if (spiraBloque && v && antes?.planta !== v.planta) el.querySelector('#impl-contenido').innerHTML = edificioSpira(m, { seleccion: id, zona: f.fase || null });
    el.querySelector('#impl-detalle').innerHTML = ficha(id);
    el.querySelectorAll('.mp-lot--selected').forEach((x) => x.classList.remove('mp-lot--selected'));
    el.querySelectorAll(`.mp-lot[data-id="${id}"]`).forEach((x) => x.classList.add('mp-lot--selected'));
    el.querySelectorAll('[data-casa]').forEach((x) => x.classList.toggle('is-sel', x.dataset.casa === id));
  };

  const pintar = () => {
    const ok = cumple(m, f);
    const vs = m.viviendas.filter(ok);
    if (m.promo.webSpira && (!seleccion || !vs.some((x) => x.id === seleccion))) seleccion = (vs.find((x) => x.estado === 'disponible') || vs[0])?.id || null;
    const cont = el.querySelector('#impl-contenido');
    const vista = f.vista === 'lista' ? 'lista' : 'plano';
    el.querySelector('#impl-legend').hidden = vista === 'lista';
    el.querySelector('#impl-desliza').hidden = vista === 'lista' || m.esBloque;
    el.querySelector('#impl-layout').classList.toggle('layout-split--full', vista === 'lista');
    if (!vs.length) {
      const s = sugerencia(m, f);
      cont.innerHTML = `<div class="empty">
        <p class="title-s">Ninguna vivienda cumple estos filtros</p>
        ${s ? `<p class="text-muted">Sin el filtro de ${NOMBRES_FILTRO[s.k]} hay ${plural(s.n, 'vivienda', 'viviendas')}.</p>
        <button type="button" class="btn btn--secondary" data-quitar="${s.k}">Quitar ${NOMBRES_FILTRO[s.k]}</button>` : ''}
      </div>`;
      if (vista === 'plano') cont.insertAdjacentHTML('beforeend', conjunto(m, { coincide: () => false, nivel: f.nivel, zona: f.fase }));
    } else {
      cont.innerHTML = vista === 'lista' ? lista(m, vs, f.orden || '') : spiraBloque ? edificioSpira(m, { seleccion, zona: f.fase || null }) : conjunto(m, { coincide: m.porPortales ? cumple(m, { ...f, fase: '' }) : ok, seleccion, nivel: f.nivel || f.planta, zona: f.fase });
    }
    el.querySelector('#impl-cuenta').innerHTML = `<strong>${plural(vs.length, 'vivienda', 'viviendas')}</strong> · ${vs.filter((v) => v.estado === 'disponible').length} disponibles`;
    const activos = FILTROS.filter((k) => f[k] && !(k === 'tipo' && m.conPasoTipo)).length;
    el.querySelector('#filtros-activos').textContent = activos ? ` · ${activos}` : '';
    el.querySelector('[data-accion="limpiar"]').hidden = !activos;
    visibles = ordenar(vs, f.orden || '');
    const v = seleccion && m.vivienda(seleccion);
    el.querySelector('#impl-detalle').innerHTML = v ? ficha(v.id)
      : `<p class="hint">Pulsa una vivienda ${m.esBloque ? 'de la planta' : 'del plano'} para ver aquí su precio y sus datos.</p>`;
    const lc = el.querySelector('#impl-lista');
    if (lc) { lc.hidden = vista === 'lista'; lc.innerHTML = listaCasas(m, ordenar(vs, f.orden || ''), seleccion); }
    el.querySelector('#barra-comparar').innerHTML = barraComparar();
    reemplazarQuery(Object.fromEntries(Object.entries(f).filter(([, val]) => val)));
  };

  el.querySelector('#filtros').addEventListener('change', (e) => {
    const t = e.target;
    if (!t.name) return;
    // Cambiar de tipo es cambiar de paso: se vuelve a pintar entero (título, migas y barra).
    if (t.name === 'tipo' && m.conPasoTipo) { location.hash = url(['implantacion'], { ...f, tipo: t.value, sel: '' }); return; }
    f[t.name] = t.type === 'checkbox' ? (t.checked ? '1' : '') : t.value;
    pintar();
  });
  el.querySelectorAll('[data-vista]').forEach((b) => b.addEventListener('click', () => {
    f.vista = b.dataset.vista === 'lista' ? 'lista' : '';
    el.querySelectorAll('[data-vista]').forEach((x) => x.setAttribute('aria-selected', x === b));
    pintar();
  }));

  // Hover en escritorio muestra la ficha corta; clic en una parcela la abre directamente.
  el.addEventListener('mouseover', (e) => {
    const a = e.target.closest('.mp-lot[data-id], [data-casa]');
    const id = a && (a.dataset.id || a.dataset.casa);
    if (id && id !== seleccion) elegir(id);
  });
  el.addEventListener('focusin', (e) => {
    const a = e.target.closest('.mp-lot[data-id], [data-casa]');
    if (a) a.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
  });

  el.addEventListener('click', (e) => {
    // Pestaña de planta: se elige la primera vivienda libre de esa planta.
    const pt = e.target.closest('[data-planta-ir]');
    if (pt) {
      const en = m.viviendas.filter((x) => x.planta === pt.dataset.plantaIr && (!f.fase || x.zona === f.fase) && m.publica(x));
      const v = en.find((x) => x.estado === 'disponible') || en[0];
      if (v) { elegir(v.id); el.querySelector(`[data-planta-ir="${pt.dataset.plantaIr}"]`)?.focus(); }
      return;
    }
    const irA = e.target.closest('[data-ir]');
    if (irA) { elegir(irA.dataset.ir); el.querySelector(`.ficha-casa__nav [data-ir="${irA.dataset.ir}"]`)?.focus(); return; }
    // Toda la fila del listado abre la vivienda (salvo la casilla de comparar).
    const fila = e.target.closest('tr[data-fila]');
    if (fila && !e.target.closest('a, label, input')) { location.hash = `#/vivienda/${fila.dataset.fila}`; return; }
    const zn = e.target.closest('[data-zona]');
    if (zn) { f.fase = zn.dataset.zona; f.nivel = ''; seleccion = null; syncForm(el, f); pintar(); el.querySelector(`[data-zona="${zn.dataset.zona}"]`)?.focus(); return; }
    const nv = e.target.closest('[data-nivel]');
    if (nv) { f.nivel = nv.dataset.nivel; pintar(); el.querySelector(`[data-nivel="${nv.dataset.nivel}"]`)?.focus(); return; }
    const q = e.target.closest('[data-quitar]');
    if (q) { f[q.dataset.quitar] = q.dataset.quitar === 'tipo' && m.conPasoTipo ? 'todos' : ''; el.querySelector('#filtros').reset(); syncForm(el, f); pintar(); return; }
    if (e.target.closest('[data-accion="vaciar-comparar"]')) { comparar.vaciar(); pintar(); }
    if (e.target.closest('[data-accion="limpiar"]')) { FILTROS.forEach((k) => { if (k !== 'tipo' || !m.conPasoTipo) f[k] = ''; }); syncForm(el, f); pintar(); }
    const tg = e.target.closest('[data-accion="ver-filtros"]');
    if (tg) { const abierto = el.querySelector('#filtros').classList.toggle('is-open'); tg.setAttribute('aria-expanded', abierto); }
  });
  el.addEventListener('change', (e) => {
    if (e.target.id === 'orden') { f.orden = e.target.value; pintar(); el.querySelector('#orden')?.focus(); return; }
    const c = e.target.closest('[data-comparar]');
    if (!c) return;
    const r = comparar.alternar(c.dataset.comparar);
    if (!r.ok) { c.checked = false; aviso(`Puedes comparar hasta ${comparar.MAX_COMPARAR} viviendas.`); }
    el.querySelectorAll(`[data-comparar="${c.dataset.comparar}"]`).forEach((x) => { x.checked = r.ids.includes(c.dataset.comparar); });
    el.querySelector('#barra-comparar').innerHTML = barraComparar();
  });

  pintar();
}

function syncForm(el, f) {
  const form = el.querySelector('#filtros');
  for (const k of FILTROS) {
    const campos = form.elements[k];
    if (!campos) continue;
    if (campos instanceof RadioNodeList) [...campos].forEach((r) => { r.checked = r.value === (f[k] || ''); });
    else if (campos.type === 'checkbox') campos.checked = f[k] === '1';
    else campos.value = f[k] || '';
  }
}
