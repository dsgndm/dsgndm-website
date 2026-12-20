// Movimiento de Spira: microanimaciones con GSAP.
// Todo sale de los tokens de styles/tokens.css (--duration-*, --ease-*-js, --motion-*), así que
// cambiar el ritmo de la marca es cambiar tokens, no código. Si el usuario pide reducir el movimiento
// (o GSAP no ha cargado) no se anima nada y la interfaz queda en su estado final.

const raizCss = () => getComputedStyle(document.documentElement);
const token = (nombre) => raizCss().getPropertyValue(nombre).trim();

export const reducir = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const gsap = () => (!reducir() && window.gsap) || null;

/** Duración de un token (--duration-fast | base | slow) en segundos, para GSAP. */
export function duracion(nombre = 'base') {
  const v = token(`--duration-${nombre}`);
  const n = parseFloat(v);
  if (Number.isNaN(n)) return 0.233;
  return v.endsWith('ms') ? n / 1000 : n;
}
/** Curva GSAP equivalente a la curva CSS del mismo nombre (--ease-out-js…). */
const curva = (nombre = 'out') => token(`--ease-${nombre}-js`) || 'power3.out';
const distancia = () => parseFloat(token('--motion-distance')) || 13;
const escalonado = () => (parseFloat(token('--motion-stagger')) || 55) / 1000;

// Grupos cuyos elementos entran escalonados al aparecer en pantalla.
const GRUPOS = [
  '.cards', '.highlights', '.amenities', '.kpis', '.options', '.specs', '.gallery',
  '.poi-list', '.requests', '.building__stack', '.facts', '.key-facts', '.line-items',
].join(',');

/** Entrada de una vista: fundido corto del contenedor y escalonado de las listas al verse. */
export function entradaVista(raiz) {
  const g = gsap();
  if (!g || !raiz) return;
  g.from(raiz, { opacity: 0, y: distancia() / 2, duration: duracion('base'), ease: curva('out'), clearProps: 'opacity,transform' });
  revelar(raiz);
}

let observador;
/** Escalona los hijos de cada grupo cuando el grupo entra en pantalla (una sola vez). */
export function revelar(raiz) {
  const g = gsap();
  if (!g || !('IntersectionObserver' in window)) return;
  observador ??= new IntersectionObserver((entradas) => {
    for (const e of entradas) {
      if (!e.isIntersecting) continue;
      observador.unobserve(e.target);
      g.to(e.target.children, {
        opacity: 1, y: 0, duration: duracion('slow'), ease: curva('out'),
        stagger: { each: escalonado(), amount: Math.min(0.377, escalonado() * e.target.children.length) },
        clearProps: 'opacity,transform',
      });
    }
  }, { rootMargin: '0px 0px -8% 0px' });
  raiz.querySelectorAll(GRUPOS).forEach((grupo) => {
    if (grupo.dataset.revelado || !grupo.children.length) return;
    grupo.dataset.revelado = '1';
    g.set(grupo.children, { opacity: 0, y: distancia() });
    observador.observe(grupo);
  });
}

/** Pulso breve al elegir algo (muestra de acabado, chip…). */
export function pulso(el) {
  const g = gsap();
  if (!g || !el) return;
  g.fromTo(el, { scale: 0.9 }, { scale: 1, duration: duracion('slow'), ease: curva('spring'), clearProps: 'transform' });
}

/** Cuenta de un importe a otro en el mismo elemento (precio total al cambiar acabados). */
export function contar(el, desde, hasta, formato) {
  const g = gsap();
  if (!el) return;
  if (!g || desde == null || desde === hasta) { el.textContent = formato(hasta); return; }
  const o = { n: desde };
  el.textContent = formato(desde);
  g.to(o, {
    n: hasta, duration: duracion('slow'), ease: curva('out'),
    onUpdate: () => { el.textContent = formato(Math.round(o.n)); },
    onComplete: () => { el.textContent = formato(hasta); },
  });
}

/** Aparición de un elemento flotante (aviso, barra de publicación). */
export function aparecer(el) {
  const g = gsap();
  if (!g || !el) return;
  g.from(el, { opacity: 0, y: distancia(), duration: duracion('base'), ease: curva('out'), clearProps: 'opacity,transform' });
}

