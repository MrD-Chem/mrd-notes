# Semester 1 Survival Guide — builder's notes

Lives at https://notes.mrdchemistry.com/survival-guide/ (repo `mrd-notes`, folder `survival-guide/`).
The plan Mr. D approved is in `../../survival-guide-plan.md`. The content source for each unit is summarized in
`../../survival-guide-notes/digest-u1.md … digest-u6.md` plus `final-review-text.txt` (the final exam review).
READ YOUR UNIT'S DIGEST FIRST — it has the packet's sequence, wording, worked examples and known packet errors.

## Folders
```
survival-guide/
  index.html                 hub (done)
  assets/chem.js             chemistry engine — window.Chem (done, tested; read the header comment)
  assets/guide.js            widgets — window.Guide (done; read the header comment)
  assets/guide.css           shared styles (done)
  _template/                 copy this into a new unit folder (index.html, unit.css, unit.js) — shows every widget
  tests/chem-tests.js        engine tests
  unit-1-matter/  unit-2-the-mole/  unit-3-reactions/  unit-4-the-atom/  unit-5-periodic-table-naming/  unit-6-predicting-products/
```
Each unit folder has exactly: `index.html`, `unit.css`, `unit.js` (more JS/SVG files allowed inside the same folder if needed).
**Only edit files inside your own unit folder.** If you need a change to chem.js / guide.js / guide.css, don't make it —
write the request at the end of your final report (or work around it inside unit.js/unit.css with a unit prefix).

## Page layout (keep the section ids — the hub and other pages link to them)
1. `#key-ideas` — the notes, in the packet's wording (see digest). Panels, flip cards for vocab, `.tip` callouts.
2. `#how-to` — worked examples with `[data-steps]` step-by-step reveal. One example per skill. Use packet-style numbers.
3. `#try-it` — interactive tools (built in unit.js).
4. `#practice` — exam-style problems: `form.check` (number/formula/text), `.mcq`, `ul.sort`, plus a `details.reveal`
   worked answer under each. NEW numbers in the same style as the final review — do NOT copy the final review's actual
   questions/answers (Mr. D doesn't want the review's answer key online). Packet practice problems can be reused.
5. `#mistakes` — common mistakes with fixes.
6. `#targets` — learning targets checklist (`ul.targets data-store="unit-N"`) + `.link-cards` to games/pathways.
Then `.unit-nav` prev/next. Hero: eyebrow `Unit N · Survival Guide`; `★ Big on the exam` flag only on Units 2 and 3.
Title format: `Unit N: Name — Survival Guide — Mr. D Chemistry`. `<body data-unit="N" data-page="unit-N">`.

## Chemistry conventions (must match everywhere)
- Atomic masses: the 2-decimal values in chem.js (H 1.01, C 12.01, N 14.01, O 16.00, Na 22.99, Cl 35.45, Fe 55.85 …).
  Never type a molar mass by hand without checking it with `Chem.molarMass()`; say "your answer may differ slightly in the
  last digit if your periodic table rounds differently" once per unit where it matters.
- Avogadro's number 6.02 × 10²³. Particle words: atoms (elements), molecules (covalent), formula units (ionic).
- Answers to 3 significant figures unless the data says otherwise. Checks accept ±2 % by default.
- Every number in a worked solution has a unit AND a formula ("28.02 g N₂", "2 mol NH₃").
- Roman numerals: "Iron (III) oxide" (space before the parenthesis).
- Unit numbers follow the exam cover: 1 Matter · 2 Mole · 3 Reactions 1 · 4 Atom · 5 Periodic Table & Naming · 6 Reactions 2.

## Site rules (from ../../../shared/SPEC.md)
- Plain HTML/CSS/JS. No libraries, no CDNs, no external requests, no fonts. Works on a filtered school network.
- CSP is `script-src 'self'; style-src 'self'`: NO inline `<script>`, NO `style="…"` attributes, NO `on…=` attributes.
  Setting `el.style.x` or SVG attributes from JS is fine.
- Tap targets ≥ 44px, visible focus, keyboard usable, AA contrast, 375–1440px wide with no sideways page scroll
  (wide tables go in `.table-scroll`), `prefers-reduced-motion` respected, no animation loops left running.
- SVG drawings: `role="img"` + `aria-label`, or a text alternative next to them.
- Storage: only via `Guide.store` (try/catch inside). Keys are prefixed `mrd-sg:` automatically.
- Clear, short, friendly English — many students are English learners. Second person ("you"). No jokes that confuse.
- Third-party content (PhET, GKBOOKS infographic, websites) is not copied; write our own text, draw our own SVG.
- Do NOT commit, push or switch branches. Do NOT edit anything outside your unit folder.

## Checking your work without a browser
- No node on this Mac. Syntax/logic check a script with JavaScript for Automation, e.g.
  `cat assets/chem.js ../unit-2-the-mole/unit.js > /tmp/x.js && osascript -l JavaScript /tmp/x.js` (DOM code will throw on
  `document` — wrap pure logic in functions you can call, or just check syntax with `osascript -l JavaScript -e 'Function(...)'`).
- Engine tests: `cat assets/chem.js tests/chem-tests.js > /tmp/t.js && osascript -l JavaScript /tmp/t.js`.
- Verify every numeric answer you write with Chem (molarMass / stoich / balance) — an independent checker will recompute them.
- The lead agent previews pages in a real browser at the end; you don't need to.

## Search (hub page)
The hub's search box reads `assets/search-index.js`, generated from the unit pages. **After editing any unit page, rebuild it** (from the mrd-notes folder):

    python3 -I survival-guide/tools/build-search-index.py

Every `<h2>`/`<h3>` becomes a result. `guide.js` gives each `<h3>` an id at load time with the same rule as the script (`t-` + slug), so results link straight to the heading. If you rename a heading, rebuild the index.
