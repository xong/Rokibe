import type { Ctx } from '../core/activity';
import { art, cap, nom } from '../art/things';
import { sfx, tone } from '../core/audio';
import { aim, showMe } from '../core/coach';
import { animate, h, sample } from '../core/dom';
import { NUMBERS } from './numbers';

/**
 * Bausteine für Spiele, in denen Kinder etwas herstellen: einstreichen, belegen, backen, aufessen.
 * Alle Positionen sind Prozent der Arbeitsfläche (`dish`).
 */
export type Point = readonly [x: number, y: number];

export const CHECK = '<svg viewBox="0 0 100 100"><path d="M18 54 L42 78 L84 26" stroke="currentColor" stroke-width="15" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/* ---------- Reiben: einstreichen, einseifen, abspülen ---------- */

export interface RubOptions {
  /** Diese Punkte müssen berührt werden. */
  cells: Point[];
  radius?: number;
  /** Zeichnet einen Tupfer an der Stelle x, y mit Radius r. */
  dab: (g: CanvasRenderingContext2D, x: number, y: number, r: number) => void;
  /** Füllt die Fläche zu Beginn, etwa mit Schaum zum Abspülen. */
  draw?: (g: CanvasRenderingContext2D, w: number, hgt: number) => void;
  /** Begrenzt das Gezeichnete, Einheit Pixel der Leinwand. */
  clip?: (g: CanvasRenderingContext2D, w: number, hgt: number) => void;
}

/** Punkte im Raster, die `inside` erfüllen. */
export function grid(gap: number, inside: (x: number, y: number) => boolean): Point[] {
  const out: Point[] = [];
  for (let y = gap / 2; y < 100; y += gap) for (let x = gap / 2; x < 100; x += gap) if (inside(x, y)) out.push([x, y]);
  return out;
}

/** Das Kind reibt mit dem Finger über die Fläche. Antippen geht auch. Endet, wenn fast alles berührt ist. */
export function rub(ctx: Ctx, host: HTMLElement, { cells, radius = 14, dab, draw, clip }: RubOptions): Promise<HTMLCanvasElement> {
  const box = host.getBoundingClientRect();
  const w = 520;
  const hgt = Math.round((w * box.height) / box.width) || w;
  const canvas = h('canvas', { width: w, height: hgt, class: 'rub' }) as HTMLCanvasElement;
  const g = canvas.getContext('2d')!;
  draw?.(g, w, hgt);
  if (clip) {
    clip(g, w, hgt);
    g.clip();
  }
  const open = new Set(cells);
  const spot = h('div', { class: 'spot', 'data-next': true, style: `width:${radius * 2}%` });
  const point = () => {
    const next = [...open][0];
    if (next) spot.style.cssText = `width:${radius * 2}%;left:${next[0]}%;top:${next[1]}%`;
  };
  host.append(canvas, spot);
  aim(spot, () => ({ kind: 'rub' }));
  point();
  return new Promise((resolve) => {
    const last = new Map<number, Point>();
    let noisy = 0;
    const touch = (x: number, y: number) => {
      dab(g, (x / 100) * w, (y / 100) * hgt, (radius / 100) * w);
      // Abstand in Breitenprozent, damit der Pinsel auch auf flachen Flächen rund bleibt.
      for (const c of open) if (Math.hypot(c[0] - x, ((c[1] - y) * hgt) / w) < radius) open.delete(c);
    };
    const at = (e: PointerEvent): Point => {
      const r = canvas.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100];
    };
    const move = (e: PointerEvent) => {
      const from = last.get(e.pointerId);
      if (!from) return;
      const to = at(e);
      const steps = Math.max(1, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / (radius / 2)));
      for (let i = 1; i <= steps; i++) touch(from[0] + ((to[0] - from[0]) * i) / steps, from[1] + ((to[1] - from[1]) * i) / steps);
      last.set(e.pointerId, to);
      if (performance.now() - noisy > 140) {
        noisy = performance.now();
        tone(200, 0.1, 'rassel', 0.05);
      }
      if (open.size > cells.length * 0.06) return point();
      canvas.classList.add('finished');
      spot.remove();
      last.clear();
      sfx.good();
      ctx.later(() => resolve(canvas), 350);
    };
    canvas.addEventListener('pointerdown', (e) => {
      if (canvas.classList.contains('finished')) return;
      canvas.setPointerCapture(e.pointerId);
      last.set(e.pointerId, at(e));
      move(e);
    });
    canvas.addEventListener('pointermove', move);
    for (const type of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(type, (e) => last.delete(e.pointerId));
  });
}

/* ---------- Belegen ---------- */

