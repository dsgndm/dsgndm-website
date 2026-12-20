import { esc, estado } from './format.js';
import { url } from './router.js';
import { aparecer, desaparecer } from './motion.js';

export function badgeEstado(e) {
  const s = estado(e);
  return `<span class="status status--${s.clase}"><span class="status__icon" aria-hidden="true"></span>${s.etiqueta}</span>`;
}

const PASOS = [
  { id: 'tipo', nombre: 'Tipo de casa', ayuda: 'Elige el tipo de casa que buscas. Después verás solo las de ese tipo.' },
  { id: 'implantacion', nombre: 'Elige tu casa', ayuda: 'Pulsa una vivienda<span class="ayuda-plano"> en el plano o en el listado</span><span class="ayuda-lista"> de la lista</span> para ver su precio.' },
  { id: 'vivienda', nombre: 'Tu vivienda', ayuda: 'Revisa el plano y los datos. Si te interesa, pulsa «Siguiente» para seguir.' },
  { id: 'acabados', nombre: 'Acabados', ayuda: 'Elige un acabado y pulsa el botón grande para pasar al siguiente. Lo que ya viene de serie está incluido en el precio.' },
  { id: 'resumen', nombre: 'Solicitud', ayuda: 'Revisa tu vivienda y déjanos tus datos. No es una reserva ni te compromete a nada.' },
];

// Barra de progreso del recorrido de compra. Cada paso es una columna con su tramo de barra:
// los hechos van llenos, el actual a medias (en acabados, según las estancias ya vistas).
// Solo se puede saltar a pasos alcanzables (con vivienda elegida). Si la promoción no ofrece
// elegir acabados (conAcabados = false), ese paso no existe.
// Con varios tipos de casa (m.conPasoTipo) el recorrido empieza eligiendo el tipo; la vuelta a
// «Elige tu casa» conserva el tipo de la vivienda.
export function pasos(actual, { m = null, v = null, tipo = null, viviendaId = v?.id, query, configurable = true, conAcabados = m ? m.conAcabados : true, estancias = [], resumenListo = false } = {}) {
  const spira = !!m?.promo?.webSpira;
  // En la web de Spira el tipo se elige con pestañas dentro de «Elige tu casa»: no es un paso.
  const conTipo = !!m?.conPasoTipo && !spira;
  const conTipoUrl = !!m?.conPasoTipo;
  const tipoId = tipo || (v && m ? m.tipoCompraDe(v)?.id : null);
  const lista = PASOS.filter((p) => (conAcabados || p.id !== 'acabados') && (conTipo || p.id !== 'tipo'))
    .map((p) => {
      if (spira && p.id === 'implantacion') return { ...p, nombre: m.esBloque ? 'Elige tu vivienda' : 'Elige tu casa', ayuda: `${m.conPasoTipo ? 'Elige el tipo arriba y pulsa' : 'Pulsa'} una ${m.esBloque ? 'vivienda' : 'casa'}<span class="ayuda-plano"> ${m.esBloque && m.plantas ? 'en la planta' : 'en el plano'}</span><span class="ayuda-lista"> de la lista</span> para ver su precio.` };
      if (spira && p.id === 'vivienda') return { ...p, nombre: m.esBloque ? 'Tu vivienda' : 'Tu casa', ayuda: m.conAcabados ? 'Mira las fotos, los planos y los datos. Si te interesa, pulsa «Siguiente».' : 'Mira las fotos, los planos y los datos. Si te interesa, pide información sin compromiso.' };
      if (p.id === 'implantacion' && (!conTipo || m?.esBloque)) return { ...p, nombre: 'Elige vivienda' };
      if (p.id === 'tipo' && m?.esBloque) return { ...p, nombre: 'Tipo de vivienda', ayuda: 'Elige el tipo de vivienda que buscas. Después verás solo las de ese tipo.' };
      return p;
    });
  // «enviada»: estado final de la solicitud, todos los pasos hechos y ya sin enlaces.
  const enviada = actual === 'enviada';
  const idx = enviada ? lista.length : lista.findIndex((p) => p.id === actual);
  // Solo se vuelve a pasos ya hechos. Hacia delante, únicamente al resumen cuando ya está listo
  // (todas las estancias confirmadas), p. ej. al volver a la ficha desde el resumen.
  const href = (p, i) => {
    if (enviada) return null;
    const qq = { ...query, e: undefined };
    if (i < idx) {
      if (p.id === 'tipo') return url(['tipo']);
      if (p.id === 'implantacion') return url(['implantacion'], conTipoUrl && tipoId ? { tipo: tipoId } : {});
      if (p.id === 'vivienda') return url(['vivienda', viviendaId], qq);
      return url(['vivienda', viviendaId, p.id], qq);
    }
    if (i > idx && p.id === 'resumen' && viviendaId && configurable && resumenListo) return url(['vivienda', viviendaId, 'resumen'], qq);
    return null;
  };
  return `<nav class="progress${enviada ? ' is-complete' : ''}" aria-label="Pasos" style="--pasos:${lista.length}">
    <ol class="progress__list">${lista.map((p, i) => {
      const h = href(p, i);
      const est = i < idx ? 'done' : i === idx ? 'current' : 'todo';
      const contenido = `<span class="progress__num" aria-hidden="true">${i < idx ? '✓' : i + 1}</span><span class="progress__label">${p.nombre}</span>`;
      return `<li class="progress__step is-${est}" data-paso="${p.id}">
        ${h && i !== idx ? `<a href="${h}">${contenido}</a>` : `<span ${i === idx ? 'aria-current="step"' : ''}>${contenido}</span>`}
        <span class="progress__bar" aria-hidden="true"><span class="progress__fill" style="--avance:${i < idx ? 1 : i === idx ? 0.5 : 0}"></span></span>
      </li>`;
    }).join('')}</ol>
  </nav>
  ${idx >= 0 && !enviada ? `<p class="progress__hint"><strong>Paso ${idx + 1} de ${lista.length}:</strong> ${lista[idx].ayuda}</p>` : ''}`;
}

