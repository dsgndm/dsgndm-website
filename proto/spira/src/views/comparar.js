import { esc, precio, m2 } from '../format.js';
import { badgeEstado } from '../ui.js';
import { url } from '../router.js';

export function render({ m, query }) {
  const vs = (query.ids || '').split(',').map((id) => m.vivienda(id)).filter((v) => v && m.publica(v)).slice(0, 3);
  if (vs.length < 2) {
    return `<section class="empty"><p class="title-s">Elige al menos dos viviendas para comparar</p><a class="btn btn--primary" href="#/implantacion">Ir a las viviendas</a></section>`;
  }
  const filas = [
    ['Estado', (v) => badgeEstado(v.estado)],
    ['Tipo', (v) => esc(m.tipologia(v).nombre)],
    ...(m.zonas.size ? [['Fase', (v) => esc(m.zonas.get(v.zona)?.nombre || '—')]] : []),
    ...(m.esBloque ? [['Planta', (v) => esc(m.nivel(v.planta))], ['Puerta', (v) => esc(v.puerta || '—')], ['Terraza', (v) => m2(v.m2Terraza)]] : []),
    ['Dormitorios', (v) => v.dormitorios],
    ['Baños', (v) => v.banos],
    ['Superficie construida', (v) => m2(v.m2Construidos)],
    ['Superficie útil', (v) => m2(v.m2Utiles)],
    ...(m.esBloque ? [] : [['Parcela', (v) => m2(v.m2Parcela)], ['Jardín', (v) => m2(v.m2Jardin)]]),
    [m.esBloque ? 'Orientación' : 'Orientación del jardín', (v) => esc(v.orientacion || '—')],
    ...(m.esBloque ? [] : [['Piscina', (v) => (v.piscina ? 'Sí' : 'No')], ['Garaje', (v) => `${v.plazasGaraje ?? '—'} ${v.plazasGaraje === 1 ? 'plaza' : 'plazas'}`]]),
    ['Precio base', (v) => `<span class="price">${precio(v.precio)}</span>`],
  ];
  return `<section class="section">
    <a class="link link--back" href="#/implantacion">← Volver a las viviendas</a>
    <h1 class="title-l">Comparar viviendas</h1>
    <div class="table-wrap"><table class="table table--compare">
      <thead><tr><td></td>${vs.map((v) => `<th scope="col">${esc(v.id)}</th>`).join('')}</tr></thead>
      <tbody>
        ${filas.map(([n, f]) => `<tr><th scope="row">${n}</th>${vs.map((v) => `<td>${f(v)}</td>`).join('')}</tr>`).join('')}
        <tr><td></td>${vs.map((v) => `<td><a class="btn btn--secondary btn--s" href="${url(['vivienda', v.id])}">Ver vivienda</a></td>`).join('')}</tr>
      </tbody>
    </table></div>
  </section>`;
}
