import { esc, precio } from '../format.js';
import { url } from '../router.js';
import { selDeQuery } from './acabados.js';
import { anejosElegidos, nombreAnejo } from './resumen.js';
import { rutaCombinacion } from '../components/render.js';

// Imagen de la vivienda tal como la ha configurado: el render de la combinación elegida si lo hay;
// si no, la foto de su tipología.
function imagenConfigurada(m, v, sel) {
  const vista = m.conAcabados ? m.vistas(v).find((x) => x.imagen) : null;
  if (vista) return rutaCombinacion(vista, sel);
  return m.tipologia(v)?.imagen?.replace('-960', '') || '';
}

export function render({ m, query }) {
  const v = m.vivienda(query.v);
  const sel = selDeQuery(m, query);
  const p = v && m.precioConfigurado(v, sel);
  const c = m.promo.contacto;
  const img = v && imagenConfigurada(m, v, sel);
  // Solo se promete lo que de verdad pasa: el correo al comprador, si la promotora lo tiene activado;
  // el plazo de respuesta, si lo ha indicado.
  const siguientes = [
    c.correoAlComprador ? 'Te llegará un correo con el resumen de tu vivienda.' : '',
    c.plazoRespuesta || 'La oficina de ventas se pondrá en contacto contigo.',
    'Si quieres, podéis quedar en la oficina de ventas para ver los materiales en persona.',
  ].filter(Boolean);
  return `<section class="confirm">
    ${img ? `<figure class="confirm__media"><img src="${esc(img)}" alt="Tu vivienda con los acabados elegidos">${m.promo.imagenesIlustrativas ? '<span class="media-tag">Imagen ilustrativa</span>' : ''}</figure>` : ''}
    <div class="confirm__body">
      <p class="confirm__ok"><span aria-hidden="true">✓</span> Solicitud enviada</p>
      <h1 class="title-l">Gracias. Hemos recibido tu solicitud.</h1>
      <p class="confirm__ref">Tu número de referencia es <strong>${esc(query.ref || '—')}</strong>. Guárdalo por si llamas a la oficina.</p>
      ${v ? `<dl class="price-summary confirm__summary">
        <div><dt>Vivienda</dt><dd>${esc(v.id)} · ${esc(m.tipologia(v).nombre)}</dd></div>
        ${m.conAcabados ? m.estanciasConfig.map((e) => `<div><dt>${esc(e.nombre)}</dt><dd>${esc(m.opcion(e.id, sel[e.id])?.nombre || '')}</dd></div>`).join('') : ''}
        ${anejosElegidos(m, query).map((a) => `<div><dt>${esc(nombreAnejo(a))} <span class="text-muted">(se vende aparte)</span></dt><dd>${precio(a.precio)}</dd></div>`).join('')}
        <div class="price-summary__total"><dt>Precio de tu vivienda</dt><dd class="price price--l">${precio(p.total)}</dd></div>
      </dl>` : ''}
      <h2 class="title-s">Qué pasa ahora</h2>
      <ol class="next-steps">${siguientes.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
      <p>¿Prefieres llamar? <a class="link" href="tel:${esc(c.telefono.replace(/\s/g, ''))}">${esc(c.telefono)}</a></p>
      <div class="row">
        ${v ? `<a class="btn btn--secondary" href="${url(['vivienda', v.id, 'resumen'], { ...sel, ok: m.estanciasConfig.map((e) => e.id).join(',') || undefined, garaje: query.garaje, trastero: query.trastero })}">Ver mi vivienda otra vez</a>` : ''}
        <a class="btn btn--ghost" href="#/implantacion">Ver otras viviendas</a>
      </div>
    </div>
  </section>`;
}
