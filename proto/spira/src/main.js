import { sincronizarSinFallar, cargarPromocion, cargarViviendas } from './data.js';
import { claveCambios, hayServidor } from './cambios.js';
import { leerRuta, url } from './router.js';
import { cabecera, cabeceraPromotora, cabeceraSpira, pieSpira, pie, dialogoContacto, aviso, panelQueAcompana } from './ui.js';
import { cargarIndice, cargarPromotoras, promotoraDe } from './indice.js';
import { aplicarMarca } from './marca.js';
import { entradaVista, cabeceraFlotante, pestanasDeslizantes } from './motion.js';
import * as listado from './views/listado.js';
import { esc, estado } from './format.js';
import * as portada from './views/portada.js';
import * as implantacion from './views/implantacion.js';
import * as tipos from './views/tipos.js';
import * as ficha from './views/ficha.js';
import * as acabados from './views/acabados.js';
import * as resumen from './views/resumen.js';
import * as confirmacion from './views/confirmacion.js';
import * as comparar from './views/comparar.js';
import { montarMenuMovil } from './menu-movil.js';

// La promoción se elige con ?p=<id> (carpeta en /data). Sin ?p= se enseña el listado de
// promociones de la promotora (data/promociones.json); si no hay índice, la demo Alba.
const PARAMS = new URLSearchParams(location.search);
const PROMO = PARAMS.get('p');
const PROMOTORA_ID = PARAMS.get('promotora');
// Quien llega desde el listado de Spira (?desde=spira) conserva en las migas la vuelta a él.
if (PARAMS.get('desde') === 'spira') sessionStorage.setItem('spira:desde', '1');
const DESDE_SPIRA = sessionStorage.getItem('spira:desde') === '1';

const app = document.getElementById('app');
const main = document.getElementById('main');
pestanasDeslizantes(main);
let m;
let actual = null; // { vista, ctx }

// Primera visita a «Elige tu casa»: el tipo con más casas libres.
function tipoInicial(m) {
  return m.tiposCompra().slice().sort((x, y) => y.disponibles - x.disponibles)[0]?.id;
}

function resolver() {
  const { partes, query } = leerRuta();
  const [a, id, sub] = partes;
  if (!a) return { vista: portada, ctx: { m, query }, titulo: m.promo.nombre };
  // Con varios tipos de casa, «Elige tu casa» siempre llega con un tipo (o «todas»).
  // Web de Spira: el tipo se elige en la misma pantalla que la casa (pestañas), sin paso aparte.
  if (m.promo.webSpira && m.conPasoTipo && (a === 'tipo' || (a === 'implantacion' && (!query.tipo || query.tipo === 'todos')))) {
    const q = { ...query, tipo: tipoInicial(m) };
    history.replaceState(null, '', url(['implantacion'], q));
    return { vista: implantacion, ctx: { m, query: q }, titulo: 'Elige tu casa' };
  }
  if (a === 'tipo' && m.conPasoTipo) return { vista: tipos, ctx: { m, query }, titulo: m.esBloque ? 'Tipo de vivienda' : 'Tipo de casa' };
  if (a === 'tipo') { history.replaceState(null, '', url(['implantacion'])); return { vista: implantacion, ctx: { m, query: {} }, titulo: 'Viviendas' }; }
  if (a === 'implantacion' && m.conPasoTipo && !query.tipo) { history.replaceState(null, '', url(['tipo'])); return { vista: tipos, ctx: { m, query }, titulo: m.esBloque ? 'Tipo de vivienda' : 'Tipo de casa' }; }
  if (a === 'implantacion') return { vista: implantacion, ctx: { m, query }, titulo: 'Viviendas' };
  if (a === 'comparar') return { vista: comparar, ctx: { m, query }, titulo: 'Comparar' };
  if (a === 'confirmacion' && m.promo.webSpira && m.vivienda(query.v)) {
    const { v: vid, ...resto } = query;
    history.replaceState(null, '', url(['vivienda', vid, 'resumen'], resto));
    return { vista: resumen, ctx: { m, v: m.vivienda(vid), query: resto }, titulo: 'Solicitud enviada' };
  }
  if (a === 'confirmacion') return { vista: confirmacion, ctx: { m, query }, titulo: 'Solicitud enviada' };
  if (a === 'vivienda') {
    const v = m.vivienda(id);
    if (!v || !m.publica(v)) return null;
    // Solo se configura y solicita una vivienda disponible (F2: el resto, ficha en modo lectura).
    // Excepción: un enlace guardado a acabados/resumen se abre igual y muestra el aviso de estado.
    if (sub === 'acabados' && !m.conAcabados) return { vista: resumen, ctx: { m, v, query }, titulo: `Resumen ${v.id}` };
    if (sub === 'acabados') return { vista: acabados, ctx: { m, v, query }, titulo: `Acabados ${v.id}` };
    // El resumen exige haber confirmado todas las estancias del asistente de acabados.
    if (sub === 'resumen' && !m.listoParaResumen(query) && !(m.promo.webSpira && query.ref)) {
      history.replaceState(null, '', url(['vivienda', v.id, 'acabados'], query));
      return { vista: acabados, ctx: { m, v, query }, titulo: `Acabados ${v.id}` };
    }
    if (sub === 'resumen') return { vista: resumen, ctx: { m, v, query }, titulo: `Resumen ${v.id}` };
    return { vista: ficha, ctx: { m, v, query }, titulo: m.nombre(v) };
  }
  return null;
}

