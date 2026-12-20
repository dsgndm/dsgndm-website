// Página de inicio de Spira: apariciones al hacer scroll, pasos del comprador y formulario de contacto.
import { montarMenuMovil } from './menu-movil.js';
const reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.documentElement.classList.toggle('js-motion', !reducir);

// ---------- Cabecera con sombra al bajar ----------
const cabecera = document.getElementById('cabecera');
const alBajar = () => cabecera.classList.toggle('is-scrolled', scrollY > 8);
addEventListener('scroll', alBajar, { passive: true });
alBajar();

// ---------- Menú en móvil ----------
montarMenuMovil(cabecera);

// ---------- Apariciones escalonadas ----------
const observador = new IntersectionObserver((entradas) => {
  for (const e of entradas) {
    if (!e.isIntersecting) continue;
    e.target.classList.add('is-in');
    observador.unobserve(e.target);
  }
}, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
document.querySelectorAll('[data-aparece], [data-escena]').forEach((el) => {
  // Retardo según la posición entre sus hermanos con data-aparece (listas, rejillas).
  const hermanos = [...(el.parentElement?.children || [])].filter((h) => h.hasAttribute('data-aparece'));
  el.style.setProperty('--retardo', `${Math.min(hermanos.indexOf(el), 6) * 70}ms`);
  observador.observe(el);
});

// ---------- Flotación suave de la tarjeta de solicitud y el móvil ----------
const flotantes = [...document.querySelectorAll('[data-flota]')];
if (!reducir && flotantes.length) {
  let pendiente = false;
  const mover = () => {
    pendiente = false;
    const y = scrollY;
    for (const el of flotantes) el.style.transform = `translate3d(0, ${(y * 0.06 * Number(el.dataset.flota)).toFixed(1)}px, 0)`;
  };
  addEventListener('scroll', () => { if (!pendiente) { pendiente = true; requestAnimationFrame(mover); } }, { passive: true });
}

// ---------- Pasos del comprador: clic o avance automático mientras se ven ----------
const pasos = document.querySelector('[data-pasos]');
if (pasos) {
  const items = [...pasos.querySelectorAll('.l-step')];
  const marcos = [...pasos.querySelectorAll('.l-steps__frames img')];
  const DURACION = 6000;
  let actual = 0; let temporizador = null; let visible = false; let manual = false;
  items.forEach((li) => li.insertAdjacentHTML('beforeend', '<span class="l-step__bar" aria-hidden="true"></span>'));
  pasos.style.setProperty('--l-paso', `${DURACION}ms`);

  const activar = (i) => {
    actual = i;
    items.forEach((li, j) => {
      li.classList.toggle('is-active', j === i);
      li.querySelector('.l-step__btn').setAttribute('aria-pressed', String(j === i));
      const barra = li.querySelector('.l-step__bar');
      barra.classList.remove('is-running');
      if (j === i && visible && !manual && !reducir) { void barra.offsetWidth; barra.classList.add('is-running'); }
    });
    marcos.forEach((img, j) => img.classList.toggle('is-active', j === i));
    programar();
  };
  const programar = () => {
    clearTimeout(temporizador);
    if (visible && !manual && !reducir) temporizador = setTimeout(() => activar((actual + 1) % items.length), DURACION);
  };
  items.forEach((li, i) => li.querySelector('.l-step__btn').addEventListener('click', () => { manual = true; activar(i); }));
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; activar(actual); }, { threshold: 0.35 }).observe(pasos);
  // Precarga de las capturas para que el cambio sea instantáneo.
  marcos.forEach((img) => { img.loading = 'eager'; });
}

// ---------- Formulario de contacto ----------
const form = document.getElementById('form-contacto');
if (form) {
  const error = document.getElementById('contacto-error');
  const ok = document.getElementById('contacto-ok');
  const boton = form.querySelector('button[type=submit]');
  const mostrarError = (texto) => { error.textContent = texto; error.hidden = false; };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    error.hidden = true;
    const d = Object.fromEntries(new FormData(form));
    if (!d.nombre?.trim() || !d.empresa?.trim()) return mostrarError('Escribe tu nombre y el de tu empresa.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email || '')) return mostrarError('Revisa el correo electrónico.');
    if (!d.consentimiento) return mostrarError('Para responderte necesitamos tu permiso para usar estos datos.');
    boton.setAttribute('aria-busy', 'true');
    try {
      // Versión de demostración dentro de dsgndm.com: el formulario no envía ningún dato.
      throw new Error('demo');
    } catch {
      mostrarError('Esto es una demostración y el formulario no envía datos. Para hablar conmigo, escríbeme desde dsgndm.com.');
    } finally {
      boton.removeAttribute('aria-busy');
    }
  });
}

