// Listado de promociones: la entrada cuando la web no lleva ?p=<id>.
import { esc, precio, plural } from '../format.js';
import { TIPO_PROMO } from '../indice.js';

export function render(indice) {
  return `<section class="listing">
    <header class="listing__head">
      <h1 class="title-xl">Descubre hoy tu nueva casa</h1>
      <p class="lead text-muted">${indice.promotoraDatos?.descripcion ? `${esc(indice.promotoraDatos.descripcion)} ` : ''}${plural(indice.lista.length, 'promoción', 'promociones')} en venta. Elige una para ver sus viviendas, planos, acabados y precios.</p>
    </header>
    <ul class="cards cards--promos">${indice.lista.map(tarjeta).join('')}</ul>
  </section>`;
}

function tarjeta(x) {
  const p = x.promo;
  const agotada = x.disponibles === 0;
  return `<li class="card card--promo">
    <a class="card__link" href="?p=${encodeURIComponent(x.id)}">
      ${x.imagen
        ? `<img class="card__media" src="${esc(x.imagen)}" alt="" loading="lazy">`
        : `<div class="card__media media-placeholder" aria-hidden="true"><span>Render pendiente</span></div>`}
      <div class="card__body">
        <p class="eyebrow">${esc(p.ubicacion)}</p>
        <h2 class="title-m">${esc(p.nombre)}</h2>
        <p class="text-muted text-s">${esc(TIPO_PROMO[p.tipo] || '')} · ${plural(x.total, 'vivienda', 'viviendas')} · entrega prevista ${esc(p.entregaPrevista)}</p>
        <div class="row row--between">
          <span class="status status--${agotada ? 'sold' : 'available'}"><span class="status__icon" aria-hidden="true"></span>${agotada ? 'Sin viviendas disponibles' : plural(x.disponibles, 'disponible', 'disponibles')}</span>
          ${x.desde != null ? `<span><span class="label">Desde</span> <strong class="price">${precio(x.desde)}</strong></span>` : ''}
        </div>
        <div class="availability" aria-hidden="true">
          <span style="flex:${x.vendidas}" class="availability--sold"></span><span style="flex:${x.reservadas}" class="availability--reserved"></span><span style="flex:${x.disponibles}" class="availability--available"></span>
        </div>
      </div>
    </a>
  </li>`;
}
