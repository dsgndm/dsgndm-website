import { esc, estado, precio } from '../format.js';
import { emplazamiento } from './emplazamiento.js';

// Masterplan clicable. Si la promoción tiene render aéreo (masterplan.imagen) se usa de fondo;
// si no, se dibuja un esquema. Cada parcela es un enlace accesible con teclado.
// Vista aérea: foto de la urbanización con un punto por vivienda (masterplan.aerea.puntos, en px de la imagen).
function aerea(m, { coincide = () => true, seleccion = null } = {}) {
  const a = m.masterplan.aerea;
  const puntos = m.viviendas.map((v, i) => {
    const pt = a.puntos[v.id];
    if (!pt) return '';
    const t = m.tipologia(v);
    const s = estado(v.estado);
    const publica = m.publica(v);
    const etiqueta = `${v.id}, ${t.nombre.toLowerCase()}, ${s.etiqueta.toLowerCase()}${publica ? `, ${precio(v.precio)}` : ''}`;
    const clases = ['mp-lot', 'mp-pin', `mp-lot--${s.clase}`, coincide(v) ? '' : 'mp-lot--dim', seleccion === v.id ? 'mp-lot--selected' : ''].join(' ');
    const estilo = `left:${(pt[0] / a.ancho * 100).toFixed(2)}%;top:${(pt[1] / a.alto * 100).toFixed(2)}%;--i:${i}`;
    const dentro = `<span class="mp-pin__dot" aria-hidden="true"></span><span class="mp-pin__id" aria-hidden="true">${esc(v.id.replace('P-', ''))}</span>`;
    return publica
      ? `<a class="${clases}" style="${estilo}" href="#/vivienda/${esc(v.id)}" data-id="${esc(v.id)}" aria-label="${esc(etiqueta)}">${dentro}</a>`
      : `<span class="${clases}" style="${estilo}" role="img" aria-label="${esc(etiqueta)}">${dentro}</span>`;
  }).join('');
  return `<div class="masterplan-wrap masterplan-wrap--aerea"><div class="aerea" style="aspect-ratio:${a.ancho}/${a.alto}" role="group" aria-label="Vista aérea de la urbanización. Cada punto es una vivienda.">
    <img src="${esc(a.imagen)}" alt="" width="${a.ancho}" height="${a.alto}" loading="lazy">
    ${puntos}
  </div></div>`;
}

export function masterplan(m, opts = {}) {
  const mp = m.masterplan;
  // Para elegir casa, el plano de emplazamiento; la aérea queda como imagen (portada, ficha).
  if (mp.emplazamiento && opts.vista !== 'aerea') return emplazamiento(m, opts);
  if (mp.aerea) return aerea(m, opts);
  const { coincide = () => true, seleccion = null } = opts;
  const fondo = mp.imagen
    ? `<image href="${esc(mp.imagen)}" x="0" y="0" width="100%" height="100%" preserveAspectRatio="xMidYMid slice"/>`
    : `<rect class="mp-ground" width="100%" height="100%"/>
       ${(mp.zonasVerdes || []).map((z) => `<path class="mp-green" d="${z.d}"/>`).join('')}
       ${(mp.calles || []).map((c) => `<path class="mp-street" d="${c.d}"/>`).join('')}
       ${(mp.calles || []).map((c) => {
         const nums = c.d.match(/[\d.]+/g).map(Number);
         return `<text class="mp-street-label" x="600" y="${(nums[1] + nums[3]) / 2 + 5}" text-anchor="middle">${esc(c.nombre)}</text>`;
       }).join('')}`;

  const parcelas = m.viviendas.map((v) => {
    const f = mp.parcelas[v.id];
    if (!f) return '';
    const t = m.tipologia(v);
    const s = estado(v.estado);
    const publica = m.publica(v);
    const ok = coincide(v);
    const [lx, ly] = f.etiqueta;
    const xs = f.poligono.split(/[\s,]+/).filter((_, i) => i % 2 === 0).map(Number);
    const ancho = Math.max(...xs) - Math.min(...xs);
    const etiqueta = `${v.id}, ${t.nombre.toLowerCase()}, ${s.etiqueta.toLowerCase()}${publica ? `, ${precio(v.precio)}` : ''}`;
    const clases = ['mp-lot', `mp-lot--${s.clase}`, ok ? '' : 'mp-lot--dim', seleccion === v.id ? 'mp-lot--selected' : ''].join(' ');
    const forma = `
      <polygon class="mp-lot__shape" points="${f.poligono}"/>
      ${f.huella ? `<polygon class="mp-lot__house" points="${f.huella}"/>` : ''}
      ${f.piscina ? `<polygon class="mp-lot__pool" points="${f.piscina}"/>` : ''}
      <text class="mp-lot__id" x="${lx}" y="${ly}" text-anchor="middle">${esc(v.id.replace('P-', ''))}</text>
      ${v.estado !== 'disponible' && ancho >= 80 ? `<text class="mp-lot__state" x="${lx}" y="${ly + 16}" text-anchor="middle">${s.etiqueta}</text>` : ''}`;
    // Las bloqueadas se ven como vendidas y no abren ficha.
    return publica
      ? `<a class="${clases}" href="#/vivienda/${esc(v.id)}" data-id="${esc(v.id)}" aria-label="${esc(etiqueta)}">${forma}</a>`
      : `<g class="${clases}" aria-label="${esc(etiqueta)}" role="img">${forma}</g>`;
  }).join('');

  const n = mp.norte;
  return `<div class="masterplan-wrap"><svg class="masterplan" viewBox="${mp.viewBox}" role="group" aria-label="Plano de la urbanización">
    <defs>
      <pattern id="trama-reservada" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="8" height="8" class="mp-hatch-bg"/><line x1="0" y1="0" x2="0" y2="8" class="mp-hatch"/>
      </pattern>
    </defs>
    ${fondo}
    ${parcelas}
    ${n ? `<g class="mp-north" transform="translate(${n.x},${n.y})"><path d="M0 -18 L8 8 L0 3 L-8 8 Z"/><text y="26" text-anchor="middle">N</text></g>` : ''}
  </svg></div>`;
}

export function leyenda() {
  return `<ul class="legend" aria-label="Leyenda">
    ${['disponible', 'reservada', 'vendida'].map((e) => {
      const s = estado(e);
      return `<li><span class="legend__swatch legend__swatch--${s.clase}" aria-hidden="true"></span>${s.etiqueta}</li>`;
    }).join('')}
  </ul>`;
}
