/* Part 1 — What Scientists Do. Tools: Practice Matcher, story order. */
(function () {
  'use strict';
  var Guide = window.Guide;
  if (!Guide) return;
  var h = Guide.h;

  var PRACT = {
    A: { emo: '❓', short: 'Ask', name: 'Asking questions' },
    B: { emo: '✏️', short: 'Draw a model', name: 'Developing and using models' },
    C: { emo: '🧪', short: 'Plan and do the test', name: 'Planning and carrying out investigations' },
    D: { emo: '📊', short: 'Look at data', name: 'Analyzing and interpreting data' },
    E: { emo: '💬', short: 'Explain', name: 'Constructing explanations' },
    F: { emo: '📢', short: 'Find, check, share', name: 'Obtaining, evaluating, and communicating information' }
  };
  var LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

  /* text, letter, clue (must appear inside text), why */
  var DECK = [
    ['Leo asks: “Does hot water make sugar dissolve faster?”', 'A', 'asks', 'Leo asks a question. A is asking questions.'],
    ['Maya wonders: “Do bean plants grow taller with more water?”', 'A', 'wonders', 'Maya wonders about something she can test. That is a question. A is asking questions.'],
    ['Sam writes a question: “Does a ball bounce higher from a higher drop?”', 'A', 'writes a question', 'Sam writes a question. A is asking questions.'],
    ['Leo draws a picture of sugar pieces spreading out in the water.', 'B', 'draws a picture', 'A drawing that shows an idea is a model. B is models.'],
    ['Maya draws a diagram of her plant. She labels the roots, stem and leaves.', 'B', 'draws a diagram', 'A diagram is a model. B is models.'],
    ['Rosa makes a model of melting. She uses clay balls that move apart.', 'B', 'makes a model', 'A model shows how something works. B is models.'],
    ['Leo puts the same amount of sugar in 5 cups. Then he adds water at 5 different temperatures.', 'C', 'puts the same amount of sugar in 5 cups', 'Leo sets up the test. C is planning and carrying out investigations.'],
    ['Maya sets up 5 pots. She waters each pot a different amount.', 'C', 'sets up 5 pots', 'Maya sets up and does the test. C is planning and carrying out investigations.'],
    ['Sam drops the ball and measures how high it bounces with a meter stick.', 'C', 'measures', 'Sam measures while he does the test. C is planning and carrying out investigations.'],
    ['Leo makes a graph of the water temperature and the dissolve time.', 'D', 'makes a graph', 'A graph shows data. D is looking at data.'],
    ['Maya looks at her table of plant heights. She sees a pattern.', 'D', 'looks at her table', 'She looks at the data and finds a pattern. D is analyzing data.'],
    ['Sam makes a data table of drop heights and bounce heights.', 'D', 'makes a data table', 'A table organizes data. D is analyzing data.'],
    ['Leo writes: “Hot water dissolves sugar faster. My evidence is that 50 °C took 20 seconds.”', 'E', 'My evidence is', 'Leo explains with evidence. E is constructing explanations.'],
    ['Maya writes: “The plant grew taller because it got more water.”', 'E', 'because', 'Maya explains why. E is constructing explanations.'],
    ['Sam writes: “A higher drop gives a higher bounce. My evidence is my data.”', 'E', 'My evidence is', 'Sam explains with evidence. E is constructing explanations.'],
    ['Rosa reads a website to find out why ice melts.', 'F', 'reads a website', 'Rosa finds information. F is finding, checking and sharing information.'],
    ['Maya tells the class about her results.', 'F', 'tells the class', 'Maya shares her results. F is finding, checking and sharing information.'],
    ['Leo checks who wrote an article before he uses it.', 'F', 'checks who wrote an article', 'Leo checks a source. F is finding, checking and sharing information.']
  ];

  function shuffle(a) {
    var r = a.slice(), i, j, t;
    for (i = r.length - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); t = r[i]; r[i] = r[j]; r[j] = t; }
    return r;
  }

  /* ---------- Practice Matcher ---------- */
  function matcher() {
    var out = document.getElementById('p1-match-out');
    if (!out) return;
    var order, idx, score, answered;
    var bar = h('div', { class: 'p1-bar' });
    var counter = h('span');
    var scoreEl = h('span');
    bar.appendChild(counter); bar.appendChild(scoreEl);
    var meter = h('meter', { class: 'p1-meter', min: '0', max: String(DECK.length), value: '0', 'aria-label': 'Progress' });
    var action = h('p', { class: 'p1-action' });
    var picks = h('ul', { class: 'p1-picks' });
    var fb = h('p', { class: 'p1-fb', 'aria-live': 'polite' });
    var nextBtn = h('button', { type: 'button', class: 'btn btn-primary btn-sm', text: 'Next action' });
    var endBox = h('div', { class: 'p1-end' });
    var intro = h('p', { class: 'p1-tool-note', text: 'Read the action. Find the clue word. Tap the letter.' });
    var buttons = [];

    LETTERS.forEach(function (L) {
      var b = h('button', { type: 'button', class: 'p1-pick', 'data-letter': L, 'aria-label': L + ': ' + PRACT[L].name }, [
        h('span', { class: 'p1-pl', text: L, 'aria-hidden': 'true' }),
        h('span', { class: 'p1-ps', text: PRACT[L].emo + ' ' + PRACT[L].short, 'aria-hidden': 'true' })
      ]);
      b.addEventListener('click', function () { pick(L, b); });
      buttons.push(b);
      picks.appendChild(h('li', {}, [b]));
    });

    function setAction(item, showClue) {
      action.textContent = '';
      var t = item[0], c = item[2], at = t.indexOf(c);
      if (showClue && at >= 0) {
        action.appendChild(document.createTextNode(t.slice(0, at)));
        action.appendChild(h('mark', { class: 'p1-mark', text: c }));
        action.appendChild(document.createTextNode(t.slice(at + c.length)));
      } else action.textContent = t;
    }

    function show() {
      var item = order[idx];
      answered = false;
      endBox.hidden = true;
      action.hidden = false; picks.hidden = false; fb.hidden = false;
      setAction(item, false);
      counter.textContent = 'Action ' + (idx + 1) + ' of ' + DECK.length;
      scoreEl.textContent = 'Score: ' + score;
      meter.value = idx;
      buttons.forEach(function (b) { b.disabled = false; b.classList.remove('is-good', 'is-bad'); });
      fb.className = 'p1-fb'; fb.textContent = '';
      nextBtn.hidden = true;
    }

    function pick(L, btn) {
      if (answered) return;
      answered = true;
      var item = order[idx], ok = L === item[1];
      if (ok) score++;
      setAction(item, true);
      buttons.forEach(function (b) {
        b.disabled = true;
        if (b.getAttribute('data-letter') === item[1]) b.classList.add('is-good');
      });
      if (!ok) btn.classList.add('is-bad');
      fb.className = 'p1-fb ' + (ok ? 'good' : 'bad');
      fb.textContent = (ok ? '✓ Yes! ' : '✗ Not quite. The answer is ' + item[1] + '. ') + item[3] + ' The clue is “' + item[2] + '.”';
      scoreEl.textContent = 'Score: ' + score;
      meter.value = idx + 1;
      nextBtn.hidden = false;
      nextBtn.textContent = idx + 1 >= DECK.length ? 'See my score' : 'Next action';
      nextBtn.focus();
    }

    function finish() {
      action.hidden = true; picks.hidden = true; fb.hidden = true; nextBtn.hidden = true;
      endBox.hidden = false;
      endBox.textContent = '';
      var msg = score >= 16 ? 'Great work! ' : score >= 11 ? 'Good job! ' : 'Keep practicing. Read the clue words again. ';
      endBox.appendChild(h('p', { text: msg + 'You got ' + score + ' of ' + DECK.length + '.' }));
      var again = h('button', { type: 'button', class: 'btn btn-primary btn-sm', text: 'Shuffle and play again' });
      again.addEventListener('click', start);
      endBox.appendChild(h('div', { class: 'p1-actions' }, [again]));
      counter.textContent = 'Finished';
      meter.value = DECK.length;
      again.focus();
    }

    nextBtn.addEventListener('click', function () {
      idx++;
      if (idx >= DECK.length) finish(); else { show(); }
    });

    function start() { order = shuffle(DECK); idx = 0; score = 0; show(); }

    var restart = h('button', { type: 'button', class: 'btn btn-ghost btn-sm', text: 'Shuffle and restart' });
    restart.addEventListener('click', start);

    out.appendChild(intro);
    out.appendChild(bar);
    out.appendChild(meter);
    out.appendChild(action);
    out.appendChild(picks);
    out.appendChild(fb);
    out.appendChild(h('div', { class: 'p1-actions' }, [nextBtn, restart]));
    out.appendChild(endBox);
    start();
  }

  /* ---------- Story order ---------- */
  var STORY = [
    { id: 'a', letter: 'A', text: 'Maya asks: “Does more water help a bean plant grow taller?”' },
    { id: 'c', letter: 'C', text: 'Maya waters 5 plants with 0, 10, 20, 30 and 40 mL for 2 weeks. She measures each plant.' },
    { id: 'd', letter: 'D', text: 'Maya makes a graph of the plant heights and finds a pattern.' },
    { id: 'b', letter: 'B', text: 'Maya draws a picture that shows how water goes up the plant.' },
    { id: 'e', letter: 'E', text: 'Maya writes: “More water helped. My evidence is my graph.”' },
    { id: 'f', letter: 'F', text: 'Maya tells the class about her results.' }
  ];
  /* accepted order: A, C, D, then B and E in either order, then F */
  function slotOk(pos, id) {
    if (pos === 0) return id === 'a';
    if (pos === 1) return id === 'c';
    if (pos === 2) return id === 'd';
    if (pos === 3 || pos === 4) return id === 'b' || id === 'e';
    return id === 'f';
  }

  function ordering() {
    var out = document.getElementById('p1-order-out');
    if (!out) return;
    var chosen = [];
    var cards = shuffle(STORY);
    var note = h('p', { class: 'p1-tool-note', text: 'These are the steps of Maya’s plant test. Tap the step a scientist does first. Then tap the next step.' });
    var seqTitle = h('h4', { class: 'p1-sub', text: 'Your order' });
    var seq = h('ol', { class: 'p1-seq' });
    var poolTitle = h('h4', { class: 'p1-sub', text: 'Steps to choose' });
    var pool = h('ul', { class: 'p1-cards' });
    var fb = h('div', { class: 'p1-fb', 'aria-live': 'polite' });
    var undo = h('button', { type: 'button', class: 'btn btn-ghost btn-sm', text: 'Undo last step' });
    var reset = h('button', { type: 'button', class: 'btn btn-ghost btn-sm', text: 'Start over' });
    var btns = {};

    cards.forEach(function (s) {
      var b = h('button', { type: 'button', class: 'p1-card-btn', text: s.text });
      b.addEventListener('click', function () {
        if (chosen.length >= STORY.length || chosen.indexOf(s) >= 0) return;
        chosen.push(s);
        render();
        if (chosen.length === STORY.length) check();
      });
      btns[s.id] = b;
      pool.appendChild(h('li', {}, [b]));
    });

    function render() {
      seq.textContent = '';
      for (var i = 0; i < STORY.length; i++) {
        var s = chosen[i];
        var li = h('li', { class: 'p1-slot' + (s ? '' : ' is-empty') }, [h('span', { class: 'p1-num', text: String(i + 1), 'aria-hidden': 'true' }), h('span', { text: s ? s.text : 'Step ' + (i + 1) + ' goes here.' })]);
        seq.appendChild(li);
      }
      STORY.forEach(function (s) { btns[s.id].disabled = chosen.indexOf(s) >= 0; });
      undo.disabled = !chosen.length;
      fb.textContent = ''; fb.className = 'p1-fb';
      pool.hidden = chosen.length === STORY.length;
      poolTitle.hidden = pool.hidden;
    }

    function check() {
      var slots = seq.children, right = 0;
      chosen.forEach(function (s, i) {
        var ok = slotOk(i, s.id);
        if (ok) right++;
        slots[i].classList.add(ok ? 'is-good' : 'is-bad');
        slots[i].appendChild(h('span', { class: 'p1-slot-letter', text: s.letter + (ok ? ' ✓' : ' ✗') }));
      });
      fb.textContent = '';
      if (right === STORY.length) {
        fb.className = 'p1-fb good';
        fb.textContent = '✓ Great order! A: ask. C: do the test. D: look at the data. B and E: draw and explain. F: share.';
      } else {
        fb.className = 'p1-fb bad';
        fb.appendChild(h('p', { text: '✗ ' + right + ' of 6 steps are in the usual place. A usual order is: A ask, C plan and do the test, D look at the data, then B draw a model and E explain (either order), and last F share. Press Start over and try again.' }));
      }
    }

    undo.addEventListener('click', function () { chosen.pop(); render(); });
    reset.addEventListener('click', function () {
      chosen = [];
      cards = shuffle(STORY);
      pool.textContent = '';
      cards.forEach(function (s) { pool.appendChild(h('li', {}, [btns[s.id]])); });
      render();
      if (cards.length) btns[cards[0].id].focus();
    });

    out.appendChild(note);
    out.appendChild(seqTitle);
    out.appendChild(seq);
    out.appendChild(poolTitle);
    out.appendChild(pool);
    out.appendChild(fb);
    out.appendChild(h('div', { class: 'p1-actions' }, [undo, reset]));
    out.appendChild(h('p', { class: 'p1-tool-note', text: 'Real science can go back and forth. On this page, use the order above.' }));
    render();
  }

  function init() { matcher(); ordering(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
}());
