import type { Topping } from '../games/kit';

/** Zutaten zum Belegen im Feld 100 × 100. Einzahl und Mehrzahl braucht Kibi für die Ansage. */
const t = (id: string, one: string, many: string, size: number, inner: string): Topping =>
  ({ id, one, many, size, svg: `<svg class="art" viewBox="0 0 100 100" aria-hidden="true">${inner}</svg>` });
const L = 'fill="none" stroke-linecap="round" stroke-linejoin="round"';
const around = (n: number, draw: (a: number) => string) => Array.from({ length: n }, (_, i) => draw((i * 360) / n)).join('');

export const PIZZA: Topping[] = [
  t('tomate', 'eine Tomate', 'Tomaten', 19, `<circle cx="50" cy="50" r="46" fill="#d93a32"/><circle cx="50" cy="50" r="38" fill="#f0604f"/>${around(5, (a) => `<g transform="rotate(${a} 50 50)"><path d="M50 40 Q38 28 44 18 Q50 13 56 18 Q62 28 50 40 Z" fill="#c22f2a"/><g fill="#ffe08a"><ellipse cx="47" cy="23" rx="2" ry="3.500"/><ellipse cx="53" cy="27" rx="2" ry="3.500"/></g></g>`)}`),
  t('salami', 'eine Scheibe Salami', 'Scheiben Salami', 19, '<circle cx="50" cy="50" r="46" fill="#a8323a"/><circle cx="50" cy="50" r="40" fill="#cf4a4c"/><g fill="#f6c2b4"><circle cx="34" cy="34" r="6"/><circle cx="62" cy="28" r="4"/><circle cx="70" cy="50" r="6"/><circle cx="50" cy="54" r="4"/><circle cx="30" cy="60" r="5"/><circle cx="54" cy="74" r="6"/><circle cx="74" cy="70" r="3"/></g>'),
  t('pilz', 'ein Pilz', 'Pilze', 18, '<path d="M8 50 C6 18 30 8 50 8 C70 8 94 18 92 50 C90 62 72 60 64 56 V78 Q64 92 50 92 Q36 92 36 78 V56 C28 60 10 62 8 50 Z" fill="#e9d6b8" stroke="#b08e66" stroke-width="4"/><path d="M20 46 Q34 38 44 52 V80 M80 46 Q66 38 56 52 V80" stroke="#c9ad84" stroke-width="4" '+L+'/>'),
  t('paprika', 'ein Stück Paprika', 'Stücke Paprika', 19, '<path d="M50 14 C60 2 84 8 84 28 C98 38 96 62 82 68 C80 90 58 96 50 84 C42 96 20 90 18 68 C4 62 2 38 16 28 C16 8 40 2 50 14 Z M50 30 C44 24 32 26 32 38 C22 44 24 58 34 60 C36 72 46 74 50 66 C54 74 64 72 66 60 C76 58 78 44 68 38 C68 26 56 24 50 30 Z" fill="#4fae3f" fill-rule="evenodd"/><path d="M26 30 Q28 18 38 18 M18 46 Q16 54 22 58" stroke="#a6e08c" stroke-width="4" '+L+'/>'),
  t('olive', 'eine Olive', 'Oliven', 13, '<circle cx="50" cy="50" r="44" fill="#3b3550"/><circle cx="50" cy="50" r="18" fill="#e9b04b"/><path d="M22 40 Q28 22 46 18" stroke="#8c86a8" stroke-width="6" '+L+'/>'),
  t('mais', 'ein Maiskorn', 'Maiskörner', 11, '<path d="M50 6 C80 10 92 44 82 72 Q76 94 50 94 Q24 94 18 72 C8 44 20 10 50 6 Z" fill="#ffcf33"/><path d="M32 40 Q34 24 46 20" stroke="#fff2b0" stroke-width="8" '+L+'/><path d="M36 80 Q50 88 64 80" stroke="#e5a51e" stroke-width="6" '+L+'/>'),
  t('ananas', 'ein Stück Ananas', 'Stücke Ananas', 18, '<path d="M50 10 L92 72 Q94 88 78 88 H22 Q6 88 8 72 Z" fill="#ffd95a" stroke="#e5a51e" stroke-width="5" stroke-linejoin="round"/><path d="M50 30 V78 M34 54 L28 78 M66 54 L72 78" stroke="#e5a51e" stroke-width="5" '+L+'/>'),
  t('basilikum', 'ein Blatt Basilikum', 'Blätter Basilikum', 17, '<path d="M50 6 C84 20 92 58 50 94 C8 58 16 20 50 6 Z" fill="#3f9a3f"/><path d="M50 16 V84 M50 40 L68 30 M50 40 L32 30 M50 60 L70 48 M50 60 L30 48" stroke="#a6e08c" stroke-width="4" '+L+'/>'),
  t('schinken', 'ein Stück Schinken', 'Stücke Schinken', 18, '<path d="M14 22 Q48 4 84 18 Q98 52 84 82 Q48 98 16 80 Q4 50 14 22 Z" fill="#f6a0a4"/><path d="M14 22 Q48 4 84 18 L82 28 Q48 16 18 32 Z" fill="#fde3de"/><path d="M28 50 Q46 42 60 52 M44 70 Q58 62 72 70" stroke="#e47f88" stroke-width="5" '+L+'/>'),
  t('brokkoli', 'ein Stück Brokkoli', 'Stücke Brokkoli', 19, '<path d="M42 54 H60 L64 92 Q50 98 38 92 Z" fill="#9ccf74"/><g fill="#3f9a3f"><circle cx="28" cy="46" r="20"/><circle cx="50" cy="28" r="22"/><circle cx="74" cy="46" r="20"/><circle cx="50" cy="52" r="18"/></g><g fill="#6bbf4b"><circle cx="24" cy="40" r="6"/><circle cx="46" cy="20" r="7"/><circle cx="72" cy="38" r="6"/><circle cx="52" cy="48" r="5"/></g>'),
];

