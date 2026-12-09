/* Unit 1: local models and tools. Chem handles numeric parsing, display and checking.
   Density, metric and graph arithmetic are local: Chem has no APIs for those skills.
   No network, libraries or direct storage. All DOM lookups are guarded per tool. */
(function () {
  'use strict';
  var Chem = window.Chem, Guide = window.Guide;
  if (!Chem || !Guide) return;
  var NS = 'http://www.w3.org/2000/svg';
  var layers = [
    ['Rubbing alcohol', 0.79, '#8ed9e4'], ['Lamp oil', 0.80, '#ded7a1'],
    ['Baby oil', 0.83, '#ddb2d4'], ['Vegetable oil', 0.92, '#eac75b'],
    ['Water', 1.00, '#559cdb'], ['Milk', 1.03, '#e2e4e4'],
    ['Dish soap', 1.06, '#55b5a3'], ['Light corn syrup', 1.33, '#d9ad68'],
    ['Maple syrup', 1.37, '#b26d4a'], ['Honey', 1.42, '#dd9c36']
  ];
  var categories = ['Element', 'Compound', 'Mixture of an element and a compound', 'Mixture of 2 compounds', 'Mixture of 2 elements'];
  var prefixNames = ['kilo', 'hecto', 'deca', 'base', 'deci', 'centi', 'milli'];
  var prefixes = ['k', 'h', 'da', '', 'd', 'c', 'm'];
  var accuracyNames = ['Accurate & precise', 'Precise only', 'Accurate only', 'Neither'];
  var accuracySets = [
    { values: [68.0, 68.1, 68.2], answer: 0, why: 'The trials are close to 68.1 mL and to one another.' },
    { values: [81.0, 81.1, 81.2], answer: 1, why: 'The trials are tightly grouped, but all are far from 68.1 mL.' },
    { values: [62.0, 68.1, 74.2], answer: 2, why: 'All trials are within 10% of 68.1 mL, and their mean is 68.1 mL, but their wide spread is not precise.' },
    { values: [82.0, 94.0, 106.0], answer: 3, why: 'All trials are far from 68.1 mL and are widely spread.' }
  ];
  function byId(id) { return document.getElementById(id); }
  function elements(ids) {
    var result = {};
    for (var i = 0; i < ids.length; i++) {
      var el = byId('u1-' + ids[i]);
      if (!el) return null;
      result[ids[i]] = el;
    }
    return result;
  }
  function esc(x) { return Chem.esc(String(x)); }
  function fmt(x) { return Chem.numHTML(x, 3); }
  function raw(x) { return String(Number(x.toPrecision(12))); }
  function read(el) { return Chem.readNumber(el.value); }
  function positive(x) { return isFinite(x) && x >= 1e-9 && x <= 1e9; }
  function result(el, html, bad) { el.classList.toggle('is-error', !!bad); el.innerHTML = html; }
  function error(el, text) { result(el, '<p>' + esc(text) + '</p>', true); }
  function svgNode(tag, attrs, text) {
    var el = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    if (text != null) el.textContent = text;
    return el;
  }
  function draw(svg, tag, attrs, text) { var el = svgNode(tag, attrs, text); svg.appendChild(el); return el; }
  function percentError(actual, experimental) { return Math.abs(actual - experimental) / actual * 100; }
  function density(mode, m, v, d, initial, final) {
    if (mode === 'displacement') v = final - initial;
    return { value: mode === 'm' ? d * v : mode === 'V' ? m / d : m / v, volume: v };
  }
  function settle(d) {
    for (var i = 0; i < layers.length; i++) {
      if (Math.abs(d - layers[i][1]) < 1e-10) return { kind: 'equal', index: i, y: 80 + i * 42 };
      if (d < layers[i][1]) return { kind: i === 0 ? 'top' : 'between', index: i, y: 59 + i * 42 };
    }
    return { kind: 'bottom', index: layers.length - 1, y: 482 };
  }
  function graphFit(points) {
    var cross = 0, square = 0;
    points.forEach(function (p) { cross += p[0] * p[1]; square += p[0] * p[0]; });
    return cross / square;
  }
  function convertMetric(n, from, to) { return n * Math.pow(10, to - from); }
  function decimal(n) {
    if (n === 0) return '0';
    var parts = Number(n.toPrecision(12)).toExponential().split('e');
    var negative = parts[0].charAt(0) === '-';
    var digits = parts[0].replace('-', '').replace('.', '');
    var point = 1 + Number(parts[1]), s;
    if (point <= 0) s = '0.' + new Array(1 - point).join('0') + digits;
    else if (point >= digits.length) s = digits + new Array(point - digits.length + 1).join('0');
    else s = digits.slice(0, point) + '.' + digits.slice(point);
    return (negative ? '-' : '') + s;
  }
  function normalized(n) {
    if (n === 0) return { coefficient: 0, exponent: 0 };
    var parts = Number(n.toPrecision(12)).toExponential().split('e');
    return { coefficient: Number(parts[0]), exponent: Number(parts[1]) };
  }
  // Exposed only for offline checks of the actual tool calculations.
  window.Unit1 = { density: density, settle: settle, graphFit: graphFit, percentError: percentError, convertMetric: convertMetric, decimal: decimal, normalized: normalized, layers: layers, accuracySets: accuracySets };

  function initDensity() {
    var e = elements(['density-form', 'find', 'm', 'v', 'd', 'initial', 'final', 'field-m', 'field-v', 'field-d', 'field-i', 'field-f', 'density-out']);
    if (!e) return;
    function run() {
      var mode = e.find.value, m = read(e.m), v = read(e.v), d = read(e.d), initial = read(e.initial), final = read(e.final);
      var displacement = mode === 'displacement';
      if ((mode !== 'm' && !positive(m)) || (!displacement && mode !== 'V' && !positive(v)) || ((mode === 'm' || mode === 'V') && !positive(d))) {
        error(e['density-out'], 'Enter a positive number from 0.000000001 to 1,000,000,000 for each visible quantity.'); return;
      }
      if (displacement && (!isFinite(initial) || initial < 0 || initial > 1e9 || !positive(final) || final <= initial)) {
        error(e['density-out'], 'Use nonnegative water levels up to 1,000,000,000 mL. The final level must be greater than the initial level.'); return;
      }
      var r = density(mode, m, v, d, initial, final), steps = [];
      if (displacement) steps.push('Find the object’s volume: V = final − initial = ' + raw(final) + ' mL − ' + raw(initial) + ' mL = ' + fmt(r.volume) + ' mL.');
      if (mode === 'm') {
        steps.push('Rearrange D = m ÷ V to <strong>m = D × V</strong>.');
        steps.push('m = ' + raw(d) + ' g/mL × ' + raw(v) + ' mL. The mL units cancel.');
      } else if (mode === 'V') {
        steps.push('Rearrange D = m ÷ V to <strong>V = m ÷ D</strong>.');
        steps.push('V = ' + raw(m) + ' g ÷ ' + raw(d) + ' g/mL. The grams cancel, leaving mL.');
      } else {
        steps.push('<strong>D = m ÷ V</strong>: mass on top, volume on the bottom.');
        steps.push('D = ' + raw(m) + ' g ÷ ' + raw(r.volume) + ' mL.');
      }
      var unit = mode === 'm' ? 'g' : mode === 'V' ? 'mL' : 'g/mL';
      result(e['density-out'], '<ol>' + steps.map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</ol><span class="u1-answer">' + fmt(r.value) + ' ' + unit + '</span><p class="small">1 mL = 1 cm³. Keep unrounded values until the final answer.</p>');
    }
    function modeChanged() {
      var mode = e.find.value;
      e['field-m'].hidden = mode === 'm'; e['field-v'].hidden = mode === 'V' || mode === 'displacement';
      e['field-d'].hidden = mode === 'D' || mode === 'displacement';
      e['field-i'].hidden = e['field-f'].hidden = mode !== 'displacement';
      run();
    }
    e.find.addEventListener('change', modeChanged);
    e['density-form'].addEventListener('submit', function (ev) { ev.preventDefault(); run(); });
    modeChanged();
  }

  function initColumn() {
    var e = elements(['column-form', 'object', 'object-density', 'column-svg', 'column-out']);
    if (!e) return;
    var svg = e['column-svg'];
    layers.forEach(function (layer, i) {
      var y = 59 + i * 42;
      draw(svg, 'rect', { x: 24, y: y, width: 126, height: 42, fill: layer[2] });
      draw(svg, 'line', { x1: 150, x2: 170, y1: y + 21, y2: y + 21, class: 'u1-layer-line' });
      draw(svg, 'text', { x: 178, y: y + 16 }, layer[0]);
      draw(svg, 'text', { x: 178, y: y + 35 }, layer[1].toFixed(2) + ' g/mL');
    });
    draw(svg, 'ellipse', { cx: 87, cy: 59, rx: 63, ry: 10, fill: layers[0][2], class: 'u1-column-outline' });
    draw(svg, 'path', { d: 'M24 59V479Q87 506 150 479V59', class: 'u1-column-outline' });
    draw(svg, 'text', { x: 22, y: 528 }, 'Ideal column · object shown in white');
    var object = draw(svg, 'g', { class: 'u1-object-group', transform: 'translate(0 25)' });
    draw(object, 'circle', { cx: 87, cy: 0, r: 10, class: 'u1-object-dot' });
    var animation = null;
    function run(animate) {
      if (animation) { animation.cancel(); animation = null; }
      var d = read(e['object-density']);
      if (!positive(d)) { error(e['column-out'], 'Enter a positive density from 0.000000001 to 1,000,000,000 g/mL.'); return; }
      var s = settle(d), text;
      if (s.kind === 'top') text = 'It floats on rubbing alcohol at the top: ' + raw(d) + ' < 0.79 g/mL.';
      else if (s.kind === 'bottom') text = 'It sinks to the bottom: ' + raw(d) + ' > 1.42 g/mL, so it is denser than every layer.';
      else if (s.kind === 'equal') text = 'It is neutrally buoyant in ' + layers[s.index][0].toLowerCase() + ': both have density ' + raw(d) + ' g/mL. The center is a drawing choice; equal density does not select one depth.';
      else text = 'It settles between ' + layers[s.index - 1][0].toLowerCase() + ' and ' + layers[s.index][0].toLowerCase() + '. It sinks through the upper liquid and floats on the lower liquid: ' + layers[s.index - 1][1].toFixed(2) + ' < ' + raw(d) + ' < ' + layers[s.index][1].toFixed(2) + ' g/mL.';
      object.setAttribute('transform', 'translate(0 ' + s.y + ')');
      // A finite animation only; final SVG position exists even without Web Animations.
      if (animate && object.animate && !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
        animation = object.animate([{ transform: 'translateY(25px)' }, { transform: 'translateY(' + s.y + 'px)' }], { duration: 1000, easing: 'cubic-bezier(.25,.65,.35,1)' });
      }
      result(e['column-out'], '<p><strong>' + fmt(d) + ' g/mL</strong></p><p>' + esc(text) + '</p>');
      svg.setAttribute('aria-label', 'Ten-layer density column. ' + text);
    }
    e.object.addEventListener('change', function () { if (e.object.value !== 'custom') e['object-density'].value = e.object.value; run(false); });
    e['object-density'].addEventListener('input', function () { e.object.value = 'custom'; });
    e['column-form'].addEventListener('submit', function (ev) { ev.preventDefault(); run(true); });
    run(false);
  }

  function initGraph() {
    var e = elements(['graph-form', 'points', 'comparison', 'graph-reset', 'graph-out', 'graph-svg']);
    if (!e) return;
    var initialPoints = e.points.value;
    function run() {
      var rows = e.points.value.trim().split(/\n/), points = [], valid = rows.length >= 2 && rows.length <= 30;
      rows.forEach(function (row) {
        var cells = row.trim().split(/[,;\s]+/), p = cells.map(Chem.readNumber);
        if (cells.length !== 2 || !p.every(function (n) { return isFinite(n) && n >= 0 && n <= 1e6; })) valid = false;
        points.push(p);
      });
      var comparison = read(e.comparison), slope = valid ? graphFit(points) : NaN;
      if (!valid || !(slope > 0) || !isFinite(slope) || !positive(comparison)) {
        e['graph-svg'].replaceChildren();
        error(e['graph-out'], 'Use 2–30 pairs: volume, mass. Values must be 0–1,000,000, with a positive volume and mass together in at least one pair. Use a positive comparison density up to 1,000,000,000.'); return;
      }
      function niceMax(v) { var p = Math.pow(10, Math.floor(Math.log10(v))), f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p; }
      var maxX = niceMax(Math.max.apply(null, points.map(function (p) { return p[0]; })));
      var maxY = niceMax(Math.max.apply(null, points.map(function (p) { return p[1]; }).concat([slope * maxX, Math.min(comparison * maxX, slope * maxX * 1.5)])));
      var svg = e['graph-svg']; svg.replaceChildren();
      var left = 110, top = 24, width = 370, height = 300;
      function x(v) { return left + v / maxX * width; }
      function y(m) { return top + height - m / maxY * height; }
      for (var i = 0; i <= 5; i++) {
        var vx = maxX * i / 5, my = maxY * i / 5;
        draw(svg, 'line', { x1: left, y1: y(my), x2: left + width, y2: y(my), class: 'u1-gridline' });
        draw(svg, 'text', { x: left - 10, y: y(my) + 5, 'text-anchor': 'end', class: 'u1-graph-tick' }, Chem.numText(my, 2));
        draw(svg, 'text', { x: x(vx), y: top + height + 24, 'text-anchor': i === 5 ? 'end' : 'middle', class: 'u1-graph-tick' }, Chem.numText(vx, 2));
      }
      draw(svg, 'path', { d: 'M' + left + ' ' + top + 'V' + (top + height) + 'H' + (left + width), class: 'u1-axis' });
      draw(svg, 'text', { x: 280, y: 380, 'text-anchor': 'middle' }, 'Volume (cm³)');
      draw(svg, 'text', { x: 0, y: 0, transform: 'translate(20 175) rotate(-90)', 'text-anchor': 'middle' }, 'Mass (g)');
      draw(svg, 'line', { x1: x(0), y1: y(0), x2: x(maxX), y2: y(slope * maxX), class: 'u1-fit' });
      draw(svg, 'line', { x1: x(0), y1: y(0), x2: x(maxX), y2: y(comparison * maxX), class: 'u1-comparison' });
      points.forEach(function (p) { draw(svg, 'circle', { cx: x(p[0]), cy: y(p[1]), r: 5, class: 'u1-point' }); });
      var errorPct = percentError(7.87, slope);
      var comparisonText = Chem.close(slope, comparison, 1e-10) ? 'Both lines have the same slope and density.' : slope > comparison ? 'Your line is steeper: your material is denser than the comparison.' : 'The comparison line is steeper: the comparison material is denser.';
      result(e['graph-out'], '<p>Slope = Σ(V × m) ÷ Σ(V²)</p><span class="u1-answer">' + fmt(slope) + ' g/cm³</span><p>% error = |7.87 − ' + fmt(slope) + '| g/cm³ ÷ 7.87 g/cm³ × 100 = <strong>' + fmt(errorPct) + '%</strong>.</p><p>' + (errorPct <= 10 ? 'Accurate' : 'Not accurate') + ' by the class ≤ 10% rule. ' + comparisonText + '</p>');
      svg.setAttribute('aria-label', 'Mass (g) versus volume (cm³). Sample slope ' + raw(slope) + ' g/cm³; comparison slope ' + raw(comparison) + ' g/cm³. ' + comparisonText);
    }
    e['graph-form'].addEventListener('submit', function (ev) { ev.preventDefault(); run(); });
    e['graph-reset'].addEventListener('click', function () { e.points.value = initialPoints; e.comparison.value = '1.00'; run(); });
    run();
  }

  function initParticles() {
    var e = elements(['particle-svg', 'particle-description', 'particle-answer', 'particle-check', 'particle-new', 'particle-out']);
    if (!e) return;
    var bag = [], category = 0, particleTypes = [];
    function shuffle(a) {
      for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), tmp = a[i]; a[i] = a[j]; a[j] = tmp; }
      return a;
    }
    function newPicture() {
      if (!bag.length) bag = shuffle([0, 1, 2, 3, 4]);
      category = bag.pop();
      var elemental = Math.random() < 0.5 ? 'A' : 'AA';
      particleTypes = [[elemental], ['AB'], ['A', 'AB'], ['AB', 'AAB'], ['A', 'BB']][category];
      var particles = shuffle([0, 1, 2, 3, 4, 5].map(function (i) { return particleTypes[i % particleTypes.length]; }));
      var svg = e['particle-svg']; svg.replaceChildren();
      draw(svg, 'rect', { x: 8, y: 8, width: 344, height: 254, rx: 16, class: 'u1-particle-box' });
      particles.forEach(function (type, i) {
        var cx = 68 + i % 3 * 110 + Math.random() * 10 - 5, cy = 78 + Math.floor(i / 3) * 112 + Math.random() * 24 - 12;
        var angle = Math.random() * Math.PI * 2;
        type.split('').forEach(function (atom, j) {
          var offset = (j - (type.length - 1) / 2) * 24;
          draw(svg, 'circle', { cx: cx + Math.cos(angle) * offset, cy: cy + Math.sin(angle) * offset, r: 12, class: atom === 'A' ? 'u1-atom-open' : 'u1-atom-filled' });
        });
      });
      var descriptions = { A: 'single open atoms', AA: 'pairs of two open atoms touching', BB: 'pairs of two filled atoms touching', AB: 'pairs of one open and one filled atom touching', AAB: 'groups of two open and one filled atom touching' };
      var description = 'Picture description: ' + particleTypes.map(function (t) { return descriptions[t]; }).join('; and ') + '. Each kind repeats in the box.';
      e['particle-description'].textContent = description;
      svg.setAttribute('aria-label', description);
      e['particle-answer'].value = '';
      result(e['particle-out'], '<p>New picture ready. What types of particles do you see?</p>');
    }
    function check() {
      if (e['particle-answer'].value === '') { error(e['particle-out'], 'Choose a category first.'); return; }
      var ok = Number(e['particle-answer'].value) === category;
      var why = [
        'Every particle is the same and contains only one type of atom. Same-type bonded pairs are still an element.',
        'Every particle is the same, and each has two types of atoms bonded. This is a pure compound.',
        'There are two kinds of particles: single atoms of an element, and particles with two types of atoms bonded.',
        'Both kinds of particles contain different types of atoms bonded. One has one open and one filled atom; the other has two open and one filled atom. They are different compounds.',
        'There are two elements: open single atoms and filled diatomic molecules. No particle bonds different atom types together.'
      ][category];
      result(e['particle-out'], '<p><strong>' + (ok ? '✓ Correct: ' : 'Not yet. The answer is: ') + categories[category] + '.</strong> ' + why + '</p>', !ok);
    }
    e['particle-check'].addEventListener('click', check);
    e['particle-new'].addEventListener('click', newPicture);
    newPicture();
  }

  function initFlow() {
    var e = elements(['substance', 'flow-question', 'flow-yes', 'flow-no', 'flow-reset', 'flow-out', 'node-matter', 'node-mixture', 'node-pure', 'node-homogeneous', 'node-heterogeneous', 'node-compound', 'node-element']);
    if (!e) return;
    var substances = [
      ['Neon gas in a sign', 'element', 'The sample is neon only, one substance, so physical separation cannot split it.', 'Neon contains one type of atom and cannot be chemically decomposed.'],
      ['Table sugar (C₁₂H₂₂O₁₁)', 'compound', 'Pure sugar is one substance, so physical separation cannot split it into different substances.', 'A chemical reaction (like heating it strongly) breaks sugar into simpler substances, so it is a compound.'],
      ['Salt water (salt fully dissolved)', 'homogeneous', 'Water and dissolved salt can be separated physically, for example by evaporating the water.', 'The salt is spread evenly, so every part of the sample looks the same.'],
      ['Air (clean, without dust)', 'homogeneous', 'Air contains several gases that can be physically separated.', 'The gases are uniformly mixed.'],
      ['Soil', 'heterogeneous', 'Soil contains several materials that can be physically separated.', 'Different parts have different compositions.'],
      ['Granite', 'heterogeneous', 'Granite contains different mineral grains.', 'The visible grains have different compositions.'],
      ['Pure carbon dioxide (CO₂)', 'compound', 'All particles are CO₂; it is one substance.', 'CO₂ contains carbon and oxygen chemically bonded and can be chemically decomposed.'],
      ['Pure gold (Au)', 'element', 'Pure gold contains one substance.', 'Gold has one type of atom; a chemical reaction cannot decompose it.'],
      ['Lemonade (filtered, all sugar dissolved)', 'homogeneous', 'Water, sugar and other dissolved substances can be physically separated.', 'The dissolved ingredients are distributed uniformly; there is no pulp.'],
      ['Fruit salad', 'heterogeneous', 'You can physically separate the pieces of fruit.', 'A spoonful of one fruit differs from another spoonful.']
    ];
    substances.forEach(function (s, i) { e.substance.appendChild(Guide.h('option', { value: i, text: s[0] })); });
    var stage = 0, selected = substances[0];
    function mixture() { return selected[1] === 'homogeneous' || selected[1] === 'heterogeneous'; }
    function active(key) { e['node-' + key].classList.add('is-active'); }
    function reset() {
      selected = substances[Number(e.substance.value) || 0]; stage = 0;
      Object.keys(e).forEach(function (k) { if (k.indexOf('node-') === 0) e[k].classList.remove('is-active'); });
      active('matter');
      e['flow-question'].textContent = selected[0] + ': can it be physically separated into different substances?';
      e['flow-yes'].disabled = e['flow-no'].disabled = false;
      result(e['flow-out'], '<p>Start at MATTER. Choose yes or no to light up the path.</p>');
    }
    function answer(yes) {
      if (stage >= 2) return;
      var expected = stage === 0 ? mixture() : mixture() ? selected[1] === 'homogeneous' : selected[1] === 'compound';
      if (yes !== expected) { error(e['flow-out'], 'Try again. ' + selected[stage === 0 ? 2 : 3]); return; }
      if (stage === 0) {
        active(mixture() ? 'mixture' : 'pure'); stage = 1;
        e['flow-question'].textContent = mixture() ? 'Mixture: is the composition uniform?' : 'Pure substance: can it be chemically decomposed?';
        result(e['flow-out'], '<p>✓ ' + selected[2] + '</p>');
      } else {
        active(selected[1]); stage = 2;
        var name = selected[1] === 'homogeneous' || selected[1] === 'heterogeneous' ? selected[1] + ' mixture' : selected[1];
        e['flow-question'].textContent = 'Path complete: ' + name + '.';
        result(e['flow-out'], '<p>✓ <strong>' + esc(selected[0]) + ' → ' + name + '.</strong> ' + selected[3] + '</p>');
        e['flow-yes'].disabled = e['flow-no'].disabled = true;
        e['flow-reset'].focus({ preventScroll: true });
      }
    }
    e['flow-yes'].addEventListener('click', function () { answer(true); });
    e['flow-no'].addEventListener('click', function () { answer(false); });
    e.substance.addEventListener('change', reset); e['flow-reset'].addEventListener('click', reset);
    reset();
  }

  function initMetric() {
    var e = elements(['metric-number', 'base', 'from', 'to', 'ladder', 'metric-next', 'metric-reset', 'metric-out']);
    if (!e) return;
    prefixNames.forEach(function (name, i) {
      ['from', 'to'].forEach(function (key) { e[key].appendChild(Guide.h('option', { value: i, text: name + (prefixes[i] ? ' (' + prefixes[i] + ')' : ' (no prefix)') })); });
    });
    e.from.value = '0'; e.to.value = '3';
    var start = 0, end = 3, current = 0, number = 3.45, history = [];
    function unit(i) { return prefixes[i] + e.base.value; }
    function mark(n) { var s = decimal(n); if (s.indexOf('.') < 0) s += '.'; return esc(s).replace('.', '<mark>.</mark>'); }
    function render() {
      e.ladder.replaceChildren();
      prefixNames.forEach(function (name, i) {
        var li = Guide.h('li', { class: i === current ? 'is-current' : '' }, [Guide.h('strong', { text: unit(i) }), Guide.h('small', { text: name })]);
        if (i === current) li.setAttribute('aria-current', 'step');
        e.ladder.appendChild(li);
      });
      e['metric-next'].disabled = current === end;
      var value = convertMetric(number, start, current);
      var text = '<p class="u1-decimal">' + mark(value) + ' ' + unit(current) + '</p><p class="small">Highlighted dot = decimal position. A final dot marks the position after a whole number; it is not a new measurement digit.</p>';
      if (history.length) text += '<ol>' + history.map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</ol>';
      text += '<p>' + (current === end ? '<strong>Done:</strong> ' + decimal(number) + ' ' + unit(start) + ' = ' + decimal(value) + ' ' + unit(end) + '. Same quantity, different unit.' : 'Next: move toward ' + unit(end) + '. ' + (end > current ? 'Smaller unit → ×10; decimal right.' : 'Larger unit → ÷10; decimal left.')) + '</p>';
      result(e['metric-out'], text);
    }
    function reset() {
      number = read(e['metric-number']); start = Number(e.from.value); end = Number(e.to.value); current = start; history = [];
      if (!isFinite(number) || number < 0 || number > 1e9 || (number > 0 && number < 1e-9)) { error(e['metric-out'], 'Enter zero or a positive number from 0.000000001 to 1,000,000,000.'); e['metric-next'].disabled = true; return; }
      render();
    }
    e['metric-next'].addEventListener('click', function () {
      if (current === end) return;
      var direction = end > current ? 1 : -1, before = current, valueBefore = convertMetric(number, start, before);
      current += direction;
      history.push(decimal(valueBefore) + ' ' + unit(before) + ' → ' + decimal(convertMetric(number, start, current)) + ' ' + unit(current) + ': ' + (direction > 0 ? '×10, decimal one place right.' : '÷10, decimal one place left.'));
      render();
      if (current === end) e['metric-reset'].focus({ preventScroll: true });
    });
    ['base', 'from', 'to'].forEach(function (key) { e[key].addEventListener('change', reset); });
    e['metric-number'].addEventListener('input', reset);
    e['metric-reset'].addEventListener('click', reset);
    reset();
  }

  function initScientific() {
    var e = elements(['sci-form', 'sci-mode', 'sci-input', 'sci-out']);
    if (!e) return;
    function run() {
      var n = read(e['sci-input']);
      if (!isFinite(n) || Math.abs(n) > 1e12 || (n !== 0 && Math.abs(n) < 1e-12)) {
        error(e['sci-out'], 'Enter zero or a number with magnitude from 10^-12 to 10^12. Try 0.00000677 or 6.77E-6.'); return;
      }
      var normalizedNumber = normalized(n), c = normalizedNumber.coefficient, exponent = normalizedNumber.exponent;
      var sci = raw(c) + ' × 10<sup>' + exponent + '</sup>', standard = decimal(n);
      if (n === 0) { result(e['sci-out'], '<p><strong>0 = 0 × 10⁰ = 0E0.</strong> Zero has no first nonzero digit, so the usual 1 ≤ |a| &lt; 10 rule is a special case here.</p>'); return; }
      var toScientific = e['sci-mode'].value === 'toSci', direction = toScientific ? (exponent > 0 ? 'left' : 'right') : (exponent > 0 ? 'right' : 'left');
      var move = exponent === 0 ? 'No decimal move is needed: the magnitude of the coefficient is already from 1 to less than 10.' : 'Move the decimal ' + Math.abs(exponent) + ' place' + (Math.abs(exponent) === 1 ? '' : 's') + ' ' + direction + (toScientific ? ' to make the coefficient. The power of ten compensates for that move.' : ' from the normalized coefficient to make the standard number.');
      result(e['sci-out'], '<span class="u1-answer">' + (toScientific ? sci : esc(standard)) + '</span><p>' + esc(standard) + ' = ' + sci + '</p><p>' + move + '</p><p>Calculator form: <strong>' + raw(c) + 'E' + exponent + '</strong>.</p><p class="small">Values display up to 12 significant digits. Trailing zeros from the input are not preserved.</p>');
    }
    e['sci-form'].addEventListener('submit', function (ev) { ev.preventDefault(); run(); });
    e['sci-mode'].addEventListener('change', run);
    run();
  }

  function initAccuracy() {
    var e = elements(['dartboards', 'accuracy-question', 'accuracy-options', 'accuracy-out', 'accuracy-next']);
    if (!e) return;
    var darts = [
      [[-5, -5], [4, 5], [-5, 5], [5, -4], [0, 0]],
      [[29, -31], [37, -28], [30, -24], [36, -36], [25, -35]],
      [[-35, -27], [35, 27], [-32, 32], [32, -32], [0, 0]],
      [[10, -48], [51, -12], [28, 14], [43, 31], [-9, -29]]
    ];
    darts.forEach(function (points, i) {
      var figure = Guide.h('figure'), svg = svgNode('svg', { viewBox: '0 0 180 180', class: 'u1-svg', role: 'img', 'aria-label': accuracyNames[i] + ': ' + ['tight cluster at center', 'tight cluster away from center', 'spread around center', 'spread away from center'][i] });
      [70, 50, 30, 10].forEach(function (r) { draw(svg, 'circle', { cx: 90, cy: 90, r: r, class: 'u1-target-ring' }); });
      draw(svg, 'circle', { cx: 90, cy: 90, r: 4, class: 'u1-target-center' });
      points.forEach(function (p) { var x = 90 + p[0], y = 90 + p[1]; draw(svg, 'path', { d: 'M' + (x - 4) + ' ' + (y - 4) + 'l8 8m0 -8l-8 8', class: 'u1-dart' }); });
      figure.appendChild(svg); figure.appendChild(Guide.h('figcaption', { text: accuracyNames[i] })); e.dartboards.appendChild(figure);
    });
    var index = 0, buttons = [];
    accuracyNames.forEach(function (name, i) {
      var b = Guide.h('button', { type: 'button', class: 'btn btn-ghost', 'aria-pressed': 'false', text: name });
      b.addEventListener('click', function () {
        buttons.forEach(function (button) { button.setAttribute('aria-pressed', 'false'); }); b.setAttribute('aria-pressed', 'true');
        var set = accuracySets[index], ok = i === set.answer;
        var mean = Number((set.values.reduce(function (a, v) { return a + v; }, 0) / set.values.length).toPrecision(12));
        var range = Math.max.apply(null, set.values) - Math.min.apply(null, set.values);
        result(e['accuracy-out'], '<p><strong>' + (ok ? '✓ Correct. ' : 'Not yet. ') + accuracyNames[set.answer] + '.</strong> ' + set.why + '</p><p>Mean = ' + mean.toFixed(1) + ' mL; range = ' + range.toFixed(1) + ' mL. Error of the mean = ' + fmt(percentError(68.1, mean)) + '%.</p>', !ok);
      });
      buttons.push(b); e['accuracy-options'].appendChild(b);
    });
    function question() {
      e['accuracy-question'].textContent = 'Accepted volume: 68.1 mL. Trial measurements: ' + accuracySets[index].values.map(function (n) { return n.toFixed(1) + ' mL'; }).join(', ') + '.';
      buttons.forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
      result(e['accuracy-out'], '<p>Compare with the accepted value, then compare the trials with one another.</p>');
    }
    e['accuracy-next'].addEventListener('click', function () { index = (index + 1) % accuracySets.length; question(); });
    question();
  }

  function respectStepMotion() {
    // Guide's step reveal requests smooth scrolling. Keep the override local to this
    // unit's step elements so reduced-motion users also get an instant reveal.
    document.querySelectorAll('[data-steps] li').forEach(function (li) {
      if (li.dataset.u1MotionReady || typeof li.scrollIntoView !== 'function') return;
      li.dataset.u1MotionReady = '1';
      var scroll = li.scrollIntoView;
      li.scrollIntoView = function (options) {
        if (options && typeof options === 'object' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          options = { behavior: 'instant', block: options.block || 'start', inline: options.inline || 'nearest' };
        }
        scroll.call(this, options);
      };
    });
  }
  function init() {
    respectStepMotion();
    initDensity(); initColumn(); initGraph(); initParticles(); initFlow(); initMetric(); initScientific(); initAccuracy();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
}());
