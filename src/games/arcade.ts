import type { Activity } from '../core/activity';
import { BACKGROUNDS, type BackgroundId } from '../art/scenes';
import { art, artInner, cap, COLORS, nom, PAINTABLE } from '../art/things';
import { sfx, tone } from '../core/audio';
import { aim, progress, showMe } from '../core/coach';
import { animate, h, pick, rnd, sample, shuffle } from '../core/dom';
import { ramp, variant } from '../core/steps';
import dots from './dots.json';
import { DOT_IDS } from './dotids';
import { NUMBERS } from './numbers';

/* ---------- Obst fangen ---------- */

const FALLING: Record<string, string> = { apfel: 'Äpfel', karotte: 'Karotten', schuh: 'Schuhe', brot: 'Brote', stern: 'Sterne', blatt: 'Blätter', ball: 'Bälle', blume: 'Blumen' };
export const CATCH_IDS = Object.keys(FALLING);
export const CATCH_LINES = { all: () => 'Schieb den Korb und fang alles auf!', only: (id: string) => `Fang nur die ${FALLING[id]}!` };

const catching: Activity = {
  id: 'fangen', title: 'Korb fangen', category: 'spiele', pack: 'basis', steps: true,
  icon: `<svg viewBox="0 0 100 100"><path d="M12 56 H88 L78 94 Q76 98 70 98 H30 Q24 98 22 94 Z" fill="#c98b4e"/><path d="M16 68 H84 M20 82 H80 M34 56 L38 98 M50 56 V98 M66 56 L62 98" stroke="#9a6332" stroke-width="4"/><rect x="8" y="50" width="84" height="12" rx="6" fill="#e0a45c"/><g transform="translate(16 2) scale(.4)">${artInner('apfel')}</g><g transform="translate(54 16) scale(.32)">${artInner('karotte')}</g></svg>`,
  start(ctx) {
    const { step, stage } = ctx;
    const only = variant(step, 4, ['alle', 'sorte'] as const) === 'sorte';
    const wish = pick(CATCH_IDS);
    const goal = ramp(step, [5, 7, 9, 11, 13, 15]);
    const fall = ramp(step, [6500, 6000, 5400, 4800, 4200, 3700]); // Millisekunden bis zum Boden
    const every = ramp(step, [1900, 1700, 1500, 1300, 1150]);
    const others = sample(CATCH_IDS.filter((id) => id !== wish), ramp(step, [1, 2, 3, 4]));
    const basket = h('div', { class: 'catcher', html: '<svg viewBox="0 0 100 60"><path d="M6 12 H94 L82 54 Q80 58 74 58 H26 Q20 58 18 54 Z" fill="#c98b4e"/><path d="M12 26 H88 M17 42 H83 M30 12 L35 58 M50 12 V58 M70 12 L65 58" stroke="#9a6332" stroke-width="3.500"/><rect x="1" y="4" width="98" height="12" rx="6" fill="#e0a45c"/></svg>' });
    const inside = h('div', { class: 'caught' });
    basket.prepend(inside);
    const tally = h('div', { class: 'tallyrow' }, ...Array.from({ length: goal }, () => h('i')));
    const field = h('div', { class: 'catchfield' }, only ? h('div', { class: 'wanted', html: art(wish) }) : null, tally, basket);
    stage.append(field);
    let at = 50; // Mitte des Korbs in Prozent
    let caught = 0;
    interface Drop { el: HTMLElement; x: number; born: number; right: boolean }
    let drops: Drop[] = [];
    const place = () => (basket.style.left = `${at}%`);
    place();
    // Der Korb wird geschoben und springt nicht zum Finger. Anfassen darf man überall.
    let steered = false; // Zufallstreffer sind kein Fortschritt
    let grab: { x: number; at: number; moved: boolean } | null = null;
    field.addEventListener('pointerdown', (e) => {
      field.setPointerCapture(e.pointerId);
      grab = { x: e.clientX, at, moved: false };
    });
    field.addEventListener('pointermove', (e) => {
      if (!grab || !e.buttons) return;
      if (Math.abs(e.clientX - grab.x) > 8) grab.moved = steered = true;
      at = Math.min(92, Math.max(8, grab.at + ((e.clientX - grab.x) / field.offsetWidth) * 100));
      place();
    });
    field.addEventListener('pointerup', () => {
      if (grab && !grab.moved) showMe(field);
      grab = null;
    });

    let nextAt = 0;
    let since = 0; // so viele falsche Dinge sind seit dem letzten richtigen gefallen
    const spawn = (now: number) => {
      const right = !only || since >= 2 || Math.random() < 0.6;
      since = right ? 0 : since + 1;
      const id = only ? (right ? wish : pick(others)) : pick(CATCH_IDS);
      const el = h('span', { class: 'falling-thing', html: art(id) });
      const x = 10 + rnd(80);
      el.style.left = `${x}%`;
      field.append(el);
      aim(el, () => ({ kind: 'slide', from: basket, to: [el] }));
      drops.push({ el, x, born: now, right });
    };
    let frame = 0;
    const tick = () => {
      if (!ctx.alive) return;
      const now = performance.now();
      if (now >= nextAt && caught < goal) {
        spawn(now);
        nextAt = now + every;
      }
      const reach = (basket.offsetWidth / field.offsetWidth) * 50 + 3;
      drops = drops.filter((d) => {
        const y = (now - d.born) / fall;
        d.el.style.top = `${y * 100 - 10}%`;
        if (y < 0.86) return true;
        if (Math.abs(d.x - at) < reach && caught < goal) {
          if (d.right) {
            tally.children[caught]!.classList.add('on');
            caught++;
            if (steered) progress(field);
            steered = false;
            sfx.pop();
            animate(basket, 'hop');
            inside.append(h('span', { html: d.el.innerHTML }));
            if (inside.childElementCount > 5) inside.firstElementChild!.remove();
            if (caught <= 10) void ctx.say(`${cap(NUMBERS[caught]!)}!`);
            if (caught === goal) ctx.later(() => ctx.finish(), 900);
          } else {
            sfx.hmm();
            animate(basket, 'nope');
          }
          d.el.remove();
          return false;
        }
        if (y < 1.05) return true;
        d.el.remove();
        return false;
      });
      const lowest = drops.find((d) => d.right && (now - d.born) / fall > 0.1);
      drops.forEach((d) => d.el.toggleAttribute('data-next', d === lowest && caught < goal));
      frame = requestAnimationFrame(tick);
    };
    ctx.cleanup(() => cancelAnimationFrame(frame));
    void ctx.say(only ? CATCH_LINES.only(wish) : CATCH_LINES.all());
    tick();
  },
};