// ---------- Fotos de personas: se ven cuando el archivo existe; si no, queda el hueco ----------
document.querySelectorAll('[data-foto]').forEach((fig) => {
  const img = fig.querySelector('img');
  const listo = () => fig.classList.add('is-ready');
  if (img.complete && img.naturalWidth) listo();
  else { img.addEventListener('load', listo); img.addEventListener('error', () => img.remove()); }
});

// ---------- Portada: el selector de suelo cambia solo, con el render y el total ----------
const demo = document.querySelector('[data-demo-acabados]');
if (demo && !reducir) {
  const opciones = [...demo.querySelectorAll('.l-picker__opt')];
  const renders = [...demo.querySelectorAll('.l-render img')];
  const total = demo.querySelector('[data-total]');
  const totales = ['585.000 €', '594.800 €', '592.200 €'];
  let i = 0; let temporizador = null;
  const paso = () => {
    i = (i + 1) % opciones.length;
    opciones.forEach((o, j) => o.classList.toggle('is-active', j === i));
    renders.forEach((r, j) => r.classList.toggle('is-active', j === i));
    total.classList.remove('is-changing'); void total.offsetWidth;
    total.textContent = totales[i]; total.classList.add('is-changing');
  };
  new IntersectionObserver(([e]) => {
    clearInterval(temporizador);
    if (e.isIntersecting) temporizador = setInterval(paso, 3800);
  }, { threshold: 0.3 }).observe(demo);
}

// ---------- Imágenes a sangre: se desplazan un poco más despacio que la página ----------
const conParallax = [...document.querySelectorAll('[data-parallax]')];
if (!reducir && conParallax.length) {
  let pendiente = false;
  const mover = () => {
    pendiente = false;
    const alto = innerHeight;
    for (const img of conParallax) {
      const r = img.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > alto) continue;
      const avance = (r.top + r.height / 2 - alto / 2) / (alto + r.height); // de -0,5 a 0,5
      img.style.transform = `translate3d(0, ${(avance * -12).toFixed(2)}%, 0)`;
    }
  };
  addEventListener('scroll', () => { if (!pendiente) { pendiente = true; requestAnimationFrame(mover); } }, { passive: true });
  mover();
}

// ---------- Vista aérea viva de la promoción (lee los mismos datos que el configurador) ----------
const aerea = document.querySelector('[data-aerea]');
if (aerea) pintarAerea(aerea).catch(() => {});

