// Direcciones visuales alternativas (demo). La base es «Cobalto» (tokens.css). Script clásico y
// síncrono en el <head> para que el tema se aplique antes de pintar. ?tema=bosque|contraste lo
// activa y lo recuerda en este navegador; ?tema=cobalto vuelve a la base. Con ?tema aparece un
// selector flotante para comparar. Sin ?tema ni tema guardado no cambia nada.
(function () {
  var TEMAS = { cobalto: 'A · Cobalto (base)', bosque: 'B · Bosque y lima', contraste: 'C · Negro y naranja' };
  var BASE = 'cobalto';
  var CLAVE = 'spira:tema';
  var base = document.currentScript.src.replace(/src\/tema\.js.*$/, '');
  var pedido = new URLSearchParams(location.search).get('tema');
  var tema = pedido || (function () { try { return localStorage.getItem(CLAVE); } catch (e) { return null; } })();
  if (!tema || !TEMAS[tema]) return;
  try { localStorage.setItem(CLAVE, tema); } catch (e) { /* sin almacén */ }

  function aplicar(t) {
    if (t === BASE) { delete document.documentElement.dataset.theme; return; }
    document.documentElement.dataset.theme = t;
    if (!document.getElementById('tema-' + t)) {
      var l = document.createElement('link');
      l.rel = 'stylesheet'; l.id = 'tema-' + t; l.href = base + 'styles/themes/' + t + '.css';
      document.head.appendChild(l);
    }
  }
  aplicar(tema);

  document.addEventListener('DOMContentLoaded', function () {
    var caja = document.createElement('label');
    caja.className = 'theme-switch';
    caja.innerHTML = '<span>Dirección visual</span><select>' + Object.keys(TEMAS).map(function (k) {
      return '<option value="' + k + '"' + (k === tema ? ' selected' : '') + '>' + TEMAS[k] + '</option>';
    }).join('') + '</select>';
    caja.querySelector('select').addEventListener('change', function (e) {
      tema = e.target.value;
      try { localStorage.setItem(CLAVE, tema); } catch (err) { /* sin almacén */ }
      aplicar(tema);
    });
    document.body.appendChild(caja);
  });
})();

// Prueba de tipografías (Diego 15/12): ?fuente=jost|spartan|kumbh|redhat cambia la familia de
// toda la web y la recuerda; ?fuente=outfit vuelve a la base (Outfit, elegida por Diego). Con ?fuente aparece un selector.
(function () {
  var FUENTES = {
    outfit: ['Outfit (actual)', null],
    jost: ['Jost', 'jost-latin.woff2'],
    spartan: ['League Spartan', 'league-spartan-latin.woff2'],
    kumbh: ['Kumbh Sans', 'kumbh-sans-latin.woff2'],
    redhat: ['Red Hat Display', 'red-hat-display-latin.woff2'],
  };
  var CLAVE = 'spira:fuente';
  var base = document.currentScript.src.replace(/src\/tema\.js.*$/, '');
  var pedida = new URLSearchParams(location.search).get('fuente');
  var fuente = pedida || (function () { try { return localStorage.getItem(CLAVE); } catch (e) { return null; } })();
  if (!fuente || !FUENTES[fuente]) return;
  try { localStorage.setItem(CLAVE, fuente); } catch (e) { /* sin almacén */ }

  var estilo = document.createElement('style');
  document.head.appendChild(estilo);
  function aplicar(f) {
    var d = FUENTES[f];
    estilo.textContent = d[1]
      ? "@font-face{font-family:'Spira prueba';font-weight:100 900;font-display:swap;src:url('" + base + 'assets/fonts/' + d[1] + "') format('woff2')}" +
        ":root:root{--prim-font-sans:'Spira prueba',system-ui,sans-serif;--prim-font-display:'Spira prueba',system-ui,sans-serif;--font-sans:'Spira prueba',system-ui,sans-serif;--font-display:'Spira prueba',system-ui,sans-serif}"
      : '';
  }
  aplicar(fuente);

  document.addEventListener('DOMContentLoaded', function () {
    var caja = document.createElement('label');
    caja.className = 'theme-switch theme-switch--font';
    caja.innerHTML = '<span>Tipografía</span><select>' + Object.keys(FUENTES).map(function (k) {
      return '<option value="' + k + '"' + (k === fuente ? ' selected' : '') + '>' + FUENTES[k][0] + '</option>';
    }).join('') + '</select>';
    caja.querySelector('select').addEventListener('change', function (e) {
      fuente = e.target.value;
      try { localStorage.setItem(CLAVE, fuente); } catch (err) { /* sin almacén */ }
      aplicar(fuente);
    });
    document.body.appendChild(caja);
  });
})();
