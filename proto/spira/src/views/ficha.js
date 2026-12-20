import { rutaCombinacion } from '../components/render.js';
import { calidades } from '../components/calidades.js';
import { esc, precio, m2, estado } from '../format.js';
import { pasos, badgeEstado, aviso, cabeceraPaso, barraMovil, montarBarraMovil } from '../ui.js';
import { plano, montarPlano } from '../components/plano.js';
import { url } from '../router.js';
import { masterplan } from '../components/masterplan.js';
import { portales, edificio, edificioSpira, plantaReferencia } from '../components/edificio.js';
import * as comparar from '../comparar.js';

// Bloques con planos de planta reales: se enseña solo esta vivienda, recortada del plano de su
// planta con el mismo contorno que en la vista del edificio. Si no hay recorte, el plano de la tipología.
export function planoFicha(m, v, t, plantaTab) {
  const fs = (m.plantas?.formas?.[v.id] || []).filter((f) => f.plano);
  if (!fs.length) return plano(t, plantaTab);
  const activa = fs.find((f) => f.planta === plantaTab) || fs.find((f) => f.planta === v.planta) || fs[0];
  return `<div class="plan">
    ${fs.length > 1 ? `<div class="segmented" role="tablist" aria-label="Plantas">
      ${fs.map((f) => `<button type="button" role="tab" class="segmented__item" aria-selected="${f === activa}" data-planta="${esc(f.planta)}">${esc(m.nivel(f.planta))}</button>`).join('')}
    </div>` : ''}
    <figure class="plan__figure">
      <img src="${esc(activa.plano)}" alt="Plano de la vivienda ${esc(v.id)}, ${esc(m.nivel(activa.planta).toLowerCase())}">
    </figure>
  </div>`;
}

// Escritorio: todas las plantas una debajo de otra (el panel acompaña al bajar). En móvil se
// siguen usando pestañas para no alejar los datos y el botón.
export function planosApilados(m, v, t) {
  const fs = (m.plantas?.formas?.[v.id] || []).filter((f) => f.plano);
  const items = fs.length
    ? fs.map((f) => ({ titulo: m.nivel(f.planta), src: f.plano }))
    : (t.plantas || []).map((p) => ({ titulo: p.nombre, src: p.plano }));
  return items.map((i) => `<figure class="stacked-plan">
    ${items.length > 1 ? `<figcaption class="stacked-plan__title">${esc(i.titulo)}</figcaption>` : ''}
    <div class="plan__figure"><img src="${esc(i.src)}" alt="Plano de la vivienda ${esc(v.id)}, ${esc(i.titulo.toLowerCase())}" loading="lazy"></div>
  </figure>`).join('');
}

export function datosVivienda(m, v) {
  const t = m.tipologia(v);
  const zona = v.zona && m.zonas.get(v.zona);
  // Primero lo propio de esta vivienda (lo que la distingue de las de su tipo); después lo del tipo.
  const propios = [
    v.m2Parcela != null && ['Parcela', m2(v.m2Parcela)],
    v.m2Jardin != null && ['Jardín', m2(v.m2Jardin)],
    v.orientacion && [v.m2Jardin != null || v.m2Parcela != null ? 'Orientación del jardín' : 'Orientación', esc(v.orientacion)],
    v.m2Parcela != null && ['Piscina', v.piscina ? 'Sí' : 'No'],
    v.planta && ['Planta', `${esc(m.nivel(v.planta))}${t.plantas?.length > 1 ? ' (dúplex)' : ''}`],
    v.puerta && ['Puerta', esc(v.puerta)],
    v.m2Terraza != null && ['Terraza', m2(v.m2Terraza)],
    zona && [m.t.zona || 'Fase', esc(zona.nombre)],
    v.plazasGaraje != null && ['Garaje', `${v.plazasGaraje} ${v.plazasGaraje === 1 ? 'plaza' : 'plazas'}`],
  ];
  const delTipo = [
    ['Tipo', esc(t.nombre)],
    ['Dormitorios', v.dormitorios],
    ['Baños', v.banos],
    ['Superficie construida', m2(v.m2Construidos)],
    ['Superficie útil', m2(v.m2Utiles)],
  ];
  return `<dl class="facts">${[...propios, ...delTipo].filter(Boolean).map(([k, val]) => `<div><dt>${k}</dt><dd>${val}</dd></div>`).join('')}</dl>`;
}

