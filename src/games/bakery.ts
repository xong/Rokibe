import type { Activity, Ctx } from '../core/activity';
import { CAKE, CONE, COOKIES, FLAVOURS, PIZZA, scoop, SUNDAE } from '../art/food';
import { art, cap, COLORS } from '../art/things';
import { sfx } from '../core/audio';
import { aim, showMe } from '../core/coach';
import { animate, h, pick, rnd, sample, shuffle } from '../core/dom';
import { ramp, variant } from '../core/steps';
import { amount, bake, carry, CHECK, columns, decorate, feast, flyIn, grid, GUESTS, guestLine, orderCard, pickOne, rub, wishText, type Point, type Topping, type Wish } from './kit';
import { NUMBERS } from './numbers';

/** Wünsche werden mit den Leveln länger: mehr Zutaten, größere Mengen, mehr Ablenkung in der Schale. */
function makeWish(step: number, all: Topping[], sum: number): { wish: Wish; shown: Topping[] } {
  const kinds = sample(all, ramp(step, [1, 2, 2, 3, 3, 4]));
  const most = Math.max(2, Math.min(5, Math.floor(sum / kinds.length)));
  const wish = kinds.map((t): [string, number] => [t.id, 1 + rnd(most)]);
  if (wish.every(([, n]) => n === 1)) wish[0]![1] = 2;
  const others = sample(all.filter((t) => !kinds.includes(t)), ramp(step, [1, 2, 3, 4]));
  return { wish, shown: shuffle([...kinds, ...others]) };
}

/** Punkt auf einer runden Fläche mit Mittelpunkt 50/50. */
const inCircle = (radius: number) => (x: number, y: number): Point => {
  const d = Math.hypot(x - 50, y - 50);
  return d <= radius ? [x, y] : [50 + ((x - 50) * radius) / d, 50 + ((y - 50) * radius) / d];
};
const circleClip = (radius: number) => (g: CanvasRenderingContext2D, w: number, hgt: number) => {
  g.beginPath();
  g.arc(w / 2, hgt / 2, (radius / 100) * w, 0, 7);
};
const blob = (color: string) => (g: CanvasRenderingContext2D, x: number, y: number, r: number) => {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fill();
};
const dishOf = (cls: string, html: string) => h('div', { class: `dish ${cls}` }, h('div', { class: 'layer', html }));
/** Liegt der Finger auf diesem Ding? */
const touches = (el: Element, e: PointerEvent) => {
  const r = el.getBoundingClientRect();
  return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
};
const setup = (ctx: Ctx, dish: HTMLElement) => {
  const aside = h('div', { class: 'aside' });
  ctx.stage.replaceChildren(h('div', { class: 'split kitchen' }, dish, aside));
  return aside;
};

/* ---------- Pizza ---------- */

const ring = (id: string, n: number, r: number, from = -90, to = 270): { id: string; at: Point }[] => Array.from({ length: n }, (_, i) => {
  const a = ((from + ((to - from) * i) / (to - from === 360 ? n : n - 1)) * Math.PI) / 180;
  return { id, at: [50 + r * Math.cos(a), 50 + r * Math.sin(a)] };
});
const at = (id: string, ...points: Point[]) => points.map((p) => ({ id, at: p }));
/** Motive zum Nachlegen. */
export const PIZZA_PICTURES: { text: string; parts: { id: string; at: Point }[] }[] = [
  { text: 'Leg ein lustiges Gesicht!', parts: [...at('olive', [35, 38], [65, 38]), ...at('tomate', [50, 53]), ...ring('mais', 5, 27, 150, 30)] },
  { text: 'Leg eine Blume!', parts: [...at('tomate', [50, 50]), ...ring('salami', 6, 24)] },
  { text: 'Leg eine Sonne!', parts: [...at('salami', [50, 50]), ...ring('mais', 8, 18), ...ring('ananas', 6, 32)] },
  { text: 'Leg ein Herz!', parts: at('tomate', [50, 38], [33, 27], [67, 27], [21, 43], [79, 43], [32, 60], [68, 60], [50, 76]) },
  { text: 'Leg eine Katze!', parts: [...at('schinken', [30, 26], [70, 26]), ...at('olive', [38, 46], [62, 46]), ...at('tomate', [50, 60]), ...at('mais', [26, 62], [74, 62], [24, 72], [76, 72])] },
  { text: 'Leg eine Raupe!', parts: [...at('brokkoli', [22, 58], [38, 50], [54, 56]), ...at('tomate', [72, 48]), ...at('mais', [66, 32], [80, 32])] },
];
export const PIZZA_FREE = 'Beleg die Pizza, wie du magst!';

