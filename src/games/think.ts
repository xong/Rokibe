import type { Activity } from '../core/activity';
import { birdSvg } from '../art/bird';
import { acc, art, cap, COLORS, nom, named } from '../art/things';
import { background, type BackgroundId } from '../art/scenes';
import { freq, playMelody, melody, sfx, tone, type Voice } from '../core/audio';
import { animate, h, pick, rnd, sample, shuffle } from '../core/dom';
import { shape, SHAPE_IDS } from './drag';
import { makeMaze, route } from './maze';
import { choose, praise } from './simple';

const CARD_BACK = '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="30" fill="#7fdcf0"/><path d="M50 24 Q72 50 50 76 Q28 50 50 24 Z" fill="#fff"/></svg>';

function flipCard(front: string, label: string): HTMLElement {
  return h('button', { class: 'flip', 'aria-label': label }, h('span', { class: 'face back', html: CARD_BACK }), h('span', { class: 'face front', html: front }));
}

/** Gemeinsame Spielregel für Bilder- und Geräusche-Memory. */
function memoryGame(
  ctx: Parameters<Activity['start']>[0],
  keys: string[],
  front: (key: string) => string,
  reveal: (key: string) => void,
  matched: (key: string) => string,
  showMs: number,
): void {
  const deck = shuffle([...keys, ...keys]);
  let open: number[] = [];
  let busy = false;
  let left = keys.length;
  const cards = deck.map((key) => flipCard(front(key), 'Karte'));
  const hint = () => {
    cards.forEach((c) => c.removeAttribute('data-next'));
    const free = deck.map((_, i) => i).filter((i) => !cards[i]!.classList.contains('open'));
    const next = open.length === 1 ? free.find((i) => deck[i] === deck[open[0]!]) : free[0];
    if (next !== undefined && !busy) cards[next]!.setAttribute('data-next', '');
  };
  cards.forEach((card, i) => card.addEventListener('click', async () => {
    if (busy || card.classList.contains('open')) return;
    card.classList.add('open');
    sfx.tap();
    open.push(i);
    reveal(deck[i]!);
    if (open.length < 2) return hint();
    busy = true;
    hint();
    const [a, b] = open as [number, number];
    open = [];
    if (deck[a] === deck[b]) {
      left--;
      if (!(await ctx.wait(showMs / 2))) return;
      sfx.good();
      animate(cards[a]!, 'hop');
      animate(cards[b]!, 'hop');
      const text = matched(deck[a]!);
      if (left === 0) {
        await ctx.say(`${text} Alle Paare gefunden!`);
        return ctx.finish();
      }
      void ctx.say(text);
    } else {
      if (!(await ctx.wait(showMs))) return;
      cards[a]!.classList.remove('open');
      cards[b]!.classList.remove('open');
    }
    busy = false;
    hint();
  }));
  ctx.stage.append(h('div', { class: `memory n${deck.length}` }, ...cards));
  hint();
}

const memory: Activity = {
  id: 'memory', title: 'Memory', category: 'spiele', pack: 'basis', minLevel: 2,
  icon: `<svg viewBox="0 0 100 100"><rect x="6" y="20" width="46" height="62" rx="9" fill="#118fbe" transform="rotate(-8 29 51)"/><rect x="46" y="18" width="48" height="64" rx="9" fill="#fff" stroke="#118fbe" stroke-width="4" transform="rotate(7 70 50)"/><g transform="translate(51 31) scale(.38)">${art('stern')}</g></svg>`,
  start(ctx) {
    const keys = sample(['kuh', 'hund', 'katze', 'ente', 'fuchs', 'frosch', 'eule', 'igel', 'maus', 'biene', 'esel', 'apfel', 'auto', 'sonne', 'haus', 'blume', 'pilz'], [2, 3, 6][ctx.level - 1]!);
    void ctx.say('Finde immer zwei gleiche Bilder!');
    memoryGame(ctx, keys, (k) => art(k), () => {}, (k) => `Zweimal ${named(k).name}!`, 1300);
  },
};

const SOUND_KINDS: Record<string, { name: string; play: () => void; color: string }> = {
  glocke: { name: 'die Glocke', color: COLORS.gelb, play: () => playMelody(melody('E5 G5 C6:2'), 220, 'glocke', 0.4) },
  trommel: { name: 'die Trommel', color: COLORS.rot, play: () => [0, 0.2, 0.4].forEach((t) => tone(100, 0.2, 'trommel', 0.9, t)) },
  floete: { name: 'die Flöte', color: COLORS.gruen, play: () => playMelody(melody('G5 A5 G5:2'), 240, 'floete', 0.3) },
  rassel: { name: 'die Rassel', color: COLORS.lila, play: () => [0, 0.15, 0.3, 0.45].forEach((t) => tone(1, 0.1, 'rassel' as Voice, 0.5, t)) },
  horn: { name: 'das Horn', color: COLORS.blau, play: () => tone(freq('C3'), 0.9, 'horn', 0.5) },
};
const NOTE = '<svg viewBox="0 0 100 100"><path d="M36 74 V22 L78 14 V64" stroke="#fff" stroke-width="8" fill="none" stroke-linejoin="round"/><ellipse cx="26" cy="76" rx="13" ry="10" fill="#fff"/><ellipse cx="68" cy="66" rx="13" ry="10" fill="#fff"/></svg>';