export function alternativas(m, v, query) {
  const alt = m.alternativas(v);
  if (!alt.length) return '<p class="text-muted">Ahora mismo no hay viviendas disponibles parecidas.</p>';
  return `<ul class="cards cards--3">${alt.map((a) => {
    // Si la tipología coincide, se conservan los acabados elegidos.
    const q = a.tipologia === v.tipologia ? query : {};
    return `<li class="card"><div class="card__body">
      <div class="row row--between"><h3 class="title-s">${esc(a.id)}</h3>${badgeEstado(a.estado)}</div>
      <p class="text-muted">${esc(m.resumenCorto(a))}</p>
      <p class="price">${precio(a.precio)}</p>
      <a class="link" href="${url(['vivienda', a.id], q)}">Ver vivienda</a>
    </div></li>`;
  }).join('')}</ul>`;
}

// Web de Spira: la casa elegida es la protagonista. Abre con la foto de su tipología y una galería
// corta de ese tipo; los planos debajo; la urbanización solo como plano pequeño de situación.
function galeriaTipo(m, t) {
  const items = t.galeria?.length ? t.galeria : (t.imagen ? [{ src: t.imagen.replace('-960', ''), titulo: t.nombre }] : []);
  if (!items.length) return '';
  const tag = m.promo.imagenesIlustrativas ? '<span class="media-tag">Imagen ilustrativa</span>' : '';
  return `<div class="gal-tipo" data-gal-tipo>
    <figure class="gal-tipo__main"><img src="${esc(items[0].src)}" alt="${esc(items[0].titulo)}" data-gal-main>${tag}<figcaption data-gal-cap>${esc(items[0].titulo)}</figcaption></figure>
    ${items.length > 1 ? `<ul class="gal-tipo__thumbs">${items.map((it, i) => `<li><button type="button" class="gal-tipo__thumb${i ? '' : ' is-on'}" data-gal="${i}" data-src="${esc(it.src)}" data-titulo="${esc(it.titulo)}" aria-label="Ver ${esc(it.titulo.toLowerCase())}"><img src="${esc(it.miniatura || it.src)}" alt="" loading="lazy"></button></li>`).join('')}</ul>` : ''}
  </div>`;
}

// Sin acabados que elegir (cocina y baño vienen fijados): la ficha enseña cómo es por dentro,
// con la imagen de cada estancia y el acabado que lleva.
function porDentro(m, v) {
  if (m.conAcabados) return '';
  const sel = m.seleccionBase();
  const vistas = m.vistas(v).filter((x) => x.imagen);
  if (!vistas.length) return '';
  const tag = m.promo.imagenesIlustrativas ? '<span class="media-tag">Imagen ilustrativa</span>' : '';
  return `<h2 class="ficha-spira__t">Así es por dentro</h2>
  <div class="por-dentro">${vistas.map((x) => {
    const acab = x.estancias.map((e) => m.opcion(e, sel[e])).filter(Boolean).map((o) => o.nombre).join(' · ');
    return `<figure class="por-dentro__item"><div class="por-dentro__img"><img src="${esc(rutaCombinacion(x, sel))}" alt="${esc(x.nombre)}" loading="lazy">${tag}</div><figcaption><strong>${esc(x.nombre)}</strong>${acab ? `<span>${esc(acab)}</span>` : ''}</figcaption></figure>`;
  }).join('')}</div>`;
}

