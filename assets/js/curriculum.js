/* ============================================================
   Matematička potera — Godišnji plan i program gradiva (1–8. razred)
   Stariji razredi (5–8. razred) usklađeni tačno po godišnjim i mesečnim
   operativnim planovima (PLANOVI 25/26: Klett 5–7, Kreativni centar 8).
   Školska godina: 1. septembar – 20. jun (letnji raspust otključava ceo razred).
   ============================================================ */
(function (root) {
  'use strict';

  const MONTHS_SR = [
    'januar', 'februar', 'mart', 'april', 'maj', 'jun',
    'jul', 'avgust', 'septembar', 'oktobar', 'novembar', 'decembar'
  ];

  const MONTHS_GENITIVE_SR = [
    'januara', 'februara', 'marta', 'aprila', 'maja', 'juna',
    'jula', 'avgusta', 'septembra', 'oktobra', 'novembra', 'decembra'
  ];

  /**
   * Pretvara datum u indeks školskog dana od početka školske godine (1. septembar = 0).
   * Zimski raspust (1–18. januar) ostaje na kraju 1. polugodišta kako učenici ne bi
   * dobijali novo gradivo dok traje raspust.
   * Letnji raspust (21. jun – 31. avgust) vraća 300 (celo gradivo izabranog razreda otključano).
   */
  function getSchoolDayIndex(dateObj) {
    const d = dateObj instanceof Date && !Number.isNaN(dateObj.getTime()) ? dateObj : new Date();
    const m = d.getMonth() + 1; // 1..12
    const day = d.getDate();    // 1..31

    if (m === 7 || m === 8) return 300; // Letnji raspust
    if (m === 6 && day >= 21) return 300;

    const offsets = {
      9: 0,     // Septembar (30)
      10: 30,   // Oktobar (31)
      11: 61,   // Novembar (30)
      12: 91,   // Decembar (31) -> Dec 31 = 121
      1: 122,   // Januar
      2: 153,   // Februar
      3: 181,   // Mart
      4: 212,   // April
      5: 242,   // Maj
      6: 273    // Jun
    };

    if (m === 1 && day <= 18) {
      // Zimski raspust — gradivo ostaje na kraju 1. polugodišta
      return 121;
    }

    return (offsets[m] ?? 0) + (day - 1);
  }

  function unlockToSchoolDay(month, day) {
    const offsets = {
      9: 0, 10: 30, 11: 61, 12: 91,
      1: 122, 2: 153, 3: 181, 4: 212, 5: 242, 6: 273
    };
    return (offsets[month] ?? 0) + (day - 1);
  }

  function formatDateSerbian(dateObj) {
    const d = dateObj instanceof Date && !Number.isNaN(dateObj.getTime()) ? dateObj : new Date();
    return `${d.getDate()}. ${MONTHS_SR[d.getMonth()]} ${d.getFullYear()}.`;
  }

  function formatUnlockLabel(month, day) {
    if (month === 9 && day <= 5) return 'Početak godine (septembar)';
    const monthName = MONTHS_SR[month - 1] || '';
    const cap = monthName.charAt(0).toUpperCase() + monthName.slice(1);
    return `Od ${day}. ${MONTHS_GENITIVE_SR[month - 1]} (${cap})`;
  }

  function getSemesterInfo(dateObj) {
    const d = dateObj instanceof Date && !Number.isNaN(dateObj.getTime()) ? dateObj : new Date();
    const m = d.getMonth() + 1;
    const day = d.getDate();

    if (m === 7 || m === 8 || (m === 6 && day >= 21)) {
      return {
        label: 'Letnji raspust (celo gradivo razreda)',
        shortLabel: 'Letnji raspust',
        percent: 100
      };
    }
    if (m === 1 && day <= 18) {
      return {
        label: 'Zimski raspust (završeno 1. polugodište)',
        shortLabel: 'Zimski raspust',
        percent: 45
      };
    }
    const idx = getSchoolDayIndex(d);
    const pct = Math.max(5, Math.min(100, Math.round((idx / 285) * 100)));
    if (m >= 9 && m <= 12) {
      return {
        label: `1. polugodište (${MONTHS_SR[m - 1]})`,
        shortLabel: '1. polugodište',
        percent: pct
      };
    }
    return {
      label: `2. polugodište (${MONTHS_SR[m - 1]})`,
      shortLabel: '2. polugodište',
      percent: pct
    };
  }

  /**
   * 64 nastavne oblasti od 1. do 8. razreda osnovne škole.
   * Razredi 5–8 prate tačan mesečni raspored iz nastavnih planova (PLANOVI 25/26).
   */
  const CURRICULUM_TOPICS = [
    // ======================== 1. RAZRED ========================
    { id: 'g1_oblici_polozaji', grade: 1, title: 'Brojanje, poređenje i osnovni oblici', unlockMonth: 9, unlockDay: 1 },
    { id: 'g1_brojevi_do_10', grade: 1, title: 'Sabiranje i oduzimanje do 10', unlockMonth: 9, unlockDay: 25 },
    { id: 'g1_brojevi_do_20', grade: 1, title: 'Brojevi do 20 bez prelaza desetice', unlockMonth: 11, unlockDay: 15 },
    { id: 'g1_prelaz_desetice', grade: 1, title: 'Sabiranje i oduzimanje do 20 sa prelazom', unlockMonth: 1, unlockDay: 25 },
    { id: 'g1_brojevi_do_100', grade: 1, title: 'Desetice i brojevi do 100', unlockMonth: 3, unlockDay: 10 },
    { id: 'g1_sab_oduz_100', grade: 1, title: 'Sabiranje i oduzimanje do 100 bez prelaza', unlockMonth: 4, unlockDay: 15 },
    { id: 'g1_merenje_novac', grade: 1, title: 'Merenje dužine, vremena i novac', unlockMonth: 5, unlockDay: 15 },

    // ======================== 2. RAZRED ========================
    { id: 'g2_ponavljanje_100', grade: 2, title: 'Sabiranje i oduzimanje do 100 (osnovno)', unlockMonth: 9, unlockDay: 1 },
    { id: 'g2_sab_oduz_prelaz_100', grade: 2, title: 'Sabiranje i oduzimanje do 100 sa prelazom', unlockMonth: 10, unlockDay: 5 },
    { id: 'g2_mnozenje_uvod', grade: 2, title: 'Tablica množenja (2, 3, 4, 5 i 10)', unlockMonth: 11, unlockDay: 15 },
    { id: 'g2_mnozenje_celo', grade: 2, title: 'Tablica množenja do 100 (6, 7, 8 i 9)', unlockMonth: 1, unlockDay: 25 },
    { id: 'g2_deljenje', grade: 2, title: 'Tablično deljenje i redosled operacija', unlockMonth: 2, unlockDay: 20 },
    { id: 'g2_jednacine_2', grade: 2, title: 'Nepoznati broj u jednačinama', unlockMonth: 4, unlockDay: 1 },
    { id: 'g2_geometrija_mere_2', grade: 2, title: 'Prava, duž i merne jedinice', unlockMonth: 5, unlockDay: 1 },

    // ======================== 3. RAZRED ========================
    { id: 'g3_brojevi_do_1000', grade: 3, title: 'Brojevi do 1000 (mesne vrednosti i poređenje)', unlockMonth: 9, unlockDay: 1 },
    { id: 'g3_sab_oduz_1000', grade: 3, title: 'Sabiranje i oduzimanje do 1000', unlockMonth: 10, unlockDay: 5 },
    { id: 'g3_rimski_uglovi', grade: 3, title: 'Rimski brojevi, krug i vrste uglova', unlockMonth: 11, unlockDay: 15 },
    { id: 'g3_mnozenje_deljenje_1000', grade: 3, title: 'Množenje i deljenje jednocifrenim brojem', unlockMonth: 1, unlockDay: 25 },
    { id: 'g3_razlomci_uvod_3', grade: 3, title: 'Polovina, trećina, četvrtina i desetina', unlockMonth: 3, unlockDay: 15 },
    { id: 'g3_jednacine_3', grade: 3, title: 'Jednačine i nejednačine u 3. razredu', unlockMonth: 4, unlockDay: 15 },
    { id: 'g3_mere_vreme_3', grade: 3, title: 'Jedinice za masu, dužinu i vreme', unlockMonth: 5, unlockDay: 10 },

    // ======================== 4. RAZRED ========================
    { id: 'g4_veliki_brojevi', grade: 4, title: 'Prirodni brojevi do milion', unlockMonth: 9, unlockDay: 1 },
    { id: 'g4_sab_oduz_veliki', grade: 4, title: 'Sabiranje, oduzimanje i svojstva operacija', unlockMonth: 10, unlockDay: 5 },
    { id: 'g4_mnozenje_deljenje_dvocif', grade: 4, title: 'Množenje i deljenje dvocifrenim brojem', unlockMonth: 11, unlockDay: 15 },
    { id: 'g4_izrazi_jednacine_4', grade: 4, title: 'Brojevni izrazi i jednačine', unlockMonth: 1, unlockDay: 25 },
    { id: 'g4_pravougaonik_kvadrat', grade: 4, title: 'Obim i površina pravougaonika i kvadrata', unlockMonth: 3, unlockDay: 1 },
    { id: 'g4_kvadar_kocka', grade: 4, title: 'Kvadar i kocka (ivice, površina, zapremina)', unlockMonth: 4, unlockDay: 15 },
    { id: 'g4_razlomci_4', grade: 4, title: 'Razlomci istih imenilaca i mešoviti brojevi', unlockMonth: 5, unlockDay: 10 },

    // ======================== 5. RAZRED (PLANOVI 25/26 — Klett) ========================
    { id: 'g5_skupovi', grade: 5, title: 'Skupovi i skupovne operacije (unija, presek, razlika)', unlockMonth: 9, unlockDay: 1 },
    { id: 'g5_deljenje_deljivost', grade: 5, title: 'Deljenje sa ostatkom i pravila deljivosti (2, 3, 4, 5, 9, 25)', unlockMonth: 9, unlockDay: 22 },
    { id: 'g5_geometrija_uvod', grade: 5, title: 'Osnovni pojmovi geometrije (prava, duž, krug, translacija)', unlockMonth: 10, unlockDay: 10 },
    { id: 'g5_prosti_nzd_nzs', grade: 5, title: 'Prosti i složeni brojevi, NZD i NZS', unlockMonth: 11, unlockDay: 10 },
    { id: 'g5_razlomci_uvod', grade: 5, title: 'Pojam razlomka, skraćivanje, poređenje i decimalni zapis', unlockMonth: 12, unlockDay: 5 },
    { id: 'g5_uglovi', grade: 5, title: 'Ugao (vrste, merenje, uglovi na transverzali i paralelogramu)', unlockMonth: 1, unlockDay: 22 },
    { id: 'g5_razlomci_sabiranje', grade: 5, title: 'Sabiranje i oduzimanje razlomaka i decimalnih brojeva, jednačine', unlockMonth: 3, unlockDay: 1 },
    { id: 'g5_osna_simetrija', grade: 5, title: 'Osna simetrija (simetrala duži i simetrala ugla)', unlockMonth: 4, unlockDay: 1 },
    { id: 'g5_razlomci_mnozenje', grade: 5, title: 'Množenje i deljenje razlomaka i decimalnih brojeva', unlockMonth: 4, unlockDay: 20 },
    { id: 'g5_statistika_procenti_5', grade: 5, title: 'Aritmetička sredina, razmera i procenti', unlockMonth: 5, unlockDay: 28 },

    // ======================== 6. RAZRED (PLANOVI 25/26 — Klett) ========================
    { id: 'g6_celi_brojevi', grade: 6, title: 'Celi brojevi (suprotan broj, apsolutna vrednost i sve operacije)', unlockMonth: 9, unlockDay: 1 },
    { id: 'g6_trougao', grade: 6, title: 'Trougao (zbir uglova, uglovi na transverzali, nejednakost trougla)', unlockMonth: 10, unlockDay: 8 },
    { id: 'g6_racionalni', grade: 6, title: 'Racionalni brojevi (poređenje, decimalni zapis, +, −, ·)', unlockMonth: 11, unlockDay: 1 },
    { id: 'g6_jednacine_6', grade: 6, title: 'Deljenje racionalnih brojeva, jednačine i nejednačine u Q', unlockMonth: 12, unlockDay: 1 },
    { id: 'g6_podudarnost_koord', grade: 6, title: 'Podudarnost trouglova, konstrukcije i koordinatni sistem', unlockMonth: 1, unlockDay: 22 },
    { id: 'g6_proporcionalnost_6', grade: 6, title: 'Direktna i obrnuta proporcionalnost, proporcije i grafici', unlockMonth: 3, unlockDay: 1 },
    { id: 'g6_cetvorougao', grade: 6, title: 'Četvorougao (paralelogram, romb, kvadrat, trapez, deltoid)', unlockMonth: 4, unlockDay: 1 },
    { id: 'g6_povrsina_6', grade: 6, title: 'Površina trougla i četvorougla', unlockMonth: 5, unlockDay: 8 },

    // ======================== 7. RAZRED (PLANOVI 25/26 — Klett) ========================
    { id: 'g7_stepen_koren', grade: 7, title: 'Realni brojevi, kvadrat i kvadratni koren', unlockMonth: 9, unlockDay: 1 },
    { id: 'g7_proporcije_7', grade: 7, title: 'Proporcije, produžena proporcija i funkcija y = kx', unlockMonth: 10, unlockDay: 5 },
    { id: 'g7_pitagora', grade: 7, title: 'Pitagorina teorema i njene primene', unlockMonth: 10, unlockDay: 15 },
    { id: 'g7_stepeni', grade: 7, title: 'Stepeni, operacije sa stepenima i standardni zapis', unlockMonth: 11, unlockDay: 20 },
    { id: 'g7_mnogougao', grade: 7, title: 'Mnogougao (dijagonale, zbir uglova, značajne tačke trougla)', unlockMonth: 1, unlockDay: 22 },
    { id: 'g7_polinomi_uvod', grade: 7, title: 'Polinomi (monomi, binomi, sabiranje i množenje polinoma)', unlockMonth: 3, unlockDay: 1 },
    { id: 'g7_formule_rastavljanje', grade: 7, title: 'Razlika kvadrata, kvadrat binoma i rastavljanje na činioce', unlockMonth: 4, unlockDay: 5 },
    { id: 'g7_krug', grade: 7, title: 'Krug (uglovi u krugu, obim, površina, kružni luk)', unlockMonth: 5, unlockDay: 1 },
    { id: 'g7_obrada_podataka_7', grade: 7, title: 'Obrada podataka (srednja vrednost, medijana i mod)', unlockMonth: 6, unlockDay: 1 },

    // ======================== 8. RAZRED (PLANOVI 25/26 — Kreativni centar) ========================
    { id: 'g8_slicnost', grade: 8, title: 'Sličnost trouglova i Talesova teorema', unlockMonth: 9, unlockDay: 1 },
    { id: 'g8_tacka_prava_ravan', grade: 8, title: 'Tačka, prava i ravan u prostoru (ortogonalnost, poliedar)', unlockMonth: 10, unlockDay: 8 },
    { id: 'g8_jednacine_nejednacine_8', grade: 8, title: 'Linearne jednačine i nejednačine sa jednom nepoznatom', unlockMonth: 11, unlockDay: 1 },
    { id: 'g8_prizma', grade: 8, title: 'Prizma (mreža, površina i zapremina)', unlockMonth: 12, unlockDay: 5 },
    { id: 'g8_piramida', grade: 8, title: 'Piramida (mreža, površina i zapremina)', unlockMonth: 1, unlockDay: 22 },
    { id: 'g8_linearna_funkcija', grade: 8, title: 'Linearna funkcija i grafik (y = kx + n)', unlockMonth: 2, unlockDay: 10 },
    { id: 'g8_sistemi', grade: 8, title: 'Sistemi linearnih jednačina sa dve nepoznate', unlockMonth: 3, unlockDay: 10 },
    { id: 'g8_valjak_kupa', grade: 8, title: 'Valjak i kupa (površina i zapremina)', unlockMonth: 4, unlockDay: 5 },
    { id: 'g8_lopta_zavrsni', grade: 8, title: 'Lopta (površina i zapremina) i priprema za završni ispit', unlockMonth: 5, unlockDay: 5 }
  ].map((topic) => ({
    ...topic,
    unlockSchoolDay: unlockToSchoolDay(topic.unlockMonth, topic.unlockDay),
    unlockLabel: formatUnlockLabel(topic.unlockMonth, topic.unlockDay)
  }));

  const TOPIC_MAP = Object.create(null);
  for (const t of CURRICULUM_TOPICS) {
    TOPIC_MAP[t.id] = t;
  }

  /**
   * Proverava da li je određena oblast otključana za učenika datog razreda na zadati datum.
   * - Svaka oblast iz RANIJIH razreda (topic.grade < selectedGrade) je UVEK otključana.
   * - Oblast iz TEKUĆEG razreda (topic.grade === selectedGrade) je otključana samo ako je
   *   trenutni školski dan >= topic.unlockSchoolDay.
   * - Oblast iz STARIJIH razreda (topic.grade > selectedGrade) je UVEK zaključana.
   */
  function isTopicUnlocked(topic, selectedGrade, dateObj) {
    if (!topic) return false;
    if (topic.grade > selectedGrade) return false;
    if (topic.grade < selectedGrade) return true;
    const currentSchoolDay = getSchoolDayIndex(dateObj);
    return currentSchoolDay >= topic.unlockSchoolDay;
  }

  function getCurriculumStatus(selectedGrade, dateObj) {
    const grade = Math.max(1, Math.min(8, Number(selectedGrade) || 5));
    const date = dateObj instanceof Date && !Number.isNaN(dateObj.getTime()) ? dateObj : new Date();
    const schoolDay = getSchoolDayIndex(date);

    const currentGradeTopics = CURRICULUM_TOPICS
      .filter((t) => t.grade === grade)
      .map((t) => ({
        ...t,
        unlocked: schoolDay >= t.unlockSchoolDay
      }));

    const currentUnlocked = currentGradeTopics.filter((t) => t.unlocked);
    const currentLocked = currentGradeTopics.filter((t) => !t.unlocked);
    const earlierTopics = CURRICULUM_TOPICS.filter((t) => t.grade < grade);
    const allUnlocked = [...earlierTopics, ...currentUnlocked];

    return {
      grade,
      date,
      dateFormatted: formatDateSerbian(date),
      semester: getSemesterInfo(date),
      schoolDay,
      currentGradeTopics,
      currentUnlocked,
      currentLocked,
      earlierTopics,
      allUnlocked,
      unlockedIds: new Set(allUnlocked.map((t) => t.id))
    };
  }

  function pickWeightedTopic(status, recentTopicIds) {
    const recent = new Set(recentTopicIds || []);
    const { grade, currentUnlocked, earlierTopics } = status;

    const prevGradeTopics = earlierTopics.filter((t) => t.grade === grade - 1);
    const olderGradeTopics = earlierTopics.filter((t) => t.grade <= grade - 2 && t.grade >= Math.max(1, grade - 3));

    const pickFrom = (arr) => {
      if (!arr || arr.length === 0) return null;
      const fresh = arr.filter((t) => !recent.has(t.id));
      const pool = fresh.length > 0 ? fresh : arr;
      return pool[Math.floor(Math.random() * pool.length)];
    };

    const r = Math.random();
    let chosen = null;

    if (grade === 1) {
      chosen = pickFrom(currentUnlocked);
    } else if (grade === 2) {
      chosen = r < 0.72 ? pickFrom(currentUnlocked) : pickFrom(prevGradeTopics);
    } else {
      if (r < 0.62) {
        chosen = pickFrom(currentUnlocked);
      } else if (r < 0.88) {
        chosen = pickFrom(prevGradeTopics);
      } else {
        chosen = pickFrom(olderGradeTopics.length > 0 ? olderGradeTopics : prevGradeTopics);
      }
    }

    return chosen || pickFrom(status.allUnlocked);
  }

  const api = {
    MONTHS_SR,
    CURRICULUM_TOPICS,
    TOPIC_MAP,
    getSchoolDayIndex,
    formatDateSerbian,
    getSemesterInfo,
    isTopicUnlocked,
    getCurriculumStatus,
    pickWeightedTopic
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.Curriculum = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
