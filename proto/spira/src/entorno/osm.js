// Importación del entorno desde OpenStreetMap. Funciona en el navegador (tools/entorno.html)
// y en Node 18+ (scripts/importar-entorno.mjs). Se ejecuta UNA vez al dar de alta la
// promoción; el resultado (entorno.json) se revisa a mano y la web solo lo lee.
//  - Servicios: Overpass API, alrededor de las coordenadas de la promoción.
//  - Tiempos: OSRM (servidores de FOSSGIS, routing.openstreetmap.de), a pie y en coche.
// Datos © colaboradores de OpenStreetMap, licencia ODbL.

export const OVERPASS = 'https://overpass-api.de/api/interpreter';
// Geoapify Places (datos OSM, plan gratuito, necesita clave). Recomendado: Overpass público
// bloquea con facilidad. https://apidocs.geoapify.com/docs/places/
export const GEOAPIFY = 'https://api.geoapify.com/v2/places';
export const OSRM = {
  coche: 'https://routing.openstreetmap.de/routed-car/table/v1/driving/',
  pie: 'https://routing.openstreetmap.de/routed-foot/table/v1/driving/',
};

// Qué se busca, en qué radio y cuántos se guardan por categoría.
// Cada filtro: [etiqueta OSM, tipo, icono, radio propio o null, categoría Geoapify o null].
export const CATEGORIAS = [
  { id: 'naturaleza', nombre: 'Playa y naturaleza', radio: 12000, max: 4, filtros: [
    ['natural=beach', 'Playa', 'playa', null, 'beach'], ['leisure=nature_reserve', 'Espacio natural', 'verde', null, 'leisure.park.nature_reserve'],
    ['boundary=protected_area', 'Espacio protegido', 'verde', null, 'national_park'], ['leisure=golf_course', 'Campo de golf', 'golf', null, null],
    ['natural=peak', 'Monte', 'montana', null, 'natural.mountain.peak'] ] },
  { id: 'educacion', nombre: 'Educación', radio: 15000, max: 5, filtros: [
    ['amenity=kindergarten', 'Escuela infantil', 'colegio', null, 'childcare.kindergarten'], ['amenity=school', 'Colegio o instituto', 'colegio', null, 'education.school'],
    ['amenity=university', 'Universidad', 'colegio', null, 'education.university'], ['amenity=college', 'Formación profesional', 'colegio', null, 'education.college'] ] },
  { id: 'transporte', nombre: 'Comunicaciones y transporte', radio: 30000, max: 5, filtros: [
    ['highway=bus_stop', 'Parada de autobús', 'bus', 3000, 'public_transport.bus'], ['railway=station', 'Estación de tren', 'tren', 15000, 'public_transport.train'],
    ['railway=halt', 'Apeadero', 'tren', 15000, null], ['aeroway=aerodrome', 'Aeropuerto', 'avion', null, 'airport'] ] },
  { id: 'compras', nombre: 'Compras y servicios', radio: 12000, max: 5, filtros: [
    ['shop=supermarket', 'Supermercado', 'super', null, 'commercial.supermarket'], ['amenity=pharmacy', 'Farmacia', 'farmacia', null, 'healthcare.pharmacy'],
    ['shop=mall', 'Centro comercial', 'centro', null, 'commercial.shopping_mall'], ['amenity=marketplace', 'Mercado', 'super', null, 'commercial.marketplace'] ] },
  { id: 'salud', nombre: 'Salud', radio: 30000, max: 4, filtros: [
    ['amenity=hospital', 'Hospital', 'hospital', null, 'healthcare.hospital'], ['amenity=clinic', 'Centro de salud', 'hospital', 12000, 'healthcare.clinic_or_praxis'],
    ['amenity=doctors', 'Consultorio médico', 'hospital', 12000, null] ] },
];

const R = 6371000;
export function distancia(a, b) {
  const rad = (x) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function consulta(origen) {
  const partes = CATEGORIAS.flatMap((c) => c.filtros.map(([f, , , radio]) => {
    const [k, v] = f.split('=');
    return `nwr(around:${radio || c.radio},${origen.lat},${origen.lon})["${k}"="${v}"];`;
  }));
  return `[out:json][timeout:60];(${partes.join('')});out center tags;`;
}

async function pedir(url, opciones, intentos = 3) {
  for (let i = 0; i < intentos; i++) {
    const r = await fetch(url, opciones);
    if (r.ok) return r.json();
    if (r.status !== 429 && r.status < 500) throw new Error(`${url.split('?')[0]} → ${r.status}`);
    await new Promise((ok) => setTimeout(ok, 2000 * (i + 1)));
  }
  throw new Error(`${url.split('?')[0]} no responde`);
}

// Devuelve candidatos sueltos { categoria, filtro, id, nombre, pos }.
async function candidatosOverpass(origen, log) {
  log('Consultando OpenStreetMap (Overpass)…');
  const datos = await pedir(OVERPASS, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'data=' + encodeURIComponent(consulta(origen)),
  });
  if (!Array.isArray(datos.elements)) throw new Error(`Overpass: ${datos.error || datos.remark || 'respuesta no válida'}`);
  const out = [];
  for (const el of datos.elements) {
    const t = el.tags || {};
    const pos = el.type === 'node' ? { lat: el.lat, lon: el.lon } : el.center;
    if (!pos) continue;
    for (const c of CATEGORIAS) {
      const f = c.filtros.find(([k]) => { const [a, b] = k.split('='); return t[a] === b; });
      if (f) { out.push({ categoria: c.id, filtro: f, id: `${el.type}/${el.id}`, nombre: t['name:es'] || t.name || null, pos }); break; }
    }
  }
  return out;
}

