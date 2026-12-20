// Marca de la promotora en su web: neutros comunes + un único color destacado (colorDestacado de
// la promotora, que una promoción puede cambiar). Se calcula el texto que va encima (blanco o
// tinta, el que más contraste dé) y una versión suave para fondos.

const hex = (c) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(c || '').trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const lum = ([r, g, b]) => {
  const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
export const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

export function aplicarMarca(color, raiz = document.documentElement) {
  const rgb = hex(color);
  if (!rgb) return;
  const tinta = [17, 21, 42];
  const texto = contraste(rgb, [255, 255, 255]) >= contraste(rgb, tinta) ? '#FFFFFF' : '#11152A';
  const s = raiz.style;
  s.setProperty('--color-highlight', color);
  s.setProperty('--orange', color);
  s.setProperty('--color-highlight-text', texto);
  s.setProperty('--color-highlight-subtle', `rgb(${rgb.join(' ')} / .08)`);
  s.setProperty('--color-brand', color);
  s.setProperty('--color-brand-text', texto);
}
