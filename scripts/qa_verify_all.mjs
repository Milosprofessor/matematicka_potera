#!/usr/bin/env node
/* ============================================================
   Matematička potera — Automatska QA verifikacija
   Proverava:
   1. Svih 64 nastavnih oblasti (1–8. razred) imaju ispravne generatore (0 orphan)
   2. Svaki pojedinačni generator × 40 iteracija (3 i 4 opcije) bez matematičkih,
      tipografskih, ekvivalentnih razlomaka, dijagramskih ili NaN/undefined grešaka
   3. Strogo poštovanje kalendara gradiva uključujući sve granične datume i prestupnu 2028.
   4. Sinhronizacija index.html ↔ sw.js ↔ icons.js
   5. Statička XSS regresiona provera + escapeXml test u diagrams.js
   6. JS sintaksna provera (`node --check`) svih fajlova u assets/js/ i sw.js
   ============================================================ */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(__filename), '..');

const Curriculum = require(path.join(ROOT, 'assets/js/curriculum.js'));
const QuestionEngine = require(path.join(ROOT, 'assets/js/questions.js'));
const Diagrams = require(path.join(ROOT, 'assets/js/diagrams.js'));

const SUPPORTED_DIAGRAM_TYPES = new Set(Diagrams.SUPPORTED_TYPES || []);

let errors = [];
function assert(cond, msg) {
  if (!cond) errors.push(msg);
}

function gcd(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) { const t = y; y = x % y; x = t; }
  return x || 1;
}

function parseSimpleRationalKey(opt) {
  const s = String(opt).trim();
  const fracMatch = /^([−-])?(\d+)\/(\d+)$/.exec(s);
  if (fracMatch) {
    const sign = fracMatch[1] ? -1 : 1;
    const n = Number(fracMatch[2]);
    const d = Number(fracMatch[3]);
    if (d === 0) return null;
    if (n === 0) return '0/1';
    const g = gcd(n, d);
    return `${(sign * n) / g}/${d / g}`;
  }
  const intMatch = /^([−-])?(\d+)$/.exec(s);
  if (intMatch) {
    const sign = intMatch[1] ? -1 : 1;
    const n = Number(intMatch[2]);
    return n === 0 ? '0/1' : `${sign * n}/1`;
  }
  return null;
}

