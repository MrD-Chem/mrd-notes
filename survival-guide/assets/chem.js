/*
  Mr. D Chemistry — Survival Guide chemistry engine (window.Chem)
  Plain JavaScript, no libraries. Every interactive on every unit page uses this file,
  so all answers agree with each other.

  Conventions (match Mr. D's packets):
  - Atomic masses rounded to 2 decimal places (H 1.01, O 16.00, Na 22.99, Cl 35.45 …).
    Molar masses are the exact sum of those values, shown to 2 decimals.
  - Avogadro's number = 6.02 × 10^23.
  - Roman numerals written "Iron (III) oxide" (space before the parenthesis).

  Quick reference (see survival-guide/README.md for more):
    Chem.el('Na')                    -> element record {num, sym, name, mass, group, period, category, family, valence, charge, charges}
    Chem.parse('Ca(NO3)2')           -> {counts:{Ca:1,N:2,O:6}, order:['Ca','N','O']}
    Chem.parseTerm('2 H2O')          -> {coef:2, formula:'H2O', counts:{H:2,O:1}, order:[…]}
    Chem.molarMass('Mg(OH)2')        -> {total, rows:[{sym, count, mass, subtotal}]}
    Chem.percentComposition('H2O')   -> {total, rows:[{sym, count, mass, subtotal, percent}]}
    Chem.parseEquation('H2 + O2 -> H2O') -> {reactants:[term…], products:[term…]}
    Chem.balance('H2 + O2 -> H2O')   -> [2,1,2]  (null if impossible)
    Chem.atomTally(eq, coefs)        -> {elements:[…], left:{El:n}, right:{El:n}, balanced:bool}
    Chem.stoich({...})               -> dimensional-analysis chain (see function comment)
    Chem.splitIonic('Fe2(SO4)3')     -> {cation:{…}, anion:{…}}
    Chem.ionicFormula(cat, an)       -> 'Al2(SO4)3'
    Chem.nameIonic('FeCl3')          -> 'Iron (III) chloride'
    Chem.formulaHTML('Ca(NO3)2')     -> 'Ca(NO<sub>3</sub>)<sub>2</sub>' (escaped, safe for innerHTML)
    Chem.numHTML(6.02e23, 3)         -> '6.02 × 10<sup>23</sup>'
    Chem.numText(6.02e23, 3)         -> '6.02 x 10^23'
    Chem.round(x, sigFigs)           -> number
    Chem.close(a, b, relTol)         -> bool (answer checking)
*/
(function (root) {
  'use strict';

  var AVOGADRO = 6.02e23;

  /* ---------- Elements 1–92: [symbol, name, mass (2 dp)] ---------- */
  var RAW = [
    ['H', 'Hydrogen', 1.01], ['He', 'Helium', 4.00], ['Li', 'Lithium', 6.94], ['Be', 'Beryllium', 9.01],
    ['B', 'Boron', 10.81], ['C', 'Carbon', 12.01], ['N', 'Nitrogen', 14.01], ['O', 'Oxygen', 16.00],
    ['F', 'Fluorine', 19.00], ['Ne', 'Neon', 20.18], ['Na', 'Sodium', 22.99], ['Mg', 'Magnesium', 24.31],
    ['Al', 'Aluminum', 26.98], ['Si', 'Silicon', 28.09], ['P', 'Phosphorus', 30.97], ['S', 'Sulfur', 32.07],
    ['Cl', 'Chlorine', 35.45], ['Ar', 'Argon', 39.95], ['K', 'Potassium', 39.10], ['Ca', 'Calcium', 40.08],
    ['Sc', 'Scandium', 44.96], ['Ti', 'Titanium', 47.87], ['V', 'Vanadium', 50.94], ['Cr', 'Chromium', 52.00],
    ['Mn', 'Manganese', 54.94], ['Fe', 'Iron', 55.85], ['Co', 'Cobalt', 58.93], ['Ni', 'Nickel', 58.69],
    ['Cu', 'Copper', 63.55], ['Zn', 'Zinc', 65.38], ['Ga', 'Gallium', 69.72], ['Ge', 'Germanium', 72.63],
    ['As', 'Arsenic', 74.92], ['Se', 'Selenium', 78.97], ['Br', 'Bromine', 79.90], ['Kr', 'Krypton', 83.80],
    ['Rb', 'Rubidium', 85.47], ['Sr', 'Strontium', 87.62], ['Y', 'Yttrium', 88.91], ['Zr', 'Zirconium', 91.22],
    ['Nb', 'Niobium', 92.91], ['Mo', 'Molybdenum', 95.95], ['Tc', 'Technetium', 98.00], ['Ru', 'Ruthenium', 101.07],
    ['Rh', 'Rhodium', 102.91], ['Pd', 'Palladium', 106.42], ['Ag', 'Silver', 107.87], ['Cd', 'Cadmium', 112.41],
    ['In', 'Indium', 114.82], ['Sn', 'Tin', 118.71], ['Sb', 'Antimony', 121.76], ['Te', 'Tellurium', 127.60],
    ['I', 'Iodine', 126.90], ['Xe', 'Xenon', 131.29], ['Cs', 'Cesium', 132.91], ['Ba', 'Barium', 137.33],
    ['La', 'Lanthanum', 138.91], ['Ce', 'Cerium', 140.12], ['Pr', 'Praseodymium', 140.91], ['Nd', 'Neodymium', 144.24],
    ['Pm', 'Promethium', 145.00], ['Sm', 'Samarium', 150.36], ['Eu', 'Europium', 151.96], ['Gd', 'Gadolinium', 157.25],
    ['Tb', 'Terbium', 158.93], ['Dy', 'Dysprosium', 162.50], ['Ho', 'Holmium', 164.93], ['Er', 'Erbium', 167.26],
    ['Tm', 'Thulium', 168.93], ['Yb', 'Ytterbium', 173.05], ['Lu', 'Lutetium', 174.97], ['Hf', 'Hafnium', 178.49],
    ['Ta', 'Tantalum', 180.95], ['W', 'Tungsten', 183.84], ['Re', 'Rhenium', 186.21], ['Os', 'Osmium', 190.23],
    ['Ir', 'Iridium', 192.22], ['Pt', 'Platinum', 195.08], ['Au', 'Gold', 196.97], ['Hg', 'Mercury', 200.59],
    ['Tl', 'Thallium', 204.38], ['Pb', 'Lead', 207.20], ['Bi', 'Bismuth', 208.98], ['Po', 'Polonium', 209.00],
    ['At', 'Astatine', 210.00], ['Rn', 'Radon', 222.00], ['Fr', 'Francium', 223.00], ['Ra', 'Radium', 226.00],
    ['Ac', 'Actinium', 227.00], ['Th', 'Thorium', 232.04], ['Pa', 'Protactinium', 231.04], ['U', 'Uranium', 238.03]
  ];

  var METALLOIDS = ['B', 'Si', 'Ge', 'As', 'Sb', 'Te'];
  var NONMETALS = ['H', 'He', 'C', 'N', 'O', 'F', 'Ne', 'P', 'S', 'Cl', 'Ar', 'Se', 'Br', 'Kr', 'I', 'Xe', 'At', 'Rn'];
  var DIATOMIC = ['H', 'N', 'O', 'F', 'Cl', 'Br', 'I'];

  /* Common charges for metals that need a Roman numeral, and fixed charges for the rest. */
  var MULTI = {
    Ti: [2, 3, 4], V: [2, 3, 4, 5], Cr: [2, 3, 6], Mn: [2, 3, 4, 7], Fe: [2, 3], Co: [2, 3], Ni: [2, 3],
    Cu: [1, 2], Pd: [2, 4], Pt: [2, 4], Au: [1, 3], Hg: [1, 2], Sn: [2, 4], Pb: [2, 4], Sb: [3, 5], Bi: [3, 5],
    Mo: [2, 3, 4, 6], W: [4, 6], Tl: [1, 3], Zr: [2, 3, 4], Sc: [3], Y: [3], Nb: [3, 5], Ru: [3], Rh: [3], Os: [4], Ir: [3, 4],
    U: [3, 4, 6]
  };
  var FIXED = { Ag: 1, Zn: 2, Cd: 2, Al: 3, Ga: 3, In: 3, Sc: 3 };

  var FAMILY_NAMES = {
    1: 'Alkali metals', 2: 'Alkaline earth metals', 13: 'Boron group', 14: 'Carbon group',
    15: 'Nitrogen group', 16: 'Oxygen group', 17: 'Halogens', 18: 'Noble gases'
  };

  function placeOf(num) {
    // returns [period, group] ; group null for lanthanides/actinides (f-block)
    if (num <= 2) return [1, num === 1 ? 1 : 18];
    var starts = [[3, 2], [11, 3], [19, 4], [37, 5], [55, 6], [87, 7]];
    var p = 1, start = 1;
    for (var i = 0; i < starts.length; i++) if (num >= starts[i][0]) { start = starts[i][0]; p = starts[i][1]; }
    var pos = num - start + 1; // 1-based position in period
    if (p <= 3) return [p, pos <= 2 ? pos : pos + 10];
    if (p <= 5) return [p, pos];
    // periods 6 and 7: 1,2 then 15 f-block (La/Ac .. Lu/Lr), then groups 4–18
    if (pos <= 2) return [p, pos];
    if (pos <= 17) return [p, null];
    return [p, pos - 14];
  }

  var ELEMENTS = [];
  var BY_SYM = {};
  RAW.forEach(function (r, i) {
    var num = i + 1;
    var pg = placeOf(num);
    var group = pg[1];
    var category = METALLOIDS.indexOf(r[0]) >= 0 ? 'metalloid' : (NONMETALS.indexOf(r[0]) >= 0 ? 'nonmetal' : 'metal');
    var family;
    if (r[0] === 'H') family = 'Hydrogen (stands alone)';
    else if (group === null) family = (num >= 57 && num <= 71) ? 'Lanthanides' : 'Actinides';
    else if (group >= 3 && group <= 12) family = 'Transition metals';
    else family = FAMILY_NAMES[group];
    var valence = null;
    if (group === 1 || group === 2) valence = group;
    else if (group >= 13) valence = group - 10;
    if (r[0] === 'He') valence = 2;
    var charge = null;
    if (r[0] === 'H') charge = 1;
    else if (group === 1) charge = 1;
    else if (group === 2) charge = 2;
    else if (FIXED[r[0]]) charge = FIXED[r[0]];
    else if (group === 15 && category === 'nonmetal') charge = -3;
    else if (r[0] === 'As') charge = -3;
    else if (group === 16 && category !== 'metal') charge = -2;
    else if (group === 17) charge = -1;
    else if (group === 18) charge = 0;
    var charges = MULTI[r[0]] ? MULTI[r[0]].slice() : (charge !== null ? [charge] : []);
    var rec = {
      num: num, sym: r[0], name: r[1], mass: r[2], period: pg[0], group: group,
      category: category, family: family, valence: valence, charge: MULTI[r[0]] ? null : charge,
      charges: charges, needsRoman: !!MULTI[r[0]] && MULTI[r[0]].length > 1,
      diatomic: DIATOMIC.indexOf(r[0]) >= 0
    };
    ELEMENTS.push(rec);
    BY_SYM[r[0]] = rec;
  });

  function el(sym) { return BY_SYM[sym] || null; }

  /* ---------- Polyatomic ions (back of Mr. D's periodic table) ---------- */
  var POLY = [
    { key: 'NH4', name: 'ammonium', charge: 1 },
    { key: 'C2H3O2', name: 'acetate', charge: -1, alias: ['CH3COO', 'CH3CO2', 'OOCCH3'] },
    { key: 'HCO3', name: 'bicarbonate', charge: -1, alt: 'hydrogen carbonate' },
    { key: 'HSO4', name: 'hydrogen sulfate', charge: -1, alt: 'bisulfate' },
    { key: 'H2PO4', name: 'dihydrogen phosphate', charge: -1 },
    { key: 'OH', name: 'hydroxide', charge: -1 },
    { key: 'NO3', name: 'nitrate', charge: -1 },
    { key: 'NO2', name: 'nitrite', charge: -1 },
    { key: 'ClO4', name: 'perchlorate', charge: -1 },
    { key: 'ClO3', name: 'chlorate', charge: -1 },
    { key: 'ClO2', name: 'chlorite', charge: -1 },
    { key: 'ClO', name: 'hypochlorite', charge: -1 },
    { key: 'MnO4', name: 'permanganate', charge: -1 },
    { key: 'CN', name: 'cyanide', charge: -1 },
    { key: 'HPO4', name: 'hydrogen phosphate', charge: -2 },
    { key: 'CO3', name: 'carbonate', charge: -2 },
    { key: 'SO4', name: 'sulfate', charge: -2 },
    { key: 'SO3', name: 'sulfite', charge: -2 },
    { key: 'S2O3', name: 'thiosulfate', charge: -2 },
    { key: 'CrO4', name: 'chromate', charge: -2 },
    { key: 'Cr2O7', name: 'dichromate', charge: -2 },
    { key: 'C2O4', name: 'oxalate', charge: -2 },
    { key: 'PO4', name: 'phosphate', charge: -3 },
    { key: 'PO3', name: 'phosphite', charge: -3 }
  ];
  var POLY_BY = {};
  POLY.forEach(function (p) {
    POLY_BY[p.key] = p;
    (p.alias || []).forEach(function (a) { POLY_BY[a] = p; });
  });

  var ANION_ROOT = {
    F: 'fluoride', Cl: 'chloride', Br: 'bromide', I: 'iodide', O: 'oxide', S: 'sulfide', Se: 'selenide',
    Te: 'telluride', N: 'nitride', P: 'phosphide', As: 'arsenide', H: 'hydride', C: 'carbide'
  };

  /* Activity series from the Unit 6 packet (most reactive first) */
  var ACTIVITY = ['Li', 'K', 'Ba', 'Ca', 'Na', 'Mg', 'Al', 'Mn', 'Zn', 'Cr', 'Fe', 'Cd', 'Co', 'Ni', 'Sn', 'Pb', 'H',
    'Sb', 'Bi', 'As', 'Cu', 'Hg', 'Ag', 'Pt', 'Au'];
  var HALOGEN_ACTIVITY = ['F', 'Cl', 'Br', 'I'];

  /* ---------- Formula parsing ---------- */
  var SUB_DIGITS = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9' };

  function clean(str) {
    return String(str == null ? '' : str)
      .replace(/[₀-₉]/g, function (c) { return SUB_DIGITS[c]; })
      .replace(/[\[{]/g, '(').replace(/[\]}]/g, ')')
      .replace(/\s+/g, '')
      .replace(/\((s|l|g|aq)\)/g, '');
  }

  // Parse a formula string into element counts. Throws Error with a friendly message.
  function parse(str) {
    var s = clean(str);
    if (!s) throw new Error('Type a chemical formula.');
    var i = 0;
    var order = [];
    function readNum() {
      var start = i;
      while (i < s.length && s[i] >= '0' && s[i] <= '9') i++;
      return i > start ? parseInt(s.slice(start, i), 10) : 1;
    }
    function group(depth) {
      var counts = {};
      while (i < s.length) {
        var c = s[i];
        if (c === '(') {
          i++;
          var inner = group(depth + 1);
          if (s[i] !== ')') throw new Error('A "(" is missing its ")".');
          i++;
          var m = readNum();
          Object.keys(inner).forEach(function (k) { counts[k] = (counts[k] || 0) + inner[k] * m; });
        } else if (c === ')') {
          if (depth === 0) throw new Error('There is a ")" without a "(".');
          return counts;
        } else if (c >= 'A' && c <= 'Z') {
          var sym = c;
          i++;
          if (i < s.length && s[i] >= 'a' && s[i] <= 'z') { sym += s[i]; i++; }
          if (!BY_SYM[sym]) {
            if (sym.length === 2 && BY_SYM[sym[0]]) { sym = sym[0]; i--; }
            if (!BY_SYM[sym]) throw new Error('"' + sym + '" is not an element symbol. Check capital letters.');
          }
          if (order.indexOf(sym) < 0) order.push(sym);
          var n = readNum();
          counts[sym] = (counts[sym] || 0) + n;
        } else if (c >= 'a' && c <= 'z') {
          throw new Error('Element symbols start with a capital letter (check "' + c + '").');
        } else if (c >= '0' && c <= '9') {
          throw new Error('A number must come after an element or ")".');
        } else if (c === '·' || c === '*' || c === '.') {
          throw new Error('Hydrates are not used in this guide.');
        } else {
          throw new Error('"' + c + '" can\'t be in a formula.');
        }
      }
      if (depth > 0) throw new Error('A "(" is missing its ")".');
      return counts;
    }
    var counts = group(0);
    return { counts: counts, order: order };
  }

  function isValid(str) { try { parse(str); return true; } catch (e) { return false; } }

  // "2 H2O", "2H2O", "H2O" -> {coef, formula, counts, order}
  function parseTerm(str) {
    var s = clean(str);
    var m = /^(\d+)(.*)$/.exec(s);
    var coef = 1, f = s;
    if (m && m[2]) { coef = parseInt(m[1], 10); f = m[2]; }
    var p = parse(f);
    return { coef: coef, formula: f, counts: p.counts, order: p.order };
  }

  function round(x, sig) {
    if (!isFinite(x) || x === 0) return x;
    sig = sig || 3;
    var p = Math.floor(Math.log10(Math.abs(x)));
    var f = Math.pow(10, sig - 1 - p);
    return Math.round(x * f) / f;
  }
  function round2(x) { return Math.round(x * 100 + (x >= 0 ? 1e-9 : -1e-9)) / 100; }

  function molarMass(str) {
    var p = parse(str);
    var rows = p.order.map(function (sym) {
      var m = BY_SYM[sym].mass;
      return { sym: sym, name: BY_SYM[sym].name, count: p.counts[sym], mass: m, subtotal: round2(m * p.counts[sym]) };
    });
    var total = round2(rows.reduce(function (a, r) { return a + r.subtotal; }, 0));
    return { formula: clean(str), total: total, rows: rows };
  }

  function percentComposition(str) {
    var mm = molarMass(str);
    mm.rows.forEach(function (r) { r.percent = Math.round(r.subtotal / mm.total * 10000) / 100; });
    return mm;
  }

  /* ---------- Equations ---------- */
  function splitSides(str) {
    var s = String(str).replace(/-+>|→|⟶|=+>|=/g, '→');
    var parts = s.split('→');
    if (parts.length !== 2) throw new Error('Use one arrow (->) between reactants and products.');
    function side(t) {
      return t.split('+').map(function (x) { return x.trim(); }).filter(Boolean);
    }
    var r = side(parts[0]), p = side(parts[1]);
    if (!r.length || !p.length) throw new Error('Both sides of the arrow need at least one formula.');
    return [r, p];
  }

  function parseEquation(str) {
    var sides = splitSides(str);
    return { reactants: sides[0].map(parseTerm), products: sides[1].map(parseTerm) };
  }

  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = b; b = a % b; a = t; } return a; }
  function lcm(a, b) { return a / gcd(a, b) * b; }

  // Returns smallest whole-number coefficients, or null if no single answer exists.
  function balance(eqOrStr) {
    var eq = typeof eqOrStr === 'string' ? parseEquation(eqOrStr) : eqOrStr;
    var species = eq.reactants.concat(eq.products);
    var nR = eq.reactants.length;
    var elems = [];
    species.forEach(function (sp) { sp.order.forEach(function (e) { if (elems.indexOf(e) < 0) elems.push(e); }); });
    var n = species.length;
    // matrix of fractions [num, den]
    var M = elems.map(function (e) {
      return species.map(function (sp, j) { var v = sp.counts[e] || 0; return [j < nR ? v : -v, 1]; });
    });
    function norm(f) { if (f[0] === 0) return [0, 1]; var g = gcd(f[0], f[1]); var s = f[1] < 0 ? -1 : 1; return [s * f[0] / g, s * f[1] / g]; }
    function sub(a, b) { return norm([a[0] * b[1] - b[0] * a[1], a[1] * b[1]]); }
    function mul(a, b) { return norm([a[0] * b[0], a[1] * b[1]]); }
    function div(a, b) { return norm([a[0] * b[1], a[1] * b[0]]); }
    var rows = M.length, lead = [], r = 0;
    for (var c = 0; c < n && r < rows; c++) {
      var piv = -1;
      for (var k = r; k < rows; k++) if (M[k][c][0] !== 0) { piv = k; break; }
      if (piv < 0) continue;
      var tmp = M[r]; M[r] = M[piv]; M[piv] = tmp;
      var pv = M[r][c];
      for (var j = 0; j < n; j++) M[r][j] = div(M[r][j], pv);
      for (k = 0; k < rows; k++) {
        if (k !== r && M[k][c][0] !== 0) {
          var f = M[k][c];
          for (j = 0; j < n; j++) M[k][j] = sub(M[k][j], mul(f, M[r][j]));
        }
      }
      lead.push(c); r++;
    }
    var free = [];
    for (c = 0; c < n; c++) if (lead.indexOf(c) < 0) free.push(c);
    if (free.length !== 1) return null;
    var fc = free[0];
    var sol = [];
    for (c = 0; c < n; c++) sol[c] = [0, 1];
    sol[fc] = [1, 1];
    lead.forEach(function (lc, ri) { sol[lc] = norm([-M[ri][fc][0], M[ri][fc][1]]); });
    var L = sol.reduce(function (a, f) { return lcm(a, f[1]); }, 1);
    var ints = sol.map(function (f) { return f[0] * (L / f[1]); });
    if (ints.some(function (v) { return v <= 0; })) {
      if (ints.every(function (v) { return v < 0; })) ints = ints.map(function (v) { return -v; });
      else return null;
    }
    var g = ints.reduce(function (a, v) { return gcd(a, v); }, 0);
    return ints.map(function (v) { return v / g; });
  }

  function atomTally(eqOrStr, coefs) {
    var eq = typeof eqOrStr === 'string' ? parseEquation(eqOrStr) : eqOrStr;
    var nR = eq.reactants.length;
    var species = eq.reactants.concat(eq.products);
    coefs = coefs || species.map(function (s) { return s.coef; });
    var elements = [], left = {}, right = {};
    species.forEach(function (sp, j) {
      sp.order.forEach(function (e) {
        if (elements.indexOf(e) < 0) elements.push(e);
        var side = j < nR ? left : right;
        side[e] = (side[e] || 0) + sp.counts[e] * coefs[j];
      });
    });
    elements.forEach(function (e) { left[e] = left[e] || 0; right[e] = right[e] || 0; });
    var balanced = elements.every(function (e) { return left[e] === right[e]; });
    var g = coefs.reduce(function (a, v) { return gcd(a, v); }, 0);
    return { elements: elements, left: left, right: right, balanced: balanced, lowest: balanced && g === 1 };
  }

  /* ---------- Stoichiometry / dimensional analysis ----------
     Chem.stoich({
       given: { formula: 'N2', amount: 56, unit: 'g' | 'mol' | 'particles', coef: 1 },
       want:  { formula: 'NH3', unit: 'g' | 'mol' | 'particles', coef: 2 },
       particleWord: 'molecules'          // optional; for display ("atoms", "formula units", …)
     })
     Same formula in given and want (and no coefs) = a Unit 2 mole conversion (no mole ratio).
     Returns { start:{value, unit, formula}, factors:[{top:{value,unit,formula}, bottom:{…}, letter, why}],
               answer, answerUnit, path:['g A','mol A','mol B','g B'] }
     Letters follow the Mole Map: A particles⇄moles (A), B moles⇄grams (A), C mole ratio,
     D particles⇄moles (B), E moles⇄grams (B).
  */
  function particleWordFor(formula) {
    try {
      var p = parse(formula);
      if (p.order.length === 1) return p.counts[p.order[0]] === 1 ? 'atoms' : 'molecules';
      var allNon = p.order.every(function (s) { return BY_SYM[s].category !== 'metal'; });
      var hasNH4 = /NH4/.test(clean(formula));
      return (allNon && !hasNH4) ? 'molecules' : 'formula units';
    } catch (e) { return 'particles'; }
  }

  function stoich(opts) {
    var g = opts.given, w = opts.want;
    var same = clean(g.formula) === clean(w.formula) && !(g.coef && w.coef && g.coef !== w.coef);
    var gWord = opts.particleWord || particleWordFor(g.formula);
    var wWord = opts.wantParticleWord || particleWordFor(w.formula);
    var factors = [];
    var value = g.amount;
    var path = [g.unit + ' A'];
    function mm(f) { return molarMass(f).total; }
    var gLet = { p: 'A', g: 'B' }, wLet = same ? { p: 'A', g: 'B' } : { p: 'D', g: 'E' };
    // step 1: to moles of given
    if (g.unit === 'g') {
      factors.push({ top: { value: 1, unit: 'mol', formula: g.formula }, bottom: { value: mm(g.formula), unit: 'g', formula: g.formula }, letter: gLet.g, why: 'Divide by the molar mass of ' + g.formula + ' to get moles.' });
      value = value / mm(g.formula); path.push('mol A');
    } else if (g.unit === 'particles') {
      factors.push({ top: { value: 1, unit: 'mol', formula: g.formula }, bottom: { value: AVOGADRO, unit: gWord, formula: g.formula }, letter: gLet.p, why: '1 mol = 6.02 × 10²³ ' + gWord + '.' });
      value = value / AVOGADRO; path.push('mol A');
    }
    // step 2: mole ratio
    if (!same) {
      factors.push({ top: { value: w.coef, unit: 'mol', formula: w.formula }, bottom: { value: g.coef, unit: 'mol', formula: g.formula }, letter: 'C', why: 'Mole ratio from the coefficients of the balanced equation.' });
      value = value * w.coef / g.coef; path.push('mol B');
    }
    // step 3: to wanted unit
    if (w.unit === 'g') {
      factors.push({ top: { value: mm(w.formula), unit: 'g', formula: w.formula }, bottom: { value: 1, unit: 'mol', formula: w.formula }, letter: wLet.g, why: 'Multiply by the molar mass of ' + w.formula + ' to get grams.' });
      value = value * mm(w.formula); path.push(same ? 'g A' : 'g B');
    } else if (w.unit === 'particles') {
      factors.push({ top: { value: AVOGADRO, unit: wWord, formula: w.formula }, bottom: { value: 1, unit: 'mol', formula: w.formula }, letter: wLet.p, why: '1 mol = 6.02 × 10²³ ' + wWord + '.' });
      value = value * AVOGADRO; path.push(same ? 'particles A' : 'particles B');
    }
    return {
      start: { value: g.amount, unit: g.unit === 'particles' ? gWord : g.unit, formula: g.formula },
      factors: factors, answer: value,
      answerUnit: w.unit === 'particles' ? wWord : w.unit, path: path
    };
  }

  /* ---------- Ionic compounds ---------- */
  function topUnits(s) {
    // split a cleaned formula into top-level units: {text, inner, mult, paren}
    var units = [], i = 0;
    while (i < s.length) {
      var start = i, inner, mult;
      if (s[i] === '(') {
        var depth = 0;
        do { if (s[i] === '(') depth++; else if (s[i] === ')') depth--; i++; } while (i < s.length && depth > 0);
        inner = s.slice(start + 1, i - 1);
        var ns = i; while (i < s.length && /[0-9]/.test(s[i])) i++;
        mult = i > ns ? parseInt(s.slice(ns, i), 10) : 1;
        units.push({ text: s.slice(start, i), inner: inner, mult: mult, paren: true });
      } else {
        i++;
        if (i < s.length && /[a-z]/.test(s[i])) i++;
        var sym = s.slice(start, i);
        var ns2 = i; while (i < s.length && /[0-9]/.test(s[i])) i++;
        mult = i > ns2 ? parseInt(s.slice(ns2, i), 10) : 1;
        units.push({ text: s.slice(start, i), inner: sym, mult: mult, paren: false, sym: sym });
      }
    }
    return units;
  }

  function ionFromText(text) {
    if (POLY_BY[text]) { var p = POLY_BY[text]; return { kind: 'poly', key: p.key, name: p.name, charge: p.charge, formula: p.key }; }
    if (BY_SYM[text]) { var e = BY_SYM[text]; return { kind: 'atom', key: text, name: e.name, charge: e.charge, formula: text }; }
    return null;
  }

  /* Split an ionic formula (or acid) into cation and anion.
     Returns {cation:{kind,key,name,charge,count,formula}, anion:{…}} or null if it isn't a simple ionic compound. */
  function splitIonic(str) {
    var s = clean(str);
    try { parse(s); } catch (e) { return null; }
    var cat, rest;
    var m = /^\(?NH4\)?(\d*)/.exec(s);
    if (m && (s.indexOf('NH4') === 0 || s.indexOf('(NH4)') === 0)) {
      cat = { kind: 'poly', key: 'NH4', name: 'ammonium', charge: 1, formula: 'NH4', count: m[1] ? parseInt(m[1], 10) : 1 };
      rest = s.slice(m[0].length);
    } else {
      var u = topUnits(s);
      if (!u.length || u[0].paren) return null;
      var e0 = BY_SYM[u[0].sym];
      if (!e0) return null;
      if (e0.category !== 'metal' && e0.sym !== 'H') return null;
      cat = { kind: 'atom', key: e0.sym, name: e0.name, charge: e0.charge, formula: e0.sym, count: u[0].mult };
      rest = s.slice(u[0].text.length);
    }
    if (!rest) return null;
    var units = topUnits(rest);
    var an = null, count = 1;
    if (units.length === 1 && units[0].paren) { an = ionFromText(units[0].inner); count = units[0].mult; }
    else if (units.length === 1 && !units[0].paren) { an = ionFromText(units[0].sym); count = units[0].mult; if (an && an.kind === 'atom' && !(an.charge < 0)) an = null; }
    else { an = ionFromText(rest); count = 1; if (an && an.kind !== 'poly') an = null; }
    if (!an) return null;
    an.count = count;
    // work out a variable cation charge from the anion total
    var totalNeg = -an.charge * an.count;
    var cCharge = totalNeg / cat.count;
    if (cat.charge == null || cat.charge !== cCharge) {
      if (cCharge !== Math.round(cCharge) || cCharge <= 0) return null;
      if (cat.kind === 'atom' && cat.charge != null && cat.charge !== cCharge) {
        // fixed-charge metal with a charge that doesn't fit: not a real compound
        cat.mismatch = true;
      }
      cat.charge = cCharge;
    }
    return { cation: cat, anion: an };
  }

  var ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

  function ionName(ion, role) {
    if (ion.kind === 'poly') return ion.name;
    if (role === 'anion') return ANION_ROOT[ion.key] || ion.name.toLowerCase();
    var e = BY_SYM[ion.key];
    if (e && e.needsRoman) return e.name + ' (' + ROMAN[ion.charge] + ')';
    return e ? e.name : ion.name;
  }

  function capFirst(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  function nameIonic(str) {
    var sp = splitIonic(str);
    if (!sp) return null;
    if (sp.cation.key === 'H') return null;
    return capFirst(ionName(sp.cation, 'cation') + ' ' + ionName(sp.anion, 'anion'));
  }

  /* cation/anion: {formula:'Fe', charge:3} or polyatomic {formula:'SO4', charge:-2}. Swap and Drop, then reduce. */
  function ionicFormula(cation, anion) {
    var c = Math.abs(cation.charge), a = Math.abs(anion.charge);
    var g = gcd(c, a);
    var nC = a / g, nA = c / g;
    function part(f, n) {
      var poly = !!POLY_BY[f] || (topUnits(f).length > 1);
      if (n === 1) return f;
      return poly ? '(' + f + ')' + n : f + n;
    }
    return part(cation.formula, nC) + part(anion.formula, nA);
  }

  function ion(symOrKey, charge) {
    if (POLY_BY[symOrKey]) { var p = POLY_BY[symOrKey]; return { formula: p.key, charge: charge || p.charge, name: p.name }; }
    var e = BY_SYM[symOrKey];
    return e ? { formula: e.sym, charge: charge != null ? charge : e.charge, name: e.name } : null;
  }

  /* ---------- Output helpers ---------- */
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }

  // 'Ca(NO3)2' -> 'Ca(NO<sub>3</sub>)<sub>2</sub>'; a leading coefficient stays full size. Charges like 'SO4^2-' -> superscript.
  function formulaHTML(str) {
    var s = String(str == null ? '' : str).trim();
    var charge = '';
    var cm = /\^?([0-9]*[+-])$/.exec(s);
    if (cm && /\^/.test(s)) { charge = cm[1]; s = s.slice(0, s.lastIndexOf('^')); }
    var lead = /^(\d+)\s*/.exec(s), out = '';
    if (lead) { out = esc(lead[1]) + ' '; s = s.slice(lead[0].length); }
    out += esc(s).replace(/(\)|[A-Za-z])(\d+)/g, '$1<sub>$2</sub>');
    if (charge) out += '<sup>' + esc(charge) + '</sup>';
    return out;
  }

  function equationHTML(eqOrStr, coefs) {
    var eq = typeof eqOrStr === 'string' ? parseEquation(eqOrStr) : eqOrStr;
    var nR = eq.reactants.length;
    var sp = eq.reactants.concat(eq.products);
    coefs = coefs || sp.map(function (s) { return s.coef; });
    function term(s, j) { return (coefs[j] && coefs[j] !== 1 ? coefs[j] : '') + formulaHTML(s.formula); }
    return sp.slice(0, nR).map(term).join(' + ') + ' → ' + sp.slice(nR).map(function (s, k) { return term(s, k + nR); }).join(' + ');
  }

  function sciParts(x, sig) {
    sig = sig || 3;
    if (x === 0) return { mant: '0', exp: 0 };
    var exp = Math.floor(Math.log10(Math.abs(x)));
    var mant = x / Math.pow(10, exp);
    var r = round(mant, sig);
    if (Math.abs(r) >= 10) { r = r / 10; exp += 1; }
    return { mant: r.toFixed(Math.max(0, sig - 1)), exp: exp };
  }

  function fixedSig(x, sig) {
    var r = round(x, sig);
    var p = Math.floor(Math.log10(Math.abs(r || 1)));
    var dp = Math.max(0, sig - 1 - p);
    return r.toFixed(dp);
  }

  // Use scientific notation for very big/small numbers, normal digits otherwise.
  function numHTML(x, sig) {
    if (!isFinite(x)) return '—';
    sig = sig || 3;
    var a = Math.abs(x);
    if (a !== 0 && (a >= 1e6 || a < 1e-3)) {
      var sp = sciParts(x, sig);
      return sp.mant + ' × 10<sup>' + sp.exp + '</sup>';
    }
    return fixedSig(x, sig);
  }

  function numText(x, sig) {
    if (!isFinite(x)) return '—';
    sig = sig || 3;
    var a = Math.abs(x);
    if (a !== 0 && (a >= 1e6 || a < 1e-3)) { var sp = sciParts(x, sig); return sp.mant + ' x 10^' + sp.exp; }
    return fixedSig(x, sig);
  }

  // Read a student's number: accepts "6.02e23", "6.02 x 10^23", "6.02×10^23", "6.02*10^23", "1,000".
  function readNumber(str) {
    if (str == null) return NaN;
    var s = String(str).trim().replace(/,/g, '').replace(/\s+/g, '').replace(/[−–]/g, '-').replace(/%$/, '');
    s = s.replace(/[x×*]10\^?\(?(-?\d+)\)?$/i, 'e$1');
    s = s.replace(/^10\^(-?\d+)$/, '1e$1');
    if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s)) return NaN;
    return parseFloat(s);
  }

  function close(a, b, relTol) {
    relTol = relTol == null ? 0.01 : relTol;
    if (!isFinite(a) || !isFinite(b)) return false;
    if (b === 0) return Math.abs(a) < 1e-9;
    return Math.abs(a - b) / Math.abs(b) <= relTol;
  }

  // Compare how two formulas are WRITTEN, ignoring spaces, subscript characters, (aq)/(s) labels and
  // optional parentheses around a single polyatomic ion, e.g. "Na(HCO3)" = "NaHCO3". Case matters.
  function sameFormula(a, b) {
    function norm(x) { return clean(x).replace(/\(([A-Za-z0-9]+)\)(?!\d)/g, '$1'); }
    if (!isValid(a) || !isValid(b)) return false;
    return norm(a) === norm(b);
  }

  var Chem = {
    AVOGADRO: AVOGADRO,
    ELEMENTS: ELEMENTS,
    POLYATOMICS: POLY,
    ACTIVITY: ACTIVITY,
    HALOGEN_ACTIVITY: HALOGEN_ACTIVITY,
    DIATOMIC: DIATOMIC,
    ROMAN: ROMAN,
    el: el,
    clean: clean,
    parse: parse,
    isValid: isValid,
    parseTerm: parseTerm,
    molarMass: molarMass,
    percentComposition: percentComposition,
    parseEquation: parseEquation,
    balance: balance,
    atomTally: atomTally,
    stoich: stoich,
    particleWordFor: particleWordFor,
    splitIonic: splitIonic,
    nameIonic: nameIonic,
    ionicFormula: ionicFormula,
    ion: ion,
    polyatomic: function (k) { return POLY_BY[k] || null; },
    anionName: function (sym) { return ANION_ROOT[sym] || null; },
    gcd: gcd,
    round: round,
    round2: round2,
    sciParts: sciParts,
    esc: esc,
    formulaHTML: formulaHTML,
    equationHTML: equationHTML,
    numHTML: numHTML,
    numText: numText,
    readNumber: readNumber,
    close: close,
    sameFormula: sameFormula
  };

  root.Chem = Chem;
}(typeof window !== 'undefined' ? window : this));
