/* TEMPLATE part.js — interactive tools for this part only. chem.js and guide.js load first (window.Guide). */
(function () {
  'use strict';
  var Guide = window.Guide;
  var out = document.getElementById('p0-out');
  if (!out || !Guide) return;
  out.appendChild(Guide.h('p', { text: 'Your tool goes here.' }));
}());
