/* Run from mrd-notes: osascript -l JavaScript survival-guide/unit-6-predicting-products/tests.js
   No DOM or browser required. runUnit6Tests(Chem, U6, html) is also callable directly.
   Provenance: the 34 additional packet fixtures below were checked against the
   original Unit 6 PDF, Practice 1–3 (printed pages 10–15). The curated UI fixtures
   mix packet examples and new examples. Reverse reactant order is normalized for
   single replacement; expected coefficients follow the order used in each fixture. */
function runUnit6Tests(C, U, html) {
  'use strict';
  var count = 0;
  function assert(ok, label) { if (!ok) throw new Error('FAIL: ' + label); count++; }
  // Independent expected products and coefficients, in curated-list order.
  var fixtures = [
    ['MgO',[2,1,2]], ['FeBr3',[2,3,2]], ['Cr2O3',[4,3,2]], ['Ca3N2',[3,1,1]], ['AlCl3',[2,3,2]], ['Na2S',[2,1,1]],
    ['Hg,O2',[2,2,1]], ['CaO,CO2',[1,1,1]], ['MgO,CO2',[1,1,1]], ['Al,O2',[2,4,3]], ['Na,Cl2',[2,2,1]], ['H2O,O2',[2,2,1]],
    ['CO2,H2O',[1,2,1,2]], ['CO2,H2O',[2,7,4,6]], ['CO2,H2O',[1,5,3,4]], ['CO2,H2O',[1,3,2,3]], ['CO2,H2O',[1,6,6,6]],
    ['ZnCl2,H2',[1,2,1,1]], ['MgSO4,Cu',[1,1,1,1]], ['NR',null], ['FeCl2,Cu',[1,1,1,1]], ['Al2(SO4)3,Cu',[2,3,1,3]],
    ['KCl,Br2',[1,2,2,1]], ['KBr,I2',[1,2,2,1]], ['NR',null],
    ['AgCl,NaNO3',[1,1,1,1]], ['BaSO4,NaCl',[1,1,1,2]], ['Ca3(PO4)2,NaCl',[3,2,1,6]], ['PbI2,KNO3',[1,2,1,2]],
    ['H2O,NaCl',[1,1,1,1]], ['H2O,K2SO4',[1,2,2,1]], ['H2O,Ca(NO3)2',[2,1,2,1]], ['NaCl,MgSO4',[1,1,2,1]], ['NH4Cl,CaCO3',[1,1,2,1]]
  ];
  assert(fixtures.length === U.cases.length, 'Fixture coverage');
  U.cases.forEach(function (item, i) {
    var r = U.predict(item), expected = fixtures[i];
    assert((r.nr ? 'NR' : r.products.join(',')) === expected[0], 'Products ' + U.label(item));
    assert(U.findInput(U.label(item)).id === item.id, 'Typed selection ' + i);
    if (!r.nr) {
      assert(r.coefficients.join(',') === expected[1].join(','), 'Coefficients ' + i);
      assert(C.atomTally(r.equation).balanced && C.atomTally(r.equation).lowest, 'Atom balance ' + i);
      assert(U.checkEquation(r.equation,r.equation), 'Accept correct equation ' + i);
      assert(U.wordEquation(r).indexOf('null') < 0, 'Names available ' + i);
      r.products.forEach(function (f) { assert(C.molarMass(f).total > 0, 'Valid product ' + f); });
    } else assert(U.checkEquation('NR',r.equation), 'NR accepted ' + i);
  });
  // Actual packet reactants, with exercise references and independent expected results.
  // Fields: reference, reactants, type, metal charge, driving force, products, coefficients.
  var packetFixtures = [
    ['P1 #1','CH4 + O2',4,null,null,'CO2,H2O',[1,2,1,2]],
    ['P1 #2','H2 + O2',0,null,null,'H2O',[2,1,2]],
    ['P1 #5','Na + I2',0,null,null,'NaI',[2,1,2]],
    ['P1 #6','C4H10 + O2',4,null,null,'CO2,H2O',[2,13,8,10]],
    ['P1 #7','Mg + N2',0,null,null,'Mg3N2',[3,1,1]],
    ['P1 #8','Al2(CO3)3',1,null,null,'Al2O3,CO2',[1,1,3]],
    ['P1 #10','Li + Br2',0,null,null,'LiBr',[2,1,2]],
    ['P1 #11','C8H18 + O2',4,null,null,'CO2,H2O',[2,25,16,18]],
    ['P1 #12','Fe2O3',1,null,null,'Fe,O2',[2,4,3]],
    ['P1 #14','Al + O2',0,null,null,'Al2O3',[4,3,2]],
    ['P1 #15','Ba + F2',0,null,null,'BaF2',[1,1,1]],
    ['P1 #16','Mg3N2',1,null,null,'Mg,N2',[1,3,1]],
    ['P1 #17','CaCO3',1,null,null,'CaO,CO2',[1,1,1]],
    ['P1 #18','Na + Cl2',0,null,null,'NaCl',[2,1,2]],
    ['P1 #19','Fe + Br2',0,3,null,'FeBr3',[2,3,2]],
    ['P1 #20','Cr + O2',0,3,null,'Cr2O3',[4,3,2]],
    ['P1 #21','Sc2O3',1,null,null,'Sc,O2',[2,4,3]],
    ['P2 #1','AgNO3 + CaCl2',3,null,'AgCl','AgCl,Ca(NO3)2',[2,1,2,1]],
    ['P2 #2','Al + NiBr2',2,null,null,'AlBr3,Ni',[2,3,2,3]],
    ['P2 #3','Ag + Fe2(SO4)3',2,null,null,'NR',null],
    ['P2 #4','BaBr2 + K2SO4',3,null,'BaSO4','BaSO4,KBr',[1,1,1,2]],
    ['P2 #6','F2 + NaCl',2,null,null,'NaF,Cl2',[1,2,2,1]],
    ['P2 #9','Ni + Ba(NO3)2',2,2,null,'NR',null],
    ['P2 #10','I2 + AlBr3',2,null,null,'NR',null],
    ['P2 #11','Ca + KCl',2,null,null,'NR',null],
    ['P2 #13','Mg + Zn3(PO4)2',2,null,null,'Mg3(PO4)2,Zn',[3,1,1,3]],
    ['P2 #15','Al + Zn3(PO4)2',2,null,null,'AlPO4,Zn',[2,1,2,3]],
    ['P2 #19','Al + Ca3(PO4)2',2,null,null,'NR',null],
    ['P2 #22','H3PO4 + NaOH',3,null,'water','H2O,Na3PO4',[1,3,3,1]],
    ['P3 #4','HNO3 + Mn(OH)2',3,null,'water','H2O,Mn(NO3)2',[2,1,2,1]],
    ['P3 #8','HNO3 + Fe(OH)3',3,null,'water','H2O,Fe(NO3)3',[3,1,3,1]],
    ['P3 #15','H2SO4 + NH4OH',3,null,'water','H2O,(NH4)2SO4',[1,2,2,1]],
    ['P3 #16','CH3COOH + O2',4,null,null,'CO2,H2O',[1,2,2,2]],
    ['P3 #17','C4H8 + O2',4,null,null,'CO2,H2O',[1,6,4,4]]
  ];
  assert(packetFixtures.length >= 25, 'At least 25 actual packet reactions');
  packetFixtures.forEach(function (f) {
    var result = U.predict({reactants:f[1].split(' + '),type:f[2],charge:f[3],driving:f[4]});
    assert((result.nr ? 'NR' : result.products.join(',')) === f[5], f[0] + ' packet products');
    if (!result.nr) {
      assert(result.coefficients.join(',') === f[6].join(','), f[0] + ' packet coefficients');
      assert(C.atomTally(result.equation).balanced && C.atomTally(result.equation).lowest, f[0] + ' conservation and lowest ratio');
    }
  });
  function rejects(s) {try {U.findInput(s); return false;} catch (e) {return true;}}
  ['', 'Xx2 + O2', 'mg + O2', 'Mg +', 'Mg + O2 + N2', 'Mg + O2 -> MgO', '2 Mg + O2', 'NaCl + KF', 'Fe + Br2', 'Fe (+2) + Br2', 'Fe (+2) (+3) + Br2', 'Fe + Br2(+3)', 'Mg (+3) + O2', '<script>'].forEach(function (s) {assert(rejects(s),'Reject ' + s);});
  assert(U.findInput(' O₂ + Mg ').id === 0,'Unicode and reversed reactants');
  assert(U.checkEquation('O2 + 2 Mg -> 2 MgO','2 Mg + O2 -> 2 MgO'),'Equivalent equation order');
  assert(!U.checkEquation('4 Mg + 2 O2 -> 4 MgO','2 Mg + O2 -> 2 MgO'),'Require smallest coefficients');
  assert(!U.checkEquation('2 Mg + O2 -> Mg2O2','2 Mg + O2 -> 2 MgO'),'Reject changed subscripts');
  assert(!U.checkEquation('2 Mg + O2 -> 2 MgO2','2 Mg + O2 -> 2 MgO'),'Reject wrong product');
  assert(!U.checkEquation('NR','2 Mg + O2 -> 2 MgO'),'Reject wrong NR');
  assert(U.predict(U.cases[30]).notes.join(' ').indexOf('HOH → H₂O') >= 0,'Neutralization explains HOH');
  assert(U.predict(U.cases[32]).notes.join(' ').indexOf('stay dissolved') >= 0,'Aqueous swap keeps products like the packet');
  assert(C.ionicFormula(C.ion('Ca'),C.ion('PO4')) === 'Ca3(PO4)2','Phosphate formula and charge');
  assert(C.ion('PO4').charge === -3,'Phosphate is negative');
  assert(C.nameIonic('AgNO3') === 'Silver nitrate','Correct silver nitrate');
  // Cross-check every combination offered by the activity controls.
  [['Mg','Al','Zn','Fe','Cu','Ag'],['F2','Cl2','Br2','I2']].forEach(function (elements, mode) {
    var compounds = mode ? ['KBr','KI','NaCl','NaF'] : ['CuSO4','MgCl2','ZnSO4','AgNO3','HCl'];
    elements.forEach(function (e) { compounds.forEach(function (f) {
      var sym = C.parse(e).order[0], p = C.splitIonic(f), target = mode ? p.anion.formula : p.cation.formula;
      if (sym === target) return;
      var r = U.predict({reactants:[e,f],type:2,charge:{Fe:2,Cu:2}[e] || null});
      var series = mode ? C.HALOGEN_ACTIVITY : C.ACTIVITY;
      assert(r.nr === (series.indexOf(sym) > series.indexOf(target)), 'Series comparison ' + e + ' / ' + f);
      if (!r.nr) assert(C.atomTally(r.equation).balanced,'Activity equation ' + e + ' / ' + f);
    }); });
  });
  // All hard-coded balanced equations in notes, worked answers and practice.
  var re = /data-(?:eq|equation)="([^"]+)"/g, m, seen = 0;
  while ((m = re.exec(html))) {
    var s = m[1].replace(/&gt;/g,'>').replace(/&lt;/g,'<').replace(/&amp;/g,'&');
    if (/NR$/.test(s)) continue;
    var parsed = C.parseEquation(s), expected = C.balance(s);
    assert(expected !== null, 'Static equation can balance: ' + s);
    assert(C.atomTally(parsed).balanced && C.atomTally(parsed).lowest, 'Static equation balanced: ' + s);
    assert(parsed.reactants.concat(parsed.products).map(function (t) {return t.coef;}).join(',') === expected.join(','), 'Static coefficients: ' + s); seen++;
  }
  assert(seen >= 25, 'Static equation coverage');
  return 'PASS: ' + fixtures.length + ' curated predictor reactions; ' + packetFixtures.length + ' actual packet reactions; all activity selections; ' + seen + ' static equations; ' + count + ' assertions.';
}
function run() {
  ObjC.import('Foundation');
  function read(path) {return ObjC.unwrap($.NSString.stringWithContentsOfFileEncodingError(path,$.NSUTF8StringEncoding,null));}
  var base = 'survival-guide/unit-6-predicting-products/';
  var environment = new Function(read('survival-guide/assets/chem.js') + '\n' + read(base+'unit.js') + '\nreturn {C:this.Chem,U:this.U6};')();
  return runUnit6Tests(environment.C,environment.U,read(base+'index.html'));
}