export const CAKE: Topping[] = [
  t('erdbeere', 'eine Erdbeere', 'Erdbeeren', 13, '<path d="M50 96 C20 78 8 46 20 28 C32 16 68 16 80 28 C92 46 80 78 50 96 Z" fill="#e5383f"/><g fill="#ffe08a"><ellipse cx="34" cy="42" rx="3" ry="5"/><ellipse cx="52" cy="40" rx="3" ry="5"/><ellipse cx="68" cy="44" rx="3" ry="5"/><ellipse cx="42" cy="60" rx="3" ry="5"/><ellipse cx="60" cy="62" rx="3" ry="5"/><ellipse cx="50" cy="78" rx="3" ry="5"/></g><path d="M50 26 L24 30 L34 18 L26 6 L44 14 L50 2 L56 14 L74 6 L66 18 L76 30 Z" fill="#4fae3f"/>'),
  t('kirsche', 'eine Kirsche', 'Kirschen', 12, '<circle cx="50" cy="62" r="34" fill="#c4202f"/><path d="M50 34 Q50 14 70 4" stroke="#6a8f2f" stroke-width="7" '+L+'/><path d="M32 54 Q34 42 44 40" stroke="#ff8b8b" stroke-width="7" '+L+'/>'),
  t('blaubeere', 'eine Blaubeere', 'Blaubeeren', 10, '<circle cx="50" cy="52" r="42" fill="#4a5fae"/><path d="M50 36 L56 26 L58 38 L70 40 L60 48 L64 60 L50 54 L36 60 L40 48 L30 40 L42 38 L44 26 Z" fill="#2c3a78"/><path d="M18 50 Q20 34 30 26" stroke="#9aaeea" stroke-width="6" '+L+'/>'),
  t('sahne', 'ein Klecks Sahne', 'Kleckse Sahne', 14, '<path d="M10 82 Q4 62 24 60 Q18 42 38 40 Q36 22 54 8 Q54 24 64 38 Q84 42 76 60 Q96 62 90 82 Q88 92 76 92 H24 Q12 92 10 82 Z" fill="#fffdf6" stroke="#e8dcc4" stroke-width="4" stroke-linejoin="round"/><path d="M26 62 Q50 72 74 60 M40 42 Q52 48 62 40" stroke="#e8dcc4" stroke-width="4" '+L+'/>'),
  t('linse', 'eine Schokolinse', 'Schokolinsen', 10, '<ellipse cx="50" cy="50" rx="44" ry="40" fill="#3b8fe0"/><path d="M22 42 Q30 24 48 22" stroke="#cfe7fb" stroke-width="8" '+L+'/>'),
  t('blume', 'eine Zuckerblume', 'Zuckerblumen', 14, `<g fill="#f49ac1">${around(5, (a) => `<circle cx="50" cy="26" r="20" transform="rotate(${a} 50 50)"/>`)}</g><circle cx="50" cy="50" r="15" fill="#ffd34d"/>`),
  t('stern', 'ein Zuckerstern', 'Zuckersterne', 13, '<path d="M50 6 L62 36 L94 39 L69 60 L77 92 L50 74 L23 92 L31 60 L6 39 L38 36 Z" fill="#ffd34d" stroke="#e5a51e" stroke-width="4" stroke-linejoin="round"/>'),
  t('herz', 'ein Zuckerherz', 'Zuckerherzen', 12, '<path d="M50 92 C8 62 4 40 12 24 C20 6 42 8 50 28 C58 8 80 6 88 24 C96 40 92 62 50 92 Z" fill="#e5484d"/><path d="M22 36 Q22 24 32 22" stroke="#ffb9b9" stroke-width="7" '+L+'/>'),
  t('keks', 'ein Keks', 'Kekse', 14, '<circle cx="50" cy="50" r="44" fill="#d9a05c"/><circle cx="50" cy="50" r="44" fill="none" stroke="#b87a45" stroke-width="5"/><g fill="#6b4226"><circle cx="34" cy="36" r="6"/><circle cx="60" cy="30" r="5"/><circle cx="70" cy="54" r="6"/><circle cx="44" cy="58" r="6"/><circle cx="58" cy="74" r="5"/><circle cx="28" cy="62" r="4"/></g>'),
];

