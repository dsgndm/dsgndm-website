import { esc, estado, precio } from '../format.js';
import { masterplan } from './masterplan.js';

// Vista del edificio por plantas: a la izquierda el alzado esquemático (una banda por planta con
// sus viviendas y su estado) y a la derecha la planta elegida con cada vivienda clicable.
// Los contornos salen de plantas.json (en producción, de la capa CONF_VIVIENDA del DXF). Si la planta
// trae imagen (plano real), los contornos se dibujan encima, en las coordenadas de esa imagen.

// Promoción de varios bloques: cada portal tiene su edificio; se enseña uno cada vez.
export function zonaInicial(m, { seleccion = null, coincide = () => true } = {}) {
  const v = seleccion && m.vivienda(seleccion);
  if (v?.zona) return v.zona;
  const zs = [...m.zonas.keys()];
  return zs.find((z) => m.viviendas.some((x) => x.zona === z && x.estado === 'disponible' && coincide(x))) || zs[0];
}

export function nivelInicial(m, seleccion, zona = null) {
  const v = seleccion && m.vivienda(seleccion);
  if (v?.planta) return v.planta;
  const conDisp = m.plantas.niveles.slice().reverse().find((n) => m.viviendas.some((x) => x.planta === n.id && x.estado === 'disponible' && (!zona || x.zona === zona)));
  return conDisp?.id || m.plantas.niveles.at(-1).id;
}

function unidadesEn(m, nivel, zona = null) {
  return Object.entries(m.plantas.formas)
    .flatMap(([id, fs]) => fs.filter((f) => f.planta === nivel).map((f) => ({ v: m.vivienda(id), f })))
    .filter((x) => x.v && (!zona || x.v.zona === zona));
}

