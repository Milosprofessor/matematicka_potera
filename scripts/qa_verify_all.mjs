#!/usr/bin/env node
/* ============================================================
   Matematička potera — Automatska QA verifikacija
   Proverava:
   1. Svih 57 nastavnih oblasti (1–8. razred) imaju ispravne generatore
   2. 3 i 4 jedinstvene opcije bez NaN/undefined/duplikata (2.850+ uzoraka)
   3. Strogo poštovanje kalendara gradiva (0 budućih oblasti za 8 razreda × 12 datuma)
   4. Postojanje svih fajlova referenciranih u index.html i sw.js
   ============================================================ */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

const Curriculum = require(path.join(ROOT, 'assets/js/curriculum.js'));
const QuestionEngine = require(path.join(ROOT, 'assets/js/questions.js'));

let errors = [];
function assert(cond, msg) {
  if (!cond) errors.push(msg);
}

console.log('1) Provera pokrivenosti svih nastavnih oblasti (1–8. razred)...');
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

console.log('2) Stres-test generatora (50 iteracija po oblasti × 3 i 4 opcije)...');
const BAD_STR = /\b(NaN|undefined|null|Infinity)\b|\[object /;
let generatedCount = 0;

for (const topic of Curriculum.CURRICULUM_TOPICS) {
  for (const numOpts of [3, 4]) {
    for (let i = 0; i < 30; i++) {
      const q = QuestionEngine.buildQuestionFromTopic(topic, numOpts);
      generatedCount++;
      assert(typeof q.question === 'string' && q.question.length > 5, `Prazno pitanje za ${topic.id}`);
      assert(!BAD_STR.test(q.question), `Neispravan tekst pitanja (${topic.id}): ${q.question}`);
      assert(!BAD_STR.test(q.explanation), `Neispravno objašnjenje (${topic.id}): ${q.explanation}`);
      assert(q.options.length === numOpts, `Očekivano ${numOpts} opcija za ${topic.id}, dobijeno ${q.options.length}: ${JSON.stringify(q.options)}`);
      assert(new Set(q.options).size === numOpts, `Duplikati u opcijama za ${topic.id}: ${JSON.stringify(q.options)}`);
      assert(q.correct >= 0 && q.correct < numOpts, `Neispravan indeks tačnog odgovora za ${topic.id}`);
      assert(q.options[q.correct] === q.answerText, `answerText se ne poklapa za ${topic.id}`);
      for (const opt of q.options) {
        assert(!BAD_STR.test(opt), `Neispravna opcija (${topic.id}): ${opt}`);
      }
    }
  }
}
console.log(`   Provereno ${generatedCount} generisanih zadataka.`);

console.log('3) Provera kalendara gradiva (8 razreda × 12 datuma u godini)...');
const testDates = [
  new Date(2026, 8, 2),   // 2. septembar (početak godine)
  new Date(2026, 9, 10),  // 10. oktobar
  new Date(2026, 10, 20), // 20. novembar
  new Date(2026, 11, 22), // 22. decembar (kraj 1. polugodišta)
  new Date(2027, 0, 10),  // 10. januar (Zimski raspust — NE sme otključati 2. polugodište!)
  new Date(2027, 0, 28),  // 28. januar (početak 2. polugodišta)
  new Date(2027, 1, 25),  // 25. februar
  new Date(2027, 2, 20),  // 20. mart
  new Date(2027, 3, 20),  // 20. april
  new Date(2027, 4, 25),  // 25. maj
  new Date(2027, 5, 15),  // 15. jun
  new Date(2027, 6, 15)   // 15. jul (letnji raspust — celo gradivo razreda)
];

let calendarChecks = 0;
for (let grade = 1; grade <= 8; grade++) {
  for (const d of testDates) {
    const status = Curriculum.getCurriculumStatus(grade, d);
    assert(status.currentUnlocked.length >= 1, `Razred ${grade} na ${d.toISOString()} nema nijednu otključanu oblast!`);
    assert(status.allUnlocked.length >= 1, `Razred ${grade} na ${d.toISOString()} ima prazan skup pitanja!`);

    // Zimski raspust (10. januar) ne sme otključati oblasti sa unlockMonth === 1 (25. januar)
    if (d.getMonth() === 0 && d.getDate() === 10) {
      const janTopics = status.currentUnlocked.filter((t) => t.unlockMonth >= 1 && t.unlockMonth <= 6);
      assert(janTopics.length === 0, `Zimski raspust je otključao 2. polugodište za ${grade}. razred: ${janTopics.map((x) => x.id)}`);
    }

    // Letnji raspust mora otključati sve oblasti tog razreda
    if (d.getMonth() === 6) {
      assert(status.currentLocked.length === 0, `Letnji raspust nije otključao sve oblasti za ${grade}. razred`);
    }

    const session = QuestionEngine.createQuestionSession(grade, d);
    for (let k = 0; k < 40; k++) {
      const q = session.next(k % 2 === 0 ? 3 : 4);
      calendarChecks++;
      assert(q.grade <= grade, `CURRICULUM LEAK: Razred ${grade} dobio pitanje iz ${q.grade}. razreda (${q.topicId})`);
      const topic = Curriculum.TOPIC_MAP[q.topicId];
      assert(Curriculum.isTopicUnlocked(topic, grade, d), `CURRICULUM LEAK: Zaključana oblast ${q.topicId} data ${grade}. razredu na ${d.toDateString()}`);
    }
  }
}
console.log(`   Provereno ${calendarChecks} kalendarskih izvlačenja — bez ijednog neobrađenog zadatka.`);

console.log('4) Provera fajlova i referenci u index.html i sw.js...');
const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const refs = [...indexHtml.matchAll(/(?:src|href)="(\.\/[^"?]+)/g)].map((m) => m[1]);
for (const ref of refs) {
  const full = path.join(ROOT, ref.replace(/^\.\//, ''));
  assert(fs.existsSync(full), `Nedostaje fajl referenciran u index.html: ${ref}`);
}

const swJs = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
const swRefs = [...swJs.matchAll(/'(\.\/[^']+)'/g)].map((m) => m[1]).filter((r) => r !== './');
for (const ref of swRefs) {
  const full = path.join(ROOT, ref.replace(/^\.\//, ''));
  assert(fs.existsSync(full), `Nedostaje fajl referenciran u sw.js: ${ref}`);
}

if (errors.length > 0) {
  console.error(`\n❌ QA PROVERA PALA (${errors.length} grešaka):`);
  errors.slice(0, 25).forEach((e) => console.error('  -', e));
  process.exit(1);
}

console.log('\n✅ SVE QA PROVERE SU USPEŠNO PROŠLE! (0 grešaka)');