// Cabecera común a todos los pasos: vuelta atrás, título, línea de contexto y, a la derecha,
// el estado (o el recuento en el paso 1). Mismo sitio y mismo aspecto en todo el recorrido.
// compacto: en acabados y resumen el título baja de tamaño para que el botón principal quepa en pantalla.
export function cabeceraPaso({ volver, titulo, meta, lado = '', compacto = false, cifras = null }) {
  return `<header class="step-head${compacto ? ' step-head--compact' : ''}">
    <div class="step-head__main">
      ${volver ? `<a class="link link--back" href="${volver.href}">${esc(volver.texto)}</a>` : ''}
      <h1 class="title-l">${esc(titulo)}</h1>
      ${cifras?.length
        ? `<p class="text-muted step-head__kicker">${esc(meta.split(' · ')[0])}</p>
           <dl class="specs">${cifras.map((c) => `<div><dt>${esc(c.etiqueta)}</dt><dd>${esc(c.valor)}</dd></div>`).join('')}</dl>`
        : meta ? `<p class="text-muted">${esc(meta)}</p>` : ''}
    </div>
    <div class="step-head__side">${lado}</div>
  </header>`;
}

// Actualiza el avance dentro del paso de acabados (estancias vistas y la actual).
export function avanceAcabados(raiz, vistas, actual, total) {
  const fill = raiz.querySelector('.progress__step.is-current .progress__fill');
  if (fill) fill.style.setProperty('--avance', Math.max(0.12, vistas.size / total));
}

// Logotipo de la promotora: su imagen o, si no hay, sus iniciales sobre el color destacado.
export function logoPromotora(pr, nombre) {
  const n = pr?.nombre || nombre || '';
  return pr?.logo
    ? `<img class="header__logo header__logo--img" src="${esc(pr.logo)}" alt="" width="36" height="36">`
    : `<span class="header__logo" aria-hidden="true">${esc(n.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase())}</span>`;
}
const enlaceWeb = (pr) => (pr?.web ? `<a class="link header__web" href="${esc(pr.web)}" rel="noopener" target="_blank"><span class="only-wide">${esc(pr.webNombre || 'Web de la promotora')}</span><span class="only-narrow">Web</span><span aria-hidden="true"> ↗</span></a>` : '');

// Cabecera de una promoción: siempre dentro de la marca de su promotora, con acceso a sus otras
// promociones y vuelta a su web original.
export function cabecera(promo, { promotora = null, otras = 0 } = {}) {
  return `<header class="header header--promo">
    <div class="header__brand">
      <a class="header__brand-link" href="${promotora ? `configurador.html?promotora=${encodeURIComponent(promotora.id)}` : '#/'}" aria-label="${esc(promotora?.nombre || promo.promotora || promo.nombre)}">${logoPromotora(promotora, promo.promotora)}<span class="header__name header__org">${esc(promotora?.nombre || promo.promotora || '')}</span></a>
      <a class="header__promo" href="#/">${esc(promo.nombre)}</a>
    </div>
    <div class="header__actions">
      ${promotora && otras ? `<a class="link" href="configurador.html?promotora=${encodeURIComponent(promotora.id)}"><span class="only-wide">Otras promociones (${otras})</span><span class="only-narrow">Promociones</span></a>` : ''}
      ${enlaceWeb(promotora)}
      <button class="btn btn--secondary btn--s" type="button" data-accion="contacto">Contactar</button>
    </div>
  </header>`;
}

