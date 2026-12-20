import { esc, precio, sobrecoste } from '../format.js';
import { pasos, badgeEstado, avanceAcabados, cabeceraPaso, barraMovil, montarBarraMovil } from '../ui.js';
import { visor, actualizarVisor, precargarVista } from '../components/render.js';
import { reemplazarQuery, url, leerRuta, ir } from '../router.js';
import { pulso, contar, aparecer } from '../motion.js';

const entradaPanel = (panel) => aparecer(panel);

export function selDeQuery(m, query) {
  return m.seleccionValida(Object.fromEntries(m.estancias.map((e) => [e.id, query[e.id]])));
}

function bloquePrecio(m, v, sel) {
  const p = m.precioConfigurado(v, sel);
  return `<dl class="price-summary">
    <div><dt>Precio base</dt><dd>${precio(p.base)}</dd></div>
    <div><dt>Mejoras de acabados</dt><dd>${p.extra ? `+${precio(p.extra)}` : '0 € (todo de serie)'}</dd></div>
    <div class="price-summary__total"><dt>Total de tu vivienda</dt><dd class="price price--l">${precio(p.total)}</dd></div>
  </dl>`;
}

function opciones(m, v, estancia, sel) {
  return `<div class="options" role="radiogroup" aria-label="${esc(estancia.nombre)}">
    ${estancia.opciones.map((o) => {
      const activo = sel[estancia.id] === o.id;
      return `<button type="button" class="option" role="radio" aria-checked="${activo}" data-opcion="${esc(o.id)}" data-estancia="${esc(estancia.id)}">
        <span class="option__swatch${o.textura ? ' option__swatch--img' : ''}" style="--swatch:${esc(o.muestra)}${o.textura ? `;background-image:url('${esc(o.textura)}')` : ''}" aria-hidden="true"></span>
        <span class="option__text"><span class="option__name">${esc(o.nombre)}${o.base ? ' <span class="option__base">De serie</span>' : ''}</span><span class="option__detail">${esc(o.detalle || '')}</span></span>
        <span class="option__price">${sobrecoste(o.sobrecoste?.[v.tipologia])}</span>
      </button>`;
    }).join('')}
  </div>`;
}

// Asistente de acabados: una pantalla por estancia y hay que confirmar cada una (aunque sea
// «mantener la de serie») para seguir. El resumen no se abre hasta confirmarlas todas.
// Las confirmadas viajan en la URL (?ok=suelo,cocina), así un enlace guardado conserva el avance.

const listaOk = (set, orden) => orden.filter((e) => set.has(e.id)).map((e) => e.id).join(',');

// Estancia que toca: la pedida si ya está confirmada o es la primera pendiente; si no, la primera pendiente.
function estanciaActual(m, query) {
  const ests = m.estanciasConfig;
  const ok = m.confirmadas(query);
  const pendiente = ests.find((e) => !ok.has(e.id));
  const pedida = ests.find((e) => e.id === query.e);
  if (pedida && (ok.has(pedida.id) || pedida === pendiente)) return pedida;
  return pendiente || ests[0];
}

function recorrido(m, estancia, sel, ok) {
  return `<ol class="wizard" aria-label="Estancias">
    ${m.estanciasConfig.map((e, i) => {
      const hecho = ok.has(e.id), actual = e.id === estancia.id;
      const opcion = m.opcion(e.id, sel[e.id]);
      const contenido = `<span class="wizard__num" aria-hidden="true">${hecho && !actual ? '✓' : i + 1}</span>
        <span class="wizard__text"><span class="wizard__name">${esc(e.nombre)}</span>
        <span class="wizard__choice">${hecho || actual ? esc(opcion?.nombre || '') : 'Pendiente'}</span></span>`;
      return `<li class="wizard__item${actual ? ' is-current' : hecho ? ' is-done' : ' is-locked'}">
        ${hecho && !actual ? `<button type="button" data-ir-estancia="${esc(e.id)}">${contenido}</button>` : `<span ${actual ? 'aria-current="step"' : ''}>${contenido}</span>`}
      </li>`;
    }).join('')}
  </ol>`;
}

