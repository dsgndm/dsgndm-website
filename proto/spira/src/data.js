import { m2 } from './format.js';
import { aplicarCambios, sincronizar } from './cambios.js';
// Carga de una promoción: promocion.json (estructura, tipologías, acabados, renders),
// viviendas.csv (las fichas: la hoja que mantiene la promotora) y masterplan.json (formas).
// Cada promoción es solo datos + imágenes: no hace falta programar para cambiarla.

const BASE = 'data';

const PLURAL = { piso: 'Pisos', bajo: 'Bajos', atico: 'Áticos', duplex: 'Dúplex', aislado: 'Chalets individuales', pareado: 'Pareados', adosado: 'Adosados' };
const SINGULAR = { piso: 'Piso', bajo: 'Bajo', atico: 'Ático', duplex: 'Dúplex', aislado: 'Chalet individual', pareado: 'Pareado', adosado: 'Adosado' };

export async function cargarPromocion(id) {
  const raiz = `${BASE}/${id}/`;
  const promo = await getJSON(raiz + 'promocion.json');
  const f = promo.fuentes;
  await sincronizarSinFallar(promo.id);
  const [masterplan, plantas, viviendas, anejos, entorno] = await Promise.all([
    f.masterplan ? getJSON(raiz + f.masterplan) : null,
    f.plantas ? getJSON(raiz + f.plantas) : null,
    cargarViviendas(raiz + f.viviendas, promo),
    f.anejos ? cargarAnejos(raiz + f.anejos, promo.id) : [],
    f.entorno ? getJSON(raiz + f.entorno).catch(() => null) : null,
  ]);
  const modelo = crearModelo(promo, viviendas, masterplan);
  Object.assign(modelo, { plantas, anejos, entorno });
  modelo.raiz = raiz;
  return modelo;
}

export async function cargarViviendas(url, promo) {
  const sep = url.includes('?') ? '&' : '?';
  const res = await fetch(`${url}${sep}t=${Date.now()}`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`No se pudo leer ${url} (${res.status})`);
  const texto = await res.text();
  // Encima de la hoja, los cambios publicados desde el área privada de la promotora.
  const filas = aplicarCambios(parseCSV(texto), promo.id, 'viviendas');
  return filas.map((f) => normalizarVivienda(f, promo));
}

// Garajes y trasteros: entidad aparte, con su precio y estado. Nunca van ligados a la vivienda.
export async function cargarAnejos(url, promoId) {
  const res = await fetch(`${url}?t=${Date.now()}`, { cache: 'no-store' });
  if (!res.ok) return [];
  return aplicarCambios(parseCSV(await res.text()), promoId, 'anejos').map((f) => ({
    id: f.id, tipo: (f.tipo || '').toLowerCase(), sotano: f.sotano || f.planta || null, numero: f.numero,
    m2: aNumero(f.m2), precio: aNumero(f.precio), estado: (f.estado || 'bloqueada').toLowerCase(),
  }));
}

// Lo publicado desde el área privada. Si el servidor no responde, se usa la última copia conocida
// (o la hoja tal cual): la web nunca se queda en blanco por esto.
export async function sincronizarSinFallar(promoId) {
  try { await sincronizar(promoId); } catch (e) { console.warn('Spira: no se pudo leer lo publicado', e); }
}

async function getJSON(url) {
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`No se pudo leer ${url} (${res.status})`);
  return res.json();
}

// CSV tolerante: separador ; (Excel en español) o , ; comillas dobles; cabecera en la 1ª fila.
export function parseCSV(texto) {
  const limpio = texto.replace(/^﻿/, '').replace(/\r\n?/g, '\n').trim();
  const primera = limpio.split('\n')[0];
  const delim = (primera.match(/;/g) || []).length >= (primera.match(/,/g) || []).length ? ';' : ',';
  const filas = [];
  let fila = [], campo = '', comillas = false;
  for (let i = 0; i < limpio.length; i++) {
    const c = limpio[i];
    if (comillas) {
      if (c === '"' && limpio[i + 1] === '"') { campo += '"'; i++; }
      else if (c === '"') comillas = false;
      else campo += c;
    } else if (c === '"') comillas = true;
    else if (c === delim) { fila.push(campo); campo = ''; }
    else if (c === '\n') { fila.push(campo); filas.push(fila); fila = []; campo = ''; }
    else campo += c;
  }
  fila.push(campo); filas.push(fila);
  const [cab, ...datos] = filas;
  const claves = cab.map((h) => h.trim().toLowerCase());
  return datos
    .filter((f) => f.some((v) => v.trim() !== ''))
    .map((f) => Object.fromEntries(claves.map((k, i) => [k, (f[i] ?? '').trim()])));
}

