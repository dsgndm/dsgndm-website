import { montarEscaparate } from '../escaparate.js';
import { calidades, partidas } from '../components/calidades.js';
import { portadaViva, secuencia } from '../motion.js';
import { TIPO_PROMO } from '../indice.js';

import { esc, precio, plural } from '../format.js';
import { icono } from '../components/iconos.js';
import { leyenda } from '../components/masterplan.js';
import { conjunto, montarConjunto } from '../components/edificio.js';
import { montarMapa } from '../components/mapa.js';
import { visibles, destacados as destacadosEntorno, modo, distanciaTexto } from '../entorno/presentar.js';

const ico = (d) => `<svg class="hero__ico" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;

// Portada: visión global de la promoción antes de elegir vivienda.
// Todo sale de promocion.json; cada bloque se oculta si la promoción no lo rellena.

function media(item, clase = '') {
  if (item.tipo === 'video' && item.src) {
    return `<video class="${clase}" src="${esc(item.src)}" ${item.poster ? `poster="${esc(item.poster)}"` : ''} controls playsinline preload="none"></video>`;
  }
  if (item.src) return `<img class="${clase}" src="${esc(item.miniatura || item.src)}" alt="${esc(item.titulo)}" ${item.eager ? 'fetchpriority="high"' : 'loading="lazy"'}>`;
  return `<div class="${clase} media-placeholder" role="img" aria-label="${esc(item.titulo)} (imagen pendiente)"><span>${esc(item.titulo)}</span></div>`;
}

// Folleto comercial descargable (el que se entrega en la oficina de ventas). Opcional.
function folleto(f, clase) {
  if (!f?.src) return '';
  return `<a class="${clase}" href="${esc(f.src)}" download>${icono('descarga')}Descargar folleto <span class="text-muted text-s">(${esc(f.formato || 'PDF')})</span></a>`;
}

// Vídeo destacado de la promoción. Opcional. Sin src se muestra el hueco.
// Sin vídeo pero con secuencia de imágenes: pase animado (fundido + zoom lento) con textos.
function pase(v, aviso) {
  return `<div class="sequence" id="secuencia" aria-roledescription="pase de imágenes" aria-label="${esc(v.titulo || 'Recorrido')}">
    ${v.secuencia.map((x, i) => `<figure class="sequence__slide${i === 0 ? ' is-active' : ''}">
      <img src="${esc(x.src)}" alt="" loading="lazy">
      <figcaption class="sequence__text">${esc(x.texto || '')}</figcaption>
    </figure>`).join('')}
    ${aviso ? '<span class="media-tag">Imágenes ilustrativas</span>' : ''}
    <div class="sequence__bar">
      <button type="button" class="sequence__toggle" data-secuencia="pausa" aria-label="Pausar">${icono('play')}</button>
      <ol class="sequence__dots">${v.secuencia.map((_, i) => `<li><button type="button" data-paso="${i}" aria-label="Imagen ${i + 1}"><span></span></button></li>`).join('')}</ol>
    </div>
  </div>`;
}

function video(v, aviso) {
  if (!v) return '';
  return `<section class="section" id="video" aria-labelledby="vid-t">
    <div class="row row--between"><h2 id="vid-t" class="title-l">${esc(v.titulo || 'Vídeo de la promoción')}</h2>${v.duracion ? `<span class="text-muted text-s">${esc(v.duracion)}</span>` : ''}</div>
    <div class="feature-video" id="feature-video">
      ${!v.src && v.secuencia?.length ? pase(v, aviso) : v.src
        ? `<video src="${esc(v.src)}" ${v.poster ? `poster="${esc(v.poster)}"` : ''} controls playsinline preload="metadata"></video>`
        : `<div class="media-placeholder feature-video__placeholder" role="img" aria-label="Vídeo de la promoción (pendiente)"><span class="gallery__play">${icono('play')}</span><span class="feature-video__label">Vídeo de la promoción (pendiente)</span></div>`}
    </div>
  </section>`;
}

// En las promociones dentro de la web de Spira (promo.webSpira), la galería es el mismo escaparate
// deslizante del inicio de Spira: imágenes grandes, pie debajo y flechas.
function escaparate(items, aviso) {
  return `<section class="l l-showcase l-showcase--promo" id="galeria" aria-labelledby="gal-t" data-showcase>
    <div class="l-wrap l-head l-head--row">
      <h2 class="l-title" id="gal-t">Galería</h2>
      <div class="l-showcase__nav">
        <button class="l-showcase__btn" type="button" data-dir="-1" aria-label="Imagen anterior"></button>
        <button class="l-showcase__btn l-showcase__btn--next" type="button" data-dir="1" aria-label="Imagen siguiente"></button>
      </div>
    </div>
    <ul class="l-showcase__track" role="list" tabindex="0" aria-label="Galería de la promoción">
      ${items.map((it, i) => `<li class="l-showcase__item">
        <button type="button" class="l-showcase__open" data-galeria="${i}" aria-label="Ampliar: ${esc(it.titulo)}">
          <span class="l-showcase__media"><img src="${esc(it.tipo === 'video' ? it.poster : it.src)}" alt="" loading="lazy" draggable="false"></span>
          <span class="l-showcase__cap"><strong>${esc(it.titulo)}</strong>${it.tipo === 'video' ? '<span>Vídeo</span>' : ''}</span>
        </button>
      </li>`).join('')}
    </ul>
    <div class="l-wrap l-showcase__foot">
      <span class="l-showcase__bar" aria-hidden="true"><i></i></span>
      ${aviso ? `<span class="l-showcase__nota">${esc(aviso)}</span>` : ''}
    </div>
    ${visor()}
  </section>`;
}

const visor = () => `<dialog class="dialog dialog--media" id="visor-galeria" aria-label="Galería">
      <div class="lightbox">
        <div class="lightbox__stage" id="visor-stage"></div>
        <div class="lightbox__bar">
          <button type="button" class="btn btn--ghost btn--s" data-visor="-1" aria-label="Anterior">←</button>
          <span id="visor-titulo" class="text-s"></span>
          <button type="button" class="btn btn--ghost btn--s" data-visor="1" aria-label="Siguiente">→</button>
          <button type="button" class="btn btn--secondary btn--s" data-visor="cerrar">Cerrar</button>
        </div>
      </div>
    </dialog>`;

function galeria(items, aviso, webSpira = false) {
  if (!items?.length) return '';
  if (webSpira) return escaparate(items, aviso);
  return `<section class="section" id="galeria" aria-labelledby="gal-t">
    <div class="row row--between"><h2 id="gal-t" class="title-l">Galería</h2><span class="text-muted text-s">${plural(items.length, 'elemento', 'elementos')}</span></div>
    <ul class="gallery">
      ${items.map((it, i) => `<li class="gallery__item ${i === 0 ? 'gallery__item--lead' : ''}">
        <button type="button" class="gallery__btn" data-galeria="${i}" aria-label="Ampliar: ${esc(it.titulo)}">
          ${media({ ...it, tipo: 'imagen', src: it.tipo === 'video' ? it.poster : it.src }, 'gallery__media')}
          ${it.tipo === 'video' ? `<span class="gallery__play">${icono('play')}</span>` : ''}
          <span class="gallery__caption">${esc(it.titulo)}</span>
        </button>
      </li>`).join('')}
    </ul>
    ${aviso ? `<p class="text-muted text-s">${esc(aviso)}</p>` : ''}
    <dialog class="dialog dialog--media" id="visor-galeria" aria-label="Galería">
      <div class="lightbox">
        <div class="lightbox__stage" id="visor-stage"></div>
        <div class="lightbox__bar">
          <button type="button" class="btn btn--ghost btn--s" data-visor="-1" aria-label="Anterior">←</button>
          <span id="visor-titulo" class="text-s"></span>
          <button type="button" class="btn btn--ghost btn--s" data-visor="1" aria-label="Siguiente">→</button>
          <button type="button" class="btn btn--secondary btn--s" data-visor="cerrar">Cerrar</button>
        </div>
      </div>
    </dialog>
  </section>`;
}

function poi(x) {
  const md = modo(x);
  return `<li><button type="button" class="poi" data-poi="${esc(x.id)}">
    ${icono(x.icono)}
    <span class="poi__text"><span class="poi__name">${esc(x.nombre)}</span><span class="poi__detail">${esc(x.detalle || x.tipo)} · ${distanciaTexto(x.distanciaRutaM ?? x.distanciaM)}</span></span>
    <span class="poi__time">${md ? `${md.min} min<span class="poi__mode">${md.texto}</span>` : ''}</span>
  </button></li>`;
}

function entorno(m) {
  const cats = visibles(m.entorno);
  if (!cats.length) return '';
  const hayMapa = m.promo.coordenadas && m.promo.mapa?.estilo;
  return `<section class="section" id="entorno" aria-labelledby="ent-t">
    <h2 id="ent-t" class="title-l">Entorno y servicios</h2>
    <div class="nearby">
      ${hayMapa ? `<div class="nearby__map"><div class="map" id="mapa-entorno" role="region" aria-label="Mapa del entorno"><div class="media-placeholder nearby__placeholder">${icono('mapa', 'icon icon--l')}<span>Cargando mapa…</span></div></div></div>` : ''}
      <div class="nearby__list">
        ${cats.map((c) => `<div class="nearby__group">
          <h3 class="title-s">${esc(c.nombre)}</h3>
          <ul class="poi-list">${c.items.map(poi).join('')}</ul>
        </div>`).join('')}
      </div>
    </div>
    <p class="text-muted text-s">${esc(m.promo.entorno?.nota || '')} ${m.entorno?.generadoEn ? `Actualizado el ${new Date(m.entorno.generadoEn).toLocaleDateString('es-ES')}.` : ''}</p>
  </section>`;
}

// Lo más destacado: los servicios del entorno marcados como destacados + los equipamientos.
function destacados(m) {
  const dest = destacadosEntorno(m.entorno);
  const eq = m.promo.equipamientos || [];
  if (!dest.length && !eq.length) return '';
  return `<section class="section" id="destacados" aria-labelledby="des-t">
    <h2 id="des-t" class="title-l">Lo más destacado</h2>
    ${dest.length ? `<ul class="highlights">
      ${dest.map((x) => {
        const md = modo(x);
        return `<li class="highlight">
        ${icono(x.icono, 'icon icon--l')}
        <span class="highlight__time">${md ? `${md.min} min` : distanciaTexto(x.distanciaM)}</span>
        <span class="highlight__text">${md ? `${md.texto} hasta ` : 'hasta '}${x.tipo && !x.nombre.toLowerCase().includes(x.tipo.toLowerCase().split(' ')[0]) ? `${esc(x.tipo.toLowerCase())} ` : ''}<strong>${esc(x.nombre)}</strong></span>
      </li>`;
      }).join('')}
    </ul>` : ''}
    ${equipamientos(eq)}
  </section>`;
}

function equipamientos(items) {
  if (!items?.length) return '';
  return `<div class="stack" id="equipamientos">
    <h3 class="title-s">Equipamientos</h3>
    <ul class="amenities">${items.map((x) => `<li class="amenity">
      ${icono(x.icono, 'icon icon--l')}
      <span class="amenity__name">${esc(x.nombre)}</span>
      ${x.detalle ? `<span class="amenity__detail">${esc(x.detalle)}</span>` : ''}
    </li>`).join('')}</ul>
  </div>`;
}

export function render({ m }) {
  const p = m.promo;
  const disp = m.viviendas.filter((v) => v.estado === 'disponible').length;
  const tips = m.resumenTipologias();
  const desde = Math.min(...tips.map((t) => t.desde).filter((x) => x != null));
  const portadaImg = p.portada || p.galeria?.[0];
  // Con varios tipos de casa, el recorrido empieza eligiendo el tipo.
  const empezar = m.conPasoTipo
    ? { href: '#/tipo', texto: m.esBloque ? 'Elegir tipo de vivienda' : 'Elegir tipo de casa' }
    : { href: '#/implantacion', texto: p.webSpira ? (m.esBloque ? 'Elegir vivienda' : 'Elegir casa') : 'Ver viviendas' };
  const secciones = [
    ['promocion', 'La promoción', true],
    ['tipologias', 'Tipos de vivienda', true],
    ['galeria', 'Galería', p.galeria?.length],
    ['urbanizacion', m.esBloque ? 'Edificio' : 'Urbanización', !p.webSpira],
    ['destacados', 'Destacados', p.equipamientos?.length || visibles(m.entorno).length],
    ['entorno', 'Entorno', visibles(m.entorno).length],
    ['video', p.videoDestacado?.src ? 'Vídeo' : 'Recorrido', p.videoDestacado],
    ['calidades', 'Calidades', partidas(m).generales.length],
  ].filter((s) => s[2]);

  return `<section class="hero">
    <div class="hero__visual">${media({ ...(portadaImg || { titulo: 'Render aéreo de la promoción' }), miniatura: null, eager: true }, 'hero__media')}${p.imagenesIlustrativas && portadaImg?.src ? '<span class="media-tag">Imagen ilustrativa</span>' : ''}</div>
    <div class="hero__content">${p.webSpira ? `
      <h1 class="title-xl">${esc(p.nombre)}</h1>
      <ul class="hero__lineas">
        <li>${ico('<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0113 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>')}${esc(p.ubicacion)}</li>
        <li>${ico('<path d="M4 20V10l8-6 8 6v10"/><path d="M10 20v-5h4v5"/>')}${esc(TIPO_PROMO[p.tipo] || '')} · ${m.viviendas.length} viviendas</li>
        ${p.entregaPrevista ? `<li>${ico('<rect x="3.5" y="5" width="17" height="15.5" rx="1"/><path d="M3.5 10h17M8 3v4M16 3v4"/>')}Entrega prevista ${esc(p.entregaPrevista)}</li>` : ''}
      </ul>
      <p class="hero__dato"><span class="label">Desde</span> <strong class="price price--l">${precio(desde)}</strong><span class="hero__libres">${plural(disp, 'libre', 'libres')} de ${m.viviendas.length}</span></p>
      <div class="hero__actions">
        <a class="btn btn--primary btn--next" href="${empezar.href}">${empezar.texto}</a>
        ${p.folleto?.src ? `<a class="link" href="${esc(p.folleto.src)}" download>Descargar folleto (${esc(p.folleto.formato || 'PDF')})</a>` : ''}
      </div>` : `
      <p class="eyebrow">${esc(p.ubicacion)} · Entrega prevista ${esc(p.entregaPrevista)}</p>
      <h1 class="title-xl">${esc(p.nombre)}</h1>
      <p class="lead">${esc(p.lema)}</p>
      <p class="text-muted">${esc(p.descripcion)}</p>
      <p><span class="label">Desde</span> <strong class="price price--l">${precio(desde)}</strong></p>
      <div class="hero__actions">
        <a class="btn btn--primary btn--next" href="${empezar.href}">${empezar.texto}</a>
        ${p.videoDestacado ? `<button type="button" class="btn btn--secondary" data-accion="ver-video">${icono('play')}${p.videoDestacado.src ? 'Ver vídeo' : 'Ver recorrido'}</button>` : ''}
        ${folleto(p.folleto, 'btn btn--ghost')}
      </div>
      <p class="text-muted text-s">${plural(disp, 'vivienda disponible', 'viviendas disponibles')} de ${m.viviendas.length}</p>`}
    </div>
  </section>

  <nav class="subnav" aria-label="Secciones de la promoción">
    ${p.webSpira ? `<a class="subnav__id" href="#/" aria-label="${esc(p.nombre)}, inicio de la promoción"><span class="subnav__logo" aria-hidden="true">${esc((p.promotora || '').split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase())}</span><span class="subnav__nombre">${esc(p.nombre)}</span></a>
    <button type="button" class="subnav__menu" aria-expanded="false" aria-controls="subnav-lista">Secciones</button>` : ''}
    <ul id="subnav-lista">${secciones.map(([id, n]) => `<li><a href="#${id}" data-ancla="${id}">${n}</a></li>`).join('')}${p.webSpira ? `
      <li class="subnav__extra"><span>${esc(p.promotora || '')}</span></li>
      ${p.promotoraId ? `<li class="subnav__extra"><a href="configurador.html?promotora=${encodeURIComponent(p.promotoraId)}">Otras promociones</a></li>` : ''}
      <li class="subnav__extra"><button type="button" data-accion="contacto">Contactar</button></li>` : ''}</ul>
    <a class="btn btn--primary btn--s subnav__cta" href="${empezar.href}">${m.conPasoTipo && !m.esBloque ? 'Elegir casa' : empezar.texto}</a>
  </nav>
  ${p.webSpira ? `<div class="barra-promo" aria-hidden="false"><span>${plural(disp, 'libre', 'libres')} de ${m.viviendas.length}</span><a class="btn btn--primary btn--next" href="${empezar.href}">${m.conPasoTipo && !m.esBloque ? 'Elegir casa' : empezar.texto}</a></div>` : ''}

  <section class="section" id="promocion" aria-labelledby="pro-t">
    <h2 id="pro-t" class="title-l">La promoción</h2>
    <div class="about">
      <div class="about__text">${(p.descripcionLarga || [p.descripcion]).map((t) => `<p>${esc(t)}</p>`).join('')}</div>
      ${p.datosClave?.length ? `<dl class="key-facts">${p.datosClave.map((d) => `<div><dt>${esc(d.etiqueta)}</dt><dd>${esc(d.valor)}</dd></div>`).join('')}</dl>` : ''}
    </div>
  </section>

  <section class="section" id="tipologias" aria-labelledby="tip-t">
    <h2 id="tip-t" class="title-l">Tipos de vivienda</h2>
    <ul class="cards cards--3">
      ${tips.map(({ t, total, disponibles, desde: d }) => `<li class="card">
        ${t.imagen ? `<div class="card__media"><img src="${esc(t.imagen)}" alt="${esc(t.nombre)}" loading="lazy">${p.imagenesIlustrativas ? '<span class="media-tag">Imagen ilustrativa</span>' : ''}</div>` : `<div class="card__media media-placeholder" aria-hidden="true"><span>${esc(t.nombre)}</span></div>`}
        <div class="card__body">
          <h3 class="title-s">${esc(t.nombre)}</h3>
          <p class="text-muted">${t.dormitorios} dormitorios · ${t.banos} baños · ${t.m2Construidos} m² construidos</p>
          <p><span class="label">Desde</span> <strong class="price">${precio(d)}</strong></p>
          <p class="text-muted">${plural(disponibles, 'disponible', 'disponibles')} de ${total}</p>
          <a class="btn btn--secondary btn--next" href="#/implantacion?tipo=${esc(m.tipoCompraDe({ tipologia: t.id })?.id || t.id)}">Ver ${esc((m.tipoCompraDe({ tipologia: t.id })?.nombre || 'estas viviendas').toLowerCase())}</a>
        </div>
      </li>`).join('')}
    </ul>
  </section>

  ${galeria(p.galeria, p.imagenesIlustrativas, p.webSpira)}
