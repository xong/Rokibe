import type { Activity, Ctx } from '../core/activity';
import { artInner, acc, art, cap, COLORS, nom, TINTS, TINT_IDS, type Tint } from '../art/things';
import { picture, type BackgroundId } from '../art/scenes';
import { h, pick, rnd, sample, shuffle } from '../core/dom';
import { dragAndDrop } from '../core/drag';
import { ramp, variant } from '../core/steps';
import { NUMBERS } from './numbers';
import { choose, praise } from './simple';

export const SHAPES: Record<string, { name: string; svg: string; color: string }> = {
  kreis: { name: 'der Kreis', color: COLORS.rot, svg: '<circle cx="50" cy="50" r="42"/>' },
  quadrat: { name: 'das Quadrat', color: COLORS.blau, svg: '<rect x="11" y="11" width="78" height="78" rx="8"/>' },
  dreieck: { name: 'das Dreieck', color: COLORS.gelb, svg: '<path d="M50 10 L92 86 H8 Z" stroke-linejoin="round" stroke-width="8"/>' },
  stern: { name: 'der Stern', color: COLORS.lila, svg: '<path d="M50 8 L62 36 L92 39 L69 59 L76 90 L50 73 L24 90 L31 59 L8 39 L38 36 Z" stroke-linejoin="round" stroke-width="6"/>' },
  herz: { name: 'das Herz', color: '#ee6fa3', svg: '<path d="M50 88 C10 60 6 40 12 26 C20 8 42 10 50 28 C58 10 80 8 88 26 C94 40 90 60 50 88 Z"/>' },
  rechteck: { name: 'das Rechteck', color: COLORS.gruen, svg: '<rect x="4" y="26" width="92" height="48" rx="7"/>' },
  oval: { name: 'das Oval', color: '#f58a3a', svg: '<ellipse cx="50" cy="50" rx="46" ry="29"/>' },
  raute: { name: 'die Raute', color: '#3bb3b0', svg: '<path d="M50 6 L82 50 L50 94 L18 50 Z" stroke-linejoin="round" stroke-width="6"/>' },
  mond: { name: 'der Halbmond', color: '#e0a51e', svg: '<path d="M62 8 A44 44 0 1 0 62 92 A54 54 0 0 1 62 8 Z" stroke-linejoin="round" stroke-width="5"/>' },
  kreuz: { name: 'das Kreuz', color: '#d9533f', svg: '<path d="M36 10 H64 V36 H90 V64 H64 V90 H36 V64 H10 V36 H36 Z" stroke-linejoin="round" stroke-width="6"/>' },
  fuenfeck: { name: 'das Fünfeck', color: '#5f7cc0', svg: '<path d="M50 8 L92 40 L76 90 H24 L8 40 Z" stroke-linejoin="round" stroke-width="6"/>' },
  pfeil: { name: 'der Pfeil', color: '#7a4a2a', svg: '<path d="M50 8 L90 50 H66 V92 H34 V50 H10 Z" stroke-linejoin="round" stroke-width="6"/>' },
};
export const shape = (id: string, color = SHAPES[id]!.color): string =>
  `<svg class="art" viewBox="0 0 100 100" fill="${color}" stroke="${color}" stroke-width="0">${SHAPES[id]!.svg}</svg>`;
export const SHAPE_IDS = Object.keys(SHAPES);

type Sorted = { items: HTMLElement[]; targets: HTMLElement[]; onRight: (item: HTMLElement, target: HTMLElement, last: boolean) => string; visible?: number; done?: () => void };

/** Grundregel vieler Ziehspiele: Teil und Ziel tragen dieselbe `data-id`. Liefert `onRight` einen Text, spricht Kibi ihn. */
function sortGame(ctx: Ctx, { items, targets, onRight, visible, done = () => ctx.finish() }: Sorted): void {
  let left = items.length;
  const matches = (i: HTMLElement, t: HTMLElement) => i.dataset.id === t.dataset.id && !t.dataset.full;
  ctx.cleanup(dragAndDrop({
    items, targets, visible,
    goal: (i) => targets.find((t) => matches(i, t)),
    onDrop(item, target) {
      if (!matches(item, target)) return false;
      const last = --left === 0;
      const text = onRight(item, target, last);
      if (!last) {
        if (text) void ctx.say(text);
        return true;
      }
      void (text ? ctx.say(text) : ctx.wait(700)).then(() => ctx.alive && done());
      return true;
    },
  }));
}

/* ---------- Formen ---------- */

const SIZES = ['klein', 'mittel', 'groß', 'riesengroß'];
export const SHAPE_LINES = { name: (id: string) => `${cap(SHAPES[id]!.name)}!`, size: (i: number) => `${cap(SIZES[i]!)}!` };
export const SIZE_COUNT = SIZES.length;

