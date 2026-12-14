/*
  Review Guide script. No inline handlers (CSP). Two jobs:
  1. The "Print" buttons (every copy of the guide).
  2. The online copy (body.rg-ia): type or drag answers, check them, show them, save them on this device.
     Controls (all are plain HTML made by build.py):
       input.blank-in / input.wline-in / input.lbox-in   typed answers. data-ans = right answer(s), "|" between alternatives.
       data-free (+ data-model)                          free writing: not graded, a model answer is shown after Check.
       input.box-in[data-ans]                            graded check boxes (1 = should be checked), grouped by row or list.
       button.pick-in / button.bub-in[data-ok]           circle choices and A-D bubbles; one per group.
       button.chip[data-chip]                            word bank: drag onto a blank, or tap the word and then the blank.
       svg.rg-grid-ia                                    bar graph: click a column to set the bar height.
*/
(function () {
  'use strict';

  /* ---------- Print buttons ---------- */
  var printButtons = document.querySelectorAll('[data-print]');
  Array.prototype.forEach.call(printButtons, function (btn) {
    btn.addEventListener('click', function () { if (typeof window.print === 'function') window.print(); });
  });

  if (!document.body.classList.contains('rg-ia')) return;

  var STORE_KEY = 'ps-review-guide-v1';
  var SVGNS = 'http://www.w3.org/2000/svg';
  var main = document.getElementById('main');
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || main).querySelectorAll(sel)); };

  /* ---------- Give every control a stable id (the page is static, so DOM order is stable) ---------- */
  var controls = $$('input.blank-in, input.wline-in, textarea.wline-in, input.lbox-in, input.box-in, button.pick-in, button.bub-in, button.face-in');
  controls.forEach(function (el, i) { el.setAttribute('data-rid', String(i)); });
  var graph = document.querySelector('.rg-grid-ia');
  var scaleInput = document.querySelector('[data-scale]');
  if (scaleInput) scaleInput.setAttribute('data-rid', 'scale');

  /* ---------- Accessible names ---------- */
  function contextText(el) {
    var host = el.closest('li, td, tr, p, .frame, article') || el.parentElement;
    var t = host ? host.textContent : '';
    t = t.replace(/\s+/g, ' ').trim();
    return t.length > 90 ? t.slice(0, 90) + '…' : t;
  }
  controls.forEach(function (el) {
    if (el.hasAttribute('aria-label') || el.id) return;
    if (el.matches('button.pick-in')) return;
    el.setAttribute('aria-label', (el.matches('.lbox-in') ? 'Answer box. ' : el.matches('.box-in') ? 'Check box. ' : 'Write here. ') + contextText(el));
  });

  /* ---------- Normalizing typed answers ---------- */
  function norm(s) {
    return String(s).toLowerCase().replace(/[−–—]/g, '-').replace(/\s+/g, ' ').replace(/^\+\s*/, '').replace(/[.!]+$/, '').trim();
  }
  function answers(el) { return (el.getAttribute('data-ans') || '').split('|').map(norm); }
  function primary(el) { return (el.getAttribute('data-ans') || '').split('|')[0]; }
  function isRight(el) {
    var v = norm(el.value);
    return v !== '' && answers(el).indexOf(v) !== -1;
  }

  /* ---------- Saving (this device only) ---------- */
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem(STORE_KEY) || '{}') || {}; } catch (e) { saved = {}; }
  var saveTimer = null;
  function readState() {
    var st = {};
    controls.forEach(function (el) {
      var id = el.getAttribute('data-rid');
      if (el.matches('input[type=checkbox]')) { if (el.checked) st[id] = 1; }
      else if (el.matches('button')) { if (el.getAttribute('aria-pressed') === 'true') st[id] = 1; }
      else if (el.value) st[id] = el.value;
    });
    if (scaleInput && scaleInput.value) st.scale = scaleInput.value;
    if (graph) st.bars = graph._rows.slice();
    return st;
  }
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try { localStorage.setItem(STORE_KEY, JSON.stringify(readState())); } catch (e) { /* private mode: fine */ }
    }, 250);
  }
  function setPressed(btn, on) {
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.classList.toggle('on', !!on);
  }
  function autosize(el) {
    if (el.tagName !== 'TEXTAREA') return;
    el.style.height = 'auto';
    el.style.height = Math.max(el.scrollHeight + 2, 0) + 'px';
  }

  /* ---------- Bar graph ---------- */
  var BASE = 320, ROW = 15, ROWS = 20, X0 = 80, COLW = 100;
  function svgEl(name, attrs) {
    var e = document.createElementNS(SVGNS, name);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    return e;
  }
  function drawBar(i) {
    var rows = graph._rows[i], bar = graph._bars[i], g = graph._cols[i];
    bar.setAttribute('y', String(BASE - rows * ROW));
    bar.setAttribute('height', String(rows * ROW));
    g.setAttribute('aria-valuenow', String(rows));
    g.setAttribute('aria-valuetext', rows + ' lines tall');
  }
  function drawScaleLabels() {
    var s = parseFloat(scaleInput && scaleInput.value);
    graph._labels.forEach(function (t, k) {
      t.textContent = s > 0 ? String(Math.round(k * 5 * s * 100) / 100) : '';
    });
  }
  function setBars(rows) {
    for (var i = 0; i < 5; i++) { graph._rows[i] = Math.max(0, Math.min(ROWS, rows[i] | 0)); drawBar(i); }
  }
  function initGraph() {
    if (!graph) return;
    graph._rows = [0, 0, 0, 0, 0];
    graph._bars = []; graph._cols = []; graph._labels = [];
    for (var k = 0; k <= 4; k++) {
      var t = svgEl('text', { 'class': 's-text s-small', x: X0 - 8, y: BASE - k * 5 * ROW + 4, 'text-anchor': 'end' });
      graph.appendChild(t); graph._labels.push(t);
    }
    var names = ['10', '20', '30', '40', '50'];
    names.forEach(function (n, i) {
      var bar = svgEl('rect', { 'class': 's-bar s-bar-' + (i + 1), x: X0 + 25 + i * COLW, y: BASE, width: 50, height: 0 });
      var g = svgEl('g', { 'class': 'bar-col', tabindex: '0', role: 'slider', 'aria-orientation': 'vertical',
        'aria-label': 'Bar for ' + n + ' minutes. Use the up and down arrow keys.', 'aria-valuemin': '0', 'aria-valuemax': String(ROWS), 'aria-valuenow': '0' });
      var hit = svgEl('rect', { 'class': 'bar-hit', x: X0 + i * COLW, y: 20, width: COLW, height: BASE - 20 + 4 });
      g.appendChild(hit); g.appendChild(bar);
      graph.appendChild(g);
      graph._bars.push(bar); graph._cols.push(g);
      hit.addEventListener('click', function (ev) {
        var r = graph.getBoundingClientRect();
        var y = (ev.clientY - r.top) * (370 / r.height);
        graph._rows[i] = Math.max(0, Math.min(ROWS, Math.round((BASE - y) / ROW)));
        drawBar(i); clearMarks(graph.closest('.rg-q')); save();
      });
      g.addEventListener('keydown', function (ev) {
        var d = ev.key === 'ArrowUp' || ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowDown' || ev.key === 'ArrowLeft' ? -1 : 0;
        if (ev.key === 'Home') graph._rows[i] = 0;
        else if (ev.key === 'End') graph._rows[i] = ROWS;
        else if (d) graph._rows[i] = Math.max(0, Math.min(ROWS, graph._rows[i] + d));
        else return;
        ev.preventDefault(); drawBar(i); clearMarks(graph.closest('.rg-q')); save();
      });
    });
    // keep the axis on top of the bars
    var axis = graph.querySelector('.s-axis');
    if (axis) graph.appendChild(axis);
    if (scaleInput) scaleInput.addEventListener('input', drawScaleLabels);
  }
  function graphTargets() { return graph.getAttribute('data-vals').split(',').map(Number); }
  function graphResult() {
    var s = parseFloat(scaleInput && scaleInput.value);
    if (!(s > 0)) return { ok: false, why: 'Type your scale first: each line = how many mL?' };
    var vals = graphTargets();
    var bad = [];
    vals.forEach(function (v, i) {
      if (Math.abs(graph._rows[i] * s - v) > s / 2 + 1e-9) bad.push(i);
    });
    if (graph._rows.every(function (r) { return r === 0; })) return { ok: false, why: 'Click the columns to make your bars.' };
    return bad.length ? { ok: false, why: 'Check the bars for ' + bad.map(function (i) { return (i + 1) * 10; }).join(', ') + ' minutes. Use the data table.' } : { ok: true };
  }

  /* ---------- Restore ---------- */
  function restore() {
    controls.forEach(function (el) {
      var v = saved[el.getAttribute('data-rid')];
      if (v === undefined) return;
      if (el.matches('input[type=checkbox]')) el.checked = true;
      else if (el.matches('button')) setPressed(el, true);
      else { el.value = v; autosize(el); }
    });
    if (scaleInput && saved.scale) scaleInput.value = saved.scale;
    if (graph) { if (saved.bars && saved.bars.length === 5) setBars(saved.bars); drawScaleLabels(); }
  }

  /* ---------- Marks and messages ---------- */
  function clearMarks(root) {
    if (!root) return;
    $$('.mark, .model-ans, .grp-mark', root).forEach(function (n) { n.remove(); });
    $$('.is-right, .is-wrong, .is-shown', root).forEach(function (n) { n.classList.remove('is-right', 'is-wrong', 'is-shown'); });
  }
  function mark(host, ok, afterEl) {
    var m = document.createElement('span');
    m.className = 'mark ' + (ok ? 'mark-ok' : 'mark-bad');
    m.setAttribute('aria-hidden', 'false');
    m.textContent = ok ? ' ✓' : ' ✗';
    var sr = document.createElement('span');
    sr.className = 'sr-only'; sr.textContent = ok ? ' correct' : ' try again';
    m.appendChild(sr);
    if (afterEl && afterEl.parentNode) afterEl.parentNode.insertBefore(m, afterEl.nextSibling);
    else host.appendChild(m);
    return m;
  }
  function modelNote(el, text) {
    var d = document.createElement('div');
    d.className = 'model-ans';
    d.innerHTML = '<strong>Model answer:</strong> ';
    d.appendChild(document.createTextNode(text));
    var host = el.closest('.rg-cer-row, td, li, p') || el.parentNode;
    if (host && host.tagName === 'P' && host.parentNode) host.parentNode.insertBefore(d, host.nextSibling);
    else host.appendChild(d);
  }

  /* ---------- Checking ---------- */
  function groupsOf(part) {
    var picks = [], seenP = [];
    $$('button.pick-in', part).forEach(function (b) {
      if (seenP.indexOf(b.parentElement) === -1) seenP.push(b.parentElement);
    });
    seenP.forEach(function (host) { picks.push({ host: host, btns: $$('button.pick-in', host).filter(function (b) { return b.parentElement === host; }) }); });
    var bubs = [], seenB = [];
    $$('button.bub-in', part).forEach(function (b) {
      var host = b.closest('ul') || b.parentElement;
      if (seenB.indexOf(host) === -1) seenB.push(host);
    });
    seenB.forEach(function (host) { bubs.push({ host: host, btns: $$('button.bub-in', host) }); });
    var boxHosts = [];
    $$('input.box-in[data-ans]', part).forEach(function (b) {
      var host = b.closest('tr') || b.closest('ul');
      if (host && boxHosts.indexOf(host) === -1) boxHosts.push(host);
    });
    return { picks: picks, bubs: bubs, boxes: boxHosts };
  }

  function checkPart(part) {
    clearMarks(part);
    var right = 0, total = 0, empty = 0, free = 0;

    $$('input.blank-in[data-ans], input.wline-in[data-ans], input.lbox-in', part).forEach(function (el) {
      total++;
      var ok = isRight(el);
      if (!el.value.trim()) empty++;
      if (ok) right++;
      el.classList.add(ok ? 'is-right' : 'is-wrong');
      mark(null, ok, el);
    });

    $$('[data-free]', part).forEach(function (el) {
      if (el.value.trim()) { free++; modelNote(el, el.getAttribute('data-model')); el.classList.add('is-shown'); }
      else empty++;
    });

    var g = groupsOf(part);
    [g.picks, g.bubs].forEach(function (list) {
      list.forEach(function (grp) {
        total++;
        var chosen = grp.btns.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; })[0];
        if (!chosen) {
          empty++;
          var m = mark(grp.host, false);
          m.classList.add('grp-mark');
          return;
        }
        var ok = chosen.getAttribute('data-ok') === '1';
        if (ok) right++;
        chosen.classList.add(ok ? 'is-right' : 'is-wrong');
        mark(chosen, ok, chosen);
      });
    });
    g.boxes.forEach(function (host) {
      total++;
      var boxes = $$('input.box-in[data-ans]', host);
      var any = boxes.some(function (b) { return b.checked; });
      var ok = any && boxes.every(function (b) { return b.checked === (b.getAttribute('data-ans') === '1'); });
      if (!any) empty++;
      if (ok) right++;
      host.classList.add(ok ? 'is-right' : 'is-wrong');
      var target = host.tagName === 'TR' ? host.lastElementChild : host;
      var m = mark(target, ok);
      if (host.tagName === 'UL') { m.classList.add('grp-mark'); }
    });

    var gr = null;
    if (graph && part.contains(graph)) {
      total++;
      gr = graphResult();
      var q = graph.closest('.rg-q');
      var note = document.createElement('p');
      note.className = 'model-ans mark-graph ' + (gr.ok ? 'is-right' : 'is-wrong');
      note.textContent = gr.ok ? '✓ Your bars match the data table.' : '✗ ' + gr.why;
      graph.closest('figure').appendChild(note);
      if (gr.ok) right++; else if (graph._rows.every(function (r) { return r === 0; })) empty++;
    }

    var msg;
    if (total && right === total) msg = '🎉 All ' + total + ' answers are right!';
    else msg = right + ' of ' + total + ' right. Fix the orange ones (✗), then check again.';
    if (empty) msg += ' ' + empty + ' not answered yet.';
    if (free) msg += ' Compare your writing with the model answers.';
    var bar = part.querySelector('.rg-checkbar');
    if (bar) {
      bar.querySelector('.rg-result').textContent = msg;
      bar.querySelector('[data-show-part]').hidden = right === total && total > 0;
    }
    return { right: right, total: total };
  }

  /* ---------- Showing the answers ---------- */
  function showPart(part) {
    clearMarks(part);
    $$('input.blank-in[data-ans], input.wline-in[data-ans], input.lbox-in', part).forEach(function (el) {
      el.value = primary(el); el.classList.add('is-shown');
    });
    $$('[data-free]', part).forEach(function (el) {
      el.value = el.getAttribute('data-model'); autosize(el); el.classList.add('is-shown');
    });
    $$('input.box-in[data-ans]', part).forEach(function (el) { el.checked = el.getAttribute('data-ans') === '1'; });
    $$('button.pick-in, button.bub-in', part).forEach(function (b) { setPressed(b, b.getAttribute('data-ok') === '1'); });
    if (graph && part.contains(graph)) {
      if (scaleInput) scaleInput.value = '2';
      setBars(graphTargets().map(function (v) { return Math.round(v / 2); }));
      drawScaleLabels();
    }
    var bar = part.querySelector('.rg-checkbar');
    if (bar) bar.querySelector('.rg-result').textContent = '💡 The answers are filled in (blue). Read them, then try the part again.';
    save();
  }

  /* ---------- Events: typing, picking, boxes, faces ---------- */
  main.addEventListener('input', function (ev) {
    var el = ev.target;
    if (!el.matches('input, textarea')) return;
    if (el.classList.contains('is-right') || el.classList.contains('is-wrong') || el.classList.contains('is-shown')) {
      el.classList.remove('is-right', 'is-wrong', 'is-shown');
      var nx = el.nextElementSibling;
      if (nx && nx.classList.contains('mark')) nx.remove();
    }
    autosize(el);
    save();
  });

  main.addEventListener('change', function (ev) {
    var el = ev.target;
    if (!el.matches('input.box-in')) return;
    // Observation / inference rows: one box per row
    var row = el.closest('.rg-oi tr');
    if (row && el.checked) $$('input.box-in', row).forEach(function (o) { if (o !== el) o.checked = false; });
    var host = el.closest('tr') || el.closest('ul');
    if (host) {
      host.classList.remove('is-right', 'is-wrong');
      $$('.mark', host).forEach(function (n) { n.remove(); });
    }
    save();
  });

  main.addEventListener('click', function (ev) {
    var t = ev.target;
    var btn = t.closest ? t.closest('button.pick-in, button.bub-in, button.face-in') : null;
    // clicking the text of a lettered option picks its bubble
    if (!btn && t.closest) {
      var li = t.closest('.rg-opts li');
      if (li && !t.closest('button')) btn = li.querySelector('button.bub-in');
    }
    if (btn) {
      var host = btn.matches('.pick-in') ? btn.parentElement : btn.matches('.bub-in') ? (btn.closest('ul') || btn.parentElement) : btn.parentElement;
      var group = $$(btn.matches('.pick-in') ? 'button.pick-in' : btn.matches('.bub-in') ? 'button.bub-in' : 'button.face-in', host)
        .filter(function (b) { return btn.matches('.pick-in') ? b.parentElement === host : true; });
      var wasOn = btn.getAttribute('aria-pressed') === 'true';
      group.forEach(function (b) {
        setPressed(b, false);
        b.classList.remove('is-right', 'is-wrong');
        $$('.mark', b).forEach(function (n) { n.remove(); });
      });
      if (!wasOn) setPressed(btn, true);
      $$('.grp-mark', host).forEach(function (n) { n.remove(); });
      var nx = btn.nextElementSibling;
      if (nx && nx.classList.contains('mark')) nx.remove();
      save();
      return;
    }

    // word bank: tap a word, then tap a blank
    var chip = t.closest ? t.closest('button.chip') : null;
    if (chip && lastBlank && !lastBlank.value.trim()) {
      // a blank was clicked first: put the word in that blank
      var target = lastBlank;
      lastBlank = null;
      fill(target, chip.getAttribute('data-chip'));
      return;
    }
    if (chip) {
      var was = chip.classList.contains('is-picked');
      $$('button.chip.is-picked').forEach(function (c) { c.classList.remove('is-picked'); c.setAttribute('aria-pressed', 'false'); });
      if (!was) { chip.classList.add('is-picked'); chip.setAttribute('aria-pressed', 'true'); }
      return;
    }
    var picked = main.querySelector('button.chip.is-picked');
    if (picked && t.matches && t.matches('input.blank-in, input.wline-in, textarea.wline-in, input.lbox-in') && !t.matches('[data-scale]')) {
      fill(t, picked.getAttribute('data-chip'));
      picked.classList.remove('is-picked'); picked.setAttribute('aria-pressed', 'false');
    }
  });

  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') {
      $$('button.chip.is-picked').forEach(function (c) { c.classList.remove('is-picked'); c.setAttribute('aria-pressed', 'false'); });
    }
  });

  // remember the last blank you clicked, so "blank first, then word" works too
  var lastBlank = null;
  var BLANK_SEL = 'input.blank-in, input.wline-in, textarea.wline-in, input.lbox-in';
  main.addEventListener('focusin', function (ev) {
    var el = ev.target;
    if (el.matches && el.matches(BLANK_SEL) && !el.matches('[data-scale]')) lastBlank = el;
    else if (!(el.matches && el.matches('button.chip'))) lastBlank = null;
  });

  function fill(el, text) {
    el.value = text;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.focus();
  }

  /* ---------- Events: dragging a word into a blank ---------- */
  var dragText = '';
  main.addEventListener('dragstart', function (ev) {
    var chip = ev.target.closest ? ev.target.closest('button.chip') : null;
    if (!chip) return;
    dragText = chip.getAttribute('data-chip');
    ev.dataTransfer.setData('text/plain', dragText);
    ev.dataTransfer.effectAllowed = 'copy';
    chip.classList.add('is-dragging');
  });
  main.addEventListener('dragend', function (ev) {
    dragText = '';
    $$('.is-dragging, .is-over').forEach(function (n) { n.classList.remove('is-dragging', 'is-over'); });
  });
  function dropTarget(ev) {
    var el = ev.target;
    return el && el.matches && el.matches('input.blank-in, input.wline-in, textarea.wline-in, input.lbox-in') && !el.matches('[data-scale]') ? el : null;
  }
  main.addEventListener('dragover', function (ev) {
    var el = dropTarget(ev);
    if (!el || !dragText) return;
    ev.preventDefault();
    ev.dataTransfer.dropEffect = 'copy';
    el.classList.add('is-over');
  });
  main.addEventListener('dragleave', function (ev) {
    var el = dropTarget(ev);
    if (el) el.classList.remove('is-over');
  });
  main.addEventListener('drop', function (ev) {
    var el = dropTarget(ev);
    if (!el || !dragText) return;
    ev.preventDefault();
    el.classList.remove('is-over');
    fill(el, dragText);
    dragText = '';
  });

  /* ---------- Buttons ---------- */
  main.addEventListener('click', function (ev) {
    var t = ev.target.closest ? ev.target.closest('button') : null;
    if (!t) return;
    var part = t.closest('.rg-part');
    if (t.hasAttribute('data-check-part') && part) {
      var r = checkPart(part);
      var showBtn = part.querySelector('[data-show-part]');
      if (showBtn) showBtn.hidden = r.total > 0 && r.right === r.total;
    } else if (t.hasAttribute('data-show-part') && part) {
      showPart(part);
    } else if (t.hasAttribute('data-check-all')) {
      var tr = 0, tt = 0;
      $$('.rg-part').forEach(function (p) { var x = checkPart(p); tr += x.right; tt += x.total; });
      var total = document.getElementById('rg-total');
      if (total) total.textContent = 'All parts: ' + tr + ' of ' + tt + ' right. Scroll down to see each part.';
    } else if (t.hasAttribute('data-reset')) {
      if (window.confirm('Erase all your answers on this page? You cannot undo this.')) resetAll();
    }
  });

  function resetAll() {
    clearMarks(main);
    controls.forEach(function (el) {
      if (el.matches('input[type=checkbox]')) el.checked = false;
      else if (el.matches('button')) setPressed(el, false);
      else { el.value = ''; autosize(el); }
      el.classList.remove('is-right', 'is-wrong', 'is-shown');
    });
    if (scaleInput) scaleInput.value = '';
    if (graph) { setBars([0, 0, 0, 0, 0]); drawScaleLabels(); }
    $$('.rg-result').forEach(function (n) { n.textContent = ''; });
    $$('[data-show-part]').forEach(function (n) { n.hidden = true; });
    try { localStorage.removeItem(STORE_KEY); } catch (e) { /* ignore */ }
  }

  initGraph();
  restore();
  $$('textarea.wline-in').forEach(autosize);
  window.addEventListener('beforeprint', function () { $$('textarea.wline-in').forEach(autosize); });
}());
