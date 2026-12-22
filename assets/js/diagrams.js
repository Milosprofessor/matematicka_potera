/* ============================================================
   Matematička potera — Tematske SVG geometrijske skice
   100% lokalni vektorski prikazi bez eksternih fajlova.
   ============================================================ */
(function (root) {
  'use strict';

  const SUPPORTED_TYPES = [
    'rect',
    'square',
    'cube',
    'circle',
    'triangle',
    'right_triangle',
    'angle_sup',
    'angle_comp',
    'venn',
    'parallelogram',
    'trapezoid',
    'coord',
    'circle_angles',
    'prism_pyramid'
  ];

  function escapeXml(val) {
    return String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtCoordVal(v) {
    const n = Number(v);
    if (!Number.isFinite(n)) return escapeXml(v);
    return n < 0 ? `−${Math.abs(n)}` : String(n);
  }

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
      case 'rect': {
        const a = escapeXml(diagram.a);
        const b = escapeXml(diagram.b);
        svg = `<svg viewBox="0 0 264 120" class="math-svg" role="img" aria-label="Pravougaonik stranica ${a} cm i ${b} cm">
          <rect x="34" y="26" width="144" height="72" rx="3" fill="rgba(34,211,238,0.10)" stroke="${teal}" stroke-width="2.5"/>
          <text x="106" y="18" text-anchor="middle" fill="${stroke}" font-size="13" font-weight="700">a = ${a} cm</text>
          <text x="186" y="66" text-anchor="start" fill="${accent}" font-size="13" font-weight="700">b = ${b} cm</text>
        </svg>`;
        break;
      }
      case 'square': {
        const a = escapeXml(diagram.a);
        svg = `<svg viewBox="0 0 200 120" class="math-svg" role="img" aria-label="Kvadrat stranice ${a} cm">
          <rect x="60" y="22" width="78" height="78" rx="3" fill="rgba(245,158,11,0.10)" stroke="${accent}" stroke-width="2.5"/>
          <text x="99" y="15" text-anchor="middle" fill="${stroke}" font-size="13" font-weight="700">a = ${a} cm</text>
          <path d="M60 34 h12 v-12" fill="none" stroke="${teal}" stroke-width="1.8"/>
        </svg>`;
        break;
      }
      case 'cube': {
        const a = escapeXml(diagram.a);
        svg = `<svg viewBox="0 0 200 122" class="math-svg" role="img" aria-label="Kocka ivice ${a} cm">
          <rect x="55" y="40" width="58" height="58" fill="rgba(34,211,238,0.10)" stroke="${teal}" stroke-width="2.2"/>
          <polygon points="55,40 82,18 140,18 113,40" fill="rgba(245,158,11,0.10)" stroke="${teal}" stroke-width="2.2"/>
          <polygon points="113,40 140,18 140,76 113,98" fill="rgba(34,211,238,0.06)" stroke="${teal}" stroke-width="2.2"/>
          <text x="84" y="114" text-anchor="middle" fill="${accent}" font-size="13" font-weight="700">a = ${a} cm</text>
        </svg>`;
        break;
      }
      case 'circle': {
        const r = escapeXml(diagram.r);
        svg = `<svg viewBox="0 0 200 120" class="math-svg" role="img" aria-label="Krug poluprečnika ${r}">
          <circle cx="100" cy="60" r="44" fill="rgba(34,211,238,0.09)" stroke="${teal}" stroke-width="2.5"/>
          <line x1="100" y1="60" x2="144" y2="60" stroke="${accent}" stroke-width="2.5"/>
          <circle cx="100" cy="60" r="3" fill="${accent}"/>
          <text x="122" y="53" text-anchor="middle" fill="${accent}" font-size="13" font-weight="700">r = ${r}</text>
        </svg>`;
        break;
      }
      case 'triangle': {
        const a = escapeXml(diagram.a);
        const b = escapeXml(diagram.b);
        const c = escapeXml(diagram.c);
        svg = `<svg viewBox="0 0 220 120" class="math-svg" role="img" aria-label="Trougao sa uglovima ${a}° i ${b}°">
          <polygon points="36,102 184,102 118,22" fill="rgba(34,211,238,0.09)" stroke="${teal}" stroke-width="2.5"/>
          <text x="64" y="94" fill="${stroke}" font-size="12" font-weight="700">α=${a}°</text>
          <text x="134" y="94" fill="${stroke}" font-size="12" font-weight="700">β=${b}°</text>
          <text x="118" y="45" text-anchor="middle" fill="${accent}" font-size="13" font-weight="700">γ=${c}</text>
        </svg>`;
        break;
      }
      case 'right_triangle': {
        const a = escapeXml(diagram.a);
        const b = escapeXml(diagram.b);
        const c = escapeXml(diagram.c);
        svg = `<svg viewBox="0 0 220 120" class="math-svg" role="img" aria-label="Pravougli trougao">
          <polygon points="48,100 176,100 48,22" fill="rgba(245,158,11,0.08)" stroke="${teal}" stroke-width="2.5"/>
          <path d="M48 86 h14 v14" fill="none" stroke="${accent}" stroke-width="2"/>
          <text x="40" y="66" text-anchor="end" fill="${stroke}" font-size="13" font-weight="700">a=${a}</text>
          <text x="112" y="115" text-anchor="middle" fill="${stroke}" font-size="13" font-weight="700">b=${b}</text>
          <text x="128" y="54" fill="${accent}" font-size="13" font-weight="700">c=${c}</text>
        </svg>`;
        break;
      }
      case 'angle_sup': {
        const rawAlpha = Number(diagram.alpha);
        const alphaDeg = Number.isFinite(rawAlpha) ? Math.max(15, Math.min(165, rawAlpha)) : 60;
        const alphaLabel = escapeXml(diagram.alpha);
        const rad = (alphaDeg * Math.PI) / 180;
        const radSup = ((180 - alphaDeg) * Math.PI) / 180;
        const ox = 110;
        const oy = 88;
        const rayLen = 70;
        const arcR = 26;
        const x2 = (ox - rayLen * Math.cos(rad)).toFixed(1);
        const y2 = (oy - rayLen * Math.sin(rad)).toFixed(1);
        const ax = (ox - arcR * Math.cos(rad)).toFixed(1);
        const ay = (oy - arcR * Math.sin(rad)).toFixed(1);
        const lx1 = (ox - 45 * Math.cos(rad / 2)).toFixed(1);
        const ly1 = (oy - 45 * Math.sin(rad / 2)).toFixed(1);
        const lx2 = (ox + 45 * Math.cos(radSup / 2)).toFixed(1);
        const ly2 = (oy - 45 * Math.sin(radSup / 2)).toFixed(1);
        svg = `<svg viewBox="0 0 220 110" class="math-svg" role="img" aria-label="Suplementni uglovi: ${alphaLabel}° i nepoznati ugao">
          <line x1="24" y1="${oy}" x2="196" y2="${oy}" stroke="${teal}" stroke-width="2.5"/>
          <line x1="${ox}" y1="${oy}" x2="${x2}" y2="${y2}" stroke="${accent}" stroke-width="2.5"/>
          <path d="M${ox - arcR} ${oy} A${arcR} ${arcR} 0 0 1 ${ax} ${ay}" fill="none" stroke="${stroke}" stroke-width="1.8" stroke-dasharray="4 3"/>
          <circle cx="${ox}" cy="${oy}" r="3" fill="${teal}"/>
          <text x="${lx1}" y="${ly1}" text-anchor="middle" dominant-baseline="middle" fill="${stroke}" font-size="13" font-weight="700">${alphaLabel}°</text>
          <text x="${lx2}" y="${ly2}" text-anchor="middle" dominant-baseline="middle" fill="${accent}" font-size="14" font-weight="800">?</text>
        </svg>`;
        break;
      }
      case 'angle_comp': {
        const rawAlpha = Number(diagram.alpha);
        const alphaDeg = Number.isFinite(rawAlpha) ? Math.max(12, Math.min(78, rawAlpha)) : 35;
        const alphaLabel = escapeXml(diagram.alpha);
        const rad = (alphaDeg * Math.PI) / 180;
        const radMid2 = (((alphaDeg + 90) / 2) * Math.PI) / 180;
        const ox = 54;
        const oy = 96;
        const rayLen = 76;
        const arcR = 28;
        const x2 = (ox + rayLen * Math.cos(rad)).toFixed(1);
        const y2 = (oy - rayLen * Math.sin(rad)).toFixed(1);
        const ax = (ox + arcR * Math.cos(rad)).toFixed(1);
        const ay = (oy - arcR * Math.sin(rad)).toFixed(1);
        const lx1 = (ox + 50 * Math.cos(rad / 2)).toFixed(1);
        const ly1 = (oy - 50 * Math.sin(rad / 2)).toFixed(1);
        const lx2 = (ox + 48 * Math.cos(radMid2)).toFixed(1);
        const ly2 = (oy - 48 * Math.sin(radMid2)).toFixed(1);
        svg = `<svg viewBox="0 0 200 116" class="math-svg" role="img" aria-label="Komplementni uglovi: ${alphaLabel}° i nepoznati ugao">
          <line x1="${ox}" y1="${oy}" x2="164" y2="${oy}" stroke="${teal}" stroke-width="2.5"/>
          <line x1="${ox}" y1="${oy}" x2="${ox}" y2="16" stroke="${teal}" stroke-width="2.5"/>
          <line x1="${ox}" y1="${oy}" x2="${x2}" y2="${y2}" stroke="${accent}" stroke-width="2.5"/>
          <path d="M${ox} ${oy - 14} h14 v14" fill="none" stroke="${stroke}" stroke-width="1.5" opacity="0.55"/>
          <path d="M${ox + arcR} ${oy} A${arcR} ${arcR} 0 0 0 ${ax} ${ay}" fill="none" stroke="${stroke}" stroke-width="1.8" stroke-dasharray="4 3"/>
          <circle cx="${ox}" cy="${oy}" r="3" fill="${teal}"/>
          <text x="${lx1}" y="${ly1}" text-anchor="middle" dominant-baseline="middle" fill="${stroke}" font-size="13" font-weight="700">${alphaLabel}°</text>
          <text x="${lx2}" y="${ly2}" text-anchor="middle" dominant-baseline="middle" fill="${accent}" font-size="14" font-weight="800">?</text>
        </svg>`;
        break;
      }
      case 'venn': {
        const label = escapeXml(diagram.label || '');
        svg = `<svg viewBox="0 0 220 114" class="math-svg" role="img" aria-label="Venov dijagram skupova A i B">
          <circle cx="84" cy="54" r="38" fill="rgba(34,211,238,0.12)" stroke="${teal}" stroke-width="2.2"/>
          <circle cx="136" cy="54" r="38" fill="rgba(245,158,11,0.12)" stroke="${accent}" stroke-width="2.2"/>
          <text x="64" y="59" fill="${stroke}" font-size="15" font-weight="800">A</text>
          <text x="150" y="59" fill="${stroke}" font-size="15" font-weight="800">B</text>
          <text x="110" y="108" text-anchor="middle" fill="${accent}" font-size="12" font-weight="700">${label}</text>
        </svg>`;
        break;
      }
      case 'parallelogram': {
        const hasHeight = diagram.h !== undefined && diagram.h !== null;
        if (hasHeight) {
          const a = escapeXml(diagram.a);
          const h = escapeXml(diagram.h);
          svg = `<svg viewBox="0 0 240 122" class="math-svg" role="img" aria-label="Paralelogram osnovice ${a} cm i visine ${h} cm">
            <polygon points="34,96 168,96 204,24 70,24" fill="rgba(34,211,238,0.10)" stroke="${teal}" stroke-width="2.5"/>
            <line x1="70" y1="24" x2="70" y2="96" stroke="${accent}" stroke-width="2" stroke-dasharray="4 3"/>
            <path d="M70 84 h12 v12" fill="none" stroke="${accent}" stroke-width="1.6"/>
            <text x="101" y="114" text-anchor="middle" fill="${stroke}" font-size="13" font-weight="700">a = ${a} cm</text>
            <text x="78" y="64" text-anchor="start" fill="${accent}" font-size="13" font-weight="700">h = ${h} cm</text>
          </svg>`;
        } else {
          const alpha = escapeXml(diagram.alpha);
          svg = `<svg viewBox="0 0 240 116" class="math-svg" role="img" aria-label="Paralelogram sa uglom ${alpha}°">
            <polygon points="36,96 170,96 204,24 70,24" fill="rgba(34,211,238,0.10)" stroke="${teal}" stroke-width="2.5"/>
            <path d="M58 96 A22 22 0 0 0 46 76" fill="none" stroke="${stroke}" stroke-width="1.8"/>
            <path d="M148 96 A22 22 0 0 1 179 76" fill="none" stroke="${accent}" stroke-width="1.8" stroke-dasharray="4 3"/>
            <text x="64" y="84" fill="${stroke}" font-size="12" font-weight="700">${alpha}°</text>
            <text x="150" y="84" fill="${accent}" font-size="14" font-weight="800">?</text>
          </svg>`;
        }
        break;
      }
      case 'trapezoid': {
        const a = escapeXml(diagram.a);
        const b = escapeXml(diagram.b);
        const h = escapeXml(diagram.h);
        svg = `<svg viewBox="0 0 240 124" class="math-svg" role="img" aria-label="Trapez osnovica ${a} cm i ${b} cm, visine ${h} cm">
          <polygon points="32,96 208,96 172,28 68,28" fill="rgba(34,211,238,0.10)" stroke="${teal}" stroke-width="2.5"/>
          <line x1="68" y1="28" x2="68" y2="96" stroke="${accent}" stroke-width="2" stroke-dasharray="4 3"/>
          <path d="M68 84 h12 v12" fill="none" stroke="${accent}" stroke-width="1.6"/>
          <text x="120" y="20" text-anchor="middle" fill="${stroke}" font-size="13" font-weight="700">b = ${b} cm</text>
          <text x="120" y="114" text-anchor="middle" fill="${stroke}" font-size="13" font-weight="700">a = ${a} cm</text>
          <text x="76" y="66" text-anchor="start" fill="${accent}" font-size="13" font-weight="700">h = ${h} cm</text>
        </svg>`;
        break;
      }
      case 'coord': {
        const nx = Number(diagram.x) || 0;
        const ny = Number(diagram.y) || 0;
        const maxAbs = Math.max(5, Math.abs(nx), Math.abs(ny));
        const ox = 100;
        const oy = 65;
        const px = Number((ox + (nx / maxAbs) * 58).toFixed(1));
        const py = Number((oy - (ny / maxAbs) * 44).toFixed(1));
        const xStr = fmtCoordVal(nx);
        const yStr = fmtCoordVal(ny);
        const anchor = px > 128 ? 'end' : 'start';
        const lx = px > 128 ? px - 8 : px + 8;
        const ly = py < 26 ? py + 14 : py - 8;
        svg = `<svg viewBox="0 0 210 130" class="math-svg" role="img" aria-label="Koordinatni sistem sa tačkom A(${xStr}, ${yStr})">
          <line x1="20" y1="${oy}" x2="188" y2="${oy}" stroke="${teal}" stroke-width="2"/>
          <polyline points="181,${oy - 4} 188,${oy} 181,${oy + 4}" fill="none" stroke="${teal}" stroke-width="2"/>
          <line x1="${ox}" y1="118" x2="${ox}" y2="10" stroke="${teal}" stroke-width="2"/>
          <polyline points="${ox - 4},17 ${ox},10 ${ox + 4},17" fill="none" stroke="${teal}" stroke-width="2"/>
          <text x="192" y="${oy + 4}" fill="${stroke}" font-size="12" font-weight="700">x</text>
          <text x="${ox + 8}" y="16" fill="${stroke}" font-size="12" font-weight="700">y</text>
          <text x="${ox - 10}" y="${oy + 13}" fill="${stroke}" font-size="11" opacity="0.75">0</text>
          <line x1="${px}" y1="${py}" x2="${px}" y2="${oy}" stroke="${accent}" stroke-width="1.5" stroke-dasharray="3 3" opacity="0.8"/>
          <line x1="${px}" y1="${py}" x2="${ox}" y2="${py}" stroke="${accent}" stroke-width="1.5" stroke-dasharray="3 3" opacity="0.8"/>
          <circle cx="${px}" cy="${py}" r="4.5" fill="${accent}" stroke="${stroke}" stroke-width="1.2"/>
          <text x="${lx}" y="${ly}" text-anchor="${anchor}" fill="${accent}" font-size="12" font-weight="700">A(${xStr}, ${yStr})</text>
        </svg>`;
        break;
      }
      case 'circle_angles': {
        const per = escapeXml(diagram.per);
        svg = `<svg viewBox="0 0 210 124" class="math-svg" role="img" aria-label="Periferijski ugao ${per}° i odgovarajući centralni ugao">
          <circle cx="105" cy="64" r="46" fill="rgba(34,211,238,0.07)" stroke="${teal}" stroke-width="2.2"/>
          <path d="M 70 94 A 46 46 0 0 0 140 94" fill="none" stroke="${accent}" stroke-width="3.2"/>
          <line x1="105" y1="18" x2="70" y2="94" stroke="${teal}" stroke-width="2"/>
          <line x1="105" y1="18" x2="140" y2="94" stroke="${teal}" stroke-width="2"/>
          <line x1="105" y1="64" x2="70" y2="94" stroke="${accent}" stroke-width="2.2"/>
          <line x1="105" y1="64" x2="140" y2="94" stroke="${accent}" stroke-width="2.2"/>
          <circle cx="105" cy="64" r="3.2" fill="${accent}"/>
          <circle cx="105" cy="18" r="3" fill="${teal}"/>
          <text x="105" y="42" text-anchor="middle" fill="${stroke}" font-size="12" font-weight="700">${per}°</text>
          <text x="105" y="84" text-anchor="middle" fill="${accent}" font-size="14" font-weight="800">?</text>
        </svg>`;
        break;
      }
      case 'prism_pyramid': {
        const a = escapeXml(diagram.a);
        const h = escapeXml(diagram.h);
        const isPyramid = diagram.shape === 'pyramid';
        const hLabel = escapeXml(diagram.hLabel || (isPyramid ? 'h' : 'H'));
        if (isPyramid) {
          svg = `<svg viewBox="0 0 220 124" class="math-svg" role="img" aria-label="Pravilna četvorostrana piramida ivice ${a} cm i ${hLabel} = ${h} cm">
            <polygon points="46,96 130,96 158,76 74,76" fill="rgba(34,211,238,0.10)" stroke="${teal}" stroke-width="2"/>
            <line x1="74" y1="76" x2="102" y2="18" stroke="${teal}" stroke-width="1.6" stroke-dasharray="4 3" opacity="0.7"/>
            <line x1="46" y1="96" x2="102" y2="18" stroke="${teal}" stroke-width="2.3"/>
            <line x1="130" y1="96" x2="102" y2="18" stroke="${teal}" stroke-width="2.3"/>
            <line x1="158" y1="76" x2="102" y2="18" stroke="${teal}" stroke-width="2.3"/>
            <line x1="102" y1="18" x2="102" y2="86" stroke="${accent}" stroke-width="2" stroke-dasharray="4 3"/>
            <circle cx="102" cy="86" r="2.5" fill="${accent}"/>
            <text x="88" y="114" text-anchor="middle" fill="${stroke}" font-size="13" font-weight="700">a = ${a} cm</text>
            <text x="164" y="54" text-anchor="start" fill="${accent}" font-size="13" font-weight="700">${hLabel} = ${h} cm</text>
          </svg>`;
        } else {
          svg = `<svg viewBox="0 0 220 124" class="math-svg" role="img" aria-label="Pravilna četvorostrana prizma ivice ${a} cm i visine ${h} cm">
            <polygon points="46,96 122,96 148,78 72,78" fill="rgba(34,211,238,0.08)" stroke="${teal}" stroke-width="2"/>
            <polygon points="46,34 122,34 148,16 72,16" fill="rgba(245,158,11,0.10)" stroke="${teal}" stroke-width="2.2"/>
            <line x1="46" y1="34" x2="46" y2="96" stroke="${teal}" stroke-width="2.2"/>
            <line x1="122" y1="34" x2="122" y2="96" stroke="${teal}" stroke-width="2.2"/>
            <line x1="148" y1="16" x2="148" y2="78" stroke="${teal}" stroke-width="2.2"/>
            <line x1="72" y1="16" x2="72" y2="78" stroke="${teal}" stroke-width="1.6" stroke-dasharray="4 3" opacity="0.65"/>
            <text x="84" y="114" text-anchor="middle" fill="${stroke}" font-size="13" font-weight="700">a = ${a} cm</text>
            <text x="156" y="52" text-anchor="start" fill="${accent}" font-size="13" font-weight="700">${hLabel} = ${h} cm</text>
          </svg>`;
        }
        break;
      }
      default:
        container.innerHTML = '';
        container.classList.add('hidden');
        return;
    }

    container.innerHTML = svg;
    container.classList.remove('hidden');
  }

  const api = { renderDiagram, escapeXml, SUPPORTED_TYPES };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.Diagrams = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