const soundMemory: Activity = {
  id: 'geraeuschememory', title: 'Geräusche-Memory', category: 'spiele', pack: 'entdecker', minLevel: 3,
  icon: `<svg viewBox="0 0 100 100"><rect x="12" y="12" width="76" height="76" rx="16" fill="${COLORS.lila}"/><g transform="translate(20 20) scale(.6)">${NOTE}</g></svg>`,
  start(ctx) {
    void ctx.say('Finde zwei Karten, die gleich klingen!');
    // Vorne ist überall dieselbe Note: Hier zählt nur das Hören.
    memoryGame(ctx, sample(Object.keys(SOUND_KINDS), ctx.level === 3 ? 4 : 3), () => `<span class="note">${NOTE}</span>`,
      (k) => SOUND_KINDS[k]!.play(), (k) => `${cap(SOUND_KINDS[k]!.name)}!`, 2000);
  },
};

const seek: Activity = {
  id: 'wimmelbild', title: 'Wimmelbild', category: 'spiele', pack: 'entdecker', minLevel: 2,
  icon: `<svg viewBox="0 0 100 100"><circle cx="42" cy="42" r="30" fill="#dff3fb" stroke="#0b78a6" stroke-width="8"/><g transform="translate(22 22) scale(.4)">${art('schmetterling')}</g><path d="M65 65 L90 90" stroke="#8a5a2f" stroke-width="13" stroke-linecap="round"/></svg>`,
  start(ctx) {
    const pool = ['esel', 'hund', 'katze', 'hase', 'ente', 'maus', 'igel', 'frosch', 'schnecke', 'ball', 'auto', 'apfel', 'buch', 'schuh', 'hut', 'karotte', 'pilz', 'schirm', 'schluessel', 'schmetterling', 'tasse', 'teddy', 'stern', 'blume', 'boot'];
    const count = [8, 14, 20][ctx.level - 1]!;
    const things = sample(pool, count);
    const wanted = sample(things, [3, 4, 6][ctx.level - 1]!);
    // Raster mit Versatz: wimmelt, ohne dass sich etwas ganz verdeckt.
    const cols = ctx.level === 1 ? 4 : 5;
    const rows = Math.ceil(count / cols);
    let target = 0;
    let busy = false;
    const ask = () => ctx.say(`Wo ist ${nom(wanted[target]!)}?`);
    const sign = h('div', { class: 'wanted' });
    const els = things.map((id, i) => {
      const inside = (v: number) => Math.min(89, Math.max(11, v));
      const x = inside(((i % cols) + 0.5) * (100 / cols) + rnd(7) - 3);
      const y = inside((Math.floor(i / cols) + 0.5) * (100 / rows) + rnd(7) - 3);
      const el = h('button', { class: 'speck', 'aria-label': named(id).name, style: `left:${x}%;top:${y}%;--tilt:${rnd(30) - 15}deg`, html: art(id) });
      el.addEventListener('click', async () => {
        if (busy) return;
        if (id !== wanted[target]) {
          animate(el, 'nope');
          return void ctx.say(`Das ist ${nom(id)}. Wo ist ${nom(wanted[target]!)}?`);
        }
        busy = true;
        el.classList.add('found');
        el.removeAttribute('data-next');
        sfx.good();
        target++;
        await ctx.say(`${praise()} Du hast ${acc(id)} gefunden.`);
        busy = false;
        if (target === wanted.length) ctx.finish();
        else next();
      });
      return el;
    });
    const next = () => {
      sign.innerHTML = art(wanted[target]!);
      els[things.indexOf(wanted[target]!)]!.setAttribute('data-next', '');
      void ask();
    };
    ctx.stage.append(h('div', { class: 'seek', html: background(pick<BackgroundId>(['wiese', 'zimmer', 'wald'])) }, h('div', { class: 'specks' }, ...els), sign));
    next();
  },
};

const RHYMES: [string, string][] = [
  ['haus', 'maus'], ['hase', 'nase'], ['tisch', 'fisch'], ['hund', 'mund'], ['hose', 'dose'], ['kuh', 'schuh'], ['sonne', 'tonne'],
];

