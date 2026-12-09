/* Tests for assets/chem.js. Run from the survival-guide folder:
     cat assets/chem.js tests/chem-tests.js > /tmp/t.js && osascript -l JavaScript /tmp/t.js
   (This Mac has no node; JavaScript for Automation runs the same code.) */
var C = this.Chem;
var pass = 0, fail = 0, out = [];
function eq(name, got, want) {
  var ok = JSON.stringify(got) === JSON.stringify(want);
  if (ok) pass++; else { fail++; out.push('FAIL ' + name + ': got ' + JSON.stringify(got) + ' want ' + JSON.stringify(want)); }
}
function near(name, got, want, tol) {
  var ok = Math.abs(got - want) <= (tol == null ? 0.011 : tol);
  if (ok) pass++; else { fail++; out.push('FAIL ' + name + ': got ' + got + ' want ' + want); }
}

/* parsing / counting atoms (Unit 3 Counting Atoms page) */
eq('Al2(SO4)3', C.parse('Al2(SO4)3').counts, { Al: 2, S: 3, O: 12 });
eq('NH4NO3', C.parse('NH4NO3').counts, { N: 2, H: 4, O: 3 });
eq('Ca(C2H3O2)2', C.parse('Ca(C2H3O2)2').counts, { Ca: 1, C: 4, H: 6, O: 4 });
eq('2 Sr3(PO4)2 term', C.parseTerm('2 Sr3(PO4)2').coef, 2);
eq('subscript chars', C.parse('H₂O').counts, { H: 2, O: 1 });
eq('CO vs Co', C.parse('CO').counts, { C: 1, O: 1 });
var errMsg = ''; try { C.parse('co2'); } catch (e) { errMsg = e.message; }
eq('lowercase error', errMsg.indexOf('capital') >= 0, true);

/* molar mass (Unit 2) */
near('NaCl', C.molarMass('NaCl').total, 58.44);
near('H2O', C.molarMass('H2O').total, 18.02);
near('N2', C.molarMass('N2').total, 28.02);
near('NH3', C.molarMass('NH3').total, 17.04);
near('Mg(OH)2', C.molarMass('Mg(OH)2').total, 58.33);
near('(NH4)2SO4', C.molarMass('(NH4)2SO4').total, 132.17);
near('Ca(NO3)2', C.molarMass('Ca(NO3)2').total, 164.10);
near('Na2CO3', C.molarMass('Na2CO3').total, 105.99);
near('Fe2O3', C.molarMass('Fe2O3').total, 159.70);
near('Na3PO4', C.molarMass('Na3PO4').total, 163.94);
near('NaNO3', C.molarMass('NaNO3').total, 85.00);
near('CH3COOH', C.molarMass('CH3COOH').total, 60.06);
near('LiOH', C.molarMass('LiOH').total, 23.95);
near('LiCl', C.molarMass('LiCl').total, 42.39);

/* percent composition */
var pc = C.percentComposition('C6H12O6');
near('glucose %C', pc.rows[0].percent, 40.00, 0.05);
var k = C.percentComposition('K2CrO4');
near('K2CrO4 %K', k.rows[0].percent, 40.27, 0.05);

/* balancing (Unit 3 + final review) */
eq('H2+O2', C.balance('H2 + O2 -> H2O'), [2, 1, 2]);
eq('CuCl2+Al', C.balance('CuCl2 + Al -> AlCl3 + Cu'), [3, 2, 2, 3]);
eq('K2SO4+MgCl2', C.balance('K2SO4 + MgCl2 -> MgSO4 + KCl'), [1, 1, 1, 2]);
eq('N2+H2', C.balance('N2 + H2 → NH3'), [1, 3, 2]);
eq('Na3PO4+Ca(NO3)2', C.balance('Na3PO4 + Ca(NO3)2 -> NaNO3 + Ca3(PO4)2'), [2, 3, 6, 1]);
eq('C7H16', C.balance('C7H16 + O2 -> CO2 + H2O'), [1, 11, 7, 8]);
eq('FeS2', C.balance('FeS2 + O2 -> Fe2O3 + SO2'), [4, 11, 2, 8]);
eq('KClO3 disproportion', C.balance('KClO3 -> KClO4 + KCl'), [4, 3, 1]);
eq('S8', C.balance('S8 + O2 -> SO3'), [1, 12, 8]);
eq('NO+O2', C.balance('NO + O2 -> NO2'), [2, 1, 2]);
eq('(aq) labels', C.balance('K2SO4 (aq) + MgCl2 (aq) -> MgSO4 (s) + KCl (aq)'), [1, 1, 1, 2]);
eq('impossible', C.balance('H2 -> O2'), null);
var t = C.atomTally('H2 + O2 -> H2O', [2, 1, 2]);
eq('tally balanced', t.balanced && t.lowest, true);
eq('tally not lowest', C.atomTally('H2 + O2 -> H2O', [4, 2, 4]).lowest, false);

