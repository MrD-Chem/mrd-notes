/* Unit 3: Chemical Reactions 1 — shared helpers (window.U3) and tools 1–3:
   atom counter, balancing lab, mole ratio builder, plus the practice coefficient checks and particle pictures.
   unit-map.js (Mole Map) and unit-lr.js (limiting reactant + percent yield) are loaded after this file and use window.U3.
   chem.js and guide.js are loaded first. The pure helpers at the top also run without a DOM (for testing with osascript). */
(function (root) {
  'use strict';
  var Chem = root.Chem;
  if (!Chem) return;
  var esc = Chem.esc, fHTML = Chem.formulaHTML;

  /* ================= pure helpers ================= */

  function gcd(a, b) { return Chem.gcd(a, b); }
  function lcm(a, b) { return a / gcd(a, b) * b; }
  function num(x, sig) { return Chem.numHTML(x, sig || 3); }

  // "Ca(NO3)2" -> "Ca(NO₃)₂" for places that can't hold HTML (<option>, aria-label)
  var SUBS = '₀₁₂₃₄₅₆₇₈₉';
  function subText(str) {
    return String(str).replace(/([A-Za-z)])(\d+)/g, function (m, a, d) {
      return a + d.split('').map(function (c) { return SUBS[+c]; }).join('');
    });
  }
  function eqText(prep, coefs) {
    coefs = coefs || prep.coefs;
    function t(s, i) { return (coefs[i] > 1 ? coefs[i] + ' ' : '') + subText(s.formula); }
    var r = [], p = [];
    prep.species.forEach(function (s, i) { (s.side === 'r' ? r : p).push(t(s, i)); });
    return r.join(' + ') + ' → ' + p.join(' + ');
  }

  /* Conversion chain. Same markup and classes as Guide.chainHTML, but a molar mass always shows 2 decimals
     (Guide shows 32.00 g O2 as "32"). result = Chem.stoich(...). opts: {sig, upto, letters} */
  function qty(q, cls) {
    var v;
    if (typeof q.value !== 'number') v = esc(q.value);
    else if (q.value === Chem.AVOGADRO) v = Chem.numHTML(q.value, 3);
    else if (q.unit === 'g') v = q.value.toFixed(2);
    else if (Number.isInteger(q.value) && q.value < 1e6) v = String(q.value);
    else v = q.value.toFixed(2);
    return v + ' <span class="' + (cls || '') + '">' + esc(q.unit) + ' ' + fHTML(q.formula) + '</span>';
  }
  function chainHTML(result, opts) {
    opts = opts || {};
    var sig = opts.sig || 3;
    var upto = opts.upto == null ? result.factors.length : opts.upto;
    var f = result.factors.slice(0, upto);
    function key(q) { return q.unit + '|' + Chem.clean(q.formula); }
    var startCancel = f.length && key(result.start) === key(f[0].bottom);
    var html = '<div class="chain" role="group" aria-label="Conversion chain">';
    html += '<span class="chain-start">' + num(result.start.value, sig) + ' <span class="' + (startCancel ? 'cancel' : '') + '">' + esc(result.start.unit) + ' ' + fHTML(result.start.formula) + '</span></span>';
    f.forEach(function (fa, i) {
      var topCancel = i + 1 < f.length && key(fa.top) === key(f[i + 1].bottom);
      var botCancel = i === 0 ? startCancel : key(f[i - 1].top) === key(fa.bottom);
      html += '<span class="chain-op" aria-hidden="true">×</span><span class="chain-factor">' +
        (opts.letters === false || !fa.letter ? '' : '<span class="chain-letter" title="Mole Map step ' + fa.letter + '">' + fa.letter + '</span>') +
        '<span class="frac"><span>' + qty(fa.top, topCancel ? 'cancel' : '') + '</span><span>' + qty(fa.bottom, botCancel ? 'cancel' : '') + '</span></span></span>';
    });
    if (upto >= result.factors.length) {
      var lastF = result.factors.length ? result.factors[result.factors.length - 1].top.formula : result.start.formula;
      html += '<span class="chain-op" aria-hidden="true">=</span><span class="chain-answer">' + num(result.answer, sig) + ' ' + esc(result.answerUnit) + ' ' + fHTML(lastF) + '</span>';
    }
    return html + '</div>';
  }

  /* ---------- equations ---------- */
  // Balanced equations used by the mole ratio, Mole Map, limiting reactant and percent yield tools.
  var EQUATIONS = [
    'N2 + 3 H2 -> 2 NH3',
    '2 H2 + O2 -> 2 H2O',
    '2 C4H10 + 13 O2 -> 8 CO2 + 10 H2O',
    'C3H8 + 5 O2 -> 3 CO2 + 4 H2O',
    '2 NaClO3 -> 2 NaCl + 3 O2',
    '3 Zn + 2 AlCl3 -> 3 ZnCl2 + 2 Al',
    '2 Al + 3 ZnCl2 -> 2 AlCl3 + 3 Zn',
    '2 KI + Br2 -> 2 KBr + I2',
    '4 Na + O2 -> 2 Na2O',
    'Mg + 2 HCl -> MgCl2 + H2',
    '2 Al + Fe2O3 -> Al2O3 + 2 Fe',
    'Cu + 2 AgNO3 -> Cu(NO3)2 + 2 Ag',
    'CO + 2 H2 -> CH3OH',
    '2 N2 + O2 -> 2 N2O',
    'CaCl2 + Na2CO3 -> CaCO3 + 2 NaCl',
    'LiOH + KCl -> LiCl + KOH',
    '2 NaOH + H2SO4 -> Na2SO4 + 2 H2O',
    'CaC2 + 2 H2O -> C2H2 + Ca(OH)2',
    'K3PO4 + Al(NO3)3 -> 3 KNO3 + AlPO4'
  ];

  // Parse an equation. If the coefficients typed don't balance it, Chem.balance does. Throws a friendly Error.
  function prepEquation(str) {
    var eq = Chem.parseEquation(str);
    var nR = eq.reactants.length;
    var sp = eq.reactants.concat(eq.products);
    var coefs = sp.map(function (s) { return s.coef; });
    var auto = false;
    if (!Chem.atomTally(eq, coefs).balanced) {
      var b = Chem.balance(eq);
      if (!b) throw new Error('This equation can\'t be balanced. Check each formula.');
      coefs = b; auto = true;
    }
    var species = sp.map(function (s, i) { return { formula: s.formula, coef: coefs[i], side: i < nR ? 'r' : 'p', index: i, counts: s.counts }; });
    return { eq: eq, nR: nR, species: species, coefs: coefs, auto: auto, text: str };
  }

  /* ---------- atom counting with the 3 rules ---------- */
  // Returns {coef, tokens (for display), rows:[{sym, parts:[{sub, paren}], total}], rules:{sub, coef, paren}}
  function atomBreakdown(term) {
    var s = Chem.clean(term);
    var m = /^(\d+)(.*)$/.exec(s);
    var coef = 1, f = s;
    if (m && m[2]) { coef = parseInt(m[1], 10); f = m[2]; }
    Chem.parse(f); // throws a friendly error for bad formulas
    var i = 0, order = [], occ = {};
    function readNum() { var st = i; while (i < f.length && /[0-9]/.test(f[i])) i++; return i > st ? parseInt(f.slice(st, i), 10) : null; }
    function group(mult) {
      var toks = [];
      while (i < f.length && f[i] !== ')') {
        if (f[i] === '(') {
          i++;
          // peek the multiplier after the matching ")"
          var depth = 1, j = i;
          while (j < f.length && depth) { if (f[j] === '(') depth++; else if (f[j] === ')') depth--; j++; }
          var k = j, st = j; while (k < f.length && /[0-9]/.test(f[k])) k++;
          var pm = k > st ? parseInt(f.slice(st, k), 10) : 1;
          var inner = group(mult * pm);
          i++; // ")"
          readNum();
          toks.push({ type: 'group', items: inner, mult: pm });
        } else {
          var sym = f[i]; i++;
          if (i < f.length && /[a-z]/.test(f[i])) { sym += f[i]; i++; }
          var n = readNum();
          if (order.indexOf(sym) < 0) { order.push(sym); occ[sym] = []; }
          occ[sym].push({ sub: n || 1, written: n != null, paren: mult });
          toks.push({ type: 'el', sym: sym, sub: n });
        }
      }
      return toks;
    }
    var tokens = group(1);
    var rules = { sub: false, coef: coef > 1, paren: false };
    var rows = order.map(function (sym) {
      var total = 0;
      occ[sym].forEach(function (o) { total += coef * o.paren * o.sub; if (o.sub > 1) rules.sub = true; if (o.paren > 1) rules.paren = true; });
      return { sym: sym, name: Chem.el(sym).name, parts: occ[sym], total: total };
    });
    return { coef: coef, formula: f, tokens: tokens, rows: rows, rules: rules };
  }

  /* ---------- balancing hints (the notes' 4 steps; "Save H for next to last and O for last") ---------- */
  function elementOrder(eq) {
    var els = Chem.atomTally(eq).elements.slice();
    var others = els.filter(function (e) { return e !== 'H' && e !== 'O'; });
    if (els.indexOf('H') >= 0) others.push('H');
    if (els.indexOf('O') >= 0) others.push('O');
    return others;
  }
  // One hint step. Returns {done} | {step:4, divide, next} | {step:3, element, left, right, next|null}
  function hintStep(eq, coefs) {
    var t = Chem.atomTally(eq, coefs);
    if (t.balanced) {
      if (t.lowest) return { done: true };
      var g = coefs.reduce(function (a, c) { return gcd(a, c); }, 0);
      return { step: 4, divide: g, next: coefs.map(function (c) { return c / g; }) };
    }
    var sp = eq.reactants.concat(eq.products), nR = eq.reactants.length;
    var e = elementOrder(eq).filter(function (x) { return t.left[x] !== t.right[x]; })[0];
    var L = [], R = [];
    sp.forEach(function (s, i) { if (s.counts[e]) (i < nR ? L : R).push(i); });
    var lt = t.left[e], rt = t.right[e], next = coefs.slice();
    var res = { step: 3, element: e, left: lt, right: rt, L: L, R: R, next: null };
    // a free element (like O2 or H2) that appears with other formulas: change the free element
    var pure = L.concat(R).filter(function (i) { return Object.keys(sp[i].counts).length === 1; })[0];
    var pureNeed = 0;
    if (pure != null && (L.length > 1 || R.length > 1)) {
      var onLeft = pure < nR, ps = sp[pure].counts[e];
      pureNeed = (onLeft ? rt : lt) - ((onLeft ? lt : rt) - coefs[pure] * ps);
    }
    if (L.length === 1 && R.length === 1) {
      var target = lcm(lt, rt);
      next[L[0]] = target / sp[L[0]].counts[e];
      next[R[0]] = target / sp[R[0]].counts[e];
      res.next = next;
    } else if (pureNeed > 0) {
      var psub = sp[pure].counts[e], kk = psub / gcd(pureNeed, psub);
      if (kk > 1) { next = coefs.map(function (c) { return c * kk; }); res.doubled = kk; }
      next[pure] = pureNeed * kk / psub;
      res.next = next;
    } else if (L.length === 1 || R.length === 1) {
      var single = L.length === 1 ? L[0] : R[0];
      var other = L.length === 1 ? rt : lt;
      var sub = sp[single].counts[e];
      var k = sub / gcd(other, sub);
      if (k > 1) { next = coefs.map(function (c) { return c * k; }); res.doubled = k; }
      next[single] = other * k / sub;
      res.next = next;
    }
    if (res.next && res.next.some(function (c) { return c > 30; })) res.next = null;
    return res;
  }
  // Does following the hints from here reach the balanced answer? (So we only suggest moves that work.)
  function hintWorks(eq, coefs) {
    var c = coefs.slice();
    for (var n = 0; n < 30; n++) {
      var h = hintStep(eq, c);
      if (h.done) return true;
      if (!h.next) return false;
      c = h.next;
    }
    return false;
  }

  /* ---------- particle drawings ---------- */
  var COLORS = {
    H: '#eef2f7', O: '#f87171', N: '#60a5fa', C: '#8b8f98', Cl: '#4ade80', Na: '#c084fc', K: '#e879f9',
    Mg: '#fde047', Al: '#cbd5e1', Fe: '#fb923c', Zn: '#7dd3fc', S: '#facc15', Br: '#d97706', I: '#a78bfa',
    Cu: '#f59e0b', Ag: '#e2e8f0', Ca: '#a3e635', P: '#fb7185', Pb: '#94a3b8', Hg: '#cbd5e1', Si: '#d6b98c',
    F: '#86efac', Sb: '#c4b5fd', Li: '#f0abfc', Ba: '#bef264', Sr: '#fca5a5', Be: '#fef08a'
  };
  var FALLBACK = ['#fbbf24', '#2dd4bf', '#f472b6', '#a3e635', '#fb923c', '#38bdf8', '#e879f9', '#facc15'];
  function color(sym) {
    if (COLORS[sym]) return COLORS[sym];
    var h = 0; for (var i = 0; i < sym.length; i++) h = (h * 31 + sym.charCodeAt(i)) % 997;
    return FALLBACK[h % FALLBACK.length];
  }
  // Atom positions for one molecule, centred on 0,0. Returns {atoms:[{sym,x,y}], w, h}
  function moleculeLayout(formula, r) {
    var p = Chem.parse(formula), atoms = [];
    p.order.forEach(function (sym) { for (var k = 0; k < p.counts[sym]; k++) atoms.push({ sym: sym }); });
    var n = atoms.length;
    var center = null;
    if (n >= 3 && n <= 7) {
      var cands = p.order.filter(function (s) { return p.counts[s] === 1 && s !== 'H'; });
      center = cands.filter(function (s) { return s !== 'O'; })[0] || cands[0] || null;
    }
    if (n === 1) atoms[0].x = atoms[0].y = 0;
    else if (n === 2) { atoms[0].x = -0.82 * r; atoms[0].y = 0; atoms[1].x = 0.82 * r; atoms[1].y = 0; }
    else if (center) {
      var ci = 0; atoms.forEach(function (a, i) { if (a.sym === center) ci = i; });
      var c = atoms.splice(ci, 1)[0]; c.x = 0; c.y = 0;
      var k = atoms.length, start = k === 2 ? 200 : (k === 3 ? 90 : 45), step = k === 2 ? 140 : 360 / k;
      atoms.forEach(function (a, i) {
        var ang = (start + step * i) * Math.PI / 180;
        a.x = Math.cos(ang) * 1.55 * r; a.y = Math.sin(ang) * 1.55 * r;
      });
      atoms.unshift(c);
    } else {
      var cols = Math.ceil(Math.sqrt(n)), rows = Math.ceil(n / cols), d = 1.65 * r;
      atoms.forEach(function (a, i) {
        a.x = ((i % cols) - (cols - 1) / 2) * d; a.y = (Math.floor(i / cols) - (rows - 1) / 2) * d;
      });
    }
    var maxX = 0, maxY = 0;
    atoms.forEach(function (a) { maxX = Math.max(maxX, Math.abs(a.x)); maxY = Math.max(maxY, Math.abs(a.y)); });
    return { atoms: atoms, w: 2 * (maxX + r), h: 2 * (maxY + r) };
  }
  // outer <g> places the molecule; inner <g> carries classes (so CSS animations can scale it safely)
  function moleculeSVG(formula, x, y, r, cls, delay) {
    var lay = moleculeLayout(formula, r);
    var s = '<g transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')"><g class="u3-mol' + (cls ? ' ' + cls : '') + '"' + (delay != null ? ' data-delay="' + delay + '"' : '') + '>';
    // draw back atoms first so the centre atom sits on top
    lay.atoms.slice().reverse().forEach(function (a) {
      s += '<circle cx="' + a.x.toFixed(1) + '" cy="' + a.y.toFixed(1) + '" r="' + r + '" fill="' + color(a.sym) + '" class="u3-atom"></circle>';
    });
    return s + '</g></g>';
  }
  // seeded random so drawings don't jump around on every redraw
  function seeded(seed) { var s = seed % 2147483647; if (s <= 0) s += 2147483646; return function () { s = s * 16807 % 2147483647; return (s - 1) / 2147483646; }; }
  /* A closed box of molecules. mols = [{formula, cls}] ; opts {label, seed, r, cols, rows} */
  function boxSVG(mols, opts) {
    opts = opts || {};
    var cols = opts.cols || 6, rows = opts.rows || 4, cell = 60, W = cols * cell, H = rows * cell, r = opts.r || 8;
    var rnd = seeded(opts.seed || 7);
    var cells = []; for (var i = 0; i < cols * rows; i++) cells.push(i);
    for (i = cells.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var t = cells[i]; cells[i] = cells[j]; cells[j] = t; }
    var s = '<svg class="u3-box" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(opts.label || 'Particle picture') + '">';
    s += '<rect x="1" y="1" width="' + (W - 2) + '" height="' + (H - 2) + '" rx="14" class="u3-box-bg"></rect>';
    mols.forEach(function (m, k) {
      var c = cells[k % cells.length];
      var x = (c % cols) * cell + cell / 2 + (rnd() - 0.5) * 12;
      var y = Math.floor(c / cols) * cell + cell / 2 + (rnd() - 0.5) * 12;
      s += moleculeSVG(m.formula, x, y, r, m.cls, m.delay);
    });
    return s + '</svg>';
  }
  function legendHTML(formulas) {
    var els = [];
    formulas.forEach(function (f) { Chem.parse(f).order.forEach(function (e) { if (els.indexOf(e) < 0) els.push(e); }); });
    return '<ul class="u3-legend" aria-label="Key">' + els.map(function (e) {
      return '<li><span class="u3-dot" data-el="' + esc(e) + '"></span>' + esc(e) + ' = ' + esc(Chem.el(e).name.toLowerCase()) + '</li>';
    }).join('') + '</ul>';
  }
  // the legend dots get their colour from JS (CSP: no style attributes in markup)
  function paintDots(rootEl) {
    if (!rootEl || !rootEl.querySelectorAll) return;
    rootEl.querySelectorAll('.u3-dot[data-el]').forEach(function (d) { d.style.background = color(d.getAttribute('data-el')); });
  }

  var U3 = {
    num: num, subText: subText, eqText: eqText, chainHTML: chainHTML, EQUATIONS: EQUATIONS, prepEquation: prepEquation,
    atomBreakdown: atomBreakdown, hintStep: hintStep, hintWorks: hintWorks, elementOrder: elementOrder,
    color: color, moleculeLayout: moleculeLayout, moleculeSVG: moleculeSVG, boxSVG: boxSVG, legendHTML: legendHTML, paintDots: paintDots,
    lcm: lcm
  };
  root.U3 = U3;

  /* ================= DOM tools ================= */
  if (typeof document === 'undefined') return;
  var Guide = root.Guide;
  function $(id) { return document.getElementById(id); }
  U3.$ = $;

  /* Fill a <select> with the shared equations (+ "type your own"). filter(prep) -> bool */
  function fillEquationSelect(sel, filter) {
    if (!sel) return [];
    var list = [];
    sel.innerHTML = '';
    EQUATIONS.forEach(function (str) {
      var p = prepEquation(str);
      if (filter && !filter(p)) return;
      list.push(p);
      var o = document.createElement('option');
      o.value = String(list.length - 1);
      o.textContent = eqText(p);
      sel.appendChild(o);
    });
    var own = document.createElement('option');
    own.value = 'own';
    own.textContent = '✎ Type your own equation…';
    sel.appendChild(own);
    return list;
  }
  /* Wire a select + "own equation" field. onChange(prep) is called with the chosen equation. */
  function equationPicker(cfg) {
    var sel = $(cfg.select), ownWrap = $(cfg.ownWrap), ownInput = $(cfg.ownInput), ownBtn = $(cfg.ownBtn), err = $(cfg.error);
    if (!sel) return null;
    var list = fillEquationSelect(sel, cfg.filter);
    var current = list[0];
    function showErr(t) { if (err) { err.textContent = t || ''; err.hidden = !t; } }
    function pick() {
      showErr('');
      if (sel.value === 'own') { if (ownWrap) ownWrap.hidden = false; if (ownInput) ownInput.focus(); return; }
      if (ownWrap) ownWrap.hidden = true;
      current = list[+sel.value];
      cfg.onChange(current);
    }
    function useOwn() {
      try {
        var p = prepEquation(ownInput.value);
        if (cfg.filter && !cfg.filter(p)) { showErr(cfg.filterMsg || 'That equation doesn\'t work with this tool.'); return; }
        current = p;
        showErr(p.auto ? '' : '');
        cfg.onChange(p);
      } catch (e) { showErr(e.message); }
    }
    sel.addEventListener('change', pick);
    if (ownBtn) ownBtn.addEventListener('click', useOwn);
    if (ownInput) ownInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); useOwn(); } });
    if (current) cfg.onChange(current);
    return { get: function () { return current; } };
  }
  function speciesOptions(sel, prep, filter, selectedIndex) {
    if (!sel) return;
    sel.innerHTML = '';
    prep.species.forEach(function (s, i) {
      if (filter && !filter(s)) return;
      var o = document.createElement('option');
      o.value = String(i);
      o.textContent = subText(s.formula) + (s.side === 'r' ? ' (reactant)' : ' (product)');
      if (i === selectedIndex) o.selected = true;
      sel.appendChild(o);
    });
  }
  function stepper(label, value, min, max, onChange, step) {
    step = step || 1;
    var out = Guide.h('output', { 'aria-live': 'off', text: String(value) });
    var minus = Guide.h('button', { type: 'button', 'aria-label': 'Less ' + label, text: '−' });
    var plus = Guide.h('button', { type: 'button', 'aria-label': 'More ' + label, text: '+' });
    var wrap = Guide.h('div', { class: 'stepper', role: 'group', 'aria-label': label }, [minus, out, plus]);
    function set(v) { v = Math.max(min, Math.min(max, v)); value = v; out.textContent = String(v); minus.disabled = v <= min; plus.disabled = v >= max; }
    minus.addEventListener('click', function () { set(value - step); onChange(value); });
    plus.addEventListener('click', function () { set(value + step); onChange(value); });
    set(value);
    return { el: wrap, set: set, get: function () { return value; } };
  }
  U3.equationPicker = equationPicker;
  U3.speciesOptions = speciesOptions;
  U3.stepper = stepper;

  /* ---------- Tool 1: atom counter ---------- */
  (function atomCounter() {
    var input = $('ac-input'), go = $('ac-go'), out = $('ac-out'), chips = $('ac-chips');
    if (!input || !out) return;
    var ruleEls = document.querySelectorAll('#tool-counter [data-rule]');
    function tokHTML(toks) {
      return toks.map(function (t) {
        if (t.type === 'el') return esc(t.sym) + (t.sub != null ? '<sub class="u3-k-sub">' + t.sub + '</sub>' : '');
        return '<span class="u3-k-paren">(</span>' + tokHTML(t.items) + '<span class="u3-k-paren">)</span>' + (t.mult > 1 ? '<sub class="u3-k-paren">' + t.mult + '</sub>' : '');
      }).join('');
    }
    function run() {
      var b;
      try { b = atomBreakdown(input.value); } catch (e) {
        out.innerHTML = '<p class="tool-error">' + esc(e.message) + '</p>';
        ruleEls.forEach(function (r) { r.classList.remove('is-on'); });
        return;
      }
      ruleEls.forEach(function (r) { r.classList.toggle('is-on', !!b.rules[r.getAttribute('data-rule')] || r.getAttribute('data-rule') === 'sub'); });
      var html = '<p class="u3-term" aria-label="' + esc(subText((b.coef > 1 ? b.coef + ' ' : '') + b.formula)) + '">' +
        (b.coef > 1 ? '<span class="u3-k-coef">' + b.coef + '</span> ' : '') + tokHTML(b.tokens) + '</p>';
      html += '<div class="table-scroll"><table class="sg-table u3-count-table"><thead><tr><th scope="col">Element</th><th scope="col">How to count</th><th scope="col">Atoms</th></tr></thead><tbody>';
      var total = 0;
      b.rows.forEach(function (r) {
        var parts = r.parts.map(function (p) {
          var bits = [];
          if (p.paren > 1) bits.push('<span class="u3-k-paren">' + p.paren + '</span>');
          bits.push('<span class="u3-k-sub' + (p.written ? '' : ' u3-k-none') + '">' + p.sub + '</span>');
          return bits.join(' × ');
        });
        var inner = parts.length > 1 ? '(' + parts.join(' + ') + ')' : parts[0];
        var how = (b.coef > 1 ? '<span class="u3-k-coef">' + b.coef + '</span> × ' : '') + inner + ' = <strong>' + r.total + '</strong>';
        var notes = [];
        if (r.parts.some(function (p) { return !p.written; })) notes.push('no subscript means 1');
        if (r.parts.length > 1) notes.push(r.sym + ' appears ' + r.parts.length + ' times, so add them');
        html += '<tr><th scope="row"><span class="u3-dot" data-el="' + esc(r.sym) + '"></span>' + esc(r.sym) + ' <span class="muted small">' + esc(r.name) + '</span></th><td>' + how +
          (notes.length ? '<br><span class="muted small">' + esc(notes.join('; ')) + '</span>' : '') + '</td><td class="u3-num">' + r.total + '</td></tr>';
        total += r.total;
      });
      html += '</tbody><tfoot><tr><td colspan="2">Total atoms</td><td class="u3-num">' + total + '</td></tr></tfoot></table></div>';
      html += '<p class="u3-key small"><span class="u3-k-coef">coefficient</span> multiplies everything · <span class="u3-k-paren">parentheses</span> subscript multiplies what is inside · <span class="u3-k-sub">subscript</span> counts the atom in front of it</p>';
      out.innerHTML = html;
      paintDots(out);
    }
    if (go) go.addEventListener('click', run);
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); run(); } });
    if (chips) chips.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-term]');
      if (!b) return;
      input.value = b.getAttribute('data-term');
      chips.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      run();
    });
    run();
  }());

  /* ---------- Tool 2: balancing lab ---------- */
  (function balancingLab() {
    var sel = $('bl-select'), ownWrap = $('bl-own-wrap'), ownInput = $('bl-own'), ownBtn = $('bl-own-go'), err = $('bl-error');
    var eqBox = $('bl-eq'), status = $('bl-status'), bars = $('bl-bars'), hintBtn = $('bl-hint'), ansBtn = $('bl-answer'), resetBtn = $('bl-reset');
    var hintOut = $('bl-hint-out'), pics = $('bl-pics'), randBtn = $('bl-random');
    if (!sel || !eqBox) return;
    var PRESETS = [
      'H2 + O2 -> H2O', 'N2 + H2 -> NH3', 'Mg + O2 -> MgO', 'KI -> K + I2', 'H2O2 -> H2O + O2', 'K + Cl2 -> KCl',
      'AlBr3 + Cl2 -> AlCl3 + Br2', 'Al + HCl -> AlCl3 + H2', 'Zn + HCl -> ZnCl2 + H2', 'Na + H2O -> NaOH + H2',
      'Fe + O2 -> Fe2O3', 'HgO -> Hg + O2', 'K + Br2 -> KBr', 'CH4 + O2 -> CO2 + H2O', 'C3H8 + O2 -> CO2 + H2O',
      'KClO3 -> KCl + O2', 'Fe2O3 + H2 -> Fe + H2O', 'PbCl2 + Na2SO4 -> PbSO4 + NaCl', 'AgNO3 + MgCl2 -> AgCl + Mg(NO3)2',
      'Mg + HCl -> MgCl2 + H2', 'BaCl2 + Na2SO4 -> BaSO4 + NaCl', 'C2H6 + O2 -> CO2 + H2O',
      'S8 + O2 -> SO3', 'Al + Br2 -> Al2Br6', 'SiO2 + HF -> SiF4 + H2O', 'P4O10 + H2O -> H3PO4', 'Sb + O2 -> Sb4O6',
      'FeS2 + O2 -> Fe2O3 + SO2', 'C7H16 + O2 -> CO2 + H2O'
    ];
    var eq = null, answer = null, coefs = [], steppers = [], seenHint = false;
    PRESETS.forEach(function (p, i) {
      var parsed = Chem.parseEquation(p);
      var o = document.createElement('option');
      o.value = String(i);
      o.textContent = parsed.reactants.map(function (s) { return subText(s.formula); }).join(' + ') + ' → ' + parsed.products.map(function (s) { return subText(s.formula); }).join(' + ');
      sel.appendChild(o);
    });
    var own = document.createElement('option'); own.value = 'own'; own.textContent = '✎ Type your own equation…'; sel.appendChild(own);

    function load(str) {
      var parsed = Chem.parseEquation(str);
      // ignore any coefficients typed: start everything at 1
      parsed.reactants.concat(parsed.products).forEach(function (s) { s.coef = 1; });
      var b = Chem.balance(parsed);
      if (!b) throw new Error('This equation can\'t be balanced. Check each formula (capital letters, subscripts).');
      eq = parsed; answer = b; seenHint = false;
      coefs = b.map(function () { return 1; });
      build();
    }
    function build() {
      eqBox.innerHTML = '';
      steppers = [];
      var sp = eq.reactants.concat(eq.products), nR = eq.reactants.length;
      sp.forEach(function (s, i) {
        if (i > 0) eqBox.appendChild(Guide.h('span', { class: 'u3-eq-op', 'aria-hidden': 'true', text: i === nR ? '→' : '+' }));
        var st = stepper('coefficient of ' + subText(s.formula), coefs[i], 1, 20, function (v) { coefs[i] = v; update(); });
        steppers.push(st);
        var card = Guide.h('div', { class: 'u3-eq-term' }, [Guide.h('span', { class: 'u3-eq-f', html: fHTML(s.formula) }), st.el]);
        eqBox.appendChild(card);
      });
      if (hintOut) hintOut.innerHTML = '';
      update();
    }
    function update() {
      var t = Chem.atomTally(eq, coefs);
      var els = elementOrder(eq);
      var max = 1;
      els.forEach(function (e) { max = Math.max(max, t.left[e], t.right[e]); });
      var html = '<div class="u3-bars-head" aria-hidden="true"><span>Reactants</span><span></span><span>Products</span></div>';
      els.forEach(function (e) {
        var ok = t.left[e] === t.right[e];
        html += '<div class="u3-bar-row' + (ok ? ' is-even' : '') + '"><span class="u3-bar-side u3-left"><span class="u3-bar" data-w="' + (t.left[e] / max) + '"></span><span class="u3-bar-n">' + t.left[e] + '</span></span>' +
          '<span class="u3-bar-el"><span class="u3-dot" data-el="' + esc(e) + '"></span>' + esc(e) + '<span class="u3-bar-mark" aria-hidden="true">' + (ok ? '=' : '≠') + '</span></span>' +
          '<span class="u3-bar-side u3-right"><span class="u3-bar-n">' + t.right[e] + '</span><span class="u3-bar" data-w="' + (t.right[e] / max) + '"></span></span>' +
          '<span class="sr-only">' + esc(e) + ': ' + t.left[e] + ' on the reactant side, ' + t.right[e] + ' on the product side' + (ok ? ', equal.' : ', not equal.') + '</span></div>';
      });
      bars.innerHTML = html;
      bars.querySelectorAll('.u3-bar[data-w]').forEach(function (b) { b.style.width = (parseFloat(b.getAttribute('data-w')) * 100).toFixed(1) + '%'; });
      paintDots(bars);
      var msg, cls;
      if (t.balanced && t.lowest) { msg = '✓ Balanced! ' + eqText({ species: eq.reactants.concat(eq.products).map(function (s, i) { return { formula: s.formula, side: i < eq.reactants.length ? 'r' : 'p' }; }) }, coefs); cls = 'good'; }
      else if (t.balanced) { var g = coefs.reduce(function (a, c) { return gcd(a, c); }, 0); msg = 'Balanced, but not the lowest whole-number ratio. Every coefficient can be divided by ' + g + '.'; cls = 'info'; }
      else {
        var off = els.filter(function (e) { return t.left[e] !== t.right[e]; });
        msg = 'Not balanced yet: ' + off.join(', ') + (off.length === 1 ? ' does' : ' do') + ' not match.'; cls = 'bad';
      }
      status.className = 'u3-status msg ' + cls;
      status.textContent = msg;
      drawPics();
    }
    function drawPics() {
      if (!pics) return;
      var sp = eq.reactants.concat(eq.products), nR = eq.reactants.length;
      var t = Chem.atomTally(eq, coefs);
      var atomsL = 0, atomsR = 0;
      t.elements.forEach(function (e) { atomsL += t.left[e]; atomsR += t.right[e]; });
      if (Math.max(atomsL, atomsR) > 48) {
        pics.innerHTML = '<p class="muted small">Too many atoms to draw neatly (' + Math.max(atomsL, atomsR) + '). Use the bars above.</p>';
        return;
      }
      function side(from, to, label) {
        var mols = [];
        for (var i = from; i < to; i++) for (var k = 0; k < coefs[i]; k++) mols.push(sp[i].formula);
        var r = 7, gap = 10, W = 320, x = gap, y = 0, rowH = 0, rows = [], row = [];
        var lays = mols.map(function (f) { return { f: f, lay: moleculeLayout(f, r) }; });
        lays.forEach(function (m) {
          if (x + m.lay.w > W - gap && row.length) { rows.push({ items: row, h: rowH }); row = []; x = gap; rowH = 0; }
          row.push({ f: m.f, x: x + m.lay.w / 2, w: m.lay.w, h: m.lay.h });
          x += m.lay.w + gap; rowH = Math.max(rowH, m.lay.h);
        });
        if (row.length) rows.push({ items: row, h: rowH });
        var svg = '', cy = gap;
        rows.forEach(function (rw) {
          rw.items.forEach(function (it) { svg += moleculeSVG(it.f, it.x, cy + rw.h / 2, r); });
          cy += rw.h + gap;
        });
        var H = Math.max(cy, 40);
        var desc = [];
        for (i = from; i < to; i++) desc.push(coefs[i] + ' ' + subText(sp[i].formula));
        return '<figure class="u3-pic-side"><figcaption>' + label + '</figcaption><svg viewBox="0 0 ' + W + ' ' + H.toFixed(0) + '" role="img" aria-label="' + esc(label + ': ' + desc.join(', ')) + '">' + svg + '</svg></figure>';
      }
      pics.innerHTML = side(0, nR, 'Reactants') + '<span class="u3-pic-arrow" aria-hidden="true">→</span>' + side(nR, sp.length, 'Products') +
        legendHTML(sp.map(function (s) { return s.formula; }));
      paintDots(pics);
    }
    function hint() {
      var h = hintStep(eq, coefs);
      var sp = eq.reactants.concat(eq.products);
      var html = '';
      if (!seenHint) {
        html += '<p><strong>Step 1:</strong> The formulas are already correct. Never change a subscript — only the big numbers in front. <strong>Step 2:</strong> Count each element on both sides (the bars do this for you).</p>';
        seenHint = true;
      }
      if (h.done) html += '<p><strong>Step 4:</strong> Check. Every element matches and the coefficients are the lowest whole-number ratio. You are done! ✓</p>';
      else if (h.step === 4) html += '<p><strong>Step 4:</strong> Every element matches, but all the coefficients can be divided by ' + h.divide + '. Divide them all by ' + h.divide + ' to get the lowest whole-number ratio.</p>';
      else {
        var e = h.element;
        var why = e === 'H' ? 'H is next to last (Mr. D: "Save H for next to last and O for last").' : (e === 'O' ? 'O is last, so now it is O\'s turn.' : 'Start with the elements that are not H or O.');
        html += '<p><strong>Step 3 · Balance ' + esc(e) + '.</strong> ' + why + ' Reactant side: ' + h.left + ' ' + esc(e) + '. Product side: ' + h.right + ' ' + esc(e) + '.</p>';
        if (h.next && hintWorks(eq, coefs)) {
          var changes = [];
          h.next.forEach(function (c, i) { if (c !== coefs[i]) changes.push('a <strong>' + c + '</strong> in front of ' + fHTML(sp[i].formula)); });
          html += '<p>Try ' + changes.join(' and ') + '.' + (h.doubled ? ' (A fraction would be needed, so every coefficient gets multiplied by ' + h.doubled + ' first.)' : '') + ' Then check the bars again.</p>';
        } else {
          html += '<p>Change the coefficient in front of a formula that has ' + esc(e) + ', then check the bars again. This one takes some trial and error. Press <em>Show answer</em> if you get stuck.</p>';
        }
      }
      hintOut.innerHTML = html;
    }
    function setAll(arr) { coefs = arr.slice(); steppers.forEach(function (s, i) { s.set(coefs[i]); }); update(); }
    function showErr(t) { if (err) { err.textContent = t || ''; err.hidden = !t; } }
    sel.addEventListener('change', function () {
      showErr('');
      if (sel.value === 'own') { ownWrap.hidden = false; ownInput.focus(); return; }
      ownWrap.hidden = true;
      load(PRESETS[+sel.value]);
    });
    function useOwn() { try { load(ownInput.value); showErr(''); } catch (e) { showErr(e.message); } }
    if (ownBtn) ownBtn.addEventListener('click', useOwn);
    if (ownInput) ownInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); useOwn(); } });
    if (hintBtn) hintBtn.addEventListener('click', hint);
    if (ansBtn) ansBtn.addEventListener('click', function () { setAll(answer); if (hintOut) hintOut.innerHTML = '<p>Answer shown. Count each element to see why it works, then try another equation.</p>'; });
    if (resetBtn) resetBtn.addEventListener('click', function () { setAll(answer.map(function () { return 1; })); seenHint = false; if (hintOut) hintOut.innerHTML = ''; });
    if (randBtn) randBtn.addEventListener('click', function () {
      var i; do { i = Math.floor(Math.random() * PRESETS.length); } while (String(i) === sel.value && PRESETS.length > 1);
      sel.value = String(i); ownWrap.hidden = true; showErr(''); load(PRESETS[i]);
    });
    load(PRESETS[0]);
  }());

  /* ---------- Tool 3: mole ratio builder ---------- */
  (function ratioBuilder() {
    var gSel = $('mr-given'), wSel = $('mr-want'), out = $('mr-out'), swap = $('mr-swap');
    if (!gSel || !out) return;
    var prep = null;
    function render() {
      if (!prep) return;
      var g = prep.species[+gSel.value], w = prep.species[+wSel.value];
      if (!g || !w) return;
      if (g.index === w.index) { out.innerHTML = '<p class="tool-error">Pick two different chemicals.</p>'; return; }
      function m(s) { return s.coef + ' mol ' + fHTML(s.formula); }
      out.innerHTML =
        '<p class="u3-eq-show">' + Chem.equationHTML(prep.eq, prep.coefs) + '</p>' +
        '<p class="u3-ratio-equal">' + m(g) + ' <span class="u3-eqsign">=</span> ' + m(w) + '</p>' +
        '<div class="u3-ratio-cards">' +
        '<div class="u3-ratio-card is-main"><p class="u3-ratio-cap">Given ' + fHTML(g.formula) + ', want ' + fHTML(w.formula) + '</p><span class="frac u3-big-frac"><span>' + m(w) + '</span><span>' + m(g) + '</span></span><p class="small muted">wanted on top, given on the bottom</p></div>' +
        '<div class="u3-ratio-card"><p class="u3-ratio-cap">Given ' + fHTML(w.formula) + ', want ' + fHTML(g.formula) + '</p><span class="frac u3-big-frac"><span>' + m(g) + '</span><span>' + m(w) + '</span></span><p class="small muted">the same ratio, flipped</p></div>' +
        '</div>' +
        '<p class="small">The numbers come from the coefficients (' + g.coef + ' and ' + w.coef + '). They count <strong>moles</strong>, never grams.</p>';
    }
    U3.equationPicker({
      select: 'mr-eq', ownWrap: 'mr-own-wrap', ownInput: 'mr-own', ownBtn: 'mr-own-go', error: 'mr-error',
      onChange: function (p) {
        prep = p;
        speciesOptions(gSel, p, null, 0);
        speciesOptions(wSel, p, null, p.species.length - 1);
        render();
      }
    });
    gSel.addEventListener('change', render);
    wSel.addEventListener('change', render);
    if (swap) swap.addEventListener('click', function () { var a = gSel.value; gSel.value = wSel.value; wSel.value = a; render(); });
  }());

  /* ---------- practice: fill-in-the-coefficient equations ---------- */
  document.querySelectorAll('.u3-blanks[data-eq]').forEach(function (box) {
    var str = box.getAttribute('data-eq');
    var parsed;
    try { parsed = Chem.parseEquation(str); } catch (e) { return; }
    var sp = parsed.reactants.concat(parsed.products), nR = parsed.reactants.length;
    var answer = Chem.balance(parsed);
    var form = Guide.h('form', { class: 'u3-blank-form', novalidate: true });
    var line = Guide.h('p', { class: 'u3-blank-line' });
    var inputs = [];
    sp.forEach(function (s, i) {
      if (i > 0) line.appendChild(Guide.h('span', { class: 'u3-eq-op', 'aria-hidden': 'true', text: i === nR ? '→' : '+' }));
      var inp = Guide.h('input', { type: 'text', inputmode: 'numeric', class: 'u3-blank', maxlength: '2', autocomplete: 'off', 'aria-label': 'Coefficient in front of ' + subText(s.formula) });
      inputs.push(inp);
      line.appendChild(Guide.h('span', { class: 'u3-blank-term' }, [inp, Guide.h('span', { html: fHTML(s.formula) })]));
    });
    var btn = Guide.h('button', { type: 'submit', class: 'btn btn-primary btn-sm u3-btn', text: 'Check' });
    var msg = Guide.h('p', { class: 'msg', 'aria-live': 'polite' });
    form.appendChild(line);
    form.appendChild(Guide.h('p', { class: 'small muted u3-blank-help', text: 'Type a number in every box (write 1 if no number is needed).' }));
    form.appendChild(btn);
    form.appendChild(msg);
    box.appendChild(form);
    var tries = 0, shown = false;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var c = inputs.map(function (inp) { var v = inp.value.trim(); return v === '' ? 1 : parseInt(v, 10); });
      if (c.some(function (v) { return !(v >= 1) || v > 99 || isNaN(v); })) { msg.className = 'msg info'; msg.textContent = 'Use whole numbers 1 or bigger.'; return; }
      var t = Chem.atomTally(parsed, c);
      tries++;
      var ok = t.balanced && t.lowest;
      inputs.forEach(function (inp) { inp.classList.toggle('is-good', ok); inp.classList.toggle('is-bad', !ok); });
      if (ok) { msg.className = 'msg good'; msg.textContent = '✓ Balanced, with the lowest whole-number ratio!'; }
      else if (t.balanced) { msg.className = 'msg bad'; msg.textContent = '✗ It\'s balanced, but not the lowest ratio. Divide every coefficient by the same number.'; }
      else {
        var off = t.elements.filter(function (x) { return t.left[x] !== t.right[x]; })[0];
        msg.className = 'msg bad';
        msg.textContent = '✗ Not yet. ' + off + ' has ' + t.left[off] + ' on the reactant side and ' + t.right[off] + ' on the product side.';
      }
      if (!ok && tries >= 2 && !shown) {
        shown = true;
        var rb = Guide.h('button', { type: 'button', class: 'btn btn-ghost btn-sm u3-btn', text: 'Show answer' });
        rb.addEventListener('click', function () {
          form.appendChild(Guide.h('p', { class: 'answer-reveal', html: '<strong>Answer:</strong> ' + Chem.equationHTML(parsed, answer) + ' <span class="muted">(' + answer.join(', ') + ')</span>' }));
          rb.remove();
        });
        form.appendChild(rb);
      }
    });
  });

  /* ---------- static particle pictures: <div class="u3-pic" data-mols="N2:3,H2:6" data-label="…"> ---------- */
  document.querySelectorAll('.u3-pic[data-mols]').forEach(function (box, n) {
    var mols = [], formulas = [];
    box.getAttribute('data-mols').split(',').forEach(function (part) {
      var bits = part.split(':'), f = bits[0].trim(), k = parseInt(bits[1], 10) || 1;
      var cls = bits[2] ? 'u3-' + bits[2].trim() : '';
      if (formulas.indexOf(f) < 0) formulas.push(f);
      for (var i = 0; i < k; i++) mols.push({ formula: f, cls: cls });
    });
    try {
      box.innerHTML = boxSVG(mols, { label: box.getAttribute('data-label') || 'Particle picture', seed: 11 + n * 17 }) + (box.hasAttribute('data-key') ? legendHTML(formulas) : '');
      paintDots(box);
    } catch (e) { /* leave the text alternative */ }
  });

  // colour every element dot written directly in the page
  paintDots(document);
}(typeof window !== 'undefined' ? window : this));
