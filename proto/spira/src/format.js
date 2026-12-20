// Formato de cifras y textos en español (España).
const eur = new Intl.NumberFormat('es-ES', {
  style: 'currency', currency: 'EUR', maximumFractionDigits: 0, useGrouping: 'always',
});
const num = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1, useGrouping: 'always' });

export const precio = (n) => (n == null || Number.isNaN(n) ? '—' : eur.format(n));
export const sobrecoste = (n) => (n ? `+${eur.format(n)}` : 'Incluido');
export const m2 = (n) => (n == null || Number.isNaN(n) ? '—' : `${num.format(n)} m²`);
export const numero = (n) => num.format(n);

export const ESTADOS = {
  disponible: { etiqueta: 'Disponible', clase: 'available' },
  reservada: { etiqueta: 'Reservada', clase: 'reserved' },
  vendida: { etiqueta: 'Vendida', clase: 'sold' },
  bloqueada: { etiqueta: 'No disponible', clase: 'blocked' },
};
export const estado = (e) => ESTADOS[e] || ESTADOS.bloqueada;

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[c]);
}

export function plural(n, uno, varios) {
  return `${n} ${n === 1 ? uno : varios}`;
}
