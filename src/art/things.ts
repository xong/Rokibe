import { ANIMALS, ANIMAL_ART, type Named } from './animals';

/** Gegenstände im Feld 100 × 100. `var(--c)` macht manche davon umfärbbar. */
const L = 'stroke-linecap="round" stroke-linejoin="round" fill="none"';
const THING_ART: Record<string, string> = {
  apfel: '<path d="M50 30 C36 18 12 26 14 54 C16 78 34 92 50 86 C66 92 84 78 86 54 C88 26 64 18 50 30 Z" fill="#e5484d"/><path d="M50 32 Q48 18 54 10" stroke="#7a4a2a" stroke-width="5" '+L+'/><path d="M55 20 Q68 6 80 14 Q72 28 55 20 Z" fill="#6bbf4b"/><ellipse cx="30" cy="46" rx="6" ry="10" fill="#fff" opacity=".35" transform="rotate(18 30 46)"/>',
  ball: '<circle cx="50" cy="50" r="40" fill="var(--c,#e5484d)"/><path d="M50 10 Q24 50 50 90 Q76 50 50 10 Z" fill="#fff" opacity=".85"/><circle cx="50" cy="50" r="9" fill="var(--c,#e5484d)"/>',
  auto: '<path d="M8 66 V52 Q9 46 18 44 L28 26 Q30 22 36 22 H62 Q67 22 70 26 L80 44 Q92 46 92 54 V66 Q92 72 86 72 H14 Q8 72 8 66 Z" fill="var(--c,#3b8fe0)"/><path d="M35 30 H47 V44 H28 Z M53 30 H62 L70 44 H53 Z" fill="#dff3fb"/><circle cx="28" cy="73" r="11" fill="#33323a"/><circle cx="28" cy="73" r="4.500" fill="#cfd3da"/><circle cx="72" cy="73" r="11" fill="#33323a"/><circle cx="72" cy="73" r="4.500" fill="#cfd3da"/><circle cx="88" cy="55" r="3.600" fill="#ffe27a"/>',
  klotz: '<rect x="14" y="14" width="72" height="72" rx="10" fill="var(--c,#f5b92e)"/><rect x="24" y="24" width="52" height="52" rx="6" fill="#fff" opacity=".35"/><path d="M50 34 l4.700 10 11 1.400 -8 7.600 2 11 -9.700 -5.400 -9.700 5.400 2 -11 -8 -7.600 11 -1.400 z" fill="#fff"/>',
  buch: '<path d="M14 18 Q14 12 20 12 H80 Q86 12 86 18 V82 Q86 88 80 88 H20 Q14 88 14 82 Z" fill="var(--c,#7a5cc0)"/><path d="M22 12 V88" stroke="#000" stroke-opacity=".2" stroke-width="5"/><rect x="34" y="28" width="40" height="28" rx="4" fill="#fff" opacity=".9"/><circle cx="54" cy="42" r="8" fill="#f5b92e"/>',
  haus: '<rect x="20" y="44" width="60" height="46" rx="3" fill="#fbe3b5"/><path d="M8 48 L50 10 L92 48 Q92 52 88 52 H12 Q8 52 8 48 Z" fill="#d9533f"/><path d="M42 90 V66 Q42 58 50 58 Q58 58 58 66 V90 Z" fill="#8a5a2f"/><rect x="26" y="58" width="12" height="12" rx="2" fill="#8fd3ee"/><rect x="62" y="58" width="12" height="12" rx="2" fill="#8fd3ee"/><circle cx="54" cy="76" r="1.800" fill="#ffd34d"/>',
  baum: '<path d="M43 60 H57 L61 94 H39 Z" fill="#8a5a2f"/><g fill="#5fb04a"><circle cx="50" cy="28" r="22"/><circle cx="29" cy="46" r="19"/><circle cx="71" cy="46" r="19"/><circle cx="50" cy="50" r="20"/></g><g fill="#7fcb63"><circle cx="42" cy="24" r="8"/><circle cx="26" cy="42" r="6"/><circle cx="66" cy="40" r="7"/></g>',
  blume: '<path d="M50 54 V94 M50 80 Q34 78 32 66 M50 86 Q66 84 68 72" stroke="#4e9d3a" stroke-width="5" '+L+'/><g fill="var(--c,#ee6fa3)"><circle cx="50" cy="20" r="13"/><circle cx="69" cy="33" r="13"/><circle cx="62" cy="54" r="13"/><circle cx="38" cy="54" r="13"/><circle cx="31" cy="33" r="13"/></g><circle cx="50" cy="39" r="12" fill="#ffd34d"/>',
  sonne: '<g stroke="#ffb52e" stroke-width="7" stroke-linecap="round"><path d="M50 6 V15 M50 85 V94 M6 50 H15 M85 50 H94 M19 19 L25 25 M75 75 L81 81 M19 81 L25 75 M75 25 L81 19"/></g><circle cx="50" cy="50" r="29" fill="#ffd34d"/><circle cx="41" cy="46" r="3.600" fill="#5b3a12"/><circle cx="59" cy="46" r="3.600" fill="#5b3a12"/><path d="M40 56 Q50 66 60 56" stroke="#5b3a12" stroke-width="3" '+L+'/><g fill="#ff9d6a" opacity=".6"><circle cx="33" cy="55" r="5"/><circle cx="67" cy="55" r="5"/></g>',
  mond: '<path d="M64 10 A42 42 0 1 0 90 66 A34 34 0 0 1 64 10 Z" fill="#ffe08a"/><path d="M34 52 q5 5 10 0 M40 68 q6 5 12 1" stroke="#a5792a" stroke-width="3" '+L+'/>',
  stern: '<path d="M50 8 L62 36 L92 39 L69 59 L76 90 L50 73 L24 90 L31 59 L8 39 L38 36 Z" fill="var(--c,#ffcc33)" stroke="var(--c,#ffcc33)" stroke-width="6" stroke-linejoin="round"/>',
  wolke: '<path d="M26 76 a18 18 0 0 1 0 -36 a24 24 0 0 1 45 -6 a21 21 0 0 1 4 42 Z" fill="#fff"/>',
  karotte: '<path d="M50 32 Q38 6 28 14 M50 32 Q50 2 50 4 M50 32 Q62 6 72 14" stroke="#5fb04a" stroke-width="8" '+L+'/><path d="M32 34 Q50 24 68 34 Q66 70 50 96 Q34 70 32 34 Z" fill="#f58a3a"/><path d="M38 48 h10 M52 60 h9 M42 72 h8" stroke="#d96c1e" stroke-width="3" '+L+'/>',
  knochen: '<path d="M30 40 C14 42 10 24 24 22 C26 8 44 12 40 28 L72 60 C88 56 92 74 78 76 C76 92 58 88 60 72 Z" fill="#fff6e4" stroke="#e3d2b0" stroke-width="3"/>',
  kaese: '<path d="M8 58 L78 24 Q92 34 92 58 Z" fill="#ffdc6b"/><path d="M8 58 H92 V80 Q92 84 88 84 H12 Q8 84 8 80 Z" fill="#ffc93c"/><circle cx="30" cy="70" r="6" fill="#e5a51e"/><circle cx="56" cy="74" r="5" fill="#e5a51e"/><circle cx="76" cy="66" r="6" fill="#e5a51e"/><circle cx="66" cy="44" r="5" fill="#f0bd3a"/>',
  honig: '<rect x="20" y="30" width="60" height="58" rx="14" fill="#f5a623"/><rect x="16" y="16" width="68" height="16" rx="6" fill="#8a5a2f"/><path d="M20 40 Q30 52 38 42 Q46 60 56 44 Q66 56 80 40 V30 H20 Z" fill="#ffd34d"/><rect x="32" y="58" width="36" height="18" rx="5" fill="#fff3dc"/><circle cx="50" cy="67" r="5" fill="#f5a623"/>',
  gras: '<path d="M20 90 Q14 60 6 48 M32 90 Q30 50 24 30 M44 90 Q44 44 46 16 M56 90 Q58 46 66 26 M68 90 Q74 60 84 40 M78 90 Q86 72 94 62" stroke="#5fb04a" stroke-width="9" '+L+'/><path d="M10 92 H90" stroke="#4e9d3a" stroke-width="7" '+L+'/>',
  schuh: '<path d="M14 30 H46 Q50 48 70 52 Q90 56 90 72 V78 H14 Z" fill="var(--c,#d9533f)"/><rect x="10" y="74" width="82" height="12" rx="6" fill="#fff"/><path d="M46 42 l10 -5 M53 50 l9 -6" stroke="#fff" stroke-width="4" '+L+'/>',
  hut: '<path d="M26 66 Q26 22 50 22 Q74 22 74 66 Z" fill="var(--c,#7a5cc0)"/><ellipse cx="50" cy="68" rx="42" ry="12" fill="var(--c,#7a5cc0)"/><path d="M26 58 Q50 68 74 58 V66 Q50 76 26 66 Z" fill="#ffd34d"/>',
  tisch: '<rect x="18" y="46" width="9" height="44" rx="3" fill="#8a5a2f"/><rect x="73" y="46" width="9" height="44" rx="3" fill="#8a5a2f"/><rect x="6" y="36" width="88" height="14" rx="6" fill="#b87a45"/>',
  nase: '<circle cx="50" cy="50" r="44" fill="#ffd9b8"/><path d="M54 20 C54 40 34 54 34 66 C34 78 66 78 66 66 C66 60 62 58 60 56" stroke="#d98d5f" stroke-width="6" '+L+'/><circle cx="43" cy="69" r="3" fill="#b06a40"/><circle cx="57" cy="69" r="3" fill="#b06a40"/>',
  mund: '<circle cx="50" cy="50" r="44" fill="#ffd9b8"/><path d="M20 46 Q50 36 80 46 Q72 80 50 80 Q28 80 20 46 Z" fill="#b3344a"/><path d="M28 46 Q50 40 72 46 L69 54 H31 Z" fill="#fff"/><path d="M34 70 Q50 58 66 70 Q58 80 50 80 Q42 80 34 70 Z" fill="#ff7a85"/>',
  hose: '<path d="M24 14 H76 L82 88 H58 L50 44 L42 88 H18 Z" fill="var(--c,#3b6fb5)"/><path d="M24 14 H76 L77 24 H23 Z" fill="#000" opacity=".18"/>',
  dose: '<rect x="22" y="22" width="56" height="62" fill="#d9533f"/><ellipse cx="50" cy="84" rx="28" ry="8" fill="#b9bec7"/><ellipse cx="50" cy="22" rx="28" ry="9" fill="#dfe3e8"/><ellipse cx="50" cy="22" rx="20" ry="5.500" fill="#b9bec7"/><rect x="22" y="40" width="56" height="28" fill="#fff3dc"/><circle cx="50" cy="54" r="9" fill="#e5484d"/>',
  tonne: '<path d="M22 14 H78 Q90 50 78 88 H22 Q10 50 22 14 Z" fill="#b87a45"/><path d="M38 14 Q32 50 38 88 M62 14 Q68 50 62 88" stroke="#8a5a2f" stroke-width="3" fill="none"/><path d="M17 32 H83 M17 70 H83" stroke="#5e6470" stroke-width="7"/>',
  pilz: '<path d="M38 52 H62 Q60 76 66 90 H34 Q40 76 38 52 Z" fill="#fff3dc"/><path d="M8 54 Q12 14 50 14 Q88 14 92 54 Q50 64 8 54 Z" fill="#e5484d"/><g fill="#fff"><circle cx="34" cy="36" r="7"/><circle cx="58" cy="28" r="6"/><circle cx="72" cy="44" r="6"/><circle cx="50" cy="48" r="4.500"/></g>',
  schirm: '<path d="M50 10 V80 Q50 92 40 92 Q32 92 32 84" stroke="#8a5a2f" stroke-width="5" '+L+'/><path d="M6 52 Q10 14 50 14 Q90 14 94 52 Q84 42 72 52 Q61 42 50 52 Q39 42 28 52 Q16 42 6 52 Z" fill="var(--c,#3b8fe0)"/>',
  boot: '<path d="M48 8 V62" stroke="#8a5a2f" stroke-width="5"/><path d="M52 12 L86 56 H52 Z" fill="#fff"/><path d="M44 22 L18 56 H44 Z" fill="var(--c,#ffcc33)"/><path d="M8 64 H92 Q86 88 70 88 H30 Q14 88 8 64 Z" fill="#d9533f"/>',
  schluessel: '<circle cx="28" cy="50" r="20" fill="none" stroke="#f5b92e" stroke-width="11"/><path d="M48 50 H92 M78 50 V66 M90 50 V62" stroke="#f5b92e" stroke-width="10" '+L+'/>',
  schmetterling: '<g fill="var(--c,#a66fd6)"><ellipse cx="28" cy="34" rx="22" ry="20" transform="rotate(20 28 34)"/><ellipse cx="72" cy="34" rx="22" ry="20" transform="rotate(-20 72 34)"/><ellipse cx="33" cy="68" rx="16" ry="14"/><ellipse cx="67" cy="68" rx="16" ry="14"/></g><g fill="#ffd34d"><circle cx="27" cy="34" r="8"/><circle cx="73" cy="34" r="8"/><circle cx="34" cy="68" r="5"/><circle cx="66" cy="68" r="5"/></g><rect x="46" y="24" width="8" height="58" rx="4" fill="#4b3a42"/><path d="M50 26 Q42 14 36 14 M50 26 Q58 14 64 14" stroke="#4b3a42" stroke-width="3" '+L+'/>',
  blatt: '<path d="M14 86 Q10 30 86 14 Q92 78 30 80 Z" fill="var(--c,#e08a2c)"/><path d="M14 90 Q36 56 66 34" stroke="#000" stroke-opacity=".25" stroke-width="4" '+L+'/>',
  schneemann: '<circle cx="50" cy="70" r="26" fill="#fff"/><circle cx="50" cy="34" r="18" fill="#fff"/><path d="M34 20 H66 M40 20 V6 H60 V20" stroke="#33323a" stroke-width="5" fill="#33323a"/><circle cx="44" cy="32" r="2.800" fill="#33323a"/><circle cx="56" cy="32" r="2.800" fill="#33323a"/><path d="M50 37 l14 4 -14 2 z" fill="#f58a3a"/><path d="M34 48 Q50 56 66 48 V54 Q50 62 34 54 Z" fill="#e5484d"/><circle cx="50" cy="68" r="2.800" fill="#33323a"/><circle cx="50" cy="80" r="2.800" fill="#33323a"/>',
  eis: '<path d="M30 48 H70 L50 96 Z" fill="#e0a45c"/><path d="M36 50 L56 82 M64 50 L44 82" stroke="#b87a45" stroke-width="2.500"/><circle cx="50" cy="32" r="24" fill="#ffb3c7"/><path d="M27 40 Q34 56 42 46 Q50 58 58 46 Q66 56 73 40 Z" fill="#ffb3c7"/><circle cx="50" cy="8" r="6" fill="#e5484d"/>',
  tasse: '<path d="M70 38 Q92 36 90 54 Q88 70 68 68" stroke="#3b8fe0" stroke-width="8" fill="none"/><path d="M16 28 H74 V66 Q74 86 56 86 H34 Q16 86 16 66 Z" fill="#3b8fe0"/><path d="M34 20 q-6 -6 0 -12 M52 20 q-6 -6 0 -12" stroke="#b9c7d6" stroke-width="4" '+L+'/><circle cx="45" cy="56" r="9" fill="#fff"/>',
  teddy: '',
  kissen: '<path d="M16 22 Q50 32 84 22 Q76 50 84 78 Q50 68 16 78 Q24 50 16 22 Z" fill="#9db7ea"/><path d="M34 44 q6 6 12 0 M54 44 q6 6 12 0" stroke="#5f7cc0" stroke-width="3" '+L+'/>',
  tuer: '<rect x="22" y="8" width="56" height="84" rx="6" fill="#8a5a2f"/><rect x="28" y="14" width="44" height="78" rx="4" fill="#b87a45"/><circle cx="64" cy="54" r="4" fill="#ffd34d"/><rect x="36" y="22" width="28" height="18" rx="3" fill="#8fd3ee"/>',
  busch: '<g fill="#4e9d3a"><circle cx="24" cy="64" r="22"/><circle cx="50" cy="48" r="28"/><circle cx="76" cy="64" r="22"/><rect x="8" y="62" width="84" height="28" rx="14"/></g><g fill="#6bbf4b"><circle cx="42" cy="40" r="9"/><circle cx="68" cy="56" r="8"/><circle cx="24" cy="60" r="8"/></g>',
  kiste: '<rect x="8" y="34" width="84" height="54" rx="7" fill="var(--c,#b87a45)"/><rect x="4" y="26" width="92" height="16" rx="6" fill="var(--c,#b87a45)"/><rect x="4" y="26" width="92" height="16" rx="6" fill="#fff" opacity=".28"/><rect x="36" y="54" width="28" height="9" rx="4.500" fill="#000" opacity=".22"/>',
  stein: '<path d="M10 82 Q8 52 32 44 Q48 24 68 40 Q94 48 92 82 Q50 92 10 82 Z" fill="#9aa1ab"/><path d="M34 52 Q46 36 60 46" stroke="#c4cad2" stroke-width="5" '+L+'/>',
  zahn: '<path d="M18 30 C16 6 40 10 50 16 C60 10 84 6 82 30 C82 50 74 60 72 80 C70 94 60 92 58 76 C56 62 44 62 42 76 C40 92 30 94 28 80 C26 60 18 50 18 30 Z" fill="#fff" stroke="#cfe3ec" stroke-width="3"/><circle cx="40" cy="36" r="4" fill="#2a2230"/><circle cx="60" cy="36" r="4" fill="#2a2230"/><path d="M42 46 q8 7 16 0" stroke="#2a2230" stroke-width="3" '+L+'/>',
  buerste: '<rect x="6" y="50" width="88" height="13" rx="6.500" fill="#e5484d"/><path d="M12 50 V30 M20 50 V30 M28 50 V30 M36 50 V30" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M8 28 Q14 14 24 22 Q34 12 40 28 Z" fill="#8fe0d0"/>',
  toepfchen: '<path d="M18 46 H82 Q80 86 62 86 H38 Q20 86 18 46 Z" fill="#59b7a5"/><ellipse cx="50" cy="44" rx="38" ry="11" fill="#7dd0c0"/><ellipse cx="50" cy="44" rx="24" ry="6" fill="#2f8576"/><path d="M80 52 Q96 52 92 66 Q88 74 78 70" stroke="#59b7a5" stroke-width="7" fill="none"/>',
  schaufel: '<path d="M50 8 V52 M38 8 H62" stroke="#b87a45" stroke-width="8" '+L+'/><path d="M32 50 H68 V72 Q66 92 50 94 Q34 92 32 72 Z" fill="var(--c,#e5484d)"/>',
  rucksack: '<path d="M36 20 Q36 6 50 6 Q64 6 64 20" stroke="#a33a3e" stroke-width="7" fill="none"/><rect x="18" y="16" width="64" height="74" rx="18" fill="#e5484d"/><rect x="26" y="52" width="48" height="28" rx="8" fill="#c4373c"/><path d="M34 60 H66" stroke="#ffd34d" stroke-width="5" stroke-linecap="round"/>',
};
THING_ART.teddy = ANIMAL_ART.baer!.replaceAll('#9a6a45', '#d9a05c').replaceAll('#d9b48c', '#f6dcae') + '<path d="M50 66 L36 60 V74 Z M50 66 L64 60 V74 Z" fill="#e5484d"/><circle cx="50" cy="67" r="4" fill="#a33a3e"/>';

