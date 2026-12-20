// Cambios que la promotora publica desde su área privada (panel/).
//
// Dos modos, mismo formato de datos:
//   · Con servidor (src/config.js relleno): Supabase. Cada promotora solo ve y edita sus promociones;
//     la web pública lee lo publicado; las solicitudes llegan por /api/solicitud y por correo.
//   · Sin servidor (prototipo): todo en el navegador (localStorage). La demo funciona en un mismo
//     equipo: panel en una pestaña, configurador en otra.
//
// Las lecturas son síncronas sobre una copia en memoria; `sincronizar()` la trae del servidor antes
// de leer. Las escrituras devuelven promesas (en modo prototipo se resuelven al momento).
//
// Los cambios se guardan por columna de la hoja, con el texto tal cual iría en el CSV,
// para que "Descargar hoja" devuelva exactamente lo que la promotora ve publicado.

import { hayServidor, leerCambiosPublicados, clienteSupabase } from './servidor.js';

const hayAlmacen = () => typeof localStorage !== 'undefined';
const leer = (k, def) => {
  if (!hayAlmacen()) return def;
  try { return JSON.parse(localStorage.getItem(k)) ?? def; } catch { return def; }
};
const guardar = (k, v) => hayAlmacen() && localStorage.setItem(k, JSON.stringify(v));

export const claveCambios = (promoId) => `spira:cambios:${promoId}`;
const claveHistorial = (promoId) => `spira:historial:${promoId}`;
const claveSeguimiento = (promoId) => `spira:seguimiento:${promoId}`;
const VACIO = () => ({ viviendas: {}, anejos: {}, publicadoEn: null });

// Copia en memoria de lo que hay en el servidor, por promoción.
const memoria = { cambios: {}, historial: {}, solicitudes: {}, seguimiento: {} };

/**
 * Trae del servidor lo necesario antes de leer. Sin servidor no hace nada.
 * privado = true (área privada, con sesión): también historial y solicitudes.
 */
export async function sincronizar(promoId, { privado = false } = {}) {
  if (!hayServidor()) return;
  if (!privado) {
    memoria.cambios[promoId] = await leerCambiosPublicados(promoId);
    return;
  }
  const sb = clienteSupabase();
  const [c, h, s] = await Promise.all([
    sb.from('cambios').select('datos,publicado_en').eq('promocion_id', promoId).maybeSingle(),
    sb.from('historial').select('fecha,usuario,entidad,ref,campo,de,a').eq('promocion_id', promoId).order('fecha', { ascending: false }).limit(500),
    sb.from('solicitudes').select('referencia,datos,seguimiento,nota,actualizada,creada_en').eq('promocion_id', promoId).order('creada_en', { ascending: false }),
  ]);
  for (const r of [c, h, s]) if (r.error) throw r.error;
  memoria.cambios[promoId] = c.data ? { ...VACIO(), ...c.data.datos, publicadoEn: c.data.publicado_en } : VACIO();
  memoria.historial[promoId] = h.data.map((x) => ({ fecha: x.fecha, usuario: x.usuario, entidad: x.entidad, id: x.ref, campo: x.campo, de: x.de, a: x.a }));
  memoria.solicitudes[promoId] = s.data.map((x) => ({ ...x.datos, referencia: x.referencia, creadaEn: x.creada_en }));
  memoria.seguimiento[promoId] = Object.fromEntries(s.data.map((x) => [x.referencia, { estado: x.seguimiento, nota: x.nota, actualizada: x.actualizada }]));
}

/** { viviendas: { id: { columna: valor } }, anejos: { … }, publicadoEn } */
export function leerCambios(promoId) {
  if (hayServidor()) return memoria.cambios[promoId] || VACIO();
  return leer(claveCambios(promoId), VACIO());
}

/** Aplica los cambios publicados a las filas crudas de una hoja (antes de normalizarlas). */
export function aplicarCambios(filas, promoId, entidad = 'viviendas') {
  const c = leerCambios(promoId)[entidad] || {};
  return filas.map((f) => (c[f.id] ? { ...f, ...c[f.id] } : f));
}

