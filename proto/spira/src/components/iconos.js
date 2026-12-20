// Iconos de línea neutros (24 × 24, trazo 1.5). Se sustituyen por los del sistema de marca.
const P = {
  playa: '<path d="M3 18c2 0 2-1.5 4.5-1.5S9.5 18 12 18s2-1.5 4.5-1.5S19 18 21 18"/><path d="M12 15V5"/><path d="M5 9a7 7 0 0 1 14 0z"/>',
  montana: '<path d="m3 19 6-10 4 6 3-4 5 8z"/>',
  golf: '<path d="M8 21V3l8 4-8 4"/><path d="M4 21h12"/>',
  colegio: '<path d="m2 9 10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/>',
  coche: '<path d="M5 16V11l2-5h10l2 5v5"/><path d="M3 16h18v3H3z"/><circle cx="7.5" cy="13" r="1"/><circle cx="16.5" cy="13" r="1"/>',
  bus: '<rect x="5" y="3" width="14" height="15" rx="2"/><path d="M5 11h14M8 18v3M16 18v3"/><circle cx="8.5" cy="14.5" r=".8"/><circle cx="15.5" cy="14.5" r=".8"/>',
  tren: '<rect x="6" y="3" width="12" height="14" rx="3"/><path d="M6 10h12M8 21l2-4M16 21l-2-4"/>',
  avion: '<path d="M10 3h4v6l7 4v2l-7-2v5l2 2v1h-8v-1l2-2v-5l-7 2v-2l7-4z"/>',
  super: '<path d="M3 4h2l2.5 11h11L21 7H6.5"/><circle cx="9" cy="19" r="1.3"/><circle cx="17" cy="19" r="1.3"/>',
  farmacia: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/>',
  centro: '<path d="M4 9h16l-1 11H5z"/><path d="M9 9V7a3 3 0 0 1 6 0v2"/>',
  hospital: '<path d="M4 21V5h16v16"/><path d="M12 8v6M9 11h6M2 21h20"/>',
  verde: '<path d="M12 21v-7"/><path d="M12 14c-4 0-7-3-7-7 4 0 7 3 7 7zM12 12c0-4 3-7 7-7 0 4-3 7-7 7z"/>',
  piscina: '<path d="M3 17c2 0 2-1.5 4.5-1.5S9.5 17 12 17s2-1.5 4.5-1.5S19 17 21 17"/><path d="M3 21c2 0 2-1.5 4.5-1.5S9.5 21 12 21s2-1.5 4.5-1.5S19 21 21 21"/><path d="M8 14V5a2 2 0 0 1 4 0M14 14V5a2 2 0 0 1 4 0M8 9h6"/>',
  padel: '<ellipse cx="10" cy="9" rx="6" ry="6.5"/><path d="m14 14 6 6"/><circle cx="19" cy="5" r="1.5"/>',
  tenis: '<circle cx="12" cy="12" r="9"/><path d="M5.5 5.5c3 3 3 10 0 13M18.5 5.5c-3 3-3 10 0 13"/>',
  juegos: '<path d="M4 21V8l4-4 4 4v13"/><path d="M12 12h4l4 9"/><path d="M4 14h8"/>',
  parking: '<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M10 17V7h3a3 3 0 0 1 0 6h-3"/>',
  bici: '<circle cx="6" cy="16" r="3.5"/><circle cx="18" cy="16" r="3.5"/><path d="M6 16 9.5 9H15l3 7M9.5 9 12 16h-1M14 6h2"/>',
  seguridad: '<path d="M12 3 4 6v6c0 5 4 8 8 9 4-1 8-4 8-9V6z"/>',
  descarga: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  play: '<path d="M8 5v14l11-7z"/>',
  pausa: '<path d="M8 5v14M16 5v14"/>',
  mapa: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/>',
};
export function icono(nombre, clase = 'icon') {
  return `<svg class="${clase}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[nombre] || P.verde}</svg>`;
}
