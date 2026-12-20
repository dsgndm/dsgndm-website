import { esc, precio, estado } from '../format.js';

// Plano de emplazamiento con lenguaje de plano de arquitecto: tinta sobre papel, líneas continuas
// con jerarquía de grosores, planta de cubiertas, símbolos de árbol y rótulos técnicos.
// La geometría vive en masterplan.json → emplazamiento (unidades de dibujo; metrosPorUnidad para cotas)
// y la genera el importador a partir de los contornos del plano del arquitecto.
// El estado no se pinta con colores pastel: libre = número en tinta con punto verde,
// reservada = parcela tramada, vendida = gris. La casa elegida es lo único en naranja.

const K = '#1A1D24';
const PAPEL = '#FDFDFB';
const P = (p) => p.map((q) => q.join(',')).join(' ');
const caja = (p) => {
  const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
  const x = Math.min(...xs), y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
};
const metros = (u, M) => `${(u * M).toFixed(2).replace('.', ',')} m`;

const arbol = (x, y, r) => `<g class="emp-arbol"><circle cx="${x}" cy="${y}" r="${r}"/><circle cx="${x}" cy="${y}" r="${(r * 0.62).toFixed(1)}" class="emp-fino"/><path d="M${x - 2.5} ${y}h5M${x} ${y - 2.5}v5"/></g>`;

function cotaH(x1, x2, y, t) {
  return `<g class="emp-cota"><line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}"/><line x1="${x1}" y1="${y - 5}" x2="${x1}" y2="${y + 9}"/><line x1="${x2}" y1="${y - 5}" x2="${x2}" y2="${y + 9}"/><path d="M${x1 - 3} ${y + 3}l6 -6M${x2 - 3} ${y + 3}l6 -6"/><text x="${(x1 + x2) / 2}" y="${y - 5}" text-anchor="middle">${t}</text></g>`;
}
function cotaV(x, y1, y2, t) {
  return `<g class="emp-cota"><line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}"/><line x1="${x - 9}" y1="${y1}" x2="${x + 5}" y2="${y1}"/><line x1="${x - 9}" y1="${y2}" x2="${x + 5}" y2="${y2}"/><path d="M${x - 3} ${y1 + 3}l6 -6M${x - 3} ${y2 + 3}l6 -6"/><text transform="translate(${x + 13},${(y1 + y2) / 2}) rotate(-90)" text-anchor="middle">${t}</text></g>`;
}