const PIZZA_SPOTS = grid(8, (x, y) => Math.hypot(x - 50, y - 50) < 34);
const DOUGH = '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="49" fill="#d99a4e"/><circle cx="50" cy="50" r="47.500" fill="#efc27e"/><circle cx="50" cy="50" r="41" fill="#f8ddaa"/></svg>';
const SAUCE = '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="#d9452f"/></svg>';
const strands = (n: number, reach: number) => Array.from({ length: n }, () => {
  const [a, d] = [Math.random() * 6.3, Math.sqrt(Math.random()) * reach];
  const [x, y, t] = [50 + d * Math.cos(a), 50 + d * Math.sin(a), Math.random() * 3.1];
  return `M${x.toFixed(1)} ${y.toFixed(1)} l${(7 * Math.cos(t)).toFixed(1)} ${(7 * Math.sin(t)).toFixed(1)}`;
}).join('');
const cheeseLayer = () => `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="38" fill="#ffd862" opacity=".72"/><path d="${strands(120, 34)}" stroke="#ffe99c" stroke-width="1.800" stroke-linecap="round"/></svg>`;

const pizza: Activity = {
  id: 'pizza', title: 'Pizza backen', category: 'rollen', pack: 'backstube', steps: true,
  icon: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#e0a45c"/><circle cx="50" cy="50" r="39" fill="#ffd862"/>${[['tomate', 22, 24], ['salami', 54, 18], ['olive', 46, 46], ['basilikum', 20, 54], ['pilz', 56, 56]].map(([id, x, y]) => `<svg x="${x}" y="${y}" width="24" height="24">${PIZZA.find((t) => t.id === id)!.svg}</svg>`).join('')}</svg>`,
  start: (ctx) => void (async () => {
    const { step } = ctx;
    const guest = pick(GUESTS);
    const mode = variant(step, 3, ['frei', 'wunsch', 'bild'] as const);
    const dish = dishOf('pizza', DOUGH);
    const aside = setup(ctx, dish);
    const { wish, shown } = makeWish(step, PIZZA, ramp(step, [3, 5, 7, 9, 11, 13]));
    const order = mode === 'wunsch' ? orderCard(guest, wish, PIZZA) : undefined;
    aside.append(order ?? h('div', { class: 'diner small', html: art(guest) }));
    const cells = grid(17, (x, y) => Math.hypot(x - 50, y - 50) < 36);

    void ctx.say(`${guestLine(guest, 'eine Pizza')} Streich zuerst die Soße auf den Teig!`);
    (await rub(ctx, dish, { cells, dab: blob('#d9452f'), clip: circleClip(40) })).remove();
    dish.append(h('div', { class: 'layer', html: SAUCE }));
    void ctx.say('Jetzt kommt der Käse darauf!');
    const cheese = await rub(ctx, dish, { cells, clip: circleClip(39), dab(g, x, y, r) {
      g.lineWidth = 9;
      g.lineCap = 'round';
      for (let i = 0; i < 9; i++) {
        const [a, d, t] = [Math.random() * 6.3, Math.random() * r, Math.random() * 3.1];
        g.strokeStyle = i % 2 ? '#ffd862' : '#ffe99c';
        g.beginPath();
        g.moveTo(x + d * Math.cos(a), y + d * Math.sin(a));
        g.lineTo(x + d * Math.cos(a) + 32 * Math.cos(t), y + d * Math.sin(a) + 32 * Math.sin(t));
        g.stroke();
      }
    } });
    cheese.remove();
    dish.append(h('div', { class: 'layer', html: cheeseLayer() }));
    if (!ctx.alive) return;

    if (mode === 'bild') {
      const picture = PIZZA_PICTURES[Math.floor(step / 3) % PIZZA_PICTURES.length]!;
      const ids = [...new Set(picture.parts.map((p) => p.id))];
      const extra = sample(PIZZA.filter((t) => !ids.includes(t.id)), ramp(step, [0, 1, 2, 3]));
      await decorate(ctx, { dish, aside, inside: inCircle(35), spots: PIZZA_SPOTS, guides: picture.parts, wish: ids.map((id) => [id, picture.parts.filter((p) => p.id === id).length]),
        toppings: shuffle([...ids.map((id) => PIZZA.find((t) => t.id === id)!), ...extra]), text: picture.text });
    } else if (mode === 'wunsch') await decorate(ctx, { dish, aside, inside: inCircle(35), spots: PIZZA_SPOTS, wish, order, toppings: shown, text: wishText(wish, PIZZA) });
    else await decorate(ctx, { dish, aside, inside: inCircle(35), spots: PIZZA_SPOTS, toppings: sample(PIZZA, 8), text: PIZZA_FREE });
    if (!ctx.alive) return;
    await bake(ctx, dish);
    if (ctx.alive) await feast(ctx, guest, dish, 6, (n) => dish.style.setProperty('--eaten', String(n)));
  })(),
};

