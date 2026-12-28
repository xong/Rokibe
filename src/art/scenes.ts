import { artInner } from './things';

export type Season = 'fruehling' | 'sommer' | 'herbst' | 'winter';
export const seasonOf = (month: number): Season =>
  month === 11 || month <= 1 ? 'winter' : month <= 4 ? 'fruehling' : month <= 7 ? 'sommer' : 'herbst';

const TINT: Record<Season, { sky: string; far: string; near: string; tree: string; tree2: string; water: string; water2: string }> = {
  fruehling: { sky: '#c9ecf7', far: '#b5dd9a', near: '#8ccb68', tree: '#f3b6cf', tree2: '#fbd7e5', water: '#5fc1d9', water2: '#8ad8e8' },
  sommer: { sky: '#aee3f8', far: '#9ed47c', near: '#6fb94c', tree: '#4e9d3a', tree2: '#6bbf4b', water: '#3fb0d2', water2: '#78d0e6' },
  herbst: { sky: '#f8e3c0', far: '#dcc07a', near: '#bfa254', tree: '#e07b2c', tree2: '#f5ab3f', water: '#5aa9b8', water2: '#8fcdd3' },
  winter: { sky: '#d6e6f5', far: '#eef5fb', near: '#ffffff', tree: '#dbe8f3', tree2: '#ffffff', water: '#8fc4dc', water2: '#c1e2f0' },
};

const tree = (x: number, y: number, s: number, c: string, c2: string) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-9 0 L-6 -70 H6 L9 0 Z" fill="#8a5a2f"/><g fill="${c}"><circle cx="0" cy="-122" r="40"/><circle cx="-34" cy="-90" r="34"/><circle cx="34" cy="-90" r="34"/><circle cx="0" cy="-80" r="34"/></g><g fill="${c2}"><circle cx="-14" cy="-130" r="14"/><circle cx="-40" cy="-96" r="10"/><circle cx="26" cy="-104" r="13"/></g></g>`;
const cloud = (x: number, y: number, s: number, o = 0.9) => `<g transform="translate(${x} ${y}) scale(${s})" opacity="${o}">${artInner('wolke')}</g>`;
const reeds = (x: number, y: number) =>
  `<g transform="translate(${x} ${y})" stroke-linecap="round" fill="none"><path d="M0 0 Q-4 -60 -14 -100 M16 0 Q18 -70 14 -126 M32 0 Q38 -50 50 -88" stroke="#5f9a3f" stroke-width="7"/><path d="M14 -128 V-160 M-15 -102 V-128" stroke="#7a4a2a" stroke-width="13"/></g>`;

function outside(season: Season, water = true): string {
  const t = TINT[season];
  return `<rect width="1000" height="600" fill="${t.sky}"/>
  ${season === 'winter' ? '' : '<circle cx="850" cy="96" r="46" fill="#ffd95e"/>'}${cloud(110, 40, 1.5)}${cloud(560, 20, 1.2)}${cloud(330, 90, 0.9, 0.7)}
  <path d="M0 330 Q180 220 400 310 Q640 210 1000 300 V600 H0 Z" fill="${t.far}"/>
  ${tree(120, 350, 0.9, t.tree, t.tree2)}${tree(900, 350, 1.1, t.tree, t.tree2)}${tree(700, 325, 0.65, t.tree, t.tree2)}
  <path d="M0 360 Q260 310 520 362 Q780 400 1000 340 V600 H0 Z" fill="${t.near}"/>
  ${water ? `<path d="M0 430 Q240 400 500 434 Q760 466 1000 420 V600 H0 Z" fill="${t.water}"/><path d="M70 480 q30 -12 60 0 t60 0 M420 520 q30 -12 60 0 t60 0 M760 490 q30 -12 60 0 t60 0 M200 560 q30 -12 60 0 t60 0 M640 570 q30 -12 60 0 t60 0" stroke="${t.water2}" stroke-width="8" fill="none" stroke-linecap="round"/>${reeds(40, 470)}${reeds(930, 460)}` : ''}`;
}

const flowers = '<g><g fill="#ee6fa3"><circle cx="90" cy="520" r="11"/><circle cx="420" cy="560" r="11"/><circle cx="820" cy="530" r="11"/></g><g fill="#fff"><circle cx="230" cy="470" r="10"/><circle cx="640" cy="500" r="10"/><circle cx="930" cy="470" r="10"/></g><g fill="#ffd34d"><circle cx="90" cy="520" r="4"/><circle cx="420" cy="560" r="4"/><circle cx="820" cy="530" r="4"/><circle cx="230" cy="470" r="4"/><circle cx="640" cy="500" r="4"/><circle cx="930" cy="470" r="4"/></g></g>';
const stars = '<g fill="#ffeeb0"><circle cx="90" cy="70" r="4"/><circle cx="210" cy="140" r="3"/><circle cx="330" cy="60" r="5"/><circle cx="470" cy="120" r="3"/><circle cx="560" cy="50" r="4"/><circle cx="680" cy="150" r="3"/><circle cx="940" cy="190" r="4"/><circle cx="400" cy="200" r="3"/><circle cx="130" cy="220" r="3"/></g>';