function textoConfirmar(m, estancia, sel, esUltima, yaListo) {
  const o = m.opcion(estancia.id, sel[estancia.id]);
  const que = o?.base ? 'Quedarme con lo de serie' : `Elegir ${o?.nombre.toLowerCase() || ''}`;
  // Dice adónde lleva: «… y pasar a cocina», «… y ver el resumen».
  const ests = m.estanciasConfig;
  const sig = ests[ests.indexOf(estancia) + 1];
  return `${que} y ${esUltima || yaListo || !sig ? 'ver el resumen' : `pasar a ${sig.nombre.toLowerCase()}`}`;
}

function panelEstancia(m, v, estancia, sel, ok) {
  const ests = m.estanciasConfig;
  const i = ests.indexOf(estancia);
  const anterior = ests[i - 1];
  const esUltima = i === ests.length - 1;
  const okTras = new Set([...ok, estancia.id]);
  const yaListo = ests.every((e) => okTras.has(e.id));
  return `<h2 class="title-m">${esc(estancia.nombre)} <span class="title-count">· ${i + 1} de ${ests.length}</span></h2>
    ${estancia.ayuda ? `<p class="text-muted">${esc(estancia.ayuda)}</p>` : ''}
    ${opciones(m, v, estancia, sel)}
    <div class="panel-actions">
      <div id="precio" aria-live="polite">${bloquePrecio(m, v, sel)}</div>
      <button type="button" class="btn btn--primary btn--l btn--block btn--next" id="confirmar">${esc(textoConfirmar(m, estancia, sel, esUltima, yaListo))}</button>
      ${anterior
        ? `<button type="button" class="btn btn--ghost btn--block" data-ir-estancia="${esc(anterior.id)}">← Anterior: ${esc(anterior.nombre.toLowerCase())}</button>`
        : ''}
    </div>`;
}

export function render({ m, v, query }) {
  const sel = selDeQuery(m, query);
  const ok = m.confirmadas(query);
  const estancia = estanciaActual(m, query);
  const vistas = m.vistas(v);
  const vista = vistas.find((x) => x.estancias.includes(estancia.id)) || vistas[0];
  return `${pasos('acabados', { m, v, query, resumenListo: m.listoParaResumen(query) })}
  ${m.promo.webSpira ? cabeceraPaso({ titulo: 'Elige los acabados', meta: `${m.nombre(v)} · ${m.tipologia(v).nombre} · ${m.promo.nombre}`, lado: badgeEstado(v.estado) }) : cabeceraPaso({
    volver: { href: url(['vivienda', v.id], { ...query, e: undefined }), texto: '← Volver a la vivienda' },
    titulo: m.nombre(v),
    meta: m.metaVivienda(v),
    cifras: m.cifrasVivienda(v),
    lado: badgeEstado(v.estado),
    compacto: true,
  })}
  <div id="aviso-estado"></div>
  <div class="layout-split layout-split--wide">
    <section class="layout-split__main" aria-label="Render">
      <div id="recorrido">${recorrido(m, estancia, sel, ok)}</div>
      <div id="visor">${vista ? visor(vista) : '<div class="media-placeholder">Sin renders</div>'}</div>
    </section>
    <aside class="layout-split__panel" id="panel-estancia">${panelEstancia(m, v, estancia, sel, ok)}</aside>
  </div>
  ${barraMovil({ etiqueta: 'Total', fuente: '#precio .price-summary__total dd', objetivo: '#confirmar', texto: 'Seguir' })}`;
}