function fondo(e) {
  const a = e.anillo, r1 = { rx: a.rx + a.ancho / 2, ry: a.ry + a.ancho / 2 }, r0 = { rx: a.rx - a.ancho / 2, ry: a.ry - a.ancho / 2 };
  const ac = caja(e.acceso), pc = e.piscina, pd = caja(e.padel), ap = caja(e.aparcamiento);
  const [W] = e.viewBox;
  const rt = e.rotulos || {};
  let s = `<rect width="${W}" height="${e.viewBox[1]}" fill="${PAPEL}"/>
  <g class="emp-l1"><line x1="0" y1="786" x2="${W}" y2="786"/><line x1="0" y1="852" x2="${W}" y2="852"/></g>
  <g class="emp-l0"><line x1="0" y1="792" x2="${W}" y2="792"/><line x1="0" y1="846" x2="${W}" y2="846"/></g>
  ${rt.calle ? `<text class="emp-rot" x="120" y="824">${esc(rt.calle.toUpperCase())}</text>` : ''}
  ${rt.orientacion ? `<text class="emp-rot" x="${W / 2}" y="24" text-anchor="middle">${esc(rt.orientacion.toUpperCase())}</text>` : ''}
  <polygon points="${P(e.recinto)}" fill="url(#emp-punteo)" class="emp-linde"/>`;
  const rc = caja(e.recinto);
  for (let x = rc.x + 30, i = 0; x < rc.x + rc.w - 20; x += 52, i++) s += arbol(x + (i % 3) * 4, rc.y + 14, 9 + (i % 4));
  s += `<ellipse cx="${a.cx}" cy="${a.cy}" rx="${r1.rx + 7}" ry="${r1.ry + 7}" fill="${PAPEL}" class="emp-l0"/>
  <ellipse cx="${a.cx}" cy="${a.cy}" rx="${r1.rx}" ry="${r1.ry}" fill="${PAPEL}" class="emp-l1"/>
  <rect x="${ac.x}" y="${a.cy + r1.ry - 6}" width="${ac.w}" height="${786 - a.cy - r1.ry + 6}" fill="${PAPEL}"/>
  <g class="emp-l1"><line x1="${ac.x}" y1="${a.cy + r1.ry - 2}" x2="${ac.x}" y2="786"/><line x1="${ac.x + ac.w}" y1="${a.cy + r1.ry - 2}" x2="${ac.x + ac.w}" y2="786"/></g>
  <ellipse cx="${a.cx}" cy="${a.cy}" rx="${r0.rx}" ry="${r0.ry}" fill="url(#emp-punteo)" class="emp-l1"/>
  <ellipse cx="${a.cx}" cy="${a.cy}" rx="${r0.rx - 7}" ry="${r0.ry - 7}" fill="none" class="emp-l0"/>
  <path d="M${a.cx - 40} ${a.cy - a.ry + 3} l12 -5 v10z M${a.cx + 40} ${a.cy + a.ry - 3} l-12 5 v-10z" fill="${K}"/>
  <line x1="${ac.x - 6}" y1="760" x2="${ac.x + ac.w + 6}" y2="760" stroke="${K}" stroke-width="3"/>
  <text class="emp-rot emp-rot--s" x="${ac.x + ac.w + 16}" y="764">ACCESO RODADO</text>`;
  // Zona común
  const piscina = (k) => `M${pc.cx - 70 + k} ${pc.cy} C ${pc.cx - 70 + k} ${pc.cy - 40 + k}, ${pc.cx + 10} ${pc.cy - 44 + k}, ${pc.cx + 30 - k / 2} ${pc.cy - 24 + k} C ${pc.cx + 60 - k} ${pc.cy - 6}, ${pc.cx + 70 - k} ${pc.cy + 30 - k}, ${pc.cx + 20} ${pc.cy + 34 - k} C ${pc.cx - 20} ${pc.cy + 38 - k}, ${pc.cx - 70 + k} ${pc.cy + 36 - k}, ${pc.cx - 70 + k} ${pc.cy}Z`;
  const camino = `M${a.cx} ${a.cy + r0.ry - 8} C ${a.cx - 10} ${pc.cy + 75}, ${pc.cx + 15} ${pc.cy + 75}, ${pc.cx + 5} ${pc.cy + 57} M${a.cx} ${a.cy + r0.ry - 8} C ${a.cx + 20} ${pd.y + pd.h + 40}, ${pd.x + pd.w / 2 - 5} ${pd.y + pd.h + 40}, ${pd.x + pd.w / 2} ${pd.y + pd.h + 4} M${pc.cx + 5} ${pc.cy - 57} C ${pc.cx + 25} ${pd.y - 56}, ${pd.x + pd.w / 2 - 35} ${pd.y - 56}, ${pd.x + pd.w / 2} ${pd.y - 1}`;
  s += `<path d="${camino}" fill="none" stroke="${K}" stroke-width="9"/><path d="${camino}" fill="none" stroke="${PAPEL}" stroke-width="7.6"/>
  <rect x="${pc.cx - 92}" y="${pc.cy - 56}" width="184" height="112" fill="url(#emp-tarima)" class="emp-l0"/>
  <path d="${piscina(0)}" fill="#F4F9FC" stroke="${K}" stroke-width="1.4"/>
  <path d="${piscina(8)}" fill="url(#emp-agua)" class="emp-l0"/>
  <text class="emp-rot emp-rot--s" x="${pc.cx - 10}" y="${pc.cy + 4}" text-anchor="middle">PISCINA</text>
  <rect x="${pd.x}" y="${pd.y}" width="${pd.w}" height="${pd.h}" fill="${PAPEL}" stroke="${K}" stroke-width="1.2"/>
  <rect x="${pd.x + 6}" y="${pd.y + 5}" width="${pd.w - 12}" height="${pd.h - 10}" fill="none" class="emp-l0"/>
  <line x1="${pd.x + pd.w / 2}" y1="${pd.y - 4}" x2="${pd.x + pd.w / 2}" y2="${pd.y + pd.h + 4}" stroke="${K}" stroke-width="1.2"/>
  <g class="emp-l0"><line x1="${pd.x + pd.w * .27}" y1="${pd.y + 5}" x2="${pd.x + pd.w * .27}" y2="${pd.y + pd.h - 5}"/><line x1="${pd.x + pd.w * .73}" y1="${pd.y + 5}" x2="${pd.x + pd.w * .73}" y2="${pd.y + pd.h - 5}"/><line x1="${pd.x + pd.w * .27}" y1="${pd.y + pd.h / 2}" x2="${pd.x + pd.w * .73}" y2="${pd.y + pd.h / 2}"/></g>
  <text class="emp-rot emp-rot--s" x="${pd.x + pd.w}" y="${pd.y - 8}" text-anchor="end">PÁDEL</text>`;
  for (const [x, y] of [[pc.cx - 95, pc.cy - 65], [pc.cx - 75, pc.cy + 57], [pd.x + 140, pd.y - 30], [pd.x + 120, pd.y + 110], [pc.cx - 45, pc.cy - 117], [pd.x + 95, pd.y - 76], [pc.cx - 85, pc.cy + 5], [pd.x + 150, pd.y + 40]]) s += arbol(x, y, 12);
  s += `<rect x="${ap.x}" y="${ap.y}" width="${ap.w}" height="${ap.h}" fill="${PAPEL}" class="emp-l1"/><g class="emp-l0">${[1, 2, 3, 4, 5].map((i) => `<line x1="${ap.x + i * ap.w / 6}" y1="${ap.y}" x2="${ap.x + i * ap.w / 6}" y2="${ap.y + ap.h * .4}"/><line x1="${ap.x + i * ap.w / 6}" y1="${ap.y + ap.h * .6}" x2="${ap.x + i * ap.w / 6}" y2="${ap.y + ap.h}"/>`).join('')}</g>
  ${rt.aparcamiento ? `<text class="emp-rot emp-rot--s" x="${ap.x + ap.w / 2}" y="${ap.y + ap.h / 2 + 4}" text-anchor="middle">${esc(rt.aparcamiento.toUpperCase())}</text>` : ''}`;
  return s;
}

