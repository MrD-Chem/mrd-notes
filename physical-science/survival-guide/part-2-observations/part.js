/* Part 2 — Observations & Questions. Tools: Qual or Quan deck, Question tester.
   (The Observation-or-inference sorter on the puddle picture uses the built-in ul.sort.) */
(function () {
  'use strict';
  var Guide = window.Guide;
  if (!Guide) return;
  var h = Guide.h;

  function shuffle(a) {
    var r = a.slice(), i, j, t;
    for (i = r.length - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); t = r[i]; r[i] = r[j]; r[j] = t; }
    return r;
  }

  /* ---------- Qualitative or quantitative deck ---------- */
  /* text, answer (L or N), clue (inside text), why */
  var QQ = [
    ['The puddle looks wet and muddy.', 'L', 'wet and muddy', 'Only words. No number.'],
    ['The puddle is 40 cm wide.', 'N', '40 cm', 'It has a number and a unit.'],
    ['The flower is red.', 'L', 'red', 'Color is a word. No number.'],
    ['There are 3 red flowers.', 'N', '3', 'It has a number. You can count.'],
    ['The grass feels soft.', 'L', 'soft', 'Touch words are qualitative.'],
    ['The air is 27 °C.', 'N', '27 °C', 'A thermometer gives a number and a unit.'],
    ['The soil smells like rain.', 'L', 'smells like rain', 'Smell is described with words.'],
    ['The cup holds 250 mL of water.', 'N', '250 mL', 'It has a number and a unit.'],
    ['The puddle is big.', 'L', 'big', '“Big” is a word. There is no number, so it is qualitative.'],
    ['The plant is 12 cm tall.', 'N', '12 cm', 'It has a number and a unit.'],
    ['The air feels hot.', 'L', 'hot', '“Hot” is a word. There is no number, so it is qualitative.'],
    ['It took 6 hours to dry.', 'N', '6 hours', 'It has a number and a unit (hours).']
  ];

  function qqGame() {
    var out = document.getElementById('p2-qq-out');
    if (!out) return;
    var order, idx, score, answered;
    var bar = h('div', { class: 'p2-bar' });
    var counter = h('span'), scoreEl = h('span');
    bar.appendChild(counter); bar.appendChild(scoreEl);
    var meter = h('meter', { class: 'p2-meter', min: '0', max: String(QQ.length), value: '0', 'aria-label': 'Progress' });
    var card = h('p', { class: 'p2-card' });
    var pickL = h('button', { type: 'button', class: 'p2-pick' }, [document.createTextNode('Qualitative'), h('small', { text: 'Words (Letters)' })]);
    var pickN = h('button', { type: 'button', class: 'p2-pick' }, [document.createTextNode('Quantitative'), h('small', { text: 'Numbers' })]);
    var two = h('ul', { class: 'p2-two' }, [h('li', {}, [pickL]), h('li', {}, [pickN])]);
    var fb = h('p', { class: 'p2-fb', 'aria-live': 'polite' });
    var next = h('button', { type: 'button', class: 'btn btn-primary btn-sm', text: 'Next sentence' });
    var restart = h('button', { type: 'button', class: 'btn btn-ghost btn-sm', text: 'Shuffle and restart' });
    var end = h('div', { class: 'p2-end' });
    var note = h('p', { class: 'p2-tool-note', text: 'Does the sentence have a number and a unit? Tap Qualitative or Quantitative.' });

    function render(item, clue) {
      card.textContent = '';
      var t = item[0], c = item[2], at = t.indexOf(c);
      if (clue && at >= 0) {
        card.appendChild(document.createTextNode(t.slice(0, at)));
        card.appendChild(h('mark', { class: 'p2-mark', text: c }));
        card.appendChild(document.createTextNode(t.slice(at + c.length)));
      } else card.textContent = t;
    }
    function show() {
      answered = false;
      end.hidden = true; card.hidden = false; two.hidden = false; fb.hidden = false;
      render(order[idx], false);
      counter.textContent = 'Sentence ' + (idx + 1) + ' of ' + QQ.length;
      scoreEl.textContent = 'Score: ' + score;
      meter.value = idx;
      [pickL, pickN].forEach(function (b) { b.disabled = false; b.classList.remove('is-good', 'is-bad'); });
      fb.className = 'p2-fb'; fb.textContent = '';
      next.hidden = true;
    }
    function pick(ans, btn) {
      if (answered) return;
      answered = true;
      var item = order[idx], ok = ans === item[1];
      if (ok) score++;
      render(item, true);
      pickL.disabled = true; pickN.disabled = true;
      (item[1] === 'L' ? pickL : pickN).classList.add('is-good');
      if (!ok) btn.classList.add('is-bad');
      fb.className = 'p2-fb ' + (ok ? 'good' : 'bad');
      fb.textContent = (ok ? '✓ Yes! ' : '✗ Not quite. ') + 'It is ' + (item[1] === 'L' ? 'qualitative' : 'quantitative') + '. ' + item[3];
      scoreEl.textContent = 'Score: ' + score;
      meter.value = idx + 1;
      next.hidden = false;
      next.textContent = idx + 1 >= QQ.length ? 'See my score' : 'Next sentence';
      next.focus();
    }
    function finish() {
      card.hidden = true; two.hidden = true; fb.hidden = true; next.hidden = true;
      end.hidden = false; end.textContent = '';
      var msg = score >= 11 ? 'Great work! ' : score >= 8 ? 'Good job! ' : 'Keep practicing. Look for a number and a unit. ';
      end.appendChild(h('p', { text: msg + 'You got ' + score + ' of ' + QQ.length + '.' }));
      var again = h('button', { type: 'button', class: 'btn btn-primary btn-sm', text: 'Shuffle and play again' });
      again.addEventListener('click', start);
      end.appendChild(h('div', { class: 'p2-actions' }, [again]));
      counter.textContent = 'Finished';
      meter.value = QQ.length;
      again.focus();
    }
    pickL.addEventListener('click', function () { pick('L', pickL); });
    pickN.addEventListener('click', function () { pick('N', pickN); });
    next.addEventListener('click', function () { idx++; if (idx >= QQ.length) finish(); else show(); });
    function start() { order = shuffle(QQ); idx = 0; score = 0; show(); }
    restart.addEventListener('click', start);

    out.appendChild(note); out.appendChild(bar); out.appendChild(meter); out.appendChild(card);
    out.appendChild(two); out.appendChild(fb);
    out.appendChild(h('div', { class: 'p2-actions' }, [next, restart]));
    out.appendChild(end);
    start();
  }

  /* ---------- Question tester ---------- */
  var CANDIDATES = [
    ['Does more sunlight make a plant grow taller?', true, 'You can test it. You can measure how tall the plant grows.'],
    ['Is this plant pretty?', false, 'This is an opinion. People can disagree. You cannot measure “pretty.”'],
    ['Does warmer water make sugar dissolve faster?', true, 'You can test it. You can measure the time in seconds.'],
    ['Which flower smells the best?', false, 'This is an opinion. “Best” is different for each person.'],
    ['Does a heavier ball bounce lower?', true, 'You can test it. You can measure the mass and the bounce height.'],
    ['Do people like rainy days?', false, 'This asks about opinions. You cannot measure it in a science test.']
  ];
  var OPINION = /\b(pretty|prettiest|beautiful|ugly|best|worst|favorite|favourite|like|likes|love|loves|nice|boring|fun|cute|good|bad|tasty|delicious|scary|prettier|better)\b/i;
  var MEASURE = /(taller|shorter|faster|slower|higher|lower|farther|further|longer|bigger|larger|smaller|heavier|lighter|hotter|colder|warmer|cooler|more|less|fewer|grow|melt|dissolve|dry|dries|bounce|stretch|float|sink|rise|fall|change|increase|decrease|speed|far|high|tall|long|fast|quick|slow)/i;

  function qTester() {
    var out = document.getElementById('p2-qt-out');
    if (!out) return;

    /* part 1: tap a question */
    out.appendChild(h('p', { class: 'p2-tool-note', text: 'Part 1. Tap a question. Is it a scientific question?' }));
    var chips = h('ul', { class: 'p2-chips' });
    var res1 = h('div', { class: 'p2-result', 'aria-live': 'polite', hidden: true });
    var chipEls = [];
    CANDIDATES.forEach(function (c, i) {
      var b = h('button', { type: 'button', class: 'chip', 'aria-pressed': 'false', text: c[0] });
      b.addEventListener('click', function () {
        chipEls.forEach(function (x) { x.setAttribute('aria-pressed', 'false'); x.classList.remove('is-good', 'is-bad'); });
        b.setAttribute('aria-pressed', 'true');
        b.classList.add(c[1] ? 'is-good' : 'is-bad');
        res1.hidden = false;
        res1.className = 'p2-result ' + (c[1] ? 'good' : 'bad');
        res1.textContent = '';
        res1.appendChild(h('p', { class: 'p2-q', text: (c[1] ? '✓ Scientific question' : '✗ Not a scientific question') }));
        res1.appendChild(h('p', { text: c[2] }));
      });
      chipEls.push(b);
      chips.appendChild(h('li', {}, [b]));
    });
    out.appendChild(chips);
    out.appendChild(res1);

    /* part 2: write your own */
    out.appendChild(h('h4', { class: 'p2-sub', text: 'Part 2. Write your own question' }));
    out.appendChild(h('p', { class: 'p2-tool-note', text: 'Fill the three blanks. Example: Does more sunlight make a plant grow taller?' }));
    var f1 = h('input', { type: 'text', id: 'p2-b1', placeholder: 'more sunlight', autocomplete: 'off', spellcheck: 'false', maxlength: '40' });
    var f2 = h('input', { type: 'text', id: 'p2-b2', placeholder: 'a plant', autocomplete: 'off', spellcheck: 'false', maxlength: '40' });
    var f3 = h('input', { type: 'text', id: 'p2-b3', placeholder: 'grow taller', autocomplete: 'off', spellcheck: 'false', maxlength: '40' });
    var form = h('form', { class: 'p2-form', novalidate: true }, [
      h('span', { class: 'p2-word', text: 'I wonder: Does' }),
      h('div', { class: 'p2-field' }, [h('label', { for: 'p2-b1', text: 'What changes?' }), f1]),
      h('span', { class: 'p2-word', text: 'make' }),
      h('div', { class: 'p2-field' }, [h('label', { for: 'p2-b2', text: 'What thing?' }), f2]),
      h('div', { class: 'p2-field' }, [h('label', { for: 'p2-b3', text: 'What happens?' }), f3]),
      h('span', { class: 'p2-word', text: '?' }),
      h('button', { type: 'submit', class: 'btn btn-primary btn-sm', text: 'Check my question' })
    ]);
    var res2 = h('div', { class: 'p2-result', 'aria-live': 'polite', hidden: true });

    function clean(s) { return String(s).replace(/[?]+/g, ' ').replace(/\s+/g, ' ').trim(); }
    function say(kind, lines) {
      res2.hidden = false;
      res2.className = 'p2-result ' + kind;
      res2.textContent = '';
      lines.forEach(function (l, i) { res2.appendChild(h('p', { class: i === 0 ? 'p2-q' : '', text: l })); });
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var a = clean(f1.value), b = clean(f2.value), c = clean(f3.value);
      if (!a || !b || !c) {
        say('info', ['Fill all 3 blanks.', 'Example: Does more sunlight make a plant grow taller?']);
        (!a ? f1 : !b ? f2 : f3).focus();
        return;
      }
      var q = 'I wonder: Does ' + a + ' make ' + b + ' ' + c + '?';
      var all = a + ' ' + b + ' ' + c;
      if (OPINION.test(all)) {
        say('info', [q, 'Careful. This may be an opinion. People can disagree about it.', 'Try a word you can measure, like taller, faster, higher or longer.']);
      } else if (!MEASURE.test(c) && !MEASURE.test(a)) {
        say('info', [q, 'Nice start! Can you measure it?', 'Try to add a word like taller, faster, higher, longer or more. Then you can use a tool and a number.']);
      } else {
        say('good', [q, '✓ Good scientific question! You can test it and measure it.', 'Next: How will you measure it? Think about a tool and a unit, like cm, °C or seconds.']);
      }
    });
    out.appendChild(form);
    out.appendChild(res2);
  }

  function init() { qqGame(); qTester(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
}());