const shapes: Activity = {
  id: 'formen', title: 'Formen einsortieren', category: 'spiele', pack: 'basis', steps: true,
  icon: `<svg viewBox="0 0 100 100"><g transform="scale(.52) translate(0 90)" fill="${COLORS.rot}">${SHAPES.kreis!.svg}</g><g transform="scale(.52) translate(92 90)" fill="${COLORS.blau}">${SHAPES.quadrat!.svg}</g><g transform="scale(.52) translate(46 0)" fill="${COLORS.gelb}" stroke="${COLORS.gelb}">${SHAPES.dreieck!.svg}</g></svg>`,
  start(ctx) {
    const { step } = ctx;
    // einfarbig: Die Farbe hilft nicht mehr. gedreht: Die Löcher stehen schief. groesse: gleiche Form, andere Größe.
    const mode = variant(step, 7, ['bunt', 'einfarbig', 'groesse', 'gedreht'] as const);
    if (mode === 'groesse') {
      const id = pick(SHAPE_IDS);
      const count = ramp(step, [3, 3, 4]);
      const which = count === 3 ? [0, 1, 2] : [0, 1, 2, 3];
      const scale = (i: number) => `--scale:${(i + 1.6) / (count + 0.6)}`;
      const holes = which.map((i) => h('div', { class: 'hole sized', 'data-id': i, style: scale(i), html: shape(id, '#d9b98d') }));
      const items = shuffle(which).map((i) => h('div', { class: 'piece sized', 'data-id': i, style: scale(i), html: shape(id) }));
      ctx.stage.append(h('div', { class: 'split' }, h('div', { class: 'row board' }, ...holes), h('div', { class: 'row tray' }, ...items)));
      void ctx.say('Klein, mittel oder groß? Schieb jede Form in ihr Loch!');
      return sortGame(ctx, { items, targets: holes, onRight: (item, hole, last) => {
        hole.innerHTML = shape(id);
        hole.classList.add('filled');
        return `${SHAPE_LINES.size(Number(item.dataset.id))}${last ? ' Geschafft!' : ''}`;
      } });
    }
    const known = SHAPE_IDS.slice(0, ramp(step, [4, 6, 8, 10, 12]));
    const ids = sample(known, ramp(step, [2, 3, 3, 4, 4, 5, 6, 6, 7, 8]));
    const plain = mode === 'bunt' ? undefined : pick(Object.values(COLORS));
    const holes = shuffle(ids).map((id) => h('div', { class: 'hole', 'data-id': id, style: mode === 'gedreht' ? `rotate:${pick([-35, -20, 20, 35])}deg` : undefined, html: shape(id, '#d9b98d') }));
    const items = shuffle(ids).map((id) => h('div', { class: 'piece', 'data-id': id, html: shape(id, plain) }));
    ctx.stage.append(h('div', { class: 'split' }, h('div', { class: 'row board' }, ...holes), h('div', { class: 'row tray' }, ...items)));
    void ctx.say('Schieb jede Form in ihr Loch!');
    sortGame(ctx, { items, targets: holes, onRight: (item, hole, last) => {
      hole.innerHTML = shape(item.dataset.id!, plain);
      hole.classList.add('filled');
      return `${SHAPE_LINES.name(item.dataset.id!)}${last ? ' Geschafft!' : ''}`;
    } });
  },
};

/* ---------- Tiere füttern ---------- */

export const FOOD: [animal: string, food: string][] = [
  ['hase', 'karotte'], ['hund', 'knochen'], ['maus', 'kaese'], ['baer', 'honig'], ['kuh', 'gras'], ['katze', 'fisch'], ['biene', 'blume'],
  ['schwein', 'apfel'], ['ente', 'brot'], ['schnecke', 'salat'], ['esel', 'heu'],
];
export const FOOD_LINES = {
  likes: (animal: string, food: string) => `${cap(nom(animal))} mag ${acc(food)}.`,
  full: (animal: string) => `${cap(nom(animal))} ist satt!`,
  count: (n: number) => `${cap(NUMBERS[n]!)}!`,
};