/** Plätzchenformen. `--ice` ist der Zuckerguss. */
const cookie = (id: string, one: string, many: string, path: string) => t(id, one, many, 23,
  `<path d="${path}" fill="#e9c48a" stroke="#cf9d5a" stroke-width="7" stroke-linejoin="round"/><path class="icing" d="${path}" transform="translate(50 50) scale(.76) translate(-50 -50)" fill="var(--ice, transparent)" stroke="var(--ice, transparent)" stroke-width="5" stroke-linejoin="round"/>`);
export const COOKIES: Topping[] = [
  cookie('stern', 'ein Stern', 'Sterne', 'M50 6 L63 35 L95 38 L71 60 L78 92 L50 75 L22 92 L29 60 L5 38 L37 35 Z'),
  cookie('herz', 'ein Herz', 'Herzen', 'M50 92 C8 62 4 40 12 24 C20 6 42 8 50 28 C58 8 80 6 88 24 C96 40 92 62 50 92 Z'),
  cookie('kreis', 'ein Kreis', 'Kreise', 'M50 8 A42 42 0 1 1 49.900 8 Z'),
  cookie('mond', 'ein Mond', 'Monde', 'M64 8 A44 44 0 1 0 64 92 A50 50 0 0 1 64 8 Z'),
  cookie('tanne', 'ein Tannenbaum', 'Tannenbäume', 'M50 4 L72 34 H64 L84 60 H72 L92 82 H58 V96 H42 V82 H8 L28 60 H16 L36 34 H28 Z'),
  cookie('blume', 'eine Blume', 'Blumen', 'M50 6 C64 6 72 18 68 30 C82 26 94 38 94 50 C94 62 82 74 68 70 C72 82 64 94 50 94 C36 94 28 82 32 70 C18 74 6 62 6 50 C6 38 18 26 32 30 C28 18 36 6 50 6 Z'),
  cookie('fisch', 'ein Fisch', 'Fische', 'M4 24 L28 42 C44 20 78 22 96 50 C78 78 44 80 28 58 L4 76 Q14 50 4 24 Z'),
];

