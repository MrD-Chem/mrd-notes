/* TEMPLATE unit.js — interactive tools for this unit only. chem.js and guide.js are loaded first. */
(function () {
  'use strict';
  var Chem = window.Chem, Guide = window.Guide;

  var input = document.getElementById('demo-g');
  var out = document.getElementById('demo-out');
  var go = document.getElementById('demo-go');
  if (!input || !go) return;

  function run() {
    var g = Chem.readNumber(input.value);
    if (!(g > 0)) { out.innerHTML = '<p class="tool-error">Type a positive number of grams.</p>'; return; }
    var r = Chem.stoich({ given: { formula: 'N2', amount: g, unit: 'g', coef: 1 }, want: { formula: 'NH3', unit: 'g', coef: 2 } });
    out.innerHTML = Guide.chainHTML(r, { sig: 3 });
  }
  go.addEventListener('click', run);
  input.addEventListener('keydown', function (e) { if (e.key === 'Enter') run(); });
  run();
}());