// Migas: dónde está el comprador dentro de la web de la promotora (promotora › promoción › viviendas › vivienda › paso).
let PROMOTORA = null; // { id, nombre, … } de data/promotoras.json
function migas(r) {
  const { partes } = leerRuta();
  const [a, id, sub] = partes;
  const items = [];
  if (DESDE_SPIRA || m.promo.webSpira) items.push(['promociones.html', 'Promociones']);
  if (PROMOTORA) items.push([`configurador.html?promotora=${encodeURIComponent(PROMOTORA.id)}`, PROMOTORA.nombre]);
  items.push(['#/', m.promo.nombre]);
  const { query } = leerRuta();
  if (a === 'tipo') items.push(['', m.esBloque ? 'Tipo de vivienda' : 'Tipo de casa']);
  if (m.conPasoTipo && (a === 'implantacion' || a === 'vivienda')) {
    const g = a === 'vivienda' ? m.tipoCompraDe(m.vivienda(id)) : m.tipoCompra(query.tipo);
    items.push(g ? [url(['implantacion'], { tipo: g.id }), g.nombre] : [url(['implantacion'], { tipo: 'todos' }), 'Todas las viviendas']);
  } else if (a === 'implantacion' || a === 'vivienda' || a === 'comparar') items.push([m.conPasoTipo ? url(['implantacion'], { tipo: 'todos' }) : '#/implantacion', 'Viviendas']);
  if (a === 'vivienda') items.push([`#/vivienda/${encodeURIComponent(id)}`, `Vivienda ${id}`]);
  if (a === 'vivienda' && sub === 'acabados') items.push(['', 'Acabados']);
  if (a === 'vivienda' && sub === 'resumen') items.push(['', 'Solicitud']);
  if (a === 'comparar') items.push(['', 'Comparar']);
  if (a === 'confirmacion') items.push(['', 'Solicitud enviada']);
  if (items.length < 2) return '';
  return `<nav class="crumbs" aria-label="Estás en"><ol>${items.map(([h, t], i) => (i === items.length - 1
    ? `<li><span aria-current="page">${esc(t)}</span></li>`
    : `<li><a href="${esc(h)}">${esc(t)}</a></li>`)).join('')}</ol></nav>`;
}

