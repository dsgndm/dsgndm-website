// Router por hash: #/ruta/param?clave=valor. Todo el estado compartible vive en la URL
// (vivienda + acabados elegidos), así un enlace guardado o un QR abre la misma configuración.

export function leerRuta() {
  const h = location.hash.replace(/^#/, '') || '/';
  const [ruta, qs = ''] = h.split('?');
  const partes = ruta.split('/').filter(Boolean);
  const query = Object.fromEntries(new URLSearchParams(qs));
  return { partes, query, ruta };
}

export function url(partes, query = {}) {
  const limpio = Object.fromEntries(Object.entries(query).filter(([, v]) => v != null && v !== ''));
  const qs = new URLSearchParams(limpio).toString();
  return `#/${partes.join('/')}${qs ? `?${qs}` : ''}`;
}

export function ir(partes, query) {
  location.hash = url(partes, query);
}

// Reemplaza la query sin añadir entrada al historial ni re-renderizar la vista.
export function reemplazarQuery(query) {
  const { partes } = leerRuta();
  history.replaceState(null, '', url(partes, query));
}

export function urlAbsoluta(hash) {
  return `${location.origin}${location.pathname}${hash}`;
}