const rhymes: Activity = {
  id: 'reime', title: 'Reimpaare', category: 'spiele', pack: 'entdecker', minLevel: 3,
  icon: `<svg viewBox="0 0 100 100"><g transform="scale(.6)">${art('haus')}</g><g transform="translate(40 40) scale(.6)">${art('maus')}</g></svg>`,
  start(ctx) {
    const rounds = sample(RHYMES, 4);
    const next = (i: number) => {
      const pair = rounds[i];
      if (!pair) return ctx.finish();
      const [a, b] = Math.random() < 0.5 ? pair : ([pair[1], pair[0]] as const);
      const wrong = sample(RHYMES.filter((r) => r !== pair), ctx.level === 3 ? 2 : 1).map((r) => pick(r));
      choose(ctx, [b, ...wrong].map((id) => ({ html: art(id), label: named(id).name, right: id === b })),
        `Was reimt sich auf ${named(a).name}?`, async () => {
          await ctx.say(`${named(a).name}, ${named(b).name}. Das reimt sich!`);
          next(i + 1);
        }, h('div', { class: 'card question', html: art(a) }));
    };
    next(0);
  },
};

const patterns: Activity = {
  id: 'muster', title: 'Muster', category: 'spiele', pack: 'entdecker', minLevel: 3,
  icon: `<svg viewBox="0 0 100 100"><circle cx="18" cy="50" r="15" fill="${COLORS.rot}"/><rect x="37" y="36" width="28" height="28" rx="5" fill="${COLORS.blau}"/><circle cx="84" cy="50" r="15" fill="${COLORS.rot}"/></svg>`,
  start(ctx) {
    const plans = sample([[0, 1], [0, 0, 1], [0, 1, 2], [0, 1, 1]], 3);
    const next = (round: number) => {
      const plan = plans[round];
      if (!plan) return ctx.finish();
      const ids = sample(SHAPE_IDS, 3);
      const length = plan.length === 2 ? 5 : plan.length * 2 + rnd(2);
      const at = (i: number) => ids[plan[i % plan.length]!]!;
      const line = h('div', { class: 'row tight pattern' },
        ...Array.from({ length }, (_, i) => h('span', { html: shape(at(i)) })), h('span', { class: 'gap', text: '?' }));
      const answer = at(length);
      choose(ctx, ids.map((id) => ({ html: shape(id), label: id, right: id === answer })), 'Was kommt als Nächstes?', async () => {
        line.lastElementChild!.innerHTML = shape(answer);
        await ctx.say(praise());
        next(round + 1);
      }, line);
    };
    next(0);
  },
};

const labyrinth: Activity = {
  id: 'labyrinth', title: 'Labyrinth', category: 'spiele', pack: 'entdecker', minLevel: 3,
  icon: '<svg viewBox="0 0 100 100" fill="none" stroke="#0b78a6" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 12 H88 V88 H12 V34 H66 V66 H36 V54"/></svg>',
  start(ctx) {
    const size = [3, 4, 5][ctx.level - 1]!;
    const maze = makeMaze(size);
    const goal = size * size - 1;
    let here = 0;
    const cells = maze.open.map((open, i) => h('div', {
      class: ['cell', !open.has(i + 1) && 'wr', !open.has(i + size) && 'wb', !open.has(i - 1) && 'wl', !open.has(i - size) && 'wt'].filter(Boolean).join(' '),
      'data-cell': i,
      html: i === goal ? art('fisch') : '',
    }));
    const kibi = h('div', { class: 'walker', html: birdSvg() });
    const board = h('div', { class: 'maze', style: `--n:${size}` }, ...cells, kibi);
    const place = () => {
      kibi.style.left = `${((here % size) / size) * 100}%`;
      kibi.style.top = `${(Math.floor(here / size) / size) * 100}%`;
      cells[here]!.classList.add('trail');
      cells.forEach((c) => c.removeAttribute('data-next'));
      if (here !== goal) cells[route(maze, here, goal)[0]!]!.setAttribute('data-next', '');
    };
    const go = (cell: number) => {
      if (here === goal || !maze.open[here]!.has(cell)) return;
      here = cell;
      tone(freq(['C5', 'D5', 'E5', 'G5'][here % 4]!), 0.1, 'glocke', 0.2);
      place();
      if (here === goal) {
        sfx.good();
        void ctx.say('Mmh, ein Fisch! Danke, dass du mir geholfen hast!').then(() => ctx.finish());
      }
    };
    const follow = (e: PointerEvent) => {
      const cell = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('.cell');
      if (cell) go(Number(cell.dataset.cell));
    };
    board.addEventListener('pointerdown', (e) => {
      board.setPointerCapture(e.pointerId);
      follow(e);
    });
    board.addEventListener('pointermove', (e) => e.buttons && follow(e));
    ctx.stage.append(board);
    place();
    void ctx.say('Führ mich mit dem Finger zum Fisch!');
  },
};

export const thinkGames = [memory, soundMemory, seek, rhymes, patterns, labyrinth];