/** Salida de un elemento flotante; llama a fin() al terminar (o al momento sin animación). */
export function desaparecer(el, fin) {
  const g = gsap();
  if (!g || !el) { fin(); return; }
  g.to(el, { opacity: 0, y: distancia() / 2, duration: duracion('fast'), ease: curva('in'), onComplete: fin });
}

/** Cambio de contenido en un mismo sitio (pestañas): fundido corto. */
export function fundido(el) {
  const g = gsap();
  if (!g || !el) return;
  g.from(el, { opacity: 0, duration: duracion('fast'), ease: curva('out'), clearProps: 'opacity' });
  revelar(el);
}

/** Aviso de error en un formulario: un vaivén corto que no mueve la maqueta. */
export function sacudir(el) {
  const g = gsap();
  if (!g || !el) return;
  const d = distancia() / 3;
  g.fromTo(el, { x: 0 }, { keyframes: { x: [0, -d, d, -d / 2, d / 2, 0] }, duration: duracion('slow'), ease: 'none', clearProps: 'transform' });
}

/** Cabecera fija que gana sombra al desplazarse (sin línea de separación). */
let cabeceraLista = false;
export function cabeceraFlotante() {
  if (cabeceraLista) return;
  cabeceraLista = true;
  const marcar = () => document.querySelectorAll('.header').forEach((h) => h.classList.toggle('is-scrolled', scrollY > 8));
  addEventListener('scroll', marcar, { passive: true });
  marcar();
}

/**
 * Portada: entrada escalonada del bloque principal, imagen que se asienta (escala) y parallax suave
 * al desplazarse, y el subíndice de secciones marca dónde estás.
 */
export function portadaViva(raiz) {
  const nav = raiz.querySelector('.subnav');
  if (nav && 'IntersectionObserver' in window) {
    const enlaces = [...nav.querySelectorAll('[data-ancla]')];
    const io = new IntersectionObserver((entradas) => {
      for (const e of entradas) {
        if (!e.isIntersecting) continue;
        enlaces.forEach((a) => a.classList.toggle('is-active', a.dataset.ancla === e.target.id));
      }
    }, { rootMargin: '-35% 0px -60% 0px' });
    enlaces.forEach((a) => { const s = raiz.querySelector(`#${a.dataset.ancla}`); if (s) io.observe(s); });
  }
  const g = gsap();
  if (!g) return;
  const visual = raiz.querySelector('.hero__visual');
  const media = visual?.firstElementChild;
  const contenido = raiz.querySelector('.hero__content');
  if (media) g.from(media, { scale: 1.08, duration: duracion('slow') * 3, ease: curva('out') });
  if (contenido) {
    g.from(contenido, { y: distancia() * 2, opacity: 0, duration: duracion('slow'), ease: curva('out'), delay: duracion('fast'), clearProps: 'opacity,transform' });
    g.from(contenido.children, { y: distancia(), opacity: 0, duration: duracion('slow'), ease: curva('out'), stagger: escalonado(), delay: duracion('base'), clearProps: 'opacity,transform' });
  }
  if (visual && media) {
    // La imagen se desplaza más despacio que la página dentro de su marco (que recorta).
    visual.classList.add('hero__visual--parallax');
    const mover = g.quickSetter(media, 'y', 'px');
    const alDesplazar = () => {
      if (!media.isConnected) { removeEventListener('scroll', alDesplazar); return; }
      const alto = visual.offsetHeight;
      if (scrollY < alto * 1.5) mover(Math.round(Math.min(scrollY, alto) * 0.18));
    };
    addEventListener('scroll', alDesplazar, { passive: true });
  }
}

/**
 * Pase de imágenes de la portada (cuando la promoción aún no tiene vídeo): fundido entre
 * diapositivas con zoom lento, textos que entran y puntos que marcan el avance.
 * Se pausa fuera de pantalla y con el botón. Con movimiento reducido no avanza solo.
 */
