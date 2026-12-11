/* Review Guide — the only script: the "Print this guide" button. No inline handlers (CSP). */
(function () {
  'use strict';
  var buttons = document.querySelectorAll('[data-print]');
  if (!buttons.length || typeof window.print !== 'function') return;
  Array.prototype.forEach.call(buttons, function (btn) {
    btn.addEventListener('click', function () { window.print(); });
  });
}());