export function edificio(m, { coincide = () => true, seleccion = null, nivel = null, zona = null } = {}) {
  const P = m.plantas;
  if (P.porZona && !zona) zona = zonaInicial(m, { seleccion, coincide });
  const activo = P.niveles.find((n) => n.id === nivel) ? nivel : nivelInicial(m, seleccion, zona);
  const stack = P.niveles.map((n) => {
    const us = unidadesEn(m, n.id, zona).sort((a, b) => (a.v.puerta || a.v.id).localeCompare(b.v.puerta || b.v.id));
    const disp = us.filter((u) => u.v.estado === 'disponible' && coincide(u.v)).length;
    return `<li><button type="button" class="building__level ${n.id === activo ? 'is-active' : ''}" data-nivel="${esc(n.id)}" aria-pressed="${n.id === activo}">
      <span class="building__name">${esc(n.nombre)}</span>
      <span class="building__units">${us.map(({ v }) => `<span class="unit-chip unit-chip--${estado(v.estado).clase} ${coincide(v) ? '' : 'unit-chip--dim'}" title="${esc(v.id)} · ${estado(v.estado).etiqueta}">${esc(v.planta === n.id ? v.puerta || v.id : '↑')}</span>`).join('')}</span>
      <span class="building__count">${disp ? `${disp} ${disp === 1 ? 'libre' : 'libres'}` : 'Completa'}</span>
    </button></li>`;
  }).join('');

  const nv = P.niveles.find((n) => n.id === activo);
  const formas = unidadesEn(m, activo, zona).map(({ v, f }) => {
    const s = estado(v.estado);
    const publica = m.publica(v);
    const ok = coincide(v);
    const [lx, ly] = f.etiqueta;
    const sec = v.planta !== activo; // planta superior de un dúplex
    const etiqueta = `${m.nombre(v)}, ${m.tipologia(v).nombre}, ${s.etiqueta.toLowerCase()}${publica ? `, ${precio(v.precio)}` : ''}`;
    const clases = ['mp-lot', `mp-lot--${s.clase}`, ok ? '' : 'mp-lot--dim', seleccion === v.id ? 'mp-lot--selected' : ''].join(' ');
    const forma = `<polygon class="mp-lot__shape" points="${f.poligono}"/>
      <text class="mp-lot__id" x="${lx}" y="${ly}" text-anchor="middle">${esc(v.id)}</text>
      ${v.estado === 'disponible' && !sec ? `<circle class="mp-lot__libre" cx="${lx + v.id.length * (nv.imagen ? 11 : 5) + (nv.imagen ? 10 : 6)}" cy="${ly - (nv.imagen ? 24 : 11)}" r="${nv.imagen ? 7 : 4}"/>` : ''}
      <text class="mp-lot__state" x="${lx}" y="${ly + (nv.imagen ? 30 : 16)}" text-anchor="middle">${sec ? 'Dúplex · planta alta' : v.estado !== 'disponible' ? s.etiqueta : ''}</text>`;
    return publica
      ? `<a class="${clases}" href="#/vivienda/${esc(v.id)}" data-id="${esc(v.id)}" aria-label="${esc(etiqueta)}">${forma}</a>`
      : `<g class="${clases}" role="img" aria-label="${esc(etiqueta)}">${forma}</g>`;
  }).join('');

  const nz = zona && m.zonas.get(zona);
  return `<div class="building" data-building ${zona ? `data-zona-activa="${esc(zona)}"` : ''}>
    <ol class="building__stack" aria-label="Plantas ${nz ? `de ${esc(nz.nombre)}` : 'del edificio'}">${nz ? `<li class="building__zona">${esc(nz.nombre)}</li>` : ''}${stack}</ol>
    <div class="masterplan-wrap building__plan">
      <svg class="masterplan masterplan--floor ${nv.imagen ? 'masterplan--over' : ''}" viewBox="${P.viewBox}" role="group" aria-label="${esc(nv.nombre)}">
        <defs><pattern id="trama-reservada" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" class="mp-hatch-bg"/><line x1="0" y1="0" x2="0" y2="8" class="mp-hatch"/></pattern></defs>
        ${nv.imagen
          ? `<image class="floor-image" href="${esc(nv.imagen)}" width="${nv.ancho}" height="${nv.alto}"/>`
          : `<rect class="mp-ground" width="100%" height="100%"/>${nv.huella ? `<polygon class="floor-outline" points="${nv.huella}"/>` : ''}`}
        ${formas}
        ${nv.imagen ? '' : `<text class="floor-title" x="16" y="30">${esc(nv.nombre)}</text>`}
        ${P.norte ? `<g class="mp-north" transform="translate(${P.norte.x},${P.norte.y})"><path d="M0 -18 L8 8 L0 3 L-8 8 Z"/><text y="26" text-anchor="middle">N</text></g>` : ''}
      </svg>
    </div>
  </div>`;
}

// Plano del conjunto con un punto por portal (masterplan.portales): se elige portal y debajo
// aparece su edificio por plantas.
export function portales(m, { zona = null, coincide = () => true } = {}) {
  const P = m.masterplan.portales;
  const pins = [...m.zonas.values()].map((z, i) => {
    const pt = P.puntos[z.id];
    if (!pt) return '';
    const vs = m.viviendas.filter((v) => v.zona === z.id && m.publica(v));
    const libres = vs.filter((v) => v.estado === 'disponible' && coincide(v)).length;
    const clase = libres ? 'mp-lot--available' : 'mp-lot--sold';
    return `<button type="button" class="mp-lot mp-pin mp-portal ${clase} ${z.id === zona ? 'mp-lot--selected' : ''}" style="left:${(pt[0] / P.ancho * 100).toFixed(2)}%;top:${(pt[1] / P.alto * 100).toFixed(2)}%;--i:${i}" data-zona="${esc(z.id)}" aria-pressed="${z.id === zona}" aria-label="${esc(z.nombre)}, ${libres} ${libres === 1 ? 'vivienda libre' : 'viviendas libres'}">
      <span class="mp-pin__dot" aria-hidden="true"></span><span class="mp-portal__label" aria-hidden="true"><strong>${esc(z.nombre.replace('Bloque ', '').replace(' · Portal ', ''))}</strong><span class="mp-portal__n"> ${libres ? `${libres} ${libres === 1 ? 'libre' : 'libres'}` : 'Completo'}</span></span>
    </button>`;
  }).join('');
  return `<div class="masterplan-wrap masterplan-wrap--aerea masterplan-wrap--portales"><div class="aerea" style="aspect-ratio:${P.ancho}/${P.alto}" role="group" aria-label="Plano del conjunto. Elige un portal.">
    <img src="${esc(P.imagen)}" alt="" width="${P.ancho}" height="${P.alto}" loading="lazy">${pins}
  </div></div>`;
}