function cubierta(hb, aislada) {
  let s = `<rect x="${hb.x}" y="${hb.y}" width="${hb.w}" height="${hb.h}" class="emp-casa"/>`;
  if (aislada) {
    const i = hb.h / 2;
    s += `<polygon points="${hb.x},${hb.y + hb.h} ${hb.x + i},${hb.y + i} ${hb.x + hb.w - i},${hb.y + i} ${hb.x + hb.w},${hb.y + hb.h}" fill="url(#emp-trama)"/>
    <path d="M${hb.x} ${hb.y}L${hb.x + i} ${hb.y + i}H${hb.x + hb.w - i}L${hb.x + hb.w} ${hb.y}M${hb.x} ${hb.y + hb.h}L${hb.x + i} ${hb.y + i}M${hb.x + hb.w - i} ${hb.y + i}L${hb.x + hb.w} ${hb.y + hb.h}" class="emp-cumbrera"/>`;
  } else {
    s += `<rect x="${hb.x + hb.w / 2}" y="${hb.y}" width="${hb.w / 2}" height="${hb.h}" fill="url(#emp-trama)"/><line x1="${hb.x + hb.w / 2}" y1="${hb.y}" x2="${hb.x + hb.w / 2}" y2="${hb.y + hb.h}" class="emp-cumbrera"/>`;
  }
  return s;
}

