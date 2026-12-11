/* Part 4 tools. Shared answer checks and storage live in Guide. */
(function () {
  'use strict';
  var Guide = window.Guide;
  if (!Guide) return;
  var changes = {
    melting: { from: 0, to: 1, heat: 'in', name: 'Melting' },
    evaporation: { from: 1, to: 2, heat: 'in', name: 'Evaporation' },
    sublimation: { from: 0, to: 2, heat: 'in', name: 'Sublimation' },
    freezing: { from: 1, to: 0, heat: 'out', name: 'Freezing' },
    condensation: { from: 2, to: 1, heat: 'out', name: 'Condensation' },
    deposition: { from: 2, to: 0, heat: 'out', name: 'Deposition' }
  };
  var states = ['solid', 'liquid', 'gas'];
  var stateNames = ['Solid · ice', 'Liquid · water', 'Gas · water vapor'];
  var motion = ['Particles shake in place.', 'Particles slide past each other.', 'Particles are far apart. They move fast.'];

  function initExplorer() {
    var box = document.getElementById('p4-explorer');
    var out = document.getElementById('p4-explorer-out');
    var stateName = document.getElementById('p4-state-name');
    var motionText = document.getElementById('p4-motion-text');
    var fill = document.getElementById('p4-thermo-fill');
    var thermometer = document.getElementById('p4-thermometer');
    var heatLabel = document.getElementById('p4-heat-label');
    var add = document.getElementById('p4-add');
    var remove = document.getElementById('p4-remove');
    var skip = document.getElementById('p4-skip');
    var reset = document.getElementById('p4-reset');
    if (!box || !out || !stateName || !motionText || !fill || !thermometer || !heatLabel || !add || !remove || !skip || !reset) return;
    var samples = box.querySelectorAll('[data-sample-state]');
    var arrows = box.querySelectorAll('[data-change]');
    var state = 0;

    function render(key, message) {
      var change = changes[key];
      stateName.textContent = stateNames[state];
      motionText.textContent = motion[state];
      samples.forEach(function (sample) { sample.hidden = sample.dataset.sampleState !== states[state]; });
      arrows.forEach(function (arrow) { arrow.setAttribute('aria-pressed', String(arrow.dataset.change === key)); });
      add.disabled = state === 2;
      remove.disabled = state === 0;
      var top = [88, 54, 18][state];
      fill.setAttribute('y', String(top));
      fill.setAttribute('height', String(124 - top));
      thermometer.dataset.direction = change ? change.heat : '';
      out.dataset.direction = change ? change.heat : '';
      out.textContent = '';
      if (change) {
        var warming = change.heat === 'in';
        var cue = warming ? 'Heat added. Temperature goes UP ↑.' : 'Heat removed. Temperature goes DOWN ↓.';
        out.appendChild(Guide.h('strong', { text: change.name + ': ' + states[change.from] + ' → ' + states[change.to] }));
        out.appendChild(Guide.h('span', { text: cue }));
        heatLabel.textContent = warming ? 'Warming · UP ↑' : 'Cooling · DOWN ↓';
        thermometer.setAttribute('aria-label', 'Heat guide: ' + cue);
      } else {
        out.appendChild(Guide.h('strong', { text: 'Start with ice.' }));
        out.appendChild(Guide.h('span', { text: message || 'Add heat to make liquid water.' }));
        heatLabel.textContent = 'Ready to add heat';
        thermometer.setAttribute('aria-label', 'Heat guide: cold end');
      }
    }
    function run(key) {
      var change = changes[key];
      if (!change) return;
      state = change.to;
      render(key);
    }
    arrows.forEach(function (arrow) {
      arrow.addEventListener('click', function () {
        var key = arrow.dataset.change;
        if (!changes[key]) return;
        skip.checked = key === 'sublimation' || key === 'deposition';
        run(key);
      });
    });
    add.addEventListener('click', function () {
      if (state === 2) return;
      run(skip.checked && state === 0 ? 'sublimation' : state === 0 ? 'melting' : 'evaporation');
    });
    remove.addEventListener('click', function () {
      if (state === 0) return;
      run(skip.checked && state === 2 ? 'deposition' : state === 2 ? 'condensation' : 'freezing');
    });
    skip.addEventListener('change', function () {
      state = 0;
      render(null, skip.checked ? 'New ice sample. Add heat to go straight to gas.' : 'New ice sample. Add heat to make liquid water.');
    });
    reset.addEventListener('click', function () {
      state = 0;
      skip.checked = false;
      render(null);
    });
    render(null);
  }

  function initCards() {
    var box = document.getElementById('p4-name-game');
    var picture = document.getElementById('p4-card-picture');
    var story = document.getElementById('p4-card-story');
    var route = document.getElementById('p4-card-route');
    var count = document.getElementById('p4-card-count');
    var out = document.getElementById('p4-name-out');
    var prev = document.getElementById('p4-card-prev');
    var next = document.getElementById('p4-card-next');
    var reset = document.getElementById('p4-card-reset');
    if (!box || !picture || !story || !route || !count || !out || !prev || !next || !reset) return;
    var cards = [
      { picture: '❄️', story: 'Frost forms on a car window.', route: 'Water vapor turns straight into ice.', answer: 'deposition', hint: 'Frost is solid. Start with gas.', why: 'Gas → solid. Heat is removed.' },
      { picture: '🍨', story: 'Ice cream melts in a bowl.', route: 'The solid ice cream becomes liquid.', answer: 'melting', hint: 'Start with solid. End with liquid.', why: 'Solid → liquid. Heat is added.' },
      { picture: '🪞', story: 'Tiny drops form on a cool mirror.', route: 'Water vapor in the air becomes drops.', answer: 'condensation', hint: 'Drops are liquid. Start with gas.', why: 'Gas → liquid. Heat is removed.' },
      { picture: '☀️', story: 'A puddle dries in the sun.', route: 'Liquid water becomes water vapor.', answer: 'evaporation', hint: 'Start with liquid. End with gas.', why: 'Liquid → gas. Heat is added.' },
      { picture: '🏔️', story: 'Snow turns straight into gas.', route: 'The solid snow skips the liquid state.', answer: 'sublimation', hint: 'Start with solid. End with gas.', why: 'Solid → gas. Heat is added.' },
      { picture: '🧊', story: 'Water turns to ice in a tray.', route: 'Liquid water becomes solid ice.', answer: 'freezing', hint: 'Start with liquid. End with solid.', why: 'Liquid → solid. Heat is removed.' }
    ];
    var options = box.querySelectorAll('[data-name]');
    var index = 0;
    var picks = [];
    function feedback() {
      var card = cards[index];
      var picked = picks[index];
      var correct = picked === card.answer;
      options.forEach(function (option) {
        var selected = option.dataset.name === picked;
        option.setAttribute('aria-pressed', String(selected));
        option.classList.toggle('is-good', selected && correct);
        option.classList.toggle('is-bad', selected && !correct);
        option.dataset.hint = card.hint;
        option.dataset.why = card.why;
      });
      var score = cards.filter(function (c, i) { return picks[i] === c.answer; }).length;
      count.textContent = 'Card ' + (index + 1) + ' of 6 · ' + score + ' of 6 named';
      out.className = 'msg ' + (!picked ? 'info' : correct ? 'good' : 'bad');
      out.textContent = !picked ? 'Pick a name to check it.' : correct ? '✓ Yes! ' + changes[card.answer].name + '. ' + card.why + (score === 6 ? ' You named all six!' : '') : 'Not yet. Hint: ' + card.hint;
    }
    function render() {
      picture.textContent = cards[index].picture;
      story.textContent = cards[index].story;
      route.textContent = cards[index].route;
      feedback();
    }
    options.forEach(function (option) {
      option.addEventListener('click', function () { picks[index] = option.dataset.name; feedback(); });
    });
    prev.addEventListener('click', function () { index = (index + cards.length - 1) % cards.length; render(); });
    next.addEventListener('click', function () { index = (index + 1) % cards.length; render(); });
    reset.addEventListener('click', function () { index = 0; picks = []; render(); });
    render();
  }
  initExplorer();
  initCards();
}());