/**
 * Publica un borrador: { entidad: { id: { columna: { de, a } } } }.
 * Devuelve (promesa) las entradas que se han añadido al historial.
 */
export async function publicar(promoId, borrador, usuario) {
  const fecha = new Date().toISOString();
  const entradas = [];
  const nuevos = {};
  for (const [entidad, porId] of Object.entries(borrador)) {
    for (const [id, campos] of Object.entries(porId)) {
      for (const [col, { de, a }] of Object.entries(campos)) {
        if (String(de) === String(a)) continue;
        ((nuevos[entidad] ||= {})[id] ||= {})[col] = a;
        entradas.push({ fecha, usuario, entidad, id, campo: col, de, a });
      }
    }
  }
  if (!entradas.length) return [];

  if (hayServidor()) {
    const { error } = await clienteSupabase().rpc('publicar_cambios', {
      p_promocion: promoId,
      p_cambios: nuevos,
      p_historial: entradas.map(({ entidad, id, campo, de, a }) => ({ entidad, id, campo, de: String(de ?? ''), a: String(a ?? '') })),
    });
    if (error) throw error;
    await sincronizar(promoId, { privado: true });
    return entradas;
  }

  const c = leerCambios(promoId);
  for (const [entidad, porId] of Object.entries(nuevos)) {
    c[entidad] ||= {};
    for (const [id, cols] of Object.entries(porId)) c[entidad][id] = { ...c[entidad][id], ...cols };
  }
  c.publicadoEn = fecha;
  guardar(claveCambios(promoId), c);
  guardar(claveHistorial(promoId), [...entradas, ...leerHistorial(promoId)].slice(0, 500));
  return entradas;
}

/** Vuelve a la hoja original (borra todos los cambios publicados desde el panel). */
export async function restablecer(promoId, usuario) {
  if (hayServidor()) {
    const { error } = await clienteSupabase().rpc('restablecer_cambios', { p_promocion: promoId });
    if (error) throw error;
    await sincronizar(promoId, { privado: true });
    return;
  }
  if (!hayAlmacen()) return;
  localStorage.removeItem(claveCambios(promoId));
  guardar(claveHistorial(promoId), [
    { fecha: new Date().toISOString(), usuario, entidad: 'hoja', id: '—', campo: 'restablecer', de: '', a: 'hoja original' },
    ...leerHistorial(promoId),
  ]);
}

export const leerHistorial = (promoId) =>
  (hayServidor() ? memoria.historial[promoId] || [] : leer(claveHistorial(promoId), []));

// Solicitudes de información que llegan del configurador (en el prototipo, del mismo navegador).
export const leerSolicitudes = (promoId) => (hayServidor()
  ? memoria.solicitudes[promoId] || []
  : leer('spira:solicitudes', []).filter((s) => s.promocion === promoId).sort((a, b) => b.creadaEn.localeCompare(a.creadaEn)));

// Seguimiento comercial de cada solicitud: { referencia: { estado, nota, actualizada } }.
export const leerSeguimiento = (promoId) =>
  (hayServidor() ? memoria.seguimiento[promoId] || {} : leer(claveSeguimiento(promoId), {}));

export async function guardarSeguimiento(promoId, referencia, datos) {
  const actualizada = new Date().toISOString();
  if (hayServidor()) {
    const s = (memoria.seguimiento[promoId] ||= {});
    s[referencia] = { ...s[referencia], ...datos, actualizada };
    const cambio = { actualizada };
    if (datos.estado) cambio.seguimiento = datos.estado;
    if (datos.nota != null) cambio.nota = datos.nota;
    const { error } = await clienteSupabase().from('solicitudes').update(cambio).eq('referencia', referencia);
    if (error) throw error;
    return;
  }
  const s = leerSeguimiento(promoId);
  s[referencia] = { ...s[referencia], ...datos, actualizada };
  guardar(claveSeguimiento(promoId), s);
}

export { hayServidor };