function parcela(m, v, e, { coincide, seleccion }) {
  const f = e.parcelas[v.id];
  if (!f) return '';
  const M = e.metrosPorUnidad || 0.1;
  const t = m.tipologia(v);
  const s = estado(v.estado);
  const publica = m.publica(v);
  const pb = caja(f.parcela), hb = caja(f.huella);
  const aislada = !!f.piscina || t.categoria === 'aislado';
  const ac = f.acceso || 's';
  let d = `<rect x="${pb.x}" y="${pb.y}" width="${pb.w}" height="${pb.h}" class="emp-parcela"/>`;
  if (ac === 'e') d += `<rect x="${hb.x + hb.w}" y="${hb.y + hb.h - 30}" width="${pb.x + pb.w - hb.x - hb.w}" height="26" fill="url(#emp-grava)" class="emp-l0"/><rect x="${hb.x - 18}" y="${hb.y + 8}" width="18" height="${hb.h - 16}" fill="url(#emp-tarima)" class="emp-l0"/>`;
  if (ac === 'o') d += `<rect x="${pb.x}" y="${hb.y + hb.h - 30}" width="${hb.x - pb.x}" height="26" fill="url(#emp-grava)" class="emp-l0"/><rect x="${hb.x + hb.w}" y="${hb.y + 8}" width="18" height="${hb.h - 16}" fill="url(#emp-tarima)" class="emp-l0"/>`;
  if (ac === 's') d += `<rect x="${hb.x + hb.w * .55}" y="${hb.y + hb.h}" width="${hb.w * .35}" height="${pb.y + pb.h - hb.y - hb.h}" fill="url(#emp-grava)" class="emp-l0"/><rect x="${hb.x + 4}" y="${hb.y - 14}" width="${hb.w - 8}" height="14" fill="url(#emp-tarima)" class="emp-l0"/>`;
  if (f.piscina) { const q = caja(f.piscina); d += `<rect x="${q.x - 4}" y="${q.y - 4}" width="${q.w + 8}" height="${q.h + 8}" fill="${PAPEL}" class="emp-l0"/><rect x="${q.x}" y="${q.y}" width="${q.w}" height="${q.h}" fill="url(#emp-agua)" stroke="${K}" stroke-width="1.1"/>`; }
  if (aislada) d += arbol(pb.x + (ac === 'e' ? 22 : pb.w - 22), pb.y + pb.h - 22, 11) + arbol(pb.x + (ac === 'e' ? 20 : pb.w - 20), pb.y + 32, 8);
  d += cubierta(hb, aislada);
  if (aislada && v.m2Parcela) d += `<text class="emp-rot emp-rot--s" x="${pb.x + pb.w / 2}" y="${pb.y + 16}" text-anchor="middle">PARCELA ${v.m2Parcela} m²</text>`;
  const lx = pb.x + pb.w / 2, ly = aislada ? hb.y + hb.h + 28 : pb.y + pb.h - 18;
  d += `<g class="emp-num" transform="translate(${lx},${ly})"><circle r="13"/><text y="4" text-anchor="middle">${esc(v.id.replace(/^P-/, ''))}</text>${v.estado === 'disponible' ? '<circle class="emp-libre" cx="10" cy="-10" r="4.5"/>' : ''}</g>`;
  d += `<rect x="${pb.x}" y="${pb.y}" width="${pb.w}" height="${pb.h}" class="emp-marco"/>`;
  d += cotaH(pb.x, pb.x + pb.w, pb.y - 14, metros(pb.w, M)) + cotaV(pb.x + pb.w + 16, pb.y, pb.y + pb.h, metros(pb.h, M));
  const etiqueta = `${v.id}, ${t.nombre.toLowerCase()}, ${s.etiqueta.toLowerCase()}${publica ? `, ${precio(v.precio)}` : ''}`;
  const clases = ['mp-lot', `mp-lot--${s.clase}`, coincide(v) ? '' : 'mp-lot--dim', seleccion === v.id ? 'mp-lot--selected' : ''].join(' ');
  return publica
    ? `<a class="${clases}" href="#/vivienda/${esc(v.id)}" data-id="${esc(v.id)}" aria-label="${esc(etiqueta)}">${d}</a>`
    : `<g class="${clases}" role="img" aria-label="${esc(etiqueta)}">${d}</g>`;
}