async function candidatosGeoapify(origen, clave, log) {
  const out = [];
  for (const c of CATEGORIAS) {
    for (const f of c.filtros) {
      if (!f[4]) continue;
      const radio = f[3] || c.radio;
      const url = `${GEOAPIFY}?categories=${f[4]}&filter=circle:${origen.lon},${origen.lat},${radio}&bias=proximity:${origen.lon},${origen.lat}&limit=20&lang=es&apiKey=${encodeURIComponent(clave)}`;
      try {
        const r = await pedir(url);
        for (const ft of r.features || []) {
          const p = ft.properties || {};
          out.push({ categoria: c.id, filtro: f, id: `osm/${p.datasource?.raw?.osm_type || 'x'}${p.datasource?.raw?.osm_id || p.place_id}`, nombre: p.name || null, pos: { lat: p.lat, lon: p.lon } });
        }
      } catch (e) {
        if (/401|403/.test(e.message)) throw new Error('Geoapify rechaza la clave (revisa que sea correcta y esté activa).');
        log(`Aviso: ${f[1]} no disponible en Geoapify (${e.message.replace(/apiKey=[^&]+/, '')})`);
      }
    }
  }
  return out;
}

export async function buscarServicios(origen, { clave = null, log = () => {} } = {}) {
  const crudos = clave ? (log('Consultando Geoapify (datos de OpenStreetMap)…'), await candidatosGeoapify(origen, clave, log))
    : await candidatosOverpass(origen, log);
  const vistos = new Set();
  const categorias = CATEGORIAS.map((c) => ({ id: c.id, nombre: c.nombre, items: [] }));
  for (const x of crudos) {
    const f = x.filtro;
    // Sin nombre solo valen las paradas de autobús; el resto suele ser ruido.
    if (!x.nombre && f[0] !== 'highway=bus_stop') continue;
    const clave = `${x.categoria}:${(x.nombre || f[1]).toLowerCase()}`;
    if (vistos.has(clave) || vistos.has(x.id)) continue;
    vistos.add(clave); vistos.add(x.id);
    categorias.find((k) => k.id === x.categoria).items.push({
      id: x.id, nombre: x.nombre || f[1], tipo: f[1], icono: f[2],
      lat: +x.pos.lat.toFixed(6), lon: +x.pos.lon.toFixed(6), distanciaM: Math.round(distancia(origen, x.pos)),
    });
  }
  for (const c of categorias) {
    const def = CATEGORIAS.find((x) => x.id === c.id);
    // Lo más cercano de cada tipo primero, para no llenar la lista con un solo tipo.
    const porTipo = new Map();
    c.items.sort((a, b) => a.distanciaM - b.distanciaM).forEach((it) => {
      if (!porTipo.has(it.tipo)) porTipo.set(it.tipo, []);
      porTipo.get(it.tipo).push(it);
    });
    const elegidos = [];
    while (elegidos.length < def.max && [...porTipo.values()].some((l) => l.length)) {
      for (const l of porTipo.values()) if (l.length && elegidos.length < def.max) elegidos.push(l.shift());
    }
    c.items = elegidos.sort((a, b) => a.distanciaM - b.distanciaM);
    log(`${c.nombre}: ${c.items.length}`);
  }
  return categorias;
}

export async function calcularTiempos(origen, categorias, log = () => {}) {
  const items = categorias.flatMap((c) => c.items);
  if (!items.length) return categorias;
  const coords = [origen, ...items].map((p) => `${p.lon},${p.lat}`).join(';');
  for (const [modo, base] of Object.entries(OSRM)) {
    log(`Calculando tiempos ${modo === 'pie' ? 'a pie' : 'en coche'} (OSRM)…`);
    const r = await pedir(`${base}${coords}?sources=0&annotations=duration,distance`);
    items.forEach((it, i) => {
      const s = r.durations?.[0]?.[i + 1];
      const d = r.distances?.[0]?.[i + 1];
      if (s != null) it[modo === 'pie' ? 'minPie' : 'minCoche'] = Math.max(1, Math.round(s / 60));
      if (modo === 'coche' && d != null) it.distanciaRutaM = Math.round(d);
    });
  }
  return categorias;
}

// Mezcla con un entorno anterior: conserva lo que se revisó a mano (destacado, oculto, nombre, detalle).
export function conservarRevision(nuevo, anterior) {
  if (!anterior) return nuevo;
  const previos = new Map(anterior.categorias.flatMap((c) => c.items).map((it) => [it.id, it]));
  for (const c of nuevo.categorias) {
    c.items = c.items.map((it) => {
      const p = previos.get(it.id);
      if (!p) return it;
      const { destacado, oculto, nombre, detalle } = p;
      return { ...it, ...(destacado && { destacado }), ...(oculto && { oculto }), ...(nombre && { nombre }), ...(detalle && { detalle }) };
    });
  }
  return nuevo;
}

export async function importarEntorno(origen, { anterior = null, clave = null, log = () => {} } = {}) {
  const categorias = await buscarServicios(origen, { clave, log });
  await calcularTiempos(origen, categorias, log);
  return conservarRevision({
    generadoEn: new Date().toISOString(),
    origen,
    fuente: `© colaboradores de OpenStreetMap (ODbL)${clave ? ' vía Geoapify' : ''}. Tiempos: OSRM.`,
    nota: 'Tiempos calculados por rutas desde la promoción. Revisados por la promotora.',
    categorias,
  }, anterior);
}