// Vista del conjunto según el tipo de promoción: edificio por plantas, bloques con portales o masterplan.
export function conjunto(m, opts = {}) {
  if (m.masterplan?.portales && m.plantas) {
    const zona = opts.zona && m.zonas.has(opts.zona) ? opts.zona : zonaInicial(m, opts);
    return `<div class="conjunto-portales" data-conjunto>${portales(m, { ...opts, zona })}${edificio(m, { ...opts, zona })}</div>`;
  }
  return m.plantas ? edificio(m, opts) : masterplan(m, opts);
}

// Para usos sin estado externo (portada): cambia de portal o de planta en el sitio.
export function montarConjunto(raiz, m, opts = {}) {
  if (!m.plantas) return;
  raiz.addEventListener('click', (e) => {
    const z = e.target.closest('[data-zona]');
    if (z && z.closest('[data-conjunto]')) {
      z.closest('[data-conjunto]').outerHTML = conjunto(m, { ...opts, zona: z.dataset.zona });
      raiz.querySelector(`[data-zona="${z.dataset.zona}"]`)?.focus();
      return;
    }
    const b = e.target.closest('[data-nivel]');
    if (!b) return;
    const cont = b.closest('[data-building]');
    cont.outerHTML = edificio(m, { ...opts, nivel: b.dataset.nivel, zona: cont.dataset.zonaActiva || null });
    raiz.querySelector(`[data-nivel="${b.dataset.nivel}"]`)?.focus();
  });
}

// ---------- Web de Spira: el edificio se elige en la planta ----------
// Pestañas de planta encima y la planta debajo: el plano del arquitecto tal cual (sin contornos) o,
// si no hay plano, el esquema de plantas.json. Cada vivienda lleva solo su rótulo para identificarla;
// la elegida en naranja. Todo sale de plantas.json.
// Nombre corto en el rótulo: sin «P-» ni el portal delante (A1-1A → 1A), que ya se ve arriba.
const corta = (v) => (v.zona && v.id.startsWith(`${v.zona}-`) ? v.id.slice(v.zona.length + 1) : v.id.replace(/^P-/, ''));

// De abajo arriba, como se cuentan las plantas (algunas promociones las listan desde la más alta).
const deAbajoArriba = (P) => (/baja|^PB$|^P?0$/i.test(`${P.niveles[0].id} ${P.niveles[0].nombre}`) ? P.niveles : P.niveles.slice().reverse());

