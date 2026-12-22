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
    modalGrade: 5,
    playerName: 'Takmičar',
    chaserName: 'Milica „Analitičar“',
    customDate: null,    // null = stvarni današnji datum

    session: null,       // QuestionEngine session
    screen: 'lobby',
    matchToken: 0,
    pendingTimeouts: new Set(),
    confettiRafId: null,
    scratchPausedTarget: null,

    // Faza 1
    cbTimeLeft: 60,
    cbTimerId: null,
    cbCorrect: 0,
    cbBank: 0,
    cbCurrentQ: null,
    cbLocked: false,

    // Serija tačnih odgovora (Streak)
    currentStreak: 0,
    bestStreak: 0,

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
    boardAnimating: false,
    boardTurn: 'player', // za Pass-and-Play: 'player' | 'curtain_to_chaser' | 'chaser' | 'reveal'
    boardAiTimer: null,
    boardCountdownId: null,
    boardCountdownRemainingMs: 0,
    boardCountdownTotalMs: 0,
    boardCountdownLastSec: 0,
    boardCountdownWaitingFor: null,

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
    waitingPushbackResume: false,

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

  function isMatchActive() {
    return state.screen !== 'lobby' && state.screen !== 'result';
  }

  function prefersReducedMotion() {
    return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function scheduleTimeout(fn, ms) {
    const token = state.matchToken;
    const id = setTimeout(() => {
      state.pendingTimeouts.delete(id);
      if (token !== state.matchToken) return;
      fn();
    }, ms);
    state.pendingTimeouts.add(id);
    return id;
  }

  function cancelTimeout(id) {
    if (!id) return;
    clearTimeout(id);
    state.pendingTimeouts.delete(id);
  }

  function stopBoardCountdown(hide = true) {
    if (state.boardCountdownId) {
      clearInterval(state.boardCountdownId);
      state.boardCountdownId = null;
    }
    if (hide) {
      state.boardCountdownRemainingMs = 0;
      state.boardCountdownTotalMs = 0;
      state.boardCountdownLastSec = 0;
      state.boardCountdownWaitingFor = null;
      const wrap = $('board-countdown-wrap');
      if (wrap) {
        wrap.classList.add('hidden');
        wrap.classList.remove('urgent');
      }
      const fill = $('board-countdown-fill');
      if (fill) fill.style.width = '100%';
    }
  }

  function stopConfetti() {
    if (state.confettiRafId) {
      cancelAnimationFrame(state.confettiRafId);
      state.confettiRafId = null;
    }
    const canvas = $('confetti-canvas');
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
      canvas.classList.add('hidden');
    }
  }

  function closeAllModals() {
    const currModal = $('modal-curriculum');
    if (currModal) currModal.classList.add('hidden');
    const rulesModal = $('modal-rules');
    if (rulesModal) rulesModal.classList.add('hidden');
    if (typeof Scratchpad !== 'undefined' && Scratchpad.close) {
      Scratchpad.close();
    } else {
      const scratchModal = $('modal-scratchpad');
      if (scratchModal) scratchModal.classList.add('hidden');
    }
  }

  function clearAllTimers() {
    if (state.cbTimerId) { clearInterval(state.cbTimerId); state.cbTimerId = null; }
    if (state.finalTimerId) { clearInterval(state.finalTimerId); state.finalTimerId = null; }
    stopBoardCountdown(true);
    if (state.boardAiTimer) { cancelTimeout(state.boardAiTimer); state.boardAiTimer = null; }
    if (state.finalAiTimer) { cancelTimeout(state.finalAiTimer); state.finalAiTimer = null; }
    state.pendingTimeouts.forEach((id) => clearTimeout(id));
    state.pendingTimeouts.clear();
    state.scratchPausedTarget = null;
    state.boardAnimating = false;
    state.waitingPushbackResume = false;

    const cbPaused = $('cb-timer-paused');
    if (cbPaused) cbPaused.classList.add('hidden');
    const cbBox = $('cb-timer-box');
    if (cbBox) cbBox.classList.remove('paused');

    const finalPaused = $('final-timer-paused');
    if (finalPaused) finalPaused.classList.add('hidden');
  }

  function showScreen(name) {
    state.scratchPausedTarget = null;
    closeAllModals();
    stopConfetti();
    state.screen = name;
    ['lobby', 'cashbuilder', 'offers', 'board', 'final', 'result'].forEach((s) => {
      const el = $(`screen-${s}`);
      if (el) el.classList.toggle('hidden', s !== name);
    });
    const scratchBtn = $('btn-scratchpad');
    if (scratchBtn) {
      scratchBtn.classList.toggle('hidden', name === 'lobby' || name === 'result');
    }
    if ((name === 'lobby' || name === 'offers' || name === 'result') && typeof Scratchpad !== 'undefined' && Scratchpad.setQuestion) {
      Scratchpad.setQuestion('');
    }
    updateStreakHUD();
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }

  function returnToLobby() {
    state.matchToken += 1;
    clearAllTimers();
    if (typeof Scratchpad !== 'undefined') {
      if (Scratchpad.clear) Scratchpad.clear();
      if (Scratchpad.setQuestion) Scratchpad.setQuestion('');
    }
    showScreen('lobby');
  }

  function updateStreakHUD() {
    const cbBadge = $('cb-streak-badge');
    const cbText = $('cb-streak-text');
    if (cbBadge && cbText) {
      const showCb = state.screen === 'cashbuilder' && state.currentStreak >= 3;
      cbBadge.classList.toggle('hidden', !showCb);
      if (showCb) cbText.textContent = `🔥 ${state.currentStreak} u nizu`;
    }
    const fBadge = $('final-streak-badge');
    const fText = $('final-streak-text');
    if (fBadge && fText) {
      const showFinal = state.screen === 'final' && state.finalPhase === 'player' && state.currentStreak >= 3;
      fBadge.classList.toggle('hidden', !showFinal);
      if (showFinal) fText.textContent = `🔥 ${state.currentStreak} u nizu`;
    }
  }

  function recordStreak(isRight) {
    if (isRight) {
      state.currentStreak += 1;
      if (state.currentStreak > state.bestStreak) {
        state.bestStreak = state.currentStreak;
      }
    } else {
      state.currentStreak = 0;
    }
    updateStreakHUD();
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
    state.modalGrade = modalGrade;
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
    state.matchToken += 1;
    clearAllTimers();
    if (typeof Scratchpad !== 'undefined') {
      if (Scratchpad.clear) Scratchpad.clear();
      if (Scratchpad.setQuestion) Scratchpad.setQuestion('');
    }
    Sound.click();

    state.playerName = getPlayerDisplayName();
    state.chaserName = getChaserDisplayName();
    state.session = QuestionEngine.createQuestionSession(state.grade, activeDate());

    state.cbTimeLeft = 60;
    state.cbCorrect = 0;
    state.cbBank = 0;
    state.cbLocked = false;
    state.currentStreak = 0;
    state.bestStreak = 0;
    state.boardCorrect = 0;
    state.finalPushbacks = 0;
    state.mistakes = [];

    // Pripremi Ekran 2 (Brzopotezna runda)
    $('cb-timer').textContent = fmtTime(60);
    $('cb-timer-box').classList.remove('urgent', 'paused');
    $('cb-timer-paused').classList.add('hidden');
    $('cb-bank').textContent = fmtMoney(0);
    $('cb-correct-count').textContent = '0';
    $('cb-intro-player').textContent = `${state.playerName}, spremi se za Brzopoteznu rundu!`;
    $('cb-human-note').classList.toggle('hidden', state.mode !== 'human');
    $('cb-intro-card').classList.remove('hidden');
    $('cb-play-card').classList.add('hidden');

    showScreen('cashbuilder');
  }

  /* ==================== FAZA 1: BRZOPOTEZNA RUNDA ==================== */
  function startCashBuilderInterval() {
    if (state.cbTimerId) {
      clearInterval(state.cbTimerId);
      state.cbTimerId = null;
    }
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

  function beginCashBuilder() {
    if (state.cbTimerId) {
      clearInterval(state.cbTimerId);
      state.cbTimerId = null;
    }
    Sound.lock();
    $('cb-intro-card').classList.add('hidden');
    $('cb-play-card').classList.remove('hidden');

    state.cbTimeLeft = 60;
    state.currentStreak = 0;
    updateStreakHUD();
    loadNextCashBuilderQuestion();
    startCashBuilderInterval();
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
    if (typeof Scratchpad !== 'undefined' && Scratchpad.setQuestion) {
      Scratchpad.setQuestion(q.question);
    }

    const wrap = $('cb-options');
    wrap.textContent = '';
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

    recordStreak(isRight);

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

    scheduleTimeout(() => {
      if (state.screen === 'cashbuilder' && state.cbTimeLeft > 0) {
        loadNextCashBuilderQuestion();
      }
    }, isRight ? 340 : 620);
  }

  function finishCashBuilder() {
    clearAllTimers();
    Sound.lock();
    // Izračunaj 3 autentične ponude
    const earned = state.cbBank;
    const mid = earned > 0 ? earned : 10000;
    const high = earned > 0 ? Math.max(earned * 3, earned + 40000) : 50000;
    const low = earned >= 30000 ? Math.max(5000, Math.round((earned / 3) / 5000) * 5000) : 5000;

    state.offers = { high, mid, low };
    $('offers-earned').textContent = fmtMoney(earned);

    const midTag = $('offer-mid-tag');
    if (midTag) {
      midTag.textContent = earned === 0
        ? 'SREDNJA PONUDA (OSNOVNI ULOG)'
        : 'SREDNJA PONUDA (OSVOJENA SUMA)';
    }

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

    const midTag = $('offer-mid-tag');
    if (midTag) {
      midTag.textContent = state.cbBank === 0
        ? 'SREDNJA PONUDA (OSNOVNI ULOG)'
        : 'SREDNJA PONUDA (OSVOJENA SUMA)';
    }

    $('offer-high-amount').textContent = fmtMoney(state.offers.high);
    $('offer-mid-amount').textContent = fmtMoney(state.offers.mid);
    $('offer-low-amount').textContent = fmtMoney(state.offers.low);

    renderMiniOfferBoard();
  }

  function renderMiniOfferBoard() {
    const el = $('offers-mini-board');
    el.textContent = '';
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
      div.className = `board-rung ${r.cls}`.trim();

      const numSpan = document.createElement('span');
      numSpan.className = 'rung-num';
      numSpan.textContent = r.pos === 7 ? '★' : String(r.pos);

      const centerSpan = document.createElement('span');
      centerSpan.className = 'rung-center';
      centerSpan.textContent = r.label;

      div.appendChild(numSpan);
      div.appendChild(centerSpan);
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

  function renderLiveBoard(animOpts) {
    const opts = animOpts || {};
    const el = $('live-chase-board');
    el.textContent = '';

    const escaped = state.playerPos >= BOARD_BASE_POS;
    const caught = !escaped && state.chaserPos >= state.playerPos;
    const gap = Math.max(0, state.playerPos - state.chaserPos);
    const isDanger = !escaped && !caught && gap === 1;
    const playerInitial = (state.playerName.trim().charAt(0) || 'I').toUpperCase();

    const gapEl = $('board-gap');
    const gapBox = $('board-gap-box');
    if (gapEl) {
      gapEl.classList.toggle('urgent', isDanger);
      gapEl.textContent = escaped
        ? 'U Bazi!'
        : isDanger
          ? 'OPASNOST · 1 korak!'
          : `${gap} koraka`;
    }
    if (gapBox) {
      gapBox.classList.toggle('urgent', isDanger);
    }

    const mobileSummary = $('board-mobile-summary');
    if (mobileSummary) {
      if (escaped) {
        mobileSummary.textContent = `★ ${state.playerName} u Sigurnoj Bazi (${fmtMoney(state.stake)})!`;
      } else if (caught) {
        mobileSummary.textContent = `🚨 ${state.chaserName} te je sustigao na polju ${state.playerPos}!`;
      } else {
        mobileSummary.textContent = isDanger
          ? `${state.chaserName}: polje ${state.chaserPos} · ${state.playerName}: polje ${state.playerPos} · OPASNOST (1 korak!)`
          : `${state.chaserName}: polje ${state.chaserPos} · ${state.playerName}: polje ${state.playerPos} · razmak ${gap}`;
      }
    }

    for (let pos = 0; pos <= BOARD_BASE_POS; pos++) {
      const div = document.createElement('div');
      let cls = '';
      let label = `Polje ${pos}`;
      let shortLabel = String(pos);

      if (pos === BOARD_BASE_POS) {
        cls = 'is-base';
        label = escaped ? `★ ${state.playerName} U BAZI!` : 'SIGURNA BAZA (FINALE)';
        shortLabel = '★';
      } else if (pos === state.chaserPos && pos === state.playerPos) {
        cls = 'is-chaser-head';
        label = `UHVAĆEN! (${state.chaserName})`;
        shortLabel = 'T!';
      } else if (pos === state.chaserPos) {
        cls = 'is-chaser-head';
        label = `TRAGAČ · ${state.chaserName}`;
        shortLabel = 'T';
      } else if (pos < state.chaserPos) {
        cls = 'is-chaser-trail';
        label = 'Osvojio Tragač';
        shortLabel = String(pos);
      } else if (pos === state.playerPos) {
        cls = 'is-player-pos';
        label = `${state.playerName} · ${fmtMoney(state.stake)}`;
        shortLabel = playerInitial;
      }

      if (opts.animatePlayer && ((pos === state.playerPos && !escaped) || (pos === BOARD_BASE_POS && escaped))) {
        cls += ' step-pop';
      }
      if (opts.animateChaser && pos === state.chaserPos) {
        cls += ' chaser-drop';
      }

      div.className = `board-rung ${cls}`.trim();

      const numSpan = document.createElement('span');
      numSpan.className = 'rung-num';
      numSpan.textContent = pos === BOARD_BASE_POS ? '★' : String(pos);

      const centerSpan = document.createElement('span');
      centerSpan.className = 'rung-center rung-full';
      centerSpan.textContent = label;

      const shortSpan = document.createElement('span');
      shortSpan.className = 'rung-short';
      shortSpan.textContent = shortLabel;

      div.appendChild(numSpan);
      div.appendChild(centerSpan);
      div.appendChild(shortSpan);
      el.appendChild(div);
    }
  }

  function getBoardCountdownSeconds() {
    return state.grade <= 4 ? 9 : 6;
  }

  function startBoardCountdown(waitingFor) {
    if (state.boardRevealed || state.screen !== 'board') return;
    if (state.mode === 'human' && state.twoPInput === 'pass') return;
    if (state.boardCountdownId || state.boardCountdownWaitingFor) return;

    const totalSec = getBoardCountdownSeconds();
    state.boardCountdownTotalMs = totalSec * 1000;
    state.boardCountdownRemainingMs = totalSec * 1000;
    state.boardCountdownLastSec = totalSec;
    state.boardCountdownWaitingFor = waitingFor;

    const wrap = $('board-countdown-wrap');
    const label = $('board-countdown-label');
    const secEl = $('board-countdown-sec');
    const fill = $('board-countdown-fill');

    if (label) {
      const targetName = waitingFor === 'player' ? state.playerName : state.chaserName;
      label.textContent = `${targetName}, vreme za odgovor:`;
    }
    if (secEl) secEl.textContent = `${totalSec}s`;
    if (fill) fill.style.width = '100%';
    if (wrap) {
      wrap.classList.remove('hidden', 'urgent');
    }

    resumeBoardCountdown();
  }

  function resumeBoardCountdown() {
    if (state.boardCountdownId || !state.boardCountdownWaitingFor || state.boardRevealed) return;
    const token = state.matchToken;
    const wrap = $('board-countdown-wrap');
    const secEl = $('board-countdown-sec');
    const fill = $('board-countdown-fill');

    state.boardCountdownId = setInterval(() => {
      if (token !== state.matchToken || state.screen !== 'board' || state.boardRevealed) {
        stopBoardCountdown(true);
        return;
      }
      state.boardCountdownRemainingMs = Math.max(0, state.boardCountdownRemainingMs - 100);
      const pct = state.boardCountdownTotalMs > 0
        ? (state.boardCountdownRemainingMs / state.boardCountdownTotalMs) * 100
        : 0;
      if (fill) fill.style.width = `${pct}%`;

      const sec = Math.ceil(state.boardCountdownRemainingMs / 1000);
      if (sec !== state.boardCountdownLastSec && sec > 0) {
        state.boardCountdownLastSec = sec;
        if (secEl) secEl.textContent = `${sec}s`;
        if (sec <= 3) {
          if (wrap) wrap.classList.add('urgent');
          Sound.tick();
        }
      }

      if (state.boardCountdownRemainingMs <= 0) {
        stopBoardCountdown(true);
        if (state.boardPlayerPick === null) state.boardPlayerPick = -1;
        if (state.boardChaserPick === null) state.boardChaserPick = -1;
        updateDuelPills();
        revealBoardRound();
      }
    }, 100);
  }

  function scheduleBoardAiAnswer() {
    if (state.mode !== 'ai' || state.screen !== 'board' || state.boardRevealed || state.boardChaserPick !== null) return;
    if (state.boardAiTimer) {
      cancelTimeout(state.boardAiTimer);
      state.boardAiTimer = null;
    }
    const q = state.boardQ;
    if (!q) return;
    const cfg = AI_CHASERS[state.aiLevel];
    const delay = cfg.boardDelay[0] + Math.random() * (cfg.boardDelay[1] - cfg.boardDelay[0]);
    state.boardAiTimer = scheduleTimeout(() => {
      state.boardAiTimer = null;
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
      } else {
        startBoardCountdown('player');
      }
    }, delay);
  }

  function loadNextBoardQuestion() {
    if (state.boardAiTimer) { cancelTimeout(state.boardAiTimer); state.boardAiTimer = null; }
    stopBoardCountdown(true);

    const q = state.session.next(3); // Autentično 3 opcije A, B, C na Tabli!
    state.boardQ = q;
    state.boardPlayerPick = null;
    state.boardChaserPick = null;
    state.boardRevealed = false;
    state.boardAnimating = false;
    state.boardTurn = 'player';

    $('board-q-grade').textContent = `${q.grade}. razred`;
    $('board-q-topic').textContent = q.topicTitle;
    Diagrams.renderDiagram($('board-q-diagram'), q.diagram);
    MathFormat.renderMath($('board-q-text'), q.question);
    if (typeof Scratchpad !== 'undefined' && Scratchpad.setQuestion) {
      Scratchpad.setQuestion(q.question);
    }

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
      scheduleBoardAiAnswer();
    }
  }

  function updateDuelPills() {
    const pPill = $('status-player-pill');
    const cPill = $('status-chaser-pill');
    const pLocked = state.boardPlayerPick !== null;
    const cLocked = state.boardChaserPick !== null;

    pPill.classList.toggle('locked', pLocked);
    cPill.classList.toggle('locked', cLocked);

    $('status-player-text').textContent = state.boardPlayerPick === -1
      ? `${state.playerName}: isteklo vreme`
      : pLocked
        ? `${state.playerName}: zaključao 🔒`
        : `${state.playerName} bira odgovor...`;

    $('status-chaser-text').textContent = state.boardChaserPick === -1
      ? `${state.chaserName}: isteklo vreme`
      : cLocked
        ? `${state.chaserName}: zaključao 🔒`
        : (state.mode === 'human' && state.twoPInput === 'pass' && state.boardTurn === 'player')
          ? `${state.chaserName} čeka svoj red`
          : `${state.chaserName} razmišlja...`;
  }

  function renderBoardOptions() {
    const q = state.boardQ;
    const wrap = $('board-options');
    wrap.textContent = '';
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
      } else {
        startBoardCountdown('chaser');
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
        // Očisti pomoćni papir pre predaje uređaja Tragaču!
        if (typeof Scratchpad !== 'undefined') {
          if (Scratchpad.close) Scratchpad.close();
          if (Scratchpad.clear) Scratchpad.clear();
          if (Scratchpad.setQuestion) Scratchpad.setQuestion('');
        }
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
    if (typeof Scratchpad !== 'undefined' && Scratchpad.setQuestion && state.boardQ) {
      Scratchpad.setQuestion(state.boardQ.question);
    }
    renderBoardOptions(); // potpuno čista dugmad bez ikakve oznake šta je Takmičar izabrao!
    updateDuelPills();
  }

  function revealBoardRound() {
    if (state.boardRevealed) return;
    state.boardRevealed = true;
    state.boardAnimating = true;
    state.boardTurn = 'reveal';
    if (state.boardAiTimer) { cancelTimeout(state.boardAiTimer); state.boardAiTimer = null; }
    stopBoardCountdown(true);

    const q = state.boardQ;
    const pTimedOut = state.boardPlayerPick === -1;
    const cTimedOut = state.boardChaserPick === -1;
    const pRight = state.boardPlayerPick === q.correct;
    const cRight = state.boardChaserPick === q.correct;

    const btns = $('board-options').querySelectorAll('.option-btn');
    btns.forEach((btn, idx) => {
      btn.disabled = true;
      btn.classList.remove('selected-player');
      const badges = btn.querySelector('.option-badges');
      badges.textContent = '';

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
    // Korak 1: Pomera se Takmičar (.step-pop)
    if (pRight) {
      state.playerPos += 1;
      state.boardCorrect += 1;
      summaryParts.push(`✓ ${state.playerName} tačno (+1 korak ka Bazi)`);
      renderLiveBoard({ animatePlayer: true });
      Sound.correct();
    } else {
      summaryParts.push(pTimedOut
        ? `✗ ${state.playerName} — isteklo vreme (ostaje na mestu)`
        : `✗ ${state.playerName} pogrešno (ostaje na mestu)`);
      renderLiveBoard();
      Sound.wrong();
      state.mistakes.push({
        phase: 'Tabla za beg',
        grade: q.grade,
        topic: q.topicTitle,
        question: q.question,
        chosen: pTimedOut ? 'Isteklo vreme' : (q.options[state.boardPlayerPick] || '—'),
        correct: q.answerText,
        explanation: q.explanation
      });
    }

    // Korak 2: Posle 360 ms pomera se Tragač (.chaser-drop + Sound.chaserStep)
    scheduleTimeout(() => {
      state.boardAnimating = false;
      if (state.screen !== 'board') return;

      if (cRight) {
        state.chaserPos += 1;
        summaryParts.push('Tragač tačno (+1 korak bliže)');
        renderLiveBoard({ animateChaser: true });
        Sound.chaserStep();
      } else {
        summaryParts.push(cTimedOut
          ? 'Tragač — isteklo vreme (stao je!)'
          : 'Tragač pogrešno (stao je!)');
        renderLiveBoard();
      }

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
        $('board-reveal-summary').textContent = summaryParts.join(' · ');
        const isPass = state.mode === 'human' && state.twoPInput === 'pass';
        $('btn-board-next').textContent = isPass
          ? `Sledeće pitanje (preuzima ${state.playerName}) →`
          : 'Sledeće pitanje →';
      }

      MathFormat.renderMath($('board-reveal-explanation'), `Postupak: ${q.explanation}`);
      $('board-reveal-box').classList.remove('hidden');
    }, 360);
  }

  function handleBoardNextClick() {
    if (state.boardAnimating) return;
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
    state.waitingPushbackResume = false;
    state.currentStreak = 0;

    $('final-prize').textContent = fmtMoney(state.stake);
    $('final-timer').textContent = fmtTime(120);
    $('final-timer-box').classList.remove('urgent', 'paused');
    $('final-timer-paused').classList.add('hidden');
    $('pushback-resume-wrap').classList.add('hidden');

    $('final-intro-card').classList.remove('is-chaser-intro');
    $('final-intro-title').textContent = `Finalna potera — ${state.playerName}, tvoja 2 minuta!`;
    $('final-intro-desc').textContent =
      `Krećeš sa 1 korakom prednosti. Odgovori na što više matematičkih pitanja u 2 minuta kako bi napravio prednost koju ${state.chaserName} neće moći da stigne!`;
    $('btn-final-go-label').textContent = 'Pokreni moja 2 minuta!';

    $('final-intro-card').classList.remove('hidden');
    $('final-play-card').classList.add('hidden');
    renderFinalTrack();
    showScreen('final');
  }

  function startFinalPlayerInterval() {
    if (state.finalTimerId) {
      clearInterval(state.finalTimerId);
      state.finalTimerId = null;
    }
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

  function beginFinalPlayerClock() {
    if (state.finalTimerId) {
      clearInterval(state.finalTimerId);
      state.finalTimerId = null;
    }
    Sound.lock();
    $('final-intro-card').classList.add('hidden');
    $('final-play-card').classList.remove('hidden');
    $('pushback-banner').classList.add('hidden');
    $('pushback-resume-wrap').classList.add('hidden');
    $('final-ai-thinking').classList.add('hidden');
    $('final-rapid-footer').classList.remove('hidden');

    state.currentStreak = 0;
    updateStreakHUD();
    loadNextFinalQuestion();
    startFinalPlayerInterval();
  }

  function setupFinalChaseChaserHalf() {
    clearAllTimers();
    state.finalPhase = 'chaser';
    state.finalTimeLeft = 120;
    state.finalChaserSteps = 0;
    state.finalLocked = false;
    state.waitingPushbackResume = false;
    state.currentStreak = 0;
    updateStreakHUD();

    if (state.mode === 'human' && typeof Scratchpad !== 'undefined') {
      if (Scratchpad.clear) Scratchpad.clear();
      if (Scratchpad.setQuestion) Scratchpad.setQuestion('');
    }

    $('final-timer').textContent = fmtTime(120);
    $('final-timer-box').classList.remove('urgent', 'paused');
    $('final-timer-paused').classList.add('hidden');
    $('pushback-resume-wrap').classList.add('hidden');

    $('final-intro-card').classList.add('is-chaser-intro');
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
    if (state.finalTimerId) {
      clearInterval(state.finalTimerId);
      state.finalTimerId = null;
    }
    $('final-timer-box').classList.remove('paused');
    $('final-timer-paused').classList.add('hidden');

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
        if (state.finalAiTimer) { cancelTimeout(state.finalAiTimer); state.finalAiTimer = null; }
        showEndResult(true, 'won_final');
      }
    }, 1000);
  }

  function beginFinalChaserRun() {
    Sound.lock();
    $('final-intro-card').classList.add('hidden');
    $('final-play-card').classList.remove('hidden');
    $('pushback-banner').classList.add('hidden');
    $('pushback-resume-wrap').classList.add('hidden');

    startFinalChaserClock();
    loadNextFinalQuestion();
  }

  function scheduleFinalAiAnswer() {
    const isAiChasing = state.finalPhase === 'chaser' && state.mode === 'ai';
    if (!isAiChasing || state.screen !== 'final' || state.finalTimeLeft <= 0) return;
    if (state.finalAiTimer) {
      cancelTimeout(state.finalAiTimer);
      state.finalAiTimer = null;
    }
    const q = state.finalQ;
    if (!q) return;
    const cfg = AI_CHASERS[state.aiLevel];
    $('final-ai-status').textContent = `${state.chaserName} rešava zadatak...`;
    const delay = cfg.finalDelay[0] + Math.random() * (cfg.finalDelay[1] - cfg.finalDelay[0]);
    state.finalAiTimer = scheduleTimeout(() => {
      state.finalAiTimer = null;
      if (state.screen !== 'final' || state.finalPhase !== 'chaser' || state.finalTimeLeft <= 0) return;
      const aiRight = Math.random() < cfg.accuracy;
      if (aiRight) {
        handleFinalAiSuccess();
      } else {
        const wrongs = [0, 1, 2, 3].filter((i) => i !== q.correct);
        const aiWrongPick = wrongs[Math.floor(Math.random() * wrongs.length)];
        triggerPushback(aiWrongPick, false);
      }
    }, delay);
  }

  function loadNextFinalQuestion() {
    if (state.finalAiTimer) { cancelTimeout(state.finalAiTimer); state.finalAiTimer = null; }
    state.finalLocked = false;
    state.waitingPushbackResume = false;
    state.pushbackEliminated = -1;

    const q = state.session.next(4);
    state.finalQ = q;

    $('final-q-grade').textContent = `${q.grade}. razred`;
    $('final-q-topic').textContent = q.topicTitle;
    $('final-q-feedback').textContent = '';
    $('final-q-feedback').className = 'inline-feedback';
    Diagrams.renderDiagram($('final-q-diagram'), q.diagram);
    MathFormat.renderMath($('final-q-text'), q.question);
    if (typeof Scratchpad !== 'undefined' && Scratchpad.setQuestion) {
      Scratchpad.setQuestion(q.question);
    }

    const isAiChasing = state.finalPhase === 'chaser' && state.mode === 'ai';
    $('final-ai-thinking').classList.toggle('hidden', !isAiChasing);
    $('final-rapid-footer').classList.toggle('hidden', isAiChasing);
    $('pushback-banner').classList.add('hidden');
    $('pushback-resume-wrap').classList.add('hidden');

    renderFinalOptions(isAiChasing, -1);

    if (isAiChasing) {
      scheduleFinalAiAnswer();
    }
  }

  function renderFinalOptions(disabledAll, eliminatedIdx) {
    const q = state.finalQ;
    const wrap = $('final-options');
    wrap.textContent = '';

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
      scheduleTimeout(() => showEndResult(false, 'caught_in_final'), 700);
      return;
    }

    scheduleTimeout(() => {
      if (state.screen === 'final' && state.finalPhase === 'chaser' && state.finalTimeLeft > 0) {
        loadNextFinalQuestion();
      }
    }, 550);
  }

  function triggerPushback(chaserWrongIdx, wasSkip) {
    // Zaustavi sat Tragača!
    if (state.finalTimerId) { clearInterval(state.finalTimerId); state.finalTimerId = null; }
    if (state.finalAiTimer) { cancelTimeout(state.finalAiTimer); state.finalAiTimer = null; }

    state.finalPhase = 'pushback';
    state.finalLocked = false;
    state.waitingPushbackResume = false;
    state.pushbackEliminated = chaserWrongIdx;

    Sound.wrong();
    $('final-timer-box').classList.add('paused');
    $('final-ai-thinking').classList.add('hidden');
    $('final-rapid-footer').classList.add('hidden');
    $('pushback-resume-wrap').classList.add('hidden');
    $('pushback-banner').classList.remove('hidden');
    const actionText = wasSkip ? 'je preskočio' : 'je pogrešio';
    $('pushback-sub').textContent = `${state.chaserName} ${actionText}! Na potezu je ${state.playerName}: odgovori tačno da vratiš Tragača 1 korak unazad.`;

    renderFinalTrack();
    renderFinalOptions(false, chaserWrongIdx);
  }

  function resumeAfterPushback() {
    if (!state.waitingPushbackResume || state.screen !== 'final') return;
    Sound.lock();
    state.waitingPushbackResume = false;
    $('pushback-resume-wrap').classList.add('hidden');
    state.finalPhase = 'chaser';
    renderFinalTrack();
    startFinalChaserClock();
    loadNextFinalQuestion();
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

      recordStreak(isRight);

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
      scheduleTimeout(() => {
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
          scheduleTimeout(() => showEndResult(false, 'caught_in_final'), 650);
          return;
        }
        scheduleTimeout(() => {
          if (state.screen === 'final' && state.finalPhase === 'chaser' && state.finalTimeLeft > 0) {
            loadNextFinalQuestion();
          }
        }, 380);
      } else {
        // Čovek-Tragač pogrešio ili preskočio -> VRAĆANJE TRAGAČA!
        triggerPushback(isSkip ? -1 : idx, isSkip);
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
          $('final-q-feedback').textContent = 'BRAVO! +1 dodatni korak prednosti!';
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

      // U 2P modu sat ostaje PAUZIRAN dok Tragač ne preuzme uređaj i klikne dugme!
      if (state.mode === 'human') {
        state.waitingPushbackResume = true;
        $('pushback-resume-wrap').classList.remove('hidden');
        return;
      }

      scheduleTimeout(() => {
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
    const streakEl = $('res-best-streak');
    if (streakEl) {
      streakEl.textContent = state.bestStreak >= 3 ? `🔥 ${state.bestStreak}` : String(state.bestStreak);
    }

    saveRecord(state.grade, wonPrize, playerWon);
    refreshCurriculumPanel();

    // Lista grešaka za učenje (bezbedno DOM kreiranje bez innerHTML)
    const mPanel = $('mistakes-panel');
    const mList = $('mistakes-list');
    mList.textContent = '';
    if (state.mistakes.length > 0) {
      mPanel.classList.remove('hidden');
      state.mistakes.forEach((m) => {
        const item = document.createElement('div');
        item.className = 'mistake-item';

        const meta = document.createElement('div');
        meta.className = 'q-meta';

        const phaseChip = document.createElement('span');
        phaseChip.className = 'meta-chip';
        phaseChip.textContent = String(m.phase || '');

        const topicChip = document.createElement('span');
        topicChip.className = 'meta-chip meta-chip-subtle';
        topicChip.textContent = `${m.grade}. razred · ${m.topic}`;

        meta.appendChild(phaseChip);
        meta.appendChild(topicChip);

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
    if (prefersReducedMotion()) return;
    stopConfetti();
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
      if (frames < 140) {
        state.confettiRafId = requestAnimationFrame(tick);
      } else {
        state.confettiRafId = null;
        canvas.classList.add('hidden');
      }
    }
    state.confettiRafId = requestAnimationFrame(tick);
  }

  /* ==================== POMOĆNI PAPIR (PAUZA SATA U AI MODU) ==================== */
  function handleScratchpadOpen() {
    const pauseNote = $('scratch-pause-note');
    if (state.mode !== 'ai') {
      if (pauseNote) pauseNote.classList.add('hidden');
      return;
    }

    if (state.screen === 'cashbuilder' && state.cbTimerId) {
      clearInterval(state.cbTimerId);
      state.cbTimerId = null;
      state.scratchPausedTarget = 'cashbuilder';
      $('cb-timer-box').classList.add('paused');
      $('cb-timer-paused').classList.remove('hidden');
      if (pauseNote) pauseNote.classList.remove('hidden');
      return;
    }

    if (state.screen === 'final' && state.finalTimerId) {
      clearInterval(state.finalTimerId);
      state.finalTimerId = null;
      if (state.finalAiTimer) {
        cancelTimeout(state.finalAiTimer);
        state.finalAiTimer = null;
      }
      state.scratchPausedTarget = state.finalPhase === 'player' ? 'final-player' : 'final-chaser';
      $('final-timer-box').classList.add('paused');
      $('final-timer-paused').classList.remove('hidden');
      if (pauseNote) pauseNote.classList.remove('hidden');
      return;
    }

    if (state.screen === 'board' && !state.boardRevealed && (state.boardCountdownId || state.boardAiTimer)) {
      if (state.boardCountdownId) {
        clearInterval(state.boardCountdownId);
        state.boardCountdownId = null;
      }
      if (state.boardAiTimer) {
        cancelTimeout(state.boardAiTimer);
        state.boardAiTimer = null;
      }
      state.scratchPausedTarget = 'board';
      if (pauseNote) pauseNote.classList.remove('hidden');
      return;
    }

    if (pauseNote) pauseNote.classList.add('hidden');
  }

  function handleScratchpadClose() {
    const pauseNote = $('scratch-pause-note');
    if (pauseNote) pauseNote.classList.add('hidden');

    const target = state.scratchPausedTarget;
    state.scratchPausedTarget = null;
    if (!target || state.mode !== 'ai') return;

    if (target === 'cashbuilder' && state.screen === 'cashbuilder' && state.cbTimeLeft > 0) {
      $('cb-timer-box').classList.remove('paused');
      $('cb-timer-paused').classList.add('hidden');
      startCashBuilderInterval();
    } else if (target === 'final-player' && state.screen === 'final' && state.finalPhase === 'player' && state.finalTimeLeft > 0) {
      $('final-timer-box').classList.remove('paused');
      $('final-timer-paused').classList.add('hidden');
      startFinalPlayerInterval();
    } else if (target === 'final-chaser' && state.screen === 'final' && state.finalPhase === 'chaser' && state.finalTimeLeft > 0) {
      $('final-timer-box').classList.remove('paused');
      $('final-timer-paused').classList.add('hidden');
      startFinalChaserClock();
      scheduleFinalAiAnswer();
    } else if (target === 'board' && state.screen === 'board' && !state.boardRevealed) {
      if (state.boardCountdownRemainingMs > 0 && state.boardCountdownWaitingFor) {
        resumeBoardCountdown();
      }
      if (state.boardChaserPick === null) {
        scheduleBoardAiAnswer();
      }
    }
  }

  /* ==================== TASTATURA ==================== */
  function getOpenModal() {
    const ids = ['modal-scratchpad', 'modal-curriculum', 'modal-rules'];
    for (let i = 0; i < ids.length; i++) {
      const el = $(ids[i]);
      if (el && !el.classList.contains('hidden')) return el;
    }
    return null;
  }

  function handleGlobalKeydown(e) {
    // 1. Ako je bilo koji modal otvoren: samo Escape ga zatvara, sve ostalo ignorišemo
    const openModal = getOpenModal();
    if (openModal) {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (openModal.id === 'modal-scratchpad' && typeof Scratchpad !== 'undefined' && Scratchpad.close) {
          Scratchpad.close();
        } else {
          openModal.classList.add('hidden');
        }
      }
      return;
    }

    // 2. Ignoriši držanje tastera i kombinacije sa modifikatorima
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) return;

    // 3. Enter prečice za glavne korake toka igre
    if (e.key === 'Enter') {
      const interactive = e.target && e.target.closest ? e.target.closest('button, a') : null;
      if (interactive && !interactive.disabled) return;

      if (state.screen === 'cashbuilder' && !$('cb-intro-card').classList.contains('hidden')) {
        e.preventDefault();
        beginCashBuilder();
        return;
      }
      if (state.screen === 'board' && !$('privacy-curtain').classList.contains('hidden')) {
        e.preventDefault();
        revealChaserTurnPassAndPlay();
        return;
      }
      if (state.screen === 'board' && state.boardRevealed && !state.boardAnimating && !$('board-reveal-box').classList.contains('hidden')) {
        e.preventDefault();
        handleBoardNextClick();
        return;
      }
      if (state.screen === 'final' && !$('final-intro-card').classList.contains('hidden')) {
        e.preventDefault();
        if (state.finalPhase === 'player') beginFinalPlayerClock();
        else beginFinalChaserRun();
        return;
      }
      if (state.screen === 'final' && state.waitingPushbackResume && !$('pushback-resume-wrap').classList.contains('hidden')) {
        e.preventDefault();
        resumeAfterPushback();
        return;
      }
    }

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
          else startBoardCountdown('chaser');
        } else if (['8', '9', '0'].includes(e.key) && state.boardChaserPick === null) {
          e.preventDefault();
          const map = { '8': 0, '9': 1, '0': 2 };
          state.boardChaserPick = map[e.key];
          Sound.lock();
          updateDuelPills();
          if (state.boardPlayerPick !== null) revealBoardRound();
          else startBoardCountdown('player');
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
      if (isAiChasing || state.waitingPushbackResume) return;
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
        $('mode-ai').setAttribute('aria-checked', String(state.mode === 'ai'));
        $('mode-human').classList.toggle('active', state.mode === 'human');
        $('mode-human').setAttribute('aria-checked', String(state.mode === 'human'));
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
        document.querySelectorAll('#ai-level-group .chaser-pill').forEach((b) => {
          const isActive = b === btn;
          b.classList.toggle('active', isActive);
          b.setAttribute('aria-checked', String(isActive));
        });
      });
    });

    // 2P način odgovaranja
    [$('input-pass'), $('input-keys')].forEach((btn) => {
      btn.addEventListener('click', () => {
        Sound.click();
        state.twoPInput = btn.dataset.input;
        $('input-pass').classList.toggle('active', state.twoPInput === 'pass');
        $('input-pass').setAttribute('aria-checked', String(state.twoPInput === 'pass'));
        $('input-keys').classList.toggle('active', state.twoPInput === 'keys');
        $('input-keys').setAttribute('aria-checked', String(state.twoPInput === 'keys'));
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

    // Start, Home (sa potvrdom kad je partija aktivna)
    $('btn-start-game').addEventListener('click', startNewMatch);
    $('btn-home').addEventListener('click', () => {
      if (isMatchActive()) {
        if (!window.confirm('Napustiti trenutnu partiju i vratiti se na početak?')) return;
      }
      returnToLobby();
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
      const maxHigh = Math.max(500000, state.offers.mid * 5);
      state.offers.high = Math.min(maxHigh, state.offers.high + 10000);
      $('custom-high-val').textContent = fmtMoney(state.offers.high);
    });
    $('btn-low-minus').addEventListener('click', () => {
      state.offers.low = Math.max(5000, state.offers.low - 5000);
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
    $('btn-pushback-resume').addEventListener('click', resumeAfterPushback);

    // Rezultat
    $('btn-play-again').addEventListener('click', startNewMatch);
    $('btn-back-lobby').addEventListener('click', returnToLobby);

    // Modal: Godišnji plan i test datuma
    const openCurrModal = () => {
      const d = activeDate();
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      $('input-sim-date').value = `${yyyy}-${mm}-${dd}`;
      const locked = isMatchActive();
      $('input-sim-date').disabled = locked;
      $('btn-reset-today').disabled = locked;
      const lockedNote = $('date-sim-locked-note');
      if (lockedNote) lockedNote.classList.toggle('hidden', !locked);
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
      if (isMatchActive()) return;
      if (e.target.value) {
        const [y, m, d] = e.target.value.split('-').map(Number);
        state.customDate = new Date(y, m - 1, d);
      } else {
        state.customDate = null;
      }
      refreshCurriculumPanel();
      renderCurriculumModal(state.modalGrade);
    });

    $('btn-reset-today').addEventListener('click', () => {
      if (isMatchActive()) return;
      state.customDate = null;
      const now = new Date();
      $('input-sim-date').value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      refreshCurriculumPanel();
      renderCurriculumModal(state.modalGrade);
    });

    // Modal: Kako se igra? (Pravila)
    const openRulesModal = () => {
      Sound.click();
      $('modal-rules').classList.remove('hidden');
    };
    $('btn-rules-top').addEventListener('click', openRulesModal);
    $('btn-phase-rules').addEventListener('click', openRulesModal);
    $('btn-rules-close').addEventListener('click', () => $('modal-rules').classList.add('hidden'));
    $('modal-rules').addEventListener('click', (e) => {
      if (e.target === $('modal-rules')) $('modal-rules').classList.add('hidden');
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
    Scratchpad.initScratchpad({
      onOpen: handleScratchpadOpen,
      onClose: handleScratchpadClose
    });
    bindEvents();
    refreshCurriculumPanel();

    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  });
})();