const aNumero = (v) => {
  if (v == null || v === '') return null;
  const n = Number(String(v).replace(/\s|€/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
  return Number.isNaN(n) ? null : n;
};
const aBool = (v) => /^(s[ií]|true|1|x)$/i.test(String(v).trim());

function normalizarVivienda(f, promo) {
  const tip = promo.tipologias.find((t) => t.id === f.tipologia);
  return {
    id: f.id,
    zona: f.fase || f.zona || f.bloque || null,
    planta: f.planta || null,
    puerta: f.puerta || null,
    m2Terraza: aNumero(f.m2_terraza),
    tipologia: f.tipologia,
    dormitorios: aNumero(f.dormitorios) ?? tip?.dormitorios ?? null,
    banos: aNumero(f.banos) ?? tip?.banos ?? null,
    m2Construidos: aNumero(f.m2_construidos) ?? tip?.m2Construidos ?? null,
    m2Utiles: aNumero(f.m2_utiles) ?? tip?.m2Utiles ?? null,
    m2Parcela: aNumero(f.m2_parcela),
    m2Jardin: aNumero(f.m2_jardin),
    piscina: aBool(f.piscina),
    plazasGaraje: aNumero(f.plazas_garaje),
    orientacion: f.orientacion_jardin || f.orientacion || null,
    precio: aNumero(f.precio),
    estado: (f.estado || 'bloqueada').toLowerCase(),
  };
}

function crearModelo(promo, viviendas, masterplan) {
  const tipologias = new Map(promo.tipologias.map((t) => [t.id, t]));
  const zonas = new Map((promo.zonas || []).map((z) => [z.id, z]));
  const estancias = promo.estancias || [];
  // Estancias que el comprador elige (más de una opción). Las de opción única van de serie.
  // Son datos: añadir una estancia en promocion.json añade una pantalla al asistente.
  const estanciasConfig = estancias.filter((e) => e.opciones?.length > 1);
  const conAcabados = estanciasConfig.length > 0;

  const esBloque = promo.tipo === 'bloque' || promo.tipo === 'varios-bloques';
  const m = {
    promo, masterplan, viviendas, tipologias, zonas, estancias, esBloque, conAcabados, estanciasConfig,
    // Estancias ya confirmadas en el asistente de acabados (?ok=suelo,cocina en la URL).
    confirmadas: (query = {}) => new Set(String(query.ok || '').split(',').filter((id) => estanciasConfig.some((e) => e.id === id))),
    // El resumen solo se abre con todas las estancias confirmadas.
    listoParaResumen: (query = {}) => !conAcabados || estanciasConfig.every((e) => m.confirmadas(query).has(e.id)),
    // Textos que cambian según el tipo de promoción.
    porPortales: promo.tipo === 'varios-bloques',
    t: promo.tipo === 'varios-bloques'
      ? { unidad: 'Vivienda', conjunto: 'el conjunto', verConjunto: 'Ver los bloques', planoConjunto: 'Los bloques y sus portales', elige: 'Elige tu vivienda', volver: '← Volver a los bloques', zona: 'Portal' }
      : esBloque
      ? { unidad: 'Vivienda', conjunto: 'el edificio', verConjunto: 'Ver el edificio', planoConjunto: 'El edificio por plantas', elige: 'Elige tu vivienda', volver: '← Volver al edificio', zona: 'Fase' }
      : { unidad: 'Vivienda', conjunto: 'la urbanización', verConjunto: 'Ver la urbanización', planoConjunto: 'Plano de la urbanización', elige: 'Elige tu vivienda', volver: '← Volver a la urbanización', zona: 'Fase' },
    nombre: (v) => `${m.t.unidad} ${v.id}`,
    nivel: (id) => m.plantas?.niveles?.find((n) => n.id === id)?.nombre || id,
    // Resumen en una línea para tarjetas y listados.
    // Línea de contexto común en la cabecera de los pasos 2-4.
    // Cifras clave de la cabecera de la ficha: número grande y etiqueta debajo.
    cifrasVivienda: (v) => [
      v.m2Construidos != null && { valor: m2(v.m2Construidos), etiqueta: 'construidos' },
      v.m2Parcela != null && { valor: m2(v.m2Parcela), etiqueta: 'de parcela' },
      v.m2Terraza ? { valor: m2(v.m2Terraza), etiqueta: 'de terraza' } : null,
      { valor: String(v.dormitorios), etiqueta: v.dormitorios === 1 ? 'dormitorio' : 'dormitorios' },
      { valor: String(v.banos), etiqueta: v.banos === 1 ? 'baño' : 'baños' },
    ].filter(Boolean),
    metaVivienda: (v) => `${m.resumenCorto(v)} · ${v.dormitorios} dormitorios · ${v.banos} baños`,
    resumenCorto(v) {
      const p = [m.tipologia(v).nombre];
      if (v.planta) p.push(m.nivel(v.planta));
      p.push(m2(v.m2Construidos));
      if (v.m2Terraza) p.push(`terraza ${m2(v.m2Terraza)}`);
      if (v.m2Parcela) p.push(`parcela ${m2(v.m2Parcela)}`);
      return p.join(' · ');
    },
    vivienda: (id) => viviendas.find((v) => v.id === id) || null,
    tipologia: (v) => tipologias.get(typeof v === 'string' ? v : v.tipologia),
    vistas: (v) => promo.vistasRender[m.tipologia(v).vistas] || [],
    publica: (v) => v.estado !== 'bloqueada',

    // Selección por defecto: la opción base de cada estancia.
    seleccionBase() {
      return Object.fromEntries(estancias.map((e) => [e.id, (e.opciones.find((o) => o.base) || e.opciones[0]).id]));
    },
    // Limpia una selección venida de la URL: solo ids válidos.
    seleccionValida(sel = {}) {
      const base = m.seleccionBase();
      for (const e of estancias) {
        if (sel[e.id] && e.opciones.some((o) => o.id === sel[e.id])) base[e.id] = sel[e.id];
      }
      return base;
    },
    opcion(estanciaId, opcionId) {
      return estancias.find((e) => e.id === estanciaId)?.opciones.find((o) => o.id === opcionId) || null;
    },
    // Precio mostrado = precio base + suma de sobrecostes de las opciones elegidas para su tipología.
    precioConfigurado(v, sel) {
      const mejoras = estancias.map((e) => {
        const o = m.opcion(e.id, sel[e.id]);
        return { estancia: e, opcion: o, importe: o?.sobrecoste?.[v.tipologia] || 0 };
      });
      const extra = mejoras.reduce((s, x) => s + x.importe, 0);
      return { base: v.precio, mejoras, extra, total: v.precio == null ? null : v.precio + extra };
    },
    // Alternativas: misma tipología y disponibles; si no hay, misma categoría; ordenadas por precio cercano.
    alternativas(v, n = 3) {
      const disp = viviendas.filter((x) => x.id !== v.id && x.estado === 'disponible');
      const cat = m.tipologia(v).categoria;
      const misma = disp.filter((x) => x.tipologia === v.tipologia);
      const parecida = disp.filter((x) => x.tipologia !== v.tipologia && m.tipologia(x).categoria === cat);
      const resto = disp.filter((x) => !misma.includes(x) && !parecida.includes(x));
      const cerca = (a, b) => Math.abs((a.precio ?? 0) - (v.precio ?? 0)) - Math.abs((b.precio ?? 0) - (v.precio ?? 0));
      return [...misma.sort(cerca), ...parecida.sort(cerca), ...resto.sort(cerca)].slice(0, n);
    },
    // Tipos de compra: con pocas tipologías, una por tipología; con muchas, por categoría
    // (pisos, áticos…). Con más de uno, el recorrido empieza por elegir el tipo de casa.
    tiposCompra() {
      if (m._tipos) return m._tipos;
      const porTipologia = promo.tipologias.length <= 4;
      const cats = promo.tipologias.map((t) => t.categoria);
      const grupos = porTipologia
        ? promo.tipologias.map((t) => ({ id: t.id, nombre: cats.filter((c) => c === t.categoria).length === 1 && PLURAL[t.categoria] ? PLURAL[t.categoria] : t.nombre, singular: t.nombre, tipologias: [t] }))
        : [...new Set(cats)].map((c) => ({ id: c, nombre: PLURAL[c] || c, singular: SINGULAR[c] || c, tipologias: promo.tipologias.filter((t) => t.categoria === c) }));
      const rango = (xs) => { const ys = xs.filter((x) => x != null); return ys.length ? [Math.min(...ys), Math.max(...ys)] : null; };
      m._tipos = grupos.map((g) => {
        const vs = viviendas.filter((v) => g.tipologias.some((t) => t.id === v.tipologia) && m.publica(v));
        const precios = vs.map((v) => v.precio).filter((x) => x != null);
        return {
          ...g,
          imagen: g.tipologias.find((t) => t.imagen)?.imagen || null,
          total: vs.length,
          disponibles: vs.filter((v) => v.estado === 'disponible').length,
          desde: precios.length ? Math.min(...precios) : null,
          m2: rango(vs.map((v) => v.m2Construidos)),
          parcela: rango(vs.map((v) => v.m2Parcela)),
          terraza: rango(vs.map((v) => v.m2Terraza || null)),
          dormitorios: rango(vs.map((v) => v.dormitorios)),
          banos: rango(vs.map((v) => v.banos)),
        };
      });
      return m._tipos;
    },
    // En los edificios dentro de Spira se elige en el alzado, sin pestañas de tipo.
    get conPasoTipo() { return m.tiposCompra().length > 1 && !(promo.webSpira && esBloque && m.plantas); },
    tipoCompra: (id) => m.tiposCompra().find((g) => g.id === id) || null,
    tipoCompraDe: (v) => m.tiposCompra().find((g) => g.tipologias.some((t) => t.id === v.tipologia)) || null,
    resumenTipologias() {
      return promo.tipologias.map((t) => {
        const vs = viviendas.filter((v) => v.tipologia === t.id && m.publica(v));
        const disp = vs.filter((v) => v.estado === 'disponible');
        const precios = vs.map((v) => v.precio).filter((p) => p != null);
        return { t, total: vs.length, disponibles: disp.length, desde: precios.length ? Math.min(...precios) : null };
      });
    },
  };
  return m;
}