/* ---------- Torte ---------- */

type Tier = [x: number, y: number, w: number, h: number];
const TIERS: Record<number, Tier[]> = {
  1: [[12, 48, 76, 40]], 2: [[8, 58, 84, 30], [24, 32, 52, 27]], 3: [[6, 66, 88, 23], [18, 45, 64, 22], [32, 25, 36, 21]],
};
/** Tortencremes: Farbe und Schatten. */
const CREAMS = [['#fff6e6', '#ead9bd', 'Vanille'], ['#f7a1b5', '#e27f98', 'Erdbeere'], ['#8a5a3c', '#6b4226', 'Schokolade'], ['#a5e5d6', '#7cc9b8', 'Minze'], ['#b9b4ec', '#928bd4', 'Blaubeere'], ['#fff27a', '#e8d64c', 'Zitrone']] as const;
const plate = '<ellipse cx="50" cy="90" rx="49" ry="7" fill="#fff"/><ellipse cx="50" cy="89" rx="42" ry="4.500" fill="#dfeaf0"/>';
const sponge = (tiers: Tier[]) => `<svg viewBox="0 0 100 100">${plate}${tiers.map(([x, y, w, hgt]) => `<rect x="${x}" y="${y}" width="${w}" height="${hgt}" rx="4" fill="#e3b063"/><rect x="${x}" y="${y + hgt * 0.42}" width="${w}" height="${hgt * 0.16}" fill="#fff3d6"/><path d="M${x} ${y + 4} Q${x} ${y} ${x + 4} ${y} H${x + w - 4} Q${x + w} ${y} ${x + w} ${y + 4} Z" fill="#c98b4e"/>`).join('')}</svg>`;
const frosting = (tiers: Tier[], [color, shade]: readonly [string, string, ...unknown[]]) => `<svg viewBox="0 0 100 100">${tiers.map(([x, y, w, hgt]) => {
  const waves = Math.round(w / 9);
  const s = w / waves;
  return `<rect x="${x}" y="${y}" width="${w}" height="${hgt}" rx="4" fill="${color}"/><path d="M${x} ${y + 3} V${y + 7} ${Array.from({ length: waves }, () => `q${s / 2} ${hgt * 0.22} ${s} 0`).join(' ')} V${y + 3} Q${x + w} ${y} ${x + w - 4} ${y} H${x + 4} Q${x} ${y} ${x} ${y + 3} Z" fill="${shade}" opacity=".55"/>`;
}).join('')}</svg>`;
const candle = (color: string) => `<svg class="art" viewBox="0 0 30 100"><rect x="9" y="34" width="12" height="66" rx="3" fill="${color}"/><path d="M9 52 l12 -8 M9 70 l12 -8 M9 88 l12 -8" stroke="#fff" stroke-width="4"/><path class="flame" d="M15 2 Q27 20 15 33 Q3 20 15 2 Z" fill="#ffb52e"/><path class="flame" d="M15 14 Q21 24 15 32 Q9 24 15 14 Z" fill="#fff3a8"/></svg>`;
export const CAKE_LINES = {
  cream: (name: string) => `Welche Creme? ${name}!`,
  age: (guest: string, n: number) => `${cap(guest)} wird ${n === 1 ? 'eins' : NUMBERS[n]}!`,
  candles: (n: number) => `${n === 1 ? 'Eine Kerze' : `${cap(NUMBERS[n]!)} Kerzen`}!`,
};
export const CREAM_NAMES = CREAMS.map((c) => c[2]);