/* ---------- Unterschiede finden ---------- */

export const DIFF_LINES = {
  ask: (n: number) => (n === 1 ? 'Was ist auf dem anderen Bild anders?' : `Finde ${NUMBERS[n]} Unterschiede!`),
  left: (n: number) => (n === 1 ? 'Noch einer!' : `Noch ${NUMBERS[n]}!`),
};
const SPOTTABLE = ['kuh', 'hase', 'katze', 'ente', 'fuchs', 'igel', 'frosch', 'schmetterling', 'pilz', 'baum', 'tanne', 'haus', 'boot', 'stern', 'sonne', 'schneemann', 'eule', 'biene', 'maus', 'apfel', 'tasse', 'teddy', ...PAINTABLE];

const differences: Activity = {
  id: 'unterschiede', title: 'Unterschiede finden', category: 'spiele', pack: 'entdecker', minLevel: 2, steps: true,
  icon: `<svg viewBox="0 0 100 100"><rect x="2" y="18" width="45" height="64" rx="7" fill="#aee3f8"/><rect x="53" y="18" width="45" height="64" rx="7" fill="#aee3f8"/><g transform="translate(6 40) scale(.37)">${artInner('katze')}</g><g transform="translate(57 40) scale(.37)">${artInner('katze')}</g><g transform="translate(24 20) scale(.2)">${artInner('sonne')}</g><circle cx="86" cy="30" r="10" fill="none" stroke="#f58a3a" stroke-width="4"/></svg>`,
  start(ctx) {
    const { step } = ctx;
    const count = ramp(step, [1, 2, 2, 3, 3, 4, 5, 5]);
    const total = ramp(step, [4, 5, 6, 7, 8, 9, 10]);
    const bg = pick(['wiese', 'fluss', 'wald', 'zimmer', 'nacht'] as BackgroundId[]);
    interface Part { id: string; color?: string; x: number; y: number; flip?: boolean }
    const cells = shuffle(Array.from({ length: 12 }, (_, i) => i)).slice(0, total);
    const colors = Object.values(COLORS);
    // Mindestens ein paar umfärbbare Dinge, sonst gäbe es keine Farbunterschiede.
    const ids = shuffle([...sample(PAINTABLE, Math.ceil(total / 2)), ...sample(SPOTTABLE.filter((s) => !PAINTABLE.includes(s)), Math.floor(total / 2))]);
    const left: Part[] = cells.map((c, i) => ({ id: ids[i]!, color: PAINTABLE.includes(ids[i]!) ? pick(colors) : undefined, x: 13 + (c % 4) * 24.5 + rnd(5) - 2, y: 18 + Math.floor(c / 4) * 32 + rnd(6) - 3 }));
    const changed = new Set(sample(left.map((_, i) => i), count));
    const spare = shuffle(SPOTTABLE.filter((s) => !ids.includes(s)));
    const right = left.map((p, i): Part | null => {
      if (!changed.has(i)) return p;
      const kinds = ['fehlt', 'anders', ...(p.color ? ['farbe', 'farbe'] : [])];
      const kind = pick(kinds);
      if (kind === 'fehlt') return null;
      if (kind === 'farbe') return { ...p, color: pick(colors.filter((c) => c !== p.color)) };
      const id = spare.pop()!;
      return { ...p, id, color: PAINTABLE.includes(id) ? pick(colors) : undefined };
    });
    let found = 0;
    const spots = left.map(() => [] as HTMLElement[]);
    const paint = (parts: (Part | null)[]) => h('div', { class: 'spotpicture', html: `<svg class="bg" viewBox="150 0 700 600" preserveAspectRatio="none" aria-hidden="true">${BACKGROUNDS[bg]}</svg>` },
      ...parts.map((p, i) => {
        const { x, y } = left[i]!;
        const b = h('button', { class: 'spotpart', 'aria-label': p?.id ?? 'leer', style: `left:${x}%;top:${y}%`, 'data-next': changed.has(i), html: p ? art(p.id, p.color) : '' });
        b.addEventListener('click', () => {
          if (b.classList.contains('found')) return;
          if (!changed.has(i)) {
            sfx.tap();
            return animate(b.firstElementChild!, 'nope');
          }
          spots[i]!.forEach((s) => {
            s.classList.add('found');
            s.removeAttribute('data-next');
          });
          found++;
          progress(b);
          sfx.good();
          void ctx.say(found === count ? 'Alles gefunden!' : DIFF_LINES.left(count - found)).then(() => found === count && ctx.alive && ctx.finish());
        });
        spots[i]!.push(b);
        return b;
      }));
    ctx.stage.append(h('div', { class: 'split twins' }, paint(left), paint(right)));
    void ctx.say(DIFF_LINES.ask(count));
  },
};