function renderSpira({ m, v, query }) {
  const t = m.tipologia(v);
  const s = estado(v.estado);
  const disponible = v.estado === 'disponible';
  // Edificios con plano de planta del arquitecto: se enseña la planta entera con la vivienda marcada
  // (sin recortes automáticos ni contornos), y eso ya dice dónde está.
  const plantasReales = m.esBloque && !m.porPortales ? (m.plantas?.formas?.[v.id] || []).filter((f) => m.plantas.niveles.find((n) => n.id === f.planta)?.imagen) : [];
  const dondeEsta = plantasReales.length && !m.porPortales ? '' : !m.esBloque && m.masterplan?.emplazamiento
    ? masterplan(m, { coincide: (x) => x.id === v.id, seleccion: v.id })
    : !m.esBloque && m.masterplan?.aerea ? masterplan(m, { coincide: (x) => x.id === v.id, seleccion: v.id, vista: 'aerea' })
      : m.esBloque && m.plantas?.niveles?.length ? (m.promo.webSpira ? edificioSpira(m, { seleccion: v.id, zona: v.zona || null, enFicha: true }) : edificio(m, { coincide: (x) => x.id === v.id, seleccion: v.id, nivel: v.planta, zona: v.zona }))
        : m.porPortales && m.masterplan?.portales && v.zona ? portales(m, { zona: v.zona }) : '';
  const casa = m.esBloque ? 'vivienda' : 'casa';
  const siguiente = m.conAcabados
    ? `<a class="btn btn--primary btn--l btn--block btn--next" id="ficha-cta" href="${url(['vivienda', v.id, 'acabados'], query)}">Siguiente: elegir acabados</a>
       <p class="text-muted text-s">${esc(m.estanciasConfig.map((e, i) => (i ? e.nombre.toLowerCase() : e.nombre)).join(', ').replace(/, ([^,]*)$/, ' y $1'))}, uno a uno. Los de serie ya están incluidos en el precio.</p>`
    : `<a class="btn btn--primary btn--l btn--block btn--next" id="ficha-cta" href="${url(['vivienda', v.id, 'resumen'], query)}">Pedir información</a>
       <p class="text-muted text-s">Sin compromiso. Te llamamos para hablar de esta ${casa}.</p>`;
  return `${disponible ? pasos('vivienda', { m, v, query, resumenListo: m.listoParaResumen(query) }) : '<div class="progress-gap"></div>'}
  ${cabeceraPaso({ titulo: m.nombre(v), meta: `${t.nombre} · ${m.promo.nombre}`, lado: badgeEstado(v.estado) })}
  <div class="layout-split layout-split--wide ficha-spira">
    <section class="layout-split__main" aria-label="Fotos y planos">
      ${galeriaTipo(m, t)}
      ${plantasReales.length ? `<h2 class="ficha-spira__t">Plano</h2>
      ${plantasReales.map((f) => `<figure class="ficha-planta">${plantasReales.length > 1 ? `<figcaption>${esc(m.nivel(f.planta))}</figcaption>` : ''}${plantaReferencia(m, v, { zona: v.zona || null, nivel: f.planta })}</figure>`).join('')}` : `<h2 class="ficha-spira__t">Planos</h2>
      <div class="desk-only stacked">${planosApilados(m, v, t)}</div>
      <div id="ficha-plano" class="mob-only">${planoFicha(m, v, t, query.planta)}</div>`}
      ${porDentro(m, v)}
      ${dondeEsta ? `<h2 class="ficha-spira__t">Dónde está</h2><figure class="ficha-donde">${dondeEsta}<figcaption>${esc(m.nombre(v))} dentro de ${esc(m.promo.nombre)}.</figcaption></figure>` : ''}
    </section>
    <aside class="layout-split__panel">
      ${!disponible ? `<div class="notice notice--${s.clase}" role="status">
        <strong>Esta ${casa} está ${s.etiqueta.toLowerCase()}.</strong>
        ${v.estado === 'reservada' ? ' Puedes pedir que te avisemos si se libera la reserva.' : ` Abajo tienes ${casa}s parecidas disponibles.`}
      </div>` : ''}
      <dl class="price-summary"><div class="price-summary__total"><dt>Precio</dt><dd class="price price--l">${precio(v.precio)}</dd></div></dl>
      ${datosVivienda(m, v)}
      ${m.anejos?.length ? `<p class="text-muted text-s">Garajes y trasteros se venden aparte: puedes añadirlos en la solicitud.</p>` : ''}
      <div class="panel-actions">
        ${disponible ? siguiente
          : v.estado === 'reservada'
            ? `<button type="button" class="btn btn--primary btn--block" data-accion="avisarme">Avisarme si se libera</button>`
            : `<a class="btn btn--primary btn--block" href="#alternativas">Ver casas parecidas</a>`}
      </div>
    </aside>
  </div>
  ${disponible ? barraMovil({ etiqueta: 'Precio', fuente: '.price-summary .price', objetivo: '#ficha-cta', texto: m.conAcabados ? 'Siguiente' : 'Pedir información' }) : ''}
  ${calidades(m, { v, id: 'calidades-vivienda' })}
  ${!disponible ? `<section class="section" id="alternativas" aria-labelledby="alt-titulo">
    <h2 id="alt-titulo" class="title-m">Casas parecidas disponibles</h2>
    ${alternativas(m, v, query)}
  </section>` : ''}
  ${dialogoAvisar(m, v)}`;
}