export const BACKGROUNDS = {
  fluss: outside('sommer'),
  wiese: outside('sommer', false) + flowers,
  wald: `<rect width="1000" height="600" fill="#cfeccc"/><path d="M0 300 Q500 240 1000 300 V600 H0 Z" fill="#8cc774"/>${[60, 210, 400, 610, 790, 950].map((x, i) => tree(x, 330 + (i % 2) * 40, 1.25 + (i % 3) * 0.15, i % 2 ? '#3f8a3a' : '#4e9d3a', '#6bbf4b')).join('')}<path d="M0 400 Q500 350 1000 410 V600 H0 Z" fill="#6fb350"/>`,
  nacht: `<rect width="1000" height="600" fill="#26335f"/>${stars}<g transform="translate(770 40) scale(1.300)">${artInner('mond')}</g><path d="M0 330 Q200 240 440 320 Q700 230 1000 310 V600 H0 Z" fill="#2f4a6b"/>${tree(130, 370, 1, '#2b5a54', '#36695f')}${tree(890, 370, 1.1, '#2b5a54', '#36695f')}<path d="M0 370 Q300 330 560 372 Q800 400 1000 350 V600 H0 Z" fill="#355f5b"/><path d="M0 470 Q300 440 560 476 Q800 500 1000 460 V600 H0 Z" fill="#2d5f86"/><path d="M700 520 q30 -10 60 0 t60 0 M180 540 q30 -10 60 0 t60 0" stroke="#5b8db3" stroke-width="7" fill="none" stroke-linecap="round"/>`,
  zimmer: `<rect width="1000" height="600" fill="#fdebc8"/><g fill="#f7d9a0"><circle cx="120" cy="90" r="9"/><circle cx="300" cy="180" r="9"/><circle cx="460" cy="80" r="9"/><circle cx="880" cy="250" r="9"/><circle cx="120" cy="290" r="9"/></g><rect y="420" width="1000" height="180" fill="#d9a56a"/><rect y="412" width="1000" height="14" fill="#fff"/><rect x="620" y="70" width="220" height="190" rx="12" fill="#fff"/><rect x="634" y="84" width="192" height="162" fill="#aee3f8"/><path d="M730 84 V246 M634 165 H826" stroke="#fff" stroke-width="10"/><ellipse cx="480" cy="520" rx="330" ry="60" fill="#ee9a8b"/><ellipse cx="480" cy="520" rx="260" ry="44" fill="#f7b9a9"/>`,
  hoehle: `<rect width="1000" height="600" fill="#5a4a48"/><path d="M80 600 C40 180 280 60 500 60 C720 60 960 180 920 600 Z" fill="#7d6860"/><path d="M190 600 C170 280 330 160 500 160 C670 160 830 280 810 600 Z" fill="#9b8478"/><rect y="500" width="1000" height="100" fill="#6b5a52"/>`,
  praxis: `<rect width="1000" height="600" fill="#d8f1ee"/><rect y="440" width="1000" height="160" fill="#a9d8d2"/><rect y="432" width="1000" height="12" fill="#fff"/><rect x="80" y="80" width="200" height="150" rx="14" fill="#fff"/><g transform="translate(130 100) scale(1.050)">${artInner('zahn')}</g><path d="M700 0 V110" stroke="#8aa9a6" stroke-width="12"/><path d="M620 150 Q700 70 780 150 Z" fill="#fff"/><ellipse cx="700" cy="152" rx="80" ry="12" fill="#fff3b0"/>`,
} as const;

export type BackgroundId = keyof typeof BACKGROUNDS;

export const background = (id: BackgroundId): string => wrap(BACKGROUNDS[id]);
export const seasonBackground = (season: Season): string => wrap(outside(season));
const wrap = (inner: string) => `<svg class="bg" viewBox="0 0 1000 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${inner}</svg>`;

/** Kleines vollständiges Bild, etwa für das Puzzle. Position in Einheiten von 1000 × 600. */
export function picture(bg: BackgroundId, parts: [id: string, x: number, y: number, size: number][]): string {
  const inner = parts.map(([id, x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s / 100})">${artInner(id)}</g>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="150 0 700 600">${BACKGROUNDS[bg]}${inner}</svg>`;
}