// Pie común. El acceso al área privada va aquí, discreto: es para el equipo de la promotora, no para el comprador.
export function pie(promo, { promoId = '' } = {}) {
  return `<footer class="footer">
    <p class="footer__note">${promo?.notaPrecio ? esc(promo.notaPrecio) : 'Precios sin IVA. Información orientativa, sin valor contractual.'}</p>
    <div class="footer__links">
      <a class="footer__powered" href="./">powered by <strong>Spira</strong></a>
    </div>
  </footer>`;
}

// Cabecera global de Spira (la misma de todas sus páginas) para las promociones que viven dentro de
// la web de Spira (promo.webSpira). La de la promoción queda debajo, como subcabecera.
export function cabeceraSpira() {
  return `<div class="l l-global">
  <header class="l-header" id="cabecera-spira">
    <div class="l-wrap l-header__in">
      <a class="l-brand" href="./" aria-label="Spira, inicio"><img class="l-brand__logo" src="assets/spira/logo/spira-negro.svg" alt="Spira" width="273" height="97"><img class="l-brand__logo l-brand__logo--blanco" src="assets/spira/logo/spira-blanco.svg" alt="" width="273" height="97" aria-hidden="true"></a>
      <nav class="l-nav" id="menu-spira" aria-label="Principal">
        <a href="promociones.html" aria-current="page">Promociones</a>
        <a href="para-compradores.html">Para compradores</a>
        <a href="para-promotoras.html">Para promotoras</a>
        <a href="servicio.html">Servicio y precio</a>
      </nav>
      <div class="l-header__end">
        
        <a class="l-cta-btn" href="contacto.html"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="1"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg><span>Pedir reunión</span></a>
        <button class="l-menu-btn" type="button" aria-expanded="false" aria-controls="menu-spira">Menú</button>
      </div>
    </div>
  </header>
</div>`;
}

// Pie global de Spira (el mismo de sus páginas), con la nota de precios de la promoción encima.
export function pieSpira(promo) {
  return `<div class="l l-global-pie">
  <footer class="l-footer">
    <div class="l-wrap">
      <div class="l-footer__grid">
        <div class="l-footer__about">
          <a class="l-brand l-brand--inverse" href="./" aria-label="Spira, inicio"><img class="l-brand__logo" src="assets/spira/logo/spira-archvizdm-blanco.svg" alt="Spira by archvizdm" width="273" height="97"></a>
          <p>Configurador de viviendas para obra nueva. Un servicio de Archviz·dm, infografía y configuradores para promotoras.</p>
        </div>
        <nav aria-label="Spira">
          <p class="l-footer__title">Spira</p>
          <a href="para-compradores.html">Para compradores</a>
          <a href="para-promotoras.html">Para promotoras</a>
          <a href="servicio.html">Servicio y precio</a>
          <a href="sobre.html">Sobre Spira</a>
          <a href="contacto.html">Contacto</a>
        </nav>
        <nav aria-label="Ejemplos">
          <p class="l-footer__title">Promociones</p>
          <a href="promociones.html">Todas las promociones</a>
          <a href="configurador.html?promotora=brezo">Brezo Promociones</a>
          <a href="configurador.html?promotora=arenal">Arenal Residencial</a>
        </nav>
        <nav aria-label="Promotoras">
          <p class="l-footer__title">Promotoras</p>
          <a href="https://archvizdm.com" rel="noopener">archvizdm.com</a>
        </nav>
      </div>
      <p class="l-footer__legal">${promo?.notaPrecio ? esc(promo.notaPrecio) : 'Precios sin IVA. Información orientativa, sin valor contractual.'} Los ejemplos usan promociones y datos ficticios.</p>
    </div>
  </footer>
</div>`;
}

export function cabeceraPromotora(pr) {
  return `<header class="header header--promo">
    <div class="header__brand">
      <a class="header__brand-link" href="configurador.html?promotora=${encodeURIComponent(pr.id || '')}" aria-label="${esc(pr.nombre)}, promociones">${logoPromotora(pr)}<span class="header__name header__org">${esc(pr.nombre)}</span></a>
    </div>
    <div class="header__actions">${enlaceWeb(pr)}</div>
  </header>`;
}