const torte: Activity = {
  id: 'torte', title: 'Torten verzieren', category: 'rollen', pack: 'backstube', steps: true,
  icon: `<svg viewBox="0 0 100 100">${sponge(TIERS[2]!)}${frosting(TIERS[2]!, CREAMS[1])}<svg x="42" y="16" width="18" height="18">${CAKE[1]!.svg}</svg><svg x="18" y="64" width="16" height="16">${CAKE[6]!.svg}</svg><svg x="42" y="64" width="16" height="16">${CAKE[7]!.svg}</svg><svg x="66" y="64" width="16" height="16">${CAKE[6]!.svg}</svg></svg>`,
  start: (ctx) => void (async () => {
    const { step } = ctx;
    const guest = pick(GUESTS);
    const mode = variant(step, 3, ['frei', 'geburtstag', 'wunsch'] as const);
    const tiers = TIERS[ramp(step, [1, 2, 2, 3])]!;
    const dish = dishOf('torte', sponge(tiers));
    const aside = setup(ctx, dish);
    const inTier = (x: number, y: number, edge = 0) => tiers.some(([tx, ty, w, hgt]) => x > tx + edge && x < tx + w - edge && y > ty + edge && y < ty + hgt - edge);

    // Creme wählen. Beim Wunsch muss es die richtige Sorte sein.
    const choice = sample(CREAMS, ramp(step, [3, 4, 5, 6]));
    const wanted = mode === 'wunsch' ? 0 : undefined;
    const cards = shuffle(choice);
    void ctx.say(`${guestLine(guest, 'eine Torte')} ${wanted === undefined ? 'Such eine Creme aus!' : CAKE_LINES.cream(choice[0]![2])}`);
    const cream = cards[await pickOne(aside, cards.map(([color, shade, label]) => ({ label, html: `<svg class="art" viewBox="0 0 100 100"><path d="M12 48 H88 Q84 90 50 90 Q16 90 12 48 Z" fill="#fff"/><path d="M10 48 Q14 26 32 32 Q40 8 58 26 Q80 16 90 48 Q50 60 10 48 Z" fill="${color}"/><path d="M26 44 Q40 36 48 44 T74 40" stroke="${shade}" stroke-width="5" fill="none" stroke-linecap="round"/></svg>` })), wanted === undefined ? undefined : cards.indexOf(choice[0]!))]!;
    if (!ctx.alive) return;
    void ctx.say('Streich die Torte rundherum ein!');
    (await rub(ctx, dish, { cells: grid(15, (x, y) => inTier(x, y)), radius: 13, dab: blob(cream[0]), clip(g, w, hgt) {
      g.beginPath();
      for (const [x, y, tw, th] of tiers) g.roundRect((x / 100) * w, (y / 100) * hgt, (tw / 100) * w, (th / 100) * hgt, 16);
    } })).remove();
    dish.append(h('div', { class: 'layer', html: frosting(tiers, cream) }));
    if (!ctx.alive) return;

    /** Nächster Punkt auf einer Tortenschicht, mit etwas Abstand zum Rand. */
    const inside = (x: number, y: number): Point => tiers.map(([tx, ty, w, hgt]): Point => [Math.min(tx + w - 6, Math.max(tx + 6, x)), Math.min(ty + hgt - 6, Math.max(ty + 1, y))])
      .sort((a, b) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y))[0]!;
    const spots = grid(7, (x, y) => inTier(x, y, 6));
    if (mode === 'wunsch') {
      const { wish, shown } = makeWish(step, CAKE, ramp(step, [3, 5, 7, 9, 11, 13]));
      await decorate(ctx, { dish, aside, inside, spots, wish, order: orderCard(guest, wish, CAKE), toppings: shown, text: wishText(wish, CAKE) });
    } else await decorate(ctx, { dish, aside, inside, spots, toppings: sample(CAKE, 8), text: 'Verzier die Torte, wie du magst!' });
    if (!ctx.alive) return;

    if (mode === 'geburtstag') {
      const age = Math.min(9, 1 + rnd(ramp(step, [3, 4, 5, 6, 8])) + (step > 12 ? 1 : 0));
      await candles(ctx, dish, aside, tiers[tiers.length - 1]!, guest, age);
      if (!ctx.alive) return;
    }
    await feast(ctx, guest, dish, 5, (n) => dish.style.setProperty('--eaten', String(n)));
  })(),
};