const feeding: Activity = {
  id: 'fuettern', title: 'Tiere füttern', category: 'spiele', pack: 'basis', steps: true,
  icon: `<svg viewBox="0 0 100 100"><g transform="scale(.8)">${artInner('hase')}</g><g transform="translate(56 50) scale(.48)">${artInner('karotte')}</g></svg>`,
  start(ctx) {
    const { step } = ctx;
    // Beim Mengenspiel zeigt jedes Tier, wie viele Stücke es möchte.
    const hungry = variant(step, 7, ['eins', 'menge'] as const) === 'menge';
    const pairs = sample(FOOD, hungry ? ramp(step, [2, 2, 3, 3, 4]) : ramp(step, [2, 3, 3, 4, 4, 5, 6]));
    const wish = pairs.map((_, i) => (hungry ? (i === 0 ? ramp(step, [2, 3, 3, 4]) : 1 + rnd(3)) : 1));
    const eaten = new Map<string, number>();
    const animals = shuffle(pairs.map(([a, f], i) => h('div', { class: 'eater', 'data-id': f, 'data-animal': a, 'data-wish': wish[i], html: art(a) },
      hungry ? h('div', { class: 'plate' }, ...Array.from({ length: wish[i]! }, () => h('span', { html: art(f) }))) : null)));
    const foods = shuffle(pairs.flatMap(([, f], i) => Array.from({ length: wish[i]! }, () => h('div', { class: 'piece', 'data-id': f, html: art(f) }))));
    ctx.stage.append(h('div', { class: 'col' }, h('div', { class: `row eaters${hungry ? ' plates' : ''}` }, ...animals), h('div', { class: 'row tray' }, ...foods)));
    void ctx.say(hungry ? 'Die Tiere haben großen Hunger. Gib jedem so viel, wie es möchte!' : 'Die Tiere haben Hunger. Schieb jedem sein Futter hin!');
    sortGame(ctx, { items: foods, targets: animals, visible: 6, onRight: (item, target, last) => {
      const food = item.dataset.id!;
      const animal = target.dataset.animal!;
      const n = (eaten.get(food) ?? 0) + 1;
      eaten.set(food, n);
      const full = n === Number(target.dataset.wish);
      if (full) {
        target.dataset.full = '1';
        target.classList.add('fed');
      }
      if (hungry) target.querySelectorAll('.plate span')[n - 1]!.classList.add('on');
      else target.append(h('span', { class: 'meal', html: art(food) }));
      const end = last ? ' Jetzt sind alle satt!' : '';
      return hungry ? `${FOOD_LINES.count(n)}${full ? ` ${FOOD_LINES.full(animal)}` : ''}${end}` : `Mmh, lecker! ${FOOD_LINES.likes(animal, food)}${end}`;
    } });
  },
};

/* ---------- Aufräumen ---------- */

const TOYS = ['auto', 'ball', 'klotz', 'buch', 'schaufel', 'schuh', 'hut'];
export const TIDY_LINES = { color: (t: Tint) => `In die ${TINTS[t]} Kiste!` };

const tidy: Activity = {
  id: 'aufraeumen', title: 'Aufräumen', category: 'spiele', pack: 'basis', icon: art('kiste', COLORS.blau), steps: true,
  start(ctx) {
    const { step } = ctx;
    const mode = variant(step, 5, step < 16 ? (['farbe', 'art'] as const) : (['farbe', 'art', 'beides'] as const));
    const boxCount = ramp(step, [2, 2, 3, 3, 4]);
    const count = Math.max(boxCount, ramp(step, [4, 5, 6, 8, 9, 10, 12, 14, 16]));
    // Eine Gruppe ist eine Farbe, eine Art oder beides, etwa „rot-auto“.
    const kinds = sample(TOYS, mode === 'beides' ? 2 : boxCount);
    const tints = sample(TINT_IDS, mode === 'beides' ? 2 : boxCount);
    const groups = mode === 'farbe' ? tints : mode === 'art' ? kinds : tints.flatMap((t) => kinds.map((k) => `${t}-${k}`));
    const items = shuffle(Array.from({ length: count }, (_, i) => {
      const group = groups[i % groups.length]!;
      const [tint, kind] = mode === 'beides' ? (group.split('-') as [Tint, string]) : mode === 'farbe' ? [group as Tint, pick(TOYS)] : [pick(TINT_IDS), group];
      return h('div', { class: 'piece small', 'data-id': group, html: art(kind!, COLORS[tint!]) });
    }));
    const boxes = groups.map((g) => {
      const [tint, kind] = mode === 'beides' ? (g.split('-') as [Tint, string]) : mode === 'farbe' ? [g as Tint, ''] : [undefined, g];
      return h('div', { class: 'box', 'data-id': g }, h('div', { class: 'inside' }), h('div', { html: art('kiste', tint && mode === 'farbe' ? COLORS[tint] : undefined) }),
        kind ? h('span', { class: 'label', html: art(kind, tint ? COLORS[tint] : '#9aa1ab') }) : null);
    });
    ctx.stage.append(h('div', { class: 'col' }, h('div', { class: 'row tray' }, ...items), h('div', { class: 'row boxes' }, ...boxes)));
    void ctx.say(mode === 'farbe' ? 'Räum auf! Schieb jede Farbe in ihre Kiste!' : mode === 'art' ? 'Räum auf! Schieb alles in die richtige Kiste!' : 'Schau genau! Farbe und Ding müssen passen.');
    sortGame(ctx, { items, targets: boxes, visible: 8, onRight: (item, box, last) => {
      const inside = box.querySelector('.inside')!;
      inside.append(h('span', { html: item.innerHTML }));
      if (inside.childElementCount > 4) inside.firstElementChild!.remove();
      if (last) return 'Alles aufgeräumt!';
      return mode === 'farbe' ? TIDY_LINES.color(box.dataset.id as Tint) : praise();
    } });
  },
};

/* ---------- Anziehen ---------- */

