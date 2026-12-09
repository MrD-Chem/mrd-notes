/* Unit 4: The Atom — interactive tools. chem.js and guide.js are loaded first. */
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
  function chargeText(c) { return c === 0 ? '0' : (c > 0 ? '+' + c : MINUS + Math.abs(c)); }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }

  /* ---------- Shared: Bohr model drawing (first 20 elements: shells hold 2, 8, 8, then 2) ---------- */
  var CAPS = [2, 8, 8, 2];
  function shellsFor(e) {
    if (e < 0 || e > 20) return null;
    var out = [], left = e;
    for (var i = 0; i < CAPS.length && left > 0; i++) {
      var t = Math.min(CAPS[i], left);
      out.push(t);
      left -= t;
    }
    return out;
  }
  var FAMILIES = ['Alkali metals', 'Alkaline earth metals', 'Boron group', 'Carbon group', 'Nitrogen group', 'Oxygen group', 'Halogens', 'Noble gases'];

  function drawBohr(box, p, n, e) {
    if (!box) return null;
    box.textContent = '';
    var shells = shellsFor(e);
    if (p > 20 || !shells) {
      box.appendChild(h('p', { class: 'u4-note', text: 'Bohr models in this course stop at calcium (20 protons and 20 electrons). Above that, the shells fill in a more complicated way, so no picture is drawn.' }));
      return null;
    }
    var label = 'Bohr model: nucleus with ' + plural(p, 'proton') + ' and ' + plural(n, 'neutron') + '. ' +
      (shells.length ? 'Electron shells hold ' + shells.join(', ') + ' electrons.' : 'No electrons.');
    var svg = s('svg', { viewBox: '0 0 320 320', class: 'u4-bohr-svg', role: 'img', 'aria-label': label });
    var radii = [62, 94, 124, 150];
    shells.forEach(function (cnt, i) {
      svg.appendChild(s('circle', { cx: 160, cy: 160, r: radii[i], class: 'u4-ring' }));
    });
    svg.appendChild(s('circle', { cx: 160, cy: 160, r: 40, class: 'u4-nuc' }));
    var fs = (String(p).length > 2 || String(n).length > 2) ? 12 : 14;
    var t1 = s('text', { x: 160, y: 156, 'text-anchor': 'middle', class: 'u4-nuc-text', 'font-size': fs });
    t1.textContent = p + 'p⁺';
    var t2 = s('text', { x: 160, y: 174, 'text-anchor': 'middle', class: 'u4-nuc-text', 'font-size': fs });
    t2.textContent = n + 'n⁰';
    svg.appendChild(t1); svg.appendChild(t2);
    shells.forEach(function (cnt, i) {
      for (var k = 0; k < cnt; k++) {
        var a = -Math.PI / 2 + k * 2 * Math.PI / cnt + i * 0.4;
        svg.appendChild(s('circle', { cx: (160 + radii[i] * Math.cos(a)).toFixed(1), cy: (160 + radii[i] * Math.sin(a)).toFixed(1), r: 6.5, class: 'u4-el' }));
      }
    });
    box.appendChild(svg);
    return { shells: shells, valence: shells.length ? shells[shells.length - 1] : 0 };
  }

  function drawStaticBohr() {
    document.querySelectorAll('[data-bohr]').forEach(function (box) {
      var a = box.getAttribute('data-bohr').split(',').map(Number);
      drawBohr(box, a[0], a[1], a[2]);
    });
  }

  /* ---------- Tool 1: Atom and ion builder ---------- */
  function initBuilder() {
    var out = $('u4-b-out'), bohr = $('u4-b-bohr');
    if (!out || !bohr) return;
    var st = { p: 11, n: 12, e: 11 };
    var LIM = { p: [1, 92], n: [0, 150], e: [0, 100] };
    var sel = $('u4-b-el');
    var live = $('u4-b-live');

    if (sel) {
      Chem.ELEMENTS.forEach(function (el) {
        sel.appendChild(h('option', { value: String(el.num), text: el.num + ' · ' + el.sym + ' · ' + el.name }));
      });
    }

    function render() {
      var p = st.p, n = st.n, e = st.e;
      var el = Chem.ELEMENTS[p - 1];
      var mass = p + n, charge = p - e;
      var rounded = Math.round(el.mass);
      ['p', 'n', 'e'].forEach(function (k) {
        var v = $('u4-b-' + k + '-val');
        if (v) v.textContent = st[k];
        var mn = $('u4-b-' + k + '-minus'), pl = $('u4-b-' + k + '-plus');
        if (mn) mn.disabled = st[k] <= LIM[k][0];
        if (pl) pl.disabled = st[k] >= LIM[k][1];
      });
      if (sel) sel.value = String(p);
      var kind = charge === 0 ? 'Neutral atom (electrons = protons)'
        : charge > 0 ? 'Cation: a positive ion (lost ' + plural(charge, 'electron') + ')'
          : 'Anion: a negative ion (gained ' + plural(-charge, 'electron') + ')';
      var isoNote = mass === rounded
        ? 'The periodic table mass (' + el.mass.toFixed(2) + ') rounds to ' + rounded + ', which matches your mass number.'
        : 'The periodic table mass (' + el.mass.toFixed(2) + ') rounds to ' + rounded + '. Your mass number is ' + mass + ', so you have built a particular isotope with a different number of neutrons.';
      var chg = charge === 0 ? '' : '<span class="u4-iso-c">' + chargeText(charge) + '</span>';
      var html = '<div class="u4-bigname"><span class="u4-sym">' + Chem.esc(el.sym) + '</span> ' + Chem.esc(el.name) + '-' + mass + '</div>' +
        '<div class="u4-notation"><span class="u4-iso" role="img" aria-label="Isotope notation: mass number ' + mass + ', atomic number ' + p + ', symbol ' + Chem.esc(el.sym) + (charge ? ', charge ' + chargeText(charge) : ', no charge') + '">' +
        '<span class="u4-iso-l"><span>' + mass + '</span><span>' + p + '</span></span><span class="u4-iso-sym">' + Chem.esc(el.sym) + '</span>' + chg + '</span>' +
        '<span class="u4-kind">' + kind + '</span></div>' +
        '<div class="u4-stats">' +
        '<div class="u4-stat"><span>Protons</span><b>' + p + '</b></div>' +
        '<div class="u4-stat"><span>Neutrons</span><b>' + n + '</b></div>' +
        '<div class="u4-stat"><span>Electrons</span><b>' + e + '</b></div>' +
        '<div class="u4-stat"><span>Atomic number</span><b>' + p + '</b></div>' +
        '<div class="u4-stat"><span>Mass number</span><b>' + mass + '</b></div>' +
        '<div class="u4-stat"><span>Charge</span><b>' + chargeText(charge) + '</b></div></div>' +
        '<p class="small muted">' + Chem.esc(isoNote) + '</p>';
      out.innerHTML = html;
      var info = drawBohr(bohr, p, n, e);
      if (info) {
        var extra = '<p class="u4-line"><strong>Valence electrons:</strong> ' + info.valence + ' &nbsp;·&nbsp; <strong>Family:</strong> ' + Chem.esc(el.family) + '</p>';
        out.insertAdjacentHTML('beforeend', extra);
      }
      if (live) {
        live.textContent = el.name + '-' + mass + ': ' + plural(p, 'proton') + ', ' + plural(n, 'neutron') + ', ' + plural(e, 'electron') + '. Charge ' + chargeText(charge) + '.';
      }
    }

    ['p', 'n', 'e'].forEach(function (k) {
      var mn = $('u4-b-' + k + '-minus'), pl = $('u4-b-' + k + '-plus');
      if (mn) mn.addEventListener('click', function () { st[k] = Math.max(LIM[k][0], st[k] - 1); render(); });
      if (pl) pl.addEventListener('click', function () { st[k] = Math.min(LIM[k][1], st[k] + 1); render(); });
    });
    if (sel) sel.addEventListener('change', function () {
      var z = parseInt(sel.value, 10);
      st.p = z; st.n = Math.max(0, Math.round(Chem.ELEMENTS[z - 1].mass) - z); st.e = z;
      render();
    });
    var neutral = $('u4-b-neutral');
    if (neutral) neutral.addEventListener('click', function () { st.e = st.p; render(); });
    document.querySelectorAll('[data-u4-preset]').forEach(function (b) {
      b.addEventListener('click', function () {
        var a = b.getAttribute('data-u4-preset').split(',').map(Number);
        st.p = a[0]; st.n = a[1]; st.e = a[2];
        render();
      });
    });

    /* challenge mode */
    var CH = [
      { t: 'Build a neutral lithium-7 atom.', p: 3, n: 4, e: 3 },
      { t: 'Build a calcium ion with a 2+ charge and mass number 40.', p: 20, n: 20, e: 18 },
      { t: 'Build a neutral oxygen-18 atom.', p: 8, n: 10, e: 8 },
      { t: 'Build the chloride ion (1− charge) with mass number 37.', p: 17, n: 20, e: 18 },
      { t: 'Build a neutral beryllium-9 atom.', p: 4, n: 5, e: 4 },
      { t: 'Build a neutral atom with 6 protons and 8 neutrons. Then read its name.', p: 6, n: 8, e: 6 },
      { t: 'Build an aluminum ion with a 3+ charge and mass number 27.', p: 13, n: 14, e: 10 },
      { t: 'Build the nitride ion (3− charge) of nitrogen-14.', p: 7, n: 7, e: 10 },
      { t: 'Build a neutral hydrogen-2 atom (deuterium).', p: 1, n: 1, e: 1 },
      { t: 'Build a sulfide ion (2− charge) with mass number 34.', p: 16, n: 18, e: 18 }
    ];
    var cur = 0;
    var cText = $('u4-c-text'), cMsg = $('u4-c-msg');
    function showChallenge() { if (cText) cText.textContent = CH[cur].t; if (cMsg) { cMsg.className = 'msg'; cMsg.textContent = ''; } }
    var cNew = $('u4-c-new'), cCheck = $('u4-c-check'), cShow = $('u4-c-show');
    if (cNew) cNew.addEventListener('click', function () {
      var nx = cur;
      while (nx === cur) nx = Math.floor(Math.random() * CH.length);
      cur = nx; showChallenge();
    });
    if (cCheck) cCheck.addEventListener('click', function () {
      var c = CH[cur], bad = [];
      if (st.p !== c.p) bad.push('protons (the atomic number tells you the element)');
      if (st.n !== c.n) bad.push('neutrons (neutrons = mass number − protons)');
      if (st.e !== c.e) bad.push('electrons (electrons = protons − charge)');
      if (!bad.length) { cMsg.className = 'msg good'; cMsg.textContent = '✓ Correct! Try a new challenge.'; }
      else { cMsg.className = 'msg bad'; cMsg.textContent = '✗ Not yet. Check your ' + bad.join(', ') + '.'; }
    });
    if (cShow) cShow.addEventListener('click', function () {
      var c = CH[cur]; st.p = c.p; st.n = c.n; st.e = c.e; render();
      if (cMsg) { cMsg.className = 'msg info'; cMsg.textContent = 'This is one correct build. Press "New challenge" to try another.'; }
    });
    showChallenge();
    render();
  }

  /* ---------- Tool 2: Average atomic mass calculator ---------- */
  function initAAM() {
    var rowsBox = $('u4-a-rows'), out = $('u4-a-out'), addBtn = $('u4-a-add');
    if (!rowsBox || !out) return;
    var rows = [{ m: '10.013', p: '19.9' }, { m: '11.009', p: '80.1' }];
    var PRESETS = {
      boron: [['10.013', '19.9'], ['11.009', '80.1']],
      lithium: [['6.017', '7.30'], ['7.018', '92.70']],
      magnesium: [['23.985', '78.99'], ['24.986', '10.00'], ['25.983', '11.01']],
      copper: [['62.930', '69.15'], ['64.928', '30.85']]
    };
    function renderRows(focusLast) {
      rowsBox.textContent = '';
      rows.forEach(function (r, i) {
        var mIn = h('input', { type: 'text', inputmode: 'decimal', value: r.m, 'aria-label': 'Isotope ' + (i + 1) + ' mass in amu', autocomplete: 'off' });
        var pIn = h('input', { type: 'text', inputmode: 'decimal', value: r.p, 'aria-label': 'Isotope ' + (i + 1) + ' percent abundance', autocomplete: 'off' });
        mIn.addEventListener('input', function () { r.m = mIn.value; update(); });
        pIn.addEventListener('input', function () { r.p = pIn.value; update(); });
        var rm = h('button', { type: 'button', class: 'btn btn-ghost btn-sm u4-rm', text: 'Remove', 'aria-label': 'Remove isotope ' + (i + 1) });
        rm.disabled = rows.length <= 1;
        rm.addEventListener('click', function () { rows.splice(i, 1); renderRows(); update(); });
        rowsBox.appendChild(h('div', { class: 'u4-arow' }, [
          h('span', { class: 'u4-arow-n', text: 'Isotope ' + (i + 1) }),
          h('label', { class: 'u4-arow-f' }, [h('span', { class: 'label', text: 'Mass (amu)' }), mIn]),
          h('label', { class: 'u4-arow-f' }, [h('span', { class: 'label', text: 'Abundance (%)' }), pIn]),
          rm
        ]));
        if (focusLast && i === rows.length - 1) mIn.focus();
      });
      if (addBtn) addBtn.disabled = rows.length >= 6;
    }
    function update() {
      var list = [], total = 0, sum = 0, bad = false;
      rows.forEach(function (r, i) {
        var m = Chem.readNumber(r.m), p = Chem.readNumber(r.p);
        if (!r.m.trim() && !r.p.trim()) return;
        if (!(m > 0) || !(p >= 0)) { bad = true; return; }
        var dec = p / 100, prod = m * dec;
        list.push({ i: i + 1, m: m, p: p, dec: dec, prod: prod });
        total += p; sum += prod;
      });
      if (!list.length) { out.innerHTML = '<p class="tool-error">Type at least one isotope mass and its percent abundance.</p>'; return; }
      var html = '<div class="table-scroll"><table class="sg-table"><thead><tr><th>Isotope</th><th>Mass (amu)</th><th>Abundance</th><th>As a decimal</th><th>Mass × decimal</th></tr></thead><tbody>';
      list.forEach(function (x) {
        html += '<tr><td>' + x.i + '</td><td>' + x.m + '</td><td>' + x.p + ' %</td><td>' + (Math.round(x.dec * 1e5) / 1e5) + '</td><td>' + x.prod.toFixed(4) + '</td></tr>';
      });
      html += '</tbody><tfoot><tr><td colspan="4">Sum = average atomic mass</td><td>' + Chem.round2(sum).toFixed(2) + ' amu</td></tr></tfoot></table></div>';
      if (bad) html += '<p class="tool-error">One row has something that is not a positive number. It was left out.</p>';
      var off = Math.abs(total - 100) > 0.15;
      if (off) {
        html += '<p class="tool-error">Careful: your percentages add up to ' + (Math.round(total * 100) / 100) + ' %, not 100 %. The answer above is not reliable until they total 100 %.</p>';
      } else if (list.length > 1) {
        var top = list.reduce(function (a, b) { return b.p > a.p ? b : a; });
        var near = list.reduce(function (a, b) { return Math.abs(b.m - sum) < Math.abs(a.m - sum) ? b : a; });
        if (near === top) {
          html += '<p class="u4-line">The average (' + Chem.round2(sum).toFixed(2) + ') is closest to the mass of isotope ' + top.i + ' (' + top.m + ' amu), which is the most abundant isotope (' + top.p + ' %). The average is pulled toward the isotope there is more of.</p>';
        }
      }
      html += '<p class="small muted">Your answer may differ slightly in the last digit if your periodic table rounds differently.</p>';
      out.innerHTML = html;
    }
    if (addBtn) addBtn.addEventListener('click', function () { rows.push({ m: '', p: '' }); renderRows(true); update(); });
    document.querySelectorAll('[data-u4-aam]').forEach(function (b) {
      b.addEventListener('click', function () {
        var pr = PRESETS[b.getAttribute('data-u4-aam')];
        if (!pr) return;
        rows = pr.map(function (x) { return { m: x[0], p: x[1] }; });
        renderRows(); update();
      });
    });
    renderRows();
    update();
  }

  /* ---------- Colour helpers (wavelength in nm) ---------- */
  function wlRGB(l) {
    var r = 0, g = 0, b = 0;
    if (l >= 380 && l < 440) { r = -(l - 440) / 60; b = 1; }
    else if (l < 490) { g = (l - 440) / 50; b = 1; }
    else if (l < 510) { g = 1; b = -(l - 510) / 20; }
    else if (l < 580) { r = (l - 510) / 70; g = 1; }
    else if (l < 645) { r = 1; g = -(l - 645) / 65; }
    else if (l <= 750) { r = 1; }
    var f = 1;
    if (l < 420) f = 0.6 + 0.4 * (l - 380) / 40;
    else if (l > 700) f = 0.6 + 0.4 * (750 - l) / 50;
    function c(x) { return Math.round(255 * Math.pow(Math.max(0, x * f), 0.8)); }
    return 'rgb(' + c(r) + ',' + c(g) + ',' + c(b) + ')';
  }
  function colourName(l) {
    if (l < 430) return 'violet';
    if (l < 450) return 'violet/blue';
    if (l < 485) return 'blue';
    if (l < 500) return 'blue-green';
    if (l < 565) return 'green';
    if (l < 590) return 'yellow';
    if (l < 625) return 'orange';
    return 'red';
  }
  function fmtNm(nm) {
    if (nm >= 1000) return (nm / 1000).toFixed(2) + ' µm';
    return Chem.round(nm, 3) + ' nm';
  }

  /* ---------- Tool 3: Electron transition explorer (hydrogen) ---------- */
  function initTransitions() {
    var svgBox = $('u4-t-svg'), out = $('u4-t-out'), gFrom = $('u4-t-from'), gTo = $('u4-t-to');
    if (!svgBox || !out || !gFrom || !gTo) return;
    var from = 4, to = 2;
    var Y = { 1: 310, 2: 196, 3: 146, 4: 110, 5: 80, 6: 50 };
    var fromBtns = {}, toBtns = {};

    function buildGroup(box, store, which) {
      for (var n = 1; n <= 6; n++) (function (n) {
        var b = h('button', { type: 'button', class: 'u4-lvl', 'aria-pressed': 'false', text: String(n), 'aria-label': (which === 'from' ? 'Start level ' : 'End level ') + n });
        b.addEventListener('click', function () { if (which === 'from') from = n; else to = n; render(); });
        store[n] = b;
        box.appendChild(b);
      })(n);
    }
    buildGroup(gFrom, fromBtns, 'from');
    buildGroup(gTo, toBtns, 'to');

    function wave(x0, x1, y, amp, color, dashed) {
      var pts = [], steps = 60;
      for (var i = 0; i <= steps; i++) {
        var x = x0 + (x1 - x0) * i / steps;
        pts.push((i ? 'L' : 'M') + x.toFixed(1) + ' ' + (y + amp * Math.sin(i / steps * Math.PI * 6)).toFixed(1));
      }
      var a = { d: pts.join(' '), fill: 'none', stroke: color, 'stroke-width': 3, 'stroke-linecap': 'round' };
      if (dashed) a['stroke-dasharray'] = '6 5';
      return s('path', a);
    }
    function arrowHead(x, y, dir, color) {
      // dir: -1 = points up, 1 = points down, 'l' / 'r'
      var pts;
      if (dir === 'u') pts = [[x, y], [x - 7, y + 11], [x + 7, y + 11]];
      else if (dir === 'd') pts = [[x, y], [x - 7, y - 11], [x + 7, y - 11]];
      else if (dir === 'l') pts = [[x, y], [x + 14, y - 8], [x + 14, y + 8]];
      else pts = [[x, y], [x - 14, y - 8], [x - 14, y + 8]];
      return s('polygon', { points: pts.map(function (q) { return q.join(','); }).join(' '), fill: color });
    }

    function draw(info) {
      svgBox.textContent = '';
      var svg = s('svg', { viewBox: '0 0 380 340', class: 'u4-lev-svg', role: 'img', 'aria-label': info.alt });
      var t0 = s('text', { x: 8, y: 16, class: 'u4-svg-t' }); t0.textContent = 'Energy ↑';
      svg.appendChild(t0);
      for (var n = 1; n <= 6; n++) {
        var on = (n === from || n === to) && from !== to;
        svg.appendChild(s('line', { x1: 70, x2: 350, y1: Y[n], y2: Y[n], class: 'u4-lev' + (on ? ' on' : '') }));
        var lab = s('text', { x: 14, y: Y[n] + 5, class: 'u4-svg-t' + (on ? ' on' : '') });
        lab.textContent = 'n = ' + n;
        svg.appendChild(lab);
      }
      var g1 = s('text', { x: 356, y: Y[1] - 6, 'text-anchor': 'end', class: 'u4-svg-s' }); g1.textContent = 'ground state';
      svg.appendChild(g1);
      var nt = s('text', { x: 366, y: 334, 'text-anchor': 'end', class: 'u4-svg-s' }); nt.textContent = 'Spacing not to scale';
      svg.appendChild(nt);
      if (from !== to) {
        var x = 120, up = to > from;
        var yf = Y[from], yt = Y[to];
        var col = info.color;
        svg.appendChild(s('circle', { cx: x, cy: yf - 11, r: 7, class: 'u4-dot-ghost' }));
        var tip, base0, y1;
        if (up) { tip = yt - 3; base0 = tip + 10; y1 = yf - 19; }
        else { tip = yt - 19; base0 = tip - 10; y1 = yf - 3; }
        svg.appendChild(s('line', { x1: x, x2: x, y1: y1, y2: base0, class: 'u4-jump' }));
        svg.appendChild(arrowHead(x, tip, up ? 'u' : 'd', 'currentColor'));
        svg.appendChild(s('circle', { cx: x, cy: yt - 11, r: 7, class: 'u4-dot' }));
        var ym = (yf + yt) / 2;
        var xs = 200, xe = 330;
        svg.appendChild(wave(xs, xe, ym, 9, col, !info.visible));
        if (up) svg.appendChild(arrowHead(xs - 2, ym, 'l', col)); else svg.appendChild(arrowHead(xe + 2, ym, 'r', col));
        var pt = s('text', { x: (xs + xe) / 2, y: ym + 28, 'text-anchor': 'middle', class: 'u4-svg-t' });
        pt.textContent = (up ? 'photon absorbed' : 'photon emitted');
        svg.appendChild(pt);
      } else {
        svg.appendChild(s('circle', { cx: 120, cy: Y[to] - 11, r: 7, class: 'u4-dot' }));
      }
      svgBox.appendChild(svg);
    }

    function render() {
      for (var n = 1; n <= 6; n++) {
        fromBtns[n].setAttribute('aria-pressed', n === from ? 'true' : 'false');
        toBtns[n].setAttribute('aria-pressed', n === to ? 'true' : 'false');
      }
      if (from === to) {
        out.innerHTML = '<p class="u4-line">Pick two <strong>different</strong> levels. The electron has to move to make or take in light.</p>';
        draw({ alt: 'Energy levels n equals 1 to 6 with the electron staying on level ' + from, color: '#aaa', visible: false });
        return;
      }
      var lo = Math.min(from, to), hi = Math.max(from, to);
      var de = 13.6 * (1 / (lo * lo) - 1 / (hi * hi));
      var nm = 1239.84 / de;
      var absorb = to > from;
      var visible = lo === 2, region, col, swatch;
      if (lo === 1) { region = 'Ultraviolet (invisible)'; col = '#c4b5fd'; }
      else if (lo === 2) { region = colourName(nm) + ' (visible light)'; col = wlRGB(nm); }
      else { region = 'Infrared (invisible)'; col = '#fca5a5'; }
      swatch = visible ? '<span class="u4-swatch" data-c="1"></span>' : '<span class="u4-swatch u4-swatch-off"></span>';
      var title = absorb ? 'Absorption' : 'Emission';
      var html = '<p class="u4-trans-title"><strong>' + title + ':</strong> n = ' + from + ' → n = ' + to + '</p>' +
        '<ul class="u4-explain">' +
        '<li>' + (absorb
          ? 'The electron <strong>gains</strong> energy and jumps <strong>UP</strong> to a higher level (the unstable excited state). It has to absorb a photon with exactly this much energy.'
          : 'The excited electron <strong>falls DOWN</strong> to a lower level and <strong>releases</strong> the extra energy as a photon of light.') + '</li>' +
        '<li>Energy gap: <strong>' + de.toFixed(2) + ' eV</strong> <span class="u4-gapbar" aria-hidden="true"><i data-w="' + Math.round(de / 13.2 * 100) + '"></i></span></li>' +
        '<li>Photon wavelength: <strong>' + fmtNm(nm) + '</strong> ' + swatch + ' <strong>' + Chem.esc(region) + '</strong></li>' +
        '</ul>' +
        '<p class="small muted">' + (lo === 2 ? 'Every jump between n = 2 and a higher level makes visible light. These are the hydrogen lines.' : lo === 1 ? 'Any jump to or from n = 1 is a big energy gap, so the photon is ultraviolet.' : 'Jumps between levels n = 3 and higher are small gaps, so the photon is infrared.') +
        ' A bigger gap means more energy and a shorter wavelength.</p>';
      out.innerHTML = html;
      var sw = out.querySelector('.u4-swatch[data-c]');
      if (sw) sw.style.background = col;
      var gb = out.querySelector('.u4-gapbar i');
      if (gb) gb.style.width = gb.getAttribute('data-w') + '%';
      draw({
        alt: title + ' on hydrogen: the electron moves ' + (absorb ? 'up' : 'down') + ' from level ' + from + ' to level ' + to + '. Photon ' + fmtNm(nm) + ', ' + region + '.',
        color: col, visible: visible
      });
    }

    document.querySelectorAll('[data-u4-from]').forEach(function (b) {
      b.addEventListener('click', function () {
        from = parseInt(b.getAttribute('data-u4-from'), 10);
        to = parseInt(b.getAttribute('data-u4-to'), 10);
        render();
        svgBox.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      });
    });
    render();
  }

  /* ---------- Tool 4: Wave slider ---------- */
  function initWave() {
    var slider = $('u4-w-slider'), amp = $('u4-w-amp'), svgBox = $('u4-w-svg'), out = $('u4-w-out');
    if (!slider || !amp || !svgBox || !out) return;
    var modeBtns = document.querySelectorAll('[data-u4-mode]');
    var barVis = $('u4-w-bar-vis'), barEm = $('u4-w-bar-em'), read = $('u4-w-read');
    var mode = 'vis';
    var C = 3e8;
    var REGIONS = [
      { n: 'Gamma rays', max: 1e-12, ion: true },
      { n: 'X-rays', max: 1e-8, ion: true },
      { n: 'Ultraviolet', max: 4e-7, ion: true },
      { n: 'Visible light', max: 7.5e-7, ion: false },
      { n: 'Infrared', max: 1e-3, ion: false },
      { n: 'Microwaves', max: 1, ion: false },
      { n: 'Radio waves', max: Infinity, ion: false }
    ];
    var ORDER = ['Radio waves', 'Microwaves', 'Infrared', 'Visible light', 'Ultraviolet', 'X-rays', 'Gamma rays'];
    function regionOf(lam) { for (var i = 0; i < REGIONS.length; i++) if (lam < REGIONS[i].max) return REGIONS[i]; return REGIONS[REGIONS.length - 1]; }
    function lamNow() {
      var v = parseFloat(slider.value);
      return mode === 'vis' ? v * 1e-9 : Math.pow(10, v);
    }
    if (barEm) {
      ORDER.forEach(function (nme) {
        barEm.appendChild(h('span', { class: 'u4-seg', 'data-r': nme, text: nme.replace(' rays', '').replace(' waves', '') }));
      });
    }

    function drawWave(lam, color) {
      var A = parseInt(amp.value, 10) / 100 * 78;
      var x0 = 70, x1 = 580, base = 120, W = x1 - x0, period;
      if (mode === 'vis') period = W * (lam * 1e9) / 3000;
      else {
        var t = (Math.log10(lam) + 13) / 16;
        period = W / (14 - 12 * t);
      }
      var d = [], steps = 400;
      for (var i = 0; i <= steps; i++) {
        var x = x0 + W * i / steps;
        d.push((i ? 'L' : 'M') + x.toFixed(1) + ' ' + (base - A * Math.cos(2 * Math.PI * (x - x0) / period)).toFixed(1));
      }
      svgBox.textContent = '';
      var svg = s('svg', { viewBox: '0 0 600 240', class: 'u4-wave-svg', role: 'img', 'aria-label': 'A wave. Wavelength is the distance from one peak to the next. Amplitude is the height of a peak above the middle line.' });
      svg.appendChild(s('line', { x1: x0, x2: x1, y1: base, y2: base, class: 'u4-mid' }));
      svg.appendChild(s('path', { d: d.join(' '), fill: 'none', stroke: color, 'stroke-width': 4, 'stroke-linejoin': 'round' }));
      var top = base - A;
      // wavelength marker between the first two peaks
      var ym = Math.max(22, top - 18);
      svg.appendChild(s('line', { x1: x0, x2: x0 + period, y1: ym, y2: ym, class: 'u4-dim' }));
      svg.appendChild(s('line', { x1: x0, x2: x0, y1: ym - 6, y2: ym + 6, class: 'u4-dim' }));
      svg.appendChild(s('line', { x1: x0 + period, x2: x0 + period, y1: ym - 6, y2: ym + 6, class: 'u4-dim' }));
      var tl = s('text', { x: x0 + period / 2, y: ym - 8, 'text-anchor': 'middle', class: 'u4-svg-t' }); tl.textContent = 'wavelength (λ)';
      svg.appendChild(tl);
      // amplitude marker on the left
      svg.appendChild(s('line', { x1: 60, x2: 60, y1: top, y2: base, class: 'u4-dim' }));
      svg.appendChild(s('line', { x1: 54, x2: 66, y1: top, y2: top, class: 'u4-dim' }));
      var ta = s('text', { x: 52, y: (top + base) / 2 + 4, 'text-anchor': 'end', class: 'u4-svg-t' }); ta.textContent = 'amplitude';
      svg.appendChild(ta);
      if (mode !== 'vis') {
        var nt = s('text', { x: 590, y: 232, 'text-anchor': 'end', class: 'u4-svg-s' }); nt.textContent = 'Drawing is not to scale';
        svg.appendChild(nt);
      }
      svgBox.appendChild(svg);
    }

    function update() {
      var lam = lamNow();
      var f = C / lam;
      var rel = 7.5e-7 / lam;
      var reg = mode === 'vis' ? REGIONS[3] : regionOf(lam);
      var nm = lam * 1e9;
      var vis = reg.n === 'Visible light';
      var color = vis ? wlRGB(nm) : '#e5e7eb';
      var colName = vis ? colourName(nm) : null;
      var lamHTML = mode === 'vis' ? Math.round(nm) + ' nm' : Chem.numHTML(lam, 3) + ' m';
      if (mode !== 'vis' && lam >= 1e-9 && lam < 1) lamHTML += ' <span class="muted">(' + (nm >= 1000 ? Chem.numHTML(nm, 3) : Chem.round(nm, 3)) + ' nm)</span>';
      var html = '<div class="u4-stats">' +
        '<div class="u4-stat"><span>Wavelength</span><b>' + lamHTML + '</b></div>' +
        '<div class="u4-stat"><span>Frequency = c ÷ λ</span><b>' + Chem.numHTML(f, 3) + ' Hz</b></div>' +
        '<div class="u4-stat"><span>Energy compared with red light (750 nm)</span><b>' + (rel >= 1000 || rel < 0.01 ? Chem.numHTML(rel, 3) : Chem.numHTML(rel, 3)) + ' ×</b></div>' +
        '<div class="u4-stat"><span>Type of wave</span><b>' + reg.n + '</b></div></div>' +
        '<p class="u4-line">' + (vis ? '<span class="u4-swatch" data-c="1"></span> It looks <strong>' + colName + '</strong>. ' : 'You cannot see this wave. ') +
        (reg.ion ? 'It is <strong>ionizing</strong> radiation: it can knock electrons off atoms.' : 'It is <strong>non-ionizing</strong> radiation.') + '</p>' +
        '<p class="small muted">Waves with a longer wavelength have a lower frequency and less energy. All of them travel at 3 × 10<sup>8</sup> m/s.</p>';
      out.innerHTML = html;
      var sw = out.querySelector('.u4-swatch[data-c]');
      if (sw) sw.style.background = color;
      var txt = Math.round(nm) + ' nanometers';
      if (mode !== 'vis') txt = reg.n + ', wavelength ' + Chem.numText(lam, 3) + ' meters';
      slider.setAttribute('aria-valuetext', txt + (colName ? ', ' + colName : ''));
      if (read) read.innerHTML = lamHTML;
      drawWave(lam, color);
      if (barEm) barEm.querySelectorAll('.u4-seg').forEach(function (sg) {
        var on = sg.getAttribute('data-r') === reg.n;
        sg.classList.toggle('on', on);
        if (on) sg.setAttribute('aria-current', 'true'); else sg.removeAttribute('aria-current');
      });
      var mk = $('u4-w-mark');
      if (mk && mode === 'vis') mk.style.left = ((nm - 400) / 350 * 100).toFixed(1) + '%';
    }

    function setMode(m) {
      if (m === mode) return;
      var lam = lamNow();
      mode = m;
      if (m === 'vis') {
        slider.min = '400'; slider.max = '750'; slider.step = '1';
        var nm = lam * 1e9;
        slider.value = (nm >= 400 && nm <= 750) ? String(Math.round(nm)) : '532';
      } else {
        slider.min = '-13'; slider.max = '3'; slider.step = '0.01';
        slider.value = String(Math.log10(lam).toFixed(2));
      }
      if (barVis) barVis.hidden = (m !== 'vis');
      if (barEm) barEm.hidden = (m === 'vis');
      modeBtns.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-u4-mode') === m ? 'true' : 'false'); });
      update();
    }
    modeBtns.forEach(function (b) { b.addEventListener('click', function () { setMode(b.getAttribute('data-u4-mode')); }); });
    slider.addEventListener('input', update);
    amp.addEventListener('input', update);
    slider.min = '400'; slider.max = '750'; slider.step = '1'; slider.value = '532';
    if (barEm) barEm.hidden = true;
    update();
  }

  /* ---------- Practice: particle-counting table ---------- */
  function parseCharge(str) {
    var t = String(str).trim().replace(/[−–—]/g, '-').replace(/\s+/g, '');
    if (t === '0') return 0;
    var m = /^([+-])?(\d*)([+-])?$/.exec(t);
    if (!m || (!m[1] && !m[3])) return NaN;
    if (m[1] && m[3]) return NaN;
    var sign = m[1] || m[3];
    var d = m[2] === '' ? 1 : parseInt(m[2], 10);
    return sign === '-' ? -d : d;
  }

  function initParticleTable() {
    var box = $('u4-pt');
    if (!box) return;
    // full answers; "given" lists the cells that are filled in for the student
    var ROWS = [
      { clue: 'Phosphorus-31', a: { sym: 'P', mass: 31, z: 15, p: 15, n: 16, e: 15, chg: 0 }, given: [] },
      { clue: 'Nitride ion', a: { sym: 'N', mass: 14, z: 7, p: 7, n: 7, e: 10, chg: -3 }, given: ['sym', 'mass', 'chg'] },
      { clue: 'Calcium ion', a: { sym: 'Ca', mass: 40, z: 20, p: 20, n: 20, e: 18, chg: 2 }, given: ['p', 'n', 'e'] },
      { clue: 'Thorium-232', a: { sym: 'Th', mass: 232, z: 90, p: 90, n: 142, e: 90, chg: 0 }, given: ['z'] },
      { clue: 'Bromide ion', a: { sym: 'Br', mass: 81, z: 35, p: 35, n: 46, e: 36, chg: -1 }, given: ['sym', 'mass', 'e'] }
    ];
    var COLS = [['sym', 'Symbol'], ['mass', 'Mass #'], ['z', 'Atomic #'], ['p', 'Protons'], ['n', 'Neutrons'], ['e', 'Electrons'], ['chg', 'Charge']];
    function shown(k, v) { return k === 'chg' ? (v === 0 ? '0' : chargeText(v)) : String(v); }
    var tbl = h('table', { class: 'sg-table u4-ptable' });
    var thead = h('thead');
    var hr = h('tr', {}, [h('th', { text: 'Name or clue' })]);
    COLS.forEach(function (c) { hr.appendChild(h('th', { text: c[1] })); });
    thead.appendChild(hr);
    tbl.appendChild(thead);
    var tb = h('tbody');
    var inputs = [];
    ROWS.forEach(function (r, ri) {
      var tr = h('tr', {}, [h('th', { scope: 'row', text: r.clue })]);
      COLS.forEach(function (c) {
        var td = h('td');
        if (r.given.indexOf(c[0]) >= 0) td.appendChild(h('span', { class: 'u4-given', text: shown(c[0], r.a[c[0]]) }));
        else {
          var inp = h('input', { type: 'text', class: 'input u4-in', 'aria-label': r.clue + ': ' + c[1], autocomplete: 'off', spellcheck: 'false' });
          if (c[0] !== 'sym') inp.setAttribute('inputmode', c[0] === 'chg' ? 'text' : 'numeric');
          td.appendChild(inp);
          inputs.push({ el: inp, key: c[0], ans: r.a[c[0]] });
        }
        tr.appendChild(td);
      });
      tb.appendChild(tr);
    });
    tbl.appendChild(tb);
    var wrap = h('div', { class: 'table-scroll' }, [tbl]);
    var msg = h('p', { class: 'msg', 'aria-live': 'polite' });
    var btnCheck = h('button', { type: 'button', class: 'btn btn-primary btn-sm', text: 'Check my table' });
    var btnShow = h('button', { type: 'button', class: 'btn btn-ghost btn-sm', text: 'Show answers' });
    btnShow.hidden = true;
    var tries = 0;
    function ok(x) {
      var v = x.el.value.trim();
      if (!v) return false;
      if (x.key === 'sym') return v === x.ans;
      if (x.key === 'chg') return parseCharge(v) === x.ans;
      var n = Chem.readNumber(v);
      return n === x.ans;
    }
    btnCheck.addEventListener('click', function () {
      var good = 0, blank = 0;
      inputs.forEach(function (x) {
        var g = ok(x);
        if (!x.el.value.trim()) blank++;
        if (g) good++;
        x.el.classList.toggle('is-good', g);
        x.el.classList.toggle('is-bad', !g && !!x.el.value.trim());
      });
      tries++;
      if (good === inputs.length) { msg.className = 'msg good'; msg.textContent = '✓ Perfect: all ' + inputs.length + ' blanks are correct.'; }
      else {
        msg.className = 'msg bad';
        msg.textContent = good + ' of ' + inputs.length + ' blanks correct.' + (blank ? ' ' + blank + ' still empty.' : '') + ' Remember: protons = atomic number, neutrons = mass number − protons, electrons = protons − charge. Write charges like +2 or −3.';
        if (tries >= 2) btnShow.hidden = false;
      }
    });
    btnShow.addEventListener('click', function () {
      inputs.forEach(function (x) { x.el.value = shown(x.key, x.ans); x.el.classList.add('is-good'); x.el.classList.remove('is-bad'); });
      msg.className = 'msg info'; msg.textContent = 'Answers filled in. Work backwards to see how each one comes from the rules.';
      btnShow.hidden = true;
    });
    box.appendChild(wrap);
    box.appendChild(h('div', { class: 'check u4-btnrow' }, [btnCheck, btnShow]));
    box.appendChild(msg);
  }

  /* ---------- Practice: Bohr model data panels ---------- */
  function initPanels() {
    document.querySelectorAll('.u4-panelq').forEach(function (box) {
      var sym = box.getAttribute('data-sym');
      var p = parseInt(box.getAttribute('data-p'), 10), n = parseInt(box.getAttribute('data-n'), 10), e = parseInt(box.getAttribute('data-e'), 10);
      var el = Chem.el(sym);
      if (!el || isNaN(p) || isNaN(n) || isNaN(e)) return;
      var shells = shellsFor(e) || [];
      var A = { z: p, mass: p + n, chg: p - e, p: p, n: n, e: e, val: shells.length ? shells[shells.length - 1] : 0, fam: el.family };
      var FIELDS = [['z', 'Atomic number'], ['mass', 'Mass number'], ['chg', 'Charge'], ['p', 'Protons'], ['n', 'Neutrons'], ['e', 'Electrons'], ['val', 'Valence electrons'], ['fam', 'Family name']];
      var grid = h('div', { class: 'u4-pgrid' });
      var ctr = [];
      FIELDS.forEach(function (f) {
        var id = 'u4-pq-' + sym + '-' + f[0] + '-' + Math.random().toString(36).slice(2, 6);
        var ctl;
        if (f[0] === 'fam') {
          ctl = h('select', { id: id, class: 'input u4-in u4-sel' });
          ctl.appendChild(h('option', { value: '', text: 'Choose…' }));
          FAMILIES.forEach(function (fm) { ctl.appendChild(h('option', { value: fm, text: fm })); });
        } else {
          ctl = h('input', { id: id, type: 'text', class: 'input u4-in', autocomplete: 'off', spellcheck: 'false', inputmode: f[0] === 'chg' ? 'text' : 'numeric' });
        }
        grid.appendChild(h('div', { class: 'u4-pf' }, [h('label', { for: id, text: f[1] }), ctl]));
        ctr.push({ k: f[0], el: ctl });
      });
      var msg = h('p', { class: 'msg', 'aria-live': 'polite' });
      var bCheck = h('button', { type: 'button', class: 'btn btn-primary btn-sm', text: 'Check my panel' });
      var bShow = h('button', { type: 'button', class: 'btn btn-ghost btn-sm', text: 'Show answers' });
      bShow.hidden = true;
      var tries = 0;
      function good(c) {
        var v = c.el.value.trim();
        if (!v) return false;
        if (c.k === 'fam') return v === A.fam;
        if (c.k === 'chg') return parseCharge(v) === A.chg;
        return Chem.readNumber(v) === A[c.k];
      }
      bCheck.addEventListener('click', function () {
        var g = 0;
        ctr.forEach(function (c) {
          var ok = good(c);
          if (ok) g++;
          c.el.classList.toggle('is-good', ok);
          c.el.classList.toggle('is-bad', !ok && !!c.el.value.trim());
        });
        tries++;
        if (g === ctr.length) { msg.className = 'msg good'; msg.textContent = '✓ All 8 correct! Now draw the Bohr model on paper, then compare it with the picture below.'; }
        else {
          msg.className = 'msg bad';
          msg.textContent = g + ' of 8 correct. Use the periodic table for the atomic number, and round the atomic mass for the mass number. Valence electrons are the electrons in the outer shell.';
          if (tries >= 2) bShow.hidden = false;
        }
      });
      bShow.addEventListener('click', function () {
        ctr.forEach(function (c) {
          c.el.value = c.k === 'chg' ? (A.chg === 0 ? '0' : chargeText(A.chg)) : String(A[c.k]);
          c.el.classList.add('is-good'); c.el.classList.remove('is-bad');
        });
        msg.className = 'msg info'; msg.textContent = 'Answers filled in.';
        bShow.hidden = true;
      });
      var det = h('details', { class: 'reveal' }, [h('summary', { text: 'See the Bohr model and the reasoning' })]);
      var body = h('div', { class: 'reveal-body' });
      var pic = h('div', { class: 'u4-bohr-static' });
      body.appendChild(pic);
      body.appendChild(h('p', { html: '<strong>Why:</strong> the atomic number is ' + p + ' (' + Chem.esc(el.name) + '), so there are ' + p + ' protons. The mass number is the rounded atomic mass, ' + (p + n) + ', so neutrons = ' + (p + n) + ' − ' + p + ' = ' + n + '. Charge ' + chargeText(A.chg) + ' means electrons = ' + p + ' − (' + chargeText(A.chg) + ') = ' + e + ', arranged ' + shells.join(', ') + '. The outer shell has ' + A.val + ' electrons (valence electrons). Family: ' + Chem.esc(el.family) + '.' }));
      det.appendChild(body);
      box.appendChild(grid);
      box.appendChild(h('div', { class: 'check u4-btnrow' }, [bCheck, bShow]));
      box.appendChild(msg);
      box.appendChild(det);
      drawBohr(pic, p, n, e);
    });
  }

  drawStaticBohr();
  initBuilder();
  initAAM();
  initTransitions();
  initWave();
  initParticleTable();
  initPanels();
}());
