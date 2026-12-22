/* ============================================================
   Matematička potera — Pomoćni papir (tabla za crtanje + beleške)
   ============================================================ */
(function (root) {
  'use strict';

  let modalEl = null;
  let canvasEl = null;
  let ctx = null;
  let notesEl = null;
  let questionPreviewEl = null;
  let drawing = false;
  let color = '#22d3ee';
  let eraser = false;
  let callbacks = { onOpen: null, onClose: null };
  let initialized = false;

  function resizeCanvas() {
    if (!canvasEl || !ctx) return;
    const rect = canvasEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.floor(rect.width * dpr);
    const targetH = Math.floor(rect.height * dpr);

    // Ne briši canvas ako se dimenzije nisu promenile
    if (canvasEl.width === targetW && canvasEl.height === targetH) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      return;
    }

    const hadContent = canvasEl.width > 0 && canvasEl.height > 0;
    const img = hadContent ? canvasEl.toDataURL() : null;
    canvasEl.width = targetW;
    canvasEl.height = targetH;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (img) {
      const im = new Image();
      im.onload = () => {
        ctx.save();
        ctx.globalCompositeOperation = 'source-over';
        ctx.drawImage(im, 0, 0, rect.width, rect.height);
        ctx.restore();
      };
      im.src = img;
    }
  }

  function clear() {
    if (canvasEl && ctx) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);
      ctx.restore();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    }
    if (notesEl) notesEl.value = '';
  }

  function setQuestion(text) {
    if (!questionPreviewEl) {
      questionPreviewEl = document.getElementById('scratch-question-preview');
    }
    if (!questionPreviewEl) return;
    const clean = String(text || '').trim();
    if (!clean) {
      questionPreviewEl.textContent = '';
      questionPreviewEl.classList.add('hidden');
      return;
    }
    questionPreviewEl.classList.remove('hidden');
    if (root.MathFormat && typeof root.MathFormat.renderMath === 'function') {
      root.MathFormat.renderMath(questionPreviewEl, clean);
    } else {
      questionPreviewEl.textContent = clean;
    }
  }

  function isOpen() {
    return Boolean(modalEl && !modalEl.classList.contains('hidden'));
  }

  function open() {
    if (!modalEl || isOpen()) return;
    modalEl.classList.remove('hidden');
    requestAnimationFrame(resizeCanvas);
    if (typeof callbacks.onOpen === 'function') callbacks.onOpen();
  }

  function close() {
    drawing = false;
    if (ctx) {
      try { ctx.closePath(); } catch (e) {}
    }
    if (!modalEl || !isOpen()) return;
    modalEl.classList.add('hidden');
    if (typeof callbacks.onClose === 'function') callbacks.onClose();
  }

  function initScratchpad(opts) {
    callbacks = {
      onOpen: opts && typeof opts.onOpen === 'function' ? opts.onOpen : null,
      onClose: opts && typeof opts.onClose === 'function' ? opts.onClose : null
    };
    if (initialized) return;

    modalEl = document.getElementById('modal-scratchpad');
    const openBtn = document.getElementById('btn-scratchpad');
    const closeBtn = document.getElementById('btn-scratchpad-close');
    const clearBtn = document.getElementById('btn-scratchpad-clear');
    canvasEl = document.getElementById('scratch-canvas');
    notesEl = document.getElementById('scratch-notes');
    questionPreviewEl = document.getElementById('scratch-question-preview');
    const colorBtns = document.querySelectorAll('.scratch-color');
    const eraserBtn = document.getElementById('btn-scratch-eraser');
    if (!modalEl || !openBtn || !canvasEl) return;

    ctx = canvasEl.getContext('2d');
    initialized = true;

    function getPos(e) {
      const rect = canvasEl.getBoundingClientRect();
      const pt = e.touches && e.touches.length ? e.touches[0] : (e.changedTouches && e.changedTouches.length ? e.changedTouches[0] : e);
      return { x: pt.clientX - rect.left, y: pt.clientY - rect.top };
    }

    function applyStrokeStyle() {
      ctx.globalCompositeOperation = eraser ? 'destination-out' : 'source-over';
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = eraser ? 18 : 3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    }

    function startDraw(e) {
      e.preventDefault();
      drawing = true;
      const p = getPos(e);
      applyStrokeStyle();
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      // Crtanje tačke jednim klikom/dodirom
      ctx.lineTo(p.x + 0.01, p.y + 0.01);
      ctx.stroke();
    }

    function moveDraw(e) {
      if (!drawing) return;
      e.preventDefault();
      const p = getPos(e);
      applyStrokeStyle();
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    }

    function endDraw() {
      if (!drawing) return;
      drawing = false;
      ctx.closePath();
    }

    canvasEl.addEventListener('mousedown', startDraw);
    canvasEl.addEventListener('mousemove', moveDraw);
    window.addEventListener('mouseup', endDraw);
    canvasEl.addEventListener('touchstart', startDraw, { passive: false });
    canvasEl.addEventListener('touchmove', moveDraw, { passive: false });
    canvasEl.addEventListener('touchcancel', endDraw);
    window.addEventListener('touchend', endDraw);
    window.addEventListener('resize', () => {
      if (isOpen()) resizeCanvas();
    });

    colorBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        eraser = false;
        color = btn.dataset.color || '#22d3ee';
        colorBtns.forEach((b) => b.classList.remove('active'));
        if (eraserBtn) eraserBtn.classList.remove('active');
        btn.classList.add('active');
      });
    });

    if (eraserBtn) {
      eraserBtn.addEventListener('click', () => {
        eraser = !eraser;
        eraserBtn.classList.toggle('active', eraser);
        if (eraser) colorBtns.forEach((b) => b.classList.remove('active'));
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener('click', clear);
    }

    openBtn.addEventListener('click', open);
    if (closeBtn) closeBtn.addEventListener('click', close);
    modalEl.addEventListener('click', (e) => { if (e.target === modalEl) close(); });
  }

  root.Scratchpad = { initScratchpad, clear, setQuestion, open, close, isOpen };
})(typeof window !== 'undefined' ? window : globalThis);
