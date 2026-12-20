import { numero } from '../format.js';

// Cómo se cuenta cada servicio: a pie si está a ≤ 15 min andando; si no, en coche.
export const UMBRAL_PIE = 15;

export function modo(it) {
  if (it.minPie != null && it.minPie <= UMBRAL_PIE) return { min: it.minPie, texto: 'a pie' };
  if (it.minCoche != null) return { min: it.minCoche, texto: 'en coche' };
  return null;
}

export function tiempo(it) {
  const md = modo(it);
  return md ? `${md.min} min ${md.texto}` : distanciaTexto(it.distanciaM);
}

export function distanciaTexto(mts) {
  if (mts == null) return '';
  return mts < 1000 ? `${Math.round(mts / 10) * 10} m` : `${numero(Math.round(mts / 100) / 10)} km`;
}

// Servicios visibles (sin los ocultos) y destacados: los marcados a mano o, si no hay,
// el más cercano de playa/naturaleza, educación y transporte.
export function visibles(entorno) {
  return (entorno?.categorias || []).map((c) => ({ ...c, items: c.items.filter((x) => !x.oculto) })).filter((c) => c.items.length);
}
export function destacados(entorno, n = 3) {
  const cats = visibles(entorno);
  const marcados = cats.map((c) => c.items.filter((x) => x.destacado)).filter((l) => l.length);
  if (marcados.length) {
    // Si hay muchos marcados, uno de cada categoría por turnos para variar.
    const out = [];
    for (let i = 0; out.length < n && marcados.some((l) => l[i]); i++) {
      for (const l of marcados) if (l[i] && out.length < n) out.push(l[i]);
    }
    return out;
  }
  return ['naturaleza', 'educacion', 'transporte', 'compras', 'salud']
    .map((id) => cats.find((c) => c.id === id)?.items[0]).filter(Boolean).slice(0, n);
}
