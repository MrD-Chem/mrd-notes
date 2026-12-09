/*
  Survival Guide search (hub page). Needs assets/search-index.js (window.SG_INDEX), which
  tools/build-search-index.py generates from the unit pages. Everything runs in the browser;
  nothing is sent anywhere.
*/
(function () {
  'use strict';
  var input = document.getElementById('sg-search');
  var list = document.getElementById('sg-results');
  var status = document.getElementById('sg-search-status');
  var clearBtn = document.getElementById('sg-search-clear');
  var chips = document.querySelectorAll('[data-search]');
  var INDEX = window.SG_INDEX || [];
  if (!input || !list) return;

  var SUB = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9',
    '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁺': '+', '⁻': '-' };
  // Words students might type that the pages say differently.
  var SYNONYMS = {
    stoich: 'stoichiometry', stoichiometry: 'stoichiometry', avogadro: 'avogadro 6.02',
    'limiting': 'limiting', excess: 'excess', yield: 'yield', 'molar': 'molar', molarmass: 'molar mass',
    balance: 'balanc', balancing: 'balanc', balanced: 'balanc', ions: 'ion', naming: 'nam', names: 'nam', name: 'nam',
    formulas: 'formula', isotopes: 'isotope', electrons: 'electron', protons: 'proton', neutrons: 'neutron',
    reactions: 'reaction', mixtures: 'mixture', compounds: 'compound', elements: 'element', conversions: 'conver',
    convert: 'conver', conversion: 'conver', percent: 'percent', '%': 'percent', densities: 'density',
    replacement: 'replacement', displacement: 'replacement', ppt: 'precipitate', emission: 'emi', absorption: 'absor',
    trends: 'trend', electronegativity: 'electronegativity', ionization: 'ionization', bohr: 'bohr'
  };

  function norm(s) {
    return String(s || '').replace(/[₀-₉⁰¹²³⁴-⁹⁺⁻]/g, function (c) { return SUB[c] || c; })
      .toLowerCase().replace(/[‘’]/g, "'").replace(/[^a-z0-9%.+'\- ]+/g, ' ').replace(/\s+/g, ' ').trim();
  }

  // Pre-normalize the index once.
  var DOCS = INDEX.map(function (e, i) {
    return { e: e, i: i, t: norm(e.t), s: norm(e.s), b: norm(e.b), k: norm(e.k), un: norm('unit ' + e.u + ' ' + e.un) };
  });

  function tokens(q) {
    return norm(q).split(' ').filter(function (w) { return w && w !== 'the' && w !== 'a' && w !== 'of' && w !== 'and' && w !== 'to' && w !== 'how' && w !== 'do' && w !== 'i'; })
      .map(function (w) { return SYNONYMS[w] || w; });
  }

  function score(d, toks) {
    var total = 0;
    for (var j = 0; j < toks.length; j++) {
      var w = toks[j], s = 0;
      var parts = w.split(' ');
      for (var p = 0; p < parts.length; p++) {
        var t = parts[p];
        var wordStart = new RegExp('(^|[^a-z0-9])' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
        var hit = 0;
        if (wordStart.test(d.t)) hit = Math.max(hit, 10);
        else if (d.t.indexOf(t) >= 0) hit = Math.max(hit, 6);
        if (wordStart.test(d.k)) hit = Math.max(hit, 5);
        if (wordStart.test(d.s)) hit = Math.max(hit, 4);
        if (wordStart.test(d.un)) hit = Math.max(hit, 3);
        if (wordStart.test(d.b)) hit = Math.max(hit, 2);
        else if (t.length >= 3 && d.b.indexOf(t) >= 0) hit = Math.max(hit, 1);
        s = Math.max(s, hit);
      }
      if (!s) return 0;      // every word must match somewhere
      total += s;
    }
    if (d.t.indexOf(toks.join(' ')) >= 0) total += 8; // whole phrase in the title
    return total;
  }

  function esc(s) { return window.Chem ? window.Chem.esc(s) : String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // A short piece of the body text around the first matching word, with matches marked.
  function snippet(e, toks) {
    var body = e.b || '';
    var low = norm(body);
    var at = -1;
    toks.forEach(function (w) { w.split(' ').forEach(function (t) { var k = low.indexOf(t); if (k >= 0 && (at < 0 || k < at)) at = k; }); });
    // norm() keeps the same length for most text, so the index maps closely enough onto the original
    var start = Math.max(0, (at < 0 ? 0 : at) - 50);
    var piece = body.slice(start, start + 170);
    if (start > 0) piece = piece.replace(/^\S*\s+/, '');
    if (start + 170 < body.length) piece = piece.replace(/\s+\S*$/, '');
    piece = piece.trim();
    var html = (start > 0 ? '… ' : '') + esc(piece) + (start + 170 < body.length ? ' …' : '');
    return mark(html, toks);
  }

  function mark(html, toks) {
    var words = [];
    toks.forEach(function (w) { w.split(' ').forEach(function (t) { if (t.length >= 2) words.push(t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')); }); });
    if (!words.length) return html;
    // only mark text outside tags
    return html.replace(/(^|>)([^<]*)/g, function (m, a, text) {
      return a + text.replace(new RegExp('(' + words.join('|') + ')', 'gi'), '<mark>$1</mark>');
    });
  }

  var lastQuery = '';
  function run() {
    var q = input.value;
    if (q === lastQuery) return;
    lastQuery = q;
    clearBtn.hidden = !q;
    var toks = tokens(q);
    list.innerHTML = '';
    if (!toks.length) { status.textContent = ''; list.hidden = true; return; }
    var hits = DOCS.map(function (d) { return { d: d, s: score(d, toks) }; })
      .filter(function (x) { return x.s > 0; })
      .sort(function (a, b) { return b.s - a.s || a.d.i - b.d.i; });
    // one result per heading link, max 12
    var seen = {}, shown = [];
    for (var i = 0; i < hits.length && shown.length < 12; i++) {
      var href = hits[i].d.e.href;
      if (seen[href]) continue;
      seen[href] = 1;
      shown.push(hits[i]);
    }
    list.hidden = false;
    if (!shown.length) {
      status.textContent = 'No matches for "' + q.trim() + '". Try a shorter word, like "mole" or "density".';
      return;
    }
    status.textContent = hits.length > shown.length ? 'Top ' + shown.length + ' of ' + hits.length + ' matches' : shown.length + (shown.length === 1 ? ' match' : ' matches');
    shown.forEach(function (x) {
      var e = x.d.e;
      var li = document.createElement('li');
      li.innerHTML = '<a class="sg-result" data-unit="' + e.u + '" href="' + esc(e.href) + '">' +
        '<span class="sg-result-unit">Unit ' + e.u + ' · ' + esc(e.un) + (e.s ? ' · ' + esc(e.s) : '') + '</span>' +
        '<span class="sg-result-title">' + mark(esc(e.t), toks) + '</span>' +
        '<span class="sg-result-snip">' + snippet(e, toks) + '</span></a>';
      list.appendChild(li);
    });
  }

  var timer = null;
  input.addEventListener('input', function () { window.clearTimeout(timer); timer = window.setTimeout(run, 80); });
  input.addEventListener('search', run);
  input.addEventListener('keydown', function (ev) {
    if (ev.key === 'ArrowDown') {
      var first = list.querySelector('a');
      if (first) { ev.preventDefault(); first.focus(); }
    } else if (ev.key === 'Escape') { input.value = ''; run(); }
  });
  list.addEventListener('keydown', function (ev) {
    var links = Array.prototype.slice.call(list.querySelectorAll('a'));
    var i = links.indexOf(document.activeElement);
    if (i < 0) return;
    if (ev.key === 'ArrowDown' && i < links.length - 1) { ev.preventDefault(); links[i + 1].focus(); }
    else if (ev.key === 'ArrowUp') { ev.preventDefault(); (i === 0 ? input : links[i - 1]).focus(); }
    else if (ev.key === 'Escape') { input.focus(); }
  });
  clearBtn.addEventListener('click', function () { input.value = ''; run(); input.focus(); });
  chips.forEach(function (c) {
    c.addEventListener('click', function () { input.value = c.getAttribute('data-search'); run(); input.focus(); });
  });
  // "/" jumps to the search box (like many sites), unless you're typing somewhere
  document.addEventListener('keydown', function (ev) {
    if (ev.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) { ev.preventDefault(); input.focus(); }
  });
  // keep a query typed before the script loaded (or restored by the browser on Back)
  if (input.value) run();
}());