async function pintarAerea(escena) {
  const id = escena.dataset.aerea;
  const marco = escena.closest('.l-aerea__frame');
  const [mp, csv, promo] = await Promise.all([
    fetch(`data/${id}/masterplan.json`).then((r) => r.json()),
    fetch(`data/${id}/viviendas.csv`).then((r) => r.text()),
    fetch(`data/${id}/promocion.json`).then((r) => r.json()),
  ]);
  const filas = csv.trim().split(/\r?\n/);
  const sep = filas[0].includes(';') ? ';' : ',';
  const claves = filas.shift().split(sep);
  const viviendas = Object.fromEntries(filas.map((f) => {
    const v = Object.fromEntries(f.split(sep).map((x, i) => [claves[i], x]));
    return [v.id, v];
  }));
  const tipos = Object.fromEntries((promo.tipologias || []).map((t) => [t.id, t]));
  const fotos = { AIS: 'aislado', PAR: 'pareados', ADO: 'adosados' };
  const euros = (n) => `${Number(n).toLocaleString('es-ES')} €`;
  const estados = { disponible: 'Disponible', reservada: 'Reservada', vendida: 'Vendida' };
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // Cifras con los datos reales
  const lista = Object.values(viviendas);
  const disponibles = lista.filter((v) => v.estado === 'disponible').length;
  document.querySelectorAll('[data-cifra="total"]').forEach((el) => { el.textContent = lista.length; });
  document.querySelectorAll('[data-cifra="disponible"]').forEach((el) => { el.textContent = disponibles; });
  document.querySelectorAll('.l-hx__meter i').forEach((el) => el.style.setProperty('--v', (disponibles / lista.length).toFixed(3)));

  const a = mp.aerea;
  if (!a) return;
  const capa = escena.querySelector('.l-aerea__pins');
  capa.innerHTML = Object.entries(a.puntos).filter(([pid]) => viviendas[pid]).map(([pid, [x, y]], i) => {
    const v = viviendas[pid];
    const t = tipos[v.tipologia]?.nombre || v.tipologia;
    // En el inicio es solo una muestra: los puntos enseñan la ficha, pero no llevan a ninguna parte.
    return `<span class="l-pin is-${esc(v.estado)}" tabindex="0" role="img" data-id="${pid}"
      style="--x:${(x / a.ancho * 100).toFixed(2)}%;--y:${(y / a.alto * 100).toFixed(2)}%;--i:${i}"
      aria-label="${esc(`Vivienda ${pid}, ${t}, ${estados[v.estado] || v.estado}, ${euros(v.precio)}`)}"><span class="l-pin__dot"></span><span class="l-pin__id">${pid.replace('P-', '')}</span></span>`;
  }).join('');

  const tarjeta = marco.querySelector('.l-aerea__card');
  const pins = [...capa.querySelectorAll('.l-pin')];
  let actual = null;
  const mostrar = (pin) => {
    if (actual === pin) return;
    actual?.classList.remove('is-on');
    actual = pin; pin.classList.add('is-on');
    const v = viviendas[pin.dataset.id];
    const t = tipos[v.tipologia]?.nombre || v.tipologia;
    const foto = fotos[v.tipologia];
    tarjeta.innerHTML = `
      ${foto ? `<img src="assets/${id}/exterior/${foto}-960.webp" alt="" width="960" height="540">` : ''}
      <div class="l-aerea__card-body">
        <p class="l-aerea__card-top"><strong>Vivienda ${esc(v.id)}</strong><span class="l-estado is-${esc(v.estado)}">${esc(estados[v.estado] || v.estado)}</span></p>
        <p class="l-aerea__card-meta">${esc(t)} · ${esc(v.dormitorios)} dormitorios · ${esc(v.m2_construidos)} m² · jardín ${esc(v.m2_jardin)} m²${v.piscina === 'si' ? ' · piscina' : ''}</p>
        <p class="l-aerea__card-precio">${euros(v.precio)}</p>
      </div>`;
    tarjeta.classList.remove('is-in'); void tarjeta.offsetWidth; tarjeta.classList.add('is-in');
    colocar(pin);
  };
  // La ficha se pone al lado de la vivienda, donde haya más sitio
  const colocar = (pin) => {
    if (matchMedia('(max-width: 960px)').matches) return;
    const m = marco.getBoundingClientRect(); const r = pin.getBoundingClientRect();
    const w = tarjeta.offsetWidth; const h = tarjeta.offsetHeight || 330; const sep = 34;
    const cx = r.left - m.left + r.width / 2; const cy = r.top - m.top + r.height / 2;
    let x = cx > m.width / 2 ? cx - sep - w : cx + sep;
    x = Math.min(Math.max(x, 24), m.width - w - 24);
    const y = Math.min(Math.max(cy - h / 2, 24), m.height - h - 24);
    tarjeta.style.setProperty('--cx', `${Math.round(x)}px`);
    tarjeta.style.setProperty('--cy', `${Math.round(y)}px`);
  };
  addEventListener('resize', () => actual && colocar(actual));
  pins.forEach((pin) => {
    pin.addEventListener('pointerenter', () => { parar(); mostrar(pin); });
    pin.addEventListener('focus', () => { parar(); mostrar(pin); });
    pin.addEventListener('click', (e) => {
      parar(); mostrar(pin);
    });
  });
  // Arranca con una vivienda disponible y va enseñando otras hasta que alguien toque
  const libres = pins.filter((p) => p.classList.contains('is-disponible'));
  mostrar(libres.find((p) => p.dataset.id === 'P-05') || pins[0]);
  let reloj = null; let k = 0;
  const parar = () => { clearInterval(reloj); reloj = null; };
  if (!reducir && libres.length > 1) {
    new IntersectionObserver(([e], o) => {
      if (!e.isIntersecting) return; o.disconnect();
      reloj = setInterval(() => { k = (k + 1) % libres.length; mostrar(libres[k]); }, 3400);
    }, { threshold: 0.4 }).observe(escena);
  }
  // En móvil la escena se desliza: empieza centrada
  const sc = escena.parentElement;
  requestAnimationFrame(() => { if (sc.scrollWidth > sc.clientWidth) sc.scrollLeft = (sc.scrollWidth - sc.clientWidth) / 2; });
}

