// Escaparate deslizante de la web de Spira (inicio y galería de las promociones dentro de Spira).
// Flechas, arrastre con ratón, teclado y barra de avance. Las imágenes se desplazan un poco según su
// posición (efecto de profundidad) salvo con movimiento reducido.
const reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function montarEscaparate(sec) {
  const pista = sec.querySelector('.l-showcase__track');
  if (!pista) return;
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
      const d = (r.left + r.width / 2 - centro) / innerWidth;
      li.querySelector('img')?.style.setProperty('--desvio', `${(d * -6).toFixed(2)}%`);
    }
  };
  [antes, despues].forEach((b) => b?.addEventListener('click', () => pista.scrollBy({ left: Number(b.dataset.dir) * paso(), behavior: reducir ? 'auto' : 'smooth' })));
  pista.addEventListener('scroll', () => requestAnimationFrame(pintar), { passive: true });
  addEventListener('resize', pintar);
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
  pista.addEventListener('click', (e) => { if (movido) { e.preventDefault(); e.stopPropagation(); movido = false; } }, true);
  pista.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); pista.scrollBy({ left: (e.key === 'ArrowRight' ? 1 : -1) * paso(), behavior: 'smooth' }); }
  });
  pintar();
}
