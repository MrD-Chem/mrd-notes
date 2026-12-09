/* Unit 2: The Mole — interactive tools. chem.js and guide.js are loaded first.
   1. Molar mass builder   2. Mole Map navigator   3. Mole Gym   4. Percent composition walkthrough
   Plus: fills every .u2-chain-slot[data-chain="Formula|amount|fromUnit|toUnit"] with Guide.chainHTML. */
(function (root) {
  'use strict';
  var Chem = root.Chem;
  if (!Chem) return;

  var AV = Chem.AVOGADRO;
  var SUBS = '₀₁₂₃₄₅₆₇₈₉';
  var BOX_NAME = { particles: 'Particles', mol: 'Moles', g: 'Grams' };
  var ORDER = ['particles', 'mol', 'g'];

  /* ================= pure logic (no DOM) ================= */

  // 'Ca(NO3)2' -> 'Ca(NO₃)₂' (plain text, for <option> and SVG text)
  function toSub(f) {
    return String(f).replace(/(\)|[A-Za-z])(\d+)/g, function (m, a, d) {
      return a + d.split('').map(function (c) { return SUBS[+c]; }).join('');
    });
  }

  // Split a cleaned formula into top-level pieces: elements and (groups).
  function pieces(s) {
    var out = [], i = 0;
    function readNum() {
      var st = i;
      while (i < s.length && s[i] >= '0' && s[i] <= '9') i++;
      return i > st ? parseInt(s.slice(st, i), 10) : 1;
    }
    while (i < s.length) {
      if (s[i] === '(') {
        var depth = 0, st = i;
        do { if (s[i] === '(') depth++; else if (s[i] === ')') depth--; i++; } while (i < s.length && depth > 0);
        var inner = s.slice(st + 1, i - 1);
        var mult = readNum();
        out.push({ paren: true, inner: inner, mult: mult, text: s.slice(st, i) });
      } else {
        var sym = s[i];
        i++;
        if (i < s.length && s[i] >= 'a' && s[i] <= 'z' && Chem.el(sym + s[i])) { sym += s[i]; i++; }
        out.push({ paren: false, sym: sym, mult: readNum() });
      }
    }
    return out;
  }

  // Everything the molar-mass builder and % walkthrough need to explain the atom count.
  function analyze(str) {
    var s = Chem.clean(str);
    Chem.parse(s); // throws a friendly Error if the formula is not valid
    var contrib = {}, order = [], expansions = [];
    function add(sym, n, how) {
      if (!contrib[sym]) { contrib[sym] = []; order.push(sym); }
      contrib[sym].push({ n: n, how: how });
    }
    pieces(s).forEach(function (p) {
      if (!p.paren) { add(p.sym, p.mult, String(p.mult)); return; }
      var ip = Chem.parse(p.inner);
      var parts = ip.order.map(function (sym) {
        var n = ip.counts[sym];
        add(sym, n * p.mult, p.mult > 1 ? n + ' × ' + p.mult : String(n));
        return { sym: sym, inner: n, total: n * p.mult };
      });
      expansions.push({ text: p.text, mult: p.mult, parts: parts });
    });
    var repeats = order.filter(function (sym) { return contrib[sym].length > 1; }).map(function (sym) {
      var t = 0;
      contrib[sym].forEach(function (c) { t += c.n; });
      return { sym: sym, parts: contrib[sym].map(function (c) { return c.n; }), total: t };
    });
    var mm = Chem.molarMass(s);
    return { formula: s, expansions: expansions, repeats: repeats, mm: mm, word: Chem.particleWordFor(s) };
  }

  function conv(formula, amount, from, to) {
    return Chem.stoich({ given: { formula: formula, amount: amount, unit: from }, want: { formula: formula, unit: to } });
  }

  // Boxes visited going from one box to another along Particles · Moles · Grams.
  function route(from, to) {
    var a = ORDER.indexOf(from), b = ORDER.indexOf(to), seq = [];
    var d = a < b ? 1 : -1;
    for (var k = a; ; k += d) { seq.push(ORDER[k]); if (k === b) break; }
    return seq;
  }

  /* ---------- Mole Gym problems ---------- */
  var GYM = [
    ['H2O', 'water'], ['KCl', 'potassium chloride'], ['Na2SO4', 'sodium sulfate'], ['Al2O3', 'aluminum oxide'],
    ['Ca(NO3)2', 'calcium nitrate'], ['H2CO3', 'carbonic acid'], ['NaBr', 'sodium bromide'], ['Fe2O3', 'iron (III) oxide'],
    ['CuSO4', 'copper (II) sulfate'], ['BF3', 'boron trifluoride'], ['CH4', 'methane'], ['C6H12O6', 'glucose'],
    ['Al', 'aluminum'], ['Cu', 'copper'], ['Ag', 'silver'], ['Au', 'gold'], ['He', 'helium'], ['HCl', 'hydrogen chloride'],
    ['C2H6', 'ethane'], ['CuCl2', 'copper (II) chloride'], ['KI', 'potassium iodide'], ['CO2', 'carbon dioxide'],
    ['NH3', 'ammonia'], ['Mg3(PO4)2', 'magnesium phosphate'], ['(NH4)3PO4', 'ammonium phosphate'], ['FeF3', 'iron (III) fluoride']
  ];
  var TYPES = {
    'mol-g': { from: 'mol', to: 'g', label: 'mol → g' },
    'g-mol': { from: 'g', to: 'mol', label: 'g → mol' },
    'mol-p': { from: 'mol', to: 'particles', label: 'mol → particles' },
    'p-mol': { from: 'particles', to: 'mol', label: 'particles → mol' },
    'p-g': { from: 'particles', to: 'g', label: 'particles → g · 2 steps' },
    'g-p': { from: 'g', to: 'particles', label: 'g → particles · 2 steps' }
  };
  var TYPE_KEYS = Object.keys(TYPES);

  function pick(arr, rnd) { return arr[Math.floor(rnd() * arr.length)]; }
  function amountFor(unit, rnd) {
    if (unit === 'g') return Chem.round(1 + rnd() * 249, 3);
    if (unit === 'mol') return Chem.round(0.1 + rnd() * 9.8, 3);
    var mant = Math.round((1 + rnd() * 8.99) * 100) / 100;
    var exp = 21 + Math.floor(rnd() * 5);
    return parseFloat(mant.toFixed(2) + 'e' + exp);
  }

  function makeProblem(type, rnd) {
    rnd = rnd || Math.random;
    if (!TYPES[type]) type = pick(TYPE_KEYS, rnd);
    var t = TYPES[type];
    var c = pick(GYM, rnd);
    var f = c[0], name = c[1];
    var amt = amountFor(t.from, rnd);
    var r = conv(f, amt, t.from, t.to);
    var word = Chem.particleWordFor(f);
    var mm = Chem.molarMass(f).total;
    return { type: type, formula: f, name: name, amount: amt, from: t.from, to: t.to, result: r, answer: r.answer, word: word, mm: mm };
  }

  // Wrong answers that come from flipping a factor or using the wrong factor.
  function diagnose(p, value) {
    if (!isFinite(value)) return '';
    var facs = p.result.factors.map(function (fa) { return fa.top.value / fa.bottom.value; });
    var n = facs.length;
    for (var mask = 1; mask < (1 << n); mask++) {
      var v = p.amount;
      for (var k = 0; k < n; k++) v = (mask & (1 << k)) ? v / facs[k] : v * facs[k];
      if (Chem.close(value, v, 0.02)) return 'It looks like you multiplied where you should divide (or the other way around). Check that the units cancel.';
    }
    if (n === 1 && (p.from === 'g' || p.to === 'g')) {
      if (Chem.close(value, p.amount * AV, 0.02) || Chem.close(value, p.amount / AV, 0.02)) return 'You used 6.02 × 10²³, but grams ⇄ moles uses the molar mass.';
    }
    if (n === 1 && (p.from === 'particles' || p.to === 'particles')) {
      if (Chem.close(value, p.amount * p.mm, 0.02) || Chem.close(value, p.amount / p.mm, 0.02)) return 'You used the molar mass, but particles ⇄ moles uses 6.02 × 10²³.';
    }
    return '';
  }

  function hintFor(p) {
    var mmTxt = p.mm.toFixed(2) + ' g/mol';
    var F = toSub(p.formula);
    switch (p.type) {
      case 'mol-g': return 'Moles → grams is one step: multiply by the molar mass of ' + F + ' (' + mmTxt + ').';
      case 'g-mol': return 'Grams → moles is one step: divide by the molar mass of ' + F + ' (' + mmTxt + '). Grams go on the bottom.';
      case 'mol-p': return 'Moles → ' + p.word + ' is one step: multiply by 6.02 × 10²³.';
      case 'p-mol': return p.word.charAt(0).toUpperCase() + p.word.slice(1) + ' → moles is one step: divide by 6.02 × 10²³.';
      case 'p-g': return 'Two steps: divide by 6.02 × 10²³ to get moles, then multiply by the molar mass (' + mmTxt + ').';
      case 'g-p': return 'Two steps: divide by the molar mass (' + mmTxt + ') to get moles, then multiply by 6.02 × 10²³.';
    }
    return '';
  }

  var U2 = { toSub: toSub, pieces: pieces, analyze: analyze, conv: conv, route: route, makeProblem: makeProblem, diagnose: diagnose, hintFor: hintFor, GYM: GYM, TYPES: TYPES };
  root.U2 = U2;

  /* ================= DOM ================= */
  if (typeof document === 'undefined') return;
  var Guide = root.Guide;
  if (!Guide) return;

  function $(id) { return document.getElementById(id); }
  function esc(s) { return Chem.esc(s); }
  function fH(f) { return Chem.formulaHTML(f); }
  function setPressed(group, btn) {
    Array.prototype.forEach.call(group.querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
  }
  var reduceMotion = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------- static chains in How-to and Practice ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('.u2-chain-slot[data-chain]'), function (el) {
    try {
      var p = el.getAttribute('data-chain').split('|');
      el.innerHTML = Guide.chainHTML(conv(p[0], parseFloat(p[1]), p[2], p[3]), { sig: 3 });
    } catch (e) { /* keep the plain-text fallback */ }
  });

  /* ---------- explain-the-count HTML (shared by tools 1 and 4) ---------- */
  function countHTML(a) {
    var html = '';
    if (a.expansions.length) {
      html += '<ul class="u2-expand-list">';
      a.expansions.forEach(function (x) {
        html += '<li><span class="u2-mono">' + fH(x.text) + '</span> → ' + x.parts.map(function (pt) {
          return '<strong>' + esc(pt.sym) + '</strong>: ' + (x.mult > 1 ? pt.inner + ' × ' + x.mult + ' = ' + pt.total : pt.total);
        }).join(', ') + (x.mult > 1 ? ' <span class="muted small">(the ' + x.mult + ' after the ) multiplies everything inside)</span>' : '') + '</li>';
      });
      html += '</ul>';
    }
    if (a.repeats.length) {
      html += '<ul class="u2-expand-list">';
      a.repeats.forEach(function (r) {
        html += '<li><strong>' + esc(r.sym) + '</strong> shows up more than once: ' + r.parts.join(' + ') + ' = ' + r.total + '</li>';
      });
      html += '</ul>';
    }
    html += '<ul class="u2-count-chips">' + a.mm.rows.map(function (r) {
      return '<li><strong>' + esc(r.sym) + '</strong> ' + r.count + '</li>';
    }).join('') + '</ul>';
    return html;
  }

  function stackHTML(a) {
    var html = '<div class="u2-stack">';
    a.mm.rows.forEach(function (r, i) {
      html += '<p>' + (i ? '+ ' : '') + '(' + r.count + ' atom' + (r.count === 1 ? '' : 's') + ' × ' + r.mass.toFixed(2) + ' g/mol ' + esc(r.sym) + ') = ' + r.subtotal.toFixed(2) + ' g/mol</p>';
    });
    html += '<p class="u2-stack-total">= ' + a.mm.total.toFixed(2) + ' g/mol ' + fH(a.formula) + '</p></div>';
    return html;
  }

  /* ================= 1. Molar mass builder ================= */
  (function () {
    var input = $('mm-input'), go = $('mm-go'), out = $('mm-out'), chips = $('mm-chips');
    if (!input || !go || !out) return;
    var rows = [], shown = 0, a = null, nextBtn, allBtn, countEl, foot, sumLine;

    function renderRows() {
      rows.forEach(function (tr, i) { tr.hidden = i >= shown; tr.classList.toggle('is-new', i === shown - 1 && !reduceMotion); });
      var done = shown >= rows.length;
      foot.hidden = !done;
      sumLine.hidden = !done;
      nextBtn.hidden = done;
      allBtn.hidden = done;
      countEl.textContent = done ? 'Molar mass of ' + toSub(a.formula) + ' = ' + a.mm.total.toFixed(2) + ' g/mol' : 'Row ' + shown + ' of ' + rows.length;
    }

    function build() {
      try { a = analyze(input.value); } catch (e) {
        out.innerHTML = '<p class="tool-error" role="alert">' + esc(e.message) + '</p>';
        return;
      }
      var word = a.word;
      var html = '<p class="u2-big-f">' + fH(a.formula) + ' <span class="muted small">· particles are ' + esc(word) + '</span></p>';
      html += '<div class="u2-tool-step"><p class="u2-tool-step-h"><span>1</span> Count the atoms</p>' + countHTML(a) + '</div>';
      html += '<div class="u2-tool-step"><p class="u2-tool-step-h"><span>2</span> Multiply atoms × atomic mass, row by row</p>';
      html += '<div class="table-scroll"><table class="sg-table u2-mm-table"><thead><tr><th scope="col">Element</th><th scope="col">Atoms × atomic mass</th><th scope="col">Subtotal</th></tr></thead><tbody>';
      a.mm.rows.forEach(function (r) {
        html += '<tr><td><strong>' + esc(r.sym) + '</strong> <span class="muted small">' + esc(r.name) + '</span></td><td>' + r.count + ' atom' + (r.count === 1 ? '' : 's') + ' × ' + r.mass.toFixed(2) + ' g/mol</td><td>' + r.subtotal.toFixed(2) + ' g/mol</td></tr>';
      });
      html += '</tbody><tfoot><tr><td colspan="2">Molar mass of ' + fH(a.formula) + '</td><td>' + a.mm.total.toFixed(2) + ' g/mol</td></tr></tfoot></table></div>';
      html += '<p class="u2-sum-line">' + a.mm.rows.map(function (r) { return r.subtotal.toFixed(2); }).join(' + ') + ' = <strong>' + a.mm.total.toFixed(2) + ' g/mol ' + fH(a.formula) + '</strong></p>';
      html += '<div class="step-controls"><button type="button" class="btn btn-primary btn-sm u2-mm-next">Next row</button><button type="button" class="btn btn-ghost btn-sm u2-mm-all">Show all</button><span class="step-count" aria-live="polite"></span></div></div>';
      out.innerHTML = html;
      rows = Array.prototype.slice.call(out.querySelectorAll('tbody tr'));
      foot = out.querySelector('tfoot');
      sumLine = out.querySelector('.u2-sum-line');
      nextBtn = out.querySelector('.u2-mm-next');
      allBtn = out.querySelector('.u2-mm-all');
      countEl = out.querySelector('.step-count');
      shown = 1;
      function doneFocus() { countEl.setAttribute('tabindex', '-1'); countEl.focus(); }
      nextBtn.addEventListener('click', function () { shown = Math.min(rows.length, shown + 1); renderRows(); if (shown >= rows.length) doneFocus(); });
      allBtn.addEventListener('click', function () { shown = rows.length; renderRows(); doneFocus(); });
      renderRows();
    }

    go.addEventListener('click', build);
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); build(); } });
    if (chips) chips.addEventListener('click', function (e) {
      var b = e.target.closest('[data-f-chip]');
      if (!b) return;
      input.value = b.getAttribute('data-f-chip');
      build();
    });
    build();
  }());

  /* ================= 2. Mole Map navigator ================= */
  (function () {
    var sel = $('nav-sub'), amt = $('nav-amt'), fromG = $('nav-from'), toG = $('nav-to'), svg = $('nav-svg');
    var out = $('nav-out'), why = $('nav-why'), pathText = $('nav-path-text');
    var nextB = $('nav-next'), allB = $('nav-all'), resetB = $('nav-reset');
    if (!sel || !amt || !fromG || !toG || !svg || !out || !why || !pathText || !nextB || !allB || !resetB) return;

    var SUBST = [
      ['NaCl', 'sodium chloride'], ['H2O', 'water'], ['CO2', 'carbon dioxide'], ['CH4', 'methane'], ['C6H12O6', 'glucose'],
      ['NH3', 'ammonia'], ['Al', 'aluminum'], ['Au', 'gold'], ['He', 'helium'], ['CuSO4', 'copper (II) sulfate'],
      ['Ca(NO3)2', 'calcium nitrate'], ['Fe2O3', 'iron (III) oxide'], ['KI', 'potassium iodide'], ['(NH4)3PO4', 'ammonium phosphate']
    ];
    SUBST.forEach(function (s) {
      var o = document.createElement('option');
      o.value = s[0];
      o.textContent = toSub(s[0]) + ' (' + s[1] + ')';
      sel.appendChild(o);
    });
    var DEFAULTS = { g: '50.0', mol: '2.50', particles: '3.01e23' };
    var from = 'g', to = 'particles', step = 0, r = null, seq = [], touched = false;

    var nodes = {}, edges = {}, labs = {};
    Array.prototype.forEach.call(svg.querySelectorAll('[data-node]'), function (n) { nodes[n.getAttribute('data-node')] = n; });
    Array.prototype.forEach.call(svg.querySelectorAll('[data-edge]'), function (n) { edges[n.getAttribute('data-edge')] = n; });
    Array.prototype.forEach.call(svg.querySelectorAll('[data-lab]'), function (n) { labs[n.getAttribute('data-lab')] = n; });
    var pword = $('nav-pword'), labMG = $('nav-lab-mg'), labGM = $('nav-lab-gm');

    function paint() {
      Object.keys(nodes).forEach(function (k) {
        var i = seq.indexOf(k);
        nodes[k].classList.toggle('is-start', !!r && k === from);
        nodes[k].classList.toggle('is-end', !!r && k === to);
        nodes[k].classList.toggle('is-via', !!r && i > 0 && k !== to);
        nodes[k].classList.toggle('is-reached', !!r && i >= 0 && i <= step);
      });
      Object.keys(edges).forEach(function (k) {
        var parts = k.split('-'), i = seq.indexOf(parts[0]);
        var inPath = !!r && i >= 0 && seq[i + 1] === parts[1];
        var done = inPath && i < step;
        edges[k].classList.toggle('is-path', inPath && !done);
        edges[k].classList.toggle('is-on', done);
        edges[k].setAttribute('marker-end', done ? 'url(#u2-nav-head-on)' : 'url(#u2-nav-head)');
        if (labs[k]) { labs[k].classList.toggle('is-path', inPath); labs[k].classList.toggle('is-on', done); }
      });
    }

    function render() {
      if (!r) { paint(); return; }
      var n = r.factors.length;
      out.innerHTML = Guide.chainHTML(r, { sig: 3, upto: step });
      var w;
      if (step === 0) w = '<strong>Start:</strong> write what you are given, ' + Chem.numHTML(r.start.value, 3) + ' ' + esc(r.start.unit) + ' ' + fH(r.start.formula) + '. Press <em>Next step</em> to add a conversion factor.';
      else {
        var fa = r.factors[step - 1];
        w = '<strong>Step ' + step + ' of ' + n + ' (' + fa.letter + '):</strong> ' + esc(fa.why) + ' Cross out <strong>' + esc(fa.bottom.unit) + '</strong>: it is on the top and on the bottom, so it cancels.';
        if (step === n) w += '<br><strong>Answer: ' + Chem.numHTML(r.answer, 3) + ' ' + esc(r.answerUnit) + ' ' + fH(r.start.formula) + '</strong>';
      }
      why.innerHTML = w;
      nextB.disabled = step >= n;
      allB.disabled = step >= n;
      resetB.disabled = step === 0;
      paint();
    }

    function rebuild() {
      var f = sel.value;
      var word = Chem.particleWordFor(f);
      var mm = Chem.molarMass(f).total;
      if (pword) pword.textContent = word;
      if (labMG) labMG.textContent = '× ' + mm.toFixed(2) + ' g/mol';
      if (labGM) labGM.textContent = '÷ ' + mm.toFixed(2) + ' g/mol';
      step = 0;
      r = null;
      seq = [];
      var a = Chem.readNumber(amt.value);
      if (from === to) {
        out.innerHTML = '<p class="tool-error">Start and end are the same box. Pick a different end.</p>';
        why.textContent = '';
        pathText.textContent = 'Pick two different boxes.';
        nextB.disabled = allB.disabled = resetB.disabled = true;
        paint();
        return;
      }
      if (!(a > 0)) {
        out.innerHTML = '<p class="tool-error">Type a positive number, like 50.0 or 3.01e23.</p>';
        why.textContent = '';
        nextB.disabled = allB.disabled = resetB.disabled = true;
        paint();
        return;
      }
      r = conv(f, a, from, to);
      seq = route(from, to);
      var nSteps = seq.length - 1;
      pathText.textContent = 'Path: ' + seq.map(function (k) { return BOX_NAME[k]; }).join(' → ') + ' (' + nSteps + ' step' + (nSteps > 1 ? 's' : '') + '). ' +
        toSub(f) + ' is counted in ' + word + '. Molar mass ' + mm.toFixed(2) + ' g/mol.' + (nSteps > 1 ? ' Moles are the middle stop.' : '');
      render();
    }

    function segClick(group, isFrom) {
      group.addEventListener('click', function (e) {
        var b = e.target.closest('button[data-box]');
        if (!b) return;
        setPressed(group, b);
        if (isFrom) {
          from = b.getAttribute('data-box');
          if (!touched) amt.value = DEFAULTS[from];
        } else to = b.getAttribute('data-box');
        rebuild();
      });
    }
    segClick(fromG, true);
    segClick(toG, false);
    sel.addEventListener('change', rebuild);
    amt.addEventListener('input', function () { touched = amt.value.trim() !== ''; });
    amt.addEventListener('change', rebuild);
    amt.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); rebuild(); } });
    nextB.addEventListener('click', function () { if (r && step < r.factors.length) { step++; render(); if (step >= r.factors.length) resetB.focus(); } });
    allB.addEventListener('click', function () { if (r) { step = r.factors.length; render(); resetB.focus(); } });
    resetB.addEventListener('click', function () { step = 0; render(); nextB.focus(); });
    rebuild();
  }());

  /* ================= 3. Mole Gym ================= */
  (function () {
    var typesG = $('gym-types'), qEl = $('gym-q'), tagEl = $('gym-tag'), form = $('gym-form'), input = $('gym-input');
    var unitEl = $('gym-unit'), msg = $('gym-msg'), showB = $('gym-show'), nextB = $('gym-next'), stepsEl = $('gym-steps');
    var streakEl = $('gym-streak'), bestEl = $('gym-best');
    if (!typesG || !qEl || !form || !input || !unitEl || !msg || !nextB || !stepsEl) return;

    var type = 'mix', p = null, tries = 0, solved = false, helped = false;
    var streak = 0, best = Guide.store.get('u2-gym-best', 0) || 0;

    function score() {
      if (streakEl) streakEl.textContent = 'Streak: ' + streak;
      if (bestEl) bestEl.textContent = 'Best streak on this device: ' + best + '. A streak counts problems you get right on the first try without "Show steps".';
    }

    function question(pr) {
      var a = Chem.numHTML(pr.amount, 3), F = fH(pr.formula), nm = esc(pr.name);
      switch (pr.type) {
        case 'mol-g': return 'How many grams are there in ' + a + ' moles of ' + nm + ' (' + F + ')?';
        case 'g-mol': return 'How many moles are in a sample of ' + nm + ' (' + F + ') that has a mass of ' + a + ' g?';
        case 'mol-p': return 'How many ' + esc(pr.word) + ' are in ' + a + ' moles of ' + nm + ' (' + F + ')?';
        case 'p-mol': return 'How many moles are in ' + a + ' ' + esc(pr.word) + ' of ' + nm + ' (' + F + ')?';
        case 'p-g': return 'What is the mass in grams of ' + a + ' ' + esc(pr.word) + ' of ' + nm + ' (' + F + ')?';
        case 'g-p': return 'How many ' + esc(pr.word) + ' would there be in ' + a + ' g of ' + nm + ' (' + F + ')?';
      }
      return '';
    }

    function newProblem() {
      var last = p;
      for (var k = 0; k < 5; k++) { p = makeProblem(type); if (!last || p.formula !== last.formula) break; }
      tries = 0; solved = false; helped = false;
      if (tagEl) tagEl.textContent = TYPES[p.type].label;
      qEl.innerHTML = question(p);
      unitEl.textContent = p.to === 'particles' ? p.word : p.to;
      input.value = '';
      input.classList.remove('is-good', 'is-bad');
      input.removeAttribute('aria-invalid');
      input.setAttribute('inputmode', p.to === 'particles' ? 'text' : 'decimal');
      msg.className = 'msg';
      msg.textContent = '';
      stepsEl.innerHTML = '';
      if (showB) showB.textContent = 'Show steps';
    }

    function stepsHTML() {
      var html = Guide.chainHTML(p.result, { sig: 3 });
      html += '<ol class="u2-why-list">' + p.result.factors.map(function (fa) {
        return '<li><strong>' + fa.letter + ':</strong> ' + esc(fa.why) + '</li>';
      }).join('') + '</ol>';
      return html;
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!p) return;
      var v = Chem.readNumber(input.value);
      if (!String(input.value).trim()) { msg.className = 'msg info'; msg.textContent = 'Type an answer first.'; return; }
      if (isNaN(v)) { msg.className = 'msg info'; msg.textContent = 'Type a number, like 45.2 or 1.99e23 or 1.99 x 10^23.'; return; }
      var ok = Chem.close(v, p.answer, 0.02);
      tries++;
      input.classList.toggle('is-good', ok);
      input.classList.toggle('is-bad', !ok);
      input.setAttribute('aria-invalid', ok ? 'false' : 'true');
      if (ok) {
        msg.className = 'msg good';
        msg.innerHTML = '✓ Correct! ' + Chem.numHTML(p.answer, 3) + ' ' + esc(p.result.answerUnit) + ' ' + fH(p.formula) + '.';
        if (!solved) {
          solved = true;
          if (tries === 1 && !helped) {
            streak++;
            if (streak > best) { best = streak; Guide.store.set('u2-gym-best', best); }
          }
          score();
        }
      } else {
        if (tries === 1) { streak = 0; score(); }
        var d = diagnose(p, v);
        msg.className = 'msg bad';
        msg.textContent = '✗ Not yet. ' + (d ? d + ' ' : '') + 'Hint: ' + hintFor(p);
      }
    });

    if (showB) showB.addEventListener('click', function () {
      if (!p) return;
      if (stepsEl.innerHTML) { stepsEl.innerHTML = ''; showB.textContent = 'Show steps'; return; }
      if (!solved) { helped = true; }
      stepsEl.innerHTML = stepsHTML();
      showB.textContent = 'Hide steps';
    });
    nextB.addEventListener('click', function () { newProblem(); input.focus(); });
    typesG.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-type]');
      if (!b) return;
      setPressed(typesG, b);
      type = b.getAttribute('data-type');
      newProblem();
    });
    score();
    newProblem();
  }());

  /* ================= 4. Percent composition walkthrough ================= */
  (function () {
    var input = $('pc-input'), go = $('pc-go'), chips = $('pc-chips'), stepsEl = $('pc-steps');
    var pie = $('pc-pie'), slicesG = $('pc-slices'), center = $('pc-center'), legend = $('pc-legend');
    var nextB = $('pc-next'), allB = $('pc-all'), resetB = $('pc-reset'), countEl = $('pc-count');
    if (!input || !go || !stepsEl || !slicesG || !nextB || !allB || !resetB) return;
    var SVGNS = 'http://www.w3.org/2000/svg';
    var a = null, pc = null, step = 0, blocks = [], slices = [];

    function setCenter(text) {
      if (!center) return;
      center.textContent = text;
      center.classList.toggle('is-long', text.length > 8);
    }

    function fillPie(on) {
      var cum = 0;
      slices.forEach(function (c, i) {
        var pct = i === slices.length - 1 ? Math.max(0, 100 - cum) : pc.rows[i].percent;
        if (on) {
          c.setAttribute('stroke-dasharray', pct + ' ' + (100 - pct));
        } else c.setAttribute('stroke-dasharray', '0 100');
        c.setAttribute('stroke-dashoffset', String(25 - cum));
        cum += pc.rows[i].percent;
      });
      if (legend) legend.hidden = !on;
      if (pie) pie.setAttribute('aria-label', on
        ? 'Pie chart of ' + toSub(a.formula) + ' by mass: ' + pc.rows.map(function (r) { return r.sym + ' ' + r.percent.toFixed(2) + '%'; }).join(', ') + '.'
        : 'Pie chart of percent composition. It fills in at step 3.');
    }

    function render() {
      blocks.forEach(function (b, i) { b.hidden = i >= step; b.classList.toggle('is-new', i === step - 1 && !reduceMotion); });
      var done = step >= blocks.length;
      nextB.disabled = done;
      allB.disabled = done;
      resetB.disabled = step <= 1;
      if (countEl) countEl.textContent = 'Step ' + step + ' of ' + blocks.length;
      fillPie(step >= 3);
      setCenter(step >= 4 ? '100%' : toSub(a.formula));
    }

    function build() {
      try { a = analyze(input.value); } catch (e) {
        stepsEl.innerHTML = '<p class="tool-error">' + esc(e.message) + '</p>';
        slicesG.innerHTML = '';
        slices = [];
        if (legend) legend.innerHTML = '';
        setCenter('');
        nextB.disabled = allB.disabled = resetB.disabled = true;
        if (countEl) countEl.textContent = '';
        return;
      }
      pc = Chem.percentComposition(a.formula);
      var total = 0;
      pc.rows.forEach(function (r) { total += r.percent; });
      total = Math.round(total * 100) / 100;
      var F = fH(a.formula);
      var html = '';
      html += '<div class="u2-pc-block"><p class="u2-tool-step-h"><span>1</span> Count the atoms</p>' + countHTML(a) + '</div>';
      html += '<div class="u2-pc-block"><p class="u2-tool-step-h"><span>2</span> Find the molar mass</p>' + stackHTML(a) + '</div>';
      html += '<div class="u2-pc-block"><p class="u2-tool-step-h"><span>3</span> Find the % of each element</p><ul class="u2-pct-lines">' + pc.rows.map(function (r, i) {
        return '<li><i class="u2-dot u2-c' + (i % 6 + 1) + '" aria-hidden="true"></i>% ' + esc(r.sym) + ' = <span class="frac"><span>' + r.subtotal.toFixed(2) + ' g ' + esc(r.sym) + '</span><span>' + pc.total.toFixed(2) + ' g ' + F + '</span></span> × 100 = <strong>' + r.percent.toFixed(2) + '%</strong></li>';
      }).join('') + '</ul></div>';
      var off = Math.abs(total - 100) > 0.001;
      html += '<div class="u2-pc-block"><p class="u2-tool-step-h"><span>4</span> Check: the total must be 100%</p><p class="u2-sum-line">' +
        pc.rows.map(function (r) { return r.percent.toFixed(2) + '%'; }).join(' + ') + ' = <strong>' + total.toFixed(2) + '%</strong> ✓</p>' +
        (off ? '<p class="small muted">The tiny difference from 100% is just rounding. That is OK.</p>' : '<p class="small muted">It adds to exactly 100%. Your work checks out.</p>') + '</div>';
      stepsEl.innerHTML = html;
      blocks = Array.prototype.slice.call(stepsEl.querySelectorAll('.u2-pc-block'));

      slicesG.innerHTML = '';
      slices = pc.rows.map(function (r, i) {
        var c = document.createElementNS(SVGNS, 'circle');
        c.setAttribute('class', 'u2-slice u2-c' + (i % 6 + 1) + (reduceMotion ? '' : ' u2-anim'));
        c.setAttribute('cx', '21'); c.setAttribute('cy', '21'); c.setAttribute('r', '15.9155');
        c.setAttribute('stroke-dasharray', '0 100');
        slicesG.appendChild(c);
        return c;
      });
      if (legend) {
        legend.innerHTML = pc.rows.map(function (r, i) {
          return '<li><i class="u2-c' + (i % 6 + 1) + '"></i>' + esc(r.sym) + ' ' + r.percent.toFixed(2) + '%</li>';
        }).join('');
      }
      step = 1;
      render();
    }

    nextB.addEventListener('click', function () { if (step < blocks.length) { step++; render(); if (step >= blocks.length) resetB.focus(); } });
    allB.addEventListener('click', function () { step = blocks.length; render(); resetB.focus(); });
    resetB.addEventListener('click', function () { step = 1; render(); nextB.focus(); });
    go.addEventListener('click', build);
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); build(); } });
    if (chips) chips.addEventListener('click', function (e) {
      var b = e.target.closest('[data-f-chip]');
      if (!b) return;
      input.value = b.getAttribute('data-f-chip');
      build();
    });
    build();
  }());
}(typeof window !== 'undefined' ? window : this));
