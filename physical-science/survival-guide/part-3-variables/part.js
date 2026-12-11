/* Part 3: Variables & Fair Tests — interactive tools.
   chem.js and guide.js load first (window.Guide). Every tool checks that its elements exist. */
(function () {
  'use strict';
  var Guide = window.Guide;
  if (!Guide) return;
  var h = Guide.h;
  function byId(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------- 1. Variable Sorter ---------- */
  var STORIES = [
    { key: 'maya', name: '🌱 Maya', q: 'Maya asks: "Does more water help a bean plant grow taller?" She gives 5 pots 0, 10, 20, 30 and 40 mL of water each day. After 2 weeks she measures each plant.',
      items: [
        ['Amount of water each day (mL)', 'IV', 'Maya changes it: 0, 10, 20, 30, 40 mL.'],
        ['Type of seed', 'Constant', 'Every pot gets a bean seed.'],
        ['Plant height after 2 weeks (cm)', 'DV', 'Maya measures it with a ruler.'],
        ['Type of soil', 'Constant', 'Every pot has the same soil.'],
        ['Pot size', 'Constant', 'Every pot is the same size.'],
        ['Sunlight (same window)', 'Constant', 'All pots sit by the same window.'],
        ['Number of days (2 weeks)', 'Constant', 'All plants grow for 2 weeks. Time is a constant here.']
      ] },
    { key: 'leo', name: '🍬 Leo', q: 'Leo asks: "Does hot water make sugar dissolve faster?" He uses water at 10, 20, 30, 40 and 50 °C. He times how long the sugar takes to dissolve.',
      items: [
        ['Amount of sugar (1 spoon)', 'Constant', 'Every cup gets 1 spoon.'],
        ['Water temperature (°C)', 'IV', 'Leo changes it: 10 to 50 °C.'],
        ['Amount of water (100 mL)', 'Constant', 'Every cup has 100 mL.'],
        ['Time for the sugar to dissolve (seconds)', 'DV', 'Leo measures it with a timer. Here time is the DV!'],
        ['Type of cup', 'Constant', 'Leo uses the same kind of cup.'],
        ['Stirring', 'Constant', 'Leo stirs each cup the same way.']
      ] },
    { key: 'sam', name: '🏀 Sam', q: 'Sam asks: "Does dropping a ball from higher make it bounce higher?" He drops a ball from 25, 50, 75 and 100 cm.',
      items: [
        ['Bounce height (cm)', 'DV', 'Sam measures how high the ball bounces.'],
        ['The ball', 'Constant', 'Sam uses the same ball every time.'],
        ['Drop height (cm)', 'IV', 'Sam changes it: 25, 50, 75, 100 cm.'],
        ['Type of floor', 'Constant', 'The ball lands on the same floor every time.'],
        ['The ruler', 'Constant', 'Sam uses the same ruler every time.']
      ] }
  ];

  (function sorter() {
    var chips = byId('p3-sorter-chips'), q = byId('p3-sorter-q'), box = byId('p3-sorter-list');
    if (!chips || !q || !box) return;
    var buttons = [];
    function show(i) {
      var s = STORIES[i];
      buttons.forEach(function (b, j) { b.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
      q.textContent = s.q;
      box.innerHTML = '';
      var ul = h('ul', { class: 'sort', 'data-choices': 'IV,DV,Constant', 'data-labels': 'Independent variable (IV),Dependent variable (DV),Constant' });
      s.items.forEach(function (it) { ul.appendChild(h('li', { 'data-answer': it[1], 'data-why': it[2], text: it[0] })); });
      box.appendChild(ul);
      Guide.enhance(box);
    }
    STORIES.forEach(function (s, i) {
      var b = h('button', { type: 'button', class: 'chip', 'aria-pressed': 'false', text: s.name, on: { click: function () { show(i); } } });
      buttons.push(b);
      chips.appendChild(b);
    });
    show(0);
  }());

  /* ---------- 2. Fair Test Fixer ---------- */
  var LETTERS = ['A', 'B', 'C', 'D', 'E'];
  var LEAF = function (x, y) { return '<path d="M' + x + ' ' + (y + 5) + ' q-16 -12 -24 -2 q12 8 24 2z M' + x + ' ' + (y + 1) + ' q16 -12 24 -2 q-12 8 -24 2z"/>'; };

  function mayaScene(r) {
    var s = '<svg class="p3-svg" viewBox="0 0 640 320" role="img" aria-label="' + esc(r.label) + '">';
    s += '<rect class="p3-window" x="10" y="8" width="620" height="56" rx="8"/><circle class="p3-sun" cx="590" cy="36" r="16"/>';
    s += '<text class="p3-t" x="30" y="44">☀ window</text>';
    for (var i = 0; i < 5; i++) {
      var cx = 70 + 125 * i, big = r.big === i, k = big ? 1.35 : 1;
      var w = 38 * k, top = big ? 176 : 188, bot = 250;
      s += '<g class="p3-pick" data-pick="' + i + '">';
      s += '<rect class="p3-hit" x="' + (cx - 60) + '" y="80" width="120" height="236"/>';
      if (r.dark === i) s += '<rect class="p3-darkbox" x="' + (cx - 56) + '" y="92" width="112" height="166" rx="6"/><text class="p3-t p3-mid p3-on-dark" x="' + cx + '" y="116">dark box</text>';
      s += '<g class="p3-plant"><line x1="' + cx + '" y1="' + top + '" x2="' + cx + '" y2="' + (top - 26) + '"/>' + LEAF(cx, top - 26) + '</g>';
      s += '<g class="p3-pot"><rect x="' + (cx - w) + '" y="' + top + '" width="' + (2 * w) + '" height="12" rx="3"/>';
      s += '<path d="M' + (cx - w + 4) + ' ' + (top + 12) + ' H' + (cx + w - 4) + ' L' + (cx + w * 0.66) + ' ' + bot + ' H' + (cx - w * 0.66) + ' Z"/></g>';
      s += '<text class="p3-letter" x="' + cx + '" y="236">' + LETTERS[i] + '</text>';
      s += '<text class="p3-water" x="' + cx + '" y="278">💧 ' + (i * 10) + ' mL</text>';
      s += '<text class="p3-t p3-mid p3-sm" x="' + cx + '" y="304">' + (r.seed === i ? 'corn seed' : 'bean seed') + '</text>';
      s += '</g>';
    }
    return s + '</svg>';
  }

  function leoScene(r) {
    var s = '<svg class="p3-svg" viewBox="0 0 640 290" role="img" aria-label="' + esc(r.label) + '">';
    for (var i = 0; i < 5; i++) {
      var cx = 70 + 125 * i, n = r.spoons === i ? 3 : 1;
      s += '<g class="p3-pick" data-pick="' + i + '">';
      s += '<rect class="p3-hit" x="' + (cx - 60) + '" y="10" width="120" height="276"/>';
      s += '<text class="p3-t p3-mid" x="' + cx + '" y="40">' + new Array(n + 1).join('🥄') + '</text>';
      s += '<text class="p3-t p3-mid p3-sm" x="' + cx + '" y="66">' + n + (n === 1 ? ' spoon' : ' spoons') + '</text>';
      s += '<path class="p3-cupwater" d="M' + (cx - 31) + ' 140 H' + (cx + 31) + ' L' + (cx + 27) + ' 226 H' + (cx - 27) + ' Z"/>';
      s += '<path class="p3-cup" d="M' + (cx - 36) + ' 100 L' + (cx - 28) + ' 230 H' + (cx + 28) + ' L' + (cx + 36) + ' 100"/>';
      s += '<text class="p3-letter" x="' + cx + '" y="196">' + LETTERS[i] + '</text>';
      s += '<text class="p3-water" x="' + cx + '" y="262">🌡 ' + (10 + 10 * i) + ' °C</text>';
      s += '</g>';
    }
    return s + '</svg>';
  }

  function samScene(r) {
    var s = '<svg class="p3-svg" viewBox="0 0 640 300" role="img" aria-label="' + esc(r.label) + '">';
    for (var i = 0; i < 4; i++) {
      var cx = 80 + 160 * i, ht = 25 * (i + 1), y = 226 - ht * 1.7, carpet = r.carpet === i;
      s += '<g class="p3-pick" data-pick="' + i + '">';
      s += '<rect class="p3-hit" x="' + (cx - 76) + '" y="10" width="152" height="286"/>';
      s += '<line class="p3-ruler" x1="' + (cx - 40) + '" y1="40" x2="' + (cx - 40) + '" y2="236"/>';
      s += '<line class="p3-drop" x1="' + cx + '" y1="' + (y + 14) + '" x2="' + cx + '" y2="220"/>';
      s += '<circle class="p3-ball" cx="' + cx + '" cy="' + y + '" r="13"/>';
      s += '<rect class="' + (carpet ? 'p3-carpet' : 'p3-wood') + '" x="' + (cx - 70) + '" y="236" width="140" height="22" rx="3"/>';
      s += '<text class="p3-t p3-mid p3-sm" x="' + cx + '" y="252">' + (carpet ? 'carpet' : 'wood floor') + '</text>';
      s += '<text class="p3-water" x="' + cx + '" y="284">' + LETTERS[i] + ': ' + ht + ' cm</text>';
      s += '</g>';
    }
    return s + '</svg>';
  }

  var ROUNDS = [
    { story: 'Maya', n: 5, kind: 'pot', draw: mayaScene, dark: 2, answer: 2,
      q: 'Maya sets up her 5 pots. One thing is NOT fair. Which pot?',
      label: 'Five pots, A to E, with 0, 10, 20, 30 and 40 mL of water. All have bean seeds and the same pot size. Pots A, B, D and E are by the window. Pot C is inside a dark box.',
      right: 'Yes! Pot C is in a dark box. The other pots get light. Now water AND light change. Fix it: put Pot C by the window too.' },
    { story: 'Maya', n: 5, kind: 'pot', draw: mayaScene, big: 3, answer: 3,
      q: 'Maya tries again. One thing is NOT fair. Which pot?',
      label: 'Five pots, A to E, by the same window, with 0, 10, 20, 30 and 40 mL of water. All have bean seeds. Pot D is a much bigger pot than the others.',
      right: 'Yes! Pot D is a bigger pot. Pot size is a constant. Fix it: use the same size pot for all 5.' },
    { story: 'Leo', n: 5, kind: 'cup', draw: leoScene, spoons: 1, answer: 1,
      q: 'Leo sets up 5 cups of water. One thing is NOT fair. Which cup?',
      label: 'Five cups, A to E, at 10, 20, 30, 40 and 50 degrees Celsius. Cups A, C, D and E get 1 spoon of sugar. Cup B gets 3 spoons of sugar.',
      right: 'Yes! Cup B has 3 spoons of sugar. The others have 1 spoon. Fix it: put 1 spoon in every cup.' },
    { story: 'Sam', n: 4, kind: 'drop', draw: samScene, carpet: 2, answer: 2,
      q: 'Sam drops the same ball 4 times. One thing is NOT fair. Which drop?',
      label: 'Four drops, A to D, from 25, 50, 75 and 100 cm. Drops A, B and D land on a wood floor. Drop C lands on carpet.',
      right: 'Yes! Drop C lands on carpet. The others land on wood. A ball bounces less on carpet. Fix it: use the same floor every time.' },
    { story: 'Maya', n: 5, kind: 'pot', draw: mayaScene, seed: 1, answer: 1,
      q: 'Maya plants new seeds. One thing is NOT fair. Which pot?',
      label: 'Five pots, A to E, by the same window, with 0, 10, 20, 30 and 40 mL of water, all the same size. Pots A, C, D and E have bean seeds. Pot B has a corn seed.',
      right: 'Yes! Pot B has a corn seed. The others have bean seeds. Fix it: plant the same kind of seed in every pot.' }
  ];
  var WRONG = {
    pot: function (L) { return 'Pot ' + L + ' gets a different amount of water. That is OK! Water is the IV. It is supposed to change. Look for something else that is different.'; },
    cup: function (L) { return 'Cup ' + L + ' has a different temperature. That is OK! Temperature is the IV. Look for a constant that changed.'; },
    drop: function (L) { return 'Drop ' + L + ' has a different height. That is OK! Height is the IV. Look for something else that changed.'; }
  };
  var NAMES = { pot: 'Pot', cup: 'Cup', drop: 'Drop' };

  (function fixer() {
    var q = byId('p3-fix-q'), pic = byId('p3-fix-pic'), btns = byId('p3-fix-btns'), out = byId('p3-fix-out'), next = byId('p3-fix-next'), count = byId('p3-fix-count');
    if (!q || !pic || !btns || !out || !next) return;
    var idx = 0, solved = false, buttons = [];
    function pick(i) {
      if (solved) return;
      var r = ROUNDS[idx];
      buttons.forEach(function (b, j) { if (j === i) b.setAttribute('aria-pressed', 'true'); });
      if (i === r.answer) {
        solved = true;
        out.className = 'p3-out msg good';
        Guide.announce(out, '✓ ' + r.right);
        buttons[i].classList.add('is-good');
        var g = pic.querySelector('[data-pick="' + i + '"]');
        if (g) g.classList.add('is-good');
        next.focus();
      } else {
        out.className = 'p3-out msg bad';
        buttons[i].classList.add('is-bad');
        Guide.announce(out, '✗ ' + WRONG[r.kind](LETTERS[i]));
      }
    }
    function render() {
      var r = ROUNDS[idx];
      solved = false;
      q.textContent = r.q;
      pic.innerHTML = r.draw(r);
      out.textContent = '';
      out.className = 'p3-out';
      if (count) count.textContent = 'Picture ' + (idx + 1) + ' of ' + ROUNDS.length;
      btns.innerHTML = '';
      buttons = [];
      for (var i = 0; i < r.n; i++) {
        (function (j) {
          var b = h('button', { type: 'button', class: 'chip', 'aria-pressed': 'false', text: NAMES[r.kind] + ' ' + LETTERS[j], on: { click: function () { pick(j); } } });
          buttons.push(b);
          btns.appendChild(b);
        }(i));
      }
    }
    pic.addEventListener('click', function (e) {
      var g = e.target.closest ? e.target.closest('[data-pick]') : null;
      if (g) pick(parseInt(g.getAttribute('data-pick'), 10));
    });
    next.addEventListener('click', function () { idx = (idx + 1) % ROUNDS.length; render(); });
    render();
  }());

  /* ---------- 3. Prediction Builder ---------- */
  (function predict() {
    var sIf = byId('p3-pred-if'), sThen = byId('p3-pred-then'), sWill = byId('p3-pred-will'), go = byId('p3-pred-go'), out = byId('p3-pred-out');
    if (!sIf || !sThen || !sWill || !go || !out) return;
    var IF = ['Maya adds more water', 'Leo uses hotter water', 'Sam drops the ball from higher'];
    var THEN = ['the bean plant', 'the sugar', 'the ball'];
    var WILL = ['grow taller', 'dissolve faster', 'bounce higher', 'change color'];
    var WHO = ['Maya', 'Leo', 'Sam'];
    var DV = ['plant height in cm', 'time to dissolve in seconds', 'bounce height in cm'];
    go.addEventListener('click', function () {
      var a = parseInt(sIf.value, 10), b = parseInt(sThen.value, 10), c = parseInt(sWill.value, 10);
      var sentence = '<p class="p3-sentence">If <mark class="p3-mark-iv">' + esc(IF[a]) + '</mark>, then <mark class="p3-mark-dv">' + esc(THEN[b]) + ' will ' + esc(WILL[c]) + '</mark>.</p>';
      var fb;
      if (a !== b) {
        fb = '<p class="msg bad">✗ This does not match. ' + WHO[a] + ' does not test ' + esc(THEN[b]) + '. The "If" part and the "then" part must be about the same test.</p>';
      } else if (c !== a) {
        fb = '<p class="msg bad">✗ ' + WHO[a] + ' does not measure that. ' + WHO[a] + ' measures the ' + esc(DV[a]) + '. Pick a "will" that matches.</p>';
      } else {
        fb = '<p class="msg good">✓ Great prediction! You can test it. The IV is after "If". The DV (' + esc(DV[a]) + ') is after "then".</p>';
      }
      out.innerHTML = sentence + fb;
    });
  }());
}());
