/* Unit 3 — Tool 4: the interactive Mole Map ("Your handy guide when traveling the stoichiometry express").
   Needs chem.js, guide.js and unit.js (window.U3). Chem.stoich returns the same letters as the map:
   A and D = 6.02 × 10^23, B and E = molar mass, C = mole ratio. */
(function (root) {
  'use strict';
  var U3 = root.U3, Chem = root.Chem, Guide = root.Guide;
  if (!U3 || !U3.$ || !Chem || !Guide) return;
  var $ = U3.$, esc = Chem.esc, fHTML = Chem.formulaHTML;
  var map = $('mm-map');
  if (!map) return;

  var amtIn = $('mm-amt'), gUnit = $('mm-gunit'), gSel = $('mm-given'), wUnit = $('mm-wunit'), wSel = $('mm-want');
  var startBtn = $('mm-start'), quizBtn = $('mm-quiz'), chainBox = $('mm-chain'), stepsBox = $('mm-steps'), quizBox = $('mm-quizbox');
  var nextBtn = $('mm-next'), allBtn = $('mm-all'), resetBtn = $('mm-reset'), msg = $('mm-msg'), err = $('mm-input-error');

  var NODE = { 'g A': 'gA', 'mol A': 'mA', 'particles A': 'pA', 'g B': 'gB', 'mol B': 'mB', 'particles B': 'pB' };
  var COL = { pA: 1, mA: 3, gA: 5, pB: 1, mB: 3, gB: 5 };
  var KIND = { p: 'particles', m: 'moles', g: 'grams' };
  var prep = null, r = null, nodes = [], k = 0, quiz = false, g = null, w = null, same = false, firstTry = 0, wrongNow = false;

  function nodeName(id) {
    var f = id[1] === 'A' ? g.formula : (same ? g.formula : w.formula);
    var word = id[0] === 'p' ? Chem.particleWordFor(f) : KIND[id[0]];
    return word + ' of ' + fHTML(f);
  }
  function setSlots() {
    var fA = g.formula, fB = same ? g.formula : w.formula;
    map.querySelectorAll('[data-slot]').forEach(function (el) {
      var s = el.getAttribute('data-slot');
      if (s === 'fA') el.innerHTML = fHTML(fA);
      else if (s === 'fB') el.innerHTML = fHTML(fB);
      else if (s === 'lB') el.innerHTML = Chem.molarMass(fA).total.toFixed(2) + ' g';
      else if (s === 'lE') el.innerHTML = Chem.molarMass(fB).total.toFixed(2) + ' g';
      else if (s === 'lC') el.innerHTML = same ? '—' : w.coef + ' : ' + g.coef;
      else if (s === 'wA') el.textContent = Chem.particleWordFor(fA);
      else if (s === 'wB') el.textContent = Chem.particleWordFor(fB);
    });
  }

  function compute() {
    if (!prep) return;
    if (err) { err.hidden = true; err.textContent = ''; }
    g = prep.species[+gSel.value]; w = prep.species[+wSel.value];
    if (!g || !w) return;
    same = g.index === w.index;
    var amt = Chem.readNumber(amtIn.value);
    if (!(amt > 0)) { showInputError('Type a positive amount, like 56.0 or 1.50 x 10^24.'); return; }
    if (same && gUnit.value === wUnit.value) { showInputError('Pick a different unit to find, or a different chemical B.'); return; }
    r = Chem.stoich({ given: { formula: g.formula, amount: amt, unit: gUnit.value, coef: g.coef }, want: { formula: w.formula, unit: wUnit.value, coef: w.coef } });
    nodes = r.path.map(function (p) { return NODE[p]; });
    k = 0; firstTry = 0; wrongNow = false;
    setSlots();
    map.classList.toggle('is-same', same);
    render();
  }
  function showInputError(t) {
    r = null;
    if (err) { err.textContent = t; err.hidden = false; }
    map.querySelectorAll('.is-lit, .is-here, .is-goal').forEach(function (n) { n.classList.remove('is-lit', 'is-here', 'is-goal'); });
    chainBox.innerHTML = ''; stepsBox.innerHTML = ''; quizBox.innerHTML = ''; msg.textContent = '';
  }

  function arrowFor(from, to) {
    if (from[1] !== to[1]) return '↓';
    return COL[to] > COL[from] ? '→' : '←';
  }
  function factorText(i) {
    var fa = r.factors[i], from = nodes[i], to = nodes[i + 1];
    var head = '<strong>' + nodeName(from) + ' → ' + nodeName(to) + '.</strong> ';
    var L = fa.letter;
    if (L === 'C') return head + 'Use the mole ratio from the coefficients: ' + fa.top.value + ' mol ' + fHTML(fa.top.formula) + ' for every ' + fa.bottom.value + ' mol ' + fHTML(fa.bottom.formula) + '. Wanted on top, given on the bottom. This is the only way to cross from A to B.';
    if (L === 'B' || L === 'E') {
      var f = fa.top.unit === 'g' ? fa.top.formula : fa.bottom.formula;
      var mm = Chem.molarMass(f).total.toFixed(2);
      return head + (fa.top.unit === 'g' ? 'Multiply by' : 'Divide by') + ' the molar mass: 1 mol ' + fHTML(f) + ' = ' + mm + ' g ' + fHTML(f) + '.';
    }
    var pf = fa.top.unit === 'mol' ? fa.bottom : fa.top;
    return head + '1 mol ' + fHTML(pf.formula) + ' = 6.02 × 10<sup>23</sup> ' + esc(pf.unit) + '.';
  }

  function render() {
    if (!r) return;
    var done = k >= r.factors.length;
    map.querySelectorAll('[data-node]').forEach(function (n) {
      var idx = nodes.indexOf(n.getAttribute('data-node'));
      n.classList.toggle('is-lit', idx >= 0 && idx <= k);
      n.classList.toggle('is-here', idx === k);
      n.classList.toggle('is-goal', idx === nodes.length - 1 && !done);
    });
    map.querySelectorAll('[data-link]').forEach(function (l) {
      var letter = l.getAttribute('data-link'), lit = false, dir = '';
      for (var i = 0; i < k; i++) if (r.factors[i].letter === letter) { lit = true; dir = arrowFor(nodes[i], nodes[i + 1]); }
      l.classList.toggle('is-lit', lit);
      var a = l.querySelector('.u3-dir');
      if (a) a.textContent = dir;
    });
    chainBox.innerHTML = U3.chainHTML(r, { upto: k });
    var html = '<li class="u3-trip-start"><span class="u3-badge u3-badge-start" aria-hidden="true">★</span><span><strong>Start:</strong> you are given ' + U3.num(r.start.value) + ' ' + esc(r.start.unit) + ' ' + fHTML(r.start.formula) +
      '. Goal: ' + nodeName(nodes[nodes.length - 1]) + '. Path: ' + nodes.map(function (n) { return n[0] === 'p' ? 'Particles ' + n[1] : (n[0] === 'm' ? 'Moles ' + n[1] : 'Grams ' + n[1]); }).join(' → ') + '.</span></li>';
    for (var i = 0; i < k; i++) html += '<li><span class="u3-badge" aria-hidden="true">' + r.factors[i].letter + '</span><span><span class="sr-only">Step ' + r.factors[i].letter + ': </span>' + factorText(i) + '</span></li>';
    stepsBox.innerHTML = html;
    nextBtn.hidden = done || quiz;
    allBtn.hidden = done;
    resetBtn.hidden = k === 0;
    if (done) {
      quizBox.innerHTML = '';
      msg.className = 'msg good';
      msg.innerHTML = '✓ Answer: ' + U3.num(r.answer) + ' ' + esc(r.answerUnit) + ' ' + fHTML(same ? g.formula : w.formula) + ' (3 significant figures)' +
        (quiz ? ' · You picked ' + firstTry + ' of ' + r.factors.length + ' steps right on the first try.' : '');
    } else {
      msg.className = 'msg info';
      msg.textContent = k === 0 ? (quiz ? 'Pick the first conversion factor.' : 'Press Next step to add the first conversion factor.') : 'Step ' + k + ' of ' + r.factors.length + ' done.';
      if (quiz) askQuiz(); else quizBox.innerHTML = '';
    }
  }

  /* ---------- quiz mode ---------- */
  function choiceList() {
    var fA = g.formula, fB = same ? g.formula : w.formula;
    var list = [
      { L: 'A', html: '6.02 × 10<sup>23</sup> — particles ⇄ moles of ' + fHTML(fA) },
      { L: 'B', html: Chem.molarMass(fA).total.toFixed(2) + ' g — molar mass of ' + fHTML(fA) }
    ];
    if (!same) {
      list.push({ L: 'C', html: 'mole ratio ' + w.coef + ' mol ' + fHTML(fB) + ' / ' + g.coef + ' mol ' + fHTML(fA) });
      list.push({ L: 'D', html: '6.02 × 10<sup>23</sup> — particles ⇄ moles of ' + fHTML(fB) });
      list.push({ L: 'E', html: Chem.molarMass(fB).total.toFixed(2) + ' g — molar mass of ' + fHTML(fB) });
    }
    return list;
  }
  function whyWrong(L) {
    var here = nodes[k], need = r.factors[k].letter, onA = here[1] === 'A';
    var goal = nodes[nodes.length - 1];
    if (onA && here !== 'mA' && L === 'C') return 'You can only cross from A to B at moles. First change ' + nodeName(here) + ' into moles.';
    if (onA && !same && (L === 'D' || L === 'E')) return L + ' belongs to chemical B (' + fHTML(w.formula) + '). You are still on chemical A\'s row.';
    if (here === 'gA' && L === 'A') return 'A connects particles and moles. You have grams, so you need the molar mass.';
    if (here === 'pA' && L === 'B') return 'B connects grams and moles. You have particles, so you need 6.02 × 10<sup>23</sup>.';
    if (here === 'mA' && (L === 'A' || L === 'B') && need === 'C') return 'You already have moles of ' + fHTML(g.formula) + '. To reach ' + fHTML(w.formula) + ', cross with the mole ratio.';
    if (here === 'mA' && same) return 'You want ' + nodeName(goal) + '. Pick the conversion that goes there.';
    if (!onA && L === 'C') return 'You already crossed to ' + fHTML(w.formula) + '. Now go from moles to ' + (goal[0] === 'g' ? 'grams' : 'particles') + '.';
    if (!onA && (L === 'A' || L === 'B')) return L + ' belongs to chemical A. You are on chemical B\'s row now.';
    if (!onA && (L === 'D' || L === 'E')) return L === 'D' ? 'D goes to particles, but you want grams. Use the molar mass (E).' : 'E goes to grams, but you want particles. Use 6.02 × 10<sup>23</sup> (D).';
    return 'Not quite. You are at ' + nodeName(here) + '. Where does the path go next?';
  }
  function askQuiz() {
    wrongNow = false;
    var here = nodes[k];
    quizBox.innerHTML = '';
    var q = Guide.h('p', { class: 'u3-quiz-q', html: '<strong>Which conversion comes next?</strong> You are at ' + nodeName(here) + '.' });
    var ul = Guide.h('ul', { class: 'u3-quiz-opts' });
    var fb = Guide.h('p', { class: 'msg', 'aria-live': 'polite' });
    choiceList().forEach(function (c) {
      var b = Guide.h('button', { type: 'button', class: 'mcq-opt u3-quiz-opt', html: '<span class="u3-badge" aria-hidden="true">' + c.L + '</span><span><span class="sr-only">' + c.L + ': </span>' + c.html + '</span>' });
      b.addEventListener('click', function () {
        if (c.L === r.factors[k].letter) {
          if (!wrongNow) firstTry++;
          k++;
          render();
          var live = msg;
          if (k < r.factors.length && live) { live.className = 'msg good'; live.textContent = '✓ Yes! Step ' + c.L + ' added to the chain. Step ' + k + ' of ' + r.factors.length + ' done.'; }
          var first = quizBox.querySelector('button');
          if (first) first.focus(); else if (nextBtn && !nextBtn.hidden) nextBtn.focus();
        } else {
          wrongNow = true;
          b.classList.add('is-bad');
          b.setAttribute('aria-pressed', 'true');
          b.disabled = true;
          fb.className = 'msg bad';
          fb.innerHTML = '✗ ' + whyWrong(c.L);
        }
      });
      ul.appendChild(Guide.h('li', {}, [b]));
    });
    quizBox.appendChild(q);
    quizBox.appendChild(ul);
    quizBox.appendChild(fb);
  }

  /* ---------- wiring ---------- */
  U3.equationPicker({
    select: 'mm-eq', ownWrap: 'mm-own-wrap', ownInput: 'mm-own', ownBtn: 'mm-own-go', error: 'mm-error',
    onChange: function (p) {
      prep = p;
      U3.speciesOptions(gSel, p, null, 0);
      U3.speciesOptions(wSel, p, null, p.species.length - 1);
      compute();
    }
  });
  [gSel, wSel, gUnit, wUnit].forEach(function (el) { if (el) el.addEventListener('change', compute); });
  if (amtIn) amtIn.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); compute(); } });
  if (startBtn) startBtn.addEventListener('click', compute);
  if (nextBtn) nextBtn.addEventListener('click', function () { if (r && k < r.factors.length) { k++; render(); } });
  if (allBtn) allBtn.addEventListener('click', function () { if (r) { k = r.factors.length; render(); } });
  if (resetBtn) resetBtn.addEventListener('click', function () { if (r) { k = 0; firstTry = 0; render(); (quiz ? quizBox.querySelector('button') : nextBtn).focus(); } });
  if (quizBtn) quizBtn.addEventListener('click', function () {
    quiz = !quiz;
    quizBtn.setAttribute('aria-pressed', quiz ? 'true' : 'false');
    quizBtn.textContent = quiz ? 'Quiz me: on' : 'Quiz me: off';
    if (r) { k = 0; firstTry = 0; render(); }
  });
}(typeof window !== 'undefined' ? window : this));
