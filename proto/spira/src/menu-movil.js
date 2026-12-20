// Menú lateral de la web de Spira en móvil y tablet (≤ 860 px).
// La cabecera queda limpia: logo a la izquierda y el botón de menú a la derecha. Todo lo demás
// (secciones, Sobre Spira, Acceso promotoras y Pedir una reunión) vive en un panel que entra desde la derecha.
// El panel se construye a partir de la propia cabecera, así no hay que duplicar enlaces en cada página.

const ICONO_MENU = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h18M3 12h18M3 17h18"/></svg>';
const ICONO_CERRAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';

export function montarMenuMovil(cabecera) {
  const boton = cabecera?.querySelector('.l-menu-btn');
  if (!boton || boton.dataset.lateral) return;
  boton.dataset.lateral = '1';
  boton.innerHTML = `${ICONO_MENU}<span class="l-menu-btn__t">Menú</span>`;
  boton.setAttribute('aria-label', 'Abrir el menú');

  const nav = cabecera.querySelector('.l-nav');
  const acceso = cabecera.querySelector('.l-icon-link');
  const cta = cabecera.querySelector('.l-cta-btn');
  const logo = cabecera.querySelector('.l-brand__logo:not(.l-brand__logo--blanco)');
  const id = `${boton.getAttribute('aria-controls') || 'menu'}-lateral`;
  boton.setAttribute('aria-controls', id);

  const enlaces = [...(nav?.querySelectorAll('a') || [])].map((a) => {
    const actual = a.getAttribute('aria-current') === 'page' ? ' aria-current="page"' : '';
    return `<a href="${a.getAttribute('href')}"${actual}>${a.textContent.trim()}</a>`;
  }).join('') + (nav?.querySelector('a[href="sobre.html"]') ? '' : `<a href="sobre.html"${/\/sobre\.html$/.test(location.pathname) ? ' aria-current="page"' : ''}>Sobre Spira</a>`);

  const panel = document.createElement('div');
  panel.className = 'l-lateral';
  panel.id = id;
  panel.hidden = true;
  panel.innerHTML = `
    <div class="l-lateral__fondo" data-cerrar></div>
    <aside class="l-lateral__panel" role="dialog" aria-modal="true" aria-label="Menú">
      <div class="l-lateral__top">
        <a class="l-lateral__logo" href="./" aria-label="Spira, inicio">${logo ? `<img src="${logo.getAttribute('src')}" alt="Spira" width="273" height="97">` : 'Spira'}</a>
        <button class="l-lateral__cerrar" type="button" data-cerrar aria-label="Cerrar el menú">${ICONO_CERRAR}</button>
      </div>
      <nav class="l-lateral__nav" aria-label="Principal">${enlaces}</nav>
      <div class="l-lateral__pie">
        ${cta ? `<a class="l-lateral__cta" href="${cta.getAttribute('href')}">Pedir una reunión<span aria-hidden="true">→</span></a>` : ''}
        ${acceso ? `<a class="l-lateral__acceso" href="${acceso.getAttribute('href')}" rel="nofollow">${acceso.querySelector('svg')?.outerHTML || ''}Acceso promotoras</a>` : ''}
      </div>
    </aside>`;
  document.body.append(panel);

  const aside = panel.querySelector('.l-lateral__panel');
  let anterior = null;

  const abrir = () => {
    anterior = document.activeElement;
    panel.hidden = false;
    requestAnimationFrame(() => panel.classList.add('is-open'));
    document.documentElement.classList.add('l-lateral-abierto');
    boton.setAttribute('aria-expanded', 'true');
    panel.querySelector('.l-lateral__cerrar').focus();
  };
  const cerrar = () => {
    if (panel.hidden) return;
    panel.classList.remove('is-open');
    document.documentElement.classList.remove('l-lateral-abierto');
    boton.setAttribute('aria-expanded', 'false');
    const fin = () => { panel.hidden = true; };
    const reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducir) fin(); else aside.addEventListener('transitionend', fin, { once: true });
    (anterior || boton).focus?.();
  };

  boton.addEventListener('click', () => (panel.hidden ? abrir() : cerrar()));
  panel.addEventListener('click', (e) => { if (e.target.closest('[data-cerrar]')) cerrar(); });
  document.addEventListener('keydown', (e) => {
    if (panel.hidden) return;
    if (e.key === 'Escape') { cerrar(); return; }
    if (e.key !== 'Tab') return;
    // El foco no se escapa del panel mientras está abierto.
    const f = [...aside.querySelectorAll('a, button')];
    const primero = f[0]; const ultimo = f[f.length - 1];
    if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo.focus(); }
    else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus(); }
  });
  // Si se agranda la ventana con el panel abierto, se cierra.
  matchMedia('(min-width: 861px)').addEventListener('change', (e) => { if (e.matches) cerrar(); });
}