/** Kerzen aufstecken, zählen, singen lassen und auspusten. */
async function candles(ctx: Ctx, dish: HTMLElement, aside: HTMLElement, [x, y, w]: Tier, guest: string, age: number): Promise<void> {
  aside.replaceChildren(h('div', { class: 'order' }, h('span', { class: 'guest', html: art(guest) }), h('b', { class: 'number', text: String(age) })));
  const field = h('button', { class: 'tapfield', 'aria-label': 'Kerze aufstecken', 'data-next': true });
  const row = h('div', { class: 'candles', style: `left:${x}%;width:${w}%;bottom:${100 - y - 1}%` });
  dish.append(row, field);
  const colors = Object.values(COLORS);
  void ctx.say(`${CAKE_LINES.age(guestName(guest), age)} Steck so viele Kerzen auf die Torte!`);
  await new Promise<void>((resolve) => field.addEventListener('pointerdown', () => {
    if (row.childElementCount >= age) return;
    row.append(h('span', { class: 'candle landing', html: candle(colors[row.childElementCount % colors.length]!) }));
    sfx.pop();
    const n = row.childElementCount;
    void ctx.say(n === age ? CAKE_LINES.candles(n) : `${cap(NUMBERS[n]!)}!`).then(() => n === age && resolve());
  }));
  if (!ctx.alive) return;
  row.classList.add('lit');
  void ctx.say('Die Kerzen brennen. Tippe sie an und puste sie aus!');
  // Kerzen sind schmal: Ein Tipp irgendwo auf die Torte pustet die nächstgelegene aus.
  await new Promise<void>((resolve) => field.addEventListener('pointerdown', (e) => {
    const middle = (c: Element) => c.getBoundingClientRect().left + c.getBoundingClientRect().width / 2;
    const burning = [...row.children].filter((c) => !c.classList.contains('out'));
    if (!burning.length) return;
    burning.reduce((a, b) => (Math.abs(middle(b) - e.clientX) < Math.abs(middle(a) - e.clientX) ? b : a)).classList.add('out');
    sfx.wind();
    if (burning.length === 1) void ctx.say('Alle Kerzen sind aus! Herzlichen Glückwunsch!').then(() => resolve());
  }));
  field.remove();
  row.remove();
}
const guestName = (id: string) => guestLine(id, '').split(' möchte')[0]!;

/* ---------- Plätzchen ---------- */

const BOARD = '<svg viewBox="0 0 100 100"><rect x="1" y="1" width="98" height="98" rx="8" fill="#c98b4e"/><rect x="4" y="4" width="92" height="92" rx="6" fill="#dba56a"/><path d="M8 26 H92 M8 52 H92 M8 78 H92" stroke="#c98b4e" stroke-width="1"/></svg>';
const SHEET = '<svg viewBox="0 0 100 100"><rect x="1" y="1" width="98" height="98" rx="7" fill="#6d7f8a"/><rect x="5" y="5" width="90" height="90" rx="5" fill="#93a5b0"/></svg>';
const FLAT = '<svg viewBox="0 0 100 100"><path d="M12 16 Q50 2 86 12 Q98 50 88 86 Q50 98 12 88 Q2 50 12 16 Z" fill="#f3dcae"/></svg>';
const ICINGS = ['#ffffff', '#f7a1b5', '#7fdcf0', '#ffe14d', '#a6e08c', '#8a5a3c', '#b9b4ec', '#e5484d'];