export function mount(el, ctx) {
  const { m, v } = ctx;
  const query = { ...ctx.query };
  const ests = m.estanciasConfig;
  let sel = selDeQuery(m, query);
  const ok = m.confirmadas(query);
  let estancia = estanciaActual(m, query);
  const vistas = m.vistas(v);
  let vista = vistas.find((x) => x.estancias.includes(estancia.id)) || vistas[0];

  const q = () => ({ ...query, ...sel, ok: listaOk(ok, ests) || undefined });
  const sync = () => {
    Object.assign(query, q(), { e: estancia.id });
    reemplazarQuery(query);
    // La barra de pasos lleva la configuración actual en sus enlaces.
    const qq = { ...query, e: undefined };
    el.querySelectorAll('.progress a').forEach((a) => {
      const [h] = a.getAttribute('href').split('?');
      if (h.includes('/vivienda/')) a.href = url(h.replace('#/', '').split('/'), qq);
    });
    avanceAcabados(el, ok, estancia.id, ests.length);
  };

  const ponerVista = (nueva, animar) => {
    if (!nueva) return;
    if (nueva !== vista || !el.querySelector('.render')) {
      vista = nueva;
      el.querySelector('#visor').innerHTML = visor(vista);
    }
    actualizarVisor(el.querySelector('#visor'), vista, sel, { animar });
  };

  const pintarEstancia = () => {
    el.querySelector('#panel-estancia').innerHTML = panelEstancia(m, v, estancia, sel, ok);
    el.querySelector('#recorrido').innerHTML = recorrido(m, estancia, sel, ok);
    ponerVista(vistas.find((x) => x.estancias.includes(estancia.id)) || vista, false);
    vistas.forEach((x) => precargarVista(x, estancia.id, sel, estancia.opciones.map((o) => o.id)));
    entradaPanel(el.querySelector('#panel-estancia'));
    sync();
  };

  const irA = (id) => {
    estancia = ests.find((e) => e.id === id) || estancia;
    pintarEstancia();
    if (matchMedia('(max-width: 960px)').matches) el.querySelector('#visor').scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  el.addEventListener('click', (e) => {
    const destino = e.target.closest('[data-ir-estancia]');
    if (destino) { irA(destino.dataset.irEstancia); return; }

    if (e.target.closest('#confirmar')) {
      ok.add(estancia.id);
      const i = ests.indexOf(estancia);
      const listo = ests.every((x) => ok.has(x.id));
      const siguiente = ests.slice(i + 1).find((x) => !ok.has(x.id)) || (!listo && ests.find((x) => !ok.has(x.id)));
      if (siguiente) { irA(siguiente.id); return; }
      sync();
      ir(['vivienda', v.id, 'resumen'], { ...q(), e: undefined });
      return;
    }

    const op = e.target.closest('[data-opcion]');
    if (op) {
      const antes = m.precioConfigurado(v, sel).total;
      sel = { ...sel, [op.dataset.estancia]: op.dataset.opcion };
      el.querySelectorAll(`[data-estancia="${op.dataset.estancia}"]`).forEach((b) => b.setAttribute('aria-checked', b === op));
      el.querySelector('#precio').innerHTML = bloquePrecio(m, v, sel);
      pulso(op.querySelector('.option__swatch'));
      contar(el.querySelector('.price-summary__total dd'), antes, m.precioConfigurado(v, sel).total, precio);
      const i = ests.indexOf(estancia);
      const yaListo = ests.every((x) => x === estancia || ok.has(x.id));
      el.querySelector('#confirmar').textContent = textoConfirmar(m, estancia, sel, i === ests.length - 1, yaListo);
      el.querySelector('#recorrido').innerHTML = recorrido(m, estancia, sel, ok);
      ponerVista(vista, true);
      sync();
    }
  });

  // Flechas para moverse entre opciones (patrón radiogroup).
  el.addEventListener('keydown', (e) => {
    const op = e.target.closest('[data-opcion]');
    if (!op || !['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft'].includes(e.key)) return;
    const todos = [...el.querySelectorAll(`[data-estancia="${op.dataset.estancia}"]`)];
    const i = todos.indexOf(op) + (['ArrowDown', 'ArrowRight'].includes(e.key) ? 1 : -1);
    const sig = todos[(i + todos.length) % todos.length];
    sig.focus(); sig.click(); e.preventDefault();
  });

  ponerVista(vista, false);
  vistas.forEach((x) => precargarVista(x, estancia.id, sel, estancia.opciones.map((o) => o.id)));
  sync();
  montarBarraMovil(el);
}

// F6: aviso no bloqueante si la vivienda deja de estar disponible mientras se configura.
export function alCambiarEstado(el, { v }) {
  const zona = el.querySelector('#aviso-estado');
  if (!zona) return;
  const badge = el.querySelector('.step-head .status');
  if (badge) badge.outerHTML = badgeEstado(v.estado);
  zona.innerHTML = v.estado === 'disponible' ? '' : `<div class="notice notice--reserved" role="alert">
    <strong>${esc(v.id)} acaba de pasar a ${v.estado}.</strong> Puedes seguir viendo los acabados, pero no enviar la solicitud.
    <a class="link" href="${url(['vivienda', v.id], leerRuta().query)}">Ver viviendas parecidas</a>
  </div>`;
}