export interface Topping {
  id: string;
  svg: string;
  /** Größe in Prozent der Arbeitsfläche. */
  size: number;
  /** „eine Tomate“ */
  one: string;
  /** „Tomaten“ */
  many: string;
}
export type Wish = [id: string, count: number][];

/** „Drei Tomaten!“ */
export const amount = (t: Topping, n: number): string => `${n === 1 ? cap(t.one) : `${cap(NUMBERS[n]!)} ${t.many}`}!`;
export const wishText = (wish: Wish, toppings: Topping[]): string =>
  wish.map(([id, n]) => amount(toppings.find((t) => t.id === id)!, n)).join(' ');

export const GUESTS = ['hase', 'fuchs', 'maus', 'igel', 'katze', 'baer', 'ente', 'frosch', 'hund', 'schwein', 'eule', 'esel'];
export const guestLine = (id: string, dish: string): string => `${cap(nom(id))} möchte ${dish}.`;

/** Bestellzettel mit Gast und Bildern. Erledigtes bekommt einen Haken. */
export function orderCard(guest: string | null, wish: Wish, toppings: Topping[]): HTMLElement {
  return h('div', { class: 'order' }, guest ? h('span', { class: 'guest', html: art(guest) }) : null,
    h('div', { class: 'wishes' }, ...wish.map(([id, n]) => h('div', { class: 'wish', 'data-id': id },
      ...Array.from({ length: n }, () => h('span', { html: toppings.find((t) => t.id === id)!.svg }))))));
}

/** Spalten der Schale: höchstens zwei Reihen, aber nicht zu breite Knöpfe. */
export const columns = (n: number): number => Math.max(Math.min(3, n), Math.ceil(n / 2));

interface DecorateOptions {
  dish: HTMLElement;
  /** Auswahl in der Schale. */
  toppings: Topping[];
  /** Neben der Arbeitsfläche: Hier entsteht die Schale. */
  aside: HTMLElement;
  /** Rückt einen Punkt auf die belegbare Fläche. */
  inside: (x: number, y: number) => Point;
  /** Freie Plätze für Zutaten, die nur angetippt wurden. */
  spots: Point[];
  /** Genaue Vorgabe. Ohne sie ist alles erlaubt, bis das Kind den Haken antippt. */
  wish?: Wish;
  /** Feste Plätze für ein Motiv. */
  guides?: { id: string; at: Point }[];
  order?: HTMLElement;
  text: string;
  min?: number;
  /** Mehr passt nicht auf die Fläche. */
  max?: number;
}