export const THINGS: Named[] = (
  [
    ['apfel', 'Apfel', 'm'], ['ball', 'Ball', 'm'], ['auto', 'Auto', 'n'], ['klotz', 'Bauklotz', 'm'], ['buch', 'Buch', 'n'],
    ['haus', 'Haus', 'n'], ['baum', 'Baum', 'm'], ['blume', 'Blume', 'f'], ['sonne', 'Sonne', 'f'], ['mond', 'Mond', 'm'],
    ['stern', 'Stern', 'm'], ['wolke', 'Wolke', 'f'], ['karotte', 'Karotte', 'f'], ['knochen', 'Knochen', 'm'], ['kaese', 'Käse', 'm'],
    ['honig', 'Honig', 'm'], ['gras', 'Gras', 'n'], ['schuh', 'Schuh', 'm'], ['hut', 'Hut', 'm'], ['tisch', 'Tisch', 'm'],
    ['nase', 'Nase', 'f'], ['mund', 'Mund', 'm'], ['hose', 'Hose', 'f'], ['dose', 'Dose', 'f'], ['tonne', 'Tonne', 'f'],
    ['pilz', 'Pilz', 'm'], ['schirm', 'Regenschirm', 'm'], ['boot', 'Boot', 'n'], ['schluessel', 'Schlüssel', 'm'],
    ['schmetterling', 'Schmetterling', 'm'], ['blatt', 'Blatt', 'n'], ['schneemann', 'Schneemann', 'm'], ['eis', 'Eis', 'n'],
    ['tasse', 'Tasse', 'f'], ['teddy', 'Teddy', 'm'], ['kissen', 'Kissen', 'n'], ['tuer', 'Tür', 'f'], ['busch', 'Busch', 'm'],
    ['kiste', 'Kiste', 'f'], ['stein', 'Stein', 'm'], ['zahn', 'Zahn', 'm'], ['buerste', 'Zahnbürste', 'f'],
    ['toepfchen', 'Töpfchen', 'n'], ['schaufel', 'Schaufel', 'f'], ['rucksack', 'Rucksack', 'm'],
  ] as const
).map(([id, name, gender]) => ({ id, name, gender }));

