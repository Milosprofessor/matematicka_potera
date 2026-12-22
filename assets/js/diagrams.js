/* ============================================================
   Matematička potera — Tematske SVG geometrijske skice
   100% lokalni vektorski prikazi bez eksternih fajlova.
   ============================================================ */
(function (root) {
  'use strict';

  function renderDiagram(container, diagram) {
    if (!container) return;
    if (!diagram || !diagram.type) {
      container.innerHTML = '';
      container.classList.add('hidden');
      return;
    }

    let svg = '';
    const stroke = 'currentColor';
    const accent = 'var(--accent-gold, #f59e0b)';
    const teal = 'var(--accent-cyan, #22d3ee)';

    switch (diagram.type) {
      case 'rect':
        svg = `<svg viewBox="0 0 240 120" class="math-svg" role="img" aria-label="Pravougaonik stranica ${diagram.a} i ${diagram.b}">
          <rect x="46" y="24" width="148" height="72" rx="3" fill="rgba(34,211,238,0.10)" stroke="${teal}" stroke-width="2.5"/>
          <text x="120" y="18" text-anchor="middle" fill="${stroke}" font-size="13" font-weight="700">a = ${diagram.a} cm</text>
          <text x="204" y="64" text-anchor="start" fill="${accent}" font-size="13" font-weight="700">b = ${diagram.b}</text>
        </svg>`;
        break;
      case 'square':
        svg = `<svg viewBox="0 0 200 120" class="math-svg" role="img" aria-label="Kvadrat stranice ${diagram.a}">
          <rect x="60" y="20" width="80" height="80" rx="3" fill="rgba(245,158,11,0.10)" stroke="${accent}" stroke-width="2.5"/>
          <text x="100" y="14" text-anchor="middle" fill="${stroke}" font-size="13" font-weight="700">a = ${diagram.a} cm</text>
          <path d="M60 32 h12 v-12" fill="none" stroke="${teal}" stroke-width="1.8"/>
        </svg>`;
        break;
      case 'cube':
        svg = `<svg viewBox="0 0 200 120" class="math-svg" role="img" aria-label="Kocka ivice ${diagram.a}">
          <rect x="55" y="40" width="58" height="58" fill="rgba(34,211,238,0.10)" stroke="${teal}" stroke-width="2.2"/>
          <polygon points="55,40 82,18 140,18 113,40" fill="rgba(245,158,11,0.10)" stroke="${teal}" stroke-width="2.2"/>
          <polygon points="113,40 140,18 140,76 113,98" fill="rgba(34,211,238,0.06)" stroke="${teal}" stroke-width="2.2"/>
          <text x="84" y="114" text-anchor="middle" fill="${accent}" font-size="13" font-weight="700">a = ${diagram.a} cm</text>
        </svg>`;
        break;
      case 'circle':
        svg = `<svg viewBox="0 0 200 120" class="math-svg" role="img" aria-label="Krug poluprečnika ${diagram.r}">
          <circle cx="100" cy="60" r="44" fill="rgba(34,211,238,0.09)" stroke="${teal}" stroke-width="2.5"/>
          <line x1="100" y1="60" x2="144" y2="60" stroke="${accent}" stroke-width="2.5"/>
          <circle cx="100" cy="60" r="3" fill="${accent}"/>
          <text x="122" y="53" text-anchor="middle" fill="${accent}" font-size="13" font-weight="700">r = ${diagram.r}</text>
        </svg>`;
        break;
      case 'triangle':
        svg = `<svg viewBox="0 0 220 120" class="math-svg" role="img" aria-label="Trougao sa uglovima ${diagram.a} i ${diagram.b}">
          <polygon points="36,102 184,102 118,22" fill="rgba(34,211,238,0.09)" stroke="${teal}" stroke-width="2.5"/>
          <text x="64" y="94" fill="${stroke}" font-size="12" font-weight="700">α=${diagram.a}°</text>
          <text x="134" y="94" fill="${stroke}" font-size="12" font-weight="700">β=${diagram.b}°</text>
          <text x="118" y="45" text-anchor="middle" fill="${accent}" font-size="13" font-weight="700">γ=${diagram.c}</text>
        </svg>`;
        break;
      case 'right_triangle':
        svg = `<svg viewBox="0 0 220 120" class="math-svg" role="img" aria-label="Pravougli trougao">
          <polygon points="48,100 176,100 48,22" fill="rgba(245,158,11,0.08)" stroke="${teal}" stroke-width="2.5"/>
          <path d="M48 86 h14 v14" fill="none" stroke="${accent}" stroke-width="2"/>
          <text x="36" y="66" text-anchor="end" fill="${stroke}" font-size="13" font-weight="700">a=${diagram.a}</text>
          <text x="112" y="115" text-anchor="middle" fill="${stroke}" font-size="13" font-weight="700">b=${diagram.b}</text>
          <text x="128" y="54" fill="${accent}" font-size="13" font-weight="700">c=${diagram.c}</text>
        </svg>`;
        break;
      case 'angle_sup':
        svg = `<svg viewBox="0 0 220 110" class="math-svg" role="img" aria-label="Suplementni uglovi">
          <line x1="26" y1="88" x2="194" y2="88" stroke="${teal}" stroke-width="2.5"/>
          <line x1="110" y1="88" x2="156" y2="26" stroke="${accent}" stroke-width="2.5"/>
          <path d="M84 88 A26 26 0 0 1 126 67" fill="none" stroke="${stroke}" stroke-width="1.8" stroke-dasharray="4 3"/>
          <text x="72" y="64" fill="${stroke}" font-size="13" font-weight="700">${diagram.alpha}°</text>
          <text x="148" y="76" fill="${accent}" font-size="13" font-weight="700">?</text>
        </svg>`;
        break;
      case 'angle_comp':
        svg = `<svg viewBox="0 0 200 115" class="math-svg" role="img" aria-label="Komplementni uglovi">
          <line x1="56" y1="94" x2="164" y2="94" stroke="${teal}" stroke-width="2.5"/>
          <line x1="56" y1="94" x2="56" y2="18" stroke="${teal}" stroke-width="2.5"/>
          <line x1="56" y1="94" x2="144" y2="38" stroke="${accent}" stroke-width="2.5"/>
          <path d="M56 78 h16 v16" fill="none" stroke="${stroke}" stroke-width="1.6" opacity="0.6"/>
          <text x="74" y="54" fill="${stroke}" font-size="13" font-weight="700">${diagram.alpha}°</text>
          <text x="116" y="84" fill="${accent}" font-size="13" font-weight="700">?</text>
        </svg>`;
        break;
      case 'venn':
        svg = `<svg viewBox="0 0 220 110" class="math-svg" role="img" aria-label="Venov dijagram skupova A i B">
          <circle cx="84" cy="56" r="38" fill="rgba(34,211,238,0.12)" stroke="${teal}" stroke-width="2.2"/>
          <circle cx="136" cy="56" r="38" fill="rgba(245,158,11,0.12)" stroke="${accent}" stroke-width="2.2"/>
          <text x="64" y="60" fill="${stroke}" font-size="15" font-weight="800">A</text>
          <text x="152" y="60" fill="${stroke}" font-size="15" font-weight="800">B</text>
          <text x="110" y="106" text-anchor="middle" fill="${accent}" font-size="12" font-weight="700">${diagram.label || ''}</text>
        </svg>`;
        break;
      default:
        container.innerHTML = '';
        container.classList.add('hidden');
        return;
    }

    container.innerHTML = svg;
    container.classList.remove('hidden');
  }

  root.Diagrams = { renderDiagram };
})(typeof window !== 'undefined' ? window : globalThis);
