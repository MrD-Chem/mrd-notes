/* Unit 6. Pure chemistry helpers are available as U6 without a DOM.
   Curated classroom models: this is not a general reaction/solubility engine. */
(function (root) {
  'use strict';
  var C = root.Chem;
  if (!C) return;
  var types = ['Synthesis', 'Decomposition', 'Single replacement', 'Double replacement', 'Combustion'];
  var reasons = [
    'Two elements bond to make one compound: A + B → AB.',
    'One compound breaks into simpler substances: AB → A + B.',
    'An element and a compound: the lone element may replace a partner in the compound.',
    'Two ionic compounds exchange ions: AB + CD → AD + CB.',
    'A fuel containing carbon and hydrogen reacts with oxygen. Complete combustion makes CO₂ AND H₂O.'
  ];
  // Formula pairs are deliberately curated. Charges on lone transition metals are explicit.
  var cases = [
    ['Mg + O2',0], ['Fe + Br2',0,3], ['Cr + O2',0,3], ['Ca + N2',0], ['Al + Cl2',0], ['Na + S',0],
    ['HgO',1], ['CaCO3',1], ['MgCO3',1], ['Al2O3',1], ['NaCl',1], ['H2O2',1],
    ['CH4 + O2',4], ['C2H6 + O2',4], ['C3H8 + O2',4], ['C2H6O + O2',4], ['C6H12O6 + O2',4],
    ['Zn + HCl',2], ['Mg + CuSO4',2], ['Cu + MgCl2',2,2], ['Fe + CuCl2',2,2], ['Al + CuSO4',2],
    ['Cl2 + KBr',2], ['Br2 + KI',2], ['I2 + NaCl',2],
    ['AgNO3 + NaCl',3,0,'AgCl'], ['BaCl2 + Na2SO4',3,0,'BaSO4'], ['CaCl2 + Na3PO4',3,0,'Ca3(PO4)2'],
    ['Pb(NO3)2 + KI',3,0,'PbI2'], ['HCl + NaOH',3,0,'water'], ['H2SO4 + KOH',3,0,'water'],
    ['HNO3 + Ca(OH)2',3,0,'water'], ['Na2SO4 + MgCl2',3,0,'none'], ['(NH4)2CO3 + CaCl2',3,0,'CaCO3']
  ].map(function (r, i) {
    return { id:i, reactants:r[0].split(' + '), type:r[1], charge:r[2] || null, driving:r[3] || null };
  });
  function alone(symbol) { return C.DIATOMIC.indexOf(symbol) >= 0 ? symbol + '2' : symbol; }
  function atom(formula) { var p = C.parse(formula); return p.order.length === 1 ? p.order[0] : null; }
  function ionText(i) { return i.formula + (i.charge > 0 ? '⁺' : '⁻') + String(Math.abs(i.charge)).replace(/\d/g, function (n) { return '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(n)]; }); }
  function pairText(p) { return ionText(p.cation) + ' and ' + ionText(p.anion); }
  function split(f) {
    var p = C.splitIonic(f);
    if (!p || p.cation.mismatch) throw new Error('Use a supported neutral ionic formula.');
    return p;
  }
  function make(cat, an) {
    var f = C.ionicFormula(cat, an);
    return f === 'HOH' ? 'H2O' : f;
  }
  function bondText(cat, an) {
    return ionText(cat) + ' + ' + ionText(an) + ': swap the charge sizes, drop them as subscripts, and reduce → ' + make(cat, an) + '.';
  }
  function metalIon(sym, charge) {
    var e = C.el(sym), q = charge || e.charge;
    if (!(q > 0)) throw new Error('This metal needs a stated positive charge. Choose a listed example.');
    return {formula:sym, charge:q};
  }
  function label(item) {
    var parts = item.reactants.slice();
    if (item.charge) parts[0] += ' (+' + item.charge + ')';
    return parts.join(' + ');
  }
  function predict(item) {
    var r = item.reactants.slice(), products = [], notes = [], nr = false, comparison = null;
    var p, q, a, b, cat, an, result;
    if (item.type === 0) {
      a = atom(r[0]); b = atom(r[1]); cat = metalIon(a, item.charge); an = C.ion(b);
      notes.push('Look up the ion charges: ' + ionText(cat) + ' and ' + ionText(an) + '.');
      notes.push(bondText(cat, an)); products = [make(cat, an)];
    } else if (item.type === 1) {
      if (r[0] === 'H2O2') {
        products = ['H2O', 'O2'];
        notes.push('Hydrogen peroxide is a special decomposition: it makes water and oxygen, not separate H and O atoms.');
      } else {
        p = split(r[0]); notes.push(r[0] + ': ' + pairText(p) + '.');
        if (p.anion.formula === 'CO3') {
          an = C.ion('O'); products = [make(p.cation, an), 'CO2'];
          notes.push('A carbonate breaks into a metal oxide and CO₂. ' + bondText(p.cation, an));
        } else {
          products = [alone(p.cation.formula), alone(p.anion.formula)];
          notes.push('Use the packet’s binary-compound model: break into the elements. Use a subscript 2 for a diatomic element when it is alone. This model assumes the needed energy/conditions.');
        }
      }
    } else if (item.type === 4) {
      products = ['CO2', 'H2O'];
      notes.push('This fuel is molecular, so there are no ionic charges to swap. Write CO₂ + H₂O for complete combustion.');
      notes.push('Balance C first, H next, and O last. Include oxygen already inside an oxygen-containing fuel.');
    } else if (item.type === 2) {
      a = atom(r[0]); p = split(r[1]);
      notes.push(r[1] + ': ' + pairText(p) + '. The lone element starts neutral.');
      var halogen = C.HALOGEN_ACTIVITY.indexOf(a) >= 0;
      var series = halogen ? C.HALOGEN_ACTIVITY : C.ACTIVITY;
      b = halogen ? p.anion.formula : p.cation.formula;
      if (series.indexOf(a) < 0 || series.indexOf(b) < 0 || a === b) throw new Error('Choose two different elements from the same activity series.');
      nr = series.indexOf(a) > series.indexOf(b);
      comparison = { lone:a, target:b, halogen:halogen };
      notes.push(a + ' is ' + (nr ? 'lower' : 'higher') + ' than ' + b + ' on the ' + (halogen ? 'halogen' : 'metal') + ' activity series. ' + (nr ? 'It cannot replace ' + b + ': no reaction (NR).' : 'It can replace ' + b + '.'));
      if (!nr) {
        if (halogen) {
          an = C.ion(a); products = [make(p.cation, an), alone(b)]; notes.push(bondText(p.cation, an));
        } else {
          cat = metalIon(a, item.charge); products = [make(cat, p.anion), alone(b)]; notes.push(bondText(cat, p.anion));
        }
        notes.push('An element released on its own uses its elemental formula; H, N, O, F, Cl, Br and I are diatomic.');
      }
    } else if (item.type === 3) {
      p = split(r[0]); q = split(r[1]);
      notes.push(r[0] + ': ' + pairText(p) + '. ' + r[1] + ': ' + pairText(q) + '.');
      notes.push('“Switch your partners.” Keep each polyatomic ion together. ' + bondText(p.cation, q.anion) + ' ' + bondText(q.cation, p.anion));
      products = [make(p.cation, q.anion), make(q.cation, p.anion)];
      if (item.driving === 'water') notes.push('H⁺ + OH⁻ → HOH → H₂O. Making water drives this acid + hydroxide reaction.');
      else if (item.driving === 'none') {
        notes.push('Write the swapped products and balance, just like the packet example. (In a real lab, a double replacement only shows a change if a solid, water or a gas forms; here both products stay dissolved.)');
      } else notes.push(item.driving + ' is the solid that forms in this example. A precipitate drives this reaction.');
    }
    result = { item:item, type:types[item.type], reason:reasons[item.type], notes:notes, products:nr ? [] : products, candidates:products, nr:nr, comparison:comparison };
    if (!nr) {
      result.skeleton = r.join(' + ') + ' -> ' + products.join(' + ');
      result.coefficients = C.balance(result.skeleton);
      if (!result.coefficients) throw new Error('Could not balance this example.');
      var at = 0;
      function term(f) { var n = result.coefficients[at++]; return (n === 1 ? '' : n + ' ') + f; }
      result.equation = r.map(term).join(' + ') + ' -> ' + products.map(term).join(' + ');
    } else result.equation = r.join(' + ') + ' -> NR';
    return result;
  }
  function normalize(s) {
    return String(s).replace(/[₀-₉]/g, function (n) {return String('₀₁₂₃₄₅₆₇₈₉'.indexOf(n));}).replace(/\s+/g, '');
  }
  function findInput(s) {
    s = normalize(s);
    if (!s) throw new Error('Type reactants first, or select an example.');
    var charge = null, chargedSymbol = null;
    s = s.replace(/([A-Z][a-z]?)\(\+(\d)\)/g, function (_, symbol, n) {
      if (chargedSymbol) throw new Error('State the lone metal charge only once.');
      chargedSymbol = symbol; charge = Number(n); return symbol;
    });
    var parts = s.split('+');
    if (parts.length > 2 || parts.some(function (f) { return !f || /^\d/.test(f); })) throw new Error('Use one or two reactant formulas, without coefficients or an arrow. Example: Mg + O2.');
    parts.forEach(function (f) { C.parse(f); });
    var found = cases.filter(function (x) {
      return x.reactants.slice().sort().join('+') === parts.slice().sort().join('+');
    })[0];
    if (!found) throw new Error('Outside this tool’s curated list. Choose a listed reaction; a valid formula alone does not tell us all reaction conditions.');
    if (found.charge !== charge || (chargedSymbol && chargedSymbol !== found.reactants[0])) throw new Error(found.charge ? 'State the metal charge as shown: ' + label(found) + '.' : 'Do not add a charge to a lone element for this example.');
    return found;
  }
  // Compare both sides by formula and coefficient; ordering is not important. Lowest whole numbers required.
  function checkEquation(answer, expected) {
    try {
      if (/-> NR$/.test(expected)) return /^(nr|no\s+reaction)$/i.test(answer.trim()) || normalize(answer).replace(/→/g, '->') === normalize(expected);
      var got = C.parseEquation(answer), want = C.parseEquation(expected);
      function signature(side) {return side.map(function (t) {return normalize(t.formula) + ':' + t.coef;}).sort().join('|');}
      return signature(got.reactants) === signature(want.reactants) && signature(got.products) === signature(want.products);
    } catch (e) { return false; }
  }
  function word(f) {
    var special = {H2O:'water', H2O2:'hydrogen peroxide', CO2:'carbon dioxide', CH4:'methane', C2H6:'ethane', C3H8:'propane', C2H6O:'ethanol', C6H12O6:'glucose', HCl:'hydrochloric acid', HNO3:'nitric acid', H2SO4:'sulfuric acid'};
    if (special[f]) return special[f];
    var a = atom(f);
    return a ? C.el(a).name.toLowerCase() : C.nameIonic(f);
  }
  function wordEquation(result) {return result.item.reactants.map(word).join(' + ') + ' → ' + result.products.map(word).join(' + ');}
  function normalizeWords(s) {return s.toLowerCase().replace(/-+>|→|⟶|=/g, '→').replace(/\s+/g, '').replace(/sulph/g, 'sulf');}
  root.U6 = {cases:cases, types:types, predict:predict, findInput:findInput, checkEquation:checkEquation, wordEquation:wordEquation, normalizeWords:normalizeWords, label:label};
  if (typeof document === 'undefined') return;
  var G = root.Guide;
  if (!G) return;
  function el(id) {return document.getElementById(id);}
  function eq(result) {return result.nr ? C.esc(result.equation).replace('->', '→') : C.equationHTML(result.equation);}
  function option(select, value, text) { select.appendChild(G.h('option', {value:String(value), text:text})); }
  function message(out, text, good) {out.className = 'msg ' + (good ? 'good' : 'bad'); out.textContent = text;}
  function initIdentifier() {
    var select = el('u6-ident-select'), out = el('u6-ident-out'), prompt = el('u6-ident-equation'), buttons = el('u6-ident-buttons'), diagram = el('u6-ident-diagram');
    if (!select || !out || !prompt || !buttons || !diagram) return;
    [0,1,6,11,12,15,17,22,25,27,30].forEach(function (index, i) {option(select,index,'Equation ' + (i+1));});
    function reset() {
      var result = predict(cases[Number(select.value)]);
      prompt.innerHTML = eq(result); out.textContent = ''; diagram.replaceChildren();
      buttons.querySelectorAll('button').forEach(function (b) {b.setAttribute('aria-pressed','false');});
    }
    types.forEach(function (name, i) {
      buttons.appendChild(G.h('button', {type:'button', class:'btn btn-ghost', text:name, 'aria-pressed':'false', on:{click:function () {
        var item = cases[Number(select.value)], result = predict(item), right = item.type === i;
        buttons.querySelectorAll('button').forEach(function (b, j) {b.setAttribute('aria-pressed',j === i ? 'true' : 'false');});
        message(out, (right ? '✓ Correct. ' : 'Not yet. This is ' + result.type.toLowerCase() + '. ') + result.reason, right);
        var source = el('u6-pattern-' + item.type);
        diagram.replaceChildren();
        if (source) {var copy = source.cloneNode(true); copy.removeAttribute('id'); copy.classList.add('u6-highlight'); diagram.appendChild(copy);}
      }}}));
    });
    select.addEventListener('change',reset); reset();
  }
  function initPredictor() {
    var select = el('u6-predict-select'), input = el('u6-reactants'), form = el('u6-predict-form'), out = el('u6-predict-out'), next = el('u6-next'), reset = el('u6-reset');
    if (!select || !input || !form || !out || !next || !reset) return;
    cases.forEach(function (item) {option(select,item.id,label(item));});
    var current = null, stage = 0;
    function clear() {current = null; stage = 0; out.replaceChildren(); next.hidden = true; reset.hidden = true;}
    function render() {
      out.innerHTML = '<p class="eyebrow">Step ' + stage + ' of 3</p><h4>1. Identify the type</h4><p><strong>' + C.esc(current.type) + '.</strong> ' + C.esc(current.reason) + '</p>';
      if (stage >= 2) out.innerHTML += '<h4>2. Write correct product formulas</h4><ul class="u6-explain">' + current.notes.map(function (n) {return '<li>' + C.esc(n) + '</li>';}).join('') + '</ul>';
      if (stage >= 3) out.innerHTML += '<h4>3. ' + (current.nr ? 'Stop: no reaction' : 'Balance') + '</h4><p class="equation">' + eq(current) + '</p><p>' + (current.nr ? 'There is no reaction equation to balance.' : 'Change coefficients only. Each element now has the same atom count on both sides; these are the smallest whole-number coefficients.') + '</p>';
      next.hidden = stage === 3; next.textContent = stage === 1 ? 'Step 2: predict products' : 'Step 3: balance'; reset.hidden = false;
    }
    select.addEventListener('change',function () {input.value = label(cases[Number(select.value)]); clear();});
    input.addEventListener('input',clear);
    form.addEventListener('submit',function (event) {
      event.preventDefault();
      try { current = predict(findInput(input.value)); stage = 1; render(); }
      catch (error) {clear(); out.innerHTML = '<p class="tool-error">' + C.esc(error.message) + '</p>';}
    });
    next.addEventListener('click',function () {if (current) {stage = Math.min(3,stage+1); render(); if (stage === 3) reset.focus();}});
    reset.addEventListener('click',function () {if (current) {stage = 1; render(); next.focus();}});
    input.value = label(cases[0]);
  }
  function initActivity() {
    var mode = el('u6-series-mode'), lone = el('u6-lone'), compound = el('u6-compound'), ladder = el('u6-ladder'), out = el('u6-activity-out'), form = el('u6-activity-form');
    if (!mode || !lone || !compound || !ladder || !out || !form) return;
    var metals = ['Mg','Al','Zn','Fe','Cu','Ag'], charges = {Fe:2,Cu:2};
    function renderLadder(comparison) {
      ladder.replaceChildren();
      (mode.value === 'halogen' ? C.HALOGEN_ACTIVITY : C.ACTIVITY).forEach(function (sym, i) {
        var suffix = comparison && sym === comparison.lone ? ' — lone element' : comparison && sym === comparison.target ? ' — in compound' : '';
        ladder.appendChild(G.h('li',{class:suffix ? (sym === comparison.lone ? 'u6-lone' : 'u6-target') : '', text:(i+1) + '. ' + sym + suffix}));
      });
    }
    function reset() {
      lone.replaceChildren(); compound.replaceChildren(); out.textContent = '';
      var isHalogen = mode.value === 'halogen';
      (isHalogen ? ['F2','Cl2','Br2','I2'] : metals).forEach(function (f) {option(lone,f,f + (charges[f] ? ' (+' + charges[f] + ')' : ''));});
      (isHalogen ? ['KBr','KI','NaCl','NaF'] : ['CuSO4','MgCl2','ZnSO4','AgNO3','HCl']).forEach(function (f) {option(compound,f,f);});
      renderLadder();
    }
    function run(event) {
      if (event) event.preventDefault();
      try {
        var result = predict({reactants:[lone.value,compound.value],type:2,charge:charges[lone.value] || null});
        renderLadder(result.comparison);
        out.innerHTML = '<p><strong>' + C.esc(result.notes[1]) + '</strong></p><p class="equation">' + eq(result) + '</p><p class="small muted">' + (mode.value === 'halogen' ? 'Compare halogen with halogen. The released halogen is diatomic.' : 'Compare the lone metal with the compound’s cation. H is the reference for hydrogen in an acid.') + '</p>';
      } catch (error) {out.textContent = error.message; renderLadder();}
    }
    mode.addEventListener('change',reset); form.addEventListener('submit',run);
    [lone,compound].forEach(function (s) {s.addEventListener('change',function () {out.textContent = ''; renderLadder();});}); reset();
  }
  function initWords() {
    var select = el('u6-word-select'), direction = el('u6-word-direction'), prompt = el('u6-word-prompt'), form = el('u6-word-form'), input = el('u6-word-answer'), out = el('u6-word-out'), reveal = el('u6-word-reveal');
    if (!select || !direction || !prompt || !form || !input || !out || !reveal) return;
    [0,1,3,6,8,18,25,26,27,28].forEach(function (id,i) {option(select,id,'Equation ' + (i+1));});
    function result() {return predict(cases[Number(select.value)]);}
    function render() {
      prompt.innerHTML = direction.value === 'words' ? eq(result()) : C.esc(wordEquation(result())); input.value = ''; out.textContent = '';
    }
    function answer() {return direction.value === 'words' ? wordEquation(result()) : result().equation.replace('->','→');}
    form.addEventListener('submit',function (e) {
      e.preventDefault(); var right = direction.value === 'words' ? normalizeWords(input.value) === normalizeWords(wordEquation(result())) : checkEquation(input.value,result().equation);
      message(out,right ? '✓ Correct! Names and formulas match.' : 'Not yet. Use + between substances and -> for the arrow. Check names, Roman numerals and (for formulas) coefficients.',right);
    });
    reveal.addEventListener('click',function () {out.className = 'msg info'; out.textContent = answer();});
    select.addEventListener('change',render); direction.addEventListener('change',render); render();
  }
  function initEquations() {
    document.querySelectorAll('form.u6-equation-check').forEach(function (form) {
      var input = form.querySelector('input'), out = form.querySelector('.msg');
      if (!input || !out) return;
      form.addEventListener('submit',function (e) {
        e.preventDefault(); var right = checkEquation(input.value,form.getAttribute('data-equation'));
        input.setAttribute('aria-invalid',right ? 'false' : 'true');
        message(out,right ? '✓ Correct: products and coefficients match.' : 'Not yet. Write the full equation with ->, or NR. Check formulas first, then the smallest whole-number coefficients.',right);
      });
    });
  }
  initIdentifier(); initPredictor(); initActivity(); initWords(); initEquations();
}(typeof window !== 'undefined' ? window : this));
