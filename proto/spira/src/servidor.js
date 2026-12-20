// Acceso a Supabase. Dos usos:
//   · web pública: leer lo publicado (tabla cambios) con fetch, sin librería ni sesión.
//   · área privada: cliente de Supabase (vendor/supabase.umd.js) con inicio de sesión.
import { SERVIDOR } from './config.js';

export const hayServidor = () => Boolean(SERVIDOR.supabaseUrl && SERVIDOR.supabaseAnonKey);
export const endpointSolicitud = () => (hayServidor() ? SERVIDOR.endpointSolicitud : null);

/** Cambios publicados de una promoción, o null si no hay servidor o no responde. */
export async function leerCambiosPublicados(promoId) {
  if (!hayServidor()) return null;
  const url = `${SERVIDOR.supabaseUrl}/rest/v1/cambios?promocion_id=eq.${encodeURIComponent(promoId)}&select=datos,publicado_en`;
  const r = await fetch(url, {
    headers: { apikey: SERVIDOR.supabaseAnonKey, Authorization: `Bearer ${SERVIDOR.supabaseAnonKey}` },
    cache: 'no-store',
  });
  if (!r.ok) throw new Error(`Servidor: ${r.status}`);
  const [fila] = await r.json();
  return fila ? { viviendas: {}, anejos: {}, ...fila.datos, publicadoEn: fila.publicado_en } : { viviendas: {}, anejos: {}, publicadoEn: null };
}

let cliente = null;
/** Cliente de Supabase para el área privada (necesita vendor/supabase.umd.js cargado en la página). */
export function clienteSupabase() {
  if (!hayServidor()) return null;
  if (!cliente) {
    if (!window.supabase?.createClient) throw new Error('Falta vendor/supabase.umd.js');
    cliente = window.supabase.createClient(SERVIDOR.supabaseUrl, SERVIDOR.supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    });
  }
  return cliente;
}