export function emplazamiento(m, opts = {}) {
  const e = m.masterplan.emplazamiento;
  const { coincide = () => true, seleccion = null } = opts;
  const M = e.metrosPorUnidad || 0.1;
  const [W, H] = e.viewBox;
  const rc = caja(e.recinto);
  return `<div class="masterplan-wrap emp"><svg class="masterplan emp__svg" viewBox="0 0 ${W} ${H}" role="group" aria-label="Plano de emplazamiento de ${esc(m.promo.nombre)}">
    <defs>
      <pattern id="emp-trama" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="${K}" stroke-width=".45"/></pattern>
      <pattern id="emp-reservada" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#fff"/><line x1="0" y1="0" x2="0" y2="6" stroke="${K}" stroke-width=".55"/></pattern>
      <pattern id="emp-punteo" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="2" cy="3" r=".55" fill="${K}" opacity=".5"/><circle cx="7" cy="7" r=".45" fill="${K}" opacity=".4"/></pattern>
      <pattern id="emp-grava" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".45" fill="${K}" opacity=".6"/><circle cx="3" cy="3" r=".35" fill="${K}" opacity=".45"/></pattern>
      <pattern id="emp-tarima" width="3.5" height="10" patternUnits="userSpaceOnUse"><line x1="0" y1="0" x2="0" y2="10" stroke="${K}" stroke-width=".4"/></pattern>
      <pattern id="emp-agua" width="8" height="4" patternUnits="userSpaceOnUse"><path d="M0 2q2-2 4 0t4 0" fill="none" stroke="#5E8FB0" stroke-width=".5"/></pattern>
    </defs>
    ${fondo(e)}
    ${m.viviendas.map((v) => parcela(m, v, e, { coincide, seleccion })).join('')}
    <g transform="translate(${rc.x + rc.w - 45},${rc.y + 64})" class="emp-norte"><circle r="22"/><circle r="17" class="emp-fino"/><path d="M0 -26V26M-26 0H26" class="emp-fino"/><path d="M0 -20 L7 8 L0 3Z" fill="${K}" stroke="none"/><path d="M0 -20 L-7 8 L0 3Z" fill="${PAPEL}"/><text y="-30" text-anchor="middle">N</text></g>
    <g transform="translate(${rc.x + 70},${rc.y + rc.h - 48})" class="emp-escala"><rect width="${10 / M}" height="4" fill="${K}"/><rect x="${10 / M}" width="${10 / M}" height="4" fill="${PAPEL}" stroke="${K}" stroke-width=".6"/><text y="16">0</text><text x="${10 / M}" y="16" text-anchor="middle">10</text><text x="${20 / M}" y="16" text-anchor="middle">20 m</text></g>
  </svg></div>`;
}

export function leyendaEmplazamiento() {
  return `<ul class="legend emp-leyenda" aria-label="Leyenda">
    <li><span class="emp-ley emp-ley--libre" aria-hidden="true"></span>Disponible</li>
    <li><span class="emp-ley emp-ley--reservada" aria-hidden="true"></span>Reservada</li>
    <li><span class="emp-ley emp-ley--vendida" aria-hidden="true"></span>Vendida</li>
    <li><span class="emp-ley emp-ley--sel" aria-hidden="true"></span>Tu elección</li>
  </ul>`;
}
