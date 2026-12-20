import { esc, precio, plural } from '../format.js';
import { pasos, cabeceraPaso } from '../ui.js';
import { url } from '../router.js';

// Paso 1 cuando la promoción tiene varios tipos de casa (aislados, pareados, adosados…):
// el tipo fija presupuesto y tamaño, así que se elige antes que la casa concreta.

const rango = (r, f = (x) => x, unidad = '') => {
  if (!r) return null;
  return r[0] === r[1] ? `${f(r[0])}${unidad}` : `${f(r[0])} a ${f(r[1])}${unidad}`;
};
const n = (x) => Math.round(x).toLocaleString('es-ES');

function cifras(g, m) {
  return [
    { etiqueta: 'construidos', valor: rango(g.m2, n, ' m²') },
    !m.esBloque && { etiqueta: 'de parcela', valor: rango(g.parcela, n, ' m²') },
    m.esBloque && g.terraza && { etiqueta: 'de terraza', valor: rango(g.terraza, n, ' m²') },
    { etiqueta: g.dormitorios?.[1] === 1 ? 'dormitorio' : 'dormitorios', valor: rango(g.dormitorios) },
    { etiqueta: g.banos?.[1] === 1 ? 'baño' : 'baños', valor: rango(g.banos) },
  ].filter((c) => c && c.valor);
}

export function render({ m }) {
  const gs = m.tiposCompra();
  const total = gs.reduce((s, g) => s + g.total, 0);
  const casa = m.esBloque ? 'vivienda' : 'casa';
  return `${pasos('tipo', { m })}
  ${cabeceraPaso({
    titulo: `¿Qué tipo de ${casa} buscas?`,
    meta: `${m.promo.nombre} · ${plural(gs.length, 'tipo', 'tipos')} · ${plural(total, 'vivienda', 'viviendas')}`,
  })}
  <ul class="tipos">
    ${gs.map((g) => {
      const agotado = !g.disponibles;
      return `<li class="tipo${agotado ? ' tipo--agotado' : ''}">
        <a class="tipo__link" href="${url(['implantacion'], { tipo: g.id })}" aria-label="Ver ${esc(g.nombre.toLowerCase())}, desde ${precio(g.desde)}">
          <div class="tipo__media">${g.imagen
            ? `<img src="${esc(g.imagen)}" alt="" loading="lazy">${m.promo.imagenesIlustrativas ? '<span class="media-tag">Imagen ilustrativa</span>' : ''}`
            : `<span class="media-placeholder">${esc(g.nombre)}</span>`}</div>
          <div class="tipo__body">
            <div class="tipo__head">
              <h2 class="title-m">${esc(g.nombre)}</h2>
              <p class="tipo__stock">${agotado ? 'Todas vendidas o reservadas' : `${g.disponibles} ${g.disponibles === 1 ? 'libre' : 'libres'} de ${g.total}`}</p>
            </div>
            <p class="tipo__price"><span class="text-muted">Desde</span> <strong class="price price--l">${precio(g.desde)}</strong></p>
            <dl class="specs">${cifras(g, m).map((c) => `<div><dt>${esc(c.etiqueta)}</dt><dd>${esc(c.valor)}</dd></div>`).join('')}</dl>
            <span class="btn ${agotado ? 'btn--secondary' : 'btn--primary'} btn--l btn--block btn--next">Ver ${esc(g.nombre.toLowerCase())}</span>
          </div>
        </a>
      </li>`;
    }).join('')}
  </ul>

  <section class="section section--tight tipos-tabla" aria-labelledby="tipos-cmp">
    <h2 id="tipos-cmp" class="title-m">Compara los tipos de un vistazo</h2>
    <div class="table-wrap"><table class="table">
      <thead><tr><th scope="col">Tipo</th><th scope="col">Construidos</th>${m.esBloque ? '<th scope="col">Terraza</th>' : '<th scope="col">Parcela</th>'}<th scope="col">Dormitorios</th><th scope="col">Baños</th><th scope="col">Libres</th><th scope="col" class="num">Desde</th></tr></thead>
      <tbody>${gs.map((g) => `<tr>
        <th scope="row"><a class="link" href="${url(['implantacion'], { tipo: g.id })}">${esc(g.nombre)}</a></th>
        <td>${rango(g.m2, n, ' m²') || 'No aplica'}</td>
        <td>${(m.esBloque ? rango(g.terraza, n, ' m²') : rango(g.parcela, n, ' m²')) || 'Sin terraza'}</td>
        <td>${rango(g.dormitorios) || ''}</td><td>${rango(g.banos) || ''}</td>
        <td>${g.disponibles} de ${g.total}</td>
        <td class="num price">${precio(g.desde)}</td>
      </tr>`).join('')}</tbody>
    </table></div>
    <p class="tipos__todas"><a class="link" href="${url(['implantacion'], { tipo: 'todos' })}">Prefiero ver todas las viviendas en el plano</a></p>
  </section>`;
}
