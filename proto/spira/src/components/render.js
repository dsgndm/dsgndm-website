import { duracion, reducir } from '../motion.js';
import { esc } from '../format.js';

// Visor de render. Dos modos:
// - Por capas: base + una capa por estancia afectada + primer plano opcional. Al cambiar una
//   opción solo se sustituye la capa de esa estancia, con fundido (GSAP si está).
// - Por combinación (vista.imagen): una imagen completa por combinación de acabados, con la
//   ruta como plantilla, p. ej. "renders/salon-{suelo}-{cocina}.webp". Es lo natural cuando cada
//   combinación sale del motor de render (D5, 3ds Max) como una imagen distinta.

export const rutaCombinacion = (vista, sel) => vista.imagen.replace(/\{([\w-]+)\}/g, (_, e) => sel[e] ?? '');

export function visor(vista) {
  if (vista.imagen) {
    return `<div class="render render--combinacion" data-vista="${esc(vista.id)}">
    <div class="render__stage" aria-live="polite"><div class="render__slot" data-combinacion></div>
      <span class="render__tag">Imagen ilustrativa</span></div>
  </div>`;
  }
  return `<div class="render" data-vista="${esc(vista.id)}">
    <div class="render__stage" aria-live="polite">
      <img class="render__layer render__base" src="${esc(vista.base)}" alt="">
      ${vista.estancias.map((e) => `<div class="render__slot" data-estancia="${esc(e)}"></div>`).join('')}
      ${vista.primerPlano ? `<img class="render__layer render__front" src="${esc(vista.primerPlano)}" alt="">` : ''}
    </div>
    <p class="render__note" hidden>Imagen orientativa</p>
  </div>`;
}

const cache = new Map();
function precargar(src) {
  if (!src) return Promise.resolve(false);
  if (!cache.has(src)) {
    cache.set(src, new Promise((ok) => {
      const i = new Image();
      i.onload = () => ok(true);
      i.onerror = () => ok(false);
      i.src = src;
    }));
  }
  return cache.get(src);
}

export function precargarVista(vista, estanciaId, sel, opciones = []) {
  if (vista.imagen) {
    if (sel && vista.estancias.includes(estanciaId)) opciones.forEach((o) => precargar(rutaCombinacion(vista, { ...sel, [estanciaId]: o })));
    return;
  }
  Object.values(vista.capas?.[estanciaId] || {}).forEach(precargar);
}

function fundir(slot, img, actual, animar) {
  const gsap = window.gsap;
  if (animar && actual && gsap && !reducir()) {
    gsap.fromTo(img, { opacity: 0 }, {
      opacity: 1, duration: duracion('render'), ease: 'power2.out',
      onComplete: () => slot.querySelectorAll('img').forEach((x) => x !== img && x.remove()),
    });
  } else {
    slot.querySelectorAll('img').forEach((x) => x !== img && x.remove());
  }
}

async function actualizarCombinacion(raiz, vista, sel, animar) {
  const slot = raiz?.querySelector('[data-combinacion]');
  if (!slot) return { faltan: false };   // la vista ya no está en pantalla
  const src = rutaCombinacion(vista, sel);
  const actual = slot.querySelector('img:last-child');
  if (actual && actual.dataset.src === src) return { faltan: false };
  const ok = await precargar(src);
  if (!ok) return { faltan: true };
  const img = document.createElement('img');
  img.className = 'render__layer'; img.alt = ''; img.src = src; img.dataset.src = src;
  slot.append(img);
  fundir(slot, img, actual, animar);
  return { faltan: false };
}

// Pinta (o actualiza) las capas según la selección. Devuelve si falta alguna capa.
export async function actualizarVisor(raiz, vista, sel, { animar = true } = {}) {
  if (vista.imagen) return actualizarCombinacion(raiz, vista, sel, animar);
  let faltan = false;
  const descripcion = [];
  await Promise.all(vista.estancias.map(async (e) => {
    const slot = raiz.querySelector(`.render__slot[data-estancia="${e}"]`);
    if (!slot) return;
    const src = vista.capas?.[e]?.[sel[e]];
    const actual = slot.querySelector('img:last-child');
    if (actual && actual.dataset.src === src) return;
    const ok = await precargar(src);
    if (!ok) { faltan = true; slot.replaceChildren(); return; }
    const img = document.createElement('img');
    img.className = 'render__layer';
    img.alt = '';
    img.src = src;
    img.dataset.src = src;
    slot.append(img);
    descripcion.push(e);
    fundir(slot, img, actual, animar);
  }));
  const nota = raiz.querySelector('.render__note');
  if (nota) nota.hidden = !faltan;
  return { faltan };
}