export function secuencia(raiz, { cada = 5.5 } = {}) {
  const slides = [...raiz.querySelectorAll('.sequence__slide')];
  const puntos = [...raiz.querySelectorAll('[data-paso]')];
  const boton = raiz.querySelector('[data-secuencia]');
  if (slides.length < 2) return;
  const g = gsap();
  let i = 0, enPantalla = false, pausado = !g, temporizador = null, barra = null;

  const marcar = () => puntos.forEach((p, k) => {
    p.setAttribute('aria-current', k === i ? 'true' : 'false');
    const s = p.querySelector('span');
    if (g) { g.killTweensOf(s); g.set(s, { scaleX: k < i ? 1 : 0 }); }
  });
  const animarDiapo = (k) => {
    const s = slides[k], img = s.querySelector('img'), txt = s.querySelector('.sequence__text');
    if (!g) return;
    g.fromTo(img, { scale: 1.02, xPercent: k % 2 ? 1.5 : -1.5 }, { scale: 1.1, xPercent: 0, duration: cada + 1.5, ease: 'none' });
    g.fromTo(txt, { y: distancia(), opacity: 0 }, { y: 0, opacity: 1, duration: duracion('slow'), delay: 0.4, ease: curva('out') });
  };
  const ir = (k) => {
    const prev = slides[i];
    i = (k + slides.length) % slides.length;
    const next = slides[i];
    if (prev !== next) {
      next.classList.add('is-active');
      if (g) {
        g.fromTo(next, { opacity: 0 }, { opacity: 1, duration: 1.1, ease: 'power1.inOut', onComplete: () => prev.classList.remove('is-active') });
      } else prev.classList.remove('is-active');
    }
    animarDiapo(i); marcar(); programar();
  };
  const programar = () => {
    clearTimeout(temporizador); barra?.kill();
    if (pausado || !enPantalla || !raiz.isConnected) return;
    const s = puntos[i]?.querySelector('span');
    if (g && s) barra = g.fromTo(s, { scaleX: 0 }, { scaleX: 1, duration: cada, ease: 'none' });
    temporizador = setTimeout(() => raiz.isConnected && ir(i + 1), cada * 1000);
  };
  const pintarBoton = () => {
    if (!boton) return;
    boton.setAttribute('aria-label', pausado ? 'Reproducir' : 'Pausar');
    boton.innerHTML = pausado
      ? '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>'
      : '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>';
  };
  boton?.addEventListener('click', () => { pausado = !pausado; if (!pausado && !g) pausado = true; pintarBoton(); programar(); });
  puntos.forEach((p) => p.addEventListener('click', () => ir(Number(p.dataset.paso))));
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((ents) => { enPantalla = ents.some((e) => e.isIntersecting); programar(); }, { threshold: 0.35 }).observe(raiz);
  } else enPantalla = true;
  if (!g && boton) boton.hidden = true;
  pintarBoton(); animarDiapo(0); marcar();
}

// Pestañas segmentadas con un indicador que se desliza hasta la elegida (en vez de saltar).
// Un único observador para toda la página: sirve también para las pestañas que se repintan.
export function pestanasDeslizantes(raiz = document.body) {
  let pendiente = false;
  const colocar = () => {
    pendiente = false;
    raiz.querySelectorAll('.segmented').forEach((seg) => {
      const sel = seg.querySelector('[aria-selected="true"]');
      if (!sel || !seg.offsetWidth) return;
      let thumb = seg.querySelector(':scope > .segmented__thumb');
      if (!thumb) {
        thumb = document.createElement('span');
        thumb.className = 'segmented__thumb';
        thumb.setAttribute('aria-hidden', 'true');
        thumb.style.transition = 'none';
        seg.prepend(thumb);
        seg.classList.add('has-thumb');
        requestAnimationFrame(() => requestAnimationFrame(() => { thumb.style.transition = ''; }));
      }
      thumb.style.width = `${sel.offsetWidth}px`;
      thumb.style.transform = `translate(${sel.offsetLeft}px, ${sel.offsetTop - 4}px)`;
      thumb.style.height = `${sel.offsetHeight}px`;
      thumb.style.top = '4px'; thumb.style.bottom = 'auto';
    });
  };
  const pedir = () => { if (!pendiente) { pendiente = true; requestAnimationFrame(colocar); } };
  new MutationObserver((muts) => {
    if (muts.some((m) => m.type === 'childList' ? [...m.addedNodes].some((n) => n.nodeType === 1 && !n.classList?.contains('segmented__thumb')) : m.attributeName === 'aria-selected')) pedir();
  }).observe(raiz, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-selected'] });
  addEventListener('resize', pedir, { passive: true });
  document.fonts?.ready.then(pedir);
  pedir();
}