${p.webSpira ? '' : `  <section class="section" id="urbanizacion" aria-labelledby="urb-t">
    <div class="row row--between">
      <h2 id="urb-t" class="title-l">${m.t.planoConjunto}</h2>
      <a class="link" href="#/implantacion">Elegir vivienda en el plano</a>
    </div>
    ${conjunto(m, { vista: 'aerea' })}
    ${leyenda()}
  </section>`}

  ${destacados(m)}
  ${entorno(m)}
  ${video(p.videoDestacado, p.imagenesIlustrativas)}
  ${calidades(m, { claseTitulo: 'title-l' })}

  <section class="cta-band">
    <div>
      <h2 class="title-l">${m.t.elige}</h2>
      <p class="text-muted">Mira el plano de cada casa, cambia los acabados y consulta el precio al momento.</p>
    </div>
    <div class="row">${p.webSpira ? '<button type="button" class="btn btn--secondary" data-accion="contacto">Contactar<span class="solo-escritorio"> con la promotora</span></button>' : folleto(p.folleto, 'btn btn--secondary')}<a class="btn btn--primary btn--next" href="${empezar.href}">${empezar.texto}</a></div>
  </section>`;
}

export function mount(el, { m }) {
  // Dentro de Spira: la barra de secciones enseña el nombre de la promoción cuando se queda fija
  // arriba, y en móvil las secciones se abren desde «Secciones».
  const sub = el.querySelector('.subnav');
  if (sub && m.promo.webSpira) {
    const centinela = document.createElement('div');
    centinela.className = 'subnav__centinela';
    sub.before(centinela);
    new IntersectionObserver(([e]) => sub.classList.toggle('is-stuck', !e.isIntersecting && e.boundingClientRect.top < 0)).observe(centinela);
    const boton = sub.querySelector('.subnav__menu');
    const cerrar = () => { sub.classList.remove('is-open'); boton.setAttribute('aria-expanded', 'false'); boton.textContent = 'Secciones'; };
    boton.addEventListener('click', () => {
      const abierto = sub.classList.toggle('is-open');
      boton.setAttribute('aria-expanded', String(abierto));
      boton.textContent = abierto ? 'Cerrar' : 'Secciones';
    });
    sub.querySelectorAll('#subnav-lista a, #subnav-lista button').forEach((a) => a.addEventListener('click', cerrar));
  }
  portadaViva(el);
  // Anclas internas: el router usa el hash, así que el desplazamiento se hace a mano.
  el.querySelectorAll('[data-ancla]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    el.querySelector(`#${a.dataset.ancla}`)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }));

  el.querySelector('[data-accion="ver-video"]')?.addEventListener('click', () => {
    const sec = el.querySelector('#video');
    sec.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    sec.querySelector('video')?.play().catch(() => {});
  });

  // Mapa del entorno: se monta al acercarse a la sección (no carga MapLibre si no se ve).
  const mapaEl = el.querySelector('#mapa-entorno');
  let mapa = null;
  if (mapaEl) {
    const items = visibles(m.entorno).flatMap((c) => c.items);
    const io = new IntersectionObserver(async (ents) => {
      if (!ents.some((x) => x.isIntersecting)) return;
      io.disconnect();
      mapa = await montarMapa(mapaEl, m, items);
    }, { rootMargin: '400px' });
    io.observe(mapaEl);
    el.querySelectorAll('[data-poi]').forEach((b) => b.addEventListener('click', () => {
      el.querySelectorAll('.poi--active').forEach((x) => x.classList.remove('poi--active'));
      b.classList.add('poi--active');
      mapa?.enfocar(b.dataset.poi);
    }));
  }

  montarConjunto(el, m);
  const sec = el.querySelector('#secuencia');
  if (sec) secuencia(sec);

  const esc_ = el.querySelector('[data-showcase]');
  if (esc_) montarEscaparate(esc_);
  const items = m.promo.galeria || [];
  const dlg = el.querySelector('#visor-galeria');
  if (!dlg) return;
  let i = 0;
  const pintar = () => {
    const it = items[i];
    el.querySelector('#visor-stage').innerHTML = media({ ...it, miniatura: null }, 'lightbox__media');
    el.querySelector('#visor-titulo').textContent = `${it.titulo} · ${i + 1}/${items.length}`;
  };
  el.querySelectorAll('[data-galeria]').forEach((b) => b.addEventListener('click', () => { i = Number(b.dataset.galeria); pintar(); dlg.showModal(); }));
  dlg.addEventListener('click', (e) => {
    const b = e.target.closest('[data-visor]');
    if (!b) { if (e.target === dlg) dlg.close(); return; }
    if (b.dataset.visor === 'cerrar') { dlg.close(); return; }
    i = (i + Number(b.dataset.visor) + items.length) % items.length; pintar();
  });
  dlg.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { i = (i + (e.key === 'ArrowRight' ? 1 : -1) + items.length) % items.length; pintar(); }
  });
  dlg.addEventListener('close', () => { el.querySelector('#visor-stage').innerHTML = ''; });
}
