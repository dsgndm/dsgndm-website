// Web de Spira · «Promociones»: todas las promociones de todas las promotoras (data/promotoras.json).
// Filtros: tipo de vivienda, precio máximo (deslizador) y promotora. Recuento y «Quitar filtros» fuera de la barra.
import { cargarIndice } from './indice.js';
import { esc, precio, plural } from './format.js';
import { tarjetaPromo, TIPO_VIVIENDA, tipoVivienda } from './tarjeta-promo.js';

const lista = document.getElementById('promos');
const form = document.getElementById('filtros-promos');
const cuenta = document.getElementById('promos-cuenta');
const filtro = { vivienda: '', promotora: '', precio: '' };
const limpiar = document.querySelector('[data-accion="limpiar"]');

const chips = (nombre, opciones) => [['', 'Todas'], ...opciones].map(([v, t]) => `<label class="l-chip"><input type="radio" name="${nombre}" value="${esc(v)}" ${filtro[nombre] === v ? 'checked' : ''}><span>${esc(t)}</span></label>`).join('');

async function iniciar() {
  const indice = await cargarIndice().catch(() => null);
  if (!indice?.lista.length) { lista.innerHTML = '<li>No hay promociones publicadas ahora mismo.</li>'; return; }
  const todas = indice.lista.map((x) => ({ ...x, viviendas: new Set(x.tipos.map(tipoVivienda)) }));
  const tiposV = Object.keys(TIPO_VIVIENDA).filter((k) => todas.some((x) => x.viviendas.has(k)));
  const precios = todas.map((x) => x.desde).filter((p) => p != null);
  const paso = 25000;
  const min = Math.floor(Math.min(...precios) / paso) * paso;
  const max = Math.ceil(Math.max(...precios) / paso) * paso;

  form.querySelector('[data-filtro="vivienda"]').innerHTML = chips('vivienda', tiposV.map((k) => [k, TIPO_VIVIENDA[k]]));
  form.querySelector('[data-filtro="promotora"]').innerHTML = `<option value="">Todas</option>${indice.promotoras.map((pr) => `<option value="${esc(pr.id)}">${esc(pr.nombre)}</option>`).join('')}`;
  const rango = form.querySelector('[name="precio"]');
  Object.assign(rango, { min, max, step: paso, value: max });
  const salida = form.querySelector('#precio-salida');
  form.querySelector('[data-rango="min"]').textContent = precio(min);
  form.querySelector('[data-rango="max"]').textContent = precio(max);

  const pintar = () => {
    const tope = Number(filtro.precio || max);
    salida.textContent = tope >= max ? 'Sin límite' : precio(tope);
    rango.style.setProperty('--pct', `${((tope - min) / (max - min || 1)) * 100}%`);
    const vs = todas.filter((x) => (!filtro.vivienda || x.viviendas.has(filtro.vivienda))
      && (!filtro.promotora || x.promotora?.id === filtro.promotora)
      && (tope >= max || (x.desde != null && x.desde <= tope)));
    lista.innerHTML = vs.length ? vs.map(tarjetaPromo).join('') : '<li class="l-promos__vacio">Ninguna promoción cumple estos filtros.</li>';
    cuenta.textContent = plural(vs.length, 'promoción', 'promociones');
    limpiar.hidden = !(filtro.vivienda || filtro.promotora || (filtro.precio && Number(filtro.precio) < max));
  };
  form.addEventListener('input', (e) => { if (e.target.name) { filtro[e.target.name] = e.target.value; pintar(); } });
  limpiar.addEventListener('click', () => {
    Object.keys(filtro).forEach((k) => { filtro[k] = ''; });
    form.reset(); rango.value = max; pintar();
  });
  pintar();
}

iniciar();