const ALL = new Map<string, Named>([...ANIMALS, ...THINGS].map((n) => [n.id, n]));

export function named(id: string): Named {
  const n = ALL.get(id);
  if (!n) throw new Error(`Unbekanntes Bild ${id}`);
  return n;
}

/** „der Ball“ */
export const nom = (id: string): string => `${{ m: 'der', f: 'die', n: 'das' }[named(id).gender]} ${named(id).name}`;
/** „den Ball“ */
export const acc = (id: string): string => `${{ m: 'den', f: 'die', n: 'das' }[named(id).gender]} ${named(id).acc ?? named(id).name}`;
export const cap = (s: string): string => s[0]!.toUpperCase() + s.slice(1);

/** Reines Bildmarkup für den Einsatz in größeren SVG-Szenen. */
export function artInner(id: string): string {
  const art = ANIMAL_ART[id] ?? THING_ART[id];
  if (!art) throw new Error(`Unbekanntes Bild ${id}`);
  return art;
}

/** Fertiges SVG. `color` färbt umfärbbare Dinge. */
export const art = (id: string, color?: string): string =>
  `<svg class="art" viewBox="0 -4 100 104" aria-hidden="true"${color ? ` style="--c:${color}"` : ''}>${artInner(id)}</svg>`;

export const COLORS = {
  rot: '#e5484d', blau: '#3b8fe0', gelb: '#f7c325', gruen: '#4fae3f', lila: '#8a63cf',
} as const;