/** Punkt in Prozent der Fläche. */
const spotIn = (area: HTMLElement, e: PointerEvent): Point => {
  const r = area.getBoundingClientRect();
  return [((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100];
};

/** Knopf, dessen Bild sich mit dem Finger wegziehen lässt. Antippen und Ziehen führen beide zum Erfolg. */
export function carry(b: HTMLElement, { start, tap, drop, over }: {
  start?: () => void;
  tap?: () => void;
  drop?: (e: PointerEvent) => void;
  /** Läuft beim Ziehen ständig mit, etwa für die Gießkanne über den Beeten. */
  over?: (e: PointerEvent) => void;
}): void {
  b.addEventListener('pointerdown', (down) => {
    if (b.hasAttribute('disabled') || b.classList.contains('dragging')) return;
    down.preventDefault();
    b.setPointerCapture(down.pointerId);
    start?.();
    const thing = (b.firstElementChild ?? b) as HTMLElement;
    let moved = false;
    const stop = new AbortController();
    const { signal } = stop;
    b.addEventListener('pointermove', (e) => {
      const [dx, dy] = [e.clientX - down.clientX, e.clientY - down.clientY];
      if (Math.hypot(dx, dy) > 14) moved = true;
      if (!moved) return;
      b.classList.add('dragging');
      thing.style.translate = `${dx}px ${dy}px`;
      over?.(e);
    }, { signal });
    const up = (e: PointerEvent) => {
      stop.abort();
      thing.style.translate = '';
      b.classList.remove('dragging');
      if (e.type === 'pointercancel') return;
      if (moved) drop?.(e);
      else tap?.();
    };
    b.addEventListener('pointerup', up, { signal });
    b.addEventListener('pointercancel', up, { signal });
  });
}

/** Lässt ein frisch gelegtes Ding sichtbar von `from` an seinen Platz fliegen. */
export function flyIn(el: HTMLElement, from: Element): void {
  const [a, b] = [from.getBoundingClientRect(), el.getBoundingClientRect()];
  if (!b.width) return;
  const start = `translate(${a.left + a.width / 2 - b.left - b.width / 2}px, ${a.top + a.height / 2 - b.top - b.height / 2}px)`;
  el.animate([{ transform: start }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(0.3, 0.8, 0.5, 1)' });
}

/**
 * Belegen: Antippen lässt die Zutat auf einen freien Platz fliegen, Ziehen legt sie genau dorthin.
 * Ein Tipp auf die Fläche legt die zuletzt benutzte Zutat noch einmal hin.
 */
export function decorate(ctx: Ctx, { dish, toppings, aside, inside, spots, wish, guides, order, text, min = 3, max = 50 }: DecorateOptions): Promise<void> {
  return new Promise((resolve) => {
    const bits = h('div', { class: 'bits' });
    const used = new Map<string, number>();
    const free = guides?.map((g) => ({ ...g, el: bit(toppings.find((t) => t.id === g.id)!, g.at, 'ghost'), full: false }));
    if (free) bits.append(...free.map((g) => g.el));
    const field = h('div', { class: 'tapfield' });
    dish.append(bits, field);
    let chosen: Topping | null = null;
    let total = 0;
    let done = false;
    const placed: Point[] = [];
    const need = (id: string) => (wish ? (wish.find((w) => w[0] === id)?.[1] ?? 0) - (used.get(id) ?? 0) : Infinity);
    const ready = h('button', { class: 'round ready', 'aria-label': 'Fertig', html: CHECK });
    ready.hidden = true;
    const buttons = toppings.map((t) => h('button', { class: 'topping', 'aria-label': t.many, html: t.svg }));
    const mark = () => {
      // Ohne Vorgabe kommt jedes Mal eine andere Zutat dran, das macht neugierig.
      const next = done ? null : !wish ? (total < min ? buttons[total % buttons.length] : ready) : buttons[toppings.findIndex((t) => need(t.id) > 0)];
      [ready, ...buttons].forEach((el) => el.toggleAttribute('data-next', el === next));
      order?.querySelectorAll('.wish').forEach((w) => w.classList.toggle('now', !!next && w.getAttribute('data-id') === toppings[buttons.indexOf(next)]?.id));
    };
    const end = () => {
      if (done) return;
      done = true;
      mark();
      buttons.forEach((b) => b.setAttribute('disabled', ''));
      bits.querySelectorAll('.ghost').forEach((g) => g.remove());
      field.remove();
      ready.hidden = true;
      resolve();
    };
    const put = (t: Topping, x: number, y: number, from?: Element) => {
      if (done || total >= max) return;
      if (need(t.id) <= 0) {
        sfx.hmm();
        const button = buttons[toppings.indexOf(t)]!;
        animate(button, 'nope');
        // Sagt nur, was noch fehlt, statt die ganze Bestellung zu wiederholen.
        const open = wish!.filter(([id]) => need(id) > 0);
        return void ctx.say(order ? wishText(open.map(([id]) => [id, need(id)]), toppings) : text);
      }
      let at = inside(x, y);
      if (free) {
        const slot = free.filter((g) => g.id === t.id && !g.full).sort((a, b) => Math.hypot(a.at[0] - x, a.at[1] - y) - Math.hypot(b.at[0] - x, b.at[1] - y))[0]!;
        slot.full = true;
        slot.el.remove();
        at = slot.at;
      }
      placed.push(at);
      const el = bit(t, at, from ? '' : 'landing', free ? 0 : Math.random() * 50 - 25);
      bits.append(el);
      if (from) flyIn(el, from);
      sfx.pop();
      total++;
      const n = (used.get(t.id) ?? 0) + 1;
      used.set(t.id, n);
      if (!wish) {
        if (total === min) ready.hidden = false;
        return mark();
      }
      order?.querySelectorAll(`[data-id="${t.id}"] span`)[n - 1]?.classList.add('on');
      const left = wish.reduce((sum, [id]) => sum + need(id), 0);
      mark();
      if (!left) return void ctx.say(`${cap(NUMBERS[n] ?? 'fertig')}!`).then(() => ctx.alive && end());
      if (NUMBERS[n]) void ctx.say(`${cap(NUMBERS[n]!)}!`);
    };
    /** Der Platz mit dem größten Abstand zu allem, was schon liegt. */
    const roomy = (): Point => {
      const distance = (p: Point) => Math.min(99, ...placed.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1])));
      return sample(spots, 14).reduce((a, b) => (distance(b) > distance(a) ? b : a));
    };
    field.addEventListener('pointerdown', (e) => {
      if (chosen && need(chosen.id) > 0) return put(chosen, ...spotIn(dish, e));
      showMe(field);
    });
    buttons.forEach((b, i) => {
      const t = toppings[i]!;
      aim(b, () => ({ kind: 'drag', from: b, to: [free?.find((g) => g.id === t.id && !g.full)?.el ?? dish] }));
      carry(b, {
        start() {
          chosen = t;
          buttons.forEach((other) => other.classList.toggle('on', other === b));
          dish.classList.add('calling');
        },
        tap() {
          dish.classList.remove('calling');
          put(t, ...roomy(), b);
        },
        drop(e) {
          dish.classList.remove('calling');
          const [x, y] = spotIn(dish, e);
          if (x > -6 && x < 106 && y > -6 && y < 106) put(t, x, y);
          else put(t, ...roomy(), b); // knapp daneben zählt auch
        },
      });
    });
    ready.addEventListener('click', end);
    aside.replaceChildren(...[order, h('div', { class: 'toppings', style: `--k:${columns(toppings.length)}` }, ...buttons), ready].filter((x) => !!x));
    mark();
    void ctx.say(text);
  });
}

function bit(t: Topping, [x, y]: Point, extra: string, turn = 0): HTMLElement {
  return h('span', { class: `bit ${extra}`, 'data-id': t.id, style: `left:${x}%;top:${y}%;width:${t.size}%;rotate:${turn}deg`, html: t.svg });
}

/* ---------- Ofen und Festessen ---------- */

const OVEN = `<svg viewBox="0 0 120 100"><rect x="2" y="2" width="116" height="96" rx="9" fill="#5f7c8c"/><rect x="2" y="2" width="116" height="18" rx="9" fill="#7d9aaa"/><g fill="#fffaf0"><circle cx="16" cy="11" r="5"/><circle cx="32" cy="11" r="5"/></g><rect x="88" y="7" width="22" height="8" rx="3" fill="#22384a"/><rect class="glass" x="11" y="26" width="98" height="64" rx="7" fill="#22303a"/></svg>`;

/** Schiebt das Werk in den Ofen. Ein Tipp schaltet ihn ein, nach kurzer Zeit klingelt es. */
export async function bake(ctx: Ctx, dish: HTMLElement): Promise<void> {
  const oven = h('button', { class: 'oven', 'aria-label': 'Ofen', 'data-next': true, html: OVEN });
  oven.append(h('div', { class: 'tin' }, dish));
  ctx.stage.replaceChildren(h('div', { class: 'col' }, oven));
  void ctx.say('Ab in den Ofen! Tippe auf den Ofen.');
  await new Promise<void>((r) => oven.addEventListener('click', () => r(), { once: true }));
  oven.removeAttribute('data-next');
  oven.classList.add('hot');
  void ctx.say('Jetzt wird gebacken. Mmh, wie das duftet!');
  if (!(await ctx.wait(4200))) return;
  oven.classList.remove('hot');
  dish.classList.add('baked');
  ['E6', 'E6', 'E6'].forEach((_, i) => tone(1318, 0.4, 'glocke', 0.35, i * 0.22));
  await ctx.say('Ping! Fertig!');
}

/** Der Gast isst mit: Jeder Tipp ist ein Bissen. */
export async function feast(ctx: Ctx, guest: string, dish: HTMLElement, bites: number, bite: (n: number) => void): Promise<void> {
  const eater = h('div', { class: 'diner', html: art(guest) });
  dish.classList.remove('nope');
  dish.append(h('button', { class: 'tapfield', 'aria-label': 'Aufessen', 'data-next': true }));
  ctx.stage.replaceChildren(h('div', { class: 'split kitchen' }, dish, eater));
  void ctx.say('Guten Appetit! Tippe und iss alles auf!');
  await new Promise<void>((resolve) => {
    let n = 0;
    dish.lastElementChild!.addEventListener('pointerdown', () => {
      if (n >= bites) return;
      bite(++n);
      sfx.pop();
      tone(180, 0.1, 'trommel', 0.4);
      animate(eater, 'hop');
      if (n < bites) return;
      dish.lastElementChild?.removeAttribute('data-next');
      resolve();
    });
  });
  if (await ctx.say('Mmh, lecker!')) ctx.finish();
  else if (ctx.alive) ctx.finish();
}

/** Karten zur Auswahl, etwa Farben. Liefert den gewählten Platz. */
export function pickOne(aside: HTMLElement, options: { html: string; label: string }[], right?: number): Promise<number> {
  return new Promise((resolve) => {
    let done = false;
    aside.replaceChildren(h('div', { class: 'toppings', style: `--k:${columns(options.length)}` }, ...options.map((o, i) => {
      const b = h('button', { class: 'topping', 'aria-label': o.label, 'data-next': i === (right ?? 0), html: o.html });
      b.addEventListener('click', () => {
        if (done) return;
        if (right !== undefined && i !== right) {
          sfx.hmm();
          return animate(b, 'nope');
        }
        done = true;
        b.classList.add('on');
        b.removeAttribute('data-next');
        sfx.good();
        resolve(i);
      });
      return b;
    })));
  });
}