/** Kleidung liegt im selben Koordinatensystem wie das Kind (200 × 300), passt also immer genau. */
export const CLOTHES: Record<string, { name: string; svg: string; box: string; order: number }> = {
  gummistiefel: { name: 'die Gummistiefel', box: '50 215 100 80', order: 1, svg: '<path d="M68 224 H94 V280 Q94 290 84 290 H62 Q54 290 56 280 L68 270 Z M132 224 H106 V280 Q106 290 116 290 H138 Q146 290 144 280 L132 270 Z" fill="#f7c325"/><path d="M68 232 H94 M106 232 H132" stroke="#d99a1e" stroke-width="5"/>' },
  regenjacke: { name: 'die Regenjacke', box: '40 110 120 105', order: 3, svg: '<path d="M72 126 Q100 136 128 126 L156 184 L140 194 L130 172 V210 H70 V172 L60 194 L44 184 Z" fill="#f7c325"/><path d="M100 132 V210" stroke="#d99a1e" stroke-width="3"/><g fill="#fff"><circle cx="107" cy="152" r="3.500"/><circle cx="107" cy="172" r="3.500"/><circle cx="107" cy="192" r="3.500"/></g>' },
  regenhut: { name: 'der Regenhut', box: '40 8 120 65', order: 4, svg: '<path d="M62 52 Q62 14 100 14 Q138 14 138 52 Z" fill="#f7c325"/><path d="M46 60 Q100 38 154 60 Q150 68 100 60 Q50 68 46 60 Z" fill="#d99a1e"/>' },
  muetze: { name: 'die Mütze', box: '45 -2 110 65', order: 4, svg: '<circle cx="100" cy="12" r="11" fill="#fff"/><path d="M60 50 Q60 16 100 16 Q140 16 140 50 Z" fill="#e5484d"/><rect x="55" y="44" width="90" height="15" rx="7.500" fill="#fff"/>' },
  schal: { name: 'der Schal', box: '55 105 90 75', order: 4, svg: '<path d="M68 114 Q100 130 132 114 V128 Q100 144 68 128 Z M110 130 H128 L132 172 H112 Z" fill="#4fae3f"/><path d="M112 162 H131 M111 150 H130" stroke="#fff" stroke-width="4"/>' },
  winterjacke: { name: 'die Winterjacke', box: '35 108 130 110', order: 3, svg: '<path d="M70 126 Q100 136 130 126 L162 184 L144 198 L134 178 V214 H66 V178 L56 198 L38 184 Z" fill="#3b8fe0"/><path d="M66 158 H134 M66 186 H134" stroke="#2a6fb5" stroke-width="4"/><path d="M100 132 V214" stroke="#fff" stroke-width="4"/><circle cx="49" cy="196" r="10" fill="#e5484d"/><circle cx="151" cy="196" r="10" fill="#e5484d"/>' },
  winterstiefel: { name: 'die Winterstiefel', box: '50 215 100 80', order: 1, svg: '<path d="M68 230 H94 V280 Q94 290 84 290 H62 Q54 290 56 280 L68 270 Z M132 230 H106 V280 Q106 290 116 290 H138 Q146 290 144 280 L132 270 Z" fill="#8a5a2f"/><rect x="63" y="222" width="34" height="13" rx="6" fill="#fff"/><rect x="103" y="222" width="34" height="13" rx="6" fill="#fff"/>' },
  sonnenhut: { name: 'der Sonnenhut', box: '30 4 140 62', order: 4, svg: '<path d="M66 50 Q66 14 100 14 Q134 14 134 50 Z" fill="#ffe9a8"/><ellipse cx="100" cy="51" rx="64" ry="12" fill="#ffe9a8"/><path d="M66 42 Q100 52 134 42 V51 Q100 61 66 51 Z" fill="#ee6fa3"/>' },
  sonnenbrille: { name: 'die Sonnenbrille', box: '58 62 84 36', order: 5, svg: '<path d="M66 72 H94 V80 Q94 92 80 92 Q66 92 66 80 Z M106 72 H134 V80 Q134 92 120 92 Q106 92 106 80 Z" fill="#33323a"/><path d="M94 76 H106 M60 74 H66 M134 74 H140" stroke="#33323a" stroke-width="5"/>' },
  sandalen: { name: 'die Sandalen', box: '50 250 100 45', order: 1, svg: '<path d="M56 284 H96 V292 H56 Z M104 284 H144 V292 H104 Z" fill="#8a5a2f"/><path d="M60 284 Q74 268 92 284 M108 284 Q126 268 140 284" stroke="#e5484d" stroke-width="7" fill="none"/>' },
  schlafanzug: { name: 'der Schlafanzug', box: '35 108 130 178', order: 2, svg: '<path d="M70 126 Q100 138 130 126 L156 186 L138 196 L130 176 V214 L132 278 H106 L100 226 L94 278 H68 L70 214 V176 L62 196 L44 186 Z" fill="#8fb7ee"/><g fill="#ffe08a"><path d="M84 148 l3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1 z M116 176 l3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1 z M82 236 l2 5 5 1 -4 4 1 5 -4 -2 -4 2 1 -5 -4 -4 5 -1 z"/></g><path d="M100 134 V212" stroke="#5f8fd0" stroke-width="3"/>' },
  nachtmuetze: { name: 'die Schlafmütze', box: '40 -4 125 78', order: 4, svg: '<path d="M60 52 Q62 12 104 14 Q146 18 154 56 Q134 34 134 52 Z" fill="#8fb7ee"/><rect x="56" y="44" width="86" height="14" rx="7" fill="#fff"/><circle cx="154" cy="60" r="10" fill="#fff"/>' },
  hausschuhe: { name: 'die Hausschuhe', box: '46 262 108 36', order: 1, svg: '<path d="M54 292 Q52 270 74 270 Q96 272 96 292 Z M104 292 Q104 272 126 270 Q148 270 146 292 Z" fill="#ee8fb5"/><g fill="#fff"><circle cx="70" cy="276" r="6"/><circle cx="130" cy="276" r="6"/></g>' },
  badehose: { name: 'die Badehose', box: '62 184 76 56', order: 2, svg: '<path d="M70 192 H130 L134 234 H104 L100 216 L96 234 H66 Z" fill="#f58a3a"/><path d="M70 192 H130 V201 H70 Z" fill="#fff"/><g fill="#ffd34d"><circle cx="82" cy="214" r="4"/><circle cx="118" cy="214" r="4"/></g>' },
  schwimmfluegel: { name: 'die Schwimmflügel', box: '36 128 128 56', order: 4, svg: '<g fill="#f58a3a" stroke="#fff" stroke-width="3"><rect x="42" y="138" width="46" height="34" rx="14" transform="rotate(24 65 155)"/><rect x="112" y="138" width="46" height="34" rx="14" transform="rotate(-24 135 155)"/></g>' },
  taucherbrille: { name: 'die Taucherbrille', box: '50 58 100 42', order: 5, svg: '<path d="M58 78 H142" stroke="#33323a" stroke-width="7"/><path d="M68 64 H132 Q138 64 138 74 V84 Q138 96 122 96 Q108 96 100 86 Q92 96 78 96 Q62 96 62 84 V74 Q62 64 68 64 Z" fill="#3b8fe0"/><path d="M70 70 H96 V80 Q90 90 80 90 Q68 90 68 80 Z M104 70 H130 L132 80 Q132 90 120 90 Q110 90 104 80 Z" fill="#cfeefb"/>' },
  piratenhut: { name: 'der Piratenhut', box: '34 -8 132 76', order: 4, svg: '<path d="M42 52 Q56 8 100 -2 Q144 8 158 52 Q100 34 42 52 Z" fill="#33323a"/><path d="M42 52 Q100 34 158 52 Q100 46 42 60 Z" fill="#ffd34d"/><circle cx="100" cy="22" r="9" fill="#fff"/><circle cx="96.500" cy="21" r="2.200" fill="#33323a"/><circle cx="103.500" cy="21" r="2.200" fill="#33323a"/><path d="M86 34 L114 42 M114 34 L86 42" stroke="#fff" stroke-width="4" stroke-linecap="round"/>' },
  augenklappe: { name: 'die Augenklappe', box: '54 56 92 42', order: 5, svg: '<path d="M60 64 L142 74" stroke="#33323a" stroke-width="4"/><path d="M70 68 Q84 62 97 72 Q98 94 84 94 Q70 92 70 68 Z" fill="#33323a"/>' },
  ringelhemd: { name: 'das Ringelhemd', box: '40 112 120 100', order: 2, svg: '<path d="M72 126 Q100 137 128 126 L148 160 L134 170 L129 164 V206 H71 V164 L66 170 L52 160 Z" fill="#fff"/><path d="M64 142 H136 M71 160 H129 M71 178 H129 M71 196 H129" stroke="#e5484d" stroke-width="8"/>' },
  krone: { name: 'die Krone', box: '50 -4 100 62', order: 4, svg: '<path d="M60 52 L56 12 L78 30 L100 4 L122 30 L144 12 L140 52 Z" fill="#ffd34d" stroke="#e0a51e" stroke-width="3" stroke-linejoin="round"/><circle cx="100" cy="38" r="6" fill="#e5484d"/><circle cx="76" cy="42" r="4.500" fill="#3b8fe0"/><circle cx="124" cy="42" r="4.500" fill="#4fae3f"/>' },
  umhang: { name: 'der Umhang', box: '30 108 140 150', order: 3, svg: '<path d="M72 122 L42 250 Q58 256 70 246 L80 136 Z M128 122 L158 250 Q142 256 130 246 L120 136 Z" fill="#c4373c"/><path d="M68 116 Q100 134 132 116 L136 132 Q100 150 64 132 Z" fill="#fff"/><g fill="#33323a"><circle cx="82" cy="130" r="2.500"/><circle cx="100" cy="135" r="2.500"/><circle cx="118" cy="130" r="2.500"/></g><circle cx="100" cy="146" r="6" fill="#ffd34d"/>' },
  goldschuhe: { name: 'die goldenen Schuhe', box: '46 262 108 36', order: 1, svg: '<path d="M56 292 V276 H84 Q96 280 96 292 Z M144 292 V276 H116 Q104 280 104 292 Z" fill="#ffd34d" stroke="#e0a51e" stroke-width="3" stroke-linejoin="round"/>' },
  feuerwehrhelm: { name: 'der Feuerwehrhelm', box: '36 -4 128 70', order: 4, svg: '<path d="M62 50 Q62 8 100 8 Q138 8 138 50 Z" fill="#e5484d"/><path d="M44 58 Q100 40 156 58 Q152 66 100 60 Q48 66 44 58 Z" fill="#b3262c"/><path d="M96 0 H104 V44 H96 Z" fill="#ffd34d"/><path d="M88 24 H112 V38 Q100 50 88 38 Z" fill="#ffd34d"/>' },
  feuerwehrjacke: { name: 'die Feuerwehrjacke', box: '35 108 130 110', order: 3, svg: '<path d="M70 126 Q100 136 130 126 L160 184 L142 196 L133 176 V212 H67 V176 L58 196 L40 184 Z" fill="#2c4a73"/><path d="M67 160 H133 M67 190 H133 M49 172 L62 180 M151 172 L138 180" stroke="#ffe14d" stroke-width="8"/><path d="M100 132 V212" stroke="#cfd3da" stroke-width="3"/>' },
};
const CHILD = `<path d="M82 200 V282 M118 200 V282" stroke="#f3c39b" stroke-width="19" stroke-linecap="round"/><path d="M64 286 h30 M106 286 h30" stroke="#f3c39b" stroke-width="13" stroke-linecap="round"/><path d="M76 138 L54 186 M124 138 L146 186" stroke="#f3c39b" stroke-width="16" stroke-linecap="round"/><path d="M74 124 Q100 134 126 124 L142 152 L128 160 V200 H72 V160 L58 152 Z" fill="#8fd6c8"/><path d="M71 194 H129 V226 H103 L100 212 L97 226 H71 Z" fill="#5f7cc0"/><rect x="90" y="108" width="20" height="22" fill="#f3c39b"/><circle cx="100" cy="74" r="42" fill="#f3c39b"/><path d="M57 76 C52 26 88 22 104 26 C140 26 150 50 142 78 C136 62 126 56 118 48 C100 60 74 58 66 60 C62 64 60 70 57 76 Z" fill="#7a4a2a"/><circle cx="83" cy="80" r="5" fill="#2a2230"/><circle cx="117" cy="80" r="5" fill="#2a2230"/><path d="M88 95 Q100 106 112 95" stroke="#2a2230" stroke-width="3" fill="none" stroke-linecap="round"/><g fill="#ff9d8a" opacity=".6"><circle cx="72" cy="92" r="6"/><circle cx="128" cy="92" r="6"/></g>`;