const dialogoAvisar = (m, v) => `<dialog class="dialog" id="dialogo-avisar" aria-labelledby="avisar-titulo">
    <form method="dialog" class="dialog__body" id="form-avisar">
      <h2 id="avisar-titulo" class="title-m">Avisarme si se libera ${esc(v.id)}</h2>
      <label class="field"><span class="label">Correo electrónico</span><input class="input" type="email" name="email" required autocomplete="email"></label>
      <label class="checkbox"><input type="checkbox" required><span>Acepto que ${esc(m.promo.promotora)} use mi correo para avisarme.</span></label>
      <div class="row"><button class="btn btn--primary" value="ok">Avisarme</button><button class="btn btn--ghost" value="cancelar" formnovalidate>Cancelar</button></div>
    </form>
  </dialog>`;

export function render({ m, v, query }) {
  if (m.promo.webSpira) return renderSpira({ m, v, query });
  const t = m.tipologia(v);
  const s = estado(v.estado);
  const disponible = v.estado === 'disponible';
  // Una vivienda vendida o reservada no sigue el recorrido: sin barra de pasos.
  const foto = t.imagen && !m.esBloque ? t.imagen.replace('-960', '') : '';
  // En una urbanización con vista aérea, la casa se sitúa primero: es lo que la hace única.
  const situacion = !m.esBloque && m.masterplan?.aerea
    ? `<figure class="ficha-situacion">${masterplan(m, { coincide: (x) => x.id === v.id, seleccion: v.id, vista: 'aerea' })}<figcaption>${esc(m.nombre(v))} dentro de ${esc(m.promo.nombre)}.</figcaption></figure>
      <h2 class="title-m ficha-tipo-t">Así es un ${esc(t.nombre.toLowerCase())}</h2>`
    : m.porPortales && m.masterplan?.portales && v.zona
      ? `<figure class="ficha-situacion">${portales(m, { zona: v.zona })}<figcaption>${esc(m.nombre(v))} está en ${esc(m.zonas.get(v.zona)?.nombre || v.zona)}, ${esc(m.nivel(v.planta).toLowerCase())}.</figcaption></figure>`
      : '';
  return `${disponible ? pasos('vivienda', { m, v, query, resumenListo: m.listoParaResumen(query) }) : '<div class="progress-gap"></div>'}
  ${cabeceraPaso({
    volver: { href: url(['implantacion'], { sel: v.id, tipo: m.conPasoTipo ? m.tipoCompraDe(v)?.id : '' }), texto: m.t.volver },
    titulo: m.nombre(v),
    meta: m.metaVivienda(v),
    cifras: m.cifrasVivienda(v),
    lado: badgeEstado(v.estado),
  })}
  <div class="layout-split layout-split--wide">
    <section class="layout-split__main" aria-label="Imagen y plano">
      ${situacion}
      ${foto ? `<figure class="ficha-foto"><img src="${esc(foto)}" alt="Vivienda de tipo ${esc(t.nombre.toLowerCase())}">${m.promo.imagenesIlustrativas ? '<span class="media-tag">Imagen ilustrativa</span>' : ''}<figcaption>Así es una vivienda de tipo ${esc(t.nombre.toLowerCase())}. Debajo tienes su plano.</figcaption></figure>
      <h2 class="title-s">Plano de la vivienda</h2>` : '<h2 class="title-s desk-only">Plano de la vivienda</h2>'}
      <div class="desk-only stacked">${planosApilados(m, v, t)}</div>
      <div id="ficha-plano" class="mob-only">${planoFicha(m, v, t, query.planta)}</div>
    </section>
    <aside class="layout-split__panel">
      ${!disponible ? `<div class="notice notice--${s.clase}" role="status">
        <strong>Esta vivienda está ${s.etiqueta.toLowerCase()}.</strong>
        ${v.estado === 'reservada' ? ' Puedes pedir que te avisemos si se libera la reserva.' : ' Abajo tienes viviendas parecidas disponibles.'}
      </div>` : ''}
      <h2 class="title-s">Datos de la vivienda</h2>
      ${datosVivienda(m, v)}
      ${m.anejos?.length ? `<p class="text-muted text-s">Garajes y trasteros se venden aparte: puedes añadirlos en la solicitud.</p>` : ''}
      <div class="panel-actions">
        <dl class="price-summary"><div class="price-summary__total"><dt>Precio${disponible ? ' desde' : ''}</dt><dd class="price price--l">${precio(v.precio)}</dd></div></dl>
        ${disponible
          ? (m.conAcabados
            ? `<a class="btn btn--primary btn--l btn--block btn--next" id="ficha-cta" href="${url(['vivienda', v.id, 'acabados'], query)}">Siguiente: elegir acabados</a>
               <p class="text-muted text-s">${esc(m.estanciasConfig.map((e, i) => (i ? e.nombre.toLowerCase() : e.nombre)).join(', ').replace(/, ([^,]*)$/, ' y $1'))}, uno a uno. Los de serie ya están incluidos en el precio.</p>`
            : `<a class="btn btn--primary btn--l btn--block btn--next" id="ficha-cta" href="${url(['vivienda', v.id, 'resumen'], query)}">Siguiente: pedir información</a>`)
          : v.estado === 'reservada'
            ? `<button type="button" class="btn btn--primary btn--block" data-accion="avisarme">Avisarme si se libera</button>`
            : `<a class="btn btn--primary btn--block" href="#alternativas">Ver viviendas parecidas</a>`}
        <label class="checkbox checkbox--s"><input type="checkbox" data-comparar="${esc(v.id)}" ${comparar.leer().includes(v.id) ? 'checked' : ''}><span>Añadir a comparar</span></label>
      </div>
    </aside>
  </div>
  ${disponible ? barraMovil({ etiqueta: 'Precio desde', fuente: '.panel-actions .price', objetivo: '#ficha-cta', texto: 'Siguiente' }) : ''}
  ${calidades(m, { v, id: 'calidades-vivienda' })}
  ${!disponible ? `<section class="section" id="alternativas" aria-labelledby="alt-titulo">
    <h2 id="alt-titulo" class="title-m">Viviendas parecidas disponibles</h2>
    ${alternativas(m, v, query)}
  </section>` : ''}
  <dialog class="dialog" id="dialogo-avisar" aria-labelledby="avisar-titulo">
    <form method="dialog" class="dialog__body" id="form-avisar">
      <h2 id="avisar-titulo" class="title-m">Avisarme si se libera ${esc(v.id)}</h2>
      <label class="field"><span class="label">Correo electrónico</span><input class="input" type="email" name="email" required autocomplete="email"></label>
      <label class="checkbox"><input type="checkbox" required><span>Acepto que ${esc(m.promo.promotora)} use mi correo para avisarme.</span></label>
      <div class="row"><button class="btn btn--primary" value="ok">Avisarme</button><button class="btn btn--ghost" value="cancelar" formnovalidate>Cancelar</button></div>
    </form>
  </dialog>`;
}

