import { esc, precio, sobrecoste, m2 } from '../format.js';
import { sacudir } from '../motion.js';
import { pasos, badgeEstado, aviso, cabeceraPaso, barraMovil, montarBarraMovil } from '../ui.js';
import { montarPlano } from '../components/plano.js';
import { visor, actualizarVisor } from '../components/render.js';
import { url, ir, urlAbsoluta, leerRuta, reemplazarQuery } from '../router.js';
import { selDeQuery } from './acabados.js';
import { alternativas, planoFicha, planosApilados } from './ficha.js';
import { endpointSolicitud } from '../servidor.js';

// Textos legibles para el correo que recibe la promotora (los ids de acabados no dicen nada en un correo).
function textosSolicitud(m, v, sel, q) {
  const acabados = Object.entries(sel).map(([eid, oid]) => {
    const e = m.promo.estancias?.find((x) => x.id === eid);
    return { estancia: e?.nombre || eid, opcion: e?.opciones?.find((o) => o.id === oid)?.nombre || oid };
  });
  return {
    promocion: m.promo.nombre, promotora: m.promo.promotora,
    vivienda: v.id, tipologia: m.tipologia(v)?.nombre || v.tipologia,
    acabados, anejos: anejosElegidos(m, q).map((a) => `${nombreAnejo(a)} · ${precio(a.precio)}`),
    enlace: location.href,
  };
}

// ---------- Garajes y trasteros (se venden aparte, nunca ligados a la vivienda) ----------
const TIPOS_ANEJO = [['garaje', 'Plaza de garaje'], ['trastero', 'Trastero']];
export const nombreAnejo = (a) => `${a.tipo === 'garaje' ? 'Plaza' : 'Trastero'} ${String(a.numero).replace(/^tp/i, '')} · sótano ${a.sotano?.replace(/^S/, '')}`;

export function anejosElegidos(m, query) {
  return TIPOS_ANEJO.map(([tipo]) => m.anejos?.find((a) => a.id === query[tipo] && a.tipo === tipo)).filter(Boolean);
}

function selectorAnejos(m, query) {
  if (!m.anejos?.length) return '';
  return `<fieldset class="form anejos">
    <legend class="title-s">Garaje y trastero <span class="text-muted">(opcional)</span></legend>
    <p class="text-muted text-s">Se venden aparte de la vivienda, con su propia referencia catastral. Puedes añadirlos a la solicitud.</p>
    ${TIPOS_ANEJO.map(([tipo, nombre]) => {
      const lista = m.anejos.filter((a) => a.tipo === tipo);
      if (!lista.length) return '';
      const disp = lista.filter((a) => a.estado === 'disponible');
      return `<label class="field"><span class="label">${nombre} <span class="text-muted">· ${disp.length} disponibles de ${lista.length}</span></span>
        <select class="input" name="${tipo}" data-anejo>
          <option value="">Sin ${nombre.toLowerCase()}</option>
          ${[...new Set(disp.map((a) => a.sotano))].map((s) => `<optgroup label="Sótano ${esc(String(s).replace(/^S/, ''))}">
            ${disp.filter((a) => a.sotano === s).map((a) => `<option value="${esc(a.id)}" ${query[tipo] === a.id ? 'selected' : ''}>${esc(nombreAnejo(a))}${a.m2 ? ` · ${m2(a.m2)}` : ''} · ${precio(a.precio)}</option>`).join('')}
          </optgroup>`).join('')}
        </select></label>`;
    }).join('')}
  </fieldset>`;
}

function bloquePrecio(m, v, sel, query) {
  const p = m.precioConfigurado(v, sel);
  const an = anejosElegidos(m, query);
  const totalAn = an.reduce((s, a) => s + (a.precio || 0), 0);
  return `<dl class="price-summary">
    <div><dt>Precio base</dt><dd>${precio(p.base)}</dd></div>
    ${m.conAcabados ? `<div><dt>Mejoras de acabados</dt><dd>${p.extra ? `+${precio(p.extra)}` : '0 € (todo de serie)'}</dd></div>` : ""}
    <div class="price-summary__total"><dt>Total de tu vivienda</dt><dd class="price price--l">${precio(p.total)}</dd></div>
    ${an.map((a) => `<div><dt>${esc(nombreAnejo(a))}</dt><dd>+${precio(a.precio)}</dd></div>`).join('')}
    ${an.length ? `<div class="price-summary__total"><dt>Total con garaje y trastero</dt><dd class="price">${precio(p.total + totalAn)}</dd></div>` : ''}
  </dl>`;
}

