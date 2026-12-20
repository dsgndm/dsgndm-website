import { esc } from '../format.js';

// Memoria de calidades. En promocion.json: calidades = [{ titulo, texto, tipologias? }].
// Sin "tipologias", la partida es de toda la promoción; con ella, solo de esas tipologías
// (terraza de los áticos, jardín de los bajos, medianera de los pareados…).
export function partidas(m, v = null) {
  const todas = m.promo.calidades || [];
  const generales = todas.filter((c) => !c.tipologias?.length);
  const propias = v ? todas.filter((c) => c.tipologias?.includes(v.tipologia)) : [];
  return { generales, propias };
}

const item = (c, propia) => `<div class="specs__item ${propia ? 'specs__item--own' : ''}">
  <dt class="title-s">${esc(c.titulo)}${propia ? ' <span class="tag">De esta vivienda</span>' : ''}</dt>
  <dd class="text-muted">${esc(c.texto)}</dd>
</div>`;

export function calidades(m, { v = null, id = 'calidades', intro = '', claseTitulo = 'title-m' } = {}) {
  const { generales, propias } = partidas(m, v);
  if (!generales.length && !propias.length) return '';
  const doc = m.promo.memoriaCalidades;
  if (m.promo.webSpira) return bloques(m, { generales, propias, doc, id, intro, claseTitulo, v });
  return `<section class="section" id="${id}" aria-labelledby="${id}-t">
    <div class="row row--between"><h2 id="${id}-t" class="${claseTitulo}">Memoria de calidades</h2>
    ${doc?.src ? `<a class="link" href="${esc(doc.src)}" download>Descargar memoria completa${doc.formato ? ` (${esc(doc.formato)})` : ''}</a>` : ''}</div>
    ${intro ? `<p class="text-muted">${esc(intro)}</p>` : ''}
    <dl class="specs">${propias.map((c) => item(c, true)).join('')}${generales.map((c) => item(c, false)).join('')}</dl>
  </section>`;
}

// Estilo de la web de Spira: la memoria se lee como un documento, en bloques de texto
// (título y párrafo) a dos columnas, con lo propio de la vivienda primero.
function bloques(m, { generales, propias, doc, id, intro, claseTitulo, v }) {
  const casa = m.esBloque ? 'vivienda' : 'casa';
  const casas = m.esBloque ? 'viviendas' : 'casas';
  const texto = intro || (v
    ? (m.conAcabados ? `Lo que lleva esta ${casa} de serie. Suelo, cocina y baño los eliges en el siguiente paso.` : `Lo que lleva esta ${casa}.`)
    : (m.conAcabados ? `Así se construyen las ${casas} de ${m.promo.nombre}. Suelo, cocina y baño los eliges tú al configurar tu ${casa}.` : `Así se construyen las ${casas} de ${m.promo.nombre}.`));
  const bloque = (c, propia) => `<article class="memoria__bloque${propia ? ' is-propia' : ''}">
      <h3 class="memoria__titulo">${esc(c.titulo)}</h3>
      ${propia ? '<p class="memoria__marca">De esta vivienda</p>' : ''}
      <p class="memoria__texto">${esc(c.texto)}</p>
    </article>`;
  return `<section class="section memoria" id="${id}" aria-labelledby="${id}-t">
    <div class="memoria__cabeza">
      <h2 id="${id}-t" class="${claseTitulo}">Memoria de calidades</h2>
      <p class="memoria__intro">${esc(texto)}</p>
      ${doc?.src ? `<a class="btn btn--secondary memoria__descarga" href="${esc(doc.src)}" download>Descargar memoria completa${doc.formato ? ` (${esc(doc.formato)})` : ''}</a>` : ''}
    </div>
    <div class="memoria__cuerpo">${propias.map((c) => bloque(c, true)).join('')}${generales.map((c) => bloque(c, false)).join('')}</div>
  </section>`;
}
