/* Part 6: Patterns & CER — interactive tools.
   chem.js and guide.js load first (window.Guide). Every tool checks that its elements exist. */
(function () {
  'use strict';
  var Guide = window.Guide;
  if (!Guide) return;
  var h = Guide.h;
  function byId(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function signed(n) { return n > 0 ? '+' + n : n < 0 ? '−' + Math.abs(n) : '0'; }

  /* ---------- 1. Pattern Finder ---------- */
  var SETS = [
    { name: '🌱 Maya: water', q: 'Maya gives bean plants more water. How tall do they grow?', xTitle: 'Water each day (mL)', yTitle: 'Plant height (cm)',
      xl: ['0 mL', '10 mL', '20 mL', '30 mL', '40 mL'], ys: [4, 8, 12, 16, 20], next: '50 mL', answer: 24, trend: 'up', yMax: 28, tick: 4, unit: 'cm' },
    { name: '🍬 Leo: temperature', q: 'Leo uses hotter and hotter water. How many seconds does the sugar take to dissolve?', xTitle: 'Water temperature (°C)', yTitle: 'Time to dissolve (s)',
      xl: ['10 °C', '20 °C', '30 °C', '40 °C'], ys: [100, 80, 60, 40], next: '50 °C', answer: 20, trend: 'down', yMax: 120, tick: 20, unit: 's' },
    { name: '🏀 Sam: drop height', q: 'Sam drops a ball from higher and higher. How high does it bounce?', xTitle: 'Drop height (cm)', yTitle: 'Bounce height (cm)',
      xl: ['25 cm', '50 cm', '75 cm', '100 cm'], ys: [20, 40, 60, 80], next: '125 cm', answer: 100, trend: 'up', yMax: 120, tick: 20, unit: 'cm' },
    { name: '🎨 Leo: cup color', q: 'Leo uses cups of different colors. All the water is 30 °C. How many seconds does the sugar take?', xTitle: 'Cup color (all 30 °C)', yTitle: 'Time to dissolve (s)',
      xl: ['red', 'blue', 'green', 'yellow'], ys: [60, 60, 60, 60], next: 'white', answer: 60, trend: 'same', yMax: 80, tick: 20, unit: 's' }
  ];
  var TRENDS = [['up', 'Increases ↗'], ['down', 'Decreases ↘'], ['same', 'Stays the same →']];
  var TREND_WORD = { up: 'go up', down: 'go down', same: 'stay the same' };

  function graphSVG(ds, guess, showAnswer) {
    var x0 = 80, x1 = 545, y0 = 270, ph = 240, k = ph / ds.yMax;
    var n = ds.ys.length, slots = n + 1, slotW = (x1 - x0 - 10) / slots, barW = Math.min(56, slotW * 0.62);
    function bx(i) { return x0 + 10 + slotW * i + (slotW - barW) / 2; }
    function cx(i) { return x0 + 10 + slotW * i + slotW / 2; }
    function yv(v) { return y0 - Math.max(0, Math.min(v, ds.yMax * 1.04)) * k; }
    var label = 'Bar graph. Bottom: ' + ds.xTitle + '. Side: ' + ds.yTitle + '. ' +
      ds.xl.map(function (x, i) { return x + ', ' + ds.ys[i] + ' ' + ds.unit; }).join('; ') + '. The last bar, ' + ds.next + ', is ' +
      (guess == null ? 'empty. You predict it.' : 'your prediction: ' + guess + ' ' + ds.unit + '.');
    var s = '<svg class="p6-svg" viewBox="0 0 560 350" role="img" aria-label="' + esc(label) + '">';
    s += '<g class="p6-grid">';
    for (var v = ds.tick; v <= ds.yMax; v += ds.tick) s += '<line x1="' + x0 + '" y1="' + yv(v) + '" x2="' + x1 + '" y2="' + yv(v) + '"/>';
    s += '</g><g class="p6-ticks">';
    for (v = 0; v <= ds.yMax; v += ds.tick) s += '<text x="70" y="' + (yv(v) + 6) + '">' + v + '</text>';
    s += '</g>';
    for (var i = 0; i < n; i++) {
      s += '<rect class="p6-b' + i + '" x="' + bx(i) + '" y="' + yv(ds.ys[i]) + '" width="' + barW + '" height="' + (y0 - yv(ds.ys[i])) + '"/>';
      s += '<text class="p6-val" x="' + cx(i) + '" y="' + (yv(ds.ys[i]) - 8) + '">' + ds.ys[i] + '</text>';
    }
    var good = guess != null && guess === ds.answer;
    if (showAnswer && !good) {
      s += '<rect class="p6-answer" x="' + bx(n) + '" y="' + yv(ds.answer) + '" width="' + barW + '" height="' + (y0 - yv(ds.answer)) + '"/>';
    }
    if (guess == null) {
      s += '<rect class="p6-empty" x="' + bx(n) + '" y="' + (y0 - 60) + '" width="' + barW + '" height="60"/><text class="p6-val" x="' + cx(n) + '" y="' + (y0 - 70) + '">?</text>';
    } else {
      s += '<rect class="p6-guess ' + (good ? 'is-good' : 'is-bad') + '" x="' + bx(n) + '" y="' + yv(guess) + '" width="' + barW + '" height="' + (y0 - yv(guess)) + '"/>';
      s += '<text class="p6-val" x="' + cx(n) + '" y="' + (yv(guess) - 8) + '">' + (good ? '✓ ' : '') + guess + '</text>';
      if (showAnswer && !good) s += '<text class="p6-val p6-ans-t" x="' + cx(n) + '" y="' + (yv(ds.answer) + 22) + '">' + ds.answer + '</text>';
    }
    s += '<line class="p6-axis" x1="' + x0 + '" y1="' + y0 + '" x2="' + x1 + '" y2="' + y0 + '"/><line class="p6-axis" x1="' + x0 + '" y1="20" x2="' + x0 + '" y2="' + y0 + '"/>';
    s += '<g class="p6-xl">';
    ds.xl.concat([ds.next]).forEach(function (x, j) { s += '<text x="' + cx(j) + '" y="294">' + esc(x) + '</text>'; });
    s += '</g><text class="p6-axt" x="312" y="330">' + esc(ds.xTitle) + '</text>';
    s += '<text class="p6-axt" x="22" y="145" transform="rotate(-90 22 145)">' + esc(ds.yTitle) + '</text>';
    return s + '</svg>';
  }

  (function finder() {
    var chips = byId('p6-find-chips'), q = byId('p6-find-q'), graph = byId('p6-find-graph'), trendBox = byId('p6-find-trend'),
      trendOut = byId('p6-find-trend-out'), ask = byId('p6-find-ask'), label = byId('p6-find-label'), num = byId('p6-find-num'),
      go = byId('p6-find-go'), out = byId('p6-find-out');
    if (!chips || !q || !graph || !trendBox || !trendOut || !num || !go || !out) return;
    var cur = 0, tries = 0, setBtns = [], trendBtns = [];
    function load(i) {
      cur = i; tries = 0;
      var ds = SETS[i];
      setBtns.forEach(function (b, j) { b.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
      trendBtns.forEach(function (b) { b.setAttribute('aria-pressed', 'false'); b.classList.remove('is-good', 'is-bad'); });
      q.textContent = ds.q;
      graph.innerHTML = graphSVG(ds, null, false);
      trendOut.textContent = ''; trendOut.className = 'p6-out';
      out.textContent = ''; out.className = 'p6-out';
      num.value = ''; num.classList.remove('is-good', 'is-bad');
      if (ask) ask.textContent = 'Find the step. Predict the bar for ' + ds.next + '.';
      if (label) label.textContent = 'Your prediction (' + ds.unit + ')';
    }
    SETS.forEach(function (ds, i) {
      var b = h('button', { type: 'button', class: 'chip', 'aria-pressed': 'false', text: ds.name, on: { click: function () { load(i); } } });
      setBtns.push(b); chips.appendChild(b);
    });
    TRENDS.forEach(function (t) {
      var b = h('button', { type: 'button', class: 'chip', 'aria-pressed': 'false', text: t[1], on: { click: function () {
        var ds = SETS[cur], ok = t[0] === ds.trend;
        trendBtns.forEach(function (x) { x.setAttribute('aria-pressed', 'false'); x.classList.remove('is-good', 'is-bad'); });
        b.setAttribute('aria-pressed', 'true'); b.classList.add(ok ? 'is-good' : 'is-bad');
        trendOut.className = 'p6-out msg ' + (ok ? 'good' : 'bad');
        Guide.announce(trendOut, ok
          ? '✓ Yes! The numbers ' + TREND_WORD[ds.trend] + ': ' + ds.ys.join(', ') + ' ' + ds.unit + '.'
          : '✗ Look again at the numbers: ' + ds.ys.join(', ') + '. Do they go up, go down, or stay the same?');
      } } });
      trendBtns.push(b); trendBox.appendChild(b);
    });
    function check() {
      var ds = SETS[cur];
      var raw = String(num.value).replace(/[^0-9.\-]/g, '');
      var g = raw === '' ? NaN : Number(raw);
      if (!isFinite(g)) { out.className = 'p6-out msg info'; Guide.announce(out, 'Type a number, like 12.'); return; }
      var step = ds.ys[1] - ds.ys[0], last = ds.ys[ds.ys.length - 1], ok = g === ds.answer;
      if (!ok) tries++;
      graph.innerHTML = graphSVG(ds, g, !ok && tries >= 2);
      num.classList.toggle('is-good', ok); num.classList.toggle('is-bad', !ok);
      if (ok) {
        out.className = 'p6-out msg good';
        Guide.announce(out, step === 0
          ? '✓ Yes! The step is 0. Nothing changes. The next bar is ' + ds.answer + ' ' + ds.unit + ' too. Your bar is green.'
          : '✓ Yes! The step is ' + signed(step) + '. ' + last + (step > 0 ? ' + ' : ' − ') + Math.abs(step) + ' = ' + ds.answer + ' ' + ds.unit + '. Your bar is green.');
      } else {
        out.className = 'p6-out msg bad';
        var t = '✗ Not yet. Your bar is red. Find the step: ' + ds.ys[1] + ' − ' + ds.ys[0] + ' = ' + signed(step) + '. Use it on the last bar (' + last + ').';
        if (tries >= 2) t += ' The answer is ' + ds.answer + ' ' + ds.unit + '. Look at the dashed bar.';
        Guide.announce(out, t);
      }
    }
    go.addEventListener('click', check);
    num.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); check(); } });
    load(0);
  }());

  /* ---------- 2. CER Builder ---------- */
  var CLAIMS = [
    { text: 'More water helps a bean plant grow taller.', ok: true, why: 'Yes! It is 1 sentence. It answers the question. The data agree.' },
    { text: 'Water does not change how tall a bean plant grows.', ok: false, why: 'The data do not agree. Pot E (40 mL) grew 20 cm. Pot A (0 mL) grew only 4 cm.' },
    { text: 'Bean plants are green and pretty.', ok: false, why: 'This does not answer the question. The question is about water and height.' }
  ];
  var EVIDENCE = [
    { text: 'Pot E got 40 mL of water and grew 20 cm, but Pot A got 0 mL and grew only 4 cm.', strong: true, groups: ['A', 'E'], why: 'Strong: numbers from 2 groups, and it compares them.' },
    { text: 'I think plants love water.', strong: false, groups: [], why: 'Weak: this is an opinion. There are no numbers.' },
    { text: 'Pot D got 30 mL and grew 16 cm. Pot B got only 10 mL and grew 8 cm.', strong: true, groups: ['B', 'D'], why: 'Strong: numbers from 2 groups. 16 cm is more than 8 cm.' },
    { text: 'Pot E grew 20 cm.', strong: false, groups: ['E'], why: 'Weak: it has a number, but only 1 group. Compare it to another pot.' },
    { text: 'Pot C got 20 mL and grew 12 cm. That is 8 cm taller than Pot A (4 cm).', strong: true, groups: ['A', 'C'], why: 'Strong: numbers from 2 groups, and it compares them.' },
    { text: 'The plants with more water looked better.', strong: false, groups: [], why: 'Weak: no numbers. "Looked better" is not something you measure.' },
    { text: 'Each time Maya added 10 mL more water, the plant grew 4 cm more.', strong: true, groups: ['A', 'B', 'C', 'D', 'E'], why: 'Strong: it uses numbers and shows the pattern for all the groups.' }
  ];
  var FRAMES = ['Evidence 1 — According to the data: ', 'Evidence 2 — The results also show that: ', 'Evidence 3 — Another piece of evidence that supports my claim is: '];

  (function cer() {
    var claimBox = byId('p6-cer-claims'), claimOut = byId('p6-cer-claim-out'), evBox = byId('p6-cer-ev'), evOut = byId('p6-cer-ev-out'),
      count = byId('p6-cer-count'), go = byId('p6-cer-go'), reset = byId('p6-cer-reset'), out = byId('p6-cer-out');
    if (!claimBox || !claimOut || !evBox || !evOut || !go || !out) return;
    var claim = -1, picked = [], claimBtns = [], evBtns = [];
    function lower(s) { return s.charAt(0).toLowerCase() + s.slice(1); }
    function updateCount() { if (count) count.textContent = picked.length + ' of 3 picked'; }
    CLAIMS.forEach(function (c, i) {
      var b = h('button', { type: 'button', class: 'p6-pick', 'aria-pressed': 'false', text: c.text, on: { click: function () {
        claim = i;
        claimBtns.forEach(function (x, j) { x.setAttribute('aria-pressed', j === i ? 'true' : 'false'); x.classList.remove('is-good', 'is-bad'); });
        b.classList.add(c.ok ? 'is-good' : 'is-bad');
        claimOut.className = 'p6-out msg ' + (c.ok ? 'good' : 'bad');
        Guide.announce(claimOut, (c.ok ? '✓ ' : '✗ ') + c.why);
      } } });
      claimBtns.push(b); claimBox.appendChild(b);
    });
    EVIDENCE.forEach(function (e, i) {
      var b = h('button', { type: 'button', class: 'p6-pick', 'aria-pressed': 'false', text: e.text, on: { click: function () {
        var at = picked.indexOf(i);
        if (at >= 0) {
          picked.splice(at, 1);
          b.setAttribute('aria-pressed', 'false'); b.classList.remove('is-good', 'is-bad');
          evOut.className = 'p6-out msg info';
          Guide.announce(evOut, 'Removed. Pick ' + (3 - picked.length) + ' more.');
        } else if (picked.length >= 3) {
          evOut.className = 'p6-out msg info';
          Guide.announce(evOut, 'You already have 3. Tap one of them to remove it first.');
          return;
        } else {
          picked.push(i);
          b.setAttribute('aria-pressed', 'true'); b.classList.add(e.strong ? 'is-good' : 'is-bad');
          evOut.className = 'p6-out msg ' + (e.strong ? 'good' : 'bad');
          Guide.announce(evOut, (e.strong ? '✓ ' : '✗ ') + e.why + (e.strong ? '' : ' Tap it again to remove it.'));
        }
        updateCount();
      } } });
      evBtns.push(b); evBox.appendChild(b);
    });
    go.addEventListener('click', function () {
      out.innerHTML = '';
      if (claim < 0 || picked.length < 3) {
        out.appendChild(h('p', { class: 'msg info', text: claim < 0 ? 'Pick a claim first (Step 1).' : 'Pick 3 pieces of evidence first (Step 2).' }));
        return;
      }
      var lines = ['My Claim — In my opinion, I think: ' + lower(CLAIMS[claim].text)];
      var strong = 0, groups = {};
      picked.forEach(function (idx, j) {
        var e = EVIDENCE[idx];
        if (e.strong) strong++;
        e.groups.forEach(function (g) { groups[g] = 1; });
        lines.push(FRAMES[j] + e.text);
      });
      var nGroups = Object.keys(groups).length;
      var box = h('div', { class: 'p6-cer-result' });
      box.appendChild(h('h4', { text: 'Your CER' }));
      var para = h('div', { class: 'p6-cer-text' });
      lines.forEach(function (l) { para.appendChild(h('p', { text: l })); });
      box.appendChild(para);
      var checks = h('ul', { class: 'p6-checks' });
      checks.appendChild(h('li', { class: CLAIMS[claim].ok ? 'is-good' : 'is-bad', text: (CLAIMS[claim].ok ? '✓ ' : '✗ ') + 'Claim answers the question and matches the data.' }));
      checks.appendChild(h('li', { class: strong === 3 ? 'is-good' : 'is-bad', text: (strong === 3 ? '✓ ' : '✗ ') + strong + ' of 3 evidence are strong (numbers + compare).' }));
      checks.appendChild(h('li', { class: nGroups >= 3 ? 'is-good' : 'is-bad', text: (nGroups >= 3 ? '✓ ' : '✗ ') + 'You used ' + nGroups + ' different group' + (nGroups === 1 ? '' : 's') + '. You need 3 or more.' }));
      box.appendChild(checks);
      var allGood = CLAIMS[claim].ok && strong === 3 && nGroups >= 3;
      box.appendChild(h('p', { class: 'msg ' + (allGood ? 'good' : 'bad'), text: allGood ? '🎉 Great CER! Copy it into your Review Guide.' : 'Fix the ✗ parts. Then press "Show my CER" again.' }));
      if (navigator.clipboard && navigator.clipboard.writeText) {
        var copyMsg = h('span', { class: 'muted small', 'aria-live': 'polite' });
        var copy = h('button', { type: 'button', class: 'btn btn-ghost btn-sm', text: 'Copy my CER', on: { click: function () {
          navigator.clipboard.writeText(lines.join('\n')).then(function () { copyMsg.textContent = ' Copied!'; }, function () { copyMsg.textContent = ' Could not copy. Select the text instead.'; });
        } } });
        box.appendChild(h('div', { class: 'tool-row' }, [copy, copyMsg]));
      }
      out.appendChild(box);
    });
    if (reset) reset.addEventListener('click', function () {
      claim = -1; picked = [];
      claimBtns.concat(evBtns).forEach(function (b) { b.setAttribute('aria-pressed', 'false'); b.classList.remove('is-good', 'is-bad'); });
      claimOut.textContent = ''; evOut.textContent = ''; out.innerHTML = '';
      updateCount();
      if (claimBtns[0]) claimBtns[0].focus();
    });
    updateCount();
  }());
}());
