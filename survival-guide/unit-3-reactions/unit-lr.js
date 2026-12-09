/* Unit 3 — Tools 5 and 6: limiting reactant lab (particle box + Mr. D's two mass→mass method) and the percent yield checker.
   Needs chem.js, guide.js and unit.js (window.U3). */
(function (root) {
  'use strict';
  var U3 = root.U3, Chem = root.Chem, Guide = root.Guide;
  if (!U3 || !U3.$ || !Chem || !Guide) return;
  var $ = U3.$, esc = Chem.esc, fHTML = Chem.formulaHTML, num = U3.num;
  var reduceMotion = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------- Tool 5a: particle box ---------- */
  (function particleBox() {
    var chips = $('lb-rxns'), eqEl = $('lb-eq'), stepWrap = $('lb-steppers'), goBtn = $('lb-go'), resetBtn = $('lb-reset');
    var before = $('lb-before'), after = $('lb-after'), legend = $('lb-legend'), out = $('lb-out');
    if (!chips || !before || !after) return;
    var RXNS = [
      { eq: '2 NO + O2 -> 2 NO2', max: [12, 8], start: [8, 3] },
      { eq: '2 CO + O2 -> 2 CO2', max: [12, 8], start: [4, 4] },
      { eq: 'N2 + 3 H2 -> 2 NH3', max: [6, 12], start: [2, 9] },
      { eq: '2 H2 + O2 -> 2 H2O', max: [12, 8], start: [10, 3] }
    ];
    var rx = null, counts = [0, 0], steppers = [], reacted = false, seed = 5;
    RXNS.forEach(function (x, i) {
      x.prep = U3.prepEquation(x.eq);
      var b = Guide.h('button', { type: 'button', class: 'chip u3-chip', 'aria-pressed': 'false', html: Chem.equationHTML(x.prep.eq, x.prep.coefs), 'data-i': String(i) });
      chips.appendChild(b);
    });
    function list(withUse) {
      var p = rx.prep, mols = [];
      var groups = Math.min(counts[0] / p.coefs[0], counts[1] / p.coefs[1]);
      [0, 1].forEach(function (j) {
        var used = withUse ? groups * p.coefs[j] : 0;
        for (var n = 0; n < counts[j]; n++) mols.push({ formula: p.species[j].formula, cls: n < used ? 'u3-used' : '' });
      });
      return mols;
    }
    function label(mols) {
      var tally = {};
      mols.forEach(function (m) { tally[m.formula] = (tally[m.formula] || 0) + 1; });
      return Object.keys(tally).map(function (f) { return tally[f] + ' ' + U3.subText(f); }).join(', ');
    }
    function drawBefore(withUse) {
      var mols = list(withUse);
      before.innerHTML = U3.boxSVG(mols, { seed: seed, label: 'Before: ' + label(mols) });
    }
    function choose(i) {
      rx = RXNS[i];
      chips.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-i') === String(i) ? 'true' : 'false'); });
      eqEl.innerHTML = Chem.equationHTML(rx.prep.eq, rx.prep.coefs);
      counts = rx.start.slice();
      stepWrap.innerHTML = '';
      steppers = [0, 1].map(function (j) {
        var sp = rx.prep.species[j], step = rx.prep.coefs[j];
        var st = U3.stepper(U3.subText(sp.formula) + ' molecules', counts[j], step, rx.max[j], function (v) { counts[j] = v; resetRun(); }, step);
        var field = Guide.h('div', { class: 'tool-field' }, [Guide.h('span', { class: 'label', html: fHTML(sp.formula) + ' molecules' + (step > 1 ? ' <span class="muted">(steps of ' + step + ')</span>' : '') }), st.el]);
        stepWrap.appendChild(field);
        return st;
      });
      legend.innerHTML = U3.legendHTML(rx.prep.species.map(function (s) { return s.formula; }));
      U3.paintDots(legend);
      seed = 5 + i * 13;
      resetRun();
    }
    function resetRun() {
      reacted = false;
      drawBefore(false);
      after.innerHTML = '<div class="u3-box-empty"><p>Press <strong>React!</strong> to run the reaction until one reactant runs out.</p></div>';
      out.innerHTML = '';
    }
    function react() {
      var p = rx.prep, A = p.species[0], B = p.species[1], P = p.species[2];
      var rA = counts[0] / p.coefs[0], rB = counts[1] / p.coefs[1];
      var groups = Math.min(rA, rB);
      var leftA = counts[0] - groups * p.coefs[0], leftB = counts[1] - groups * p.coefs[1], made = groups * p.coefs[2];
      drawBefore(true);
      var mols = [];
      for (var n = 0; n < made; n++) mols.push({ formula: P.formula, cls: 'u3-new', delay: n });
      for (n = 0; n < leftA; n++) mols.push({ formula: A.formula, cls: 'u3-left' });
      for (n = 0; n < leftB; n++) mols.push({ formula: B.formula, cls: 'u3-left' });
      after.innerHTML = U3.boxSVG(mols, { seed: seed + 3, label: 'After: ' + label(mols) + (leftA + leftB ? ' (left over: excess)' : '') });
      if (!reduceMotion) after.querySelectorAll('[data-delay]').forEach(function (g) { g.style.animationDelay = (0.08 * +g.getAttribute('data-delay')).toFixed(2) + 's'; });
      else after.querySelectorAll('.u3-new').forEach(function (g) { g.classList.add('u3-still'); });
      // explanation
      var fa = fHTML(A.formula), fb = fHTML(B.formula), fp = fHTML(P.formula);
      var need = counts[0] / p.coefs[0] * p.coefs[1];
      var html = '<p>You started with <strong>' + counts[0] + ' ' + fa + '</strong> and <strong>' + counts[1] + ' ' + fb + '</strong>. The balanced equation says ' + p.coefs[0] + ' ' + fa + ' react with ' + p.coefs[1] + ' ' + fb + '. So ' + counts[0] + ' ' + fa + ' need ' + need + ' ' + fb + ', and you have ' + counts[1] + '.</p>';
      if (rA === rB) {
        html += '<p class="u3-verdict"><strong>Exact amounts!</strong> Both reactants are used up at the same time, so neither one is in excess. ' + made + ' ' + fp + ' molecules form.</p>';
      } else {
        var lim = rA < rB ? A : B, exc = rA < rB ? B : A, left = rA < rB ? leftB : leftA;
        html += '<p class="u3-verdict"><span class="u3-tag">Limiting</span> <strong>' + fHTML(lim.formula) + '</strong> runs out first, so it decides how much product forms. ' +
          '<span class="u3-tag u3-tag-x">Excess</span> <strong>' + fHTML(exc.formula) + '</strong>: ' + left + ' molecule' + (left === 1 ? ' is' : 's are') + ' left over. ' +
          '<strong>' + made + ' ' + fp + '</strong> molecule' + (made === 1 ? '' : 's') + ' form.</p>';
      }
      html += '<p class="small muted">Check: count the atoms of each element before and after. They are the same (conservation of mass).</p>';
      out.innerHTML = html;
      reacted = true;
    }
    chips.addEventListener('click', function (e) { var b = e.target.closest('button[data-i]'); if (b) choose(+b.getAttribute('data-i')); });
    if (goBtn) goBtn.addEventListener('click', react);
    if (resetBtn) resetBtn.addEventListener('click', function () { choose(RXNS.indexOf(rx)); });
    choose(0);
  }());

  /* ---------- Tool 5b: grams — two mass→mass problems ---------- */
  (function gramsLR() {
    var l1 = $('lg-l1'), l2 = $('lg-l2'), g1 = $('lg-g1'), g2 = $('lg-g2'), prodSel = $('lg-prod'), go = $('lg-go'), out = $('lg-out');
    if (!g1 || !out) return;
    var prep = null;
    function setup(p) {
      prep = p;
      l1.innerHTML = 'Grams of ' + fHTML(p.species[0].formula);
      l2.innerHTML = 'Grams of ' + fHTML(p.species[1].formula);
      U3.speciesOptions(prodSel, p, function (s) { return s.side === 'p'; }, p.nR);
      out.innerHTML = '';
      run();
    }
    function run() {
      if (!prep) return;
      var a = Chem.readNumber(g1.value), b = Chem.readNumber(g2.value);
      if (!(a > 0) || !(b > 0)) { out.innerHTML = '<p class="tool-error">Type the grams of both reactants (positive numbers).</p>'; return; }
      var A = prep.species[0], B = prep.species[1], P = prep.species[+prodSel.value];
      function mm(s, amt, t) { return Chem.stoich({ given: { formula: s.formula, amount: amt, unit: 'g', coef: s.coef }, want: { formula: t.formula, unit: 'g', coef: t.coef } }); }
      var r1 = mm(A, a, P), r2 = mm(B, b, P);
      var tie = Chem.close(r1.answer, r2.answer, 0.001);
      var aWins = r1.answer < r2.answer;
      function card(n, s, r, win) {
        var tag = tie ? '' : (win ? '<span class="u3-tag">Limiting</span>' : '<span class="u3-tag u3-tag-x">Excess</span>');
        return '<div class="u3-lr-card' + (win && !tie ? ' is-win' : '') + '"><p class="u3-lr-cap"><span>Problem ' + n + ': start with ' + fHTML(s.formula) + '</span> ' + tag + '</p>' + U3.chainHTML(r) +
          '<p>' + fHTML(s.formula) + ' can make <strong>' + num(r.answer) + ' g ' + fHTML(P.formula) + '</strong>.</p></div>';
      }
      var html = '<div class="u3-lr-pair">' + card(1, A, r1, aWins) + card(2, B, r2, !aWins) + '</div>';
      if (tie) {
        html += '<p class="u3-verdict">Both make the same amount (' + num(r1.answer) + ' g ' + fHTML(P.formula) + '). Neither reactant is in excess: both are used up.</p>';
      } else {
        var lim = aWins ? A : B, exc = aWins ? B : A, rl = aWins ? r1 : r2, re = aWins ? r2 : r1, startExc = aWins ? b : a, startLim = aWins ? a : b;
        html += '<p class="u3-verdict">' + num(rl.answer) + ' g &lt; ' + num(re.answer) + ' g, so <strong>' + fHTML(lim.formula) + ' is the limiting reactant</strong> and the <strong>theoretical yield is ' + num(rl.answer) + ' g ' + fHTML(P.formula) + '</strong>. ' + fHTML(exc.formula) + ' is in excess. Ignore the bigger answer.</p>';
        var used = mm(lim, startLim, exc);
        var left = startExc - used.answer;
        html += '<h4 class="u3-h4">Step 3: How much ' + fHTML(exc.formula) + ' is left over?</h4><p>Work one more mass→mass problem: limiting reactant → excess reactant. That is how much excess gets <em>used</em>.</p>' + U3.chainHTML(used) +
          '<p class="formula-box">' + num(startExc) + ' g − ' + num(used.answer) + ' g = ' + num(left) + ' g ' + fHTML(exc.formula) + ' <span class="muted">left over</span></p>' +
          '<p class="small muted">start − used = left over. Your last digit may differ slightly if you round the middle steps.</p>';
      }
      out.innerHTML = html;
    }
    U3.equationPicker({
      select: 'lg-eq', ownWrap: 'lg-own-wrap', ownInput: 'lg-own', ownBtn: 'lg-own-go', error: 'lg-error',
      filter: function (p) { return p.nR === 2; }, filterMsg: 'This tool needs exactly two reactants, like A + B → C.',
      onChange: setup
    });
    if (go) go.addEventListener('click', run);
    [g1, g2].forEach(function (el) { el.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); run(); } }); });
    if (prodSel) prodSel.addEventListener('change', run);
  }());

  /* ---------- Tool 6: percent yield checker ---------- */
  (function percentYield() {
    var modeWrap = $('py-modes'), out = $('py-out');
    if (!modeWrap || !out) return;
    var panels = { both: $('py-both'), stoich: $('py-stoich'), back: $('py-back') };
    var mode = 'both';
    function setMode(m) {
      mode = m;
      modeWrap.querySelectorAll('button[data-mode]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-mode') === m ? 'true' : 'false'); });
      Object.keys(panels).forEach(function (k) { if (panels[k]) panels[k].hidden = k !== m; });
      out.innerHTML = '';
    }
    modeWrap.addEventListener('click', function (e) { var b = e.target.closest('button[data-mode]'); if (b) setMode(b.getAttribute('data-mode')); });

    function warn(pct) {
      if (pct > 100) return '<p class="tip warn"><strong>Over 100%?</strong> That can\'t really happen. It means a mistake: maybe the product was still wet or dirty, or the numbers are swapped (actual goes on top).</p>';
      return '';
    }
    function yieldBox(act, theo, label) {
      var pct = act / theo * 100;
      return '<p class="formula-box">% yield = <span class="frac"><span>' + num(act) + ' ' + label + '</span><span>' + num(theo) + ' ' + label + '</span></span> × 100 = <span class="u3-answer">' + num(pct) + '%</span></p>' + warn(pct);
    }
    function err(t) { out.innerHTML = '<p class="tool-error">' + esc(t) + '</p>'; }

    var bothGo = $('py-both-go');
    if (bothGo) bothGo.addEventListener('click', function () {
      var a = Chem.readNumber($('py-act').value), t = Chem.readNumber($('py-theo').value);
      if (!(a > 0) || !(t > 0)) return err('Type both yields as positive numbers (in grams).');
      out.innerHTML = yieldBox(a, t, 'g');
    });

    var backGo = $('py-back-go');
    if (backGo) backGo.addEventListener('click', function () {
      var t = Chem.readNumber($('py-theo3').value), p = Chem.readNumber($('py-pct').value);
      if (!(t > 0) || !(p > 0)) return err('Type the theoretical yield and the percent yield as positive numbers.');
      var a = p / 100 * t;
      out.innerHTML = '<p>Solve the % yield equation backwards: actual = (% yield ÷ 100) × theoretical.</p><p class="formula-box">actual = <span class="frac"><span>' + num(p) + '</span><span>100</span></span> × ' + num(t) + ' g = <span class="u3-answer">' + num(a) + ' g</span></p>' + warn(p);
    });

    var prep = null, gSel = $('py-given'), pSel = $('py-prod');
    U3.equationPicker({
      select: 'py-eq', ownWrap: 'py-own-wrap', ownInput: 'py-own', ownBtn: 'py-own-go', error: 'py-error',
      onChange: function (p) {
        prep = p;
        U3.speciesOptions(gSel, p, function (s) { return s.side === 'r'; }, 0);
        U3.speciesOptions(pSel, p, function (s) { return s.side === 'p'; }, p.nR);
        if (mode === 'stoich') out.innerHTML = '';
      }
    });
    var stGo = $('py-stoich-go');
    if (stGo) stGo.addEventListener('click', function () {
      if (!prep) return;
      var gg = Chem.readNumber($('py-gg').value), act = Chem.readNumber($('py-act2').value);
      if (!(gg > 0) || !(act > 0)) return err('Type the grams of reactant and the actual yield as positive numbers.');
      var G = prep.species[+gSel.value], P = prep.species[+pSel.value];
      var r = Chem.stoich({ given: { formula: G.formula, amount: gg, unit: 'g', coef: G.coef }, want: { formula: P.formula, unit: 'g', coef: P.coef } });
      out.innerHTML = '<p><strong>1. Theoretical yield</strong> (a mass→mass stoichiometry problem):</p>' + U3.chainHTML(r) +
        '<p><strong>2. Percent yield:</strong></p>' + yieldBox(act, r.answer, 'g ' + fHTML(P.formula));
    });
    setMode('both');
  }());
}(typeof window !== 'undefined' ? window : this));