interface Theme { text: string; bg: string; fall?: 'regen' | 'schnee'; deco?: string; wear: string[]; done: string }
export const THEMES: Theme[] = [
  { text: 'Es regnet!', bg: '#a9c1d4', fall: 'regen', wear: ['gummistiefel', 'regenjacke', 'regenhut'], done: 'Fertig, jetzt können wir raus!' },
  { text: 'Es schneit und ist kalt!', bg: '#cfe2f3', fall: 'schnee', wear: ['muetze', 'schal', 'winterjacke', 'winterstiefel'], done: 'Fertig, jetzt können wir raus!' },
  { text: 'Die Sonne scheint, es ist heiß!', bg: '#ffe7a3', deco: 'sonne', wear: ['sonnenhut', 'sonnenbrille', 'sandalen'], done: 'Fertig, jetzt können wir raus!' },
  { text: 'Es ist Schlafenszeit!', bg: '#8d9bd1', deco: 'mond', wear: ['schlafanzug', 'nachtmuetze', 'hausschuhe'], done: 'Gute Nacht und träum schön!' },
  { text: 'Wir gehen schwimmen!', bg: '#9fe0ee', deco: 'fisch', wear: ['badehose', 'schwimmfluegel', 'taucherbrille'], done: 'Platsch, ab ins Wasser!' },
  { text: 'Wir spielen Pirat!', bg: '#bfe3d0', deco: 'boot', wear: ['piratenhut', 'augenklappe', 'ringelhemd'], done: 'Ahoi, wir segeln los!' },
  { text: 'Heute sind wir im Schloss!', bg: '#e7d3f3', deco: 'stern', wear: ['krone', 'umhang', 'goldschuhe'], done: 'Wie königlich!' },
  { text: 'Tatütata, die Feuerwehr!', bg: '#f6cfc4', deco: 'auto', wear: ['feuerwehrhelm', 'feuerwehrjacke', 'gummistiefel'], done: 'Fertig, der Einsatz kann losgehen!' },
];
export const DRESS_LINES = {
  start: (t: Theme) => `${t.text} Was ziehen wir an? Schieb es auf das Kind!`,
  wrong: (id: string) => `${cap(CLOTHES[id]!.name)}? Das passt heute nicht.`,
  right: (id: string) => `${cap(CLOTHES[id]!.name)}!`,
};