/* ---------- Punkte verbinden ---------- */

export const DOT_LINES = { start: 'Verbinde die Punkte! Fang bei der Eins an.', found: (id: string) => `Das ist ${nom(id).replace(/^der|^das/, 'ein').replace(/^die/, 'eine')}!` };
type Dot = [x: number, y: number, rank: number];

const connect: Activity = {
  id: 'punkte', title: 'Punkte verbinden', category: 'spiele', pack: 'entdecker', minLevel: 2, steps: true,
  icon: '<svg viewBox="0 0 100 100"><path d="M50 10 L62 38 L92 40 L69 60 L76 90" stroke="#0b78a6" stroke-width="5" fill="none" stroke-linejoin="round" stroke-linecap="round"/><g fill="#f58a3a"><circle cx="50" cy="10" r="8"/><circle cx="62" cy="38" r="8"/><circle cx="92" cy="40" r="8"/><circle cx="69" cy="60" r="8"/><circle cx="76" cy="90" r="8"/><circle cx="50" cy="74" r="8"/><circle cx="24" cy="90" r="8"/><circle cx="31" cy="60" r="8"/><circle cx="8" cy="40" r="8"/><circle cx="38" cy="38" r="8"/></g></svg>',
  start(ctx) {
    const { step } = ctx;
    const id = DOT_IDS[(step - 1) % DOT_IDS.length]!;
    const max = ramp(step, [5, 6, 8, 10, 12, 14, 16, 18, 20]);
    const points = (dots as unknown as Record<string, Dot[]>)[id]!.filter((d) => d[2] < max);
    const n = points.length;
    const line = h('div', { class: 'layer', html: '<svg viewBox="-2 -4 104 104"><polyline fill="none" stroke="#0b78a6" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round"/></svg>' });
    const poly = line.querySelector('polyline')!;
    const pct = (d: Dot) => `left:${((d[0] + 2) / 104) * 100}%;top:${((d[1] + 4) / 104) * 100}%`;
    const marks = points.map((d, i) => {
      // Die Zahl steht außen, damit sie nicht auf der Linie liegt.
      const [ox, oy] = [d[0] - 50, d[1] - 48];
      const len = Math.hypot(ox, oy) || 1;
      return h('div', { class: 'dot', style: pct(d) }, h('b', { text: String(i + 1), style: `translate:calc(-50% + ${((ox / len) * 1.15).toFixed(2)}em) calc(-50% + ${((oy / len) * 1.15).toFixed(2)}em)` }));
    });
    const board = h('div', { class: 'dotboard' }, line, ...marks);
    ctx.stage.append(board);
    let at = 0;
    // Vom letzten Punkt zum nächsten, bei der Eins gleich weiter zur Zwei.
    marks.forEach((m) => aim(m, () => ({ kind: 'trace', from: marks[at ? at - 1 : 0], to: at ? [m] : [marks[1]] })));
    const mark = () => marks.forEach((m, i) => {
      m.classList.toggle('on', i < at);
      m.toggleAttribute('data-next', i === at || (at === n && i === 0));
    });
    /** Der Strich beginnt immer am letzten Punkt. */
    let drawing = false;
    const reach = (e: PointerEvent) => {
      if (at > n || !drawing) return;
      const r = board.getBoundingClientRect();
      const [x, y] = [((e.clientX - r.left) / r.width) * 104 - 2, ((e.clientY - r.top) / r.height) * 104 - 4];
      const next = points[at % n]!; // nach dem letzten Punkt zurück zur Eins
      const close = Math.hypot(next[0] - x, next[1] - y) < 9;
      const line = [...points.slice(0, at), ...(close ? [next] : e.buttons && at ? [[x, y] as const] : [])];
      poly.setAttribute('points', line.map((p) => `${p[0]},${p[1]}`).join(' '));
      if (!close) return;
      at++;
      tone(440 * 2 ** ([0, 2, 4, 5, 7, 9, 11][(at - 1) % 7]! / 12 + Math.floor((at - 1) / 7)), 0.3, 'glocke', 0.3);
      if (at <= n) {
        if (at <= 20) void ctx.say(`${cap(NUMBERS[at]!)}!`);
        return mark();
      }
      marks.forEach((m) => m.remove());
      board.append(h('div', { class: 'layer reveal', html: `<svg viewBox="-2 -4 104 104">${artInner(id)}</svg>` }));
      sfx.good();
      void ctx.say(DOT_LINES.found(id)).then(() => ctx.wait(500)).then(() => ctx.alive && ctx.finish());
    };
    board.addEventListener('pointerdown', (e) => {
      board.setPointerCapture(e.pointerId);
      const r = board.getBoundingClientRect();
      const [x, y] = [((e.clientX - r.left) / r.width) * 104 - 2, ((e.clientY - r.top) / r.height) * 104 - 4];
      const from = points[Math.max(0, at - 1)]!;
      drawing = Math.hypot(from[0] - x, from[1] - y) < 13;
      if (drawing) reach(e);
      else showMe(board);
    });
    board.addEventListener('pointermove', (e) => e.buttons && reach(e));
    board.addEventListener('pointerup', () => (drawing = false));
    board.addEventListener('pointerup', () => poly.setAttribute('points', points.slice(0, at).map((p) => `${p[0]},${p[1]}`).join(' ')));
    mark();
    void ctx.say(DOT_LINES.start);
  },
};

export const arcadeGames = [catching, differences, connect];
