/* ============================================================
   Matematička potera — Pomoćni papir (tabla za crtanje + beleške)
   ============================================================ */
(function (root) {
  'use strict';

  function initScratchpad() {
    const modal = document.getElementById('modal-scratchpad');
    const openBtn = document.getElementById('btn-scratchpad');
    const closeBtn = document.getElementById('btn-scratchpad-close');
    const clearBtn = document.getElementById('btn-scratchpad-clear');
    const canvas = document.getElementById('scratch-canvas');
    const colorBtns = document.querySelectorAll('.scratch-color');
    const eraserBtn = document.getElementById('btn-scratch-eraser');
    if (!modal || !openBtn || !canvas) return;

    const ctx = canvas.getContext('2d');
    let drawing = false;
    let color = '#22d3ee';
    let eraser = false;

    function resizeCanvas() {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const img = canvas.width > 0 && canvas.height > 0 ? canvas.toDataURL() : null;
      canvas.width = Math.floor(rect.width * dpr);
      canvas.height = Math.floor(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (img) {
        const im = new Image();
        im.onload = () => ctx.drawImage(im, 0, 0, rect.width, rect.height);
        im.src = img;
      }
    }

    function getPos(e) {
      const rect = canvas.getBoundingClientRect();
      const pt = e.touches ? e.touches[0] : e;
      return { x: pt.clientX - rect.left, y: pt.clientY - rect.top };
    }

    function startDraw(e) {
      e.preventDefault();
      drawing = true;
      const p = getPos(e);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
    }

    function moveDraw(e) {
      if (!drawing) return;
      e.preventDefault();
      const p = getPos(e);
      ctx.globalCompositeOperation = eraser ? 'destination-out' : 'source-over';
      ctx.strokeStyle = color;
      ctx.lineWidth = eraser ? 18 : 3;
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    }

    function endDraw() {
      drawing = false;
      ctx.closePath();
    }

    canvas.addEventListener('mousedown', startDraw);
    canvas.addEventListener('mousemove', moveDraw);
    window.addEventListener('mouseup', endDraw);
    canvas.addEventListener('touchstart', startDraw, { passive: false });
    canvas.addEventListener('touchmove', moveDraw, { passive: false });
    window.addEventListener('touchend', endDraw);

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
      clearBtn.addEventListener('click', () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const notes = document.getElementById('scratch-notes');
        if (notes) notes.value = '';
      });
    }

    const open = () => {
      modal.classList.remove('hidden');
      requestAnimationFrame(resizeCanvas);
    };
    const close = () => modal.classList.add('hidden');

    openBtn.addEventListener('click', open);
    if (closeBtn) closeBtn.addEventListener('click', close);
    modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !modal.classList.contains('hidden')) close();
    });
  }

  root.Scratchpad = { initScratchpad };
})(typeof window !== 'undefined' ? window : globalThis);
