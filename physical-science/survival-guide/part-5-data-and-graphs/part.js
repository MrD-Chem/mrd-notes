/* Part 5 tools. No network calls; saved learning targets use the shared Guide.store. */
(function () {
  'use strict';
  var Guide = window.Guide;
  if (!Guide) return;
  var ns = 'http://www.w3.org/2000/svg';
  var h = Guide.h;

  function byId(id) { return document.getElementById(id); }
  function svgNode(tag, attrs, text) {
    var node = document.createElementNS(ns, tag);
    Object.keys(attrs || {}).forEach(function (key) { node.setAttribute(key, attrs[key]); });
    if (text != null) node.textContent = text;
    return node;
  }
  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }

  /* Every curve's true minimum is at y: its quadratic control is y + 9,
     with both end points at y - 9. The midpoint is therefore exactly y. */
  function drawCylinder(config) {
    var max = config.max, step = config.step, major = config.major, value = config.value;
    var y = 280 - value / max * 220;
    var last = Math.floor(value / major) * major;
    var count = (value - last) / step;
    var label = 'Cylinder. Scale: 0 to ' + max + ' mL. Numbered marks are ' + major +
      ' mL apart, with ' + (major / step) + ' equal spaces. The bottom of the curve is ' +
      count + ' small spaces above ' + last + ' mL.';
    var svg = svgNode('svg', { viewBox: '0 0 220 330', class: 'p5-cylinder', role: 'img', 'aria-label': label });
    svg.appendChild(svgNode('path', { class: 'p5-glass', d: 'M77 35V292Q77 300 85 300H135Q143 300 143 292V35M70 35H150M80 300L65 314H155L140 300' }));
    svg.appendChild(svgNode('path', { class: 'p5-water', d: 'M79 ' + (y - 9) + 'Q110 ' + (y + 9) + ' 141 ' + (y - 9) + 'V291Q141 298 133 298H87Q79 298 79 291Z' }));
    for (var v = 0; v <= max; v += step) {
      var tickY = 280 - v / max * 220;
      var numbered = v % major === 0;
      svg.appendChild(svgNode('path', { class: 'p5-mark', d: 'M' + (numbered ? 77 : 86) + ' ' + tickY + 'H103' }));
      if (numbered) svg.appendChild(svgNode('text', { x: 67, y: tickY + 6, 'text-anchor': 'end' }, v));
    }
    svg.appendChild(svgNode('path', { class: 'p5-meniscus', d: 'M79 ' + (y - 9) + 'Q110 ' + (y + 9) + ' 141 ' + (y - 9) }));
    svg.appendChild(svgNode('circle', { class: 'p5-read-dot', cx: 110, cy: y, r: 3 }));
    svg.appendChild(svgNode('text', { x: 110, y: 24, 'text-anchor': 'middle' }, 'mL'));
    return svg;
  }

  function initReader() {
    var picture = byId('p5-r-picture'), form = byId('p5-r-form'), input = byId('p5-r-answer');
    var msg = byId('p5-r-msg'), hint = byId('p5-r-hint'), math = byId('p5-r-math');
    var next = byId('p5-r-new'), round = byId('p5-r-round');
    if (!picture || !form || !input || !msg || !hint || !math || !next || !round) return;
    var scales = [
      { max: 10, step: 1, major: 5 },
      { max: 40, step: 2, major: 10 },
      { max: 50, step: 5, major: 10 },
      { max: 100, step: 5, major: 25 }
    ];
    var bag = [], current = null, number = 0, previousValue = null;
    function makeRound(focus) {
      // Shuffle a bag so students see every scale before any scale repeats.
      if (!bag.length) {
        bag = scales.slice();
        for (var i = bag.length - 1; i > 0; i--) {
          var j = Math.floor(Math.random() * (i + 1));
          var temp = bag[i]; bag[i] = bag[j]; bag[j] = temp;
        }
        if (current && bag[bag.length - 1].max === current.max) {
          var first = bag[0]; bag[0] = bag[bag.length - 1]; bag[bag.length - 1] = first;
        }
      }
      var scale = bag.pop();
      var marks = scale.max / scale.step;
      var mark = 1 + Math.floor(Math.random() * (marks - 1));
      if (mark * scale.step === previousValue) mark = mark % (marks - 1) + 1;
      current = { max: scale.max, step: scale.step, major: scale.major, value: mark * scale.step };
      previousValue = current.value;
      clear(picture); picture.appendChild(drawCylinder(current));
      input.value = ''; input.removeAttribute('aria-invalid'); input.classList.remove('is-good', 'is-bad');
      msg.textContent = ''; msg.className = 'msg';
      math.hidden = true; hint.setAttribute('aria-expanded', 'false'); hint.textContent = 'Show mark hint';
      math.textContent = '(' + scale.major + ' − 0) ÷ ' + (scale.major / scale.step) + ' spaces = ' + scale.step + ' mL each.';
      number++;
      round.textContent = 'Cylinder ' + number + ' · Read the new scale.';
      if (focus) input.focus();
    }
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var raw = input.value.trim();
      var valid = /^(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw);
      if (!valid) {
        msg.className = 'msg info'; msg.textContent = 'Type a number, like 12 or 12.5.';
        input.setAttribute('aria-invalid', 'true'); input.classList.remove('is-good');
        return;
      }
      var answer = Number(raw);
      var ok = Math.abs(answer - current.value) <= current.step / 2 + 1e-9;
      input.setAttribute('aria-invalid', ok ? 'false' : 'true');
      input.classList.toggle('is-good', ok); input.classList.toggle('is-bad', !ok);
      msg.className = 'msg ' + (ok ? 'good' : 'bad');
      msg.textContent = ok ? '✓ Yes! The bottom is at ' + current.value + ' mL. Each small mark is ' + current.step + ' mL.' :
        'Not yet. Read the bottom of the curve. Each small mark is ' + current.step + ' mL. Try the mark hint.';
    });
    hint.addEventListener('click', function () {
      math.hidden = !math.hidden;
      hint.setAttribute('aria-expanded', String(!math.hidden));
      hint.textContent = math.hidden ? 'Show mark hint' : 'Hide mark hint';
    });
    next.addEventListener('click', function () { makeRound(true); });
    makeRound(false);
  }

  function initBuilder() {
    var title = byId('p5-g-title'), x = byId('p5-g-x'), y = byId('p5-g-y'), scale = byId('p5-g-scale');
    var heading = byId('p5-g-heading'), chart = byId('p5-g-svg'), key = byId('p5-g-key');
    var keyToggle = byId('p5-g-add-key'), controls = byId('p5-g-bars'), list = byId('p5-g-checks');
    var progress = byId('p5-g-progress'), reset = byId('p5-g-reset'), scaleNote = byId('p5-g-scale-note');
    if (!title || !x || !y || !scale || !heading || !chart || !key || !keyToggle || !controls || !list || !progress || !reset || !scaleNote) return;
    var groups = [0, 10, 20, 30, 40], targets = [4, 8, 12, 16, 20];
    var heights = [0, 0, 0, 0, 0], colors = ['', '', '', '', ''];
    var palette = [['blue', 'Blue'], ['gold', 'Gold'], ['pink', 'Pink'], ['green', 'Green'], ['violet', 'Violet']];
    var labels = { 'water-unit': 'Water each day (mL)', water: 'Water each day', 'height-unit': 'Plant height (cm)', height: 'Plant height' };
    var rules = [
      'Title.',
      'X-axis (IV): label the bottom axis with what was changed and include units.',
      'Y-axis (DV): label the side axis with what was measured and include units.',
      'Scale: start at 0 and count by the same number each time.',
      'Spacing: make all bars the same width with equal spaces between them.',
      'Color the bars: a different color for each bar.',
      'Add a key to show what each color represents.',
      'Check: neat, accurate, easy to read.'
    ];
    var checkRows = [], checkStates = [], barInputs = [], colorInputs = [], outputs = [], feedback = [], minus = [], plus = [];
    var dragIndex = null, activePointer = null;
    rules.forEach(function (rule) {
      var status = h('span', { class: 'p5-check-state' });
      var row = h('li', {}, [h('strong', { text: rule }), status]);
      list.appendChild(row); checkRows.push(row); checkStates.push(status);
    });
    groups.forEach(function (group, index) {
      var rangeId = 'p5-bar-' + index, colorId = 'p5-color-' + index;
      var range = h('input', { type: 'range', id: rangeId, min: '0', max: '20', step: '1', value: '0', 'aria-describedby': 'p5-g-controls-help' });
      var output = h('output', { for: rangeId, text: '0 cm', 'aria-label': group + ' mL group bar height' });
      var down = h('button', { type: 'button', text: '−', 'aria-label': 'Lower the ' + group + ' mL bar by 1 cm' });
      var up = h('button', { type: 'button', text: '+', 'aria-label': 'Raise the ' + group + ' mL bar by 1 cm' });
      var stepper = h('div', { class: 'stepper', role: 'group', 'aria-label': group + ' mL group height controls' }, [down, up]);
      var select = h('select', { id: colorId }, [h('option', { value: '', text: 'Pick a color' })]);
      palette.forEach(function (pair) { select.appendChild(h('option', { value: pair[0], text: pair[1] })); });
      var status = h('p', { class: 'p5-bar-status' });
      var field = h('fieldset', { class: 'p5-bar-control' }, [
        h('legend', { text: group + ' mL water group' }),
        h('p', { class: 'small muted', text: 'Table height: ' + targets[index] + ' cm' }),
        h('label', { for: rangeId, text: 'Your bar height (cm)' }),
        range, h('div', { class: 'p5-height-readout' }, [output, stepper]),
        h('label', { for: colorId, text: 'Bar color: ' + group + ' mL group' }), select, status
      ]);
      controls.appendChild(field);
      barInputs.push(range); colorInputs.push(select); outputs.push(output); feedback.push(status); minus.push(down); plus.push(up);
      range.addEventListener('input', function () { setHeight(index, Number(range.value)); });
      down.addEventListener('click', function () { setHeight(index, heights[index] - 1); });
      up.addEventListener('click', function () { setHeight(index, heights[index] + 1); });
      select.addEventListener('change', function () { colors[index] = select.value; render(); });
    });

    function setHeight(index, value) {
      heights[index] = Math.max(0, Math.min(20, Math.round(value)));
      render();
    }
    function drawGraph() {
      clear(chart);
      var step = Number(scale.value);
      if (step > 0) {
        for (var value = 0; value <= 20; value += step) {
          var ty = 282 - value * 11;
          chart.appendChild(svgNode('path', { class: 'p5-gridline', d: 'M78 ' + ty + 'H422' }));
          chart.appendChild(svgNode('text', { x: 66, y: ty + 6, 'text-anchor': 'end' }, value));
        }
      } else {
        chart.appendChild(svgNode('text', { x: 66, y: 288, 'text-anchor': 'end' }, '0'));
      }
      chart.appendChild(svgNode('path', { class: 'p5-axis', d: 'M78 52V282H422' }));
      heights.forEach(function (height, index) {
        var bx = 90 + index * 67, by = 282 - height * 11;
        var color = colors[index] || 'gray';
        chart.appendChild(svgNode('rect', { class: 'p5-bar p5-fill-' + color, x: bx, y: by, width: 42, height: Math.max(2, height * 11) }));
        chart.appendChild(svgNode('text', { x: bx + 21, y: by - 12, 'text-anchor': 'middle' }, height));
        chart.appendChild(svgNode('text', { x: bx + 21, y: 312, 'text-anchor': 'middle' }, groups[index]));
        chart.appendChild(svgNode('rect', { class: 'p5-drag-hit', 'data-bar': index, x: bx - 6, y: by - 22, width: 54, height: Math.max(44, height * 11 + 22) }));
        chart.appendChild(svgNode('path', { class: 'p5-grip', d: 'M' + (bx + 10) + ' ' + (by + 5) + 'h22' }));
      });
      chart.appendChild(svgNode('text', { x: 250, y: 347, 'text-anchor': 'middle' }, labels[x.value] || 'X-axis: pick a label'));
      chart.appendChild(svgNode('text', { transform: 'translate(24 171) rotate(-90)', 'text-anchor': 'middle' }, labels[y.value] || 'Y-axis: pick a label'));
      chart.setAttribute('aria-label', (title.value.trim() || 'Your graph') + '. Bottom: ' + (labels[x.value] || 'no label') +
        '. Side: ' + (labels[y.value] || 'no label') + '. Scale: ' + (step ? '0 to 20, count by ' + step : 'not chosen') +
        '. Bar heights: ' + groups.map(function (group, index) { return group + ' mL group: ' + heights[index] + ' cm'; }).join('; ') + '. Use the bar controls to edit.');
    }
    function render() {
      heading.textContent = title.value.trim() || 'Your graph title goes here';
      drawGraph();
      clear(key);
      key.hidden = !keyToggle.checked;
      groups.forEach(function (group, index) {
        barInputs[index].value = heights[index];
        barInputs[index].setAttribute('aria-valuetext', heights[index] + ' centimeters');
        outputs[index].textContent = heights[index] + ' cm';
        minus[index].disabled = heights[index] === 0;
        plus[index].disabled = heights[index] === 20;
        var right = heights[index] === targets[index];
        feedback[index].textContent = right ? '✓ Height matches the table.' : 'Set this height to ' + targets[index] + ' cm.';
        feedback[index].classList.toggle('is-correct', right);
        key.appendChild(h('li', {}, [h('span', { class: 'p5-swatch p5-fill-' + (colors[index] || 'gray'), 'aria-hidden': 'true' }),
          h('span', { text: (colors[index] ? palette.filter(function (pair) { return pair[0] === colors[index]; })[0][1] : 'No color') + ' = ' + group + ' mL' })]));
      });
      var uniqueColors = colors.every(function (color, index) { return color && colors.indexOf(color) === index; });
      var allHeights = heights.every(function (height, index) { return height === targets[index]; });
      var passed = [!!title.value.trim(), x.value === 'water-unit', y.value === 'height-unit', !!scale.value, true, uniqueColors, keyToggle.checked && uniqueColors, false];
      passed[7] = allHeights && passed.slice(0, 7).every(function (ok) { return ok; });
      var prompts = ['Add a clear title.', 'Pick the IV with mL.', 'Pick the DV with cm.', 'Pick a scale step.', '', 'Pick five different colors.', 'Use five colors and turn on the key.', allHeights ? 'Finish the other checks.' : 'Match every bar to the table.'];
      passed.forEach(function (ok, index) {
        checkRows[index].classList.toggle('p5-done', ok);
        checkStates[index].textContent = ok ? (index === 4 ? '✓ Done: equal widths and gaps are set for you.' : '✓ Done') : '○ To do: ' + prompts[index];
      });
      var count = passed.filter(function (ok) { return ok; }).length;
      var message = count + ' of 8 checks done.' + (count === 8 ? ' ✓ Your graph matches Maya’s data!' : ' Keep going.');
      if (progress.textContent !== message) progress.textContent = message;
      scaleNote.textContent = scale.value ? 'Side scale: 0 to 20 cm. Each jump is ' + scale.value + ' cm.' : 'Pick a scale step to label the side.';
    }
    [title, x, y, scale, keyToggle].forEach(function (input) {
      input.addEventListener(input === title ? 'input' : 'change', render);
    });
    function dragTo(event) {
      var rect = chart.getBoundingClientRect();
      if (!rect.height || dragIndex === null) return;
      var chartY = (event.clientY - rect.top) / rect.height * 360;
      setHeight(dragIndex, (282 - chartY) / 11);
    }
    chart.addEventListener('pointerdown', function (event) {
      if (event.button !== 0 || activePointer !== null) return;
      var hit = event.target.closest('[data-bar]');
      if (!hit) return;
      event.preventDefault();
      dragIndex = Number(hit.getAttribute('data-bar')); activePointer = event.pointerId;
      if (chart.setPointerCapture) chart.setPointerCapture(activePointer);
      dragTo(event);
    });
    chart.addEventListener('pointermove', function (event) {
      if (event.pointerId === activePointer) { event.preventDefault(); dragTo(event); }
    });
    function endDrag(event) {
      if (event.pointerId !== activePointer) return;
      if (chart.hasPointerCapture && chart.hasPointerCapture(activePointer)) chart.releasePointerCapture(activePointer);
      activePointer = null; dragIndex = null;
    }
    chart.addEventListener('pointerup', endDrag);
    chart.addEventListener('pointercancel', endDrag);
    chart.addEventListener('lostpointercapture', function () { activePointer = null; dragIndex = null; });
    reset.addEventListener('click', function () {
      title.value = ''; x.value = ''; y.value = ''; scale.value = ''; keyToggle.checked = false;
      heights = [0, 0, 0, 0, 0]; colors = ['', '', '', '', ''];
      colorInputs.forEach(function (select) { select.value = ''; });
      render(); title.focus();
    });
    render();
  }
  initReader();
  initBuilder();
}());