// ---------- Escaparate de proyectos: botones, arrastre, barra de avance y parallax dentro de cada imagen ----------
document.querySelectorAll('[data-showcase]').forEach((sec) => {
  const pista = sec.querySelector('.l-showcase__track');
  const items = [...pista.children];
  const [antes, despues] = sec.querySelectorAll('.l-showcase__btn');
  const barra = sec.querySelector('.l-showcase__bar');
  const paso = () => items[0].getBoundingClientRect().width + parseFloat(getComputedStyle(pista).columnGap || 24);
  const pintar = () => {
    const max = pista.scrollWidth - pista.clientWidth;
    const avance = max > 0 ? pista.scrollLeft / max : 0;
    barra?.style.setProperty('--avance', `${12 + avance * 88}%`);
    if (antes) antes.disabled = pista.scrollLeft < 4;
    if (despues) despues.disabled = pista.scrollLeft > max - 4;
    if (reducir) return;
    const centro = innerWidth / 2;
    for (const li of items) {
      const r = li.getBoundingClientRect();
      if (r.right < 0 || r.left > innerWidth) continue;
      const d = (r.left + r.width / 2 - centro) / innerWidth; // -1..1
      li.querySelector('img').style.setProperty('--desvio', `${(d * -6).toFixed(2)}%`);
    }
  };
  [antes, despues].forEach((b) => b?.addEventListener('click', () => pista.scrollBy({ left: Number(b.dataset.dir) * paso(), behavior: reducir ? 'auto' : 'smooth' })));
  pista.addEventListener('scroll', () => requestAnimationFrame(pintar), { passive: true });
  addEventListener('resize', pintar);
  // Arrastrar con el ratón (en pantalla táctil ya se desliza solo)
  let x0 = 0; let s0 = 0; let movido = false; let pulsado = false;
  pista.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; pulsado = true; movido = false; x0 = e.clientX; s0 = pista.scrollLeft; });
  addEventListener('pointermove', (e) => {
    if (!pulsado) return;
    const dx = e.clientX - x0;
    if (Math.abs(dx) > 4) { movido = true; pista.classList.add('is-dragging'); }
    pista.scrollLeft = s0 - dx;
  });
  addEventListener('pointerup', () => {
    if (!pulsado) return; pulsado = false;
    pista.classList.remove('is-dragging');
    if (movido) { const i = Math.round(pista.scrollLeft / paso()); pista.scrollTo({ left: i * paso(), behavior: 'smooth' }); }
  });
  pista.addEventListener('click', (e) => { if (movido) { e.preventDefault(); movido = false; } }, true);
  pista.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); pista.scrollBy({ left: (e.key === 'ArrowRight' ? 1 : -1) * paso(), behavior: 'smooth' }); }
  });
  pintar();
});

// ---------- Comparador de acabados ----------
document.querySelectorAll('[data-compara]').forEach((caja) => {
  const rango = caja.querySelector('input[type=range]');
  const poner = () => caja.style.setProperty('--pos', `${rango.value}%`);
  rango.addEventListener('input', poner);
  poner();
  // Un vaivén suave la primera vez que se ve, para que se entienda que se puede mover
  if (reducir) return;
  const obs = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    obs.disconnect();
    const t0 = performance.now();
    const anima = (t) => {
      const p = Math.min((t - t0) / 2200, 1);
      rango.value = String(50 + Math.sin(p * Math.PI * 2) * 18 * (1 - p));
      poner();
      if (p < 1) requestAnimationFrame(anima);
    };
    requestAnimationFrame(anima);
  }, { threshold: 0.5 });
  obs.observe(caja);
});

// ---------- Hero: pase de infografías con zum lento y pie del proyecto ----------
const hero = document.querySelector('[data-hero]');
if (hero) {
  requestAnimationFrame(() => requestAnimationFrame(() => hero.classList.add('is-in')));
  const diapos = [...hero.querySelectorAll('.l-hs__slide')];
  const puntos = [...hero.querySelectorAll('.l-hs__dots li')];
  const pie = hero.querySelector('.l-hs__cap');
  const T = 6000;
  hero.style.setProperty('--l-hs-t', `${T}ms`);
  let i = 0; let reloj = null;
  const ir = (n) => {
    diapos[i].classList.remove('is-active');
    i = (n + diapos.length) % diapos.length;
    const d = diapos[i];
    d.querySelector('img').loading = 'eager';
    d.classList.add('is-active');
    puntos.forEach((p, j) => { p.classList.toggle('is-done', j < i); p.classList.remove('is-active'); });
    void puntos[i]?.offsetWidth; puntos[i]?.classList.add('is-active');
    pie.classList.remove('is-changing'); void pie.offsetWidth; pie.classList.add('is-changing');
    pie.innerHTML = `<a href="https://archvizdm.com/proyectos/${d.dataset.url}.html" rel="noopener"><strong>${d.dataset.proyecto}</strong> <span>${d.dataset.tipo} de Archviz·dm</span></a>`;
  };
  if (!reducir && diapos.length > 1) {
    // Precarga la siguiente para que el fundido no espere a la red
    diapos.slice(1).forEach((d) => { d.querySelector('img').loading = 'eager'; });
    const arrancar = () => { clearInterval(reloj); reloj = setInterval(() => ir(i + 1), T); };
    new IntersectionObserver(([e]) => { if (e.isIntersecting) arrancar(); else clearInterval(reloj); }, { threshold: 0.2 }).observe(hero);
    document.addEventListener('visibilitychange', () => { if (document.hidden) clearInterval(reloj); else arrancar(); });
  }
}

