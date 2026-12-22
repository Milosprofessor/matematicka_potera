/* ============================================================
   Matematička potera — Generatori zadataka za 5–8. razred
   Pokriva svih 36 nastavnih oblasti starijih razreda tačno prema
   godišnjim i operativnim planovima (PLANOVI 25/26).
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
    const v = Object.is(n, -0) || n === 0 ? 0 : n;
    return v < 0 ? `−${Math.abs(v)}` : String(v);
  }

  function fmtBig(n) {
    const sign = n < 0 ? '−' : '';
    return sign + String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function fmtDec(n, places = 2) {
    const rounded = Number(n.toFixed(places));
    const safe = Object.is(rounded, -0) || rounded === 0 ? 0 : rounded;
    const s = safe.toString().replace('.', ',');
    return s.startsWith('-') ? `−${s.slice(1)}` : s;
  }

  function fmtLin(k, b = 0, varName = 'x') {
    let xPart = '';
    if (k === 1) xPart = varName;
    else if (k === -1) xPart = `−${varName}`;
    else if (k !== 0) xPart = `${fmtNum(k)}${varName}`;

    if (b === 0) return xPart || '0';
    if (!xPart) return fmtNum(b);
    return b > 0 ? `${xPart} + ${b}` : `${xPart} − ${Math.abs(b)}`;
  }

  function sup(k) {
    return String(k).split('').map((ch) => (ch === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(ch)])).join('');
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
    if (num === 0) return '0';
    const g = gcd(num, den);
    const n = num / g;
    const d = den / g;
    if (d === 1) return fmtNum(n);
    return n < 0 ? `−${Math.abs(n)}/${d}` : `${n}/${d}`;
  }

  function fracKey(num, den) {
    if (den < 0) { num = -num; den = -den; }
    if (num === 0) return '0/1';
    const g = gcd(num, den);
    return `${num / g}/${den / g}`;
  }

  function uniqueFracDistractors(ansNum, ansDen, candidates, allowWhole = false) {
    const usedVals = new Set([fracKey(ansNum, ansDen)]);
    const out = [];
    for (const [rawN, rawD] of candidates) {
      if (!rawD || rawD === 0) continue;
      let cn = rawN;
      let cd = rawD;
      if (cd < 0) { cn = -cn; cd = -cd; }
      const g = gcd(cn, cd);
      const rn = cn / g;
      const rd = cd / g;
      if (!allowWhole && (rd === 1 || rn === 0)) continue;
      const key = `${rn}/${rd}`;
      if (usedVals.has(key)) continue;
      usedVals.add(key);
      out.push(fracStr(rn, rd));
      if (out.length >= 3) break;
    }
    const sign = ansNum < 0 ? -1 : 1;
    const baseDen = Math.max(2, Math.abs(ansDen / gcd(ansNum, ansDen)));
    for (let d = baseDen; out.length < 3 && d <= baseDen + 14; d++) {
      for (let n = 1; n < d + 3 && out.length < 3; n++) {
        if (gcd(n, d) !== 1) continue;
        const valN = sign * n;
        const key = `${valN}/${d}`;
        if (!usedVals.has(key)) {
          usedVals.add(key);
          out.push(fracStr(valN, d));
        }
      }
    }
    return out;
  }

  const UPPER_GENERATORS = {
    // ======================== 5. RAZRED (PLANOVI 25/26) ========================
    g5_skupovi: [
      () => {
        const start = randInt(1, 5);
        const lenA = randInt(4, 5);
        const a = Array.from({ length: lenA }, (_, i) => start + i);
        const shift = randInt(2, 3);
        const b = Array.from({ length: 4 }, (_, i) => start + shift + i);
        const inter = a.filter((x) => b.includes(x));
        const union = [...new Set([...a, ...b])].sort((x, y) => x - y);
        const diff = a.filter((x) => !b.includes(x));
        const bMinusA = b.filter((x) => !a.includes(x));
        const mode = pick(['inter', 'diff', 'union']);
        const fmtSet = (arr) => `{${arr.join(', ')}}`;
        if (mode === 'inter') {
          const ans = fmtSet(inter);
          const dSet = new Set([fmtSet(diff), fmtSet(bMinusA), fmtSet(union), fmtSet([start + shift - 1, ...inter])]);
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
            explanation: `Razlika A \\ B sadrži elemente iz A koji nisu u B: ${ans}.`,
            diagram: { type: 'venn', label: 'A \\ B' }
          };
        }
        const c = numChoices(union.length, [a.length + b.length - union.length, inter.length - union.length, -1, 1, 2], 1);
        return {
          question: `Koliko elemenata ima unija A ∪ B za A = ${fmtSet(a)} i B = ${fmtSet(b)}?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `A ∪ B = ${fmtSet(union)}, što ima ukupno ${union.length} elemenata.`,
          diagram: { type: 'venn', label: 'A ∪ B' }
        };
      },
      () => {
        const askCard = Math.random() < 0.5;
        if (askCard) {
          const low = randInt(2, 6);
          const high = low + randInt(3, 7);
          const ans = high - low + 1;
          const c = numChoices(ans, [-2, -1, 1, 2], 1);
          return {
            question: `Koliko elemenata (kardinalnost) ima skup A = {x ∈ N | ${low} ≤ x ≤ ${high}}?`,
            answer: c.answer,
            distractors: c.distractors,
            explanation: `Skup sadrži sve prirodne brojeve od ${low} do ${high} zaključno: ukupno ${high} − ${low} + 1 = ${ans} elemenata.`
          };
        }
        const base = pick([[2, 4, 6, 8, 10], [1, 3, 5, 7, 9], [3, 6, 9, 12, 15], [2, 3, 5, 7, 11]]);
        const outside = [1, 4, 5, 6, 8, 10, 13, 14].filter((x) => !base.includes(x));
        const ansArr = [base[0], base[2], base[4]];
        const d1 = [base[0], outside[0], base[3]];
        const d2 = [base[1], base[2], outside[1]];
        const d3 = [outside[0], outside[2], base[4]];
        const fmtSet = (arr) => `{${arr.join(', ')}}`;
        return {
          question: `Dat je skup A = ${fmtSet(base)}. Koji od ponuđenih skupova je PODSKUP skupa A (B ⊂ A)?`,
          answer: fmtSet(ansArr),
          distractors: [fmtSet(d1), fmtSet(d2), fmtSet(d3)],
          explanation: `Skup ${fmtSet(ansArr)} je podskup skupa A jer svaki njegov element pripada skupu A.`
        };
      }
    ],

    g5_deljenje_deljivost: [
      () => {
        const d = randInt(5, 9);
        const q = randInt(4, 12);
        const r = randInt(1, d - 1);
        const n = d * q + r;
        const c = numChoices(r, [-1, 1, 2, -2, d - r], 0);
        return {
          question: `Koliki je ostatak pri deljenju broja ${n} brojem ${d}?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `${n} = ${d} · ${q} + ${r}, pa je ostatak ${r}.`
        };
      },
      () => {
        const base = randInt(18, 88) * 9;
        const dSet = new Set();
        while (dSet.size < 3) {
          const candidate = base + randInt(-65, 65);
          if (candidate >= 110 && candidate <= 890 && candidate % 9 !== 0) {
            dSet.add(String(candidate));
          }
        }
        const sumDigits = String(base).split('').reduce((s, ch) => s + Number(ch), 0);
        return {
          question: 'Koji od sledećih brojeva je deljiv sa 9?',
          answer: String(base),
          distractors: [...dSet],
          explanation: `Broj je deljiv sa 9 ako mu je zbir cifara deljiv sa 9 — za ${base} zbir cifara je ${sumDigits}.`
        };
      },
      () => {
        const base = randInt(32, 195) * 4;
        const dSet = new Set();
        while (dSet.size < 3) {
          const offset = randInt(-25, 25) * 4 + 2;
          const candidate = base + offset;
          if (candidate >= 102 && candidate <= 898 && candidate % 2 === 0 && candidate % 4 !== 0) {
            dSet.add(String(candidate));
          }
        }
        const lastTwo = String(base).slice(-2);
        return {
          question: 'Koji od sledećih brojeva je deljiv sa 4?',
          answer: String(base),
          distractors: [...dSet],
          explanation: `Broj je deljiv sa 4 ako mu je dvocifreni završetak (${lastTwo}) deljiv sa 4 — to važi za ${base}.`
        };
      },
      () => {
        const base = randInt(45, 285) * 3;
        const dSet = new Set();
        while (dSet.size < 3) {
          const candidate = base + randInt(-50, 50);
          if (candidate >= 110 && candidate <= 890 && candidate % 3 !== 0) {
            dSet.add(String(candidate));
          }
        }
        const sumDigits = String(base).split('').reduce((s, ch) => s + Number(ch), 0);
        return {
          question: 'Koji od sledećih brojeva je deljiv sa 3?',
          answer: String(base),
          distractors: [...dSet],
          explanation: `Broj je deljiv sa 3 ako mu je zbir cifara deljiv sa 3 — za ${base} zbir cifara je ${sumDigits}.`
        };
      }
    ],

    g5_geometrija_uvod: [
      () => {
        const items = [
          { q: 'Koliko se najviše pravih može povući kroz dve različite tačke?', a: 'Tačno 1', d: ['2', 'Beskonačno mnogo', 'Nijedna'], e: 'Kroz dve različite tačke prolazi jedna i samo jedna prava.' },
          { q: 'Kako se zove duž koja spaja dve tačke kružnice i prolazi kroz njen centar?', a: 'Prečnik', d: ['Poluprečnik', 'Tangenta', 'Luk'], e: 'Tetiva koja prolazi kroz centar kružnice zove se prečnik.' },
          { q: 'Kako se nazivaju dve prave u istoj ravni koje nemaju zajedničkih tačaka?', a: 'Paralelne prave', d: ['Normalne prave', 'Mimoilazne prave', 'Poluprave'], e: 'Prave u istoj ravni koje se ne seku su paralelne.' },
          { q: 'Šta ostaje nepromenjeno pri translaciji (pomeranju za dati vektor)?', a: 'Oblik i veličina figure', d: ['Položaj svake tačke u ravni', 'Samo obim bez uglova', 'Samo površina bez oblika'], e: 'Translacija je podudarno preslikavanje — čuva oblik, uglove i rastojanja (veličinu figure).' }
        ];
        const it = pick(items);
        return { question: it.q, answer: it.a, distractors: it.d, explanation: it.e };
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

    g5_prosti_nzd_nzs: [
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
        const [n, d] = pick([[1, 2], [2, 3], [3, 4], [2, 5], [3, 5], [4, 7], [5, 6], [3, 7], [5, 8]]);
        const ans = fracStr(n, d);
        const distractors = uniqueFracDistractors(n, d, [
          [n + 1, d],
          [n, d + 1],
          [Math.max(1, d - n), d],
          [n + 1, d + 2],
          [n + 2, d + 1],
          [n, d + 2]
        ], false);
        return {
          question: `Skrati razlomak ${n * k}/${d * k} do neskrativog oblika.`,
          answer: ans,
          distractors,
          explanation: `Podelimo i brojilac i imenilac sa NZD = ${k}: (${n * k} : ${k})/(${d * k} : ${k}) = ${ans}.`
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
      },
      () => {
        const askVertical = Math.random() < 0.5;
        if (askVertical) {
          const a = randInt(32, 142);
          const supA = 180 - a;
          const c = numChoices(a, [supA - a || 20, -10, 10, 20], 10, '°');
          return {
            question: `Dve prave se seku i grade jedan ugao od ${a}°. Koliki je njemu unakrsni ugao?`,
            answer: c.answer,
            distractors: c.distractors,
            explanation: `Unakrsni uglovi su uvek jednaki, pa unakrsni ugao iznosi ${a}°.`
          };
        }
        const a = randInt(35, 135);
        const ans = 180 - a;
        const c = numChoices(ans, [a - ans || 15, -10, 10, 20], 10, '°');
        return {
          question: `Dve paralelne prave presečene su transverzalom. Ako je jedan ugao ${a}°, koliki je njemu suprotni unutrašnji suplementni ugao sa iste strane transverzale?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `Unutrašnji uglovi sa iste strane transverzale su suplementni: 180° − ${a}° = ${ans}°.`
        };
      },
      () => {
        const askAdd = Math.random() < 0.55;
        if (askAdd) {
          const d1 = randInt(18, 52);
          const m1 = pick([35, 40, 45, 50]);
          const d2 = randInt(12, 38);
          const m2 = pick([25, 30, 35, 40]);
          const totalM = m1 + m2;
          const ansD = d1 + d2 + Math.floor(totalM / 60);
          const ansM = totalM % 60;
          const fmtAng = (dg, mn) => `${dg}° ${mn}'`;
          const ans = fmtAng(ansD, ansM);
          const dSet = new Set([
            fmtAng(d1 + d2, ansM),
            fmtAng(ansD, (ansM + 10) % 60),
            fmtAng(ansD + 1, ansM),
            fmtAng(ansD - 1, (ansM + 20) % 60)
          ]);
          dSet.delete(ans);
          return {
            question: `Izračunaj zbir uglova: ${d1}° ${m1}' + ${d2}° ${m2}'.`,
            answer: ans,
            distractors: [...dSet].slice(0, 3),
            explanation: `Sabiramo minute: ${m1}' + ${m2}' = ${totalM}' = 1° ${ansM}', pa dodajemo stepenima: ${d1}° + ${d2}° + 1° = ${ansD}° ${ansM}'.`
          };
        }
        const d2 = randInt(22, 64);
        const m2 = pick([15, 20, 25, 35, 40, 45]);
        const ansD = 89 - d2;
        const ansM = 60 - m2;
        const fmtAng = (dg, mn) => `${dg}° ${mn}'`;
        const ans = fmtAng(ansD, ansM);
        const dSet = new Set([
          fmtAng(90 - d2, ansM),
          fmtAng(ansD, (ansM + 10) % 60),
          fmtAng(ansD - 1, ansM),
          fmtAng(90 - d2, m2)
        ]);
        dSet.delete(ans);
        return {
          question: `Izračunaj razliku uglova: 90° − ${d2}° ${m2}'.`,
          answer: ans,
          distractors: [...dSet].slice(0, 3),
          explanation: `90° zapišemo kao 89° 60', pa oduzimamo: (89° − ${d2}°) i (60' − ${m2}') = ${ans}.`
        };
      }
    ],

    g5_razlomci_sabiranje: [
      () => {
        const pairs = [[1, 2, 1, 3], [1, 2, 1, 4], [2, 3, 1, 6], [3, 4, 1, 8], [1, 3, 1, 6], [2, 5, 3, 10], [3, 5, 1, 10], [1, 4, 1, 6], [2, 3, 1, 4]];
        const [n1, d1, n2, d2] = pick(pairs);
        const common = lcm(d1, d2);
        const num = n1 * (common / d1) + n2 * (common / d2);
        const ans = fracStr(num, common);
        const distractors = uniqueFracDistractors(num, common, [
          [num + 1, common],
          [Math.max(1, num - 1), common],
          [n1 + n2, d1 + d2],
          [num + 2, common],
          [Math.max(1, num - 2), common]
        ], false);
        return {
          question: `Izračunaj: ${n1}/${d1} + ${n2}/${d2}.`,
          answer: ans,
          distractors,
          explanation: `Svedemo na zajednički imenilac NZS(${d1}, ${d2}) = ${common}: ${n1 * (common / d1)}/${common} + ${n2 * (common / d2)}/${common} = ${ans}.`
        };
      },
      () => {
        const a = randInt(12, 65) / 10;
        const b = randInt(11, 45) / 10;
        const ans = Number((a + b).toFixed(1));
        const dSet = new Set([fmtDec(ans + 1, 1), fmtDec(ans - 0.1, 1), fmtDec(ans + 0.2, 1), fmtDec(ans + 0.5, 1)]);
        dSet.delete(fmtDec(ans, 1));
        return {
          question: `Izračunaj zbir decimalnih brojeva: ${fmtDec(a, 1)} + ${fmtDec(b, 1)}.`,
          answer: fmtDec(ans, 1),
          distractors: [...dSet].slice(0, 3),
          explanation: `${fmtDec(a, 1)} + ${fmtDec(b, 1)} = ${fmtDec(ans, 1)}.`
        };
      }
    ],

    g5_osna_simetrija: [
      () => {
        const items = [
          { q: 'Koliko osa simetrije ima kvadrat?', a: '4', d: ['2', '1', '8'], e: 'Kvadrat ima 4 ose simetrije (dve dijagonale i dve simetrale stranica).' },
          { q: 'Koliko osa simetrije ima jednakostraničan trougao?', a: '3', d: ['1', '2', '6'], e: 'Jednakostraničan trougao ima tačno 3 ose simetrije.' },
          { q: 'Koliko osa simetrije ima krug?', a: 'Beskonačno mnogo', d: ['2', '4', '1'], e: 'Svaka prava kroz centar kruga je njegova osa simetrije.' },
          { q: 'Simetrala duži je prava koja prolazi kroz središte duži i sa njom gradi ugao od:', a: '90°', d: ['45°', '60°', '180°'], e: 'Simetrala duži je normalna na duž (ugao 90°) u njenom središtu.' }
        ];
        const it = pick(items);
        return { question: it.q, answer: it.a, distractors: it.d, explanation: it.e };
      }
    ],

    g5_razlomci_mnozenje: [
      () => {
        const pairs = [[2, 3, 3, 4], [3, 5, 5, 6], [4, 7, 7, 8], [2, 5, 5, 8], [3, 4, 2, 9], [5, 6, 3, 10]];
        const [n1, d1, n2, d2] = pick(pairs);
        const num = n1 * n2;
        const den = d1 * d2;
        const ans = fracStr(num, den);
        const distractors = uniqueFracDistractors(num, den, [
          [n1 * d2, d1 * n2],
          [num + 1, den],
          [n1 + n2, d1 + d2],
          [num + 2, den]
        ], false);
        return {
          question: `Izračunaj proizvod: ${n1}/${d1} · ${n2}/${d2}.`,
          answer: ans,
          distractors,
          explanation: `Množimo brojilac sa brojiocem i imenilac sa imeniocem, uz skraćivanje ⇒ ${ans}.`
        };
      },
      () => {
        const pairs = [[2, 3, 4, 9], [3, 4, 9, 8], [2, 5, 4, 15], [3, 5, 9, 10], [5, 6, 15, 8], [4, 7, 8, 21]];
        const [n1, d1, n2, d2] = pick(pairs);
        const num = n1 * d2;
        const den = d1 * n2;
        const ans = fracStr(num, den);
        const allowWhole = (den / gcd(num, den)) === 1;
        const distractors = uniqueFracDistractors(num, den, [
          [n1 * n2, d1 * d2],
          [den, num],
          [num + 1, den],
          [Math.max(1, num - 1), den]
        ], allowWhole);
        return {
          question: `Izračunaj količnik: ${n1}/${d1} : ${n2}/${d2}.`,
          answer: ans,
          distractors,
          explanation: `Deljenje razlomkom svodi se na množenje njegovom recipročnom vrednošću: ${n1}/${d1} · ${d2}/${n2} = ${ans}.`
        };
      },
      () => {
        const a = randInt(2, 9);
        const b = pick([0.2, 0.3, 0.4, 0.5, 0.6, 0.8]);
        const ans = Number((a * b).toFixed(1));
        const dSet = new Set([fmtDec(ans * 10, 1), fmtDec(ans + 0.4, 1), fmtDec(Math.max(0.1, ans - 0.2), 1), fmtDec(ans + 1, 1)]);
        dSet.delete(fmtDec(ans, 1));
        return {
          question: `Koliko je ${a} · ${fmtDec(b, 1)}?`,
          answer: fmtDec(ans, 1),
          distractors: [...dSet].slice(0, 3),
          explanation: `${a} · ${fmtDec(b, 1)} = ${fmtDec(ans, 1)}.`
        };
      }
    ],

    g5_statistika_procenti_5: [
      () => {
        const pct = pick([10, 20, 25, 50, 75]);
        const base = pick([40, 80, 100, 120, 200]);
        const ans = (pct * base) / 100;
        const c = numChoices(ans, [-5, 5, -10, 10, 20], 2);
        return {
          question: `Koliko iznosi ${pct}% od ${base}?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `(${pct} / 100) · ${base} = ${ans}.`
        };
      },
      () => {
        const mean = randInt(4, 15);
        const d = randInt(1, 3);
        const nums = [mean - d, mean, mean + d];
        const c = numChoices(mean, [-2, -1, 1, 2], 1);
        return {
          question: `Izračunaj aritmetičku sredinu (prosek) brojeva ${nums.join(', ')}.`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `(${nums.join(' + ')}) : 3 = ${mean * 3} : 3 = ${mean}.`
        };
      }
    ],

    // ======================== 6. RAZRED (PLANOVI 25/26) ========================
    g6_celi_brojevi: [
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
      },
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
          { q: 'Koja od ponuđenih trojki brojeva NE MOŽE biti skup dužina stranica trougla?', a: '3 cm, 4 cm, 8 cm', d: ['3 cm, 4 cm, 5 cm', '5 cm, 5 cm, 8 cm', '6 cm, 7 cm, 10 cm'], e: 'Po nejednakosti trougla, zbir dve stranice mora biti veći od treće, a 3 + 4 = 7 < 8.' },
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
        const common = lcm(d1, d2);
        const num = n1 * (common / d1) + n2 * (common / d2);
        const ans = fracStr(num, common);
        const secondTerm = n2 < 0 ? `(${fracStr(n2, d2)})` : fracStr(n2, d2);
        const distractors = uniqueFracDistractors(num, common, [
          [-num, common],
          [n1 * (common / d1) - n2 * (common / d2), common],
          [n1 + n2, d1 + d2],
          [num + 1, common],
          [num - 1, common]
        ], true);
        return {
          question: `Izračunaj u skupu Q: ${fracStr(n1, d1)} + ${secondTerm}.`,
          answer: ans,
          distractors,
          explanation: `Svedemo na zajednički imenilac ${common} i saberemo brojioce ⇒ ${ans}.`
        };
      },
      () => {
        const a = pick([-2.5, -1.5, -0.5, -3.2, -4.4]);
        const b = pick([1.5, 2.5, 3.5, 1.2, 2.4]);
        const isSub = Math.random() < 0.45;
        const ans = Number((isSub ? a - b : a + b).toFixed(1));
        const dSet = new Set([fmtDec(-ans, 1), fmtDec(ans - 1, 1), fmtDec(ans + 1, 1), fmtDec(ans + 0.5, 1), fmtDec(ans - 0.5, 1)]);
        dSet.delete(fmtDec(ans, 1));
        return {
          question: isSub
            ? `Izračunaj u skupu Q: ${fmtDec(a, 1)} − ${fmtDec(b, 1)}.`
            : `Izračunaj u skupu Q: ${fmtDec(a, 1)} + ${fmtDec(b, 1)}.`,
          answer: fmtDec(ans, 1),
          distractors: [...dSet].slice(0, 3),
          explanation: isSub
            ? `${fmtDec(a, 1)} − ${fmtDec(b, 1)} = ${fmtDec(ans, 1)}.`
            : `${fmtDec(a, 1)} + ${fmtDec(b, 1)} = ${fmtDec(ans, 1)}.`
        };
      },
      () => {
        const isMul = Math.random() < 0.55;
        if (isMul) {
          const pairs = [[-2, 3, 3, 4], [-3, 5, -5, 6], [4, 7, -7, 8], [-2, 5, 5, 8], [-3, 4, -2, 9]];
          const [n1, d1, n2, d2] = pick(pairs);
          const num = n1 * n2;
          const den = d1 * d2;
          const ans = fracStr(num, den);
          const firstTerm = n1 < 0 ? `(${fracStr(n1, d1)})` : fracStr(n1, d1);
          const secondTerm = n2 < 0 ? `(${fracStr(n2, d2)})` : fracStr(n2, d2);
          const distractors = uniqueFracDistractors(num, den, [
            [-num, den],
            [n1 * d2, d1 * n2],
            [num + 1, den],
            [num - 1, den]
          ], false);
          return {
            question: `Izračunaj proizvod u skupu Q: ${firstTerm} · ${secondTerm}.`,
            answer: ans,
            distractors,
            explanation: `Primenimo pravilo znakova i skratimo razlomak ⇒ ${ans}.`
          };
        }
        const pairs = [[1, 2, 3, 4], [1, 3, 5, 6], [2, 5, 7, 10], [-1, 4, 1, 2], [-1, 3, 1, 6]];
        const [n1, d1, n2, d2] = pick(pairs);
        const common = lcm(d1, d2);
        const num = n1 * (common / d1) - n2 * (common / d2);
        const ans = fracStr(num, common);
        const distractors = uniqueFracDistractors(num, common, [
          [-num, common],
          [n1 * (common / d1) + n2 * (common / d2), common],
          [num + 1, common],
          [num - 1, common]
        ], true);
        return {
          question: `Izračunaj razliku u skupu Q: ${fracStr(n1, d1)} − ${fracStr(n2, d2)}.`,
          answer: ans,
          distractors,
          explanation: `Svedemo na zajednički imenilac ${common} i oduzmemo brojioce ⇒ ${ans}.`
        };
      }
    ],

    g6_jednacine_6: [
      () => {
        const k = randInt(2, 6);
        const x = randInt(-7, 8);
        const b = pick([-12, -10, -8, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 8, 10, 12]);
        const right = k * x + b;
        const c = numChoices(x, [-2, -1, 1, 2, -2 * x || 3]);
        return {
          question: `Reši jednačinu u skupu Q: ${fmtLin(k, b)} = ${fmtNum(right)}.`,
          answer: `x = ${c.answer}`,
          distractors: c.distractors.map((v) => `x = ${v}`),
          explanation: `${fmtLin(k, 0)} = ${fmtNum(right)} ${b > 0 ? `− ${b}` : `+ ${Math.abs(b)}`} = ${fmtNum(k * x)} ⇒ x = ${fmtNum(x)}.`
        };
      },
      () => {
        const k = randInt(2, 5);
        const lim = randInt(2, 7);
        const right = k * lim;
        return {
          question: `Reši nejednačinu u skupu Q: ${fmtLin(k, 0)} < ${right}.`,
          answer: `x < ${lim}`,
          distractors: [`x > ${lim}`, `x < ${lim + 1}`, `x ≤ ${lim}`],
          explanation: `Podelimo obe strane pozitivnim brojem ${k}: x < ${right} : ${k} ⇒ x < ${lim}.`
        };
      }
    ],

    g6_podudarnost_koord: [
      () => {
        const x = pick([-5, -3, -2, 2, 3, 5]);
        const y = pick([-4, -2, 2, 4, 6]);
        const quad = x > 0 && y > 0 ? 'I kvadrantu' : x < 0 && y > 0 ? 'II kvadrantu' : x < 0 && y < 0 ? 'III kvadrantu' : 'IV kvadrantu';
        const all = ['I kvadrantu', 'II kvadrantu', 'III kvadrantu', 'IV kvadrantu'];
        return {
          question: `U kom kvadrantu pravouglog koordinatnog sistema se nalazi tačka A(${fmtNum(x)}, ${fmtNum(y)})?`,
          answer: quad,
          distractors: all.filter((q) => q !== quad),
          explanation: `Pošto je x ${x > 0 ? '> 0' : '< 0'} i y ${y > 0 ? '> 0' : '< 0'}, tačka pripada ${quad}.`,
          diagram: { type: 'coord', x, y }
        };
      },
      () => {
        const items = [
          { q: 'Koji od ponuđenih NIJE stav podudarnosti trouglova?', a: 'UUU', d: ['SSS', 'SUS', 'USU'], e: 'Stavovi podudarnosti su SSS, SUS, USU i SSU (UUU daje sličnost, ne podudarnost).' },
          { q: 'Gde se nalazi centar opisane kružnice trougla?', a: 'U preseku simetrala stranica', d: ['U preseku simetrala uglova', 'U preseku visina', 'U preseku težišnih duži'], e: 'Svaka tačka na simetrali stranice jednako je udaljena od njenih krajeva, pa je presek centar opisane kružnice.' },
          { q: 'Gde se nalazi centar upisane kružnice trougla?', a: 'U preseku simetrala uglova', d: ['U preseku simetrala stranica', 'U preseku visina', 'Na polovini najduže stranice'], e: 'Presek simetrala unutrašnjih uglova trougla je centar upisane kružnice.' }
        ];
        const it = pick(items);
        return { question: it.q, answer: it.a, distractors: it.d, explanation: it.e };
      }
    ],

    g6_proporcionalnost_6: [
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
      },
      () => {
        const workers1 = pick([2, 3, 4]);
        const days1 = pick([6, 8, 12]);
        const total = workers1 * days1;
        const workers2 = workers1 * 2;
        const ans = total / workers2;
        const c = numChoices(ans, [days1 * 2 - ans, -1, 1, 2], 1, ' dana');
        return {
          question: `Ako ${workers1} radnika završe posao za ${days1} dana, za koliko dana će isti posao završiti ${workers2} radnika radeći istim tempom?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `Radi se o obrnutoj proporcionalnosti — dvostruko više radnika završiće posao za dvostruko manje vremena: ${days1} : 2 = ${ans} dana.`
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
          explanation: `Susedni uglovi paralelograma su suplementni (zbir 180°): 180° − ${a}° = ${ans}°.`,
          diagram: { type: 'parallelogram', alpha: a }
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
        const a = randInt(3, 8) * 2;
        const h = randInt(4, 12);
        const ans = (a * h) / 2;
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
      },
      () => {
        const a = randInt(5, 14);
        const h = randInt(3, 10);
        const ans = a * h;
        const c = numChoices(ans, [Math.floor(ans / 2) - ans, 2 * (a + h) - ans, -a, a, 6], 4, ' cm²');
        return {
          question: `Osnovica paralelograma je a = ${a} cm, a odgovarajuća visina h = ${h} cm. Izračunaj površinu paralelograma.`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `Površina paralelograma je P = a · h = ${a} · ${h} = ${ans} cm².`,
          diagram: { type: 'parallelogram', a, h }
        };
      },
      () => {
        const b = randInt(4, 9);
        const a = b + pick([2, 4, 6, 8]);
        const h = randInt(3, 9);
        const ans = ((a + b) * h) / 2;
        const c = numChoices(ans, [(a + b) * h - ans, a * h - ans, -4, 4, 6], 4, ' cm²');
        return {
          question: `Osnovice trapeza su a = ${a} cm i b = ${b} cm, a visina je h = ${h} cm. Izračunaj površinu trapeza.`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `P = ((a + b) / 2) · h = ((${a} + ${b}) / 2) · ${h} = ${(a + b) / 2} · ${h} = ${ans} cm².`,
          diagram: { type: 'trapezoid', a, b, h }
        };
      }
    ],

    // ======================== 7. RAZRED (PLANOVI 25/26) ========================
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

    g7_proporcije_7: [
      () => {
        const k = randInt(3, 8);
        const a = 2;
        const b = 3;
        const cVal = 5;
        const total = (a + b + cVal) * k;
        const ans = b * k;
        const ch = numChoices(ans, [a * k - ans, cVal * k - ans, -k, k, 2], 2);
        return {
          question: `Tri broja su u produženoj proporciji 2 : 3 : 5, a njihov zbir je ${total}. Koliki je srednji broj?`,
          answer: ch.answer,
          distractors: ch.distractors,
          explanation: `2k + 3k + 5k = ${total} ⇒ 10k = ${total} ⇒ k = ${k}, pa je srednji broj 3 · ${k} = ${ans}.`
        };
      },
      () => {
        const k = pick([-4, -3, -2, 2, 3, 4, 5]);
        const x = randInt(2, 6);
        const y = k * x;
        const ch = numChoices(y, [-k, k, -y || 2, 2]);
        return {
          question: `Kod funkcije direktne proporcionalnosti y = ${fmtNum(k)}x, kolika je vrednost y za x = ${x}?`,
          answer: ch.answer,
          distractors: ch.distractors,
          explanation: `Uvrstimo x = ${x}: y = ${fmtNum(k)} · ${x} = ${fmtNum(y)}.`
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

    g7_stepeni: [
      () => {
        const m = randInt(2, 6);
        const n = randInt(2, 5);
        const ans = `x${sup(m + n)}`;
        const diffExp = Math.abs(m - n);
        const dSet = new Set([
          `x${sup(m * n)}`,
          `2x${sup(m + n)}`,
          diffExp >= 2 ? `x${sup(diffExp)}` : `x${sup(m + n - 1)}`,
          `x${sup(m + n + 1)}`,
          `x${sup(m + n + 2)}`
        ]);
        dSet.delete(ans);
        return {
          question: `Uprosti proizvod stepena: x${sup(m)} · x${sup(n)}.`,
          answer: ans,
          distractors: [...dSet].slice(0, 3),
          explanation: `Pri množenju stepena jednakih osnova izložioci se sabiraju: ${m} + ${n} = ${m + n}.`
        };
      },
      () => {
        const n = randInt(2, 5);
        const diff = randInt(2, 5);
        const m = n + diff;
        const ans = `x${sup(diff)}`;
        const dSet = new Set([
          `x${sup(m + n)}`,
          `x${sup(diff + 1)}`,
          diff > 2 ? `x${sup(diff - 1)}` : `x${sup(diff + 2)}`,
          `x${sup(m * n)}`
        ]);
        dSet.delete(ans);
        return {
          question: `Uprosti količnik stepena (x ≠ 0): x${sup(m)} : x${sup(n)}.`,
          answer: ans,
          distractors: [...dSet].slice(0, 3),
          explanation: `Pri deljenju stepena jednakih osnova izložioci se oduzimaju: ${m} − ${n} = ${diff}.`
        };
      },
      () => {
        const m = randInt(2, 4);
        const n = randInt(2, 4);
        const ans = `a${sup(m * n)}`;
        const dSet = new Set([`a${sup(m + n)}`, `${n}a${sup(m)}`, `a${sup(m * n + 1)}`, `a${sup(m * n - 1)}`]);
        dSet.delete(ans);
        return {
          question: `Uprosti stepen stepena: (a${sup(m)})${sup(n)}.`,
          answer: ans,
          distractors: [...dSet].slice(0, 3),
          explanation: `Kod stepena stepena izložioci se množe: ${m} · ${n} = ${m * n}.`
        };
      },
      () => {
        const d = randInt(2, 9);
        const p = randInt(3, 6);
        const val = d * Math.pow(10, p);
        const ans = `${d} · 10${sup(p)}`;
        const dSet = new Set([`${d} · 10${sup(p - 1)}`, `${d} · 10${sup(p + 1)}`, `${d * 10} · 10${sup(p)}`, `10 · ${d}${sup(p)}`]);
        dSet.delete(ans);
        return {
          question: `Zapiši broj ${fmtBig(val)} u standardnom zapisu.`,
          answer: ans,
          distractors: [...dSet].slice(0, 3),
          explanation: `${fmtBig(val)} = ${d} · 10${sup(p)}.`
        };
      }
    ],

    g7_mnogougao: [
      () => {
        const n = pick([5, 6, 7, 8, 9, 10]);
        const polyNom = { 5: 'petougao', 6: 'šestougao', 7: 'sedmougao', 8: 'osmougao', 9: 'devetougao', 10: 'desetougao' };
        const polyGen = { 5: 'petougla', 6: 'šestougla', 7: 'sedmougla', 8: 'osmougla', 9: 'devetougla', 10: 'desetougla' };
        const askDiag = Math.random() < 0.5;
        if (askDiag) {
          const ans = (n * (n - 3)) / 2;
          const c = numChoices(ans, [n - 3 - ans, n * (n - 3) - ans, -2, 2, 4], 2);
          return {
            question: `Koliko ukupno dijagonala ima konveksan ${polyNom[n]}?`,
            answer: c.answer,
            distractors: c.distractors,
            explanation: `D = n · (n − 3) / 2 = ${n} · ${n - 3} / 2 = ${ans}.`
          };
        }
        const ans = (n - 2) * 180;
        const c = numChoices(ans, [-180, 180, -90, 360], 180, '°');
        return {
          question: `Koliki je zbir unutrašnjih uglova ${polyGen[n]}?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `S = (n − 2) · 180° = (${n} − 2) · 180° = ${n - 2} · 180° = ${ans}°.`
        };
      },
      () => {
        const items = [
          { q: 'Kako se zove tačka preseka visina trougla?', a: 'Ortocentar', d: ['Težište', 'Centar opisane kružnice', 'Centar upisane kružnice'], e: 'Presek sve tri visine trougla naziva se ortocentar.' },
          { q: 'Kako se zove tačka preseka težišnih duži trougla?', a: 'Težište', d: ['Ortocentar', 'Poluprečnik', 'Simetrala'], e: 'Težišne duži se seku u jednoj tački koja se zove težište.' }
        ];
        const it = pick(items);
        return { question: it.q, answer: it.a, distractors: it.d, explanation: it.e };
      }
    ],

    g7_polinomi_uvod: [
      () => {
        const a = randInt(2, 5);
        const b = randInt(1, 5);
        const cVal = randInt(1, 7);
        const addC = Math.random() < 0.5;
        const x = pick([2, 3]);
        const ans = a * x * x + b * x + (addC ? cVal : -cVal);
        const linPart = fmtLin(b, addC ? cVal : -cVal);
        const ch = numChoices(ans, [-4, -2, 2, 4, a * x + b * x + (addC ? cVal : -cVal) - ans]);
        return {
          question: `Odredi vrednost polinoma P(x) = ${a}x² + ${linPart} za x = ${x}.`,
          answer: ch.answer,
          distractors: ch.distractors,
          explanation: `P(${x}) = ${a} · ${x}² + ${b === 1 ? x : `${b} · ${x}`} ${addC ? `+ ${cVal}` : `− ${cVal}`} = ${a * x * x} + ${b * x} ${addC ? `+ ${cVal}` : `− ${cVal}`} = ${ans}.`
        };
      },
      () => {
        const a = randInt(2, 7);
        const b = randInt(2, 6);
        const ans = `${a + b}x`;
        const diff = Math.abs(a - b);
        const dSet = new Set([`${a * b}x`, `${a + b}x²`, diff >= 2 ? `${diff}x` : `${a + b - 1}x`, `${a + b + 1}x`]);
        dSet.delete(ans);
        return {
          question: `Sredi zbir sličnih monoma: ${a}x + ${b}x.`,
          answer: ans,
          distractors: [...dSet].slice(0, 3),
          explanation: `Sabiramo koeficijente uz x: (${a} + ${b})x = ${ans}.`
        };
      },
      () => {
        const a = randInt(2, 5);
        const b = randInt(2, 5);
        const cVal = pick([-5, -4, -3, -2, 2, 3, 4, 5]);
        const ans = fmtLin(a * b, a * cVal);
        const dSet = new Set([
          fmtLin(a * b, cVal),
          fmtLin(a + b, a * cVal),
          fmtLin(a * b, -a * cVal),
          fmtLin(a * b, a * cVal + a)
        ]);
        dSet.delete(ans);
        return {
          question: `Izvrši množenje i oslobodi se zagrade: ${a}(${fmtLin(b, cVal)}).`,
          answer: ans,
          distractors: [...dSet].slice(0, 3),
          explanation: `Množimo svaki član u zagradi brojem ${a}: ${a} · ${b}x ${cVal > 0 ? `+ ${a} · ${cVal}` : `− ${a} · ${Math.abs(cVal)}`} = ${ans}.`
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
      },
      () => {
        const per = randInt(20, 65);
        const ans = per * 2;
        const c = numChoices(ans, [-10, 10, per - ans, 20], 10, '°');
        return {
          question: `Periferijski ugao nad jednim kružnim lukom iznosi ${per}°. Koliki je odgovarajući centralni ugao?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `Centralni ugao je dvostruko veći od periferijskog nad istim lukom: 2 · ${per}° = ${ans}°.`,
          diagram: { type: 'circle_angles', per }
        };
      },
      () => {
        const configs = [
          { alpha: 60, r: 6 },
          { alpha: 60, r: 9 },
          { alpha: 60, r: 12 },
          { alpha: 90, r: 4 },
          { alpha: 90, r: 6 },
          { alpha: 90, r: 8 },
          { alpha: 90, r: 10 },
          { alpha: 120, r: 3 },
          { alpha: 120, r: 6 },
          { alpha: 120, r: 9 },
          { alpha: 180, r: 4 },
          { alpha: 180, r: 5 },
          { alpha: 180, r: 6 }
        ];
        const { alpha, r } = pick(configs);
        const coef = (2 * r * alpha) / 360;
        const c = numChoices(coef, [2 * r - coef, -1, 1, 2, coef], 2, 'π cm');
        return {
          question: `Izračunaj dužinu kružnog luka kruga poluprečnika r = ${r} cm kome odgovara centralni ugao α = ${alpha}° (izraženo preko π).`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `l = (2 · r · π · α) / 360° = (2 · ${r} · π · ${alpha}°) / 360° = ${coef}π cm.`,
          diagram: { type: 'circle', r }
        };
      }
    ],

    g7_obrada_podataka_7: [
      () => {
        const mean = randInt(5, 16);
        const d1 = randInt(1, 4);
        const d2 = randInt(2, 5);
        const nums = [mean - d1, mean + d1, mean - d2, mean + d2];
        const c = numChoices(mean, [-2, -1, 1, 2], 1);
        return {
          question: `Izračunaj aritmetičku sredinu (srednju vrednost) podataka: ${nums.join(', ')}.`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `Zbir je ${mean * 4}, a ima 4 podatka: ${mean * 4} : 4 = ${mean}.`
        };
      },
      () => {
        const items = [
          { q: 'Odredi medijanu uređenog niza brojeva: 4, 7, 11, 15, 22.', a: '11', d: ['7', '15', '12'], e: 'Medijana je srednji član uređenog niza, a to je 11.' },
          { q: 'Šta je MOD skupa podataka: 3, 5, 5, 6, 8, 5, 9?', a: '5', d: ['6', '3', '8'], e: 'Mod je vrednost koja se najčešće ponavlja — broj 5 se pojavljuje 3 puta.' }
        ];
        const it = pick(items);
        return { question: it.q, answer: it.a, distractors: it.d, explanation: it.e };
      }
    ],

    // ======================== 8. RAZRED (PLANOVI 25/26) ========================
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
      },
      () => {
        const a = randInt(2, 6);
        const b = randInt(3, 8);
        const k = randInt(2, 4);
        const cSeg = a * k;
        const ans = b * k;
        const ch = numChoices(ans, [-k, k, b + k - ans, -2, 2], 2, ' cm');
        return {
          question: `Po Talesovoj teoremi, dve paralelne prave seku krake ugla tako da su odsečci na jednom kraku OA = ${a} cm i AB = ${b} cm. Ako je na drugom kraku OA' = ${cSeg} cm, kolika je dužina odsečka A'B'?`,
          answer: ch.answer,
          distractors: ch.distractors,
          explanation: `Po Talesovoj teoremi OA : AB = OA' : A'B', pa je ${a} : ${b} = ${cSeg} : x ⇒ x = ${ans} cm.`
        };
      }
    ],

    g8_tacka_prava_ravan: [
      () => {
        const items = [
          { q: 'Koliko je najmanje nekolinearnih tačaka potrebno da bi se jedinstveno odredila ravan u prostoru?', a: '3', d: ['2', '4', '1'], e: 'Tri nekolinearne tačke jedinstveno određuju jednu ravan.' },
          { q: 'Kako se zovu dve prave u prostoru koje se ne seku i ne leže u istoj ravni?', a: 'Mimoilazne prave', d: ['Paralelne prave', 'Normalne prave', 'Prave koje se seku'], e: 'Prave u prostoru koje nemaju zajedničkih tačaka i nisu u istoj ravni su mimoilazne.' },
          { q: 'Koliko ivica ima kocka (pravilan heksaedar)?', a: '12', d: ['6', '8', '16'], e: 'Kocka ima 6 strana, 8 temena i 12 ivica.' },
          { q: 'Koji je odnos broja temena (T), ivica (I) i strana (S) konveksnog poliedra po Ojlerovoj formuli?', a: 'T + S − I = 2', d: ['T + I − S = 2', 'T + S + I = 2', 'S − T + I = 2'], e: 'Ojlerova teorema za poliedre glasi: T + S − I = 2.' }
        ];
        const it = pick(items);
        return { question: it.q, answer: it.a, distractors: it.d, explanation: it.e };
      },
      () => {
        const triples = [[3, 4, 5], [6, 8, 10], [5, 12, 13]];
        const [h, proj, len] = pick(triples);
        const c = numChoices(proj, [-1, 1, 2, len - proj], 2, ' cm');
        return {
          question: `Duž dužine ${len} cm ima jedan kraj u ravni, a drugi na rastojanju ${h} cm od ravni. Kolika je dužina njene ortogonalne projekcije na tu ravan?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `Duž, visina i projekcija čine pravougli trougao: p² = ${len}² − ${h}² = ${proj * proj} ⇒ p = ${proj} cm.`
        };
      }
    ],

    g8_jednacine_nejednacine_8: [
      () => {
        const a = randInt(3, 7);
        const b = randInt(1, a - 1);
        const x = randInt(-6, 7);
        const cVal = pick([-8, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 8]);
        const dVal = (a - b) * x + cVal;
        const ch = numChoices(x, [-2, -1, 1, 2, -x || 3]);
        return {
          question: `Reši linearnu jednačinu: ${fmtLin(a, cVal)} = ${fmtLin(b, dVal)}.`,
          answer: `x = ${ch.answer}`,
          distractors: ch.distractors.map((v) => `x = ${v}`),
          explanation: `(${a} − ${b})x = ${fmtNum(dVal - cVal)} ⇒ ${fmtLin(a - b, 0)} = ${fmtNum((a - b) * x)} ⇒ x = ${fmtNum(x)}.`
        };
      },
      () => {
        const k = randInt(2, 5);
        const lim = randInt(2, 6);
        const right = -k * lim;
        return {
          question: `Reši nejednačinu: ${fmtLin(-k, 0)} ≥ ${fmtNum(right)}.`,
          answer: `x ≤ ${lim}`,
          distractors: [`x ≥ ${lim}`, `x ≤ −${lim}`, `x ≥ −${lim}`],
          explanation: `Pri deljenju negativnim brojem −${k} znak nejednakosti se okreće: x ≤ ${lim}.`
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
            : `P = 2B + M = 2 · ${a * a} + 4 · ${a} · ${h} = ${2 * a * a} + ${4 * a * h} = ${ans} cm².`,
          diagram: { type: 'prism_pyramid', shape: 'prism', a, h, hLabel: 'H' }
        };
      }
    ],

    g8_piramida: [
      () => {
        const validPyramids = [
          { a: 6, H: 4, ap: 5 },
          { a: 12, H: 8, ap: 10 },
          { a: 10, H: 12, ap: 13 },
          { a: 16, H: 15, ap: 17 },
          { a: 18, H: 12, ap: 15 }
        ];
        const { a, H } = pick(validPyramids);
        const ans = (a * a * H) / 3;
        const c = numChoices(ans, [a * a * H - ans, -12, 12, 24], 12, ' cm³');
        return {
          question: `Pravilna četvorostrana piramida ima osnovnu ivicu a = ${a} cm i visinu H = ${H} cm. Izračunaj zapreminu piramide.`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `V = (B · H) / 3 = (${a}² · ${H}) / 3 = ${a * a * H} / 3 = ${ans} cm³.`,
          diagram: { type: 'prism_pyramid', shape: 'pyramid', a, h: H, hLabel: 'H' }
        };
      },
      () => {
        const validPyramids = [
          { a: 6, H: 4, ap: 5 },
          { a: 12, H: 8, ap: 10 },
          { a: 10, H: 12, ap: 13 },
          { a: 16, H: 15, ap: 17 },
          { a: 18, H: 12, ap: 15 }
        ];
        const { a, ap } = pick(validPyramids);
        const ans = a * a + 2 * a * ap;
        const c = numChoices(ans, [2 * a * ap - ans, -a, a, 20], 10, ' cm²');
        return {
          question: `Osnovna ivica pravilne četvorostrane piramide je a = ${a} cm, a apotema h = ${ap} cm. Kolika je njena površina?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `P = B + M = a² + 4 · (a · h / 2) = ${a * a} + ${2 * a * ap} = ${ans} cm².`,
          diagram: { type: 'prism_pyramid', shape: 'pyramid', a, h: ap }
        };
      }
    ],

    g8_linearna_funkcija: [
      () => {
        const k = pick([-3, -2, -1, 1, 2, 3, 4]);
        const n = randInt(-6, 6);
        const x = randInt(-3, 4);
        const y = k * x + n;
        const expr = fmtLin(k, n);
        const nTail = n === 0 ? '' : n > 0 ? ` + ${n}` : ` − ${Math.abs(n)}`;
        const xStr = x < 0 ? `(${fmtNum(x)})` : String(x);
        const c = numChoices(y, [-2, -1, 1, 2, -k || 3]);
        return {
          question: `Za linearnu funkciju y = ${expr}, izračunaj vrednost y za x = ${fmtNum(x)}.`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `Uvrstimo x = ${fmtNum(x)}: y = ${fmtNum(k)} · ${xStr}${nTail} = ${fmtNum(y)}.`
        };
      },
      () => {
        const k = pick([2, 3, 4, -2, -3]);
        const root = randInt(-4, 4);
        const n = -k * root;
        const expr = fmtLin(k, n);
        const c = numChoices(root, [-2, -1, 1, 2, -root || 3]);
        return {
          question: `Odredi nulu linearne funkcije y = ${expr}.`,
          answer: `x = ${c.answer}`,
          distractors: c.distractors.map((v) => `x = ${v}`),
          explanation: `Nula funkcije se dobija iz y = 0: ${expr} = 0 ⇒ x = ${fmtNum(root)}.`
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
      },
      () => {
        const x = randInt(2, 8);
        const y = randInt(1, 7);
        const k = pick([2, 3]);
        const s1 = k * x + y;
        const s2 = x + y;
        const askX = Math.random() < 0.5;
        const ans = askX ? x : y;
        const c = numChoices(ans, [-2, -1, 1, 2, (askX ? y : x) - ans || 3], 0);
        return {
          question: `Reši sistem jednačina: ${k}x + y = ${s1} i x + y = ${s2}. Koliko iznosi ${askX ? 'x' : 'y'}?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `Oduzimanjem druge jednačine od prve dobijamo ${fmtLin(k - 1, 0)} = ${s1 - s2} ⇒ x = ${x}, a zatim y = ${s2} − ${x} = ${y}.`
        };
      }
    ],

    g8_valjak_kupa: [
      () => {
        const r = randInt(3, 7);
        const h = randInt(3, 9);
        const vol = r * r * h;
        const c = numChoices(vol, [2 * r * h - vol, r * h - vol, vol, r * h], 6, 'π cm³');
        return {
          question: `Valjak ima poluprečnik osnove r = ${r} cm i visinu H = ${h} cm. Kolika je zapremina valjka?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `V = r² · π · H = ${r}² · π · ${h} = ${vol}π cm³.`
        };
      },
      () => {
        const r = pick([3, 6]);
        const h = pick([3, 6, 9]);
        const vol = (r * r * h) / 3;
        const c = numChoices(vol, [r * r * h - vol, vol, r * r, -r * r, 6], 4, 'π cm³');
        return {
          question: `Kupa ima poluprečnik osnove r = ${r} cm i visinu H = ${h} cm. Kolika je njena zapremina?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `V = (r² · π · H) / 3 = (${r * r} · ${h} / 3)π = ${vol}π cm³.`
        };
      },
      () => {
        const askCone = Math.random() < 0.55;
        if (askCone) {
          const triples = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17]];
          const [r, H, s] = pick(triples);
          const coef = r * (r + s);
          const c = numChoices(coef, [r * s - coef, r * (r + H) - coef, r * H - coef, 2 * r, -2 * r], 6, 'π cm²');
          return {
            question: `Prava kupa ima poluprečnik osnove r = ${r} cm i visinu H = ${H} cm. Kolika je površina kupe (izraženo preko π)?`,
            answer: c.answer,
            distractors: c.distractors,
            explanation: `Izvodnica je s = √(${r}² + ${H}²) = ${s} cm, pa je P = r²π + r·s·π = (${r * r} + ${r * s})π = ${coef}π cm².`
          };
        }
        const r = randInt(3, 7);
        const H = randInt(3, 9);
        const coef = 2 * r * (r + H);
        const c = numChoices(coef, [2 * r * H - coef, r * (r + H) - coef, -2 * r, 2 * r, 4 * r], 8, 'π cm²');
        return {
          question: `Valjak ima poluprečnik osnove r = ${r} cm i visinu H = ${H} cm. Kolika je površina valjka (izraženo preko π)?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `P = 2B + M = 2r²π + 2rHπ = (${2 * r * r} + ${2 * r * H})π = ${coef}π cm².`
        };
      }
    ],

    g8_lopta_zavrsni: [
      () => {
        const r = pick([3, 6, 9]);
        const askVol = Math.random() < 0.5;
        if (!askVol) {
          const coef = 4 * r * r;
          const c = numChoices(coef, [r * r - coef, 2 * r * r - coef, 4 * r - coef, coef, 12], 6, 'π cm²');
          return {
            question: `Kolika je površina lopte poluprečnika r = ${r} cm?`,
            answer: c.answer,
            distractors: c.distractors,
            explanation: `Površina lopte je P = 4 · r² · π = 4 · ${r * r}π = ${coef}π cm².`
          };
        }
        const vol = (4 * r * r * r) / 3;
        const c = numChoices(vol, [4 * r * r - vol, r * r * r - vol, -Math.round(vol / 2), vol, 12], 6, 'π cm³');
        return {
          question: `Kolika je zapremina lopte poluprečnika r = ${r} cm?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `Zapremina lopte je V = (4/3) · r³ · π = (4/3) · ${r * r * r}π = ${vol}π cm³.`
        };
      },
      () => {
        const mode = pick(['discount', 'ratio_cone_cyl', 'linear_word']);
        if (mode === 'discount') {
          const price = pick([800, 1200, 1500, 2000, 2500, 3000]);
          const pct = pick([10, 20, 25]);
          const disc = (price * pct) / 100;
          const ans = price - disc;
          const c = numChoices(ans, [disc - ans, disc, -100, 100], 100);
          return {
            question: `Završni ispit: Patike koštaju ${fmtBig(price)} dinara, a zatim su snižene za ${pct}%. Kolika je nova cena?`,
            answer: `${fmtBig(ans)} din.`,
            distractors: c.distractors.map((v) => `${fmtBig(Number(v))} din.`),
            explanation: `Popust je ${pct}% od ${fmtBig(price)} = ${fmtBig(disc)} din., pa je nova cena ${fmtBig(price)} − ${fmtBig(disc)} = ${fmtBig(ans)} din.`
          };
        }
        if (mode === 'ratio_cone_cyl') {
          const vCyl = pick([36, 48, 60, 72, 90, 120]);
          const ans = vCyl / 3;
          const c = numChoices(ans, [vCyl / 2 - ans, vCyl - ans, -6, 6], 4, ' cm³');
          return {
            question: `Završni ispit: Valjak i kupa imaju jednake osnove i jednake visine. Ako je zapremina valjka ${vCyl} cm³, kolika je zapremina kupe?`,
            answer: c.answer,
            distractors: c.distractors,
            explanation: `Zapremina kupe je trećina zapremine valjka iste osnove i visine: ${vCyl} : 3 = ${ans} cm³.`
          };
        }
        const x = randInt(8, 22);
        const diff = randInt(4, 12);
        const sum = 2 * x + diff;
        const c = numChoices(x, [diff, -2, 2, 1, -1], 2);
        return {
          question: `Završni ispit: Zbir dva broja je ${sum}, a jedan je za ${diff} veći od drugog. Koliki je manji broj?`,
          answer: c.answer,
          distractors: c.distractors,
          explanation: `Ako je manji broj x, onda je x + (x + ${diff}) = ${sum} ⇒ 2x = ${sum - diff} ⇒ x = ${x}.`
        };
      }
    ]
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = UPPER_GENERATORS;
  } else {
    root.UPPER_GENERATORS = UPPER_GENERATORS;
  }
})(typeof window !== 'undefined' ? window : globalThis);