export function dialogoContacto(promo) {
  const c = promo.contacto;
  return `<dialog class="dialog" id="dialogo-contacto" aria-labelledby="contacto-titulo">
    <form method="dialog" class="dialog__body">
      <h2 id="contacto-titulo" class="title-m">Contacto</h2>
      <p class="text-muted">Oficina de ventas de ${esc(promo.nombre)}</p>
      <ul class="contact-list">
        <li><span class="label">Teléfono</span><a href="tel:${esc(c.telefono.replace(/\s/g, ''))}">${esc(c.telefono)}</a></li>
        <li><span class="label">Correo</span><a href="mailto:${esc(c.email)}">${esc(c.email)}</a></li>
      </ul>
      <button class="btn btn--secondary" value="cerrar">Cerrar</button>
    </form>
  </dialog>`;
}

// Barra fija abajo en móvil: total y botón principal siempre a mano. Copia el precio de `fuente`
// (se actualiza solo) y al pulsar acciona `objetivo` (un botón o enlace) o lleva a él si es un formulario.
// Se oculta cuando el botón real ya está a la vista, para no duplicarlo.
export function barraMovil({ etiqueta = 'Total', fuente, objetivo, texto }) {
  return `<div class="mobile-bar" data-fuente="${esc(fuente)}" data-objetivo="${esc(objetivo)}" hidden>
    <div class="mobile-bar__price"><span>${esc(etiqueta)}</span><strong data-precio></strong></div>
    <button type="button" class="btn btn--primary btn--next">${esc(texto)}</button>
  </div>`;
}

export function montarBarraMovil(raiz) {
  const barra = raiz.querySelector('.mobile-bar');
  if (!barra) return;
  let visto = null, io = null, pendiente = false;
  const actualizar = () => {
    pendiente = false;
    const f = raiz.querySelector(barra.dataset.fuente);
    const o = raiz.querySelector(barra.dataset.objetivo);
    barra.querySelector('[data-precio]').textContent = f ? f.textContent.trim() : '';
    if (o && o.tagName !== 'FORM') barra.querySelector('button').textContent = o.textContent.trim();
    if (o !== visto && 'IntersectionObserver' in window) {
      io?.disconnect(); visto = o;
      if (o) { io = new IntersectionObserver(([e]) => barra.classList.toggle('is-hidden', e.isIntersecting), { threshold: 0.3 }); io.observe(o); }
    }
  };
  actualizar();
  new MutationObserver((muts) => {
    if (pendiente || muts.every((x) => barra.contains(x.target))) return;
    pendiente = true; requestAnimationFrame(actualizar);
  }).observe(raiz, { childList: true, subtree: true, characterData: true });
  barra.querySelector('button').addEventListener('click', () => {
    const o = raiz.querySelector(barra.dataset.objetivo);
    if (!o) return;
    if (o.tagName === 'FORM') { o.scrollIntoView({ behavior: 'smooth', block: 'start' }); o.querySelector('input:not([type=hidden]):not(.trampa)')?.focus({ preventScroll: true }); }
    else o.click();
  });
  barra.hidden = false;
}

// Panel lateral que acompaña al bajar (escritorio). Si cabe en pantalla se queda arriba; si es
// más alto que la pantalla, se fija por abajo para que su final (precio y botón) siempre se vea.
let panelRO = null, ajustarPanel = null;
addEventListener('resize', () => ajustarPanel?.(), { passive: true });
export function panelQueAcompana(raiz) {
  panelRO?.disconnect(); ajustarPanel = null;
  const panel = raiz.querySelector('.layout-split__panel');
  if (!panel || !('ResizeObserver' in window)) return;
  const ajustar = () => {
    const cab = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 55;
    const arriba = cab + 76;
    const sobra = innerHeight - panel.offsetHeight - 13;
    panel.style.top = `${Math.min(arriba, sobra)}px`;
  };
  panelRO = new ResizeObserver(ajustar);
  panelRO.observe(panel);
  ajustarPanel = ajustar;
  ajustar();
}

// Aviso flotante no bloqueante (cambio de estado, enlace copiado…).
export function aviso(texto, { tipo = 'info', duracion = 6000 } = {}) {
  let zona = document.getElementById('avisos');
  const el = document.createElement('div');
  el.className = `toast toast--${tipo}`;
  el.setAttribute('role', tipo === 'warning' ? 'alert' : 'status');
  el.innerHTML = `<span>${texto}</span><button class="toast__close" aria-label="Cerrar aviso">×</button>`;
  const cerrar = () => { if (el.isConnected) desaparecer(el, () => el.remove()); };
  el.querySelector('button').onclick = cerrar;
  zona.append(el);
  aparecer(el);
  if (duracion) setTimeout(cerrar, duracion);
}
