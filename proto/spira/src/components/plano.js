import { esc } from '../format.js';

// Plano por plantas (sótano, baja, primera…). Los SVG vienen de la tipología.
export function plano(tip, plantaId) {
  const plantas = tip.plantas || [];
  const activa = plantas.find((p) => p.id === plantaId) || plantas[0];
  if (!activa) return `<div class="plan plan--empty">Plano no disponible</div>`;
  return `<div class="plan">
    ${plantas.length > 1 ? `<div class="segmented" role="tablist" aria-label="Plantas">
      ${plantas.map((p) => `<button type="button" role="tab" class="segmented__item" aria-selected="${p.id === activa.id}" data-planta="${esc(p.id)}">${esc(p.nombre)}</button>`).join('')}
    </div>` : ''}
    <figure class="plan__figure">
      <img src="${esc(activa.plano)}" alt="Plano de ${esc(tip.nombre.toLowerCase())}, ${esc(activa.nombre.toLowerCase())}" loading="lazy">
    </figure>
  </div>`;
}

export function montarPlano(raiz, tip, alCambiar) {
  raiz.querySelectorAll('[data-planta]').forEach((b) => {
    b.addEventListener('click', () => alCambiar(b.dataset.planta));
  });
}