function bloqueo(m, v, query) {
  if (v.estado === 'disponible') return '';
  return `<div class="notice notice--reserved" role="alert">
    <strong>${esc(v.id)} está ${v.estado}.</strong> Ya no se puede solicitar información sobre esta vivienda.
    ${alternativas(m, v, query)}
  </div>`;
}

// Web de Spira: la confirmación es el estado final de esta misma pantalla, no una página aparte.
// Sustituye al formulario: referencia, qué pasa ahora, enlace guardado y vuelta a la promoción.
export function panelEnviada(m, v, query) {
  const c = m.promo.contacto;
  const { ref, e, ...resto } = query;
  const enlace = urlAbsoluta(url(['vivienda', v.id, 'resumen'], resto));
  const siguientes = [
    c.correoAlComprador ? 'Te llega un correo con el resumen de tu casa.' : 'Tu solicitud ya está en la oficina de ventas, con la casa y los acabados que has elegido.',
    c.plazoRespuesta || `${m.promo.promotora || 'La oficina de ventas'} te llama para resolver tus dudas.`,
    'Si quieres, quedáis en la oficina de ventas para ver los materiales en persona.',
  ];
  return `<div class="res-ok" tabindex="-1">
    <p class="res-ok__estado"><span class="res-ok__check" aria-hidden="true"></span>Solicitud enviada</p>
    <h2 class="res-ok__t">Gracias. Hemos recibido tu solicitud.</h2>
    <p class="res-ok__ref">Tu número de referencia es <strong>${esc(query.ref)}</strong>. Guárdalo por si llamas a la oficina.</p>
    <h3 class="res-ok__sub">Qué pasa ahora</h3>
    <ol class="res-ok__pasos">${siguientes.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
    ${c.telefono ? `<p class="res-ok__tel">¿Prefieres llamar? <a class="link" href="tel:${esc(c.telefono.replace(/\s/g, ''))}">${esc(c.telefono)}</a></p>` : ''}
    <div class="res-ok__guardar">
      <label class="field"><span class="label">Tu casa con estos acabados, guardada en este enlace</span><input class="input" readonly value="${esc(enlace)}" data-enlace></label>
      <button type="button" class="link-btn" data-accion="copiar">Copiar el enlace</button>
    </div>
    <div class="panel-actions">
      <a class="btn btn--primary btn--l btn--block" href="#/">Volver a ${esc(m.promo.nombre)}</a>
      <a class="link res-ok__otras" href="${url(['implantacion'], m.conPasoTipo ? { tipo: m.tipoCompraDe(v)?.id } : {})}">Ver otras casas</a>
    </div>
  </div>`;
}