const dressing: Activity = {
  id: 'anziehen', title: 'Anziehen', category: 'spiele', pack: 'entdecker', steps: true,
  icon: `<svg viewBox="28 -2 144 144">${CHILD}${CLOTHES.muetze!.svg}${CLOTHES.schal!.svg}</svg>`,
  start(ctx) {
    const { step } = ctx;
    const rounds = sample(THEMES.slice(0, ramp(step, [3, 5, 8, 8, 8, 8])), ramp(step, [1, 1, 2, 2, 3]));
    const next = (round: number): void => {
      const theme = rounds[round];
      if (!theme) return ctx.finish();
      const others = Object.keys(CLOTHES).filter((c) => !theme.wear.includes(c) && !(theme.wear.includes('gummistiefel') && c === 'winterstiefel'));
      const extras = sample(others, ramp(step, [0, 1, 2, 2, 3, 4, 5]));
      const doll = h('div', { class: 'doll', html: `<svg viewBox="28 -6 144 304">${CHILD}${Object.entries(CLOTHES).sort((a, b) => a[1].order - b[1].order).map(([id, c]) => `<g data-wear="${id}" style="display:none">${c.svg}</g>`).join('')}</svg>` });
      const items = shuffle([...theme.wear, ...extras]).map((id) =>
        h('div', { class: 'piece', 'data-id': id, html: `<svg class="art" viewBox="${CLOTHES[id]!.box}">${CLOTHES[id]!.svg}</svg>` }));
      const sky = h('div', { class: `weather ${theme.fall ?? ''}`, style: `background:${theme.bg}` },
        ...Array.from({ length: theme.fall ? 26 : 0 }, () => h('i', { style: `left:${rnd(100)}%;animation-delay:${-rnd(30) / 10}s` })),
        theme.deco ? h('span', { class: 'sun', html: art(theme.deco, theme.deco === 'auto' ? COLORS.rot : undefined) }) : null, doll);
      ctx.stage.replaceChildren(h('div', { class: 'split' }, sky, h('div', { class: 'row tray' }, ...items)));
      void ctx.say(DRESS_LINES.start(theme));
      let left = theme.wear.length;
      const stop = dragAndDrop({
        items, targets: [doll],
        goal: (i) => (theme.wear.includes(i.dataset.id!) ? doll : undefined),
        onDrop(item) {
          const id = item.dataset.id!;
          if (!theme.wear.includes(id)) {
            void ctx.say(DRESS_LINES.wrong(id));
            item.classList.add('unfit');
            return false;
          }
          doll.querySelector<SVGElement>(`[data-wear="${id}"]`)!.style.display = '';
          if (--left) void ctx.say(DRESS_LINES.right(id));
          else void ctx.say(`${DRESS_LINES.right(id)} ${theme.done}`).then(() => {
            stop();
            if (ctx.alive) next(round + 1);
          });
          return true;
        },
      });
      ctx.cleanup(stop);
    };
    next(0);
  },
};

