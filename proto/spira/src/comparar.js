// Selección para comparar (máx. 3), guardada en la sesión del navegador.
const CLAVE = 'spira:comparar';
export const MAX_COMPARAR = 3;
export const leer = () => { try { return JSON.parse(sessionStorage.getItem(CLAVE)) || []; } catch { return []; } };
const guardar = (ids) => sessionStorage.setItem(CLAVE, JSON.stringify(ids));
export function alternar(id) {
  const ids = leer();
  const i = ids.indexOf(id);
  if (i >= 0) ids.splice(i, 1);
  else if (ids.length < MAX_COMPARAR) ids.push(id);
  else return { ok: false, ids };
  guardar(ids);
  return { ok: true, ids };
}
export const vaciar = () => guardar([]);