const cookies: Activity = {
  id: 'plaetzchen', title: 'Plätzchen backen', category: 'rollen', pack: 'backstube', steps: true,
  icon: `<svg viewBox="0 0 100 100"><g style="--ice:#f7a1b5"><svg x="2" y="4" width="56" height="56">${COOKIES[0]!.svg}</svg></g><g style="--ice:#7fdcf0"><svg x="46" y="22" width="52" height="52">${COOKIES[1]!.svg}</svg></g><g style="--ice:#a6e08c"><svg x="10" y="50" width="48" height="48">${COOKIES[4]!.svg}</svg></g></svg>`,
  start: (ctx) => void (async () => {
    const { step } = ctx;
    const guest = pick(GUESTS);
    const mode = variant(step, 3, ['frei', 'wunsch'] as const);
    const dish = dishOf('cookies', BOARD);
    const aside = setup(ctx, dish);
    aside.append(h('div', { class: 'diner small', html: art(guest) }));
    void ctx.say(`${guestLine(guest, 'Plätzchen')} Roll zuerst den Teig aus!`);
    (await rub(ctx, dish, { cells: grid(20, () => true), radius: 15, dab: blob('#f3dcae'), clip(g, w, hgt) {
      g.beginPath();
      g.roundRect(w * 0.05, hgt * 0.05, w * 0.9, hgt * 0.9, 50);
    } })).remove();
    const dough = h('div', { class: 'layer', html: FLAT });
    dish.append(dough);
    if (!ctx.alive) return;

    const slots = shuffle(grid(27, (x, y) => x < 90 && y < 90).map(([x, y]): Point => [x + 9, y + 9]));
    // Jedes Plätzchen bekommt einen eigenen Platz in der Nähe des Fingers, damit sich nichts überlappt.
    const inside = (x: number, y: number): Point => {
      const best = slots.map((s, i) => [Math.hypot(s[0] - x, s[1] - y), i] as const).sort((a, b) => a[0] - b[0])[0];
      return best ? slots.splice(best[1], 1)[0]! : [x, y];
    };
    const { wish, shown } = makeWish(step, COOKIES, ramp(step, [3, 5, 6, 8, 9]));
    const fitting = limit(wish, 9);
    if (mode === 'wunsch') await decorate(ctx, { dish, aside, inside, spots: [...slots], wish: fitting, order: orderCard(guest, fitting, COOKIES), toppings: shown, text: `Stich die Plätzchen aus! ${wishText(fitting, COOKIES)}` });
    else await decorate(ctx, { dish, aside, inside, spots: [...slots], toppings: sample(COOKIES, 6), text: 'Stich die Plätzchen aus!', min: 4, max: 9 });
    if (!ctx.alive) return;
    dough.remove();
    dish.firstElementChild!.innerHTML = SHEET;
    await bake(ctx, dish);
    if (!ctx.alive) return;

    // Zuckerguss: Farbe wählen, Plätzchen antippen.
    const side = setup(ctx, dish);
    let color = pick(ICINGS);
    const baked = [...dish.querySelectorAll<HTMLElement>('.bit')];
    const pots = sample(ICINGS, 6);
    if (!pots.includes(color)) color = pots[0]!;
    side.append(h('div', { class: 'toppings', style: '--k:3' }, ...pots.map((c) => {
      const b = h('button', { class: `topping pot${c === color ? ' on' : ''}`, 'aria-label': 'Zuckerguss', html: `<svg class="art" viewBox="0 0 100 100"><path d="M8 40 H92 Q88 92 50 92 Q12 92 8 40 Z" fill="#fff" stroke="#cfdbe2" stroke-width="4"/><ellipse cx="50" cy="40" rx="42" ry="15" fill="${c}" stroke="#cfdbe2" stroke-width="4"/></svg>` });
      carry(b, {
        start() {
          color = c;
          side.querySelector('.on')?.classList.remove('on');
          b.classList.add('on');
          sfx.tap();
        },
        // Wer den Topf über die Plätzchen zieht, bestreicht sie gleich.
        over: (e) => ice?.(baked.find((k) => touches(k, e))),
      });
      return b;
    })));
    let ice: ((b?: HTMLElement) => void) | null = null;
    void ctx.say('Jetzt kommt bunter Zuckerguss auf die Plätzchen!');
    dish.classList.add('icingtime');
    await new Promise<void>((resolve) => {
      const ready = h('button', { class: 'round ready', 'aria-label': 'Fertig', html: CHECK });
      ready.hidden = true;
      ready.addEventListener('click', () => resolve());
      side.append(ready);
      const mark = () => {
        const next = baked.find((b) => !b.style.getPropertyValue('--ice'));
        [...baked, ready].forEach((b) => b.toggleAttribute('data-next', b === (next ?? ready)));
        ready.hidden = !!next;
      };
      ice = (b) => {
        if (!b || b.style.getPropertyValue('--ice') === color) return;
        b.style.setProperty('--ice', color);
        animate(b, 'hop');
        sfx.pop();
        mark();
      };
      baked.forEach((b) => b.addEventListener('pointerdown', () => ice!(b)));
      mark();
    });
    dish.classList.remove('icingtime');
    if (!ctx.alive) return;
    baked.forEach((b) => b.removeAttribute('data-next'));
    await feast(ctx, guest, dish, baked.length, (n) => baked[baked.length - n]!.remove());
  })(),
};