export function render({ m, v, query }) {
  const sel = selDeQuery(m, query);
  const t = m.tipologia(v);
  const p = m.precioConfigurado(v, sel);
  const vista = m.vistas(v)[0];
  const disponible = v.estado === 'disponible';
  const q = Object.fromEntries(Object.entries(query).filter(([k]) => k !== 'e'));
  const vistas = m.conAcabados ? m.vistas(v) : [];
  const fotoTipo = t.imagen ? `<div class="render"><div class="render__stage"><img class="render__layer" src="${esc(t.imagen.replace('-960', ''))}" alt="${esc(t.nombre)}">${m.promo.imagenesIlustrativas ? '<span class="render__tag">Imagen ilustrativa</span>' : ''}</div></div>` : '';
  const spira = m.promo.webSpira;
  const enviada = spira && !!query.ref;
  const fotoCasa = (t.galeria?.[0]?.miniatura) || t.imagen;
  // Web de Spira: resumen corto. La casa con su foto y cada acabado con su muestra; nada de renders ni planos repetidos.
  const mainSpira = `<div class="res-casa">
        ${fotoCasa ? `<img src="${esc(fotoCasa)}" alt="" loading="lazy">` : ''}
        <div><h2 class="res-casa__t">${esc(m.nombre(v))} · ${esc(t.nombre)}</h2><p class="text-muted">${esc(m.metaVivienda(v))}</p>${enviada ? '' : `<a class="link" href="${url(['vivienda', v.id], q)}">Ver la casa otra vez</a>`}</div>
      </div>
      ${m.conAcabados ? `<div class="res-acab">
        <div class="res-acab__cab"><h2 class="res-acab__t">Tus acabados</h2>${enviada ? '' : `<a class="link" href="${url(['vivienda', v.id, 'acabados'], { ...q, e: m.estanciasConfig[0]?.id })}">Cambiar</a>`}</div>
        <ul>${p.mejoras.map((x) => `<li>${x.opcion?.textura ? `<img src="${esc(x.opcion.textura)}" alt="" loading="lazy">` : '<span class="res-acab__sin"></span>'}<span><span class="res-acab__e">${esc(x.estancia.nombre)}</span><strong>${esc(x.opcion?.nombre || '')}</strong></span><span class="res-acab__p">${sobrecoste(x.importe)}</span></li>`).join('')}</ul>
      </div>` : ''}
      <div hidden><div id="resumen-render"></div><div id="resumen-plano"></div></div>`;
  return `${pasos(enviada ? 'enviada' : 'resumen', { m, v, query: q })}
  ${spira ? cabeceraPaso({ titulo: enviada ? 'Solicitud enviada' : 'Tu solicitud', meta: `${m.nombre(v)} · ${t.nombre} · ${m.promo.nombre}`, lado: enviada ? '' : badgeEstado(v.estado) }) : cabeceraPaso({
    volver: m.conAcabados
      ? { href: url(['vivienda', v.id, 'acabados'], { ...q, e: m.estanciasConfig.at(-1)?.id }), texto: '← Volver a los acabados' }
      : { href: url(['vivienda', v.id], q), texto: '← Volver a la vivienda' },
    titulo: m.nombre(v),
    meta: m.metaVivienda(v),
    cifras: m.cifrasVivienda(v),
    lado: badgeEstado(v.estado),
    compacto: true,
  })}
  <div class="layout-split layout-split--wide${spira ? ' res-spira' : ''}${enviada ? ' res-enviada' : ''}">
    <section class="layout-split__main" aria-label="Tu configuración">
      ${spira ? mainSpira : `${m.conAcabados ? `<div class="stack">
        <div class="row row--between"><h2 class="title-s">Acabados elegidos</h2><a class="link" href="${url(['vivienda', v.id, 'acabados'], { ...q, e: m.estanciasConfig[0]?.id })}">Cambiar acabados</a></div>
        <ul class="line-items">
          ${p.mejoras.map((x) => `<li><span><span class="label">${esc(x.estancia.nombre)}</span> ${esc(x.opcion?.nombre)}</span><span>${sobrecoste(x.importe)}</span></li>`).join('')}
        </ul>
      </div>` : ''}
      <div class="desk-only stacked" id="resumen-apilado">
        ${vistas.map((x) => `<section class="stacked-view"><h2 class="stacked-plan__title">${esc(x.nombre)}</h2><div data-apilada="${esc(x.id)}">${visor(x)}</div></section>`).join('')}
        ${!vistas.length && fotoTipo ? fotoTipo : ''}
        <h2 class="stacked-plan__title stacked-plan__title--group">Plano de la vivienda</h2>
        ${planosApilados(m, v, t)}
      </div>
      <div class="mob-only stack" id="resumen-movil">
      <div class="segmented" role="tablist" aria-label="Ver">
        ${vistas.map((x, i) => `<button type="button" role="tab" class="segmented__item" data-ver="${esc(x.id)}" aria-selected="${i === 0}">${esc(x.nombre)}</button>`).join('')}
        ${!vistas.length && fotoTipo ? '<button type="button" role="tab" class="segmented__item" data-ver="foto" aria-selected="true">Imagen</button>' : ''}
        <button type="button" role="tab" class="segmented__item" data-ver="plano" aria-selected="${!vistas.length && !fotoTipo}">Plano</button>
      </div>
      <div id="resumen-render">${vista && vistas.length ? visor(vista) : fotoTipo}</div>
      <div id="resumen-plano" hidden>${planoFicha(m, v, t)}</div>
      </div>`}
    </section>
    <aside class="layout-split__panel">
      ${enviada ? `${panelEnviada(m, v, query)}<div id="resumen-precio" class="res-ok__precio">${bloquePrecio(m, v, sel, q)}</div>` : `<div id="bloqueo">${bloqueo(m, v, q)}</div>
      <div id="resumen-precio" aria-live="polite">${bloquePrecio(m, v, sel, q)}</div>
      ${selectorAnejos(m, q)}
      <form class="form" id="form-solicitud" novalidate>
        <h2 class="title-m">Pide información</h2>
        <p class="text-muted">Te llamamos para hablar de esta vivienda. No es una reserva ni te compromete a nada.</p>
        <label class="field"><span class="label">Nombre y apellidos</span><input class="input" name="nombre" required autocomplete="name"></label>
        <div class="field-row">
          <label class="field"><span class="label">Teléfono</span><input class="input" type="tel" name="telefono" required autocomplete="tel" inputmode="tel"></label>
          <label class="field"><span class="label">Correo electrónico</span><input class="input" type="email" name="email" required autocomplete="email"></label>
        </div>
        <label class="field"><span class="label">Mensaje <span class="text-muted">(opcional)</span></span><textarea class="input" name="mensaje" rows="2"></textarea></label>
        <input class="trampa" name="web" tabindex="-1" autocomplete="off" aria-hidden="true">
        <label class="checkbox"><input type="checkbox" name="consentimiento" required><span>Acepto que ${esc(m.promo.promotora)} trate mis datos para responder a esta solicitud.</span></label>
        <p class="field-error" id="form-error" role="alert" hidden></p>
        <div class="panel-actions">
          <button class="btn btn--primary btn--l btn--block btn--next" type="submit" ${disponible ? '' : 'disabled'}>Enviar solicitud</button>
        </div>
      </form>
      <div class="save">
        <button type="button" class="link-btn save__btn" data-accion="guardar">Guardar mi configuración para verla más tarde</button>
        <div id="guardado" hidden>
          <label class="field"><span class="label">Enlace a tu configuración</span><input class="input" id="enlace" readonly></label>
          <a class="link" id="enlace-correo" href="#">Enviármelo por correo</a>
        </div>
      </div>`}
    </aside>
  </div>
  ${disponible && !enviada ? barraMovil({ etiqueta: 'Total', fuente: '#resumen-precio .price-summary__total dd', objetivo: '#form-solicitud', texto: 'Pedir información' }) : ''}`;
}

