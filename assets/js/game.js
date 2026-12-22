/* ============================================================
   Matematička potera — Glavna logika igre
   3 faze Potere:
     1. Brzopotezna runda (60s)
     2. Tabla za beg (7 polja, 3 ponude, A/B/C duel)
     3. Finalna potera (2 min Takmičar + 2 min Tragač sa vraćanjem!)
   2 moda igre:
     - Protiv računara (AI Tragač — 3 nivoa težine)
     - Protiv čoveka (2 igrača na istom telefonu ili računaru)
   ============================================================ */
(function () {
  'use strict';

  const AI_CHASERS = {
    easy: {
      name: 'Luka „Brzi“',
      avatar: 'L',
      accuracy: 0.72,
      boardDelay: [2200, 4200],
      finalDelay: [3200, 5000],
      quotes: [
        'Hajde da vidimo koliko brzo računaš! Spreman sam za poteru.',
        'Dobra prva runda! Da li se usuđuješ da uzmeš višu ponudu?'
      ]
    },
    medium: {
      name: 'Milica „Analitičar“',
      avatar: 'M',
      accuracy: 0.84,
      boardDelay: [1700, 3400],
      finalDelay: [2600, 4200],
      quotes: [
        'Svaka formula mi je u malom prstu. Izaberi pametno na tabli!',
        'Neću ti dati ni korak prednosti više nego što moraš da imaš.'
      ]
    },
    hard: {
      name: 'Prof. Arhimed',
      avatar: 'A',
      accuracy: 0.92,
      boardDelay: [1400, 2800],
      finalDelay: [2100, 3500],
      quotes: [
        'Matematika ne prašta brzopletost. Možeš li mi pobeći do Baze?',
        'Impresivno, ali na mojoj tabli svaki korak vredi zlata!'
      ]
    }
  };

  const LETTERS = ['A', 'B', 'C', 'D'];
  const CASH_PER_ANSWER = 10000;
  const BOARD_BASE_POS = 7;

  const state = {
    mode: 'ai',          // 'ai' | 'human'
    aiLevel: 'medium',   // 'easy' | 'medium' | 'hard'
    twoPInput: 'pass',   // 'pass' | 'keys'
    grade: 5,
    playerName: 'Takmičar',
    chaserName: 'Milica „Analitičar“',
    customDate: null,    // null = stvarni današnji datum

    session: null,       // QuestionEngine session
    screen: 'lobby',

    // Faza 1
    cbTimeLeft: 60,
    cbTimerId: null,
    cbCorrect: 0,
    cbBank: 0,
    cbCurrentQ: null,
    cbLocked: false,

    // Faza 2 (Ponude i Tabla)
    offers: { high: 60000, mid: 20000, low: 10000 },
    stake: 0,
    playerPos: 2,
    chaserPos: 0,
    boardCorrect: 0,
    boardQ: null,
    boardPlayerPick: null,
    boardChaserPick: null,
    boardRevealed: false,
    boardTurn: 'player', // za Pass-and-Play: 'player' | 'curtain_to_chaser' | 'chaser' | 'reveal'
    boardAiTimer: null,

    // Faza 3 (Finalna potera)
    finalPhase: 'player', // 'player' | 'chaser' | 'pushback'
    finalTimeLeft: 120,
    finalTimerId: null,
    finalPlayerSteps: 1,
    finalChaserSteps: 0,
    finalPushbacks: 0,
    finalQ: null,
    finalLocked: false,
    finalAiTimer: null,
    pushbackEliminated: -1,

    // Greške za pregled na kraju
    mistakes: []
  };

  const $ = (id) => document.getElementById(id);

  function fmtMoney(n) {
    return `${Number(n || 0).toLocaleString('sr-RS')} Mat. din.`;
  }

  function fmtTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function activeDate() {
    return state.customDate ? new Date(state.customDate) : new Date();
  }

  function clearAllTimers() {
    if (state.cbTimerId) { clearInterval(state.cbTimerId); state.cbTimerId = null; }
    if (state.finalTimerId) { clearInterval(state.finalTimerId); state.finalTimerId = null; }
    if (state.boardAiTimer) { clearTimeout(state.boardAiTimer); state.boardAiTimer = null; }
    if (state.finalAiTimer) { clearTimeout(state.finalAiTimer); state.finalAiTimer = null; }
  }

  function showScreen(name) {
    state.screen = name;
    ['lobby', 'cashbuilder', 'offers', 'board', 'final', 'result'].forEach((s) => {
      const el = $(`screen-${s}`);
      if (el) el.classList.toggle('hidden', s !== name);
    });
    const scratchBtn = $('btn-scratchpad');
    if (scratchBtn) {
      scratchBtn.classList.toggle('hidden', name === 'lobby' || name === 'result');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function getChaserDisplayName() {
    if (state.mode === 'ai') return AI_CHASERS[state.aiLevel].name;
    const raw = ($('input-chaser-name')?.value || '').trim();
    return raw || 'Tragač';
  }

  function getPlayerDisplayName() {
    const raw = ($('input-player-name')?.value || '').trim();
    return raw || 'Takmičar';
  }

  /* ==================== REKORDI (localStorage) ==================== */
  function loadRecords() {
    try {
      return JSON.parse(localStorage.getItem('matematicka_potera_records') || '{}');
    } catch (e) { return {}; }
  }

  function saveRecord(grade, prize, won) {
    if (!won) return;
    const rec = loadRecords();
    const key = `g${grade}`;
    if (!rec[key] || prize > rec[key].prize) {
      rec[key] = { prize, player: state.playerName, date: Curriculum.formatDateSerbian(new Date()) };
      try { localStorage.setItem('matematicka_potera_records', JSON.stringify(rec)); } catch (e) {}
    }
  }

  /* ==================== LOBBY & KALENDAR GRADIVA ==================== */
  function refreshCurriculumPanel() {
    const date = activeDate();
    const status = Curriculum.getCurriculumStatus(state.grade, date);

    $('curr-date-text').textContent = state.customDate
      ? `Simulirani datum: ${status.dateFormatted}`
      : `Danas: ${status.dateFormatted}`;
    $('curr-semester-tag').textContent = status.semester.shortLabel;
    $('curr-grade-label').textContent = `${state.grade}. razred`;
    $('curr-progress-bar').style.width = `${status.semester.percent}%`;

    $('stat-curr-unlocked').textContent = String(status.currentUnlocked.length);
    $('stat-earlier-unlocked').textContent = String(status.earlierTopics.length);
    $('stat-curr-locked').textContent = String(status.currentLocked.length);

    if (status.currentLocked.length > 0) {
      $('curr-summary-text').textContent =
        `Uključeno je ${status.currentUnlocked.length} od ${status.currentGradeTopics.length} oblasti iz ${state.grade}. razreda + celo gradivo ranijih razreda. ${status.currentLocked.length} budućih oblasti je automatski zaključano.`;
    } else {
      $('curr-summary-text').textContent =
        `Otključane su sve oblasti za ${state.grade}. razred (${status.currentGradeTopics.length}) kao i celokupno gradivo iz ranijih razreda.`;
    }

    const preview = $('curr-topic-preview');
    preview.innerHTML = '';
    status.currentGradeTopics.forEach((t) => {
      const row = document.createElement('div');
      row.className = `topic-row ${t.unlocked ? 'unlocked' : 'locked'}`;

      const title = document.createElement('span');
      title.className = 'topic-row-title';
      title.textContent = t.title;

      const badge = document.createElement('span');
      badge.className = `topic-row-badge ${t.unlocked ? 'badge-ok' : 'badge-lock'}`;
      badge.textContent = t.unlocked ? '✓ Učeno' : `🔒 ${t.unlockLabel.replace(/^Od /, '')}`;

      row.appendChild(title);
      row.appendChild(badge);
      preview.appendChild(row);
    });

    // Rekord za izabrani razred
    const rec = loadRecords()[`g${state.grade}`];
    const recBox = $('lobby-record-box');
    if (rec) {
      $('lobby-record-text').textContent = `Rekord za ${state.grade}. razred: ${fmtMoney(rec.prize)} (${rec.player})`;
      recBox.classList.remove('hidden');
    } else {
      recBox.classList.add('hidden');
    }

    $('header-subtitle').textContent = `${state.grade}. razred · ${status.semester.shortLabel}`;
  }

  function renderCurriculumModal(modalGrade) {
    const date = activeDate();
    const status = Curriculum.getCurriculumStatus(modalGrade, date);

    const tabs = $('modal-curr-grade-tabs');
    tabs.innerHTML = '';
    for (let g = 1; g <= 8; g++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `modal-tab ${g === modalGrade ? 'active' : ''}`;
      btn.textContent = `${g}. razred`;
      btn.addEventListener('click', () => renderCurriculumModal(g));
      tabs.appendChild(btn);
    }

    const list = $('modal-curr-list');
    list.innerHTML = '';
    status.currentGradeTopics.forEach((t, idx) => {
      const row = document.createElement('div');
      row.className = `topic-row ${t.unlocked ? 'unlocked' : 'locked'}`;

      const left = document.createElement('div');
      left.className = 'topic-row-title';
      left.textContent = `${idx + 1}. ${t.title}`;

      const right = document.createElement('span');
      right.className = `topic-row-badge ${t.unlocked ? 'badge-ok' : 'badge-lock'}`;
      right.textContent = t.unlocked ? `✓ Učeno (${t.unlockLabel})` : `🔒 Tek sledi (${t.unlockLabel})`;

      row.appendChild(left);
      row.appendChild(right);
      list.appendChild(row);
    });
  }

  /* ==================== POKRETANJE PARTIJE ==================== */
  function startNewMatch() {
    clearAllTimers();
    Sound.click();

    state.playerName = getPlayerDisplayName();
    state.chaserName = getChaserDisplayName();
    state.session = QuestionEngine.createQuestionSession(state.grade, activeDate());

    state.cbTimeLeft = 60;
    state.cbCorrect = 0;
    state.cbBank = 0;
    state.cbLocked = false;
    state.boardCorrect = 0;
    state.finalPushbacks = 0;
    state.mistakes = [];

    // Pripremi Ekran 2 (Brzopotezna runda)
    $('cb-timer').textContent = fmtTime(60);
    $('cb-timer-box').classList.remove('urgent');
    $('cb-bank').textContent = fmtMoney(0);
    $('cb-correct-count').textContent = '0';
    $('cb-intro-player').textContent = `${state.playerName}, spremi se za Brzopoteznu rundu!`;
    $('cb-human-note').classList.toggle('hidden', state.mode !== 'human');
    $('cb-intro-card').classList.remove('hidden');
    $('cb-play-card').classList.add('hidden');

    showScreen('cashbuilder');
  }

  /* ==================== FAZA 1: BRZOPOTEZNA RUNDA ==================== */
  function beginCashBuilder() {
    Sound.lock();
    $('cb-intro-card').classList.add('hidden');
    $('cb-play-card').classList.remove('hidden');

    state.cbTimeLeft = 60;
    loadNextCashBuilderQuestion();

    state.cbTimerId = setInterval(() => {
      state.cbTimeLeft -= 1;
      $('cb-timer').textContent = fmtTime(state.cbTimeLeft);
      if (state.cbTimeLeft <= 10 && state.cbTimeLeft > 0) {
        $('cb-timer-box').classList.add('urgent');
        Sound.tick();
      }
      if (state.cbTimeLeft <= 0) {
        clearInterval(state.cbTimerId);
        state.cbTimerId = null;
        finishCashBuilder();
      }
    }, 1000);
  }

  function loadNextCashBuilderQuestion() {
    state.cbLocked = false;
    const q = state.session.next(4);
    state.cbCurrentQ = q;

    $('cb-q-grade').textContent = `${q.grade}. razred`;
    $('cb-q-topic').textContent = q.topicTitle;
    $('cb-q-feedback').textContent = '';
    $('cb-q-feedback').className = 'inline-feedback';
    Diagrams.renderDiagram($('cb-q-diagram'), q.diagram);
    MathFormat.renderMath($('cb-q-text'), q.question);

    const wrap = $('cb-options');
    wrap.innerHTML = '';
    q.options.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'option-btn';
      btn.dataset.index = String(idx);

      const key = document.createElement('span');
      key.className = 'option-key';
      key.textContent = String(idx + 1);

      const txt = document.createElement('span');
      txt.className = 'option-text';
      MathFormat.renderMath(txt, opt);

      btn.appendChild(key);
      btn.appendChild(txt);
      btn.addEventListener('click', () => handleCashBuilderAnswer(idx));
      wrap.appendChild(btn);
    });
  }

  function handleCashBuilderAnswer(index) {
    if (state.cbLocked || state.screen !== 'cashbuilder') return;
    state.cbLocked = true;
    const q = state.cbCurrentQ;
    const buttons = $('cb-options').querySelectorAll('.option-btn');
    buttons.forEach((b) => { b.disabled = true; });

    const isSkip = index === -1;
    const isRight = !isSkip && index === q.correct;

    if (isRight) {
      state.cbCorrect += 1;
      state.cbBank += CASH_PER_ANSWER;
      $('cb-bank').textContent = fmtMoney(state.cbBank);
      $('cb-correct-count').textContent = String(state.cbCorrect);
      buttons[index]?.classList.add('is-correct');
      $('cb-q-feedback').textContent = '+10.000 Mat. din.';
      $('cb-q-feedback').className = 'inline-feedback ok';
      Sound.correct();
    } else {
      if (!isSkip && buttons[index]) buttons[index].classList.add('is-wrong');
      if (buttons[q.correct]) buttons[q.correct].classList.add('is-correct');
      $('cb-q-feedback').textContent = isSkip ? 'Preskočeno' : `Tačno: ${q.answerText}`;
      $('cb-q-feedback').className = 'inline-feedback bad';
      Sound.wrong();
      state.mistakes.push({
        phase: 'Brzopotezna',
        grade: q.grade,
        topic: q.topicTitle,
        question: q.question,
        chosen: isSkip ? 'Preskočeno' : q.options[index],
        correct: q.answerText,
        explanation: q.explanation
      });
    }

    setTimeout(() => {
      if (state.screen === 'cashbuilder' && state.cbTimeLeft > 0) {
        loadNextCashBuilderQuestion();
      }
    }, isRight ? 340 : 620);
  }

  function finishCashBuilder() {
    Sound.lock();
    // Izračunaj 3 autentične ponude
    const earned = state.cbBank;
    const mid = earned > 0 ? earned : 10000;
    const high = earned > 0 ? Math.max(earned * 3, earned + 40000) : 50000;
    const low = earned >= 30000 ? Math.max(5000, Math.round((earned / 3) / 5000) * 5000) : 5000;

    state.offers = { high, mid, low };
    $('offers-earned').textContent = fmtMoney(earned);

    if (state.mode === 'human') {
      // Čovek-tragač može sam da prilagodi Višu i Nižu ponudu
      $('human-offer-chaser-title').textContent = `${state.chaserName} (Tragač) sastavlja ponude`;
      $('custom-high-val').textContent = fmtMoney(state.offers.high);
      $('custom-low-val').textContent = fmtMoney(state.offers.low);
      $('human-offer-setup').classList.remove('hidden');
      $('offers-choose-layout').classList.add('hidden');
    } else {
      $('human-offer-setup').classList.add('hidden');
      $('offers-choose-layout').classList.remove('hidden');
      renderOfferCards();
    }

    showScreen('offers');
  }

  function renderOfferCards() {
    const chaserInfo = AI_CHASERS[state.aiLevel];
    $('offers-chaser-avatar').textContent = state.mode === 'ai' ? chaserInfo.avatar : state.chaserName.charAt(0).toUpperCase();
    $('offers-chaser-name').textContent = state.chaserName;
    $('offers-chaser-quote').textContent = state.mode === 'ai'
      ? chaserInfo.quotes[Math.floor(Math.random() * chaserInfo.quotes.length)]
      : `${state.playerName}, izaberi za koju sumu igraš protiv mene na Tabli za beg!`;

    $('offer-high-amount').textContent = fmtMoney(state.offers.high);
    $('offer-mid-amount').textContent = fmtMoney(state.offers.mid);
    $('offer-low-amount').textContent = fmtMoney(state.offers.low);

    renderMiniOfferBoard();
  }

  function renderMiniOfferBoard() {
    const el = $('offers-mini-board');
    el.innerHTML = '';
    const rows = [
      { pos: 0, label: `TRAGAČ (${state.chaserName})`, cls: 'is-chaser-head' },
      { pos: 1, label: `Viša: ${fmtMoney(state.offers.high)}`, cls: 'is-offer-high' },
      { pos: 2, label: `Srednja: ${fmtMoney(state.offers.mid)}`, cls: 'is-offer-mid' },
      { pos: 3, label: `Niža: ${fmtMoney(state.offers.low)}`, cls: 'is-offer-low' },
      { pos: 4, label: 'Polje 4', cls: '' },
      { pos: 5, label: 'Polje 5', cls: '' },
      { pos: 6, label: 'Polje 6', cls: '' },
      { pos: 7, label: 'SIGURNA BAZA (FINALE)', cls: 'is-base' }
    ];
    rows.forEach((r) => {
      const div = document.createElement('div');
      div.className = `board-rung ${r.cls}`;
      div.innerHTML = `<span class="rung-num">${r.pos === 7 ? '★' : r.pos}</span><span class="rung-center">${r.label}</span>`;
      el.appendChild(div);
    });
  }

  /* ==================== FAZA 2B: TABLA ZA BEG ==================== */
  function selectOffer(kind) {
    Sound.lock();
    if (kind === 'high') {
      state.stake = state.offers.high;
      state.playerPos = 1;
    } else if (kind === 'low') {
      state.stake = state.offers.low;
      state.playerPos = 3;
    } else {
      state.stake = state.offers.mid;
      state.playerPos = 2;
    }
    state.chaserPos = 0;

    $('board-stake').textContent = fmtMoney(state.stake);
    $('legend-chaser').textContent = state.chaserName;
    $('legend-player').textContent = state.playerName;
    $('kg-player-name').textContent = state.playerName;
    $('kg-chaser-name').textContent = state.chaserName;

    renderLiveBoard();
    showScreen('board');
    loadNextBoardQuestion();
  }

  function renderLiveBoard() {
    const el = $('live-chase-board');
    el.innerHTML = '';

    const gap = Math.max(0, state.playerPos - state.chaserPos);
    $('board-gap').textContent = gap === 1 ? '1 korak!' : `${gap} koraka`;

    for (let pos = 0; pos <= BOARD_BASE_POS; pos++) {
      const div = document.createElement('div');
      let cls = '';
      let label = `Polje ${pos}`;

      if (pos === BOARD_BASE_POS) {
        cls = 'is-base';
        label = state.playerPos >= BOARD_BASE_POS ? `★ ${state.playerName} U BAZI!` : 'SIGURNA BAZA (FINALE)';
      } else if (pos === state.chaserPos && pos === state.playerPos) {
        cls = 'is-chaser-head';
        label = `UHVAĆEN! (${state.chaserName})`;
      } else if (pos === state.chaserPos) {
        cls = 'is-chaser-head';
        label = `TRAGAČ · ${state.chaserName}`;
      } else if (pos < state.chaserPos) {
        cls = 'is-chaser-trail';
        label = 'Osvojio Tragač';
      } else if (pos === state.playerPos) {
        cls = 'is-player-pos';
        label = `${state.playerName} · ${fmtMoney(state.stake)}`;
      }

      div.className = `board-rung ${cls}`;
      div.innerHTML = `<span class="rung-num">${pos === BOARD_BASE_POS ? '★' : pos}</span><span class="rung-center">${label}</span>`;
      el.appendChild(div);
    }
  }

  function loadNextBoardQuestion() {
    if (state.boardAiTimer) { clearTimeout(state.boardAiTimer); state.boardAiTimer = null; }

    const q = state.session.next(3); // Autentično 3 opcije A, B, C na Tabli!
    state.boardQ = q;
    state.boardPlayerPick = null;
    state.boardChaserPick = null;
    state.boardRevealed = false;
    state.boardTurn = 'player';

    $('board-q-grade').textContent = `${q.grade}. razred`;
    $('board-q-topic').textContent = q.topicTitle;
    Diagrams.renderDiagram($('board-q-diagram'), q.diagram);
    MathFormat.renderMath($('board-q-text'), q.question);

    $('privacy-curtain').classList.add('hidden');
    $('board-q-body').classList.remove('hidden');
    $('board-reveal-box').classList.add('hidden');

    const isKeys = state.mode === 'human' && state.twoPInput === 'keys';
    const isPass = state.mode === 'human' && state.twoPInput === 'pass';

    $('board-keys-guide').classList.toggle('hidden', !isKeys);

    const turnBadge = $('board-turn-badge');
    if (isPass) {
      turnBadge.textContent = `Na potezu: ${state.playerName} (Tragač ne gleda!)`;
      turnBadge.classList.remove('hidden');
    } else if (isKeys) {
      turnBadge.textContent = 'Istovremeni duel na tastaturi';
      turnBadge.classList.remove('hidden');
    } else {
      turnBadge.classList.add('hidden');
    }

    updateDuelPills();
    renderBoardOptions();

    // U AI modu, pokrećemo virtuelnog Tragača da zaključa svoj odgovor
    if (state.mode === 'ai') {
      const cfg = AI_CHASERS[state.aiLevel];
      const delay = cfg.boardDelay[0] + Math.random() * (cfg.boardDelay[1] - cfg.boardDelay[0]);
      state.boardAiTimer = setTimeout(() => {
        if (state.screen !== 'board' || state.boardRevealed) return;
        const aiRight = Math.random() < cfg.accuracy;
        if (aiRight) {
          state.boardChaserPick = q.correct;
        } else {
          const wrongs = [0, 1, 2].filter((i) => i !== q.correct);
          state.boardChaserPick = wrongs[Math.floor(Math.random() * wrongs.length)];
        }
        Sound.lock();
        updateDuelPills();
        if (state.boardPlayerPick !== null) {
          revealBoardRound();
        }
      }, delay);
    }
  }

  function updateDuelPills() {
    const pPill = $('status-player-pill');
    const cPill = $('status-chaser-pill');
    const pLocked = state.boardPlayerPick !== null;
    const cLocked = state.boardChaserPick !== null;

    pPill.classList.toggle('locked', pLocked);
    cPill.classList.toggle('locked', cLocked);

    $('status-player-text').textContent = pLocked
      ? `${state.playerName}: zaključao 🔒`
      : `${state.playerName} bira odgovor...`;

    $('status-chaser-text').textContent = cLocked
      ? `${state.chaserName}: zaključao 🔒`
      : (state.mode === 'human' && state.twoPInput === 'pass' && state.boardTurn === 'player')
        ? `${state.chaserName} čeka svoj red`
        : `${state.chaserName} razmišlja...`;
  }

  function renderBoardOptions() {
    const q = state.boardQ;
    const wrap = $('board-options');
    wrap.innerHTML = '';
    const isKeys = state.mode === 'human' && state.twoPInput === 'keys';

    q.options.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'option-btn';
      btn.dataset.index = String(idx);
      if (isKeys) btn.disabled = true; // u 2P keyboard modu odgovara se tastaturom da se ne vidi klik!

      const key = document.createElement('span');
      key.className = 'option-key';
      key.textContent = LETTERS[idx];

      const txt = document.createElement('span');
      txt.className = 'option-text';
      MathFormat.renderMath(txt, opt);

      const badges = document.createElement('span');
      badges.className = 'option-badges';

      btn.appendChild(key);
      btn.appendChild(txt);
      btn.appendChild(badges);

      btn.addEventListener('click', () => handleBoardOptionClick(idx));
      wrap.appendChild(btn);
    });
  }

  function handleBoardOptionClick(idx) {
    if (state.boardRevealed || state.screen !== 'board') return;

    if (state.mode === 'ai') {
      if (state.boardPlayerPick !== null) return;
      state.boardPlayerPick = idx;
      Sound.lock();
      const btns = $('board-options').querySelectorAll('.option-btn');
      btns.forEach((b, i) => {
        b.disabled = true;
        if (i === idx) b.classList.add('selected-player');
      });
      updateDuelPills();
      if (state.boardChaserPick !== null) {
        revealBoardRound();
      }
      return;
    }

    // 2P Pass-and-Play (tajno zaključavanje bez otkrivanja odgovora!)
    if (state.twoPInput === 'pass') {
      if (state.boardTurn === 'player') {
        state.boardPlayerPick = idx;
        state.boardTurn = 'curtain_to_chaser';
        Sound.lock();
        updateDuelPills();
        // Odmah sakrij pitanje i prikaži privacy zavesu za Tragača!
        $('board-q-body').classList.add('hidden');
        $('curtain-title').textContent = `Predaj uređaj: ${state.chaserName} (Tragač)`;
        $('curtain-desc').textContent = `${state.playerName} je tajno zaključao svoj odgovor. Sada ${state.chaserName} preuzima uređaj da odgovori na isto pitanje.`;
        $('privacy-curtain').classList.remove('hidden');
      } else if (state.boardTurn === 'chaser') {
        state.boardChaserPick = idx;
        Sound.lock();
        updateDuelPills();
        revealBoardRound();
      }
    }
  }

  function revealChaserTurnPassAndPlay() {
    Sound.click();
    state.boardTurn = 'chaser';
    $('privacy-curtain').classList.add('hidden');
    $('board-q-body').classList.remove('hidden');
    $('board-turn-badge').textContent = `Na potezu Tragač: ${state.chaserName}`;
    renderBoardOptions(); // potpuno čista dugmad bez ikakve oznake šta je Takmičar izabrao!
    updateDuelPills();
  }

  function revealBoardRound() {
    if (state.boardRevealed) return;
    state.boardRevealed = true;
    state.boardTurn = 'reveal';
    if (state.boardAiTimer) { clearTimeout(state.boardAiTimer); state.boardAiTimer = null; }

    const q = state.boardQ;
    const pRight = state.boardPlayerPick === q.correct;
    const cRight = state.boardChaserPick === q.correct;

    const btns = $('board-options').querySelectorAll('.option-btn');
    btns.forEach((btn, idx) => {
      btn.disabled = true;
      btn.classList.remove('selected-player');
      const badges = btn.querySelector('.option-badges');
      badges.innerHTML = '';

      if (idx === state.boardPlayerPick) {
        const tag = document.createElement('span');
        tag.className = 'pick-tag pick-player';
        tag.textContent = state.playerName;
        badges.appendChild(tag);
      }
      if (idx === state.boardChaserPick) {
        const tag = document.createElement('span');
        tag.className = 'pick-tag pick-chaser';
        tag.textContent = state.chaserName;
        badges.appendChild(tag);
      }

      if (idx === q.correct) {
        btn.classList.add('is-correct');
      } else if (idx === state.boardPlayerPick || idx === state.boardChaserPick) {
        btn.classList.add('is-wrong');
      }
    });

    const summaryParts = [];
    if (pRight) {
      state.playerPos += 1;
      state.boardCorrect += 1;
      summaryParts.push(`✓ ${state.playerName} tačno (+1 korak ka Bazi)`);
    } else {
      summaryParts.push(`✗ ${state.playerName} pogrešno (ostaje na mestu)`);
      state.mistakes.push({
        phase: 'Tabla za beg',
        grade: q.grade,
        topic: q.topicTitle,
        question: q.question,
        chosen: q.options[state.boardPlayerPick] || '—',
        correct: q.answerText,
        explanation: q.explanation
      });
    }

    if (cRight) {
      state.chaserPos += 1;
      summaryParts.push(`Tragač tačno (+1 korak bliže)`);
    } else {
      summaryParts.push(`Tragač pogrešno (stao je!)`);
    }

    renderLiveBoard();

    const escaped = state.playerPos >= BOARD_BASE_POS;
    const caught = !escaped && state.chaserPos >= state.playerPos;

    if (escaped) {
      Sound.victory();
      $('board-reveal-summary').textContent = `🎉 POBEGAO SI! ${state.playerName} ulazi u Finalnu poteru sa ${fmtMoney(state.stake)}!`;
      $('btn-board-next').textContent = 'Idi na Finalnu poteru →';
    } else if (caught) {
      Sound.caught();
      $('board-reveal-summary').textContent = `🚨 UHVAĆEN! ${state.chaserName} te je sustigao na polju ${state.playerPos}.`;
      $('btn-board-next').textContent = 'Pogledaj završni izveštaj →';
    } else {
      if (pRight) Sound.correct();
      else if (cRight) Sound.chaserStep();
      else Sound.wrong();
      $('board-reveal-summary').textContent = summaryParts.join(' · ');
      $('btn-board-next').textContent = 'Sledeće pitanje →';
    }

    MathFormat.renderMath($('board-reveal-explanation'), `Postupak: ${q.explanation}`);
    $('board-reveal-box').classList.remove('hidden');
  }

  function handleBoardNextClick() {
    Sound.click();
    if (state.playerPos >= BOARD_BASE_POS) {
      setupFinalChasePlayerHalf();
    } else if (state.chaserPos >= state.playerPos) {
      showEndResult(false, 'caught_on_board');
    } else {
      loadNextBoardQuestion();
    }
  }

  /* ==================== FAZA 3: FINALNA POTERA ==================== */
  function renderFinalTrack() {
    $('final-player-label').textContent = state.playerName;
    $('final-chaser-label').textContent = state.chaserName;
    $('final-player-steps').textContent = String(state.finalPlayerSteps);
    $('final-chaser-steps').textContent = String(state.finalChaserSteps);

    const cellsWrap = $('final-step-cells');
    cellsWrap.innerHTML = '';
    const total = Math.max(12, state.finalPlayerSteps);

    for (let i = 1; i <= total; i++) {
      const cell = document.createElement('div');
      cell.className = 'step-cell';
      if (i <= state.finalChaserSteps) {
        cell.classList.add('filled-chaser');
      } else if (i <= state.finalPlayerSteps) {
        cell.classList.add('filled-player');
      }
      cell.textContent = String(i);
      cellsWrap.appendChild(cell);
    }

    if (state.finalPhase === 'player') {
      $('final-status-banner').textContent = `Takmičar gradi prednost (${state.finalPlayerSteps} koraka)`;
    } else if (state.finalPhase === 'pushback') {
      $('final-status-banner').textContent = '⏸ Vreme zaustavljeno — PRILIKA ZA VRAĆANJE!';
    } else {
      const remaining = Math.max(0, state.finalPlayerSteps - state.finalChaserSteps);
      $('final-status-banner').textContent = `Tragaču nedostaje još ${remaining} ${remaining === 1 ? 'korak' : 'koraka'}`;
    }
  }

  function setupFinalChasePlayerHalf() {
    clearAllTimers();
    state.finalPhase = 'player';
    state.finalTimeLeft = 120;
    state.finalPlayerSteps = 1; // 1 korak prednosti za 1 takmičara
    state.finalChaserSteps = 0;
    state.finalLocked = false;

    $('final-prize').textContent = fmtMoney(state.stake);
    $('final-timer').textContent = fmtTime(120);
    $('final-timer-box').classList.remove('urgent', 'paused');

    $('final-intro-title').textContent = `Finalna potera — ${state.playerName}, tvoja 2 minuta!`;
    $('final-intro-desc').textContent =
      `Krećeš sa 1 korakom prednosti. Odgovori na što više matematičkih pitanja u 2 minuta kako bi napravio prednost koju ${state.chaserName} neće moći da stigne!`;
    $('btn-final-go-label').textContent = 'Pokreni moja 2 minuta!';

    $('final-intro-card').classList.remove('hidden');
    $('final-play-card').classList.add('hidden');
    renderFinalTrack();
    showScreen('final');
  }

  function beginFinalPlayerClock() {
    Sound.lock();
    $('final-intro-card').classList.add('hidden');
    $('final-play-card').classList.remove('hidden');
    $('pushback-banner').classList.add('hidden');
    $('final-ai-thinking').classList.add('hidden');
    $('final-rapid-footer').classList.remove('hidden');

    loadNextFinalQuestion();

    state.finalTimerId = setInterval(() => {
      state.finalTimeLeft -= 1;
      $('final-timer').textContent = fmtTime(state.finalTimeLeft);
      if (state.finalTimeLeft <= 10 && state.finalTimeLeft > 0) {
        $('final-timer-box').classList.add('urgent');
        Sound.tick();
      }
      if (state.finalTimeLeft <= 0) {
        clearInterval(state.finalTimerId);
        state.finalTimerId = null;
        setupFinalChaseChaserHalf();
      }
    }, 1000);
  }

  function setupFinalChaseChaserHalf() {
    clearAllTimers();
    state.finalPhase = 'chaser';
    state.finalTimeLeft = 120;
    state.finalChaserSteps = 0;
    state.finalLocked = false;

    $('final-timer').textContent = fmtTime(120);
    $('final-timer-box').classList.remove('urgent', 'paused');

    $('final-intro-title').textContent = `Sada juri ${state.chaserName}! Cilj: ${state.finalPlayerSteps} koraka`;
    $('final-intro-desc').textContent = state.mode === 'ai'
      ? `${state.chaserName} ima 2 minuta da stigne tvojih ${state.finalPlayerSteps} koraka. Svaki put kada pogreši, vreme se zaustavlja i dobijaš šansu da ga vratiš 1 korak unazad!`
      : `Predaj uređaj Tragaču (${state.chaserName}). Ima 2 minuta da stigne ${state.finalPlayerSteps} koraka. Kad Tragač pogreši ili kaže Dalje, sat staje i ${state.playerName} ima šansu da ga vrati 1 korak unazad!`;
    $('btn-final-go-label').textContent = state.mode === 'ai' ? 'Pusti Tragača u poteru!' : `Startuj 2 minuta za ${state.chaserName}!`;

    $('final-intro-card').classList.remove('hidden');
    $('final-play-card').classList.add('hidden');
    renderFinalTrack();
  }

  function startFinalChaserClock() {
    if (state.finalTimerId) clearInterval(state.finalTimerId);
    $('final-timer-box').classList.remove('paused');

    state.finalTimerId = setInterval(() => {
      state.finalTimeLeft -= 1;
      $('final-timer').textContent = fmtTime(state.finalTimeLeft);
      if (state.finalTimeLeft <= 10 && state.finalTimeLeft > 0) {
        $('final-timer-box').classList.add('urgent');
        Sound.tick();
      }
      if (state.finalTimeLeft <= 0) {
        clearInterval(state.finalTimerId);
        state.finalTimerId = null;
        if (state.finalAiTimer) { clearTimeout(state.finalAiTimer); state.finalAiTimer = null; }
        showEndResult(true, 'won_final');
      }
    }, 1000);
  }

  function beginFinalChaserRun() {
    Sound.lock();
    $('final-intro-card').classList.add('hidden');
    $('final-play-card').classList.remove('hidden');
    $('pushback-banner').classList.add('hidden');

    startFinalChaserClock();
    loadNextFinalQuestion();
  }

  function loadNextFinalQuestion() {
    if (state.finalAiTimer) { clearTimeout(state.finalAiTimer); state.finalAiTimer = null; }
    state.finalLocked = false;
    state.pushbackEliminated = -1;

    const q = state.session.next(4);
    state.finalQ = q;

    $('final-q-grade').textContent = `${q.grade}. razred`;
    $('final-q-topic').textContent = q.topicTitle;
    $('final-q-feedback').textContent = '';
    $('final-q-feedback').className = 'inline-feedback';
    Diagrams.renderDiagram($('final-q-diagram'), q.diagram);
    MathFormat.renderMath($('final-q-text'), q.question);

    const isAiChasing = state.finalPhase === 'chaser' && state.mode === 'ai';
    $('final-ai-thinking').classList.toggle('hidden', !isAiChasing);
    $('final-rapid-footer').classList.toggle('hidden', isAiChasing);
    $('pushback-banner').classList.add('hidden');

    renderFinalOptions(isAiChasing, -1);

    if (isAiChasing) {
      const cfg = AI_CHASERS[state.aiLevel];
      $('final-ai-status').textContent = `${state.chaserName} rešava zadatak...`;
      const delay = cfg.finalDelay[0] + Math.random() * (cfg.finalDelay[1] - cfg.finalDelay[0]);
      state.finalAiTimer = setTimeout(() => {
        if (state.screen !== 'final' || state.finalPhase !== 'chaser' || state.finalTimeLeft <= 0) return;
        const aiRight = Math.random() < cfg.accuracy;
        if (aiRight) {
          handleFinalAiSuccess();
        } else {
          const wrongs = [0, 1, 2, 3].filter((i) => i !== q.correct);
          const aiWrongPick = wrongs[Math.floor(Math.random() * wrongs.length)];
          triggerPushback(aiWrongPick);
        }
      }, delay);
    }
  }

  function renderFinalOptions(disabledAll, eliminatedIdx) {
    const q = state.finalQ;
    const wrap = $('final-options');
    wrap.innerHTML = '';

    q.options.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'option-btn';
      btn.dataset.index = String(idx);
      if (disabledAll || idx === eliminatedIdx) btn.disabled = true;
      if (idx === eliminatedIdx) btn.classList.add('eliminated');

      const key = document.createElement('span');
      key.className = 'option-key';
      key.textContent = String(idx + 1);

      const txt = document.createElement('span');
      txt.className = 'option-text';
      MathFormat.renderMath(txt, opt);

      btn.appendChild(key);
      btn.appendChild(txt);
      btn.addEventListener('click', () => handleFinalOptionClick(idx));
      wrap.appendChild(btn);
    });
  }

  function handleFinalAiSuccess() {
    const q = state.finalQ;
    state.finalChaserSteps += 1;
    Sound.chaserStep();
    const btns = $('final-options').querySelectorAll('.option-btn');
    if (btns[q.correct]) btns[q.correct].classList.add('is-correct');
    $('final-q-feedback').textContent = `${state.chaserName} tačno! (+1)`;
    $('final-q-feedback').className = 'inline-feedback bad';
    renderFinalTrack();

    if (state.finalChaserSteps >= state.finalPlayerSteps) {
      clearAllTimers();
      setTimeout(() => showEndResult(false, 'caught_in_final'), 700);
      return;
    }

    setTimeout(() => {
      if (state.screen === 'final' && state.finalPhase === 'chaser' && state.finalTimeLeft > 0) {
        loadNextFinalQuestion();
      }
    }, 550);
  }

  function triggerPushback(chaserWrongIdx) {
    // Zaustavi sat Tragača!
    if (state.finalTimerId) { clearInterval(state.finalTimerId); state.finalTimerId = null; }
    if (state.finalAiTimer) { clearTimeout(state.finalAiTimer); state.finalAiTimer = null; }

    state.finalPhase = 'pushback';
    state.finalLocked = false;
    state.pushbackEliminated = chaserWrongIdx;

    Sound.wrong();
    $('final-timer-box').classList.add('paused');
    $('final-ai-thinking').classList.add('hidden');
    $('final-rapid-footer').classList.add('hidden');
    $('pushback-banner').classList.remove('hidden');
    $('pushback-sub').textContent = `${state.chaserName} je pogrešio! Na potezu je ${state.playerName}: odgovori tačno da vratiš Tragača 1 korak unazad.`;

    renderFinalTrack();
    renderFinalOptions(false, chaserWrongIdx);
  }

  function handleFinalOptionClick(idx) {
    if (state.finalLocked || state.screen !== 'final') return;
    const q = state.finalQ;
    const isSkip = idx === -1;
    const isRight = !isSkip && idx === q.correct;

    // 1) Takmičareva polovina Finalne potere
    if (state.finalPhase === 'player') {
      state.finalLocked = true;
      const btns = $('final-options').querySelectorAll('.option-btn');
      btns.forEach((b) => { b.disabled = true; });

      if (isRight) {
        state.finalPlayerSteps += 1;
        btns[idx]?.classList.add('is-correct');
        $('final-q-feedback').textContent = '+1 korak prednosti!';
        $('final-q-feedback').className = 'inline-feedback ok';
        Sound.correct();
      } else {
        if (!isSkip && btns[idx]) btns[idx].classList.add('is-wrong');
        if (btns[q.correct]) btns[q.correct].classList.add('is-correct');
        $('final-q-feedback').textContent = isSkip ? 'Preskočeno' : `Tačno: ${q.answerText}`;
        $('final-q-feedback').className = 'inline-feedback bad';
        Sound.wrong();
        state.mistakes.push({
          phase: 'Finalna potera',
          grade: q.grade,
          topic: q.topicTitle,
          question: q.question,
          chosen: isSkip ? 'Preskočeno' : q.options[idx],
          correct: q.answerText,
          explanation: q.explanation
        });
      }

      renderFinalTrack();
      setTimeout(() => {
        if (state.screen === 'final' && state.finalPhase === 'player' && state.finalTimeLeft > 0) {
          loadNextFinalQuestion();
        }
      }, isRight ? 340 : 620);
      return;
    }

    // 2) Čovek-Tragač u 2P modu
    if (state.finalPhase === 'chaser' && state.mode === 'human') {
      if (isRight) {
        state.finalLocked = true;
        state.finalChaserSteps += 1;
        const btns = $('final-options').querySelectorAll('.option-btn');
        btns.forEach((b) => { b.disabled = true; });
        btns[idx]?.classList.add('is-correct');
        $('final-q-feedback').textContent = `${state.chaserName} +1 korak!`;
        $('final-q-feedback').className = 'inline-feedback ok';
        Sound.chaserStep();
        renderFinalTrack();

        if (state.finalChaserSteps >= state.finalPlayerSteps) {
          clearAllTimers();
          setTimeout(() => showEndResult(false, 'caught_in_final'), 650);
          return;
        }
        setTimeout(() => {
          if (state.screen === 'final' && state.finalPhase === 'chaser' && state.finalTimeLeft > 0) {
            loadNextFinalQuestion();
          }
        }, 380);
      } else {
        // Čovek-Tragač pogrešio ili preskočio -> VRAĆANJE TRAGAČA!
        triggerPushback(isSkip ? -1 : idx);
      }
      return;
    }

    // 3) VRAĆANJE TRAGAČA (Pushback — odgovara Takmičar!)
    if (state.finalPhase === 'pushback') {
      state.finalLocked = true;
      const btns = $('final-options').querySelectorAll('.option-btn');
      btns.forEach((b) => { b.disabled = true; });

      if (isRight) {
        btns[idx]?.classList.add('is-correct');
        if (state.finalChaserSteps > 0) {
          state.finalChaserSteps -= 1;
          state.finalPushbacks += 1;
          $('final-q-feedback').textContent = `BRAVO! ${state.chaserName} vraćen 1 korak unazad!`;
        } else {
          state.finalPlayerSteps += 1;
          state.finalPushbacks += 1;
          $('final-q-feedback').textContent = `BRAVO! +1 dodatni korak prednosti!`;
        }
        $('final-q-feedback').className = 'inline-feedback ok';
        Sound.pushback();
      } else {
        if (!isSkip && btns[idx]) btns[idx].classList.add('is-wrong');
        if (btns[q.correct]) btns[q.correct].classList.add('is-correct');
        $('final-q-feedback').textContent = `Netačno (tačno: ${q.answerText}). Tragač nastavlja.`;
        $('final-q-feedback').className = 'inline-feedback bad';
        Sound.wrong();
      }

      renderFinalTrack();
      setTimeout(() => {
        if (state.screen !== 'final') return;
        state.finalPhase = 'chaser';
        renderFinalTrack();
        startFinalChaserClock();
        loadNextFinalQuestion();
      }, 1150);
    }
  }

  /* ==================== ZAVRŠNI EKRAN I KONFETE ==================== */
  function showEndResult(playerWon, reason) {
    clearAllTimers();
    const hero = $('result-hero');
    hero.classList.toggle('lost', !playerWon);

    $('result-icon').innerHTML = Icons.iconSVG(playerWon ? 'trophy' : 'shield', 'ui-icon');
    $('result-kicker').textContent = playerWon ? 'POBEDA TAKMIČARA!' : 'POBEDA TRAGAČA';
    $('result-title').textContent = playerWon
      ? `${state.playerName} je pobedio Tragača!`
      : `${state.chaserName} je pobedio u poteri!`;

    if (reason === 'won_final') {
      $('result-subtitle').textContent =
        `Fantastično! ${state.chaserName} je stigao do ${state.finalChaserSteps}/${state.finalPlayerSteps} koraka i vreme je isteklo.`;
    } else if (reason === 'caught_on_board') {
      $('result-subtitle').textContent =
        `${state.chaserName} te je sustigao na Tabli za beg. Pogledaj postupke ispod i pokušaj ponovo!`;
    } else {
      $('result-subtitle').textContent =
        `${state.chaserName} je dostigao svih ${state.finalPlayerSteps} koraka sa ${fmtTime(state.finalTimeLeft)} na satu.`;
    }

    const wonPrize = playerWon ? state.stake : 0;
    $('result-prize').textContent = fmtMoney(wonPrize);
    $('res-cb-score').textContent = String(state.cbCorrect);
    $('res-board-score').textContent = String(state.boardCorrect);
    $('res-final-score').textContent = reason === 'caught_on_board' ? '—' : String(state.finalPlayerSteps);
    $('res-pushbacks').textContent = String(state.finalPushbacks);

    saveRecord(state.grade, wonPrize, playerWon);
    refreshCurriculumPanel();

    // Lista grešaka za učenje
    const mPanel = $('mistakes-panel');
    const mList = $('mistakes-list');
    mList.innerHTML = '';
    if (state.mistakes.length > 0) {
      mPanel.classList.remove('hidden');
      state.mistakes.forEach((m) => {
        const item = document.createElement('div');
        item.className = 'mistake-item';

        const meta = document.createElement('div');
        meta.className = 'q-meta';
        meta.innerHTML = `<span class="meta-chip">${m.phase}</span><span class="meta-chip meta-chip-subtle">${m.grade}. razred · ${m.topic}</span>`;

        const qEl = document.createElement('div');
        qEl.className = 'mistake-q';
        MathFormat.renderMath(qEl, m.question);

        const ans = document.createElement('div');
        ans.className = 'mistake-ans';
        const wSpan = document.createElement('span');
        wSpan.className = 'wrong-txt';
        wSpan.textContent = `Tvoj odgovor: ${m.chosen}`;
        const rSpan = document.createElement('span');
        rSpan.className = 'right-txt';
        rSpan.textContent = `Tačno: ${m.correct}`;
        ans.appendChild(wSpan);
        ans.appendChild(rSpan);

        const exp = document.createElement('p');
        exp.className = 'mistake-exp';
        MathFormat.renderMath(exp, `Objašnjenje: ${m.explanation}`);

        item.appendChild(meta);
        item.appendChild(qEl);
        item.appendChild(ans);
        item.appendChild(exp);
        mList.appendChild(item);
      });
    } else {
      mPanel.classList.add('hidden');
    }

    showScreen('result');
    if (playerWon) {
      Sound.victory();
      launchConfetti();
    } else {
      Sound.caught();
    }
  }

  function launchConfetti() {
    const canvas = $('confetti-canvas');
    if (!canvas) return;
    canvas.classList.remove('hidden');
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const colors = ['#22d3ee', '#f59e0b', '#10b981', '#ef4444', '#f8fafc'];
    const pieces = Array.from({ length: 90 }, () => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * 200,
      r: 4 + Math.random() * 6,
      vx: (Math.random() - 0.5) * 4,
      vy: 3 + Math.random() * 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      rot: Math.random() * 360
    }));
    let frames = 0;
    function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pieces.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += 5;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rot * Math.PI) / 180);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r);
        ctx.restore();
      });
      frames++;
      if (frames < 140) requestAnimationFrame(tick);
      else canvas.classList.add('hidden');
    }
    requestAnimationFrame(tick);
  }

  /* ==================== TASTATURA ==================== */
  function handleGlobalKeydown(e) {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;

    // Faza 1: Brzopotezna (1-4 i Space za Dalje)
    if (state.screen === 'cashbuilder' && !$('cb-play-card').classList.contains('hidden')) {
      if (['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault();
        handleCashBuilderAnswer(Number(e.key) - 1);
      } else if (e.code === 'Space') {
        e.preventDefault();
        handleCashBuilderAnswer(-1);
      }
      return;
    }

    // Faza 2B: Tabla za beg
    if (state.screen === 'board' && !state.boardRevealed) {
      if (state.mode === 'human' && state.twoPInput === 'keys') {
        // Takmičar: 1, 2, 3  |  Tragač: 8, 9, 0
        if (['1', '2', '3'].includes(e.key) && state.boardPlayerPick === null) {
          e.preventDefault();
          state.boardPlayerPick = Number(e.key) - 1;
          Sound.lock();
          updateDuelPills();
          if (state.boardChaserPick !== null) revealBoardRound();
        } else if (['8', '9', '0'].includes(e.key) && state.boardChaserPick === null) {
          e.preventDefault();
          const map = { '8': 0, '9': 1, '0': 2 };
          state.boardChaserPick = map[e.key];
          Sound.lock();
          updateDuelPills();
          if (state.boardPlayerPick !== null) revealBoardRound();
        }
      } else if (state.mode === 'ai' || (state.mode === 'human' && state.twoPInput === 'pass' && $('privacy-curtain').classList.contains('hidden'))) {
        const keyMap = { '1': 0, '2': 1, '3': 2, a: 0, b: 1, c: 2, A: 0, B: 1, C: 2 };
        if (e.key in keyMap) {
          e.preventDefault();
          handleBoardOptionClick(keyMap[e.key]);
        }
      }
      return;
    }

    // Faza 3: Finalna potera (1-4 i Space za Dalje)
    if (state.screen === 'final' && !$('final-play-card').classList.contains('hidden')) {
      const isAiChasing = state.finalPhase === 'chaser' && state.mode === 'ai';
      if (isAiChasing) return;
      if (['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        if (state.finalPhase === 'pushback' && idx === state.pushbackEliminated) return;
        e.preventDefault();
        handleFinalOptionClick(idx);
      } else if (e.code === 'Space' && state.finalPhase !== 'pushback') {
        e.preventDefault();
        handleFinalOptionClick(-1);
      }
    }
  }

  /* ==================== TEMA I ZVUK ==================== */
  function syncThemeIcon() {
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    const btn = $('btn-theme');
    if (btn) btn.innerHTML = Icons.iconSVG(isLight ? 'moon' : 'sun', 'ui-icon');
  }

  function syncMuteIcon() {
    const btn = $('btn-mute');
    if (btn) btn.innerHTML = Icons.iconSVG(Sound.isMuted() ? 'volume-x' : 'volume-2', 'ui-icon');
  }

  /* ==================== INICIJALIZACIJA ==================== */
  function bindEvents() {
    // Mod igre (AI vs Čovek)
    [$('mode-ai'), $('mode-human')].forEach((btn) => {
      btn.addEventListener('click', () => {
        Sound.click();
        state.mode = btn.dataset.mode;
        $('mode-ai').classList.toggle('active', state.mode === 'ai');
        $('mode-ai').setAttribute('aria-pressed', String(state.mode === 'ai'));
        $('mode-human').classList.toggle('active', state.mode === 'human');
        $('mode-human').setAttribute('aria-pressed', String(state.mode === 'human'));
        $('ai-options').classList.toggle('hidden', state.mode !== 'ai');
        $('human-options').classList.toggle('hidden', state.mode !== 'human');
        $('chaser-name-wrap').classList.toggle('hidden', state.mode !== 'human');
      });
    });

    // AI nivo
    document.querySelectorAll('#ai-level-group .chaser-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        Sound.click();
        state.aiLevel = btn.dataset.level;
        document.querySelectorAll('#ai-level-group .chaser-pill').forEach((b) => b.classList.toggle('active', b === btn));
      });
    });

    // 2P način odgovaranja
    [$('input-pass'), $('input-keys')].forEach((btn) => {
      btn.addEventListener('click', () => {
        Sound.click();
        state.twoPInput = btn.dataset.input;
        $('input-pass').classList.toggle('active', state.twoPInput === 'pass');
        $('input-keys').classList.toggle('active', state.twoPInput === 'keys');
      });
    });

    // Razredi 1–8
    document.querySelectorAll('.grade-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        Sound.click();
        state.grade = Number(btn.dataset.grade);
        document.querySelectorAll('.grade-btn').forEach((b) => b.classList.toggle('active', b === btn));
        refreshCurriculumPanel();
      });
    });

    // Start, Home
    $('btn-start-game').addEventListener('click', startNewMatch);
    $('btn-home').addEventListener('click', () => {
      clearAllTimers();
      showScreen('lobby');
    });

    // Faza 1
    $('btn-cb-go').addEventListener('click', beginCashBuilder);
    $('btn-cb-skip').addEventListener('click', () => handleCashBuilderAnswer(-1));

    // Faza 2A: Custom ponude za 2P Tragača
    $('btn-high-minus').addEventListener('click', () => {
      state.offers.high = Math.max(state.offers.mid + 10000, state.offers.high - 10000);
      $('custom-high-val').textContent = fmtMoney(state.offers.high);
    });
    $('btn-high-plus').addEventListener('click', () => {
      state.offers.high = Math.min(500000, state.offers.high + 10000);
      $('custom-high-val').textContent = fmtMoney(state.offers.high);
    });
    $('btn-low-minus').addEventListener('click', () => {
      state.offers.low = Math.max(1000, state.offers.low - 5000);
      $('custom-low-val').textContent = fmtMoney(state.offers.low);
    });
    $('btn-low-plus').addEventListener('click', () => {
      state.offers.low = Math.min(Math.max(5000, state.offers.mid - 5000), state.offers.low + 5000);
      $('custom-low-val').textContent = fmtMoney(state.offers.low);
    });
    $('btn-confirm-human-offers').addEventListener('click', () => {
      Sound.lock();
      $('human-offer-setup').classList.add('hidden');
      $('offers-choose-layout').classList.remove('hidden');
      renderOfferCards();
    });

    // Izbor ponude
    $('btn-offer-high').addEventListener('click', () => selectOffer('high'));
    $('btn-offer-mid').addEventListener('click', () => selectOffer('mid'));
    $('btn-offer-low').addEventListener('click', () => selectOffer('low'));

    // Faza 2B
    $('btn-curtain-continue').addEventListener('click', revealChaserTurnPassAndPlay);
    $('btn-board-next').addEventListener('click', handleBoardNextClick);

    // Faza 3
    $('btn-final-go').addEventListener('click', () => {
      if (state.finalPhase === 'player') beginFinalPlayerClock();
      else beginFinalChaserRun();
    });
    $('btn-final-skip').addEventListener('click', () => handleFinalOptionClick(-1));

    // Rezultat
    $('btn-play-again').addEventListener('click', startNewMatch);
    $('btn-back-lobby').addEventListener('click', () => {
      clearAllTimers();
      showScreen('lobby');
    });

    // Modal: Godišnji plan i test datuma
    const openCurrModal = () => {
      const d = activeDate();
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      $('input-sim-date').value = `${yyyy}-${mm}-${dd}`;
      renderCurriculumModal(state.grade);
      $('modal-curriculum').classList.remove('hidden');
    };
    $('btn-open-curriculum').addEventListener('click', openCurrModal);
    $('btn-curriculum-top').addEventListener('click', openCurrModal);
    $('btn-curr-close').addEventListener('click', () => $('modal-curriculum').classList.add('hidden'));
    $('modal-curriculum').addEventListener('click', (e) => {
      if (e.target === $('modal-curriculum')) $('modal-curriculum').classList.add('hidden');
    });

    $('input-sim-date').addEventListener('change', (e) => {
      if (e.target.value) {
        const [y, m, d] = e.target.value.split('-').map(Number);
        state.customDate = new Date(y, m - 1, d);
      } else {
        state.customDate = null;
      }
      refreshCurriculumPanel();
      renderCurriculumModal(state.grade);
    });

    $('btn-reset-today').addEventListener('click', () => {
      state.customDate = null;
      const now = new Date();
      $('input-sim-date').value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      refreshCurriculumPanel();
      renderCurriculumModal(state.grade);
    });

    // Tema i zvuk
    $('btn-theme').addEventListener('click', () => {
      const cur = document.documentElement.getAttribute('data-theme');
      const next = cur === 'light' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', next);
      try { localStorage.setItem('matematicka_potera_theme', next); } catch (e) {}
      syncThemeIcon();
    });

    $('btn-mute').addEventListener('click', () => {
      Sound.toggleMute();
      syncMuteIcon();
    });

    window.addEventListener('keydown', handleGlobalKeydown);
  }

  document.addEventListener('DOMContentLoaded', () => {
    Icons.hydrateIcons(document);
    syncThemeIcon();
    syncMuteIcon();
    Scratchpad.initScratchpad();
    bindEvents();
    refreshCurriculumPanel();

    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  });
})();