/** Kürzt einen Wunsch auf höchstens `max` Teile. */
export function limit(wish: Wish, max: number): Wish {
  let left = max;
  return wish.map(([id, n], i): [string, number] => {
    const take = Math.max(1, Math.min(n, left - (wish.length - i - 1)));
    left -= take;
    return [id, take];
  });
}

/* ---------- Eisdiele ---------- */

export const ICE_LINES = {
  free: 'Bau dir ein großes Eis!', order: 'Bau das Eis genauso nach!', recall: 'Merk dir das Eis gut!', top: 'Was kommt oben drauf?',
  first: (name: string) => `Fang unten an! Zuerst kommt ${name}!`, next: (name: string) => `Jetzt kommt ${name}!`,
};
/** Leerer Platz für eine Kugel, ohne die Sorte zu verraten. */
const BLANK = '<svg class="art" viewBox="0 0 100 80"><path d="M8 58 C4 20 28 2 50 2 C72 2 96 20 92 58 Q88 72 76 64 Q68 78 56 66 Q46 80 36 66 Q24 76 18 64 Q10 70 8 58 Z" fill="#fff" stroke="#8fa6b5" stroke-width="4" stroke-dasharray="9 7"/></svg>';

const icecream: Activity = {
  id: 'eisdiele', title: 'Eisdiele', category: 'rollen', pack: 'backstube', icon: art('eis'), steps: true,
  start: (ctx) => void (async () => {
    const { step } = ctx;
    const guest = pick(GUESTS);
    const mode = variant(step, 3, step < 12 ? (['frei', 'wunsch'] as const) : (['wunsch', 'frei', 'merken'] as const));
    const height = ramp(step, [2, 3, 3, 4, 4, 5]);
    // Vanille und Zitrone sehen sich zu ähnlich, deshalb kommt immer nur eine davon vor.
    const without = pick(['vanille', 'zitrone']);
    const flavours = sample(FLAVOURS.filter((f) => f[0] !== without), ramp(step, [3, 4, 5, 6, 7]));
    const wanted = Array.from({ length: height }, () => pick(flavours));
    const max = mode === 'frei' ? 6 : height;
    // Anfangs liegen blasse Kugeln in der richtigen Farbe schon auf der Waffel. Später zeigt nur noch der Zettel die Sorten.
    const card = mode === 'wunsch' && step >= 16;
    const stack = h('div', { class: 'scoops' });
    const dish = h('div', { class: 'dish icecream' }, stack, h('div', { class: 'cone', html: CONE }));
    const aside = setup(ctx, dish);
    const ready = h('button', { class: 'round ready', 'aria-label': 'Fertig', html: CHECK });
    ready.hidden = true;
    const model = card ? h('div', { class: 'order' }, h('span', { class: 'guest', html: art(guest) }),
      h('div', { class: 'model' }, ...wanted.map((f) => h('span', { html: scoop(f[2], f[3]) })), h('span', { class: 'cone', html: CONE }))) : null;
    const place = (html: string) => h('span', { class: 'scoop place', html });
    const colored = (i: number) => scoop(wanted[i]![2], wanted[i]![3]);
    const places = mode === 'frei' ? [] : wanted.map((_, i) => place(card ? BLANK : colored(i)));
    stack.append(...(mode === 'frei' ? [place(BLANK)] : places));
    stack.style.setProperty('--n', String(max));
    const buttons = flavours.map((f) => h('button', { class: 'topping', 'aria-label': f[1], html: scoop(f[2], f[3]) }));
    aside.replaceChildren(...[model ?? h('div', { class: 'diner small', html: art(guest) }), h('div', { class: 'toppings', style: `--k:${columns(flavours.length)}` }, ...buttons), ready].filter((x) => !!x));

    let n = 0;
    let open = mode !== 'merken';
    const nextPlace = () => stack.querySelector<HTMLElement>('.place');
    const mark = () => {
      const next = !open ? null : mode === 'frei' ? (n < 2 ? buttons[n % buttons.length] : ready) : n < height ? buttons[flavours.indexOf(wanted[n]!)] : null;
      [...buttons, ready].forEach((b) => b.toggleAttribute('data-next', b === next));
      stack.querySelectorAll('.place').forEach((g) => g.classList.toggle('now', open && g === nextPlace()));
      model?.querySelectorAll('.model > span').forEach((s, i) => s.classList.toggle('now', i === n));
    };
    mark();
    const hide = () => places.forEach((g) => (g.innerHTML = BLANK));
    const hello = guestLine(guest, 'ein Eis');
    if (mode === 'merken') void ctx.say(`${hello} ${ICE_LINES.recall}`).then(async () => {
      if (!(await ctx.wait(1800))) return;
      hide();
      open = true;
      mark();
      void ctx.say('Weißt du es noch? Fang unten an!');
    });
    else void ctx.say(`${hello} ${mode === 'frei' ? ICE_LINES.free : `${ICE_LINES.order} ${ICE_LINES.first(wanted[0]![1])}`}`);

    await new Promise<void>((resolve) => {
      const give = (i: number) => {
        const [b, f] = [buttons[i]!, flavours[i]!];
        if (!open || n >= max) return;
        const spot = nextPlace()!;
        if (mode !== 'frei' && f !== wanted[n]) {
          sfx.hmm();
          animate(b, 'nope');
          animate(spot, 'hop');
          if (mode === 'merken') { // kurz spicken
            spot.innerHTML = colored(n);
            ctx.later(() => spot.classList.contains('place') && (spot.innerHTML = BLANK), 2500);
          }
          return void ctx.say(ICE_LINES.next(wanted[n]![1]));
        }
        // Aus dem blassen Platz wird die echte Kugel.
        spot.innerHTML = scoop(f[2], f[3]);
        spot.classList.remove('place', 'now');
        flyIn(spot, b);
        sfx.pop();
        n++;
        if (mode === 'frei' && n < max) stack.append(place(BLANK));
        mark();
        const follow = mode === 'wunsch' && n < height ? ` ${ICE_LINES.next(wanted[n]![1])}` : '';
        const spoken = ctx.say(`${f[1]}!${follow}`);
        if (mode === 'frei') ready.hidden = n < 2;
        if (n === max) void spoken.then(() => ctx.wait(400)).then(() => ctx.alive && resolve());
      };
      ready.addEventListener('click', () => resolve());
      // Antippen oder irgendwohin ziehen: Die Kugel landet immer auf der Waffel.
      buttons.forEach((b, i) => {
        aim(b, () => ({ kind: 'drag', from: b, to: [nextPlace()] }));
        carry(b, { start: () => sfx.tap(), tap: () => give(i), drop: () => give(i) });
      });
      dish.addEventListener('pointerdown', () => open && showMe(dish));
    });
    if (!ctx.alive) return;
    stack.querySelectorAll('.place').forEach((g) => g.remove());

    // Zum Schluss noch etwas Schönes obendrauf.
    void ctx.say(ICE_LINES.top);
    const extra = SUNDAE[await pickOne(aside, SUNDAE.map((t) => ({ html: t.svg, label: t.many })))]!;
    if (!ctx.alive) return;
    const top = h('span', { class: `extra ${extra.id}`, html: extra.svg });
    stack.lastElementChild!.append(top);
    await ctx.say(amount({ ...extra, many: extra.many }, 1));
    if (!ctx.alive) return;
    await feast(ctx, guest, dish, n, () => stack.lastElementChild!.remove());
  })(),
};

export const bakeryGames = [pizza, torte, cookies, icecream];
