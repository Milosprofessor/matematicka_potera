/* ============================================================
   Matematička potera — Generatori zadataka za 5–8. razred
   Pokriva svih 29 nastavnih oblasti starijih razreda osnovne škole.
   ============================================================ */
(function (root) {
  'use strict';

  const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  function gcd(a, b) {
    let x = Math.abs(a);
    let y = Math.abs(b);
    while (y !== 0) { const t = y; y = x % y; x = t; }
    return x || 1;
  }

  function lcm(a, b) {
    return Math.abs(a * b) / gcd(a, b);
  }

  function fmtNum(n) {
    return n < 0 ? `−${Math.abs(n)}` : String(n);
  }

  function fmtDec(n, places = 2) {
    const s = Number(n.toFixed(places)).toString().replace('.', ',');
    return s.startsWith('-') ? `−${s.slice(1)}` : s;
  }

  function numChoices(correct, deltas, minVal = -Infinity, suffix = '') {
    const fmt = (v) => fmtNum(v) + suffix;
    const ansStr = fmt(correct);
    const set = new Set([ansStr]);
    const pool = [...deltas].sort(() => Math.random() - 0.5);
    for (const d of pool) {
      const v = correct + d;
      if (v >= minVal && v !== correct) set.add(fmt(v));
      if (set.size >= 4) break;
    }
    let step = 1;
    while (set.size < 4) {
      if (correct + step >= minVal) set.add(fmt(correct + step));
      if (set.size < 4 && correct - step >= minVal) set.add(fmt(correct - step));
      step++;
    }
    return { answer: ansStr, distractors: [...set].filter((x) => x !== ansStr) };
  }

  function fracStr(num, den) {
    if (den < 0) { num = -num; den = -den; }
    const g = gcd(num, den);
    const n = num / g;
    const d = den / g;
    if (d === 1) return fmtNum(n);
    return n < 0 ? `−${Math.abs(n)}/${d}` : `${n}/${d}`;
  }

  const UPPER_GENERATORS = {
    // ======================== 5. RAZRED ========================
    g5_skupovi: [
      () => {
        const a = [1, 2, 3, 4, 5];
        const shift = randInt(3, 4);
        const b = [shift, shift + 1, shift + 2, shift + 3];
        const inter = a.filter((x) => b.includes(x));
        const union = [...new Set([...a, ...b])].sort((x, y) => x - y);
        const diff = a.filter((x) => !b.includes(x));
        const bMinusA = b.filter((x) => !a.includes(x));
        const mode = pick(['inter', 'diff', 'union']);
        const fmtSet = (arr) => `{${arr.join(', ')}}`;
        if (mode === 'inter') {
          const ans = fmtSet(inter);
          const dSet = new Set([fmtSet(diff), fmtSet(bMinusA), fmtSet(union), fmtSet([shift - 1, ...inter])]);
          dSet.delete(ans);
          return {
            question: `Dati su skupovi A = ${fmtSet(a)} i B = ${fmtSet(b)}. Odredi presek A ∩ B.`,
            answer: ans,
            distractors: [...dSet].slice(0, 3),
            explanation: `Presek A ∩ B sadrži elemente koji pripadaju i skupu A i skupu B: ${ans}.`,
            diagram: { type: 'venn', label: 'A ∩ B' }
          };
        }
        if (mode === 'diff') {
          const ans = fmtSet(diff);
          const dSet = new Set([fmtSet(inter), fmtSet(bMinusA), fmtSet(union), fmtSet(a)]);
          dSet.delete(ans);
          return {
            question: `Dati su skupovi A = ${fmtSet(a)} i B = ${fmtSet(b)}. Odredi razliku A \\ B.`,
            answer: ans,
            distractors: [...dSet].slice(0, 3),
            explanation: `Razlika A \\ B sadrži elemente iz A koji nisu u B: ${ans}.`
          };
        }
        const c = numChoices(union.length, [a.length + b.length - union.length, inter.length - union.length, -1, 1, 2], 1);
        return {
          question: `Koliko elemenata ima unija A ∪ B za A = ${fmtSet(a)} i B = ${fmtSet(b)}?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `A ∪ B = ${fmtSet(union)}, što ima ukupno ${union.length} elemenata.`
        };
      }
    ],

    g5_geometrija_uvod: [
      () => {
        const items = [
          { q: 'Koliko se najviše pravih može povući kroz dve različite tačke?', a: 'Tačno 1', d: ['2', 'Beskonačno mnogo', 'Nijedna'], e: 'Kroz dve različite tačke prolazi jedna i samo jedna prava.' },
          { q: 'Kako se zove duž koja spaja dve tačke kružnice i prolazi kroz njen centar?', a: 'Prečnik', d: ['Poluprečnik', 'Tangenta', 'Luk'], e: 'Tetiva koja prolazi kroz centar kružnice zove se prečnik.' },
          { q: 'Ako je prečnik kruga d = 18 cm, koliki je njegov poluprečnik r?', a: '9 cm', d: ['36 cm', '6 cm', '12 cm'], e: 'r = d : 2 = 18 : 2 = 9 cm.', diagram: { type: 'circle', r: 9 } },
          { q: 'Kako se nazivaju dve prave u istoj ravni koje nemaju zajedničkih tačaka?', a: 'Paralelne prave', d: ['Normalne prave', 'Mimoilazne prave', 'Poluprave'], e: 'Prave u istoj ravni koje se ne seku su paralelne.' }
        ];
        const it = pick(items);
        return { question: it.q, answer: it.a, distractors: it.d, explanation: it.e, diagram: it.diagram };
      },
      () => {
        const r = randInt(4, 14);
        const ans = 2 * r;
        const c = numChoices(ans, [-2, 2, r - ans, 4], 2, ' cm');
        return {
          question: `Poluprečnik kružnice je r = ${r} cm. Koliki je njen prečnik?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `Prečnik je d = 2 · r = 2 · ${r} = ${ans} cm.`,
          diagram: { type: 'circle', r }
        };
      }
    ],

    g5_deljivost: [
      () => {
        const pairs = [[12, 18], [16, 24], [18, 30], [20, 28], [24, 36], [15, 25], [14, 21], [27, 36]];
        const [a, b] = pick(pairs);
        const askNzd = Math.random() < 0.5;
        const ans = askNzd ? gcd(a, b) : lcm(a, b);
        const c = numChoices(ans, askNzd ? [-2, 2, 3, -1, 6] : [-6, 6, 12, -12, a * b - ans], 2);
        return {
          question: askNzd ? `Odredi NZD(${a}, ${b}).` : `Odredi NZS(${a}, ${b}).`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: askNzd
            ? `Najveći zajednički delilac brojeva ${a} i ${b} je ${ans}.`
            : `Najmanji zajednički sadržalac brojeva ${a} i ${b} je ${ans}.`
        };
      },
      () => {
        const primes = [11, 13, 17, 19, 23, 29, 31, 37, 41, 43];
        const comps = [15, 21, 25, 27, 33, 35, 39, 45, 49, 51];
        const ans = pick(primes);
        const ds = comps.sort(() => Math.random() - 0.5).slice(0, 3).map(String);
        return {
          question: 'Koji od ponuđenih brojeva je PROST broj?',
          answer: String(ans),
          distractors: ds,
          explanation: `Broj ${ans} ima tačno dva delioca: 1 i samog sebe, pa je prost.`
        };
      },
      () => {
        const base = randInt(12, 48) * 9;
        const d1 = base + 1;
        const d2 = base + 2;
        const d3 = base + 4;
        return {
          question: 'Koji od sledećih brojeva je deljiv sa 9?',
          answer: String(base),
          distractors: [String(d1), String(d2), String(d3)],
          explanation: `Broj je deljiv sa 9 ako mu je zbir cifara deljiv sa 9 — to važi za ${base}.`
        };
      }
    ],

    g5_uglovi: [
      () => {
        const a = randInt(25, 145);
        const ans = 180 - a;
        const c = numChoices(ans, [-10, 10, 90 - a - ans, 15, -15], 5, '°');
        return {
          question: `Koliki je suplementan ugao uglu od ${a}°?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `Suplementni uglovi daju zbir 180°, pa je 180° − ${a}° = ${ans}°.`,
          diagram: { type: 'angle_sup', alpha: a }
        };
      },
      () => {
        const a = randInt(15, 75);
        const ans = 90 - a;
        const c = numChoices(ans, [-10, 10, 180 - a - ans, 5, -5], 5, '°');
        return {
          question: `Koliki je komplementan ugao uglu od ${a}°?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `Komplementni uglovi daju zbir 90°, pa je 90° − ${a}° = ${ans}°.`,
          diagram: { type: 'angle_comp', alpha: a }
        };
      }
    ],

    g5_razlomci_uvod: [
      () => {
        const pairs = [[1, 2, '0,5'], [1, 4, '0,25'], [3, 4, '0,75'], [1, 5, '0,2'], [2, 5, '0,4'], [3, 5, '0,6'], [4, 5, '0,8'], [1, 8, '0,125'], [3, 10, '0,3'], [7, 20, '0,35']];
        const [n, d, dec] = pick(pairs);
        const pool = pairs.map((p) => p[2]).filter((x) => x !== dec).sort(() => Math.random() - 0.5).slice(0, 3);
        return {
          question: `Kako se razlomak ${n}/${d} zapisuje u decimalnom obliku?`,
          answer: dec,
          distractors: pool,
          explanation: `Podelimo brojilac sa imeniocem: ${n} : ${d} = ${dec}.`
        };
      },
      () => {
        const k = randInt(2, 6);
        const [n, d] = pick([[1, 2], [2, 3], [3, 4], [2, 5], [3, 5], [4, 7], [5, 6]]);
        const ans = `${n}/${d}`;
        const ds = [`${n + 1}/${d}`, `${n}/${d + 1}`, `${n * 2}/${d + 2}`].filter((x) => x !== ans);
        return {
          question: `Skrati razlomak ${n * k}/${d * k} do neskrativog oblika.`,
          answer: ans,
          distractors: ds,
          explanation: `Podelimo i brojilac i imenilac sa NZD = ${k}: (${n * k} : ${k})/(${d * k} : ${k}) = ${ans}.`
        };
      }
    ],

    g5_razlomci_sabiranje: [
      () => {
        const pairs = [[1, 2, 1, 3], [1, 2, 1, 4], [2, 3, 1, 6], [3, 4, 1, 8], [1, 3, 1, 6], [2, 5, 3, 10], [3, 5, 1, 10]];
        const [n1, d1, n2, d2] = pick(pairs);
        const num = n1 * d2 + n2 * d1;
        const den = d1 * d2;
        const ans = fracStr(num, den);
        const dSet = new Set([fracStr(num + 1, den), fracStr(Math.max(1, num - 1), den), `${n1 + n2}/${d1 + d2}`, fracStr(num + 2, den)]);
        dSet.delete(ans);
        return {
          question: `Izračunaj: ${n1}/${d1} + ${n2}/${d2}.`,
          answer: ans,
          distractors: [...dSet].slice(0, 3),
          explanation: `Svedemo na zajednički imenilac NZS(${d1}, ${d2}) = ${lcm(d1, d2)}, saberemo i skratimo ⇒ ${ans}.`
        };
      },
      () => {
        const a = randInt(12, 65) / 10;
        const b = randInt(11, 45) / 10;
        const ans = Number((a + b).toFixed(1));
        const ds = [fmtDec(ans + 1, 1), fmtDec(ans - 0.1, 1), fmtDec(ans + 0.2, 1)].filter((x) => x !== fmtDec(ans, 1));
        return {
          question: `Izračunaj zbir decimalnih brojeva: ${fmtDec(a, 1)} + ${fmtDec(b, 1)}.`,
          answer: fmtDec(ans, 1),
          distractors: ds,
          explanation: `${fmtDec(a, 1)} + ${fmtDec(b, 1)} = ${fmtDec(ans, 1)}.`
        };
      }
    ],

    g5_razlomci_mnozenje: [
      () => {
        const pairs = [[2, 3, 3, 4], [3, 5, 5, 6], [4, 7, 7, 8], [2, 5, 5, 8], [3, 4, 2, 9], [5, 6, 3, 10]];
        const [n1, d1, n2, d2] = pick(pairs);
        const ans = fracStr(n1 * n2, d1 * d2);
        const dSet = new Set([fracStr(n1 * d2, d1 * n2), fracStr(n1 * n2 + 1, d1 * d2), fracStr(n1 + n2, d1 + d2), '1']);
        dSet.delete(ans);
        return {
          question: `Izračunaj proizvod: ${n1}/${d1} · ${n2}/${d2}.`,
          answer: ans,
          distractors: [...dSet].slice(0, 3),
          explanation: `Množimo brojilac sa brojiocem i imenilac sa imeniocem, uz skraćivanje ⇒ ${ans}.`
        };
      },
      () => {
        const a = randInt(2, 9);
        const b = pick([0.2, 0.3, 0.4, 0.5, 0.6, 0.8]);
        const ans = Number((a * b).toFixed(1));
        const ds = [fmtDec(ans * 10, 1), fmtDec(ans + 0.4, 1), fmtDec(Math.max(0.1, ans - 0.2), 1)].filter((x) => x !== fmtDec(ans, 1));
        return {
          question: `Koliko je ${a} · ${fmtDec(b, 1)}?`,
          answer: fmtDec(ans, 1),
          distractors: ds,
          explanation: `${a} · ${fmtDec(b, 1)} = ${fmtDec(ans, 1)}.`
        };
      }
    ],

    g5_osna_simetrija: [
      () => {
        const items = [
          { q: 'Koliko osa simetrije ima kvadrat?', a: '4', d: ['2', '1', '8'], e: 'Kvadrat ima 4 ose simetrije (dve dijagonale i dve simetrale stranica).' },
          { q: 'Koliko osa simetrije ima jednakostraničan trougao?', a: '3', d: ['1', '2', '6'], e: 'Jednakostraničan trougao ima tačno 3 ose simetrije.' },
          { q: 'Koliko osa simetrije ima krug?', a: 'Beskonačno mnogo', d: ['2', '4', '1'], e: 'Svaka prava kroz centar kruga je njegova osa simetrije.' },
          { q: 'Reši jednačinu: x + 2/5 = 1.', a: '3/5', d: ['2/5', '1/5', '4/5'], e: 'x = 1 − 2/5 = 5/5 − 2/5 = 3/5.' }
        ];
        const it = pick(items);
        return { question: it.q, answer: it.a, distractors: it.d, explanation: it.e };
      }
    ],

    // ======================== 6. RAZRED ========================
    g6_celi_uvod: [
      () => {
        const n = randInt(3, 28);
        const mode = pick(['abs', 'opp', 'cmp']);
        if (mode === 'abs') {
          const c = numChoices(n, [-2 * n, -1, 1, 2]);
          return {
            question: `Kolika je apsolutna vrednost |−${n}|?`,
            answer: c.answer,
            distractors: c.distractors,
            explanation: `Apsolutna vrednost je rastojanje od nule i uvek je nenegativna: |−${n}| = ${n}.`
          };
        }
        if (mode === 'opp') {
          const val = -n;
          return {
            question: `Koji je suprotan broj broju −${n}?`,
            answer: String(n),
            distractors: [`−${n}`, '0', String(n + 1)],
            explanation: `Suprotan broj broju −${n} je +${n}, jer je −${n} + ${n} = 0.`
          };
        }
        const a = -randInt(2, 10);
        const v2 = a - randInt(2, 4);
        const v3 = v2 - randInt(2, 5);
        const v4 = v3 - randInt(2, 5);
        return {
          question: `Koji od sledećih celih brojeva je NAJVEĆI: ${fmtNum(v3)}, ${fmtNum(a)}, ${fmtNum(v4)}, ${fmtNum(v2)}?`,
          answer: fmtNum(a),
          distractors: [fmtNum(v2), fmtNum(v3), fmtNum(v4)],
          explanation: `Kod negativnih brojeva veći je onaj koji je bliži nuli na brojevnoj pravoj, pa je ${fmtNum(a)} najveći.`
        };
      }
    ],

    g6_celi_operacije: [
      () => {
        const a = randInt(-18, 12);
        const b = randInt(-16, -3);
        const sub = Math.random() < 0.5;
        const ans = sub ? a - b : a + b;
        const c = numChoices(ans, [-2, 2, -2 * b, 2 * b, -1, 1]);
        return {
          question: sub ? `Izračunaj: ${fmtNum(a)} − (${fmtNum(b)}).` : `Izračunaj: ${fmtNum(a)} + (${fmtNum(b)}).`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: sub
            ? `Oduzimanje negativnog broja je sabiranje suprotnog: ${fmtNum(a)} + ${Math.abs(b)} = ${fmtNum(ans)}.`
            : `${fmtNum(a)} + (${fmtNum(b)}) = ${fmtNum(ans)}.`
        };
      },
      () => {
        const a = randInt(-9, -2);
        const b = pick([-7, -6, -5, -4, -3, 3, 4, 5, 6]);
        const ans = a * b;
        const c = numChoices(ans, [-2 * ans, -a, a, 2, -2]);
        return {
          question: `Izračunaj proizvod: (${fmtNum(a)}) · (${fmtNum(b)}).`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `Pravilo znakova: (${fmtNum(a)}) · (${fmtNum(b)}) = ${fmtNum(ans)}.`
        };
      }
    ],

    g6_trougao: [
      () => {
        const a = randInt(30, 85);
        const b = randInt(25, 130 - a);
        const ans = 180 - a - b;
        const c = numChoices(ans, [-10, 10, -5, 5, 20], 5, '°');
        return {
          question: `Dva unutrašnja ugla trougla su α = ${a}° i β = ${b}°. Koliki je treći ugao γ?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `Zbir unutrašnjih uglova trougla je 180°: γ = 180° − (${a}° + ${b}°) = ${ans}°.`,
          diagram: { type: 'triangle', a, b, c: '?' }
        };
      },
      () => {
        const items = [
          { q: 'Koji od ponuđenih trojki brojeva NE MOGU biti stranice trougla?', a: '3 cm, 4 cm, 8 cm', d: ['3 cm, 4 cm, 5 cm', '5 cm, 5 cm, 8 cm', '6 cm, 7 cm, 10 cm'], e: 'Po nejednakosti trougla, zbir dve stranice mora biti veći od treće, a 3 + 4 = 7 < 8.' },
          { q: 'Koliki je ugao na osnovici jednakokrakog trougla ako mu je ugao pri vrhu 40°?', a: '70°', d: ['40°', '140°', '50°'], e: '(180° − 40°) : 2 = 140° : 2 = 70°.' },
          { q: 'Koliko iznosi svaki unutrašnji ugao jednakostraničnog trougla?', a: '60°', d: ['45°', '90°', '120°'], e: '180° : 3 = 60°.' }
        ];
        const it = pick(items);
        return { question: it.q, answer: it.a, distractors: it.d, explanation: it.e };
      }
    ],

    g6_racionalni: [
      () => {
        const pairs = [[-1, 2, 1, 4], [-3, 4, 1, 2], [1, 3, -5, 6], [-2, 3, -1, 6], [1, 5, -7, 10]];
        const [n1, d1, n2, d2] = pick(pairs);
        const ans = fracStr(n1 * d2 + n2 * d1, d1 * d2);
        const dSet = new Set([fracStr(-(n1 * d2 + n2 * d1), d1 * d2), fracStr(n1 * d2 - n2 * d1, d1 * d2), fracStr(n1 + n2, d1 + d2), '0']);
        dSet.delete(ans);
        return {
          question: `Izračunaj u skupu Q: ${fracStr(n1, d1)} + (${fracStr(n2, d2)}).`,
          answer: ans,
          distractors: [...dSet].slice(0, 3),
          explanation: `Svedemo na zajednički imenilac i saberemo brojiocе ⇒ ${ans}.`
        };
      },
      () => {
        const a = pick([-2.5, -1.5, -0.5, -3.2, -4.4]);
        const b = pick([1.5, 2.5, 3.5, 1.2, 2.4]);
        const ans = Number((a + b).toFixed(1));
        const ds = [fmtDec(-ans, 1), fmtDec(ans - 1, 1), fmtDec(ans + 1, 1), fmtDec(ans + 0.5, 1)].filter((x) => x !== fmtDec(ans, 1));
        return {
          question: `Izračunaj: ${fmtDec(a, 1)} + ${fmtDec(b, 1)}.`,
          answer: fmtDec(ans, 1),
          distractors: ds.slice(0, 3),
          explanation: `${fmtDec(a, 1)} + ${fmtDec(b, 1)} = ${fmtDec(ans, 1)}.`
        };
      }
    ],

    g6_jednacine_6: [
      () => {
        const k = randInt(2, 6);
        const x = randInt(-7, 8);
        const b = randInt(-12, 12);
        const right = k * x + b;
        const sign = b >= 0 ? `+ ${b}` : `− ${Math.abs(b)}`;
        const c = numChoices(x, [-2, -1, 1, 2, -2 * x || 3]);
        return {
          question: `Reši linearnu jednačinu: ${k}x ${sign} = ${fmtNum(right)}.`,
          answer: `x = ${c.answer}`,
          distractors: c.distractors.map((v) => `x = ${v}`),
          explanation: `${k}x = ${fmtNum(right)} ${b >= 0 ? `− ${b}` : `+ ${Math.abs(b)}`} = ${fmtNum(k * x)} ⇒ x = ${fmtNum(x)}.`
        };
      }
    ],

    g6_cetvorougao: [
      () => {
        const a = randInt(45, 135);
        const ans = 180 - a;
        const c = numChoices(ans, [-10, 10, a - ans || 15, 20], 10, '°');
        return {
          question: `Jedan ugao paralelograma iznosi ${a}°. Koliki je njemu susedni ugao?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `Susedni uglovi paralelograma su suplementni (zbir 180°): 180° − ${a}° = ${ans}°.`
        };
      },
      () => {
        const items = [
          { q: 'Koliki je zbir svih unutrašnjih uglova svakog četvorougla?', a: '360°', d: ['180°', '270°', '540°'], e: 'Svaki četvorougao se dijagonalom deli na dva trougla, pa je zbir 2 · 180° = 360°.' },
          { q: 'Kod kog četvorougla se dijagonale seku pod pravim uglom i sve stranice su jednake?', a: 'Romb', d: ['Pravougaonik', 'Trapez', 'Opšti paralelogram'], e: 'Romb ima sve četiri stranice jednake i dijagonale koje su normalne jedna na drugu.' },
          { q: 'Osnovice trapeza su a = 14 cm i b = 8 cm. Kolika je dužina srednje linije trapeza?', a: '11 cm', d: ['22 cm', '6 cm', '12 cm'], e: 'Srednja linija je poluzbir osnovica: m = (14 + 8) : 2 = 11 cm.' }
        ];
        const it = pick(items);
        return { question: it.q, answer: it.a, distractors: it.d, explanation: it.e };
      }
    ],

    g6_povrsina_6: [
      () => {
        const a = randInt(6, 16);
        const h = randInt(4, 12);
        const ans = (a * h) / 2;
        if (!Number.isInteger(ans)) {
          const a2 = a % 2 === 0 ? a : a + 1;
          const ans2 = (a2 * h) / 2;
          const c = numChoices(ans2, [a2 * h - ans2, -4, 4, 6], 4, ' cm²');
          return {
            question: `Osnovica trougla je a = ${a2} cm, a odgovarajuća visina h = ${h} cm. Izračunaj površinu trougla.`,
            answer: c.answer,
            distractors: c.distractors,
            explanation: `P = (a · h) / 2 = (${a2} · ${h}) / 2 = ${ans2} cm².`
          };
        }
        const c = numChoices(ans, [a * h - ans, -4, 4, 6], 4, ' cm²');
        return {
          question: `Osnovica trougla je a = ${a} cm, a odgovarajuća visina h = ${h} cm. Izračunaj površinu trougla.`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `P = (a · h) / 2 = (${a} · ${h}) / 2 = ${ans} cm².`
        };
      },
      () => {
        const d1 = pick([6, 8, 10, 12, 14]);
        const d2 = pick([4, 6, 8, 10]);
        const ans = (d1 * d2) / 2;
        const c = numChoices(ans, [d1 * d2 - ans, -4, 4, 8], 4, ' cm²');
        return {
          question: `Dijagonale romba su d₁ = ${d1} cm i d₂ = ${d2} cm. Kolika je površina romba?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `Površina romba je P = (d₁ · d₂) / 2 = (${d1} · ${d2}) / 2 = ${ans} cm².`
        };
      }
    ],

    // ======================== 7. RAZRED ========================
    g7_stepen_koren: [
      () => {
        const n = randInt(4, 18);
        const sq = n * n;
        const askRoot = Math.random() < 0.6;
        if (askRoot) {
          const c = numChoices(n, [-2, -1, 1, 2, 3], 2);
          return {
            question: `Koliko iznosi √${sq}?`,
            answer: c.answer,
            distractors: c.distractors,
            explanation: `Pošto je ${n}² = ${sq}, važi √${sq} = ${n}.`
          };
        }
        const c = numChoices(sq, [-n, n, -10, 10, 2], 4);
        return {
          question: `Koliko iznosi ${n}²?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `${n}² = ${n} · ${n} = ${sq}.`
        };
      },
      () => {
        const a = randInt(2, 9);
        const b = randInt(2, 9);
        const ans = a + b;
        const c = numChoices(ans, [-2, -1, 1, 2, a * b - ans], 2);
        return {
          question: `Izračunaj: √${a * a} + √${b * b}.`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `√${a * a} = ${a} i √${b * b} = ${b}, pa je zbir ${a} + ${b} = ${ans}.`
        };
      }
    ],

    g7_pitagora: [
      () => {
        const triples = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [7, 24, 25], [12, 16, 20]];
        const [a, b, hyp] = pick(triples);
        const findHyp = Math.random() < 0.55;
        if (findHyp) {
          const c = numChoices(hyp, [-2, -1, 1, 2, a + b - hyp], 3, ' cm');
          return {
            question: `Katete pravouglog trougla su a = ${a} cm i b = ${b} cm. Kolika je hipotenuza c?`,
            answer: c.answer,
            distractors: c.distractors,
            explanation: `Po Pitagorinoj teoremi: c² = ${a}² + ${b}² = ${a * a} + ${b * b} = ${hyp * hyp} ⇒ c = ${hyp} cm.`,
            diagram: { type: 'right_triangle', a, b, c: '?' }
          };
        }
        const c = numChoices(b, [-2, -1, 1, 2, hyp - a - b || 3], 2, ' cm');
        return {
          question: `Hipotenuza pravouglog trougla je c = ${hyp} cm, a jedna kateta a = ${a} cm. Kolika je druga kateta b?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `b² = c² − a² = ${hyp * hyp} − ${a * a} = ${b * b} ⇒ b = ${b} cm.`,
          diagram: { type: 'right_triangle', a, b: '?', c: hyp }
        };
      }
    ],

    g7_polinomi_uvod: [
      () => {
        const m = randInt(2, 5);
        const n = randInt(2, 5);
        const sup = (k) => String(k).split('').map((ch) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(ch)]).join('');
        const ans = `x${sup(m + n)}`;
        const dSet = new Set([`x${sup(m * n)}`, `2x${sup(m + n)}`, `x${sup(Math.abs(m - n) || 1)}`, `x${sup(m + n + 1)}`, `x${sup(m + n + 2)}`]);
        dSet.delete(ans);
        return {
          question: `Uprosti proizvod stepena: x${sup(m)} · x${sup(n)}.`,
          answer: ans,
          distractors: [...dSet].slice(0, 3),
          explanation: `Pri množenju stepena jednakih osnova izložioci se sabiraju: ${m} + ${n} = ${m + n}.`
        };
      },
      () => {
        const a = randInt(2, 6);
        const b = randInt(1, 5);
        const cVal = randInt(1, 5);
        const ans = a * 2 + b - cVal;
        const ch = numChoices(ans, [-2, -1, 1, 2, 4]);
        return {
          question: `Odredi vrednost polinoma P(x) = ${a}x + ${b} − ${cVal} za x = 2.`,
          answer: ch.answer,
          distractors: ch.distractors,
          explanation: `P(2) = ${a} · 2 + ${b} − ${cVal} = ${a * 2 + b - cVal}.`
        };
      }
    ],

    g7_formule_rastavljanje: [
      () => {
        const a = randInt(2, 9);
        const ans = `x² + ${2 * a}x + ${a * a}`;
        const dSet = new Set([`x² + ${a * a}`, `x² + ${a}x + ${a * a}`, `x² + ${2 * a}x + ${2 * a}`, `x² − ${2 * a}x + ${a * a}`]);
        dSet.delete(ans);
        return {
          question: `Razvij kvadrat binoma: (x + ${a})².`,
          answer: ans,
          distractors: [...dSet].slice(0, 3),
          explanation: `(x + a)² = x² + 2ax + a² = x² + ${2 * a}x + ${a * a}.`
        };
      },
      () => {
        const a = randInt(3, 12);
        const ans = `(x − ${a})(x + ${a})`;
        return {
          question: `Rastavi na činioce razliku kvadrata: x² − ${a * a}.`,
          answer: ans,
          distractors: [`(x − ${a})²`, `(x + ${a})²`, `(x − ${a * a})(x + 1)`],
          explanation: `Po formuli za razliku kvadrata a² − b² = (a − b)(a + b): x² − ${a * a} = (x − ${a})(x + ${a}).`
        };
      }
    ],

    g7_mnogougao: [
      () => {
        const n = pick([5, 6, 7, 8, 9, 10]);
        const askDiag = Math.random() < 0.5;
        if (askDiag) {
          const ans = (n * (n - 3)) / 2;
          const c = numChoices(ans, [n - 3 - ans, n * (n - 3) - ans, -2, 2, 4], 2);
          return {
            question: `Koliko ukupno dijagonala ima konveksan ${n}-ugao?`,
            answer: c.answer,
            distractors: c.distractors,
            explanation: `D = n · (n − 3) / 2 = ${n} · ${n - 3} / 2 = ${ans}.`
          };
        }
        const ans = (n - 2) * 180;
        const c = numChoices(ans, [-180, 180, -90, 360], 180, '°');
        return {
          question: `Koliki je zbir unutrašnjih uglova ${n}-ugla?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `S = (n − 2) · 180° = (${n} − 2) · 180° = ${n - 2} · 180° = ${ans}°.`
        };
      }
    ],

    g7_proporcija_procenti: [
      () => {
        const pct = pick([10, 15, 20, 25, 30, 40, 50, 75]);
        const base = pick([60, 80, 100, 120, 160, 200, 240, 400]);
        const ans = (pct * base) / 100;
        const c = numChoices(ans, [-10, 10, -5, 5, 20], 2);
        return {
          question: `Koliko iznosi ${pct}% od broja ${base}?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `(${pct} / 100) · ${base} = ${ans}.`
        };
      },
      () => {
        const k = randInt(2, 6);
        const a = randInt(2, 7);
        const b = randInt(3, 8);
        const ans = b * k;
        const c = numChoices(ans, [-k, k, -2, 2], 2);
        return {
          question: `Odredi x iz proporcije: ${a} : ${b} = ${a * k} : x.`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `Proizvod spoljašnjih jednak je proizvodu unutrašnjih: ${a} · x = ${b} · ${a * k} ⇒ x = ${ans}.`
        };
      }
    ],

    g7_krug: [
      () => {
        const r = randInt(3, 12);
        const askArea = Math.random() < 0.5;
        const ans = askArea ? `${r * r}π cm²` : `${2 * r}π cm`;
        const dSet = new Set(askArea
          ? [`${2 * r}π cm²`, `${r}π cm²`, `${r * r * 2}π cm²`, `${(r + 1) * (r + 1)}π cm²`]
          : [`${r * r}π cm`, `${r}π cm`, `${4 * r}π cm`, `${3 * r}π cm`]);
        dSet.delete(ans);
        return {
          question: askArea
            ? `Izračunaj površinu kruga poluprečnika r = ${r} cm (izraženo preko π).`
            : `Izračunaj obim kruga poluprečnika r = ${r} cm (izraženo preko π).`,
          answer: ans,
          distractors: [...dSet].slice(0, 3),
          explanation: askArea ? `P = r² · π = ${r}² · π = ${r * r}π cm².` : `O = 2 · r · π = 2 · ${r} · π = ${2 * r}π cm.`,
          diagram: { type: 'circle', r }
        };
      }
    ],

    // ======================== 8. RAZRED ========================
    g8_slicnost: [
      () => {
        const k = randInt(2, 5);
        const a = randInt(3, 9);
        const askArea = Math.random() < 0.5;
        if (askArea) {
          const p1 = randInt(4, 15);
          const ans = p1 * k * k;
          const c = numChoices(ans, [p1 * k - ans, -p1, p1, 10], 4, ' cm²');
          return {
            question: `Dva trougla su slična sa koeficijentom sličnosti k = ${k}. Ako je površina manjeg ${p1} cm², kolika je površina većeg?`,
            answer: c.answer,
            distractors: c.distractors,
            explanation: `Odnos površina sličnih trouglova je k² = ${k}² = ${k * k}, pa je P₂ = ${p1} · ${k * k} = ${ans} cm².`
          };
        }
        const ans = a * k;
        const c = numChoices(ans, [-k, k, a + k - ans, 2], 2, ' cm');
        return {
          question: `Dva slična trougla imaju koeficijent sličnosti k = ${k}. Ako stranica manjeg iznosi ${a} cm, kolika je odgovarajuća stranica većeg?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `Odgovarajuća stranica je k puta veća: ${a} · ${k} = ${ans} cm.`
        };
      }
    ],

    g8_linearna_funkcija: [
      () => {
        const k = pick([-3, -2, 2, 3, 4]);
        const n = randInt(-6, 6);
        const x = randInt(-3, 4);
        const y = k * x + n;
        const nPart = n === 0 ? '' : n > 0 ? ` + ${n}` : ` − ${Math.abs(n)}`;
        const c = numChoices(y, [-2, -1, 1, 2, -k]);
        return {
          question: `Za linearnu funkciju y = ${fmtNum(k)}x${nPart}, izračunaj vrednost y za x = ${fmtNum(x)}.`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `Uvrstimo x = ${fmtNum(x)}: y = ${fmtNum(k)} · (${fmtNum(x)})${nPart} = ${fmtNum(y)}.`
        };
      },
      () => {
        const k = pick([2, 3, 4, -2, -3]);
        const root = randInt(-4, 4);
        const n = -k * root;
        const nPart = n === 0 ? '' : n > 0 ? ` + ${n}` : ` − ${Math.abs(n)}`;
        const c = numChoices(root, [-2, -1, 1, 2, -root || 3]);
        return {
          question: `Odredi nulu linearne funkcije y = ${fmtNum(k)}x${nPart}.`,
          answer: `x = ${c.answer}`,
          distractors: c.distractors.map((v) => `x = ${v}`),
          explanation: `Nula funkcije se dobija iz y = 0: ${fmtNum(k)}x${nPart} = 0 ⇒ x = ${fmtNum(root)}.`
        };
      }
    ],

    g8_sistemi: [
      () => {
        const x = randInt(2, 9);
        const y = randInt(1, x - 1);
        const sum = x + y;
        const diff = x - y;
        const askX = Math.random() < 0.5;
        const ans = askX ? x : y;
        const c = numChoices(ans, [-2, -1, 1, 2, (askX ? y : x) - ans], 0);
        return {
          question: `Reši sistem jednačina: x + y = ${sum} i x − y = ${diff}. Koliko iznosi ${askX ? 'x' : 'y'}?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `Sabiranjem jednačina dobijamo 2x = ${sum + diff} ⇒ x = ${x}, a zatim y = ${sum} − ${x} = ${y}.`
        };
      }
    ],

    g8_prizma: [
      () => {
        const a = randInt(3, 8);
        const h = randInt(4, 10);
        const askVol = Math.random() < 0.55;
        const ans = askVol ? a * a * h : 2 * a * a + 4 * a * h;
        const unit = askVol ? ' cm³' : ' cm²';
        const c = numChoices(ans, [-a * h, a * h, -8, 8, 12], 8, unit);
        return {
          question: askVol
            ? `Pravilna četvorostrana prizma ima osnovnu ivicu a = ${a} cm i visinu H = ${h} cm. Kolika je njena zapremina?`
            : `Pravilna četvorostrana prizma ima osnovnu ivicu a = ${a} cm i visinu H = ${h} cm. Kolika je njena površina?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: askVol
            ? `V = B · H = a² · H = ${a * a} · ${h} = ${ans} cm³.`
            : `P = 2B + M = 2 · ${a * a} + 4 · ${a} · ${h} = ${2 * a * a} + ${4 * a * h} = ${ans} cm².`
        };
      }
    ],

    g8_piramida: [
      () => {
        const a = randInt(3, 9);
        const h = pick([3, 6, 9, 12]);
        const ans = (a * a * h) / 3;
        const c = numChoices(ans, [a * a * h - ans, -6, 6, 9], 6, ' cm³');
        return {
          question: `Pravilna četvorostrana piramida ima osnovnu ivicu a = ${a} cm i visinu H = ${h} cm. Izračunaj zapreminu piramide.`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `V = (B · H) / 3 = (${a}² · ${h}) / 3 = ${a * a * h} / 3 = ${ans} cm³.`
        };
      },
      () => {
        const a = pick([6, 8, 10, 12]);
        const ap = randInt(5, 10);
        const ans = a * a + 2 * a * ap;
        const c = numChoices(ans, [2 * a * ap - ans, -a, a, 20], 10, ' cm²');
        return {
          question: `Osnovna ivica pravilne četvorostrane piramide je a = ${a} cm, a apotema h = ${ap} cm. Kolika je njena površina?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `P = B + M = a² + 4 · (a · h / 2) = ${a * a} + ${2 * a * ap} = ${ans} cm².`
        };
      }
    ],

    g8_obla_tela: [
      () => {
        const r = randInt(3, 7);
        const h = randInt(3, 9);
        const vol = r * r * h;
        const ans = `${vol}π cm³`;
        const dSet = new Set([`${2 * r * h}π cm³`, `${r * h}π cm³`, `${vol * 2}π cm³`, `${vol + r * h}π cm³`]);
        dSet.delete(ans);
        return {
          question: `Valjak ima poluprečnik osnove r = ${r} cm i visinu H = ${h} cm. Kolika je zapremina valjka?`,
          answer: ans,
          distractors: [...dSet].slice(0, 3),
          explanation: `V = r² · π · H = ${r}² · π · ${h} = ${vol}π cm³.`
        };
      },
      () => {
        const r = pick([3, 6]);
        const askSphere = Math.random() < 0.5;
        if (askSphere) {
          const ans = `${4 * r * r}π cm²`;
          const dSet = new Set([`${r * r}π cm²`, `${2 * r * r}π cm²`, `${4 * r}π cm²`, `${8 * r * r}π cm²`]);
          dSet.delete(ans);
          return {
            question: `Kolika je površina lopte poluprečnika r = ${r} cm?`,
            answer: ans,
            distractors: [...dSet].slice(0, 3),
            explanation: `Površina lopte je P = 4 · r² · π = 4 · ${r * r}π = ${4 * r * r}π cm².`
          };
        }
        const h = pick([3, 6, 9]);
        const vol = (r * r * h) / 3;
        const ans = `${vol}π cm³`;
        const dSet = new Set([`${r * r * h}π cm³`, `${2 * vol}π cm³`, `${vol + r * r}π cm³`, `${r * h + 6}π cm³`]);
        dSet.delete(ans);
        return {
          question: `Kupa ima poluprečnik r = ${r} cm i visinu H = ${h} cm. Kolika je njena zapremina?`,
          answer: ans,
          distractors: [...dSet].slice(0, 3),
          explanation: `V = (r² · π · H) / 3 = (${r * r} · ${h} / 3)π = ${vol}π cm³.`
        };
      }
    ],

    g8_statistika_verovatnoca: [
      () => {
        const mean = randInt(5, 16);
        const d1 = randInt(1, 4);
        const d2 = randInt(2, 5);
        const nums = [mean - d1, mean + d1, mean - d2, mean + d2];
        const c = numChoices(mean, [-2, -1, 1, 2], 1);
        return {
          question: `Izračunaj aritmetičku sredinu (prosek) brojeva: ${nums.join(', ')}.`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `Zbir je ${mean * 4}, a ima 4 broja: ${mean * 4} : 4 = ${mean}.`
        };
      },
      () => {
        const items = [
          { q: 'Pri bacanju poštene kockice (1–6), kolika je verovatnoća da padne paran broj?', a: '1/2', d: ['1/3', '1/6', '2/3'], e: 'Parni brojevi su 2, 4, 6 (3 povoljna od 6 mogućih): 3/6 = 1/2.' },
          { q: 'U kutiji je 3 crvene i 7 plavih kuglica. Kolika je verovatnoća da izvučemo crvenu kuglicu?', a: '3/10', d: ['3/7', '7/10', '1/3'], e: 'Ukupno ima 3 + 7 = 10 kuglica, a povoljnih je 3 ⇒ 3/10.' },
          { q: 'Odredi medijanu uređenog niza brojeva: 4, 7, 11, 15, 22.', a: '11', d: ['7', '15', '12'], e: 'Medijana je srednji član uređenog niza, a to je 11.' }
        ];
        const it = pick(items);
        return { question: it.q, answer: it.a, distractors: it.d, explanation: it.e };
      }
    ]
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = UPPER_GENERATORS;
  } else {
    root.UPPER_GENERATORS = UPPER_GENERATORS;
  }
})(typeof window !== 'undefined' ? window : globalThis);