/* ---------- Puzzle ---------- */

const MOTIFS: [BackgroundId, [string, number, number, number][]][] = [
  ['wiese', [['kuh', 210, 270, 270], ['schaf', 520, 300, 230], ['sonne', 420, 30, 170]]],
  ['fluss', [['ente', 230, 330, 240], ['boot', 520, 210, 270], ['fisch', 420, 470, 120]]],
  ['wald', [['baer', 220, 230, 300], ['fuchs', 540, 280, 250], ['pilz', 480, 480, 100]]],
  ['zimmer', [['teddy', 220, 250, 290], ['ball', 560, 400, 150], ['katze', 480, 220, 200]]],
  ['nacht', [['eule', 230, 200, 280], ['igel', 540, 320, 220]]],
  ['fluss', [['wal', 260, 300, 330], ['schmetterling', 600, 90, 150]]],
  ['wiese', [['esel', 200, 240, 290], ['hahn', 560, 300, 210], ['blume', 460, 440, 130]]],
  ['zimmer', [['hund', 210, 230, 300], ['knochen', 560, 430, 130], ['buch', 580, 230, 130]]],
  ['wald', [['hase', 230, 260, 270], ['tanne', 500, 120, 330], ['karotte', 420, 460, 110]]],
  ['nacht', [['kuh', 210, 250, 270], ['stern', 420, 60, 110], ['schaf', 540, 310, 220]]],
  ['hoehle', [['baer', 260, 230, 330], ['kissen', 560, 430, 150]]],
  ['fluss', [['frosch', 240, 340, 220], ['schlange', 540, 300, 240]]],
];

