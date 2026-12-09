/*
  Mr. D Chemistry — Survival Guide widgets (window.Guide). Needs chem.js loaded first.
  Everything is driven by markup, so unit pages need little or no JavaScript for the basics.
  See survival-guide/README.md and survival-guide/_kit/ for copy-paste examples.

  Markup hooks (all optional):
    <span data-f="Ca(NO3)2"></span>            formula with subscripts (text inside is replaced)
    <span data-eq="2 H2 + O2 -> 2 H2O"></span>  equation with subscripts and an arrow
    <div class="steps" data-steps> <ol><li>…</li>…</ol> </div>
                                               step-by-step reveal; adds Next / Show all / Start over buttons
    <form class="check" data-answer="68.1" data-tol="0.02" data-show="68.1 g NH₃"> <label>…</label><input> </form>
         number check (tolerance is relative, default 0.02 = 2 %). Also:
         data-formula="Na2O"            formula check (written form, case matters)
         data-text="iron (III) oxide|iron(III) oxide"   text check (case/space-insensitive, | = alternatives)
         data-choice="metal"            <select> check
         data-hint="Divide by the molar mass." shown after the first wrong try
         data-show="…"                  "Show answer" button appears after two wrong tries
    <div class="mcq" data-correct="2"> <p>question</p> <ul class="mcq-opts"><li><button class="mcq-opt" data-why="…">…</button></li>…</ul> <p class="msg"></p> </div>
         data-correct is the 1-based index of the right option
    <ul class="sort" data-choices="P,C" data-labels="Physical,Chemical"> <li data-answer="C" data-why="new substance">Fireworks exploding</li> … </ul>
    <ul class="targets" data-store="unit-2"> <li><label><input type="checkbox" data-key="molar-mass"><span>I can …</span></label></li> </ul>
    <p class="target-meter" data-for="unit-2"></p>  shows "3 of 8 checked"

  JavaScript helpers for unit tools:
    Guide.h(tag, attrs, children)  -> element  (attrs: {class, text, html, on:{click:fn}, …})
    Guide.chainHTML(Chem.stoich(...), {sig:3, letters:true}) -> HTML string for a dimensional-analysis chain
    Guide.store.get(key, fallback) / Guide.store.set(key, value)   localStorage, safe when blocked
    Guide.announce(el, text)       write to an aria-live element
    Guide.checkNumber(str, answer, tol) -> true/false/null (null = not a number)
    Guide.enhance(rootEl)          run all markup hooks inside newly added HTML
*/
(function () {
  'use strict';
  var Chem = window.Chem;

  /* ---------- tiny helpers ---------- */
  function h(tag, attrs, children) {
    var el = document.createElement(tag);
    attrs = attrs || {};
    Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'on') Object.keys(v).forEach(function (ev) { el.addEventListener(ev, v[ev]); });
      else if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, v);
    });
    (children || []).forEach(function (c) {
      if (c == null) return;
      el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return el;
  }

  var store = {
    get: function (key, fallback) {
      try {
        var v = window.localStorage.getItem('mrd-sg:' + key);
        return v == null ? fallback : JSON.parse(v);
      } catch (e) { return fallback; }
    },
    set: function (key, value) {
      try { window.localStorage.setItem('mrd-sg:' + key, JSON.stringify(value)); } catch (e) { /* storage blocked: fine */ }
    }
  };

  function reduceMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function announce(el, text) { if (el) { el.textContent = ''; window.setTimeout(function () { el.textContent = text; }, 30); } }

  function checkNumber(str, answer, tol) {
    var n = Chem.readNumber(str);
    if (isNaN(n)) return null;
    return Chem.close(n, answer, tol == null ? 0.02 : tol);
  }

  function normText(s) {
    return String(s).toLowerCase().replace(/[‘’]/g, "'").replace(/[-‐–—]/g, ' ').replace(/\s*\(\s*/g, ' (').replace(/\s*\)\s*/g, ') ')
      .replace(/\s+/g, ' ').trim().replace(/[.!]$/, '').replace(/ reactions?$/, '').trim();
  }

  /* ---------- formulas ---------- */
  function initFormulas(root) {
    root.querySelectorAll('[data-f]').forEach(function (el) {
      el.innerHTML = Chem.formulaHTML(el.getAttribute('data-f') || el.textContent);
    });
    root.querySelectorAll('[data-eq]').forEach(function (el) {
      try { el.innerHTML = Chem.equationHTML(el.getAttribute('data-eq')); } catch (e) { el.textContent = el.getAttribute('data-eq'); }
    });
  }

  /* ---------- step-by-step reveal ---------- */
  function initSteps(root) {
    root.querySelectorAll('[data-steps]').forEach(function (box) {
      if (box.dataset.ready) return;
      box.dataset.ready = '1';
      var items = Array.prototype.slice.call(box.querySelectorAll('ol > li'));
      if (!items.length) return;
      var shown = parseInt(box.getAttribute('data-start') || '1', 10);
      var next = h('button', { type: 'button', class: 'btn btn-primary btn-sm', text: 'Show next step' });
      var all = h('button', { type: 'button', class: 'btn btn-ghost btn-sm', text: 'Show all steps' });
      var reset = h('button', { type: 'button', class: 'btn btn-ghost btn-sm', text: 'Start over' });
      var count = h('span', { class: 'step-count', 'aria-live': 'polite' });
      var controls = h('div', { class: 'step-controls' }, [next, all, reset, count]);
      box.appendChild(controls);
      function render(focusNew) {
        items.forEach(function (li, i) {
          var was = !li.hidden;
          li.hidden = i >= shown;
          li.classList.toggle('is-new', !was && !li.hidden && focusNew);
        });
        var done = shown >= items.length;
        next.hidden = done;
        all.hidden = done;
        reset.hidden = shown <= 1;
        count.textContent = done ? 'All ' + items.length + ' steps shown' : 'Step ' + shown + ' of ' + items.length;
      }
      next.addEventListener('click', function () {
        shown = Math.min(items.length, shown + 1);
        render(true);
        var li = items[shown - 1];
        if (li) { li.setAttribute('tabindex', '-1'); li.focus({ preventScroll: true }); li.scrollIntoView({ block: 'nearest', behavior: reduceMotion() ? 'auto' : 'smooth' }); }
      });
      all.addEventListener('click', function () { shown = items.length; render(true); });
      reset.addEventListener('click', function () { shown = 1; render(false); next.focus(); });
      render(false);
    });
  }

  /* ---------- check my answer ---------- */
  function initChecks(root) {
    root.querySelectorAll('form.check').forEach(function (form) {
      if (form.dataset.ready) return;
      form.dataset.ready = '1';
      var input = form.querySelector('input, select');
      if (!input) return;
      if (!input.id) input.id = 'chk-' + Math.random().toString(36).slice(2, 8);
      var label = form.querySelector('label');
      if (label && !label.getAttribute('for')) label.setAttribute('for', input.id);
      if (input.tagName === 'INPUT') { input.setAttribute('autocomplete', 'off'); input.setAttribute('spellcheck', 'false'); }
      var btn = form.querySelector('button[type=submit]') || h('button', { type: 'submit', class: 'btn btn-primary btn-sm', text: 'Check' });
      if (!btn.parentNode) form.appendChild(btn);
      var msg = form.querySelector('.msg') || h('p', { class: 'msg', 'aria-live': 'polite' });
      if (!msg.parentNode) form.appendChild(msg);
      var tries = 0, revealBtn = null;
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var val = input.value;
        if (!String(val).trim()) { msg.className = 'msg info'; msg.textContent = 'Type an answer first.'; return; }
        var ok = null;
        var d = form.dataset;
        if (d.answer != null) {
          ok = checkNumber(val, parseFloat(d.answer), d.tol != null ? parseFloat(d.tol) : 0.02);
          if (ok === null) { msg.className = 'msg info'; msg.textContent = 'Type a number (like 1.61 or 6.02 x 10^23).'; return; }
        } else if (d.formula != null) {
          ok = d.formula.split('|').some(function (f) { return Chem.sameFormula(val, f); });
        } else if (d.text != null) {
          ok = d.text.split('|').some(function (t) { return normText(t) === normText(val); });
        } else if (d.choice != null) {
          ok = val === d.choice;
        }
        tries++;
        input.classList.toggle('is-good', !!ok);
        input.classList.toggle('is-bad', !ok);
        input.setAttribute('aria-invalid', ok ? 'false' : 'true');
        if (ok) {
          msg.className = 'msg good';
          msg.textContent = d.good || '✓ Correct!';
        } else {
          msg.className = 'msg bad';
          var t = '✗ Not yet. ';
          if (tries >= 1 && d.hint) t += 'Hint: ' + d.hint;
          else t += 'Check your units and rounding, then try again.';
          msg.textContent = t;
          if (tries >= 2 && d.show && !revealBtn) {
            revealBtn = h('button', { type: 'button', class: 'btn btn-ghost btn-sm', text: 'Show answer' });
            revealBtn.addEventListener('click', function () {
              var box = h('p', { class: 'answer-reveal' });
              box.innerHTML = '<strong>Answer:</strong> ' + Chem.esc(d.show).replace(/([A-Za-z)])(\d+)/g, '$1<sub>$2</sub>');
              form.appendChild(box);
              revealBtn.remove();
            });
            form.appendChild(revealBtn);
          }
        }
      });
    });
  }

  /* ---------- multiple choice ---------- */
  function initMCQ(root) {
    root.querySelectorAll('.mcq').forEach(function (box) {
      if (box.dataset.ready) return;
      box.dataset.ready = '1';
      var correct = parseInt(box.dataset.correct, 10);
      var opts = Array.prototype.slice.call(box.querySelectorAll('.mcq-opt'));
      var msg = box.querySelector('.msg') || h('p', { class: 'msg', 'aria-live': 'polite' });
      if (!msg.parentNode) box.appendChild(msg);
      opts.forEach(function (b, i) {
        b.setAttribute('type', 'button');
        b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', function () {
          opts.forEach(function (o) { o.setAttribute('aria-pressed', 'false'); o.classList.remove('is-good', 'is-bad'); });
          b.setAttribute('aria-pressed', 'true');
          var ok = i + 1 === correct;
          b.classList.add(ok ? 'is-good' : 'is-bad');
          msg.className = 'msg ' + (ok ? 'good' : 'bad');
          msg.textContent = (ok ? '✓ Correct! ' : '✗ Not quite. ') + (b.dataset.why || '');
        });
      });
    });
  }

  /* ---------- sorting ---------- */
  function initSort(root) {
    root.querySelectorAll('ul.sort').forEach(function (list) {
      if (list.dataset.ready) return;
      list.dataset.ready = '1';
      var choices = (list.dataset.choices || '').split(',');
      var labels = (list.dataset.labels || list.dataset.choices || '').split(',');
      var items = Array.prototype.slice.call(list.children);
      var score = h('p', { class: 'sort-score', 'aria-live': 'polite' });
      list.parentNode.insertBefore(score, list.nextSibling);
      function update() {
        var done = items.filter(function (li) { return li.dataset.picked; }).length;
        var right = items.filter(function (li) { return li.dataset.picked === li.dataset.answer; }).length;
        score.textContent = done ? right + ' of ' + items.length + ' correct' + (done < items.length ? ' (' + (items.length - done) + ' left)' : (right === items.length ? ' — perfect! 🎉' : '')) : '';
      }
      items.forEach(function (li) {
        var text = h('span', { class: 'sort-item' });
        while (li.firstChild) text.appendChild(li.firstChild);
        var fb = h('p', { class: 'sort-feedback', 'aria-live': 'polite' });
        var btns = h('div', { class: 'sort-btns', role: 'group', 'aria-label': 'Choose for: ' + text.textContent });
        choices.forEach(function (c, i) {
          var b = h('button', { type: 'button', class: 'sort-btn', 'aria-pressed': 'false', text: c, title: labels[i] || c, 'aria-label': labels[i] || c });
          b.addEventListener('click', function () {
            btns.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
            b.setAttribute('aria-pressed', 'true');
            li.dataset.picked = c;
            var ok = c === li.dataset.answer;
            li.classList.toggle('is-good', ok);
            li.classList.toggle('is-bad', !ok);
            fb.textContent = (ok ? '✓ ' : '✗ Answer: ' + (labels[choices.indexOf(li.dataset.answer)] || li.dataset.answer) + '. ') + (li.dataset.why || '');
            update();
          });
          btns.appendChild(b);
        });
        li.appendChild(text);
        li.appendChild(btns);
        li.appendChild(fb);
      });
    });
  }

  /* ---------- learning-target checklists ---------- */
  function initTargets(root) {
    root.querySelectorAll('ul.targets').forEach(function (list) {
      if (list.dataset.ready) return;
      list.dataset.ready = '1';
      var key = 'targets:' + (list.dataset.store || document.body.dataset.page || 'page');
      var saved = store.get(key, {});
      var boxes = Array.prototype.slice.call(list.querySelectorAll('input[type=checkbox]'));
      var meter = document.querySelector('.target-meter[data-for="' + (list.dataset.store || '') + '"]');
      function render() {
        if (!meter) return;
        var n = boxes.filter(function (b) { return b.checked; }).length;
        meter.innerHTML = '';
        var m = h('meter', { min: '0', max: String(boxes.length), value: String(n), 'aria-hidden': 'true' });
        meter.appendChild(h('span', { text: n + ' of ' + boxes.length + ' checked' }));
        meter.appendChild(m);
      }
      boxes.forEach(function (b) {
        b.checked = !!saved[b.dataset.key];
        b.addEventListener('change', function () { saved[b.dataset.key] = b.checked; store.set(key, saved); render(); });
      });
      render();
    });
  }

  /* ---------- dimensional-analysis chain ---------- */
  function qty(q, cls) {
    var v;
    if (typeof q.value !== 'number') v = Chem.esc(q.value);
    else if (q.value === Chem.AVOGADRO) v = Chem.numHTML(q.value, 3);          // 6.02 × 10^23
    else if (q.unit === 'g' && q.value !== 1) v = q.value.toFixed(2);           // molar masses keep 2 dp (32.00 g O2)
    else if (Number.isInteger(q.value) && q.value < 1e6) v = String(q.value);  // coefficients, 1 mol
    else v = q.value.toFixed(2);                                               // molar masses (2 dp)
    var u = '<span class="' + (cls || '') + '">' + Chem.esc(q.unit) + ' ' + Chem.formulaHTML(q.formula) + '</span>';
    return v + ' ' + u;
  }
  // result = Chem.stoich(...). opts: {sig: answer sig figs (3), letters: show Mole Map letters (true), upto: show only first N factors}
  function chainHTML(result, opts) {
    opts = opts || {};
    var sig = opts.sig || 3;
    var upto = opts.upto == null ? result.factors.length : opts.upto;
    var f = result.factors.slice(0, upto);
    function key(q) { return q.unit + '|' + Chem.clean(q.formula); }
    var html = '<div class="chain" role="group" aria-label="Conversion chain">';
    var startCancel = f.length && key(result.start) === key(f[0].bottom);
    html += '<span class="chain-start">' + Chem.numHTML(result.start.value, opts.startSig || sig) + ' <span class="' + (startCancel ? 'cancel' : '') + '">' + Chem.esc(result.start.unit) + ' ' + Chem.formulaHTML(result.start.formula) + '</span></span>';
    f.forEach(function (fa, i) {
      var topCancel = i + 1 < f.length && key(fa.top) === key(f[i + 1].bottom);
      var botCancel = i === 0 ? startCancel : key(f[i - 1].top) === key(fa.bottom);
      html += '<span class="chain-op" aria-hidden="true">×</span>';
      html += '<span class="chain-factor">' + (opts.letters === false || !fa.letter ? '' : '<span class="chain-letter" title="Mole Map step ' + fa.letter + '">' + fa.letter + '</span>') +
        '<span class="frac"><span>' + qty(fa.top, topCancel ? 'cancel' : '') + '</span><span>' + qty(fa.bottom, botCancel ? 'cancel' : '') + '</span></span></span>';
    });
    if (upto >= result.factors.length) {
      html += '<span class="chain-op" aria-hidden="true">=</span><span class="chain-answer">' + Chem.numHTML(result.answer, sig) + ' ' + Chem.esc(result.answerUnit) + ' ' + Chem.formulaHTML(opts.answerFormula || (result.factors.length ? result.factors[result.factors.length - 1].top.formula : result.start.formula)) + '</span>';
    }
    html += '</div>';
    return html;
  }

  /* ---------- heading ids for search links ----------
     Same rule as tools/build-search-index.py: every <h3> in <main> without an id gets "t-" + slug(text),
     numbered -2, -3 … when repeated. Runs before unit.js adds anything, so ids match the index. */
  var SUBMAP = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9',
    '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁺': '+', '⁻': '-' };
  var BLOCK = /^(P|DIV|LI|OL|UL|H1|H2|H3|H4|SUMMARY|TD|TH|TR|DT|DD|BR|SECTION|ARTICLE|DETAILS|SMALL|FIGCAPTION|TABLE|FIGURE)$/;
  function textOf(el) {
    var out = '';
    el.childNodes.forEach(function (c) {
      if (c.nodeType === 3) out += c.nodeValue;
      else if (c.nodeType === 1 && !/^(SCRIPT|STYLE|SVG|TEMPLATE)$/i.test(c.tagName)) {
        var t = textOf(c);
        out += BLOCK.test(c.tagName) ? ' ' + t + ' ' : t;
      }
    });
    return out;
  }
  function slug(text) {
    var s = String(text).replace(/[₀-₉⁰¹²³⁴-⁹⁺⁻]/g, function (c) { return SUBMAP[c] || c; }).toLowerCase();
    s = s.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    return s.slice(0, 48).replace(/^-+|-+$/g, '') || 'section';
  }
  var headingsDone = false;
  function headingIds() {
    if (headingsDone) return;
    headingsDone = true;
    var main = document.querySelector('main');
    if (!main) return;
    var used = {};
    main.querySelectorAll('[id]').forEach(function (el) { used[el.id] = 1; });
    main.querySelectorAll('h3').forEach(function (h) {
      if (h.id) return;
      var title = textOf(h).replace(/\s+/g, ' ').trim();
      if (!title) return;
      var base = 't-' + slug(title), id = base, k = 2;
      while (used[id]) { id = base + '-' + k; k++; }
      used[id] = 1;
      h.id = id;
    });
    var hash = decodeURIComponent((location.hash || '').slice(1));
    var target = hash && document.getElementById(hash);
    if (target) {
      var d = target.closest('details');
      if (d) d.open = true;
      window.setTimeout(function () { target.scrollIntoView({ block: 'start' }); }, 60);
      target.classList.add('is-search-hit');
    }
  }

  function enhance(root) {
    root = root || document;
    headingIds();
    initFormulas(root);
    initSteps(root);
    initChecks(root);
    initMCQ(root);
    initSort(root);
    initTargets(root);
  }

  window.Guide = { h: h, store: store, announce: announce, checkNumber: checkNumber, chainHTML: chainHTML, enhance: enhance, normText: normText };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { enhance(document); });
  else enhance(document);
}());
