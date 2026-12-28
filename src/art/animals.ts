/** Tiere als kleine SVG-Bausteine, alle im Feld 100 × 100. */

const eyes = (x1: number, x2: number, y: number, r = 4) =>
  [x1, x2].map((x) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#2a2230"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.4}" r="${r * 0.35}" fill="#fff"/>`).join('');
const cheeks = (x1: number, x2: number, y: number, c = '#ff8f8f') =>
  `<g fill="${c}" opacity=".55"><ellipse cx="${x1}" cy="${y}" rx="5" ry="3.2"/><ellipse cx="${x2}" cy="${y}" rx="5" ry="3.2"/></g>`;
const smile = (y: number, w = 5) =>
  `<path d="M${50 - w} ${y} q${w / 2} ${w * 0.7} ${w} 0 q${w / 2} ${w * 0.7} ${w} 0" stroke="#2a2230" stroke-width="2" fill="none" stroke-linecap="round"/>`;

interface Look { c: string; belly: string; behind?: string; ears: string; face: string; front?: string; paws?: string }

/** Gemeinsamer Körperbau: sitzendes Tier mit großem Kopf. */
function sitting({ c, belly, behind = '', ears, face, front = '', paws = c }: Look): string {
  return `${behind}<path d="M28 92 C24 70 34 56 50 56 C66 56 76 70 72 92 Q50 98 28 92 Z" fill="${c}"/>
  <ellipse cx="50" cy="80" rx="13" ry="14" fill="${belly}"/>
  <ellipse cx="37" cy="92" rx="9" ry="5" fill="${paws}"/><ellipse cx="63" cy="92" rx="9" ry="5" fill="${paws}"/>
  ${ears}<ellipse cx="50" cy="38" rx="28" ry="25" fill="${c}"/>${face}${front}`;
}

const ANIMAL_ART: Record<string, string> = {
  hund: sitting({
    c: '#c98b4e', belly: '#f6e2c4', paws: '#f6e2c4',
    behind: '<path d="M70 84 Q90 78 86 60" stroke="#c98b4e" stroke-width="8" fill="none" stroke-linecap="round"/>',
    ears: '',
    face: `<ellipse cx="50" cy="48" rx="15" ry="12" fill="#f6e2c4"/>${eyes(39, 61, 35)}<ellipse cx="50" cy="43" rx="5.5" ry="4" fill="#2a2230"/><path d="M46 53 h8 v5 a4 4 0 0 1 -8 0 z" fill="#ff7a85"/>${smile(50, 6)}`,
    front: '<path d="M27 20 C12 22 12 48 21 54 C30 54 31 34 34 22 Z M73 20 C88 22 88 48 79 54 C70 54 69 34 66 22 Z" fill="#8a5a2f"/>',
  }),
  katze: sitting({
    c: '#f2a65a', belly: '#fff0dc', paws: '#fff0dc',
    behind: '<path d="M70 86 Q94 84 86 62 Q82 52 90 46" stroke="#f2a65a" stroke-width="7" fill="none" stroke-linecap="round"/>',
    ears: '<path d="M25 32 L24 6 L45 18 Z M75 32 L76 6 L55 18 Z" fill="#f2a65a"/><path d="M29 24 L28 13 L38 19 Z M71 24 L72 13 L62 19 Z" fill="#ffb9b0"/>',
    face: `<path d="M50 13 v9 M42 14 l2 8 M58 14 l-2 8" stroke="#d07f32" stroke-width="3.4" stroke-linecap="round"/>${eyes(38, 62, 37, 4.6)}<path d="M46 45 h8 l-4 4.5 z" fill="#ff7a85"/>${smile(50)}<path d="M18 42 l12 2 M18 50 l12 -1 M82 42 l-12 2 M82 50 l-12 -1" stroke="#fff0dc" stroke-width="1.8" stroke-linecap="round"/>`,
  }),
  hase: sitting({
    c: '#d9c7b8', belly: '#fff7ef', paws: '#fff7ef',
    ears: '<path d="M34 22 C24 4 28 -4 34 -2 C42 0 46 10 45 20 Z M66 22 C76 4 72 -4 66 -2 C58 0 54 10 55 20 Z" fill="#d9c7b8"/><path d="M36 17 C31 6 33 2 35 3 C40 6 42 12 42 17 Z M64 17 C69 6 67 2 65 3 C60 6 58 12 58 17 Z" fill="#ffb9b0"/>',
    face: `${eyes(38, 62, 37, 4.6)}<ellipse cx="50" cy="45" rx="3.6" ry="2.6" fill="#ff7a85"/><path d="M46.5 51 h7 v6 h-7 z" fill="#fff"/>${smile(48)}${cheeks(31, 69, 47)}`,
  }),
  baer: sitting({
    c: '#9a6a45', belly: '#d9b48c',
    ears: '<circle cx="27" cy="19" r="10" fill="#9a6a45"/><circle cx="73" cy="19" r="10" fill="#9a6a45"/><circle cx="27" cy="19" r="5" fill="#d9b48c"/><circle cx="73" cy="19" r="5" fill="#d9b48c"/>',
    face: `<ellipse cx="50" cy="48" rx="13" ry="10" fill="#d9b48c"/>${eyes(39, 61, 35)}<ellipse cx="50" cy="43.5" rx="5" ry="3.6" fill="#2a2230"/>${smile(50)}`,
  }),
  fuchs: sitting({
    c: '#e8703a', belly: '#fff3e6', paws: '#5b3427',
    behind: '<path d="M66 90 C96 92 98 66 84 54 C82 68 72 72 66 80 Z" fill="#e8703a"/><path d="M84 54 C92 60 94 68 92 74 C86 72 82 66 84 54 Z" fill="#fff3e6"/>',
    ears: '<path d="M24 34 L22 4 L46 20 Z M76 34 L78 4 L54 20 Z" fill="#e8703a"/><path d="M27 20 L26 11 L36 18 Z M73 20 L74 11 L64 18 Z" fill="#5b3427"/>',
    face: `<path d="M23 42 C34 38 44 44 50 54 C56 44 66 38 77 42 C74 58 62 63 50 63 C38 63 26 58 23 42 Z" fill="#fff3e6"/>${eyes(38, 62, 36)}<ellipse cx="50" cy="51" rx="4.4" ry="3.4" fill="#2a2230"/>${smile(56, 4)}`,
  }),
  schwein: sitting({
    c: '#f7a8b4', belly: '#fcc9d0',
    behind: '<path d="M72 80 q10 -2 8 -8 q-4 -5 -6 0 q0 6 10 4" stroke="#f7a8b4" stroke-width="3.6" fill="none" stroke-linecap="round"/>',
    ears: '<path d="M24 28 C16 14 22 8 40 16 Z M76 28 C84 14 78 8 60 16 Z" fill="#ec8798"/>',
    face: `${eyes(37, 63, 35)}<ellipse cx="50" cy="46" rx="11" ry="8" fill="#ec8798"/><ellipse cx="46" cy="46" rx="2" ry="3" fill="#a34a5b"/><ellipse cx="54" cy="46" rx="2" ry="3" fill="#a34a5b"/><path d="M44 57 q6 4 12 0" stroke="#2a2230" stroke-width="2" fill="none" stroke-linecap="round"/>${cheeks(29, 71, 45)}`,
  }),
  kuh: sitting({
    c: '#fdf8f0', belly: '#fcd9cf', paws: '#5a4a48',
    ears: '<path d="M30 18 Q22 12 24 3 Q34 6 38 15 Z M70 18 Q78 12 76 3 Q66 6 62 15 Z" fill="#d9b48c"/><path d="M26 30 C10 24 8 36 24 40 Z M74 30 C90 24 92 36 76 40 Z" fill="#5a4a48"/>',
    face: `<path d="M56 14 C72 14 80 28 77 42 C66 46 54 34 56 14 Z" fill="#5a4a48"/><circle cx="62" cy="35" r="7" fill="#fdf8f0"/>${eyes(38, 62, 35)}<ellipse cx="50" cy="52" rx="19" ry="11.5" fill="#f9b8b0"/><ellipse cx="43" cy="50" rx="2.4" ry="3" fill="#b36a66"/><ellipse cx="57" cy="50" rx="2.4" ry="3" fill="#b36a66"/><path d="M44 57 q6 4 12 0" stroke="#7a3f3c" stroke-width="2" fill="none" stroke-linecap="round"/>`,
    front: '<path d="M30 70 q8 -4 9 4 q-1 9 -9 8 z M66 66 q-6 2 -4 9 q4 5 8 3 z" fill="#5a4a48"/>',
  }),
  schaf: `<path d="M34 80 v14 M44 82 v13 M58 82 v13 M68 80 v14" stroke="#4b4048" stroke-width="6" stroke-linecap="round"/>
    <g fill="#fffaf0"><circle cx="30" cy="66" r="14"/><circle cx="46" cy="58" r="16"/><circle cx="64" cy="58" r="15"/><circle cx="76" cy="68" r="13"/><circle cx="62" cy="76" r="14"/><circle cx="42" cy="77" r="14"/></g>
    <path d="M32 32 C18 28 16 40 28 42 Z M68 32 C82 28 84 40 72 42 Z" fill="#4b4048"/><ellipse cx="50" cy="40" rx="20" ry="22" fill="#5e525c"/>
    <g fill="#fffaf0"><circle cx="38" cy="21" r="9"/><circle cx="50" cy="16" r="10"/><circle cx="62" cy="21" r="9"/></g>
    <circle cx="42" cy="38" r="6" fill="#fff"/><circle cx="58" cy="38" r="6" fill="#fff"/>${eyes(43, 57, 39, 3.6)}<path d="M47 50 h6 l-3 3 z" fill="#ffb9b0"/><path d="M45 55 q5 4 10 0" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round"/>`,
  maus: sitting({
    c: '#a9adb8', belly: '#e8eaf0', paws: '#f4b6bd',
    behind: '<path d="M70 88 Q96 92 90 70 Q87 60 95 56" stroke="#f4b6bd" stroke-width="4" fill="none" stroke-linecap="round"/>',
    ears: '<circle cx="24" cy="20" r="16" fill="#a9adb8"/><circle cx="76" cy="20" r="16" fill="#a9adb8"/><circle cx="24" cy="20" r="10" fill="#f4b6bd"/><circle cx="76" cy="20" r="10" fill="#f4b6bd"/>',
    face: `${eyes(39, 61, 37, 4.4)}<circle cx="50" cy="47" r="4" fill="#ff7a85"/>${smile(53, 4)}<path d="M20 46 l13 2 M21 54 l12 -2 M80 46 l-13 2 M79 54 l-12 -2" stroke="#7c808c" stroke-width="1.6" stroke-linecap="round"/>`,
  }),
  frosch: `<path d="M20 92 C8 74 24 66 34 76 L66 76 C76 66 92 74 80 92 Q50 98 20 92 Z" fill="#55a83e"/><path d="M28 86 C24 60 34 52 50 52 C66 52 76 60 72 86 Q50 94 28 86 Z" fill="#74c955"/>
    <circle cx="31" cy="22" r="13" fill="#74c955"/><circle cx="69" cy="22" r="13" fill="#74c955"/><ellipse cx="50" cy="42" rx="33" ry="23" fill="#74c955"/><circle cx="31" cy="21" r="8.5" fill="#fff"/><circle cx="69" cy="21" r="8.5" fill="#fff"/>${eyes(32, 68, 22, 5)}
    <path d="M28 46 Q50 64 72 46" stroke="#2f6b22" stroke-width="3" fill="none" stroke-linecap="round"/>${cheeks(25, 75, 43)}<ellipse cx="50" cy="78" rx="14" ry="11" fill="#d8f2b8"/>
    <path d="M22 93 l-7 3 M24 94 l-1 4 M78 93 l7 3 M76 94 l1 4" stroke="#55a83e" stroke-width="4" stroke-linecap="round"/>`,
  ente: `<path d="M38 88 v8 l-7 2 M54 88 v8 l-7 2" stroke="#f08a2c" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 58 C22 62 30 60 40 56 C62 50 84 58 82 74 C80 90 56 94 40 91 C22 88 12 74 14 58 Z" fill="#ffd34d"/>
    <path d="M30 70 C42 62 60 66 62 78 C52 86 36 84 30 70 Z" fill="#f5b92e"/><circle cx="66" cy="36" r="22" fill="#ffd34d"/><path d="M60 15 q2 -9 10 -8 q-3 4 -2 8 z" fill="#ffd34d"/>
    <path d="M82 38 C92 34 100 38 98 42 C94 48 86 48 80 46 Z" fill="#f08a2c"/>${eyes(66, 76, 33, 4)}<ellipse cx="66" cy="44" rx="5" ry="3" fill="#ff9d6a" opacity=".7"/>`,
  eule: `<path d="M22 50 C20 82 34 94 50 94 C66 94 80 82 78 50 C76 20 24 20 22 50 Z" fill="#8f6a4e"/><path d="M24 34 L20 8 L42 20 Z M76 34 L80 8 L58 20 Z" fill="#8f6a4e"/><ellipse cx="50" cy="74" rx="18" ry="18" fill="#e9d2b0"/>
    <path d="M40 66 q4 4 8 0 M52 66 q4 4 8 0 M38 75 q4 4 8 0 M50 75 q4 4 8 0 M44 84 q4 4 8 0" stroke="#b08a62" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M23 52 C14 66 18 80 28 84 C32 70 30 60 23 52 Z M77 52 C86 66 82 80 72 84 C68 70 70 60 77 52 Z" fill="#73523b"/>
    <circle cx="37" cy="42" r="15" fill="#fff3dc"/><circle cx="63" cy="42" r="15" fill="#fff3dc"/>${eyes(38, 62, 42, 8)}<path d="M45 50 h10 l-5 9 z" fill="#f5a623"/><path d="M42 94 v4 M58 94 v4" stroke="#f5a623" stroke-width="5" stroke-linecap="round"/>`,
  esel: sitting({
    c: '#9b9298', belly: '#e9e3e1', paws: '#5a5056',
    behind: '<path d="M70 86 Q88 84 88 70" stroke="#9b9298" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M88 74 Q82 64 89 56 Q96 64 88 74 Z" fill="#5a5056"/>',
    ears: '<path d="M36 22 C20 12 12 -2 20 -4 C32 -4 44 8 46 18 Z M64 22 C80 12 88 -2 80 -4 C68 -4 56 8 54 18 Z" fill="#9b9298"/><path d="M36 16 C26 9 19 1 22 0 C30 1 38 9 41 15 Z M64 16 C74 9 81 1 78 0 C70 1 62 9 59 15 Z" fill="#f4c3c0"/>',
    face: `<ellipse cx="50" cy="51" rx="18" ry="13" fill="#e9e3e1"/>${eyes(37, 63, 34, 4.6)}<ellipse cx="43" cy="48" rx="2.2" ry="2.8" fill="#8a7f84"/><ellipse cx="57" cy="48" rx="2.2" ry="2.8" fill="#8a7f84"/><path d="M42 56 q8 6 16 0" stroke="#2a2230" stroke-width="2" fill="none" stroke-linecap="round"/>${cheeks(29, 71, 44)}`,
    front: '<path d="M41 16 Q40 4 46 8 Q48 0 52 7 Q59 3 58 15 Q55 25 50 23 Q44 25 41 16 Z" fill="#5a5056"/>',
  }),
  igel: `<path d="M50 14 l6 7 8 -4 2 9 9 0 -1 9 8 4 -4 8 7 6 -6 7 5 8 -8 4 1 9 -9 1 -2 8 H34 l-2 -8 -9 -1 1 -9 -8 -4 5 -8 -6 -7 7 -6 -4 -8 8 -4 -1 -9 9 0 2 -9 8 4 z" fill="#7a5638"/>
    <path d="M26 66 C24 46 36 38 50 38 C64 38 76 46 74 66 C72 86 62 92 50 92 C38 92 28 86 26 66 Z" fill="#f0d3ab"/>${eyes(40, 60, 58, 4.4)}<circle cx="50" cy="67" r="5" fill="#2a2230"/>${smile(75)}${cheeks(33, 67, 69)}<ellipse cx="38" cy="93" rx="8" ry="4.5" fill="#d9b081"/><ellipse cx="62" cy="93" rx="8" ry="4.5" fill="#d9b081"/>`,
  fisch: `<path d="M26 50 L6 30 Q12 50 6 70 Z" fill="#e8562f"/><path d="M50 24 Q62 10 70 28 Z M46 74 Q56 90 64 72 Z" fill="#e8562f"/><path d="M20 50 C32 24 72 18 92 50 C72 82 32 76 20 50 Z" fill="#ff8547"/><path d="M50 29 Q42 50 50 71 M62 27 Q53 50 62 73" stroke="#fff3e0" stroke-width="5" fill="none"/>
    <circle cx="76" cy="44" r="7" fill="#fff"/><circle cx="78" cy="44" r="4.4" fill="#2a2230"/><circle cx="79.500" cy="42.500" r="1.500" fill="#fff"/><path d="M80 58 q5 1 8 -3" stroke="#a33a1c" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
  biene: `<ellipse cx="40" cy="28" rx="14" ry="20" fill="#d6f0fa" transform="rotate(-24 40 28)"/><ellipse cx="60" cy="28" rx="14" ry="20" fill="#eaf8fd" transform="rotate(18 60 28)"/><path d="M8 60 l10 -5 v10 z" fill="#3a2f2a"/><ellipse cx="48" cy="60" rx="34" ry="25" fill="#ffcc33"/>
    <path d="M34 37.500 Q26 60 34 82.500 M50 35 Q43 60 50 85" stroke="#3a2f2a" stroke-width="8" fill="none"/><path d="M70 38 q2 -13 11 -13 M78 42 q6 -10 14 -7" stroke="#3a2f2a" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="81" cy="25" r="3" fill="#3a2f2a"/><circle cx="92" cy="35" r="3" fill="#3a2f2a"/>${eyes(66, 77, 55, 4)}<path d="M66 66 q6 5 11 0" stroke="#3a2f2a" stroke-width="2.200" fill="none" stroke-linecap="round"/>`,
  schnecke: `<path d="M10 88 C30 80 60 84 70 74 C78 64 70 48 78 40 C86 36 94 44 92 56 C90 78 80 92 60 93 H14 Q6 93 10 88 Z" fill="#f3c98b"/><path d="M80 42 l-5 -16 M87 42 l5 -15" stroke="#f3c98b" stroke-width="4" stroke-linecap="round"/><circle cx="75" cy="24" r="4.500" fill="#2a2230"/><circle cx="92" cy="25" r="4.500" fill="#2a2230"/>
    <circle cx="42" cy="58" r="28" fill="#c1588a"/><path d="M42 58 m0 -4 a5 5 0 0 1 6 6 a11 11 0 0 1 -19 -4 a16 16 0 0 1 29 -6 a21 21 0 0 1 -12 30" stroke="#f0a3c6" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M80 58 q4 4 8 0" stroke="#8a5a2f" stroke-width="2.400" fill="none" stroke-linecap="round"/>`,
};

export interface Named { id: string; name: string; gender: 'm' | 'f' | 'n'; /** Abweichender Akkusativ, etwa „Hasen“. */ acc?: string }
export interface Animal extends Named { call: string }

export const ANIMALS: Animal[] = [
  { id: 'kuh', name: 'Kuh', gender: 'f', call: 'Muuuh' },
  { id: 'hund', name: 'Hund', gender: 'm', call: 'Wau wau' },
  { id: 'katze', name: 'Katze', gender: 'f', call: 'Miau' },
  { id: 'esel', name: 'Esel', gender: 'm', call: 'I-ah, i-ah' },
  { id: 'schaf', name: 'Schaf', gender: 'n', call: 'Määäh' },
  { id: 'schwein', name: 'Schwein', gender: 'n', call: 'Oink oink' },
  { id: 'ente', name: 'Ente', gender: 'f', call: 'Quak quak' },
  { id: 'biene', name: 'Biene', gender: 'f', call: 'Summ summ' },
  { id: 'eule', name: 'Eule', gender: 'f', call: 'Schuhuu' },
  { id: 'maus', name: 'Maus', gender: 'f', call: 'Piep piep' },
  { id: 'hase', name: 'Hase', gender: 'm', acc: 'Hasen', call: '' },
  { id: 'baer', name: 'Bär', gender: 'm', acc: 'Bären', call: 'Brumm' },
  { id: 'fuchs', name: 'Fuchs', gender: 'm', call: '' },
  { id: 'frosch', name: 'Frosch', gender: 'm', call: 'Quaaak' },
  { id: 'igel', name: 'Igel', gender: 'm', call: '' },
  { id: 'fisch', name: 'Fisch', gender: 'm', call: '' },
  { id: 'schnecke', name: 'Schnecke', gender: 'f', call: '' },
];

export { ANIMAL_ART };