/** Eissorten: Name und Farbe. */
export const FLAVOURS: [id: string, name: string, color: string, dots: string][] = [
  ['erdbeere', 'Erdbeere', '#f7a1b5', '#e5484d'], ['vanille', 'Vanille', '#ffeeb0', '#e8cf7a'], ['schoko', 'Schokolade', '#8a5a3c', '#5e3a24'], ['pistazie', 'Pistazie', '#b5d98a', '#7fae4f'],
  ['blaubeere', 'Blaubeere', '#9fa3e0', '#5f64b8'], ['zitrone', 'Zitrone', '#fff27a', '#ffffff'], ['mango', 'Mango', '#ffb84d', '#f08a2c'], ['minze', 'Minze', '#a5e5d6', '#5e3a24'],
];
/** Eine Kugel im Feld 100 × 80. */
export const scoop = (color: string, dots: string): string =>
  `<svg class="art" viewBox="0 0 100 80" aria-hidden="true"><path d="M8 58 C4 20 28 2 50 2 C72 2 96 20 92 58 Q88 72 76 64 Q68 78 56 66 Q46 80 36 66 Q24 76 18 64 Q10 70 8 58 Z" fill="${color}"/><g fill="${dots}"><circle cx="34" cy="28" r="3.500"/><circle cx="58" cy="20" r="3"/><circle cx="70" cy="40" r="3.500"/><circle cx="46" cy="46" r="3"/><circle cx="24" cy="48" r="3"/></g><path d="M20 38 Q24 18 42 12" stroke="#fff" stroke-opacity=".6" stroke-width="6" ${L}/></svg>`;
export const CONE = '<svg class="art" viewBox="0 0 100 120" aria-hidden="true"><path d="M10 14 H90 L50 118 Z" fill="#e0a45c"/><path d="M26 16 L62 88 M50 16 L72 60 M74 16 L38 88 M50 16 L28 60" stroke="#b87a45" stroke-width="4"/><rect x="6" y="6" width="88" height="16" rx="8" fill="#c98b4e"/></svg>';
/** Schmuck für das fertige Eis. */
export const SUNDAE: Topping[] = [
  CAKE[1]!,
  t('waffel', 'eine Waffel', 'Waffeln', 0, '<path d="M30 96 L40 8 Q50 0 60 8 L70 96 Z" fill="#e9b66c" stroke="#b87a45" stroke-width="4"/><path d="M36 36 L66 60 M34 62 L68 86 M64 34 L36 58 M66 62 L32 86" stroke="#b87a45" stroke-width="4"/>'),
  t('schirmchen', 'ein Schirmchen', 'Schirmchen', 0, '<path d="M50 20 V98" stroke="#b87a45" stroke-width="5"/><path d="M6 46 Q50 -18 94 46 Q80 38 72 46 Q61 36 50 46 Q39 36 28 46 Q20 38 6 46 Z" fill="#ee6fa3"/><path d="M50 14 Q34 26 28 46 Q39 36 50 46 Z M50 14 Q66 26 72 46 Q80 38 94 46 Q76 18 50 14 Z" fill="#ffd34d"/>'),
  t('streusel', 'bunte Streusel', 'bunte Streusel', 0, '<g stroke-width="9" stroke-linecap="round"><path d="M18 30 l14 8" stroke="#e5484d"/><path d="M52 14 l4 14" stroke="#3b8fe0"/><path d="M76 30 l-12 10" stroke="#4fae3f"/><path d="M26 58 l4 14" stroke="#f7c325"/><path d="M50 50 l12 8" stroke="#8a63cf"/><path d="M80 60 l-4 14" stroke="#ee6fa3"/><path d="M48 80 l14 2" stroke="#f58a3a"/></g>'),
];