export function mount(el, { m, v, query }) {
  const t = m.tipologia(v);
  const pintarPlano = (planta) => {
    const cont = el.querySelector('#ficha-plano');
    cont.innerHTML = planoFicha(m, v, t, planta);
    montarPlano(cont, t, pintarPlano);
  };
  if (el.querySelector('#ficha-plano')) montarPlano(el.querySelector('#ficha-plano'), t, pintarPlano);
  montarBarraMovil(el);
  // Galería de la tipología: la miniatura pulsada pasa a la foto grande.
  el.querySelector('[data-gal-tipo]')?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-gal]');
    if (!b) return;
    const img = el.querySelector('[data-gal-main]');
    img.src = b.dataset.src; img.alt = b.dataset.titulo;
    el.querySelector('[data-gal-cap]').textContent = b.dataset.titulo;
    el.querySelectorAll('[data-gal]').forEach((x) => x.classList.toggle('is-on', x === b));
  });

  const dlg = el.querySelector('#dialogo-avisar');
  el.querySelector('[data-accion="avisarme"]')?.addEventListener('click', () => dlg.showModal());
  dlg.addEventListener('close', () => {
    if (dlg.returnValue === 'ok') aviso(`Te avisaremos si ${esc(v.id)} vuelve a estar disponible.`, { tipo: 'success' });
  });
  el.querySelector('[data-comparar]')?.addEventListener('change', (e) => {
    const r = comparar.alternar(v.id);
    if (!r.ok) { e.target.checked = false; aviso(`Puedes comparar hasta ${comparar.MAX_COMPARAR} viviendas.`); return; }
    if (r.ids.length >= 2) aviso(`<a href="${url(['comparar'], { ids: r.ids.join(',') })}">Comparar ${r.ids.length} viviendas</a>`);
  });
}
