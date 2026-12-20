import { esc } from '../format.js';
import { icono } from './iconos.js';
import { tiempo } from '../entorno/presentar.js';

// Mapa del entorno con MapLibre (cargado solo cuando hace falta) y teselas vectoriales
// basadas en OpenStreetMap. El estilo se define por promoción en promocion.json → mapa.estilo.
// Por defecto OpenFreeMap (gratuito, sin clave, uso comercial permitido).

let lib = null;
async function cargarLib() {
  if (lib) return lib;
  if (!document.querySelector('link[data-maplibre]')) {
    const l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = 'vendor/maplibre/maplibre-gl.css'; l.dataset.maplibre = '';
    document.head.append(l);
  }
  lib = await import('../../vendor/maplibre/maplibre-gl.mjs');
  return lib;
}

export async function montarMapa(cont, m, items) {
  const { coordenadas: c, mapa = {}, nombre } = m.promo;
  if (!c || !mapa.estilo) return null;
  try {
    const ml = await cargarLib();
    cont.innerHTML = '';
    const map = new ml.Map({
      container: cont, style: mapa.estilo, center: [c.lon, c.lat], zoom: mapa.zoom || 12,
      cooperativeGestures: true, attributionControl: { compact: true },
    });
    map.addControl(new ml.NavigationControl({ showCompass: false }), 'top-right');
    // Si el estilo no carga (sin red, proveedor caído), se avisa en lugar de dejar el lienzo vacío.
    map.once('error', (e) => {
      if (map.isStyleLoaded()) return;
      console.warn('Mapa:', e.error?.message);
      cont.insertAdjacentHTML('beforeend', '<p class="map__error">No se ha podido cargar el mapa.</p>');
    });

    const casa = document.createElement('div');
    casa.className = 'map-pin map-pin--home';
    casa.innerHTML = icono('verde');
    casa.setAttribute('aria-label', nombre);
    new ml.Marker({ element: casa }).setLngLat([c.lon, c.lat])
      .setPopup(new ml.Popup({ offset: 18 }).setHTML(`<strong>${esc(nombre)}</strong>`)).addTo(map);

    const marcas = new Map();
    const limites = new ml.LngLatBounds([c.lon, c.lat], [c.lon, c.lat]);
    for (const it of items) {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'map-pin';
      el.innerHTML = icono(it.icono);
      el.setAttribute('aria-label', it.nombre);
      const popup = new ml.Popup({ offset: 14 }).setHTML(`<strong>${esc(it.nombre)}</strong><br>${esc(it.tipo)} · ${esc(tiempo(it))}`);
      marcas.set(it.id, new ml.Marker({ element: el }).setLngLat([it.lon, it.lat]).setPopup(popup).addTo(map));
      if (it.destacado || (it.distanciaM ?? 0) < 6000) limites.extend([it.lon, it.lat]);
    }
    map.fitBounds(limites, { padding: 55, maxZoom: 14, duration: 0 });
    return {
      enfocar(id) {
        const mk = marcas.get(id);
        if (!mk) return;
        map.flyTo({ center: mk.getLngLat(), zoom: Math.max(map.getZoom(), 13) });
        marcas.forEach((x) => x.getPopup().isOpen() && x.togglePopup());
        mk.togglePopup();
      },
    };
  } catch (e) {
    cont.innerHTML = `<div class="media-placeholder nearby__placeholder"><span>No se ha podido cargar el mapa</span></div>`;
    console.warn('Mapa:', e);
    return null;
  }
}