// Navegación «contextual» dentro de la web de Spira: en la portada las migas van dentro de la tarjeta
// de la promoción y la barra de secciones se fija al bajar; en el recorrido, migas y pasos comparten
// una sola barra fija.
function colocarNavegacion() {
  const crumbs = main.querySelector(':scope > .crumbs');
  const tarjeta = main.querySelector('.hero__content');
  if (tarjeta && crumbs) { tarjeta.prepend(crumbs); return; }
  const progreso = main.querySelector('.progress');
  if (!crumbs && !progreso) return;
  const barra = document.createElement('div');
  barra.className = 'barra-recorrido';
  // En el recorrido no hay migas: solo la vuelta a la promoción y los pasos.
  crumbs?.remove();
  const volver = document.createElement('a');
  volver.className = 'barra-recorrido__volver';
  volver.href = '#/';
  volver.innerHTML = `<span aria-hidden="true">←</span> <span class="barra-recorrido__promo">${esc(m.promo.nombre)}</span>`;
  barra.append(volver);
  if (progreso) {
    barra.append(progreso);
    const pasosLi = [...progreso.querySelectorAll('.progress__step')];
    const i = pasosLi.findIndex((li) => li.classList.contains('is-current'));
    if (progreso.classList.contains('is-complete')) {
      const movil = document.createElement('p');
      movil.className = 'barra-recorrido__movil';
      movil.innerHTML = '<strong>Solicitud enviada</strong>';
      barra.append(movil);
      barra.style.setProperty('--avance', 1);
    } else if (i >= 0) {
      const movil = document.createElement('p');
      movil.className = 'barra-recorrido__movil';
      movil.innerHTML = `Paso ${i + 1} de ${pasosLi.length} · <strong>${esc(pasosLi[i].querySelector('.progress__label').textContent)}</strong>`;
      barra.append(movil);
      barra.style.setProperty('--avance', (i + 1) / pasosLi.length);
    }
  }
  main.prepend(barra);
  // La frase de ayuda del paso va bajo el título de la página, no pegada a la barra.
  const ayuda = main.querySelector(':scope > .progress__hint');
  const cabeza = main.querySelector('.step-head__main');
  if (ayuda && cabeza) cabeza.append(ayuda);
}

function pintar() {
  const r = resolver();
  if (!r) {
    main.innerHTML = `<section class="empty"><p class="title-s">No encontramos esta página o esta vivienda.</p><a class="btn btn--primary" href="#/implantacion">Ver viviendas</a></section>`;
    actual = null;
    return;
  }
  main.innerHTML = migas(r) + r.vista.render(r.ctx);
  if (m.promo.webSpira) colocarNavegacion();
  document.title = `${r.titulo} · ${m.promo.nombre}`;
  r.vista.mount?.(main, r.ctx);
  panelQueAcompana(main);
  r.vista.alCambiarEstado?.(main, r.ctx);
  actual = r;
  entradaVista(main);
}

// F6: refresco periódico de la hoja de viviendas. Si cambia un estado, se avisa sin bloquear.
function aplicarEstados(nuevas) {
  const cambios = [];
  for (const n of nuevas) {
    const v = m.vivienda(n.id);
    if (v && (v.estado !== n.estado || v.precio !== n.precio)) {
      if (v.estado !== n.estado) cambios.push({ v, de: v.estado, a: n.estado });
      v.estado = n.estado; v.precio = n.precio;
    }
  }
  if (!cambios.length) return;
  const vid = actual?.ctx?.v?.id;
  const afectaActual = cambios.find((c) => c.v.id === vid);
  if (afectaActual && actual.vista.alCambiarEstado) actual.vista.alCambiarEstado(main, actual.ctx);
  else if (actual && (actual.vista === implantacion || actual.vista === ficha)) pintar();
  if (afectaActual) aviso(`${esc(vid)} ha pasado a ${estado(afectaActual.a).etiqueta.toLowerCase()}.`, { tipo: 'warning', duracion: 0 });
}