// ---------- Hero: entrada del titular y tarjetas que flotan ----------
const hx = document.querySelector('[data-hx]');
if (hx) requestAnimationFrame(() => requestAnimationFrame(() => hx.classList.add('is-in')));

// ---------- Bloque «Así elige el comprador»: suelo y cocina con render y total ----------
document.querySelectorAll('[data-cfg]').forEach((caja) => {
  const BASE = 585000;
  const botones = [...caja.querySelectorAll('.l-cfg__opt')];
  const renders = [...caja.querySelectorAll('.l-cfg__render img')];
  const total = caja.querySelector('[data-cfg-total]');
  const combo = caja.querySelector('[data-cfg-combo]');
  const estado = Object.fromEntries(botones.filter((b) => b.classList.contains('is-active')).map((b) => [b.dataset.grupo, b.dataset.id]));
  const euros = (n) => `${n.toLocaleString('es-ES')} €`;
  let mostrado = BASE;
  const contar = (destino) => {
    if (reducir) { total.textContent = euros(destino); mostrado = destino; return; }
    const desde = mostrado; const t0 = performance.now();
    const paso = (t) => {
      const p = Math.min((t - t0) / 700, 1); const e = 1 - (1 - p) ** 3;
      total.textContent = euros(Math.round((desde + (destino - desde) * e) / 100) * 100);
      if (p < 1) requestAnimationFrame(paso); else mostrado = destino;
    };
    requestAnimationFrame(paso);
  };
  const pintar = () => {
    let extra = 0; const nombres = [];
    for (const b of botones) {
      const on = estado[b.dataset.grupo] === b.dataset.id;
      b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', String(on));
      if (on) { extra += Number(b.dataset.extra); nombres.push(b.querySelector('.l-cfg__name').textContent); }
    }
    renders.forEach((r) => r.classList.toggle('is-active', r.dataset.combo === `${estado.suelo}|${estado.cocina}`));
    combo.textContent = nombres.join(' · ');
    if (total) contar(BASE + extra);
  };
  let demo = null;
  botones.forEach((b) => b.addEventListener('click', () => { clearInterval(demo); demo = null; estado[b.dataset.grupo] = b.dataset.id; pintar(); }));
  // Precarga las combinaciones cuando el bloque se acerca y, si nadie toca, enseña unas cuantas solo
  const guion = [['cocina', 'roble-cuarzo'], ['suelo', 'roble-espiga'], ['cocina', 'grafito-porcelanico'], ['suelo', 'porcelanico-piedra'], ['cocina', 'arena-marmol'], ['suelo', 'roble-natural']];
  let k = 0;
  new IntersectionObserver(([e], obs) => {
    if (!e.isIntersecting) return;
    renders.forEach((r) => { r.loading = 'eager'; });
    if (!reducir && demo === null) demo = setInterval(() => { const [g, id] = guion[k++ % guion.length]; estado[g] = id; pintar(); }, 3200);
    obs.disconnect();
  }, { rootMargin: '200px 0px', threshold: 0.25 }).observe(caja);
});

// ---------- Promociones en venta (inicio): las últimas, con la misma tarjeta que el listado ----------
const destacadas = document.querySelector('[data-destacadas]');
if (destacadas) {
  Promise.all([import('./indice.js'), import('./tarjeta-promo.js')]).then(async ([{ cargarIndice }, { tarjetaPromo }]) => {
    const indice = await cargarIndice().catch(() => null);
    const n = Number(destacadas.dataset.destacadas) || 3;
    // Primero las que tienen viviendas libres y foto; las más recientes del índice van al final.
    const foto = (x) => (x.imagen && !x.imagen.endsWith('.svg') ? 1 : 0);
    const lista = (indice?.lista || []).slice().sort((a, b) => (foto(b) - foto(a)) || (!!b.disponibles - !!a.disponibles)).slice(0, n);
    if (lista.length) destacadas.innerHTML = lista.map(tarjetaPromo).join('');
    else destacadas.closest('section')?.remove();
  });
}
