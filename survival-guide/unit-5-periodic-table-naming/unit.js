/* Unit 5: Periodic Table & Naming — interactive tools. chem.js and guide.js are loaded first. */
(function () {
  'use strict';
  var Chem = window.Chem, Guide = window.Guide;
  if (!Chem || !Guide) return;
  var h = Guide.h;
  var NS = 'http://www.w3.org/2000/svg';
  var MINUS = '−';

  function $(id) { return document.getElementById(id); }
  function s(tag, attrs, kids) {
    var e = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    (kids || []).forEach(function (c) { if (c) e.appendChild(c); });
    return e;
  }
  function sgn(c) { return c === 0 ? '0' : (c > 0 ? '+' + c : MINUS + Math.abs(c)); }
  var SUPD = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
  var SUBD = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉' };
  function sub(str) { return String(str).replace(/\d/g, function (d) { return SUBD[d]; }); }
  function ionText(formula, charge) {
    var a = Math.abs(charge);
    return sub(formula) + (a > 1 ? String(a).replace(/\d/g, function (d) { return SUPD[d]; }) : '') + (charge > 0 ? '⁺' : '⁻');
  }
  function ionHTML(formula, charge) {
    var a = Math.abs(charge);
    return Chem.formulaHTML(formula) + '<sup>' + (a > 1 ? a : '') + (charge > 0 ? '+' : MINUS) + '</sup>';
  }
  function capFirst(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  var ROMAN = Chem.ROMAN;

  /* =========================================================
     Tool 1: clickable periodic table
     ========================================================= */
  var FAMKEY = {
    'Hydrogen (stands alone)': 'h', 'Alkali metals': 'alk', 'Alkaline earth metals': 'ae', 'Transition metals': 'tm',
    'Lanthanides': 'lan', 'Actinides': 'act', 'Boron group': 'bo', 'Carbon group': 'ca', 'Nitrogen group': 'ni',
    'Oxygen group': 'ox', 'Halogens': 'ha', 'Noble gases': 'ng'
  };
  var FAMLIST = [
    ['h', 'Hydrogen'], ['alk', 'Alkali metals (1)'], ['ae', 'Alkaline earth metals (2)'], ['tm', 'Transition metals (3–12)'],
    ['bo', 'Boron group (13)'], ['ca', 'Carbon group (14)'], ['ni', 'Nitrogen group (15)'], ['ox', 'Oxygen group (16)'],
    ['ha', 'Halogens (17)'], ['ng', 'Noble gases (18)'], ['lan', 'Lanthanides'], ['act', 'Actinides']
  ];

  function gridPos(el) {
    // returns [row, col] on the table grid: row 1 = group numbers, rows 2-8 = periods 1-7, row 9 spacer, rows 10-11 = f-block; col 1 = period numbers
    if (el.group === null) {
      if (el.num >= 57 && el.num <= 71) return [10, 3 + (el.num - 57) + 1];
      return [11, 3 + (el.num - 89) + 1];
    }
    return [el.period + 1, el.group + 1];
  }
  function trendValue(el) {
    var g = el.group === null ? 3 : el.group;
    return 0.6 * (g - 1) / 17 + 0.4 * (7 - el.period) / 6;
  }
  function chargeInfo(el) {
    if (el.charges.length > 1) return { cls: 'c-var', text: 'var.', long: el.charges.map(sgn).join(' or ') + ' (more than one charge, so the name needs a Roman numeral)' };
    if (el.charges.length === 1) {
      var c = el.charges[0];
      if (c === 0) return { cls: 'c-zero', text: '0', long: '0 (full outer level: does not gain or lose electrons)' };
      return { cls: c > 0 ? 'c-pos' : 'c-neg', text: sgn(c), long: sgn(c) + (c > 0 ? ' (loses ' + c + ' electron' + (c > 1 ? 's' : '') + ' to form a cation)' : ' (gains ' + (-c) + ' electron' + (c < -1 ? 's' : '') + ' to form an anion)') };
    }
    return { cls: 'c-none', text: '—', long: 'no common simple ion' };
  }

  function initTable() {
    var host = $('u5-pt');
    if (!host) return;
    var card = $('u5-card');
    var cells = [], byPos = {};
    var layer = 'type';
    var selected = null;

    // headers
    host.appendChild(h('span', { class: 'u5-gh u5-corner', 'aria-hidden': 'true' }));
    for (var g = 1; g <= 18; g++) {
      var gh = h('span', { class: 'u5-gh', text: String(g) });
      gh.style.gridRow = '1'; gh.style.gridColumn = String(g + 1);
      host.appendChild(gh);
    }
    for (var p = 1; p <= 7; p++) {
      var ph = h('span', { class: 'u5-gh u5-ph', text: String(p) });
      ph.style.gridRow = String(p + 1); ph.style.gridColumn = '1';
      host.appendChild(ph);
    }
    var gap = h('span', { class: 'u5-gap', 'aria-hidden': 'true' });
    gap.style.gridRow = '9'; gap.style.gridColumn = '1 / -1';
    host.appendChild(gap);
    [[7, '57–71'], [8, '89+']].forEach(function (x) {
      var ph2 = h('span', { class: 'u5-el u5-ph2', text: x[1], 'aria-hidden': 'true' });
      ph2.style.gridRow = String(x[0]); ph2.style.gridColumn = '4';
      host.appendChild(ph2);
    });

    Chem.ELEMENTS.forEach(function (el) {
      var pos = gridPos(el);
      var b = h('button', { type: 'button', class: 'u5-el', 'aria-label': el.name + ', atomic number ' + el.num, 'aria-pressed': 'false', title: el.name }, [
        h('span', { class: 'n', text: String(el.num) }),
        h('span', { class: 'sy', text: el.sym }),
        h('span', { class: 'x' })
      ]);
      b.style.gridRow = String(pos[0]); b.style.gridColumn = String(pos[1]);
      b.dataset.row = String(pos[0]); b.dataset.col = String(pos[1]);
      b.addEventListener('click', function () { select(el, b); });
      host.appendChild(b);
      cells.push({ el: el, b: b });
      byPos[pos[0] + ',' + pos[1]] = b;
    });

    // legend / trend box in the empty top middle of the table
    var box = h('div', { class: 'u5-legend', 'aria-live': 'polite' });
    box.style.gridRow = '2 / 5'; box.style.gridColumn = '4 / 14';
    host.appendChild(box);

    function legendHTML(items) {
      return '<ul class="u5-lg">' + items.map(function (i) { return '<li><i class="' + i[0] + '"></i>' + i[1] + '</li>'; }).join('') + '</ul>';
    }
    function trendHTML(name, extra) {
      return '<div class="u5-trend"><svg viewBox="0 0 240 130" role="img" aria-label="' + name + ' increases from left to right and from bottom to top">' +
        '<defs></defs>' +
        '<line x1="20" y1="110" x2="214" y2="110" class="u5-arr"/><polygon points="226,110 212,102 212,118" class="u5-arrh"/>' +
        '<line x1="20" y1="110" x2="20" y2="24" class="u5-arr"/><polygon points="20,12 12,26 28,26" class="u5-arrh"/>' +
        '<text x="120" y="102" text-anchor="middle" class="u5-at">increases →</text>' +
        '<text x="30" y="70" class="u5-at">↑ increases</text></svg>' +
        '<p><strong>' + name + '</strong><br>' + extra + '</p></div>';
    }

    var LAYERS = {
      type: { legend: legendHTML([['k-metal', 'Metals'], ['k-nonmetal', 'Nonmetals'], ['k-metalloid', 'Metalloids (the zigzag)']]) },
      family: { legend: '' },
      valence: { legend: legendHTML([['v1', '1'], ['v2', '2'], ['v3', '3'], ['v4', '4'], ['v5', '5'], ['v6', '6'], ['v7', '7'], ['v8', '8'], ['vx', 'varies']]) + '<p class="small">Number in each box = valence electrons (outer-level electrons).</p>' },
      charge: { legend: legendHTML([['c-pos', 'Forms a cation (+)'], ['c-neg', 'Forms an anion (−)'], ['c-zero', 'No charge (noble gases)'], ['c-var', 'var. = more than one charge'], ['c-none', 'No common simple ion']]) },
      en: { legend: trendHTML('Electronegativity', 'F is the highest. Noble gases are usually left out.') },
      ie: { legend: trendHTML('Ionization energy', 'Highest at the top right. Lowest at the bottom left.') }
    };
    LAYERS.family.legend = legendHTML(FAMLIST.map(function (f) { return ['f-' + f[0], f[1]]; }));

    function apply() {
      cells.forEach(function (c) {
        var el = c.el, cls = 'u5-el', x = '';
        if (layer === 'type') cls += ' k-' + el.category;
        else if (layer === 'family') cls += ' f-' + FAMKEY[el.family];
        else if (layer === 'valence') { cls += el.valence == null ? ' vx' : ' v' + el.valence; x = el.valence == null ? '—' : String(el.valence); }
        else if (layer === 'charge') { var ci = chargeInfo(el); cls += ' ' + ci.cls; x = ci.text; }
        else {
          if (layer === 'en' && el.group === 18) { cls += ' t-na'; x = ''; }
          else cls += ' t' + Math.min(5, Math.floor(trendValue(el) * 6));
        }
        if (c.b === selected) cls += ' sel';
        c.b.className = cls;
        c.b.lastChild.textContent = x;
      });
      box.innerHTML = LAYERS[layer].legend;
      host.setAttribute('data-layer', layer);
    }

    function select(el, b) {
      if (selected) selected.setAttribute('aria-pressed', 'false');
      selected = b;
      b.setAttribute('aria-pressed', 'true');
      apply();
      if (!card) return;
      var ci = chargeInfo(el);
      var group = el.group === null ? 'f-block (' + el.family.toLowerCase() + ')' : String(el.group);
      var rows = [
        ['Type', capFirst(el.category)],
        ['Family', el.family],
        ['Group (column)', group],
        ['Period (row)', String(el.period)],
        ['Valence electrons', el.valence == null ? 'varies (transition and f-block metals)' : String(el.valence)],
        ['Common charge', ci.long]
      ];
      if (el.diatomic) rows.push(['Diatomic?', 'Yes. It exists as a pair of atoms, ' + el.sym + '₂.']);
      card.innerHTML = '<div class="u5-card-top"><span class="u5-big">' + Chem.esc(el.sym) + '</span><div><strong class="u5-cname">' + Chem.esc(el.name) + '</strong><br><span class="muted">Atomic number ' + el.num + ' · atomic mass ' + el.mass.toFixed(2) + '</span></div></div>' +
        '<dl class="u5-dl">' + rows.map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + Chem.esc(r[1]) + '</dd></div>'; }).join('') + '</dl>';
    }

    var layerBtns = document.querySelectorAll('[data-u5-layer]');
    layerBtns.forEach(function (lb) {
      lb.addEventListener('click', function () {
        layer = lb.getAttribute('data-u5-layer');
        layerBtns.forEach(function (o) { o.setAttribute('aria-pressed', o === lb ? 'true' : 'false'); });
        apply();
      });
    });

    host.addEventListener('keydown', function (e) {
      var t = e.target;
      if (!t || !t.dataset || !t.dataset.row) return;
      var dr = 0, dc = 0;
      if (e.key === 'ArrowRight') dc = 1; else if (e.key === 'ArrowLeft') dc = -1;
      else if (e.key === 'ArrowDown') dr = 1; else if (e.key === 'ArrowUp') dr = -1;
      else return;
      var r = parseInt(t.dataset.row, 10), c = parseInt(t.dataset.col, 10);
      for (var i = 0; i < 20; i++) {
        r += dr; c += dc;
        if (r < 1 || r > 11 || c < 1 || c > 19) return;
        var nb = byPos[r + ',' + c];
        if (nb) { e.preventDefault(); nb.focus(); return; }
      }
    });

    apply();
  }

  /* =========================================================
     Polyatomic ion reference table
     ========================================================= */
  function initPoly() {
    var box = $('u5-poly');
    if (!box) return;
    var groups = [[1, 'Charge 1+'], [-1, 'Charge 1−'], [-2, 'Charge 2−'], [-3, 'Charge 3−']];
    groups.forEach(function (gp) {
      var list = Chem.POLYATOMICS.filter(function (p) { return p.charge === gp[0]; });
      var ul = h('ul', { class: 'u5-poly-list' });
      list.forEach(function (p) {
        var nm = p.name + (p.alt ? ' (' + p.alt + ')' : '');
        ul.appendChild(h('li', {}, [h('span', { class: 'pn', text: nm }), h('span', { class: 'pf', html: ionHTML(p.key, p.charge) })]));
      });
      box.appendChild(h('div', { class: 'panel panel-pad u5-poly-card' }, [h('h4', { text: gp[1] }), ul]));
    });
  }

  /* =========================================================
     Tool 2: Swap-and-Drop builder (+ reverse mode)
     ========================================================= */
  var CAT_FIXED = ['Li', 'Na', 'K', 'Rb', 'Cs', 'Be', 'Mg', 'Ca', 'Sr', 'Ba', 'Al', 'Zn', 'Ag'];
  var CAT_MULTI = ['Ti', 'V', 'Cr', 'Mn', 'Fe', 'Co', 'Ni', 'Cu', 'Sn', 'Pb', 'Hg', 'Au'];
  var AN_MONO = ['F', 'Cl', 'Br', 'I', 'O', 'S', 'N', 'P'];

  function catOf(sym, charge) {
    if (sym === 'NH4') return { formula: 'NH4', charge: 1, name: 'ammonium', poly: true };
    var el = Chem.el(sym);
    return { formula: sym, charge: charge != null ? charge : el.charges[0], name: el.name, poly: false, el: el };
  }
  function anOf(key) {
    if (AN_MONO.indexOf(key) >= 0) { var el = Chem.el(key); return { formula: key, charge: el.charge, name: Chem.anionName(key), poly: false }; }
    var p = Chem.polyatomic(key);
    return { formula: p.key, charge: p.charge, name: p.name, poly: true, alt: p.alt };
  }

  function initBuilder() {
    var selC = $('u5-s-cat'), selA = $('u5-s-an'), selQ = $('u5-s-charge'), out = $('u5-s-out'), fq = $('u5-s-chargewrap');
    if (!selC || !selA || !out) return;
    var gFix = h('optgroup', { label: 'Metals with one common charge' });
    CAT_FIXED.forEach(function (sy) { var e = Chem.el(sy); gFix.appendChild(h('option', { value: sy, text: e.name + ' (' + sy + sgn(e.charges[0]) + ')' })); });
    var gMul = h('optgroup', { label: 'Metals with more than one charge (Roman numeral)' });
    CAT_MULTI.forEach(function (sy) { var e = Chem.el(sy); gMul.appendChild(h('option', { value: sy, text: e.name + ' (' + sy + ')' })); });
    var gPol = h('optgroup', { label: 'Polyatomic cation' });
    gPol.appendChild(h('option', { value: 'NH4', text: 'Ammonium (NH₄⁺)' }));
    selC.appendChild(gFix); selC.appendChild(gMul); selC.appendChild(gPol);
    var aMono = h('optgroup', { label: 'Single-atom anions (-ide)' });
    AN_MONO.forEach(function (sy) { var e = Chem.el(sy); aMono.appendChild(h('option', { value: sy, text: Chem.anionName(sy) + ' (' + ionText(sy, e.charge) + ')' })); });
    var aPol = h('optgroup', { label: 'Polyatomic anions' });
    Chem.POLYATOMICS.forEach(function (p) { if (p.charge < 0) aPol.appendChild(h('option', { value: p.key, text: p.name + ' (' + ionText(p.key, p.charge) + ')' })); });
    selA.appendChild(aMono); selA.appendChild(aPol);
    selC.value = 'Fe'; selA.value = 'O';

    function fillCharges() {
      var sy = selC.value;
      var multi = sy !== 'NH4' && Chem.el(sy).charges.length > 1;
      if (fq) fq.hidden = !multi;
      if (selQ) {
        var keep = selQ.value;
        selQ.textContent = '';
        if (multi) {
          Chem.el(sy).charges.forEach(function (c) { selQ.appendChild(h('option', { value: String(c), text: sgn(c) })); });
          if (keep && Chem.el(sy).charges.indexOf(parseInt(keep, 10)) >= 0) selQ.value = keep;
          else if (Chem.el(sy).charges.indexOf(3) >= 0) selQ.value = '3';
        }
      }
    }

    function cross(cat, an, cs, as) {
      var svg = s('svg', { viewBox: '0 0 320 128', class: 'u5-cross-svg', role: 'img', 'aria-label': 'Swap and drop: the charge number of ' + cat.name + ' (' + Math.abs(cat.charge) + ') becomes the subscript of the anion, and the charge number of the anion (' + Math.abs(an.charge) + ') becomes the subscript of the cation.' });
      function t(x, y, txt, cls) { var e = s('text', { x: x, y: y, 'text-anchor': 'middle', class: cls }); e.textContent = txt; return e; }
      svg.appendChild(t(90, 62, sub(cat.formula), 'u5-cf'));
      svg.appendChild(t(230, 62, sub(an.formula), 'u5-cf'));
      svg.appendChild(t(90, 24, Math.abs(cat.charge) + (cat.charge > 0 ? '+' : MINUS), 'u5-cc'));
      svg.appendChild(t(230, 24, Math.abs(an.charge) + (an.charge > 0 ? '+' : MINUS), 'u5-cc'));
      svg.appendChild(s('line', { x1: 100, y1: 32, x2: 220, y2: 86, class: 'u5-cl' }));
      svg.appendChild(s('line', { x1: 220, y1: 32, x2: 100, y2: 86, class: 'u5-cl' }));
      svg.appendChild(s('circle', { cx: 90, cy: 102, r: 14, class: 'u5-cb' }));
      svg.appendChild(s('circle', { cx: 230, cy: 102, r: 14, class: 'u5-cb' }));
      svg.appendChild(t(90, 108, String(cs), 'u5-cn'));
      svg.appendChild(t(230, 108, String(as), 'u5-cn'));
      return svg;
    }

    function build() {
      fillCharges();
      var sy = selC.value;
      var cat = sy === 'NH4' ? catOf('NH4') : catOf(sy, selQ && selQ.value ? parseInt(selQ.value, 10) : null);
      var an = anOf(selA.value);
      var c = Math.abs(cat.charge), a = Math.abs(an.charge);
      var g = Chem.gcd(c, a);
      var cs = a, as = c;               // after swap
      var cr = cs / g, ar = as / g;     // after reduce
      var formula = Chem.ionicFormula({ formula: cat.formula, charge: cat.charge }, { formula: an.formula, charge: an.charge });
      var name = Chem.nameIonic(formula);
      out.textContent = '';
      var steps = h('ol', { class: 'u5-steps' });
      function li(title, html) { steps.appendChild(h('li', { html: '<strong>' + title + '</strong> ' + html })); }
      li('1. Write each ion with its charge.', ionHTML(cat.formula, cat.charge) + ' and ' + ionHTML(an.formula, an.charge) + (cat.el && cat.el.needsRoman ? '. <span class="muted">The Roman numeral decides the metal’s charge: ' + ROMAN[c] + ' = +' + c + '.</span>' : '.'));
      var crossBox = h('div', { class: 'u5-cross' });
      crossBox.appendChild(cross(cat, an, cs, as));
      li('2. Swap and drop.', 'Each charge number becomes the <em>other</em> ion’s subscript. Drop the + and − signs.');
      steps.lastChild.appendChild(crossBox);
      steps.lastChild.appendChild(h('p', { html: 'Result so far: ' + Chem.esc(cat.formula) + '<sub>' + cs + '</sub> ' + Chem.esc(an.formula) + '<sub>' + as + '</sub>' }));
      if (g > 1) li('3. Reduce.', 'Both subscripts (' + cs + ' and ' + as + ') can be divided by ' + g + ', so the ratio becomes ' + cr + ' : ' + ar + '.');
      else li('3. Reduce.', 'The subscripts ' + cs + ' and ' + as + ' cannot be reduced, so nothing changes.');
      var parts = [];
      if (cr === 1 && ar === 1) parts.push('A subscript of 1 is never written.');
      else if (cr === 1 || ar === 1) parts.push('A subscript of 1 is not written.');
      var needParen = (cat.poly && cr > 1) || (an.poly && ar > 1);
      if (needParen) parts.push('A polyatomic ion that needs a subscript goes in <strong>parentheses</strong>.');
      else if (cat.poly || an.poly) parts.push('Only one of the polyatomic ion is needed, so no parentheses.');
      li('4. Clean up.', parts.length ? parts.join(' ') : 'Nothing else to change.');
      out.appendChild(steps);
      out.appendChild(h('div', { class: 'u5-result' }, [
        h('div', { html: '<span class="label">Formula</span><span class="u5-final">' + Chem.formulaHTML(formula) + '</span>' }),
        h('div', { html: '<span class="label">Name</span><span class="u5-final-name">' + Chem.esc(name || '') + '</span>' })
      ]));
      var alt = an.alt && name ? ' (also called ' + Chem.esc(name.replace(an.name, an.alt)) + ')' : '';
      if (alt) out.appendChild(h('p', { class: 'small muted', html: 'Some books call ' + Chem.esc(an.name) + ' by another name' + alt + '.' }));
    }
    [selC, selA, selQ].forEach(function (sel) { if (sel) sel.addEventListener('change', build); });
    build();

    /* ---- reverse mode: formula -> name ---- */
    var inp = $('u5-r-in'), go = $('u5-r-go'), rout = $('u5-r-out');
    if (!inp || !go || !rout) return;
    function reverse() {
      var txt = inp.value.trim();
      rout.textContent = '';
      if (!txt) { rout.appendChild(h('p', { class: 'tool-error', text: 'Type a formula first, like Fe2O3 or Ca(NO3)2.' })); return; }
      var sp = Chem.splitIonic(txt);
      if (!sp) {
        rout.appendChild(h('p', { class: 'tool-error', text: 'I could not read that as an ionic compound. Use capital letters and plain numbers (like Fe2O3), a metal or NH4 first, then a nonmetal or a polyatomic ion.' }));
        return;
      }
      var cat = sp.cation, an = sp.anion;
      var total = an.count * Math.abs(an.charge);
      var ul = h('ol', { class: 'u5-steps' });
      function li(t, html) { ul.appendChild(h('li', { html: '<strong>' + t + '</strong> ' + html })); }
      var catEl = cat.kind === 'atom' ? Chem.el(cat.key) : null;
      li('1. Split it into the cation (metal) and the anion.', 'Cation: ' + Chem.formulaHTML(cat.formula) + ' (' + cat.count + ' of them). Anion: ' + Chem.formulaHTML(an.formula) + ' (' + an.count + ' of them).');
      li('2. Find the total charge of the anions.', an.count + ' × (' + sgn(an.charge) + ') = ' + sgn(-total) + '. The positive charge must cancel it, so the total positive charge is +' + total + '.');
      var cc = total / cat.count;
      if (catEl && catEl.needsRoman) {
        li('3. Divide by the number of metal atoms (un-cross).', '+' + total + ' ÷ ' + cat.count + ' ' + Chem.esc(cat.formula) + ' = <strong>+' + cc + '</strong> for each ' + Chem.esc(cat.formula) + '. ' + Chem.esc(catEl.name) + ' can have more than one charge, so we write the charge as a Roman numeral: <strong>' + ROMAN[cc] + '</strong>.');
      } else {
        li('3. Check the metal’s charge.', cat.mismatch
          ? Chem.esc(cat.name) + ' always forms ' + sgn(catEl.charge) + ', but this formula would need +' + cc + '. That does not match.'
          : Chem.esc(cat.name) + ' always forms ' + sgn(cc) + '. +' + total + ' ÷ ' + cat.count + ' = +' + cc + ', which matches. No Roman numeral is needed.');
      }
      rout.appendChild(ul);
      if (cat.mismatch) {
        rout.appendChild(h('p', { class: 'tool-error', text: 'Warning: ' + cat.name + ' normally forms ' + (catEl && catEl.charge != null ? sgn(catEl.charge) : '') + ', but this formula would need +' + cc + '. Check the subscripts.' }));
        return;
      }
      var nm = Chem.nameIonic(txt);
      rout.appendChild(h('div', { class: 'u5-result' }, [h('div', { html: '<span class="label">Name</span><span class="u5-final-name">' + Chem.esc(nm || '') + '</span>' })]));
    }
    go.addEventListener('click', reverse);
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); reverse(); } });
    document.querySelectorAll('[data-u5-ex]').forEach(function (b) {
      b.addEventListener('click', function () { inp.value = b.getAttribute('data-u5-ex'); reverse(); });
    });
    reverse();
  }

  /* =========================================================
     Tool 3: Naming drill
     ========================================================= */
  var T1_CATS = ['Li', 'Na', 'K', 'Rb', 'Cs', 'Be', 'Mg', 'Ca', 'Sr', 'Ba', 'Al', 'Zn', 'Ag'];
  var T2_ANIONS = ['NO3', 'SO4', 'CO3', 'PO4', 'OH', 'C2H3O2', 'HCO3', 'ClO3', 'MnO4', 'CN', 'SO3', 'NO2', 'CrO4'];
  var T3_CATS = [['Fe', 2], ['Fe', 3], ['Cu', 1], ['Cu', 2], ['Sn', 2], ['Sn', 4], ['Pb', 2], ['Pb', 4], ['Co', 2], ['Co', 3], ['Ni', 2], ['Cr', 3], ['Mn', 2], ['Mn', 4], ['Hg', 2], ['Ti', 4], ['V', 3], ['Au', 3]];
  var T3_ANIONS = ['O', 'S', 'Cl', 'Br', 'I', 'N', 'P', 'NO3', 'SO4', 'OH', 'CO3', 'PO4'];

  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function makeCompound(tier) {
    for (var tries = 0; tries < 50; tries++) {
      var cat, an;
      if (tier === 1) { cat = catOf(pick(T1_CATS)); an = anOf(pick(AN_MONO)); }
      else if (tier === 2) {
        if (Math.random() < 0.25) { cat = catOf('NH4'); an = anOf(pick(AN_MONO.concat(T2_ANIONS))); }
        else { cat = catOf(pick(T1_CATS)); an = anOf(pick(T2_ANIONS)); }
      } else { var tc = pick(T3_CATS); cat = catOf(tc[0], tc[1]); an = anOf(pick(T3_ANIONS)); }
      var formula = Chem.ionicFormula({ formula: cat.formula, charge: cat.charge }, { formula: an.formula, charge: an.charge });
      var name = Chem.nameIonic(formula);
      var sp = Chem.splitIonic(formula);
      if (!name || !sp || sp.cation.charge !== cat.charge || sp.cation.mismatch) continue;
      var names = [name];
      if (an.alt) names.push(name.replace(an.name, an.alt));
      return { formula: formula, name: name, names: names, cat: cat, an: an, tier: tier };
    }
    return null;
  }

  function explainN2F(q) {
    var c = Math.abs(q.cat.charge), a = Math.abs(q.an.charge);
    var g = Chem.gcd(c, a);
    return ionHTML(q.cat.formula, q.cat.charge) + ' + ' + ionHTML(q.an.formula, q.an.charge) + ': swap and drop gives ' + Chem.esc(q.cat.formula) + '<sub>' + a + '</sub>' + Chem.esc(q.an.formula) + '<sub>' + c + '</sub>' +
      (g > 1 ? ', reduce by ' + g : '') + ', so the formula is <strong>' + Chem.formulaHTML(q.formula) + '</strong>.';
  }
  function explainF2N(q) {
    var sp = Chem.splitIonic(q.formula);
    var total = sp.anion.count * Math.abs(sp.anion.charge);
    var cc = total / sp.cation.count;
    var el = sp.cation.kind === 'atom' ? Chem.el(sp.cation.key) : null;
    var t = 'Anion charge: ' + sp.anion.count + ' × (' + sgn(sp.anion.charge) + ') = ' + sgn(-total) + '. ';
    if (el && el.needsRoman) t += '+' + total + ' ÷ ' + sp.cation.count + ' ' + Chem.esc(sp.cation.key) + ' = +' + cc + ', so the metal needs the Roman numeral ' + ROMAN[cc] + '. ';
    else t += 'The ' + (el ? 'metal' : 'cation') + ' always forms ' + sgn(cc) + ', so no Roman numeral. ';
    return t + 'Name: <strong>' + Chem.esc(q.name) + '</strong>.';
  }

  function initDrill() {
    var card = $('u5-d-q'), form = $('u5-d-form'), inp = $('u5-d-in'), msg = $('u5-d-msg'), next = $('u5-d-next'), score = $('u5-d-score');
    if (!card || !form || !inp || !msg) return;
    var tier = 1, dir = 'both';
    var cur = null, answered = false, right = 0, total = 0, streak = 0;
    var best = Guide.store.get('u5-drill-best', 0);

    function updScore() {
      if (score) score.textContent = 'Score: ' + right + ' of ' + total + ' · streak ' + streak + ' · best streak ' + best;
    }
    function newQ(focusIt) {
      var t = tier === 'mix' ? 1 + Math.floor(Math.random() * 3) : tier;
      var q = makeCompound(t);
      if (!q) return;
      q.dir = dir === 'both' ? (Math.random() < 0.5 ? 'n2f' : 'f2n') : dir;
      cur = q; answered = false;
      inp.value = '';
      inp.classList.remove('is-good', 'is-bad');
      msg.className = 'msg'; msg.textContent = '';
      if (next) next.hidden = true;
      var tierLabel = '<span class="u5-tag">Tier ' + q.tier + '</span> ';
      if (q.dir === 'n2f') {
        card.innerHTML = tierLabel + '<span class="u5-prompt">Write the formula for <strong>' + Chem.esc(q.name) + '</strong></span>';
        inp.setAttribute('placeholder', 'e.g. Ca(NO3)2');
        inp.setAttribute('aria-label', 'Formula');
      } else {
        card.innerHTML = tierLabel + '<span class="u5-prompt">Name this compound: <strong class="u5-bigf">' + Chem.formulaHTML(q.formula) + '</strong></span>';
        inp.setAttribute('placeholder', 'e.g. iron (III) oxide');
        inp.setAttribute('aria-label', 'Name');
      }
      if (focusIt === true) inp.focus();
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!cur) return;
      if (answered) { newQ(true); return; }
      var v = inp.value.trim();
      if (!v) { msg.className = 'msg info'; msg.textContent = 'Type an answer first.'; return; }
      var ok;
      if (cur.dir === 'n2f') ok = Chem.sameFormula(v, cur.formula);
      else ok = cur.names.some(function (n) { return Guide.normText(n) === Guide.normText(v); });
      answered = true; total++;
      inp.classList.toggle('is-good', ok); inp.classList.toggle('is-bad', !ok);
      if (ok) {
        right++; streak++;
        if (streak > best) { best = streak; Guide.store.set('u5-drill-best', best); }
        msg.className = 'msg good'; msg.textContent = '✓ Correct!';
      } else {
        streak = 0;
        msg.className = 'msg bad';
        msg.innerHTML = '✗ Not quite. ' + (cur.dir === 'n2f' ? explainN2F(cur) : explainF2N(cur));
      }
      if (next) { next.hidden = false; next.focus(); }
      updScore();
    });
    if (next) next.addEventListener('click', function () { newQ(true); });
    document.querySelectorAll('[data-u5-tier]').forEach(function (b) {
      b.addEventListener('click', function () {
        var v = b.getAttribute('data-u5-tier');
        tier = v === 'mix' ? 'mix' : parseInt(v, 10);
        document.querySelectorAll('[data-u5-tier]').forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
        newQ(true);
      });
    });
    document.querySelectorAll('[data-u5-dir]').forEach(function (b) {
      b.addEventListener('click', function () {
        dir = b.getAttribute('data-u5-dir');
        document.querySelectorAll('[data-u5-dir]').forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
        newQ(true);
      });
    });
    updScore();
    newQ(false);
  }

  initTable();
  initPoly();
  initBuilder();
  initDrill();
}());