async function refrescar() {
  try {
    await sincronizarSinFallar(m.promo.id);
    const nuevas = await cargarViviendas(m.raiz + m.promo.fuentes.viviendas, m.promo);
    aplicarEstados(nuevas);
  } catch { /* se mantiene la última disponibilidad conocida */ }
}

// Sin ?p=: con ?promotora=<id>, la página de esa promotora (su marca y sus promociones); sin nada,
// el listado de todas las promociones, que es de la web de Spira.
async function iniciarListado() {
  if (!PROMOTORA_ID) { location.replace('promociones.html'); return true; }
  const indice = await cargarIndice('', { promotora: PROMOTORA_ID }).catch(() => null);
  if (!indice?.lista.length) return false;
  const pr = indice.promotoraDatos || { id: PROMOTORA_ID, nombre: indice.promotora };
  aplicarMarca(pr.colorDestacado);
  document.title = `Promociones · ${indice.promotora}`;
  app.insertAdjacentHTML('afterbegin', cabeceraPromotora(pr));
  app.insertAdjacentHTML('beforeend', pie(null));
  main.innerHTML = listado.render(indice);
  entradaVista(main);
  cabeceraFlotante();
  return true;
}

async function iniciar() {
  if (!PROMO && await iniciarListado()) return;
  const promotoras = await cargarPromotoras().catch(() => null);
  try {
    m = await cargarPromocion(PROMO || 'alba');
  } catch (e) {
    main.innerHTML = `<section class="empty"><p class="title-s">No se ha podido cargar la promoción.</p><p class="text-muted">${esc(e.message)}</p></section>`;
    return;
  }
  PROMOTORA = promotoraDe(promotoras, m.promo);
  // Dentro de la web de Spira la promoción usa su estilo (sin color de la promotora) y lleva arriba
  // la cabecera global de Spira; la de la promoción queda como subcabecera.
  if (!m.promo.webSpira) aplicarMarca(m.promo.colorDestacado || PROMOTORA?.colorDestacado);
  app.insertAdjacentHTML('afterbegin', cabecera(m.promo, { promotora: PROMOTORA, otras: Math.max(0, (PROMOTORA?.promociones.length || 1) - 1) }));
  if (m.promo.webSpira) {
    document.body.classList.add('spira-web');
    app.insertAdjacentHTML('beforebegin', cabeceraSpira());
    const cab = document.getElementById('cabecera-spira');
    montarMenuMovil(cab);
  }
  app.insertAdjacentHTML('beforeend', (m.promo.webSpira ? '' : pie(m.promo, { promoId: m.promo.id })) + dialogoContacto(m.promo));
  if (m.promo.webSpira) app.insertAdjacentHTML('afterend', pieSpira(m.promo));
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-accion="contacto"]')) document.getElementById('dialogo-contacto').showModal();
  });
  window.addEventListener('hashchange', () => { pintar(); window.scrollTo(0, 0); });
  cabeceraFlotante();
  pintar();
  // Con servidor, lo que publica la promotora llega a los compradores sin recargar (cada minuto por defecto).
  const seg = m.promo.fuentes.refrescoDisponibilidadSeg || (hayServidor() ? 60 : 0);
  if (seg) setInterval(refrescar, seg * 1000);
  // Si la promotora publica un cambio desde su área privada (otra pestaña), se aplica al momento.
  window.addEventListener('storage', (e) => { if (e.key === claveCambios(m.promo.id)) refrescar(); });

  // Ayudas para la demo y el caso de estudio (consola): simular un cambio de estado (F6).
  window.spira = {
    modelo: m,
    simularEstado(id, nuevo) {
      const copia = m.viviendas.map((v) => ({ ...v }));
      const v = copia.find((x) => x.id === id);
      if (!v) return `No existe ${id}`;
      v.estado = nuevo;
      aplicarEstados(copia);
      return `${id} → ${nuevo}`;
    },
    solicitudes: () => JSON.parse(localStorage.getItem('spira:solicitudes') || '[]'),
  };
}

iniciar();