const referencia = (m, v) => `${m.promo.id.toUpperCase()}-${v.id.replace(/\W/g, '')}-${Date.now().toString(36).slice(-4).toUpperCase()}`;

export function mount(el, { m, v, query }) {
  if (m.promo.webSpira && query.ref) {
    el.querySelector('[data-accion="copiar"]')?.addEventListener('click', async () => {
      const campo = el.querySelector('[data-enlace]');
      try { await navigator.clipboard.writeText(campo.value); aviso('Enlace copiado.', { tipo: 'success' }); }
      catch { campo.select(); }
    });
    return;
  }
  const sel = selDeQuery(m, query);
  const vista = m.vistas(v)[0];
  // Escritorio: todas las vistas apiladas. Móvil: una a la vez con pestañas. Solo se carga la que se ve.
  const escritorio = matchMedia('(min-width: 961px)');
  let apiladas = false, movil = false;
  const iniciar = () => {
    if (!m.conAcabados || m.promo.webSpira) return;
    if (escritorio.matches && !apiladas) {
      apiladas = true;
      el.querySelectorAll('[data-apilada]').forEach((d) => {
        const vx = m.vistas(v).find((x) => x.id === d.dataset.apilada);
        if (vx) actualizarVisor(d, vx, sel, { animar: false });
      });
    }
    if (!escritorio.matches && !movil && vista) { movil = true; actualizarVisor(el.querySelector('#resumen-render'), vista, sel, { animar: false }); }
  };
  iniciar();
  escritorio.addEventListener('change', iniciar);
  // Mismo selector que en los otros pasos: cambia entre las vistas del render y el plano.
  el.querySelectorAll('[data-ver]').forEach((b) => b.addEventListener('click', () => {
    el.querySelectorAll('[data-ver]').forEach((x) => x.setAttribute('aria-selected', x === b));
    const ver = b.dataset.ver;
    el.querySelector('#resumen-plano').hidden = ver !== 'plano';
    el.querySelector('#resumen-render').hidden = ver === 'plano';
    const vx = m.vistas(v).find((x) => x.id === ver);
    if (vx) {
      el.querySelector('#resumen-render').innerHTML = visor(vx);
      actualizarVisor(el.querySelector('#resumen-render'), vx, sel, { animar: false });
    }
  }));
  const pintarPlano = (planta) => {
    const c = el.querySelector('#resumen-plano');
    c.innerHTML = planoFicha(m, v, m.tipologia(v), planta);
    montarPlano(c, m.tipologia(v), pintarPlano);
  };
  montarPlano(el.querySelector('#resumen-plano'), m.tipologia(v), pintarPlano);
  montarBarraMovil(el);

  const q = { ...query };
  el.querySelectorAll('[data-anejo]').forEach((s) => s.addEventListener('change', () => {
    q[s.name] = s.value || undefined;
    reemplazarQuery(Object.fromEntries(Object.entries(q).filter(([, x]) => x)));
    el.querySelector('#resumen-precio').innerHTML = bloquePrecio(m, v, sel, q);
  }));

  el.querySelector('[data-accion="guardar"]').addEventListener('click', async () => {
    const extra = Object.fromEntries(['garaje', 'trastero'].filter((k) => q[k]).map((k) => [k, q[k]]));
    const enlace = urlAbsoluta(url(['vivienda', v.id, 'resumen'], { ...sel, ...extra }));
    const caja = el.querySelector('#guardado');
    caja.hidden = false;
    el.querySelector('#enlace').value = enlace;
    el.querySelector('#enlace-correo').href = `mailto:?subject=${encodeURIComponent(`Mi configuración en ${m.promo.nombre}`)}&body=${encodeURIComponent(enlace)}`;
    try { await navigator.clipboard.writeText(enlace); aviso('Enlace copiado. Ábrelo cuando quieras para retomar tu configuración.', { tipo: 'success' }); }
    catch { el.querySelector('#enlace').select(); }
  });

  el.querySelector('#form-solicitud').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const err = el.querySelector('#form-error');
    if (v.estado !== 'disponible') return;
    if (!form.checkValidity()) {
      const primero = form.querySelector(':invalid');
      err.textContent = primero?.name === 'consentimiento'
        ? 'Para enviar la solicitud tienes que aceptar el tratamiento de tus datos.'
        : 'Revisa los campos marcados: faltan datos o no tienen el formato correcto.';
      err.hidden = false;
      form.classList.add('form--checked');
      sacudir(err);
      primero?.focus();
      return;
    }
    err.hidden = true;
    const datos = Object.fromEntries(new FormData(form));
    const p = m.precioConfigurado(v, sel);
    const solicitud = {
      referencia: referencia(m, v), promocion: m.promo.id, vivienda: v.id, acabados: sel,
      precioBase: p.base, precioTotal: p.total, contacto: datos, creadaEn: new Date().toISOString(),
      anejos: anejosElegidos(m, q).map((a) => ({ id: a.id, tipo: a.tipo, precio: a.precio })),
    };
    const btn = form.querySelector('[type=submit]');
    btn.disabled = true; btn.textContent = 'Enviando…'; btn.setAttribute('aria-busy', 'true');
    try {
      const endpoint = m.promo.contacto.endpointSolicitud || endpointSolicitud();
      if (endpoint) {
        const r = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...solicitud, textos: textosSolicitud(m, v, sel, q) }) });
        if (r.status === 409) {
          btn.textContent = 'Enviar solicitud'; btn.removeAttribute('aria-busy');
          err.textContent = 'Esta vivienda acaba de dejar de estar disponible. Mira las alternativas o llámanos.';
          err.hidden = false;
          return;
        }
        if (!r.ok) throw new Error(r.status);
        const resp = await r.json().catch(() => ({}));
        if (resp.referencia) solicitud.referencia = resp.referencia;
      } else {
        // Prototipo: sin servidor, se guarda en el navegador.
        const previas = JSON.parse(localStorage.getItem('spira:solicitudes') || '[]');
        localStorage.setItem('spira:solicitudes', JSON.stringify([...previas, solicitud]));
      }
      if (m.promo.webSpira) {
        // La misma pantalla pasa a «Solicitud enviada» (sin entrada nueva en el historial).
        location.replace(url(['vivienda', v.id, 'resumen'], { ...q, ref: solicitud.referencia }));
      } else ir(['confirmacion'], { ref: solicitud.referencia, v: v.id, ...sel, garaje: q.garaje, trastero: q.trastero });
    } catch {
      btn.disabled = false; btn.textContent = 'Enviar solicitud'; btn.removeAttribute('aria-busy');
      err.textContent = 'No hemos podido enviar la solicitud. Inténtalo de nuevo o llámanos.';
      err.hidden = false;
    }
  });
}

export function alCambiarEstado(el, ctx) {
  const badge = el.querySelector('.step-head .status');
  if (badge) badge.outerHTML = badgeEstado(ctx.v.estado);
  if (!el.querySelector('#bloqueo')) return;
  el.querySelector('#bloqueo').innerHTML = bloqueo(ctx.m, ctx.v, leerRuta().query);
  const btn = el.querySelector('#form-solicitud [type=submit]');
  if (btn) btn.disabled = ctx.v.estado !== 'disponible';
}