/* stoichiometry — packet examples */
var s1 = C.stoich({ given: { formula: 'N2', amount: 56.0, unit: 'g', coef: 1 }, want: { formula: 'NH3', unit: 'g', coef: 2 } });
near('56 g N2 -> g NH3', s1.answer, 68.1, 0.1);
eq('letters', s1.factors.map(function (f) { return f.letter; }), ['B', 'C', 'E']);
var s2 = C.stoich({ given: { formula: 'LiOH', amount: 20, unit: 'g', coef: 1 }, want: { formula: 'LiCl', unit: 'g', coef: 1 } });
near('20 g LiOH -> LiCl', s2.answer, 35.40, 0.02);
var s3 = C.stoich({ given: { formula: 'Fe2O3', amount: 150, unit: 'g', coef: 1 }, want: { formula: 'Fe', unit: 'g', coef: 2 } });
near('150 g Fe2O3 -> Fe', s3.answer, 104.9, 0.1);
var s4 = C.stoich({ given: { formula: 'Na3PO4', amount: 120, unit: 'g', coef: 2 }, want: { formula: 'NaNO3', unit: 'g', coef: 6 } });
near('120 g Na3PO4 -> NaNO3', s4.answer, 186.6, 0.2);
/* Unit 2 conversions */
near('45.0 g N2 -> mol', C.stoich({ given: { formula: 'N2', amount: 45.0, unit: 'g' }, want: { formula: 'N2', unit: 'mol' } }).answer, 1.606, 0.002);
var s5 = C.stoich({ given: { formula: 'NaCl', amount: 105, unit: 'g' }, want: { formula: 'NaCl', unit: 'particles' } });
near('105 g NaCl -> f.u. (x1e23)', s5.answer / 1e23, 10.82, 0.02);
eq('NaCl word', s5.answerUnit, 'formula units');
eq('same-substance letters', s5.factors.map(function (f) { return f.letter; }), ['B', 'A']);
eq('word CH4', C.particleWordFor('CH4'), 'molecules');
eq('word Al', C.particleWordFor('Al'), 'atoms');
eq('word (NH4)3PO4', C.particleWordFor('(NH4)3PO4'), 'formula units');

/* ionic */
eq('split Fe2(SO4)3', [C.splitIonic('Fe2(SO4)3').cation.charge, C.splitIonic('Fe2(SO4)3').anion.key], [3, 'SO4']);
eq('name FeCl3', C.nameIonic('FeCl3'), 'Iron (III) chloride');
eq('name Mg(OH)2', C.nameIonic('Mg(OH)2'), 'Magnesium hydroxide');
eq('name Fe3(PO3)2', C.nameIonic('Fe3(PO3)2'), 'Iron (II) phosphite');
eq('name CuSO4', C.nameIonic('CuSO4'), 'Copper (II) sulfate');
eq('name PbO', C.nameIonic('PbO'), 'Lead (II) oxide');
eq('name NaF', C.nameIonic('NaF'), 'Sodium fluoride');
eq('name NH4Cl', C.nameIonic('NH4Cl'), 'Ammonium chloride');
eq('name KCH3CO2', C.nameIonic('KCH3CO2'), 'Potassium acetate');
eq('name Hg2Cl2', C.nameIonic('Hg2Cl2'), 'Mercury (I) chloride');
eq('name AgNO3', C.nameIonic('AgNO3'), 'Silver nitrate');
eq('formula SnO2', C.ionicFormula(C.ion('Sn', 4), C.ion('O')), 'SnO2');
eq('formula Al2S3', C.ionicFormula(C.ion('Al'), C.ion('S')), 'Al2S3');
eq('formula Ca(NO3)2', C.ionicFormula(C.ion('Ca'), C.ion('NO3')), 'Ca(NO3)2');
eq('formula (NH4)3P', C.ionicFormula(C.ion('NH4'), C.ion('P')), '(NH4)3P');
eq('formula K2CO3', C.ionicFormula(C.ion('K'), C.ion('CO3')), 'K2CO3');
eq('formula Fe2O3', C.ionicFormula(C.ion('Fe', 3), C.ion('O')), 'Fe2O3');

/* elements */
eq('Mg family', C.el('Mg').family, 'Alkaline earth metals');
eq('Cl valence/charge', [C.el('Cl').valence, C.el('Cl').charge], [7, -1]);
eq('Fe group', C.el('Fe').group, 8);
eq('Pb group', C.el('Pb').group, 14);
eq('U f-block', C.el('U').group, null);
eq('Si metalloid', C.el('Si').category, 'metalloid');

/* output helpers */
eq('formulaHTML', C.formulaHTML('Ca(NO3)2'), 'Ca(NO<sub>3</sub>)<sub>2</sub>');
eq('formulaHTML coef', C.formulaHTML('2 H2O'), '2 H<sub>2</sub>O');
eq('formulaHTML ion', C.formulaHTML('SO4^2-'), 'SO<sub>4</sub><sup>2-</sup>');
eq('numHTML', C.numHTML(6.02e23, 3), '6.02 × 10<sup>23</sup>');
eq('numText small', C.numText(0.0000046, 2), '4.6 x 10^-6');
eq('numHTML normal', C.numHTML(68.0892, 3), '68.1');
near('readNumber x10', C.readNumber('6.02 x 10^23') / 1e23, 6.02, 1e-9);
near('readNumber e', C.readNumber('1.2e24') / 1e24, 1.2, 1e-9);
eq('readNumber junk', isNaN(C.readNumber('abc')), true);
eq('sameFormula', C.sameFormula('Ca(NO3)2', 'CaN2O6'), false);
eq('sameFormula ok', C.sameFormula('Ca(NO3)2', 'Ca(NO₃)₂'), true);

console.log(out.join('\n'));
console.log('passed ' + pass + ', failed ' + fail);
