// Índice de promociones con su disponibilidad. Fuente: data/promotoras.json (todas las promotoras
// y sus promociones); si no existe, data/promociones.json (una sola promotora).
// Lo usan el listado global de Spira, la página de cada promotora y el área privada.
import { parseCSV, sincronizarSinFallar } from './data.js';
import { aplicarCambios } from './cambios.js';

const numero = (v) => (v === '' || v == null ? null : Number(String(v).replace(',', '.')));

export async function cargarPromotoras(base = '') {
  const r = await fetch(`${base}data/promotoras.json`, { cache: 'no-cache' }).catch(() => null);
  return r?.ok ? (await r.json()).promotoras : null;
}

// Promotora de una promoción: por promotoraId o porque la lista entre las suyas.
export function promotoraDe(promotoras, promo) {
  return promotoras?.find((x) => x.id === promo.promotoraId) || promotoras?.find((x) => x.promociones.includes(promo.id)) || null;
}

export async function cargarIndice(base = '', { promotora = null } = {}) {
  const promotoras = await cargarPromotoras(base);
  let indice;
  if (promotoras) {
    const elegidas = promotora ? promotoras.filter((x) => x.id === promotora) : promotoras;
    if (!elegidas.length) return null;
    indice = {
      promotora: promotora ? elegidas[0].nombre : 'Spira',
      promotoraDatos: promotora ? elegidas[0] : null,
      promotoras,
      promociones: elegidas.flatMap((x) => x.promociones),
    };
  } else {
    const r = await fetch(`${base}data/promociones.json`, { cache: 'no-cache' });
    if (!r.ok) return null;
    indice = await r.json();
  }
  const promos = await Promise.all(indice.promociones.map(async (id) => {
    try {
      const promo = await (await fetch(`${base}data/${id}/promocion.json`, { cache: 'no-cache' })).json();
      await sincronizarSinFallar(id);
      const texto = await (await fetch(`${base}data/${id}/${promo.fuentes.viviendas}?t=${Date.now()}`, { cache: 'no-store' })).text();
      const vs = aplicarCambios(parseCSV(texto), id).filter((f) => (f.estado || '').toLowerCase() !== 'bloqueada');
      const cuenta = (e) => vs.filter((f) => f.estado.toLowerCase() === e).length;
      const precios = vs.map((f) => numero(f.precio)).filter((p) => p != null);
      const dispon = vs.filter((f) => f.estado.toLowerCase() === 'disponible').map((f) => numero(f.precio)).filter((p) => p != null);
      return {
        id, promo, total: vs.length, promotora: promotoraDe(promotoras, promo),
        disponibles: cuenta('disponible'), reservadas: cuenta('reservada'), vendidas: cuenta('vendida'),
        desde: dispon.length ? Math.min(...dispon) : precios.length ? Math.min(...precios) : null,
        imagen: promo.portada?.src || promo.galeria?.find((g) => g.tipo === 'imagen' && g.src)?.src || null,
        tipos: [...new Set((promo.tipologias || []).map((t) => t.categoria))],
      };
    } catch { return null; }
  }));
  return { ...indice, lista: promos.filter(Boolean) };
}

export const TIPO_PROMO = { chalets: 'Urbanización de chalets', bloque: 'Edificio de viviendas', 'varios-bloques': 'Residencial de varios bloques' };
