// Tarjeta de promoción de la web de Spira (inicio y Promociones). Poca información y la útil:
// precio desde destacado sobre la foto, libres en la foto, nombre, lugar, tipo y promotora (solo el nombre).
import { esc, precio } from './format.js';
import { TIPO_PROMO } from './indice.js';

export function tarjetaPromo(x) {
  const p = x.promo;
  const pr = x.promotora;
  const libres = x.disponibles;
  const ico = (d) => `<svg class="l-promo__ico" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  return `<li class="l-promo">
    <a class="l-promo__link" href="configurador.html?p=${encodeURIComponent(x.id)}&desde=spira">
      <span class="l-promo__media">${x.imagen ? `<img src="${esc(x.imagen)}" alt="" loading="lazy">` : ''}
        <span class="l-promo__stock${libres ? '' : ' is-agotada'}">${libres ? `${libres} ${libres === 1 ? 'libre' : 'libres'} de ${x.total}` : 'Todas vendidas o reservadas'}</span>
      </span>
      ${x.desde != null ? `<span class="l-promo__price"><small>Desde</small>${precio(x.desde)}</span>` : ''}
      <span class="l-promo__body">
        <span class="l-promo__name">${esc(p.nombre)}</span>
        <span class="l-promo__line">${ico('<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0113 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>')}${esc(p.ubicacion)}</span>
        <span class="l-promo__line">${ico('<path d="M4 20V10l8-6 8 6v10"/><path d="M10 20v-5h4v5"/>')}${esc(TIPO_PROMO[p.tipo] || '')}</span>
        <span class="l-promo__foot">
          <span class="l-promo__org">${esc(pr?.nombre || p.promotora || '')}</span>
          <span class="l-promo__go" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>
        </span>
      </span>
    </a>
  </li>`;
}

// Categoría de vivienda para filtrar: los chalets (aislado, pareado, adosado) van juntos.
export const TIPO_VIVIENDA = { casa: 'Casas', piso: 'Pisos', bajo: 'Bajos con jardín', atico: 'Áticos', duplex: 'Dúplex' };
export const tipoVivienda = (cat) => (['aislado', 'pareado', 'adosado'].includes(cat) ? 'casa' : cat);