const puzzle: Activity = {
  id: 'puzzle', title: 'Puzzle', category: 'spiele', pack: 'basis', steps: true,
  icon: '<svg viewBox="0 0 100 100"><path d="M12 28 H36 C28 10 62 10 54 28 H78 V48 C96 40 96 74 78 66 V90 H12 Z" fill="#4fae3f"/><path d="M12 28 H36 C28 10 62 10 54 28 H78 V48 H12 Z" fill="#fff" opacity=".18"/></svg>',
  start(ctx) {
    const { step } = ctx;
    const [cols, rows] = ramp(step, [[2, 1], [2, 2], [3, 2], [3, 2], [4, 2], [3, 3], [4, 3], [4, 3], [4, 4], [5, 4]] as const);
    const [bg, parts] = pick(MOTIFS);
    const image = `url("data:image/svg+xml,${encodeURIComponent(picture(bg, parts))}")`;
    const style = (i: number) => {
      const x = i % cols;
      const y = Math.floor(i / cols);
      return `background-image:${image};background-size:${cols * 100}% ${rows * 100}%;background-position:${(x / Math.max(1, cols - 1)) * 100}% ${(y / Math.max(1, rows - 1)) * 100}%`;
    };
    const ids = Array.from({ length: cols * rows }, (_, i) => i);
    const slots = ids.map((i) => h('div', { class: 'slot', 'data-id': i, style: style(i) }));
    const items = shuffle(ids).map((i) => h('div', { class: 'jig', 'data-id': i, style: style(i) }));
    // Das blasse Vorbild wird mit den Leveln immer schwächer.
    const board = h('div', { class: 'puzzle', style: `--ghost:${ramp(step, [0.3, 0.26, 0.22, 0.18, 0.14, 0.1])}` }, ...slots);
    ctx.stage.append(h('div', { class: 'split', style: `--cols:${cols};--rows:${rows}` }, board, h('div', { class: 'row tray' }, ...items)));
    void ctx.say('Schieb die Teile an ihren Platz!');
    sortGame(ctx, { items, targets: slots, visible: 6, onRight: (_, slot, last) => {
      slot.classList.add('filled');
      if (!last) return '';
      board.classList.add('whole');
      return 'Das Bild ist fertig!';
    } });
  },
};

/* ---------- Schatten ---------- */

export const SHADOWS = [
  'kuh', 'hase', 'ente', 'fuchs', 'schnecke', 'auto', 'baum', 'haus', 'schirm', 'karotte', 'schluessel', 'boot', 'stern', 'fisch', 'maus',
  'esel', 'hahn', 'schlange', 'wal', 'tanne', 'kanne', 'tasse', 'pilz', 'schmetterling', 'zange', 'katze', 'eule', 'frosch', 'hund', 'schaf',
];
export const nameLine = (id: string): string => `${cap(nom(id))}!`;

const shadows: Activity = {
  id: 'schatten', title: 'Schattenraten', category: 'spiele', pack: 'entdecker', minLevel: 2, steps: true,
  icon: `<svg viewBox="0 0 100 100"><g transform="translate(18 0) scale(.88)" style="filter:brightness(0) opacity(.35)">${artInner('ente')}</g><g transform="translate(-4 8) scale(.88)">${artInner('ente')}</g></svg>`,
  start(ctx) {
    const { step } = ctx;
    const mode = variant(step, 6, ['zuordnen', 'raten', 'gedreht'] as const);
    if (mode === 'raten') {
      const rounds = sample(SHADOWS, ramp(step, [3, 3, 4, 5]));
      const next = (i: number): void => {
        const id = rounds[i];
        if (!id) return ctx.finish();
        const others = sample(SHADOWS.filter((s) => s !== id), ramp(step, [2, 2, 3, 4, 5]));
        const card = h('div', { class: 'card question shadow', html: art(id) });
        choose(ctx, [id, ...others].map((x) => ({ html: art(x), label: x, right: x === id })), 'Wer wirft diesen Schatten?', async () => {
          card.classList.remove('shadow');
          await ctx.say(nameLine(id));
          if (ctx.alive) next(i + 1);
        }, card);
      };
      return next(0);
    }
    const ids = sample(SHADOWS, ramp(step, [2, 3, 3, 4, 4, 5, 6]));
    const targets = shuffle(ids).map((id) => h('div', { class: 'eater shadow', 'data-id': id, style: mode === 'gedreht' ? `rotate:${pick([-90, -50, 50, 90, 180])}deg` : undefined, html: art(id) }));
    const items = shuffle(ids).map((id) => h('div', { class: 'piece', 'data-id': id, html: art(id) }));
    ctx.stage.append(h('div', { class: 'col' }, h('div', { class: 'row eaters' }, ...targets), h('div', { class: 'row tray' }, ...items)));
    void ctx.say('Schieb jedes Bild auf seinen Schatten!');
    sortGame(ctx, { items, targets, onRight: (item, target, last) => {
      target.classList.remove('shadow');
      target.style.rotate = '0deg';
      return `${nameLine(item.dataset.id!)}${last ? ' Alle gefunden!' : ''}`;
    } });
  },
};

export const dragGames = [shapes, feeding, tidy, dressing, puzzle, shadows];