export function plantaReferencia(m, v, { zona = null, nivel = null } = {}) {
  const P = m.plantas;
  const nv = P.niveles.find((n) => n.id === (nivel || v?.planta));
  if (!nv) return '';
  const [, , vbW, vbH] = P.viewBox.split(/\s+/).map(Number);
  const ancho = nv.imagen ? nv.ancho : vbW, alto = nv.imagen ? nv.alto : vbH;
  const us = unidadesEn(m, nv.id, zona); // incluye la planta alta de los dúplex
  // Rótulos en HTML colocados en % sobre el plano: el mismo tamaño de letra sea cual sea su escala.
  const rotulos = us.map(({ v: x, f }) => {
    const [lx, ly] = f.etiqueta; const s = estado(x.estado);
    const etiqueta = `${m.nombre(x)}, ${s.etiqueta.toLowerCase()}${m.publica(x) ? `, ${precio(x.precio)}` : ''}`;
    return `<a class="mp-lot pl-ref__r pl-ref__r--${s.clase}${x.id === v?.id ? ' mp-lot--selected' : ''}" href="#/vivienda/${esc(x.id)}" data-id="${esc(x.id)}" aria-label="${esc(etiqueta)}" style="left:${(lx / ancho * 100).toFixed(2)}%;top:${(ly / alto * 100).toFixed(2)}%">${esc(corta(x))}</a>`;
  }).join('');
  const fondo = nv.imagen
    ? `<img src="${esc(nv.imagen)}" alt="Plano de la ${esc(nv.nombre.toLowerCase())}" width="${nv.ancho}" height="${nv.alto}" loading="lazy">`
    : `<svg viewBox="${P.viewBox}" aria-hidden="true">${nv.huella ? `<polygon class="pl-ref__huella" points="${nv.huella}"/>` : ''}${us.map(({ f }) => `<polygon class="pl-ref__forma" points="${f.poligono}"/>`).join('')}</svg>`;
  return `<div class="pl-ref__img${nv.imagen ? '' : ' pl-ref__img--esquema'}" role="group" aria-label="${esc(nv.nombre)}">${fondo}${rotulos}</div>`;
}

export function edificioSpira(m, { seleccion = null, zona = null, coincide = () => true, enFicha = false } = {}) {
  const P = m.plantas;
  if (P.porZona && !zona) zona = zonaInicial(m, { seleccion, coincide });
  const v = seleccion && m.vivienda(seleccion);
  const activo = v?.planta || nivelInicial(m, null, zona);
  const nz = zona && m.zonas.get(zona);
  const libresEn = (n) => unidadesEn(m, n.id, zona).filter((u) => u.v.planta === n.id && u.v.estado === 'disponible').length;
  const niveles = deAbajoArriba(P).filter((n) => unidadesEn(m, n.id, zona).some((u) => u.v.planta === n.id));
  const nv = P.niveles.find((n) => n.id === activo);
  const pestanas = enFicha ? '' : `<div class="pl-tabs" role="tablist" aria-label="Plantas${nz ? ` de ${esc(nz.nombre)}` : ''}">${niveles.map((n) => {
    const l = libresEn(n);
    return `<button type="button" role="tab" class="pl-tab${n.id === activo ? ' is-on' : ''}${l ? '' : ' is-completa'}" data-planta-ir="${esc(n.id)}" aria-selected="${n.id === activo}" title="${esc(n.nombre)} · ${l ? `${l} ${l === 1 ? 'libre' : 'libres'}` : 'completa'}">${esc(n.nombre.replace(/^Planta /, '').replace(/^baja$/, 'Baja'))}</button>`;
  }).join('')}</div>`;
  const l = nv ? libresEn(nv) : 0;
  // Varios bloques: el plano del conjunto (elegir portal) al lado de la planta.
  const emp = m.masterplan?.portales ? `<div class="ed-spira__emp"><h3 class="ed-spira__t">${enFicha ? esc(m.promo.nombre) : 'Elige el portal'}</h3><p class="ed-spira__m">${m.zonas.size} portales</p>${portales(m, { zona, coincide })}</div>` : '';
  return `<div class="ed-spira${emp ? ' ed-spira--portales' : ''}" data-ed-spira>
    ${emp}
    <div class="ed-spira__pl">
      <h3 class="ed-spira__t">${esc(nz ? `${nz.nombre} · ${nv?.nombre || ''}` : nv?.nombre || '')}</h3>
      <p class="ed-spira__m">${l ? `${l} ${l === 1 ? 'vivienda libre' : 'viviendas libres'}` : 'Planta completa'}</p>
      ${pestanas}
      <div id="impl-planta">${plantaReferencia(m, v, { zona, nivel: activo })}</div>
    </div>
  </div>`;
}
