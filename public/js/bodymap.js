/* Clickable front/back muscle diagram (inline SVG). */
(function () {
  const LABELS = {
    chest: { name: 'Chest', short: 'Chest' },
    shoulders: { name: 'Shoulders', short: 'Shoulders' },
    biceps: { name: 'Biceps', short: 'Biceps' },
    triceps: { name: 'Triceps', short: 'Triceps' },
    forearms: { name: 'Forearms', short: 'Forearms' },
    abs: { name: 'Abs & Core', short: 'Core' },
    quads: { name: 'Quads', short: 'Quads' },
    hamstrings: { name: 'Hamstrings', short: 'Hamstrings' },
    glutes: { name: 'Glutes', short: 'Glutes' },
    calves: { name: 'Calves', short: 'Calves' },
    lats: { name: 'Back (Lats)', short: 'Back' },
    traps: { name: 'Traps', short: 'Traps' },
    lowerback: { name: 'Lower Back', short: 'Lower Back' }
  };

  const ell = (cx, cy, rx, ry, rot) =>
    `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"${rot ? ` transform="rotate(${rot} ${cx} ${cy})"` : ''}/>`;
  const pair = (cx, cy, rx, ry, rot = 0) => ell(cx, cy, rx, ry, rot) + ell(200 - cx, cy, rx, ry, -rot);

  const BASE = `
    <g class="base" aria-hidden="true">
      <ellipse cx="100" cy="28" rx="15" ry="18"/>
      <rect x="92" y="42" width="16" height="14" rx="5"/>
      ${pair(41, 186, 6.5, 8, 10)}
      ${pair(86, 266, 8, 7)}
      ${pair(85, 368, 9, 6)}
    </g>`;

  const FRONT = {
    traps: `<path d="M92 54 L74 66 L93 63 Z"/><path d="M108 54 L126 66 L107 63 Z"/>`,
    shoulders: pair(66, 78, 12, 15, -22),
    chest: `<path d="M98 64 L80 66 Q70 74 73 93 Q85 104 98 99 Z"/><path d="M102 64 L120 66 Q130 74 127 93 Q115 104 102 99 Z"/>`,
    biceps: pair(58, 113, 7.5, 18, 12),
    forearms: pair(48, 153, 7, 20, 14),
    abs: `<path d="M89 105 Q100 101 111 105 L112 160 Q100 168 88 160 Z"/>
          <path d="M86 106 Q76 122 78 150 L86 160 Z"/><path d="M114 106 Q124 122 122 150 L114 160 Z"/>`,
    quads: `<path d="M83 186 Q71 220 78 257 L95 258 Q99 224 97 192 Z"/><path d="M117 186 Q129 220 122 257 L105 258 Q101 224 103 192 Z"/>`,
    calves: pair(85, 312, 8, 30)
  };
  const FRONT_DECOR = `
    <path class="base" aria-hidden="true" d="M84 166 Q100 176 116 166 L118 184 Q100 194 82 184 Z"/>
    <g class="lines" aria-hidden="true">
      <path d="M100 106 V162"/><path d="M90 121 H110"/><path d="M90 135 H110"/><path d="M90 149 H110"/>
    </g>`;

  const BACK = {
    traps: `<path d="M100 50 L78 66 L94 71 L100 108 L106 71 L122 66 Z"/>`,
    shoulders: pair(66, 78, 12, 15, -22),
    lats: `<path d="M91 74 L77 82 Q72 108 84 136 L97 128 L97 106 Z"/><path d="M109 74 L123 82 Q128 108 116 136 L103 128 L103 106 Z"/>`,
    triceps: pair(58, 113, 7.5, 18, 12),
    forearms: pair(48, 153, 7, 20, 14),
    lowerback: `<path d="M87 136 Q100 142 113 136 L113 160 Q100 166 87 160 Z"/>`,
    glutes: pair(89, 180, 12.5, 14),
    hamstrings: `<path d="M80 197 Q73 228 80 257 L95 257 Q99 228 97 199 Z"/><path d="M120 197 Q127 228 120 257 L105 257 Q101 228 103 199 Z"/>`,
    calves: pair(86, 306, 10, 28)
  };

  function group(muscle, shapes, selected, interactive) {
    const on = selected.has(muscle);
    const label = LABELS[muscle].name;
    if (!interactive) return `<g class="m${on ? ' on' : ''}">${shapes}</g>`;
    return `<g class="m${on ? ' on' : ''}" data-action="toggle-muscle" data-muscle="${muscle}" role="button" tabindex="0" aria-pressed="${on}" aria-label="${label}"><title>${label}</title>${shapes}</g>`;
  }

  function figure(view, selected, interactive) {
    const parts = view === 'front' ? FRONT : BACK;
    const decor = view === 'front' ? FRONT_DECOR : '';
    return `<svg class="figure" viewBox="20 0 160 385" xmlns="http://www.w3.org/2000/svg" ${interactive ? `role="group" aria-label="${view} view"` : 'aria-hidden="true"'}>
      ${BASE}
      ${Object.keys(parts).map(m => group(m, parts[m], selected, interactive)).join('')}
      ${decor}
    </svg>`;
  }

  window.BodyMap = { LABELS, figure };
})();