const BAD_PATTERNS = [
  { name: 'NaN/undefined/null/Infinity', re: /\b(NaN|undefined|null|Infinity)\b|\[object / },
  { name: 'negativna nula (−0/-0)', re: /(?:^|[^\d])[-−]0(?![,\d])/ },
  { name: 'suvišno + 0 ili − 0', re: /[+−-]\s+0(?![,\d])/ },
  { name: 'koeficijent 1x', re: /(?:^|[^\d])1x(?![a-zA-Z0-9])/ },
  { name: 'izložilac ¹ na promenljivoj', re: /[a-zA-Z]¹(?![⁰¹²³⁴⁵⁶⁷⁸⁹])/ },
  { name: 'dupli predznaci (+-/--)', re: /\+-|--|\+−|−−|−\+|-\+/ }
];

function checkTextQuality(text, context) {
  for (const { name, re } of BAD_PATTERNS) {
    if (re.test(text)) {
      assert(false, `Loš format [${name}] (${context}): "${text}"`);
    }
  }
}

console.log('1) Provera pokrivenosti svih 64 nastavnih oblasti (1–8. razred) i orphan generatora...');
const gens = QuestionEngine.getGenerators();
assert(Curriculum.CURRICULUM_TOPICS.length === 64, `Očekivano 64 oblasti, nađeno ${Curriculum.CURRICULUM_TOPICS.length}`);

// Tačne provere prema PLANOVI 25/26 na dan 22. decembar
const dec22 = new Date(2026, 11, 22);
const s5 = Curriculum.getCurriculumStatus(5, dec22);
assert(s5.unlockedIds.has('g5_razlomci_uvod') && !s5.unlockedIds.has('g5_uglovi'), '5. razred 22. dec: razlomci uvod moraju biti otključani, a ugao zaključan');
const s6 = Curriculum.getCurriculumStatus(6, dec22);
assert(s6.unlockedIds.has('g6_jednacine_6') && !s6.unlockedIds.has('g6_proporcionalnost_6'), '6. razred 22. dec: jednačine u Q moraju biti otključane, a proporcionalnost zaključana');
const s7 = Curriculum.getCurriculumStatus(7, dec22);
assert(s7.unlockedIds.has('g7_stepeni') && !s7.unlockedIds.has('g7_polinomi_uvod'), '7. razred 22. dec: stepeni moraju biti otključani, a polinomi zaključani');
const s8 = Curriculum.getCurriculumStatus(8, dec22);
assert(s8.unlockedIds.has('g8_prizma') && !s8.unlockedIds.has('g8_linearna_funkcija'), '8. razred 22. dec: prizma mora biti otključana, a linearna funkcija zaključana');

for (const topic of Curriculum.CURRICULUM_TOPICS) {
  assert(Array.isArray(gens[topic.id]) && gens[topic.id].length > 0, `Nedostaje generator za oblast ${topic.id}`);
}

for (const genKey of Object.keys(gens)) {
  assert(Boolean(Curriculum.TOPIC_MAP[genKey]), `Orphan generator bez oblasti u curriculum.js: ${genKey}`);
}

console.log('2) Stres-test SVAKOG pojedinačnog generatora (× 40 iteracija + 3/4 opcije)...');
let totalGeneratorFns = 0;
let generatedCount = 0;

for (const topic of Curriculum.CURRICULUM_TOPICS) {
  const fnList = gens[topic.id] || [];
  for (let fnIdx = 0; fnIdx < fnList.length; fnIdx++) {
    const genFn = fnList[fnIdx];
    totalGeneratorFns++;
    for (let iter = 0; iter < 40; iter++) {
      const raw = genFn();
      generatedCount++;
      const ctx = `${topic.id}[${fnIdx}]`;

      assert(raw && typeof raw.question === 'string' && raw.question.length > 5, `Prazno pitanje za ${ctx}`);
      assert(raw && raw.answer !== undefined && String(raw.answer).trim().length > 0, `Prazan odgovor za ${ctx}`);
      assert(Array.isArray(raw.distractors) && raw.distractors.length >= 3, `Manje od 3 distraktora za ${ctx}: ${JSON.stringify(raw && raw.distractors)}`);

      const ansStr = String(raw.answer).trim();
      const opts4 = [ansStr, ...raw.distractors.slice(0, 3).map((d) => String(d).trim())];
      assert(new Set(opts4).size === 4, `Duplikati među 4 opcije za ${ctx}: ${JSON.stringify(opts4)}`);

      checkTextQuality(raw.question, `${ctx} question`);
      if (raw.explanation) checkTextQuality(raw.explanation, `${ctx} explanation`);
      for (const opt of opts4) {
        checkTextQuality(opt, `${ctx} option`);
      }

      // Provera matematičke neekvivalentnosti prostih razlomaka u istom pitanju
      const ratSeen = new Map();
      for (const opt of opts4) {
        const rk = parseSimpleRationalKey(opt);
        if (rk) {
          if (ratSeen.has(rk)) {
            assert(false, `Matematički ekvivalentne opcije za ${ctx}: "${ratSeen.get(rk)}" i "${opt}" (vrednost ${rk})`);
          } else {
            ratSeen.set(rk, opt);
          }
        }
      }

      // Provera validnosti dijagrama protiv diagrams.js
      if (raw.diagram !== undefined && raw.diagram !== null) {
        assert(
          typeof raw.diagram === 'object' && typeof raw.diagram.type === 'string' && SUPPORTED_DIAGRAM_TYPES.has(raw.diagram.type),
          `Nepodržan diagram.type za ${ctx}: ${JSON.stringify(raw.diagram)}`
        );
      }
    }
  }

  // Dodatna provera kroz QuestionEngine.buildQuestionFromTopic za 3 i 4 opcije
  for (const numOpts of [3, 4]) {
    for (let i = 0; i < 6; i++) {
      const q = QuestionEngine.buildQuestionFromTopic(topic, numOpts);
      assert(q.options.length === numOpts, `Očekivano ${numOpts} opcija za ${topic.id}, dobijeno ${q.options.length}`);
      assert(new Set(q.options).size === numOpts, `Duplikati u buildQuestionFromTopic (${topic.id}): ${JSON.stringify(q.options)}`);
      assert(q.correct >= 0 && q.correct < numOpts, `Neispravan indeks tačnog odgovora za ${topic.id}`);
      assert(q.options[q.correct] === q.answerText, `answerText se ne poklapa za ${topic.id}`);
    }
  }
}
console.log(`   Provereno ${totalGeneratorFns} pojedinačnih generatora (${generatedCount} uzoraka) bez grešaka.`);

console.log('3) Provera kalendara gradiva (8 razreda × granični i mesečni datumi)...');
const testDates = [
  new Date(2026, 8, 1),   // 1. septembar (početak školske godine)
  new Date(2026, 9, 10),  // 10. oktobar
  new Date(2026, 10, 20), // 20. novembar
  new Date(2026, 11, 22), // 22. decembar (kraj 1. polugodišta)
  new Date(2027, 0, 10),  // 10. januar (zimski raspust)
  new Date(2027, 0, 18),  // 18. januar (poslednji dan zimskog raspusta)
  new Date(2027, 0, 19),  // 19. januar (prvi dan posle zimskog raspusta)
  new Date(2027, 0, 21),  // 21. januar (dan pre otključavanja 5-8. r.)
  new Date(2027, 0, 22),  // 22. januar (otključavanje 5-8. r. 2. polugodište)
  new Date(2027, 0, 25),  // 25. januar (otključavanje 1-4. r. 2. polugodište)
  new Date(2028, 1, 29),  // 29. februar 2028 (prestupna godina)
  new Date(2027, 2, 20),  // 20. mart
  new Date(2027, 3, 20),  // 20. april
  new Date(2027, 4, 25),  // 25. maj
  new Date(2027, 5, 20),  // 20. jun (poslednji dan nastave)
  new Date(2027, 5, 21),  // 21. jun (prvi dan letnjeg raspusta)
  new Date(2027, 6, 15),  // 15. jul (letnji raspust)
  new Date(2027, 7, 31)   // 31. avgust (poslednji dan letnjeg raspusta)
];

// Granične kalendarske tvrdnje
assert(!Curriculum.getCurriculumStatus(5, new Date(2027, 0, 18)).unlockedIds.has('g5_uglovi'), '18. jan ne sme otključati g5_uglovi');
assert(!Curriculum.getCurriculumStatus(5, new Date(2027, 0, 19)).unlockedIds.has('g5_uglovi'), '19. jan ne sme otključati g5_uglovi');
assert(!Curriculum.getCurriculumStatus(5, new Date(2027, 0, 21)).unlockedIds.has('g5_uglovi'), '21. jan ne sme otključati g5_uglovi');
assert(Curriculum.getCurriculumStatus(5, new Date(2027, 0, 22)).unlockedIds.has('g5_uglovi'), '22. jan mora otključati g5_uglovi');
assert(Curriculum.getCurriculumStatus(8, new Date(2027, 0, 22)).unlockedIds.has('g8_piramida'), '22. jan mora otključati g8_piramida');
assert(!Curriculum.getCurriculumStatus(1, new Date(2027, 0, 22)).unlockedIds.has('g1_prelaz_desetice'), '22. jan ne sme otključati g1_prelaz_desetice');
assert(Curriculum.getCurriculumStatus(1, new Date(2027, 0, 25)).unlockedIds.has('g1_prelaz_desetice'), '25. jan mora otključati g1_prelaz_desetice');
assert(Curriculum.getCurriculumStatus(8, new Date(2028, 1, 29)).unlockedIds.has('g8_linearna_funkcija'), '29. feb 2028 mora otključati g8_linearna_funkcija');
assert(Curriculum.getCurriculumStatus(8, new Date(2027, 5, 21)).currentLocked.length === 0, '21. jun mora otključati celo gradivo 8. razreda');
assert(Curriculum.getCurriculumStatus(8, new Date(2027, 7, 31)).currentLocked.length === 0, '31. avg mora otključati celo gradivo 8. razreda');

let calendarChecks = 0;
for (let grade = 1; grade <= 8; grade++) {
  for (const d of testDates) {
    const status = Curriculum.getCurriculumStatus(grade, d);
    assert(status.currentUnlocked.length >= 1, `Razred ${grade} na ${d.toISOString()} nema nijednu otključanu oblast!`);
    assert(status.allUnlocked.length >= 1, `Razred ${grade} na ${d.toISOString()} ima prazan skup pitanja!`);

    // Zimski raspust (1–18. januar) ne sme otključati oblasti 2. polugodišta
    if (d.getMonth() === 0 && d.getDate() <= 18) {
      const sem2Topics = status.currentUnlocked.filter((t) => t.unlockMonth >= 1 && t.unlockMonth <= 6);
      assert(sem2Topics.length === 0, `Zimski raspust (${d.getDate()}. jan) je otključao 2. polugodište za ${grade}. razred: ${sem2Topics.map((x) => x.id)}`);
    }

    // Letnji raspust (21. jun – 31. avgust) mora otključati sve oblasti tog razreda
    if (d.getMonth() === 6 || d.getMonth() === 7 || (d.getMonth() === 5 && d.getDate() >= 21)) {
      assert(status.currentLocked.length === 0, `Letnji raspust (${d.toDateString()}) nije otključao sve oblasti za ${grade}. razred`);
    }

    const session = QuestionEngine.createQuestionSession(grade, d);
    for (let k = 0; k < 32; k++) {
      const numOpts = k % 2 === 0 ? 3 : 4;
      const q = session.next(numOpts);
      calendarChecks++;
      assert(q && q.options.length === numOpts && q.correct >= 0, `Neispravno pitanje iz sesije (${grade}. r., ${d.toDateString()})`);
      assert(q.grade <= grade, `CURRICULUM LEAK: Razred ${grade} dobio pitanje iz ${q.grade}. razreda (${q.topicId})`);
      const topic = Curriculum.TOPIC_MAP[q.topicId];
      assert(Curriculum.isTopicUnlocked(topic, grade, d), `CURRICULUM LEAK: Zaključana oblast ${q.topicId} data ${grade}. razredu na ${d.toDateString()}`);
    }
  }
}
console.log(`   Provereno ${calendarChecks} kalendarskih izvlačenja — 0 curenja gradiva.`);

console.log('4) Provera sinhronizacije index.html ↔ sw.js ↔ icons.js...');
const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const indexRefs = [...new Set([...indexHtml.matchAll(/(?:src|href)="(\.\/[^"?]+)/g)].map((m) => m[1]))];
for (const ref of indexRefs) {
  const full = path.join(ROOT, ref.replace(/^\.\//, ''));
  assert(fs.existsSync(full), `Nedostaje fajl referenciran u index.html: ${ref}`);
}

const swJs = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
const swRefs = [...new Set([...swJs.matchAll(/'(\.\/[^']+)'/g)].map((m) => m[1]).filter((r) => r !== './'))];
const swRefSet = new Set(swRefs);
for (const ref of swRefs) {
  const full = path.join(ROOT, ref.replace(/^\.\//, ''));
  assert(fs.existsSync(full), `Nedostaje fajl referenciran u sw.js: ${ref}`);
}
for (const ref of indexRefs) {
  assert(swRefSet.has(ref), `Fajl ${ref} iz index.html nije keširan u sw.js ASSETS listi`);
}

const iconsJs = fs.readFileSync(path.join(ROOT, 'assets/js/icons.js'), 'utf8');
const iconKeys = new Set([...iconsJs.matchAll(/'([a-z0-9-]+)'\s*:/g)].map((m) => m[1]));
const htmlIcons = [...new Set([...indexHtml.matchAll(/data-icon="([^"]+)"/g)].map((m) => m[1]))];
for (const iconName of htmlIcons) {
  assert(iconKeys.has(iconName), `Ikona data-icon="${iconName}" iz index.html ne postoji u assets/js/icons.js`);
}
const gameJsPath = path.join(ROOT, 'assets/js/game.js');
if (fs.existsSync(gameJsPath)) {
  const gameJs = fs.readFileSync(gameJsPath, 'utf8');
  const gameIcons = [...new Set([...gameJs.matchAll(/iconSVG\(\s*'([^']+)'/g)].map((m) => m[1]))];
  for (const iconName of gameIcons) {
    assert(iconKeys.has(iconName), `Ikona iconSVG('${iconName}') iz game.js ne postoji u assets/js/icons.js`);
  }
}

console.log('5) Statička XSS regresiona provera i provera escapeXml u diagrams.js...');
const jsDir = path.join(ROOT, 'assets/js');
const jsFiles = fs.readdirSync(jsDir).filter((f) => f.endsWith('.js')).map((f) => path.join(jsDir, f));
const XSS_NAME_INNERHTML_RE = /\.innerHTML\s*[+]?=[\s\S]{0,160}\b(playerName|chaserName)\b/;
for (const file of jsFiles) {
  const src = fs.readFileSync(file, 'utf8');
  if (XSS_NAME_INNERHTML_RE.test(src)) {
    assert(false, `XSS REGRESIJA: ${path.basename(file)} koristi innerHTML sa playerName/chaserName!`);
  }
}
// Dinamički test escapeXml u diagrams.js
assert(typeof Diagrams.escapeXml === 'function', 'diagrams.js mora izvoziti escapeXml');
let mockHtml = '';
const mockContainer = {
  set innerHTML(v) { mockHtml = v; },
  get innerHTML() { return mockHtml; },
  classList: { add() {}, remove() {} }
};
Diagrams.renderDiagram(mockContainer, { type: 'venn', label: '<script>alert(1)</script>' });
assert(!mockHtml.includes('<script>'), 'XSS REGRESIJA: diagrams.js nije eskejpovao <script> tag u SVG!');
assert(mockHtml.includes('&lt;script&gt;'), 'diagrams.js treba da eskejpuje specijalne XML znakove');

console.log('6) JS sintaksna provera (`node --check`) za sve fajlove u assets/js/ i sw.js...');
const syntaxTargets = [...jsFiles, path.join(ROOT, 'sw.js')];
for (const target of syntaxTargets) {
  try {
    execFileSync(process.execPath, ['--check', target], { stdio: 'pipe' });
  } catch (err) {
    assert(false, `Sintaksna greška u ${path.relative(ROOT, target)}: ${err.stderr ? err.stderr.toString().trim() : err.message}`);
  }
}
console.log(`   Sintaksno provereno ${syntaxTargets.length} JS fajlova.`);

if (errors.length > 0) {
  console.error(`\n❌ QA PROVERA PALA (${errors.length} grešaka):`);
  errors.slice(0, 30).forEach((e) => console.error('  -', e));
  process.exit(1);
}

console.log('\n✅ SVE QA PROVERE SU USPEŠNO PROŠLE! (0 grešaka)');
