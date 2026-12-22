/* ============================================================
   Matematička potera — Centralni motor za generisanje pitanja
   Kombinuje plan gradiva (Curriculum) sa generatorima za 1–8. razred,
   garantuje da nijedno pitanje nije iz gradiva koje još nije učeno,
   i prilagođava broj ponuđenih odgovora (3 za Tablu, 4 za Brzopoteznu/Finale).
   ============================================================ */
(function (root) {
  'use strict';

  function getCurriculum() {
    if (root.Curriculum) return root.Curriculum;
    if (typeof require === 'function') return require('./curriculum.js');
    throw new Error('Curriculum module not loaded');
  }

  let cachedGenerators = null;

  function getGenerators() {
    if (cachedGenerators) return cachedGenerators;
    const lower = root.LOWER_GENERATORS || (typeof require === 'function' ? require('./questions-lower.js') : {});
    const upper = root.UPPER_GENERATORS || (typeof require === 'function' ? require('./questions-upper.js') : {});
    const merged = { ...lower, ...upper };
    if (Object.keys(merged).length > 0) {
      cachedGenerators = merged;
    }
    return merged;
  }

  function shuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function buildQuestionFromTopic(topic, numOptions = 3) {
    const gens = getGenerators();
    const list = gens[topic.id];
    if (!list || list.length === 0) {
      throw new Error(`Missing generator for topic ${topic.id}`);
    }

    const genFn = list[Math.floor(Math.random() * list.length)];
    const raw = genFn();
    const ansStr = String(raw.answer).trim();

    // Uklanjamo duplikate i obezbeđujemo tačan broj jedinstvenih opcija
    const uniqueDistractors = [];
    const seen = new Set([ansStr]);
    for (const d of (raw.distractors || [])) {
      const s = String(d).trim();
      if (s && !seen.has(s)) {
        seen.add(s);
        uniqueDistractors.push(s);
      }
    }

    const needed = Math.max(2, numOptions - 1);
    const selectedDistractors = shuffle(uniqueDistractors).slice(0, needed);
    const options = shuffle([ansStr, ...selectedDistractors]);
    const correctIndex = options.indexOf(ansStr);

    return {
      topicId: topic.id,
      grade: topic.grade,
      topicTitle: topic.title,
      question: raw.question,
      options,
      correct: correctIndex,
      answerText: ansStr,
      explanation: raw.explanation || '',
      diagram: raw.diagram || null
    };
  }

  /**
   * Kreira sesiju za izvlačenje pitanja bez ponavljanja, strogo ograničenu
   * na gradivo koje je učenik izabranog razreda učio do zadatog datuma.
   */
  function createQuestionSession(selectedGrade, dateObj) {
    const Curriculum = getCurriculum();
    const status = Curriculum.getCurriculumStatus(selectedGrade, dateObj);
    const usedSignatures = new Set();
    const recentTopicIds = [];

    function next(numOptions = 3) {
      let best = null;
      let clearedOnce = false;
      for (let attempt = 0; attempt < 24; attempt++) {
        const topic = Curriculum.pickWeightedTopic(status, recentTopicIds);
        // Bezbednosna provera: nikada ne dozvoliti zaključanu oblast!
        if (!status.unlockedIds.has(topic.id)) continue;

        const q = buildQuestionFromTopic(topic, numOptions);
        const isValid = q.options.length === numOptions && q.correct >= 0;
        if (!isValid) continue;

        const sig = `${q.topicId}::${q.question}`;
        if (!best) best = q;

        if (!usedSignatures.has(sig)) {
          usedSignatures.add(sig);
          recentTopicIds.push(topic.id);
          if (recentTopicIds.length > Math.min(4, Math.max(1, status.allUnlocked.length - 1))) {
            recentTopicIds.shift();
          }
          return q;
        }

        // Ako se u malim oblastima iscrpe unikatna pitanja, očisti istoriju potpisa
        // kako bi se izbeglo 24 praznih iteracija pri narednim izvlačenjima.
        if (!clearedOnce && attempt >= 11 && usedSignatures.size > 0) {
          usedSignatures.clear();
          clearedOnce = true;
        }
      }
      if (best) {
        usedSignatures.clear();
        usedSignatures.add(`${best.topicId}::${best.question}`);
      }
      return best;
    }

    return {
      status,
      next
    };
  }

  const api = {
    getGenerators,
    buildQuestionFromTopic,
    createQuestionSession
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.QuestionEngine = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
