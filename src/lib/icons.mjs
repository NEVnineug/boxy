// Icon set (24×24). Shipped as one cached SVG sprite (assets/img/icons.svg);
// pages reference it with <use>, which keeps every HTML page small.
const s = (d) => ({ d });
const RAW = {
  search: s('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
  bag: s('<path d="M5 8h14l-1.2 12.1a1 1 0 0 1-1 .9H7.2a1 1 0 0 1-1-.9L5 8Z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>'),
  cartAdd: s('<path d="M5 8h14l-1.2 12.1a1 1 0 0 1-1 .9H7.2a1 1 0 0 1-1-.9L5 8Z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/><path d="M12 12v5M9.5 14.5h5"/>'),
  phone: s('<path d="M5 4h3l2 5-2.5 1.5a11 11 0 0 0 6 6L15 14l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>'),
  arrow: s('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  arrowL: s('<path d="M19 12H5M11 6l-6 6 6 6"/>'),
  chev: s('<path d="m6 9 6 6 6-6"/>'),
  close: s('<path d="M6 6l12 12M18 6 6 18"/>'),
  check: s('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
  checkCircle: s('<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.8 2.8L16.5 9.5"/>'),
  truck: s('<path d="M2 6h12v10H2zM14 9h4.5L22 12.5V16h-8"/><circle cx="6" cy="17.5" r="2"/><circle cx="17.5" cy="17.5" r="2"/>'),
  pin: s('<path d="M12 21s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12Z"/><circle cx="12" cy="9" r="2.5"/>'),
  percent: s('<path d="M19 5 5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>'),
  box: s('<path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5v-9Z"/><path d="m3 7.5 9 4.5 9-4.5M12 12v9"/>'),
  gift: s('<rect x="3" y="8" width="18" height="5" rx="1"/><path d="M5 13v7h14v-7M12 8v12M12 8c-1.5-3-5-4-5-1.5S10 8 12 8Zm0 0c1.5-3 5-4 5-1.5S14 8 12 8Z"/>'),
  cake: s('<path d="M4 21h16M5 21v-7h14v7M7 14v-3h10v3M12 11V8"/><path d="M12 8c-1 0-1.5-.8-1.5-1.6S12 4 12 4s1.5 1.6 1.5 2.4S13 8 12 8Z"/><path d="M5 17c1.2 1 2.3 1 3.5 0s2.3-1 3.5 0 2.3 1 3.5 0 2.3-1 3.5 0"/>'),
  flower: s('<circle cx="12" cy="8" r="2.5"/><path d="M12 5.5c0-2 2.5-3 3.5-1.5S15 7 14.5 7.3M12 5.5c0-2-2.5-3-3.5-1.5S9 7 9.5 7.3M14.5 8.5c2 .3 2.7 2.8 1 3.5s-2.8-.8-3-1.4M9.5 8.5c-2 .3-2.7 2.8-1 3.5s2.8-.8 3-1.4"/><path d="M12 10.5V21M12 17c-2-2.5-4.5-2.5-5.5-2 .5 2 3 3.5 5.5 2ZM12 15c2-2 4-2 5-1.5-.5 1.8-2.6 2.8-5 1.5Z"/>'),
  shop: s('<path d="M4 9.5V20h16V9.5"/><path d="M3 9.5 4.5 4h15L21 9.5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0Z"/><path d="M10 20v-5h4v5"/>'),
  clock: s('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  card: s('<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 10h19M6 15h4"/>'),
  ret: s('<path d="M4 9h11a5 5 0 0 1 0 10H8"/><path d="m8 5-4 4 4 4"/>'),
  mail: s('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>'),
  grid: s('<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>'),
  home: s('<path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1v-9.5Z"/>'),
  menu: s('<path d="M4 7h16M4 12h16M4 17h10"/>'),
  ruler: s('<path d="M3 17 17 3l4 4L7 21l-4-4Z"/><path d="m7 13 2 2M10 10l2 2M13 7l2 2"/>'),
  layers: s('<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/>'),
  sparkle: s('<path d="M12 3c.6 4.5 3.5 7.4 8 8-4.5.6-7.4 3.5-8 8-.6-4.5-3.5-7.4-8-8 4.5-.6 7.4-3.5 8-8Z"/>'),
  info: s('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>'),
  tag: s('<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9-9-9Z"/><circle cx="8" cy="8" r="1.5"/>'),
  play: s('<rect x="2.5" y="5" width="19" height="14" rx="4"/><path d="m10 9 5 3-5 3V9Z"/>'),
  chat: s('<path d="M4 5h16v11H9l-5 4V5Z"/><path d="M8 10h8M8 13h5"/>'),
  user: s('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
  calendar: s('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
  handshake: s('<path d="m11 7-3-3-6 6 3 3M13 7l3-3 6 6-3 3"/><path d="m5 13 5 5a1.5 1.5 0 0 0 2-2l1 1a1.5 1.5 0 0 0 2-2l1 1a1.5 1.5 0 0 0 2-2l-5-5-2 2a1.5 1.5 0 0 1-2-2l3-3"/>'),
  fb: { d: '<path d="M13.5 21v-7.5H16l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.3H8v3h2.6V21h2.9Z"/>', fill: true },
  ig: { d: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none"/>', fill: false },
  yt: { d: '<path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8ZM10 15V9l5.2 3L10 15Z"/>', fill: true },
  x: { d: '<path d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.3-8.3L2 3h6.4l4.4 5.8L17.8 3Zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5Z"/>', fill: true },
};

let ROOT_PREFIX = './';
export const setIconRoot = (r) => { ROOT_PREFIX = r; };
export const icon = (name, cls = '') => `<svg class="i${name === 'arrow' ? ' arr' : ''}${cls ? ' ' + cls : ''}" aria-hidden="true"><use href="${ROOT_PREFIX}assets/img/icons.svg#${name}"/></svg>`;
export const I = new Proxy({}, { get: (_, k) => icon(k) });
export const SPRITE = `<svg xmlns="http://www.w3.org/2000/svg">${Object.entries(RAW).map(([k, v]) => v.fill === true
  ? `<symbol id="${k}" viewBox="0 0 24 24" fill="currentColor" stroke="none">${v.d}</symbol>`
  : `<symbol id="${k}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${v.d}</symbol>`).join('')}</svg>`;

// Rainbow arc from the BOXY logo — the brand's signature graphic.
export const rainbow = (cls = '', sw = 26) => {
  const cols = ['#e64545', '#fabf4a', '#faeb69', '#96c24f', '#0aa691', '#6e5aa0'];
  const arcs = cols.map((c, i) => {
    const r = 230 - i * sw;
    return `<path d="M${250 - r} 260a${r} ${r} 0 0 1 ${r * 2} 0" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" fill="none"/>`;
  }).join('');
  return `<svg class="${cls}" viewBox="0 0 500 270" aria-hidden="true" focusable="false">${arcs}</svg>`;
};

// Box die-line (unfolded box net) — used for "custom production" blocks.
export const dieline = (cls = '') => `<svg class="${cls}" viewBox="0 0 440 400" fill="none" aria-hidden="true">
  <g stroke="currentColor" stroke-width="2">
    <path d="M150 40h140v60h60v140h-60v120H150V240H90V100h60z" fill="#fff" fill-opacity=".85"/>
  </g>
  <g stroke="currentColor" stroke-width="1.6" stroke-dasharray="6 6" opacity=".75">
    <path d="M150 100h140M150 240h140M150 100v140M290 100v140M150 40v60M290 40v60"/>
  </g>
  <g stroke="#e64545" stroke-width="1.6">
    <path d="M150 20h140M150 14v12M290 14v12"/>
    <path d="M370 100v140M364 100h12M364 240h12"/>
    <path d="M90 268h60M90 262v12M150 262v12"/>
  </g>
  <g fill="#e64545" font-family="Onest,system-ui,sans-serif" font-size="14" font-weight="600">
    <text x="220" y="12" text-anchor="middle">Довжина</text>
    <text x="392" y="174" text-anchor="middle" transform="rotate(90 392 170)">Ширина</text>
    <text x="120" y="292" text-anchor="middle">Висота</text>
  </g>
  <g fill="currentColor" font-family="Unbounded,system-ui,sans-serif" font-size="13" font-weight="600" opacity=".8">
    <text x="220" y="176" text-anchor="middle">ДНО</text>
    <text x="220" y="76" text-anchor="middle">БІК</text>
    <text x="220" y="306" text-anchor="middle">КРИШКА</text>
  </g>
</svg>`;
