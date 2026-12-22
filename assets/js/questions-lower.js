/* ============================================================
   Matematička potera — Generatori zadataka za 1–4. razred
   Pokriva svih 28 nastavnih oblasti mlađih razreda osnovne škole.
   ============================================================ */
(function (root) {
  'use strict';

  const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  function srPlural(n, one, few, many) {
    const abs = Math.abs(n);
    const mod100 = abs % 100;
    const mod10 = abs % 10;
    if (mod100 >= 11 && mod100 <= 14) return many;
    if (mod10 === 1) return one;
    if (mod10 >= 2 && mod10 <= 4) return few;
    return many;
  }

  function fmtBig(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function gcd(a, b) {
    let x = Math.abs(a);
    let y = Math.abs(b);
    while (y !== 0) { const t = y; y = x % y; x = t; }
    return x || 1;
  }

  function numChoices(correct, deltas, minVal = 0, suffix = '') {
    const set = new Set([String(correct) + suffix]);
    const pool = [...deltas].sort(() => Math.random() - 0.5);
    for (const d of pool) {
      const v = correct + d;
      if (v >= minVal && v !== correct) set.add(String(v) + suffix);
      if (set.size >= 4) break;
    }
    let step = 1;
    while (set.size < 4) {
      const v = correct + step;
      if (v >= minVal) set.add(String(v) + suffix);
      if (set.size < 4 && correct - step >= minVal) set.add(String(correct - step) + suffix);
      step++;
    }
    return { answer: String(correct) + suffix, distractors: [...set].filter((x) => x !== String(correct) + suffix) };
  }

  function toRoman(num) {
    const table = [
      [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'],
      [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
      [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']
    ];
    let n = num;
    let out = '';
    for (const [val, sym] of table) {
      while (n >= val) { out += sym; n -= val; }
    }
    return out;
  }

  const LOWER_GENERATORS = {
    // ======================== 1. RAZRED ========================
    g1_oblici_polozaji: [
      () => {
        const items = [
          { q: 'Koji geometrijski oblik ima tačno 3 stranice i 3 temena?', a: 'Trougao', d: ['Kvadrat', 'Krug', 'Pravougaonik'], e: 'Trougao ima 3 stranice i 3 temena.' },
          { q: 'Koji geometrijski oblik nema nijedan ugao ni teme?', a: 'Krug', d: ['Kvadrat', 'Trougao', 'Pravougaonik'], e: 'Krug je oivičen kružnom linijom i nema uglove.' },
          { q: 'Koliko jednakih stranica ima kvadrat?', a: '4', d: ['3', '5', '2'], e: 'Kvadrat ima tačno 4 jednake stranice.' },
          { q: 'Koji broj dolazi odmah POSLE broja 7?', a: '8', d: ['6', '9', '5'], e: 'Sledbenik broja 7 je 8.' },
          { q: 'Koji broj je odmah PRE broja 9?', a: '8', d: ['7', '10', '6'], e: 'Prethodnik broja 9 je 8.' },
          { q: 'Koji je najveći od ponuđenih brojeva: 4, 9, 2, 7?', a: '9', d: ['7', '4', '2'], e: 'Među brojevima 4, 9, 2 i 7 najveći je 9.' }
        ];
        const it = pick(items);
        return { question: it.q, answer: it.a, distractors: it.d, explanation: it.e };
      },
      () => {
        const n = randInt(2, 9);
        const askNext = Math.random() < 0.5;
        const ans = askNext ? n + 1 : n - 1;
        const c = numChoices(ans, [-2, -1, 1, 2, 3], 0);
        return {
          question: askNext ? `Koji je sledbenik broja ${n}?` : `Koji je prethodnik broja ${n}?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: askNext ? `Sledbenik broja ${n} je za 1 veći: ${n} + 1 = ${ans}.` : `Prethodnik broja ${n} je za 1 manji: ${n} − 1 = ${ans}.`
        };
      }
    ],

    g1_brojevi_do_10: [
      () => {
        const a = randInt(1, 7);
        const b = randInt(1, 10 - a);
        const ans = a + b;
        const c = numChoices(ans, [-2, -1, 1, 2], 1);
        return {
          question: `Koliko je ${a} + ${b}?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `${a} + ${b} = ${ans}.`
        };
      },
      () => {
        const a = randInt(4, 10);
        const b = randInt(1, a - 1);
        const ans = a - b;
        const c = numChoices(ans, [-2, -1, 1, 2], 0);
        return {
          question: `Koliko je ${a} − ${b}?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `${a} − ${b} = ${ans}.`
        };
      },
      () => {
        const total = randInt(6, 10);
        const part = randInt(2, total - 2);
        const ans = total - part;
        const c = numChoices(ans, [-2, -1, 1, 2], 1);
        return {
          question: `U korpi je ${total} ${srPlural(total, 'jabuka', 'jabuke', 'jabuka')}. Ana je pojela ${part}. Koliko jabuka je ostalo?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `Od ${total} oduzimamo ${part}: ${total} − ${part} = ${ans}.`
        };
      }
    ],

    g1_brojevi_do_20: [
      () => {
        const a = randInt(11, 16);
        const b = randInt(1, 20 - a);
        const ans = a + b;
        const c = numChoices(ans, [-2, -1, 1, 2, 3], 10);
        return {
          question: `Izračunaj: ${a} + ${b} = ?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `Sabiramo jedinice i dodajemo deseticu: ${a} + ${b} = ${ans}.`
        };
      },
      () => {
        const a = randInt(14, 19);
        const b = randInt(1, a - 10);
        const ans = a - b;
        const c = numChoices(ans, [-2, -1, 1, 2], 10);
        return {
          question: `Izračunaj: ${a} − ${b} = ?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `${a} − ${b} = ${ans}.`
        };
      }
    ],

    g1_prelaz_desetice: [
      () => {
        const a = randInt(6, 9);
        const b = randInt(11 - a, 9);
        const ans = a + b;
        const c = numChoices(ans, [-2, -1, 1, 2], 10);
        return {
          question: `Koliko je ${a} + ${b}?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `Dopunimo do 10: ${a} + ${10 - a} = 10, pa dodamo preostalih ${b - (10 - a)} ⇒ ${ans}.`
        };
      },
      () => {
        const a = randInt(11, 18);
        const minB = a - 9;
        const b = randInt(minB, 9);
        const ans = a - b;
        const c = numChoices(ans, [-2, -1, 1, 2], 1);
        return {
          question: `Koliko je ${a} − ${b}?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `Prvo oduzmemo do 10 (${a} − ${a - 10} = 10), pa još ${b - (a - 10)} ⇒ ${ans}.`
        };
      }
    ],

    g1_brojevi_do_100: [
      () => {
        const d = randInt(2, 9);
        const j = randInt(1, 9);
        const ans = d * 10 + j;
        const c = numChoices(ans, [-10, 10, -1, 1, j * 10 + d - ans], 10);
        return {
          question: `Koji broj ima ${d} ${srPlural(d, 'deseticu', 'desetice', 'desetica')} i ${j} ${srPlural(j, 'jedinicu', 'jedinice', 'jedinica')}?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `${d} · 10 + ${j} = ${ans}.`
        };
      },
      () => {
        const a = randInt(2, 6) * 10;
        const b = randInt(1, 3) * 10;
        const ans = a + b;
        const c = numChoices(ans, [-10, 10, 20, -20], 10);
        return {
          question: `Koliko je ${a} + ${b}?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `Sabiramo desetice: ${a / 10}D + ${b / 10}D = ${ans / 10}D = ${ans}.`
        };
      }
    ],

    g1_sab_oduz_100: [
      () => {
        const d1 = randInt(2, 6);
        const j1 = randInt(1, 5);
        const d2 = randInt(1, 9 - d1);
        const j2 = randInt(1, 9 - j1);
        const a = d1 * 10 + j1;
        const b = d2 * 10 + j2;
        const ans = a + b;
        const c = numChoices(ans, [-10, 10, -1, 1, 2], 10);
        return {
          question: `Izračunaj: ${a} + ${b} = ?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `Desetice sa deseticama (${d1 * 10} + ${d2 * 10} = ${(d1 + d2) * 10}) i jedinice (${j1} + ${j2} = ${j1 + j2}) ⇒ ${ans}.`
        };
      },
      () => {
        const d1 = randInt(4, 9);
        const j1 = randInt(4, 9);
        const d2 = randInt(1, d1 - 1);
        const j2 = randInt(1, j1 - 1);
        const a = d1 * 10 + j1;
        const b = d2 * 10 + j2;
        const ans = a - b;
        const c = numChoices(ans, [-10, 10, -1, 1, 2], 1);
        return {
          question: `Izračunaj: ${a} − ${b} = ?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `${a} − ${b} = ${ans}.`
        };
      }
    ],

    g1_merenje_novac: [
      () => {
        const items = [
          { q: 'Koliko dana ima jedna sedmica (nedelja)?', a: '7', d: ['5', '6', '10'], e: 'Jedna sedmica ima 7 dana.' },
          { q: 'Koliko meseci ima jedna godina?', a: '12', d: ['10', '7', '24'], e: 'Godina ima 12 meseci.' },
          { q: 'Koliko centimetara ima 1 decimetar (1 dm)?', a: '10 cm', d: ['100 cm', '5 cm', '20 cm'], e: '1 dm = 10 cm.' },
          { q: 'Koliko dinara imaš ako imaš dve novčanice od po 20 dinara i jednu od 10 dinara?', a: '50 din.', d: ['40 din.', '60 din.', '30 din.'], e: '20 + 20 + 10 = 50 dinara.' }
        ];
        const it = pick(items);
        return { question: it.q, answer: it.a, distractors: it.d, explanation: it.e };
      },
      () => {
        const price = randInt(2, 7) * 10;
        const paid = 100;
        const ans = paid - price;
        const c = numChoices(ans, [-10, 10, -20, 20], 10, ' din.');
        return {
          question: `Sveska košta ${price} dinara. Ako platiš novčanicom od 100 dinara, koliki je kusur?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `100 − ${price} = ${ans} dinara.`
        };
      }
    ],

    // ======================== 2. RAZRED ========================
    g2_ponavljanje_100: [
      () => {
        const a = randInt(21, 64);
        const b = randInt(11, 35);
        const ans = a + b;
        const c = numChoices(ans, [-10, 10, -1, 1, 2], 10);
        return {
          question: `Koliko je ${a} + ${b}?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `${a} + ${b} = ${ans}.`
        };
      },
      () => {
        const a = randInt(55, 98);
        const b = randInt(12, 43);
        const ans = a - b;
        const c = numChoices(ans, [-10, 10, -1, 1, -2], 1);
        return {
          question: `Koliko je ${a} − ${b}?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `${a} − ${b} = ${ans}.`
        };
      }
    ],

    g2_sab_oduz_prelaz_100: [
      () => {
        const d1 = randInt(2, 5);
        const j1 = randInt(6, 9);
        const d2 = randInt(1, 3);
        const j2 = randInt(11 - j1, 9);
        const a = d1 * 10 + j1;
        const b = d2 * 10 + j2;
        const ans = a + b;
        const c = numChoices(ans, [-10, 10, -1, 1], 10);
        return {
          question: `Izračunaj sa prelazom desetice: ${a} + ${b} = ?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `${a} + ${d2 * 10} = ${a + d2 * 10}, pa + ${j2} = ${ans}.`
        };
      },
      () => {
        const d1 = randInt(5, 9);
        const j1 = randInt(1, 5);
        const d2 = randInt(1, d1 - 2);
        const j2 = randInt(j1 + 1, 9);
        const a = d1 * 10 + j1;
        const b = d2 * 10 + j2;
        const ans = a - b;
        const c = numChoices(ans, [-10, 10, -1, 1], 1);
        return {
          question: `Izračunaj: ${a} − ${b} = ?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `${a} − ${d2 * 10} = ${a - d2 * 10}, pa − ${j2} = ${ans}.`
        };
      }
    ],

    g2_mnozenje_uvod: [
      () => {
        const a = pick([2, 3, 4, 5, 10]);
        const b = randInt(2, 9);
        const ans = a * b;
        const c = numChoices(ans, [-a, a, -2, 2, 5], 2);
        return {
          question: `Koliko je ${a} · ${b}?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `${a} · ${b} = ${ans}.`
        };
      },
      () => {
        const boxes = randInt(3, 8);
        const perBox = pick([2, 3, 4, 5]);
        const ans = boxes * perBox;
        const c = numChoices(ans, [-perBox, perBox, -1, 2], 2);
        return {
          question: `U jednoj kutiji ima ${perBox} ${srPlural(perBox, 'bojica', 'bojice', 'bojica')}. Koliko bojica ima u ${boxes} ${srPlural(boxes, 'takvoj kutiji', 'takve kutije', 'takvih kutija')}?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `Množimo broj kutija brojem bojica: ${boxes} · ${perBox} = ${ans}.`
        };
      }
    ],

    g2_mnozenje_celo: [
      () => {
        const a = pick([6, 7, 8, 9]);
        const b = randInt(3, 9);
        const ans = a * b;
        const c = numChoices(ans, [-a, a, -b, b, 2], 6);
        return {
          question: `Koliko je ${a} · ${b}?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `Iz tablice množenja: ${a} · ${b} = ${ans}.`
        };
      },
      () => {
        const a = pick([6, 7, 8, 9]);
        const b = randInt(3, 8);
        const extra = randInt(2, 10);
        const ans = a * b + extra;
        const c = numChoices(ans, [-a, a, -2, 3], 10);
        return {
          question: `Izračunaj vrednost izraza: ${a} · ${b} + ${extra}.`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `Prvo množimo ${a} · ${b} = ${a * b}, pa sabiramo ${a * b} + ${extra} = ${ans}.`
        };
      }
    ],

    g2_deljenje: [
      () => {
        const b = randInt(2, 9);
        const q = randInt(2, 9);
        const a = b * q;
        const c = numChoices(q, [-2, -1, 1, 2], 1);
        return {
          question: `Koliko je ${a} : ${b}?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `${a} : ${b} = ${q}, jer je ${q} · ${b} = ${a}.`
        };
      },
      () => {
        const b = randInt(2, 8);
        const q = randInt(3, 9);
        const a = b * q;
        const add = randInt(4, 15);
        const ans = add + q;
        const c = numChoices(ans, [-2, -1, 1, 2, 4], 2);
        return {
          question: `Izračunaj pazeći na redosled operacija: ${add} + ${a} : ${b}.`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `Prvo delimo ${a} : ${b} = ${q}, a zatim sabiramo ${add} + ${q} = ${ans}.`
        };
      }
    ],

    g2_jednacine_2: [
      () => {
        const x = randInt(12, 48);
        const b = randInt(15, 45);
        const sum = x + b;
        const c = numChoices(x, [-10, 10, -2, 2], 1);
        return {
          question: `Odredi nepoznati sabirak x ako je: x + ${b} = ${sum}.`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `x = ${sum} − ${b} = ${x}.`
        };
      },
      () => {
        const x = randInt(3, 9);
        const b = randInt(3, 9);
        const prod = x * b;
        const c = numChoices(x, [-2, -1, 1, 2], 1);
        return {
          question: `Odredi nepoznati činilac x ako je: x · ${b} = ${prod}.`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `x = ${prod} : ${b} = ${x}.`
        };
      }
    ],

    g2_geometrija_mere_2: [
      () => {
        const m = randInt(2, 9);
        const ans = m * 100;
        const c = numChoices(ans, [-100, 100, -90, 50], 10, ' cm');
        return {
          question: `Koliko centimetara ima ${m} m?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `Pošto je 1 m = 100 cm, onda je ${m} m = ${ans} cm.`
        };
      },
      () => {
        const items = [
          { q: 'Koliko minuta ima 1 sat (1 h)?', a: '60 min', d: ['100 min', '30 min', '24 min'], e: 'Jedan sat ima 60 minuta.' },
          { q: 'Koliko krajnjih tačaka ima duž?', a: '2', d: ['0', '1', 'Beskonačno'], e: 'Duž je deo prave ograničen sa dve krajnje tačke.' },
          { q: 'Koliko krajnjih tačaka ima prava linija?', a: 'Nijednu (0)', d: ['1', '2', '4'], e: 'Prava je neograničena sa obe strane i nema krajnje tačke.' },
          { q: 'Koliko decimetara ima 1 metar?', a: '10 dm', d: ['100 dm', '5 dm', '20 dm'], e: '1 m = 10 dm.' }
        ];
        const it = pick(items);
        return { question: it.q, answer: it.a, distractors: it.d, explanation: it.e };
      }
    ],

    // ======================== 3. RAZRED ========================
    g3_brojevi_do_1000: [
      () => {
        const s = randInt(2, 9);
        const d = randInt(1, 9);
        const j = randInt(1, 9);
        const ans = s * 100 + d * 10 + j;
        const c = numChoices(ans, [-100, 100, -10, 10], 100);
        return {
          question: `Koji broj ima ${s} ${srPlural(s, 'stotinu', 'stotine', 'stotina')}, ${d} ${srPlural(d, 'deseticu', 'desetice', 'desetica')} i ${j} ${srPlural(j, 'jedinicu', 'jedinice', 'jedinica')}?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `${s} · 100 + ${d} · 10 + ${j} = ${ans}.`
        };
      },
      () => {
        const n = randInt(12, 89) * 10;
        const ans = n - 1;
        const c = numChoices(ans, [1, 2, -10, -2], 100);
        return {
          question: `Koji je prethodnik broja ${n}?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `Prethodnik je za 1 manji: ${n} − 1 = ${ans}.`
        };
      }
    ],

    g3_sab_oduz_1000: [
      () => {
        const a = randInt(140, 560);
        const b = randInt(120, 390);
        const ans = a + b;
        const c = numChoices(ans, [-100, 100, -10, 10, 20], 100);
        return {
          question: `Izračunaj: ${a} + ${b} = ?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `${a} + ${b} = ${ans}.`
        };
      },
      () => {
        const a = randInt(450, 950);
        const b = randInt(120, 380);
        const ans = a - b;
        const c = numChoices(ans, [-100, 100, -10, 10], 10);
        return {
          question: `Izračunaj: ${a} − ${b} = ?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `${a} − ${b} = ${ans}.`
        };
      }
    ],

    g3_rimski_uglovi: [
      () => {
        const val = pick([14, 19, 24, 29, 34, 42, 49, 58, 64, 75, 89, 94]);
        const rom = toRoman(val);
        const c = numChoices(val, [-10, 10, -1, 1, 2, -5], 5);
        return {
          question: `Koji arapski broj je zapisan rimskim ciframa ${rom}?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `Rimski zapis ${rom} odgovara broju ${val}.`
        };
      },
      () => {
        const items = [
          { q: 'Kako se zove ugao koji je manji od pravog ugla (90°)?', a: 'Oštar ugao', d: ['Tup ugao', 'Opružen ugao', 'Pun ugao'], e: 'Oštar ugao je veći od 0° i manji od 90°.' },
          { q: 'Kako se zove ugao koji je veći od pravog (90°), a manji od opruženog (180°)?', a: 'Tup ugao', d: ['Oštar ugao', 'Prav ugao', 'Pun ugao'], e: 'Tup ugao ima meru između 90° i 180°.' },
          { q: 'Koliko iznosi prečnik kruga čiji je poluprečnik r = 7 cm?', a: '14 cm', d: ['7 cm', '21 cm', '3,5 cm'], e: 'Prečnik je dvostruko veći od poluprečnika: d = 2 · 7 = 14 cm.', diagram: { type: 'circle', r: 7 } }
        ];
        const it = pick(items);
        return { question: it.q, answer: it.a, distractors: it.d, explanation: it.e, diagram: it.diagram };
      }
    ],

    g3_mnozenje_deljenje_1000: [
      () => {
        const a = randInt(14, 85);
        const b = randInt(3, 8);
        const ans = a * b;
        const c = numChoices(ans, [-b, b, -10, 10], 20);
        const tens = Math.floor(a / 10) * 10;
        const ones = a % 10;
        return {
          question: `Koliko je ${a} · ${b}?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: ones === 0
            ? `${a} · ${b} = ${ans}.`
            : `${tens} · ${b} + ${ones} · ${b} = ${tens * b} + ${ones * b} = ${ans}.`
        };
      },
      () => {
        const b = randInt(3, 8);
        const q = randInt(12, 45);
        const a = b * q;
        const c = numChoices(q, [-2, -1, 1, 2, 10], 5);
        return {
          question: `Koliko je ${a} : ${b}?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `${a} : ${b} = ${q}, jer je ${q} · ${b} = ${a}.`
        };
      }
    ],

    g3_razlomci_uvod_3: [
      () => {
        const den = pick([2, 3, 4, 5, 10]);
        const namesNom = { 2: 'polovina', 3: 'trećina', 4: 'četvrtina', 5: 'petina', 10: 'desetina' };
        const namesAcc = { 2: 'polovinu', 3: 'trećinu', 4: 'četvrtinu', 5: 'petinu', 10: 'desetinu' };
        const q = randInt(4, 18);
        const total = den * q;
        const c = numChoices(q, [-2, -1, 1, 2, 4], 1);
        return {
          question: `Koliko iznosi jedna ${namesNom[den]} (1/${den}) broja ${total}?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `Jednu ${namesAcc[den]} dobijamo deljenjem sa ${den}: ${total} : ${den} = ${q}.`
        };
      },
      () => {
        const den = pick([4, 5, 6, 8]);
        const num = randInt(2, den - 1);
        const unit = randInt(3, 9);
        const total = den * unit;
        const ans = num * unit;
        const c = numChoices(ans, [-unit, unit, -2, 2], 1);
        return {
          question: `Koliko je ${num}/${den} od ${total}?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `${total} : ${den} = ${unit}, pa ${unit} · ${num} = ${ans}.`
        };
      }
    ],

    g3_jednacine_3: [
      () => {
        const x = randInt(18, 95);
        const b = randInt(25, 85);
        const a = x + b;
        const c = numChoices(x, [-10, 10, -2, 2], 5);
        return {
          question: `Reši jednačinu: ${a} − x = ${b}.`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `Nepoznati umanjilac dobijamo oduzimanjem: x = ${a} − ${b} = ${x}.`
        };
      },
      () => {
        const b = randInt(3, 9);
        const q = randInt(11, 24);
        const x = b * q;
        const c = numChoices(x, [-b, b, -10, 10], 10);
        return {
          question: `Reši jednačinu: x : ${b} = ${q}.`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `Nepoznati deljenik je proizvod količnika i delioca: x = ${q} · ${b} = ${x}.`
        };
      }
    ],

    g3_mere_vreme_3: [
      () => {
        const kg = randInt(2, 7);
        const g = pick([200, 250, 500, 750]);
        const ans = kg * 1000 + g;
        const c = numChoices(ans, [-100, 100, -500, 500], 500, ' g');
        return {
          question: `Izrazi u gramima: ${kg} kg i ${g} g.`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `1 kg = 1000 g, pa je ${kg} kg ${g} g = ${kg * 1000} + ${g} = ${ans} g.`
        };
      },
      () => {
        const h = randInt(2, 5);
        const m = pick([15, 20, 30, 45]);
        const ans = h * 60 + m;
        const c = numChoices(ans, [-30, 30, -10, 60], 60, ' min');
        return {
          question: `Koliko minuta traje film od ${h} h i ${m} min?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `${h} · 60 + ${m} = ${h * 60} + ${m} = ${ans} min.`
        };
      }
    ],

    // ======================== 4. RAZRED ========================
    g4_veliki_brojevi: [
      () => {
        const h = randInt(2, 8);
        const s = randInt(1, 9);
        const j = randInt(1, 9);
        const ans = h * 1000 + s * 100 + j;
        const c = numChoices(ans, [10, -10, 100, -100, 1000], 1000);
        return {
          question: `Koji broj ima ${h} ${srPlural(h, 'hiljadu', 'hiljade', 'hiljada')}, ${s} ${srPlural(s, 'stotinu', 'stotine', 'stotina')} i ${j} ${srPlural(j, 'jedinicu', 'jedinice', 'jedinica')}?`,
          answer: fmtBig(ans),
          distractors: c.distractors.map((v) => fmtBig(Number(v))),
          explanation: `${h} · 1.000 + ${s} · 100 + ${j} = ${fmtBig(ans)}.`
        };
      },
      () => {
        const k = randInt(3, 9) * 10000;
        const ans = k - 1;
        const c = numChoices(ans, [2, -9, -99, -999], 1000);
        return {
          question: `Koji je neposredni prethodnik broja ${fmtBig(k)}?`,
          answer: fmtBig(ans),
          distractors: c.distractors.map((v) => fmtBig(Number(v))),
          explanation: `${fmtBig(k)} − 1 = ${fmtBig(ans)}.`
        };
      }
    ],

    g4_sab_oduz_veliki: [
      () => {
        const a = randInt(1250, 4800);
        const b = randInt(1150, 3900);
        const ans = a + b;
        const c = numChoices(ans, [-100, 100, -10, 10], 1000);
        return {
          question: `Izračunaj: ${a} + ${b} = ?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `${a} + ${b} = ${ans}.`
        };
      },
      () => {
        const a = randInt(4500, 9200);
        const b = randInt(1300, 3800);
        const ans = a - b;
        const c = numChoices(ans, [-100, 100, -10, 10], 100);
        return {
          question: `Izračunaj: ${a} − ${b} = ?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `${a} − ${b} = ${ans}.`
        };
      }
    ],

    g4_mnozenje_deljenje_dvocif: [
      () => {
        const a = randInt(14, 48);
        const b = randInt(11, 25);
        const ans = a * b;
        const c = numChoices(ans, [-a, a, -10, 10, 20], 50);
        return {
          question: `Koliko iznosi proizvod ${a} · ${b}?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `${a} · ${b} = ${ans}.`
        };
      },
      () => {
        const b = randInt(12, 24);
        const q = randInt(6, 25);
        const a = b * q;
        const c = numChoices(q, [-2, -1, 1, 2, 3], 2);
        return {
          question: `Koliko je ${a} : ${b}?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `${a} : ${b} = ${q}, jer je ${q} · ${b} = ${a}.`
        };
      }
    ],

    g4_izrazi_jednacine_4: [
      () => {
        const a = randInt(12, 30);
        const b = randInt(4, 9);
        const cVal = randInt(3, 8);
        const ans = (a + b) * cVal;
        const c = numChoices(ans, [a + b * cVal - ans, -cVal, cVal, 10], 10);
        return {
          question: `Izračunaj vrednost izraza: (${a} + ${b}) · ${cVal}.`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `Prvo računamo zagradu: ${a} + ${b} = ${a + b}, zatim (${a + b}) · ${cVal} = ${ans}.`
        };
      },
      () => {
        const k = randInt(3, 8);
        const x = randInt(5, 16);
        const add = randInt(4, 20);
        const right = k * x + add;
        const c = numChoices(x, [-2, -1, 1, 2, 3], 1);
        return {
          question: `Reši jednačinu: ${k} · x + ${add} = ${right}.`,
          answer: `x = ${c.answer}`,
          distractors: c.distractors.map((v) => `x = ${v}`),
          explanation: `${k} · x = ${right} − ${add} = ${k * x} ⇒ x = ${k * x} : ${k} = ${x}.`
        };
      }
    ],

    g4_pravougaonik_kvadrat: [
      () => {
        const a = randInt(5, 16);
        const b = randInt(3, 12);
        const askArea = Math.random() < 0.5;
        const ans = askArea ? a * b : 2 * (a + b);
        const unit = askArea ? ' cm²' : ' cm';
        const c = numChoices(ans, [-4, 4, -2, 2, a + b - ans], 4, unit);
        return {
          question: askArea
            ? `Izračunaj površinu pravougaonika čije su stranice a = ${a} cm i b = ${b} cm.`
            : `Izračunaj obim pravougaonika čije su stranice a = ${a} cm i b = ${b} cm.`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: askArea
            ? `P = a · b = ${a} · ${b} = ${ans} cm².`
            : `O = 2 · (a + b) = 2 · (${a} + ${b}) = 2 · ${a + b} = ${ans} cm.`,
          diagram: { type: 'rect', a, b }
        };
      },
      () => {
        const a = randInt(4, 15);
        const askArea = Math.random() < 0.5;
        const ans = askArea ? a * a : 4 * a;
        const unit = askArea ? ' cm²' : ' cm';
        const other = askArea ? 4 * a : a * a;
        const c = numChoices(ans, [other - ans, -4, 4, a, -a], 4, unit);
        return {
          question: askArea
            ? `Kolika je površina kvadrata stranice a = ${a} cm?`
            : `Koliki je obim kvadrata stranice a = ${a} cm?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: askArea ? `P = a · a = ${a} · ${a} = ${ans} cm².` : `O = 4 · a = 4 · ${a} = ${ans} cm.`,
          diagram: { type: 'square', a }
        };
      }
    ],

    g4_kvadar_kocka: [
      () => {
        const a = randInt(2, 6);
        const askVol = Math.random() < 0.5;
        const ans = askVol ? a * a * a : 6 * a * a;
        const unit = askVol ? ' cm³' : ' cm²';
        const c = numChoices(ans, [12 * a - ans, a * a - ans, -6, 6, 12], 4, unit);
        return {
          question: askVol
            ? `Kolika je zapremina kocke čija je ivica a = ${a} cm?`
            : `Kolika je površina kocke čija je ivica a = ${a} cm?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: askVol
            ? `V = a · a · a = ${a} · ${a} · ${a} = ${ans} cm³.`
            : `P = 6 · a · a = 6 · ${a * a} = ${ans} cm².`,
          diagram: { type: 'cube', a }
        };
      },
      () => {
        const a = randInt(2, 6);
        const b = randInt(2, 5);
        const h = randInt(2, 5);
        const ans = a * b * h;
        const c = numChoices(ans, [-a * b, a * b, -4, 4, a + b + h - ans], 4, ' cm³');
        return {
          question: `Izračunaj zapreminu kvadra dimenzija a = ${a} cm, b = ${b} cm i c = ${h} cm.`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `V = a · b · c = ${a} · ${b} · ${h} = ${ans} cm³.`
        };
      }
    ],

    g4_razlomci_4: [
      () => {
        const den = pick([5, 7, 8, 9, 10, 12]);
        const n1 = randInt(1, Math.floor(den / 2));
        const n2 = randInt(1, den - n1 - 1);
        const ansNum = n1 + n2;
        const ans = `${ansNum}/${den}`;
        const canon = (n, d) => {
          const g = gcd(n, d);
          return `${n / g}/${d / g}`;
        };
        const usedVals = new Set([canon(ansNum, den)]);
        const distractors = [];
        const candidates = [
          [ansNum + 1, den],
          [ansNum - 1, den],
          [ansNum, den * 2],
          [ansNum + 2, den],
          [ansNum + 3, den]
        ];
        for (const [cn, cd] of candidates) {
          if (cn < 1) continue;
          const key = canon(cn, cd);
          if (!usedVals.has(key)) {
            usedVals.add(key);
            distractors.push(`${cn}/${cd}`);
          }
          if (distractors.length >= 3) break;
        }
        return {
          question: `Izračunaj zbir razlomaka: ${n1}/${den} + ${n2}/${den}.`,
          answer: ans,
          distractors,
          explanation: `Kod istih imenilaca sabiramo samo brojioce: (${n1} + ${n2})/${den} = ${ansNum}/${den}.`
        };
      },
      () => {
        const den = pick([5, 6, 7, 8, 9]);
        const whole = randInt(1, 4);
        const rem = randInt(1, den - 1);
        const imp = whole * den + rem;
        const ans = `${imp}/${den}`;
        const canon = (n, d) => {
          const g = gcd(n, d);
          return `${n / g}/${d / g}`;
        };
        const usedVals = new Set([canon(imp, den)]);
        const distractors = [];
        const candidates = [
          [imp + 1, den],
          [imp - 1, den],
          [whole + rem, den],
          [whole * den, den],
          [imp + 2, den]
        ];
        for (const [cn, cd] of candidates) {
          if (cn < 1) continue;
          const key = canon(cn, cd);
          if (!usedVals.has(key)) {
            usedVals.add(key);
            distractors.push(`${cn}/${cd}`);
          }
          if (distractors.length >= 3) break;
        }
        return {
          question: `Pretvori mešoviti broj ${whole} ${rem}/${den} u nepravi razlomak.`,
          answer: ans,
          distractors,
          explanation: `Brojilac je ${whole} · ${den} + ${rem} = ${imp}, pa je razlomak ${imp}/${den}.`
        };
      }
    ]
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = LOWER_GENERATORS;
  } else {
    root.LOWER_GENERATORS = LOWER_GENERATORS;
  }
})(typeof window !== 'undefined' ? window : globalThis);
