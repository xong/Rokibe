import type { Activity, Ctx } from '../core/activity';
import { birdSvg } from '../art/bird';
import { ANIMALS } from '../art/animals';
import { acc, accTint, art, cap, COLORS, heap, nom, named, nomTint, PAINTABLE, TINT_IDS, type Tint } from '../art/things';
import { background, type BackgroundId } from '../art/scenes';
import { aim, progress, showMe } from '../core/coach';
import { freq, playMelody, melody, sfx, tone } from '../core/audio';
import { animate, h, pick, rnd, sample, shuffle } from '../core/dom';
import { ramp, variant } from '../core/steps';
import { shape, SHAPE_IDS, SHADOWS } from './drag';
import { makeMaze, route } from './maze';
import { choose, praise } from './simple';

/* ---------- Memory ---------- */

const CARD_BACK = '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="30" fill="#7fdcf0"/><path d="M50 24 Q72 50 50 76 Q28 50 50 24 Z" fill="#fff"/></svg>';

/** Raster je Kartenzahl im Querformat, hochkant wird es gedreht. */
const GRID: Record<number, [cols: number, rows: number]> = { 4: [2, 2], 6: [3, 2], 8: [4, 2], 10: [5, 2], 12: [4, 3], 14: [5, 3], 16: [6, 3], 20: [7, 3] };

interface MemoryRules {
  /** Je Paar ein Schlüssel. */
  keys: string[];
  /** Vorderseite. `twin` ist die zweite Karte des Paars und darf anders aussehen. */
  front: (key: string, twin: boolean) => string;
  reveal?: (key: string) => void;
  matched: (key: string) => string;
  showMs?: number;
}

/** Gemeinsame Spielregel für alle Memory-Arten. */
function memoryGame(ctx: Ctx, { keys, front, reveal = () => {}, matched, showMs = 1300 }: MemoryRules): void {
  const deck = shuffle(keys.flatMap((key) => [{ key, twin: false }, { key, twin: true }]));
  let open: number[] = [];
  let busy = false;
  let left = keys.length;
  const cards = deck.map(({ key, twin }) =>
    h('button', { class: 'flip', 'aria-label': 'Karte' }, h('span', { class: 'face back', html: CARD_BACK }), h('span', { class: 'face front', html: front(key, twin) })));
  const hint = () => {
    cards.forEach((c) => c.removeAttribute('data-next'));
    const free = deck.map((_, i) => i).filter((i) => !cards[i]!.classList.contains('open'));
    const next = open.length === 1 ? free.find((i) => deck[i]!.key === deck[open[0]!]!.key) : free[0];
    if (next !== undefined && !busy) cards[next]!.setAttribute('data-next', '');
  };
  cards.forEach((card, i) => card.addEventListener('click', async () => {
    if (busy || card.classList.contains('open')) return;
    card.classList.add('open');
    sfx.tap();
    open.push(i);
    reveal(deck[i]!.key);
    if (open.length < 2) return hint();
    busy = true;
    hint();
    const [a, b] = open as [number, number];
    open = [];
    if (deck[a]!.key === deck[b]!.key) {
      left--;
      if (!(await ctx.wait(showMs / 2))) return;
      sfx.good();
      animate(cards[a]!, 'hop');
      animate(cards[b]!, 'hop');
      const text = matched(deck[a]!.key);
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
  const [cols, rows] = GRID[deck.length]!;
  ctx.stage.replaceChildren(h('div', { class: 'memory', style: `--c:${cols};--r:${rows}` }, ...cards));
  hint();
}

export const MEMORY_KEYS = [
  'kuh', 'hund', 'katze', 'ente', 'fuchs', 'frosch', 'eule', 'igel', 'maus', 'biene', 'esel', 'apfel', 'auto', 'sonne', 'haus', 'blume', 'pilz',
  'hahn', 'wal', 'schlange', 'brot', 'eis', 'boot', 'schneemann',
];
export const MEMORY_LINES = {
  twice: (id: string) => `Zweimal ${named(id).name}!`,
  tint: (id: string, t: Tint) => `${cap(nomTint(id, t))}!`,
  shadow: (id: string) => `${cap(nom(id))} und sein Schatten!`.replace(/^Die (.*) sein /, 'Die $1 ihr '),
  number: (n: number) => `${['Eins', 'Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs', 'Sieben', 'Acht', 'Neun', 'Zehn'][n - 1]}!`,
};

const memory: Activity = {
  id: 'memory', title: 'Memory', category: 'spiele', pack: 'basis', minLevel: 2, steps: true,
  icon: `<svg viewBox="0 0 100 100"><rect x="6" y="20" width="46" height="62" rx="9" fill="#118fbe" transform="rotate(-8 29 51)"/><rect x="46" y="18" width="48" height="64" rx="9" fill="#fff" stroke="#118fbe" stroke-width="4" transform="rotate(7 70 50)"/><g transform="translate(51 31) scale(.38)">${art('stern')}</g></svg>`,
  start(ctx) {
    const { step } = ctx;
    const pairs = ramp(step, [2, 3, 3, 4, 4, 5, 6, 6, 7, 8, 8, 10]);
    const mode = variant(step, 9, ['bild', 'schatten', 'farbe', 'zahl'] as const);
    void ctx.say({
      bild: 'Finde immer zwei gleiche Bilder!', farbe: 'Schau genau hin! Auch die Farbe muss stimmen.',
      schatten: 'Finde zu jedem Bild den Schatten!', zahl: 'Finde zu jeder Zahl die Sterne!',
    }[mode]);
    if (mode === 'schatten') {
      return memoryGame(ctx, { keys: sample(SHADOWS, Math.min(8, pairs)), front: (k, twin) => (twin ? `<span class="shadow">${art(k)}</span>` : art(k)), matched: MEMORY_LINES.shadow });
    }
    if (mode === 'zahl') {
      return memoryGame(ctx, { keys: sample(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'].slice(0, Math.max(5, pairs)), pairs), front: (k, twin) => (twin ? heap('stern', Number(k)) : `<b class="digit">${k}</b>`), matched: (k) => MEMORY_LINES.number(Number(k)) });
    }
    if (mode === 'farbe') {
      // Wenige Dinge in mehreren Farben, damit wirklich die Farbe entscheidet.
      const keys = sample(PAINTABLE, Math.ceil(pairs / 3)).flatMap((id) => TINT_IDS.map((t) => `${id}-${t}`));
      const parts = (k: string) => k.split('-') as [string, Tint];
      return memoryGame(ctx, { keys: sample(keys, pairs), front: (k) => art(parts(k)[0], COLORS[parts(k)[1]]), matched: (k) => MEMORY_LINES.tint(...parts(k)) });
    }
    memoryGame(ctx, { keys: sample(MEMORY_KEYS, pairs), front: (k) => art(k), matched: MEMORY_LINES.twice });
  },
};

/* ---------- Geräusche-Memory ---------- */

export const SOUND_KINDS: Record<string, { name: string; play: () => void }> = {
  glocke: { name: 'die Glocke', play: () => playMelody(melody('E5 G5 C6:2'), 220, 'glocke', 0.4) },
  trommel: { name: 'die Trommel', play: () => [0, 0.2, 0.4].forEach((t) => tone(100, 0.2, 'trommel', 0.9, t)) },
  floete: { name: 'die Flöte', play: () => playMelody(melody('G5 A5 G5:2'), 240, 'floete', 0.3) },
  rassel: { name: 'die Rassel', play: () => [0, 0.15, 0.3, 0.45].forEach((t) => tone(1, 0.1, 'rassel', 0.5, t)) },
  horn: { name: 'das Horn', play: () => tone(freq('C3'), 0.9, 'horn', 0.5) },
  geige: { name: 'die Geige', play: () => playMelody(melody('D4:2 A4:2'), 280, 'geige', 0.22) },
  wind: { name: 'der Wind', play: () => sfx.wind() },
  blase: { name: 'die Seifenblasen', play: () => [0, 180, 360].forEach((t) => setTimeout(sfx.pop, t)) },
};
const NOTE = '<svg viewBox="0 0 100 100"><path d="M36 74 V22 L78 14 V64" stroke="#fff" stroke-width="8" fill="none" stroke-linejoin="round"/><ellipse cx="26" cy="76" rx="13" ry="10" fill="#fff"/><ellipse cx="68" cy="66" rx="13" ry="10" fill="#fff"/></svg>';

/** Kibi spielt eine Tonfolge auf Blumen vor, das Kind spielt sie nach. */
function echo(ctx: Ctx): void {
  const { step } = ctx;
  const count = ramp(step, [3, 3, 4, 4, 5]);
  const notes = ['C4', 'E4', 'G4', 'A4', 'C5'].slice(0, count);
  const colors = [COLORS.rot, COLORS.gelb, COLORS.blau, COLORS.gruen, COLORS.lila];
  const goal = ramp(step, [3, 3, 4, 4, 5, 6]);
  const tune = Array.from({ length: goal }, () => rnd(count));
  let length = 2;
  let at = 0;
  let listening = false;
  const ring = (i: number) => {
    tone(freq(notes[i]!), 0.6, 'glocke', 0.45);
    animate(flowers[i]!, 'glow');
  };
  const mark = () => flowers.forEach((f, i) => f.toggleAttribute('data-next', listening && i === tune[at]));
  const flowers = notes.map((_, i) => h('button', { class: 'flower tone', 'aria-label': `Ton ${i + 1}`, html: art('blume', colors[i]) }));
  flowers.forEach((f, i) => f.addEventListener('click', async () => {
    if (!listening) return;
    ring(i);
    if (i !== tune[at]) {
      listening = false;
      mark();
      if (await ctx.wait(500)) void perform('Hör noch einmal zu!');
      return;
    }
    progress(f);
    at++;
    if (at < length) return mark();
    listening = false;
    mark();
    if (!(await ctx.wait(600))) return;
    sfx.good();
    if (length === goal) {
      await ctx.say('Du hast alles nachgespielt!');
      return ctx.finish();
    }
    length++;
    void perform(praise());
  }));
  const perform = async (text: string) => {
    await ctx.say(text);
    if (!(await ctx.wait(300))) return;
    for (const i of tune.slice(0, length)) {
      ring(i);
      if (!(await ctx.wait(ramp(step, [800, 700, 600])))) return;
    }
    at = 0;
    listening = true;
    mark();
  };
  ctx.stage.append(h('div', { class: 'meadow' }, h('div', { class: 'row' }, ...flowers)));
  void perform('Hör zu und spiel es nach!');
}

const soundMemory: Activity = {
  id: 'geraeuschememory', title: 'Hören und Merken', category: 'spiele', pack: 'entdecker', minLevel: 3, steps: true,
  icon: `<svg viewBox="0 0 100 100"><rect x="12" y="12" width="76" height="76" rx="16" fill="${COLORS.lila}"/><g transform="translate(20 20) scale(.6)">${NOTE}</g></svg>`,
  start(ctx) {
    if (variant(ctx.step, 3, ['memory', 'nachspielen'] as const) === 'nachspielen') return echo(ctx);
    void ctx.say('Finde zwei Karten, die gleich klingen!');
    // Vorne ist überall dieselbe Note: Hier zählt nur das Hören.
    memoryGame(ctx, {
      keys: sample(Object.keys(SOUND_KINDS), ramp(ctx.step, [2, 3, 3, 4, 4, 5, 6])), front: () => `<span class="notecard">${NOTE}</span>`,
      reveal: (k) => SOUND_KINDS[k]!.play(), matched: (k) => `${cap(SOUND_KINDS[k]!.name)}!`, showMs: 2000,
    });
  },
};

/* ---------- Wimmelbild ---------- */

export const SEEK_POOL = [
  'esel', 'hund', 'katze', 'hase', 'ente', 'maus', 'igel', 'frosch', 'schnecke', 'ball', 'auto', 'apfel', 'buch', 'schuh', 'hut', 'karotte', 'pilz', 'schirm',
  'schluessel', 'schmetterling', 'tasse', 'teddy', 'stern', 'blume', 'boot', 'hahn', 'schlange', 'brot', 'kanne', 'tanne', 'tasche', 'knopf', 'eis',
];
export const SEEK_LINES = {
  where: (id: string, t?: Tint) => `Wo ist ${t ? nomTint(id, t) : nom(id)}?`,
  other: (id: string, t?: Tint) => `Das ist ${t ? nomTint(id, t) : nom(id)}.`,
  found: (id: string, t?: Tint) => `Du hast ${t ? accTint(id, t) : acc(id)} gefunden!`,
};

const seek: Activity = {
  id: 'wimmelbild', title: 'Wimmelbild', category: 'spiele', pack: 'entdecker', minLevel: 2, steps: true,
  icon: `<svg viewBox="0 0 100 100"><circle cx="42" cy="42" r="30" fill="#dff3fb" stroke="#0b78a6" stroke-width="8"/><g transform="translate(22 22) scale(.4)">${art('schmetterling')}</g><path d="M65 65 L90 90" stroke="#8a5a2f" stroke-width="13" stroke-linecap="round"/></svg>`,
  start(ctx) {
    const { step } = ctx;
    const tinted = variant(step, 8, ['ding', 'farbe'] as const) === 'farbe';
    const count = ramp(step, [6, 8, 10, 12, 14, 16, 18, 21, 24, 28]);
    interface Thing { id: string; tint?: Tint }
    const things: Thing[] = tinted
      ? shuffle(sample(PAINTABLE, Math.ceil(count / 4)).flatMap((id) => TINT_IDS.map((tint) => ({ id, tint })))).slice(0, count)
      : sample(SEEK_POOL, count).map((id) => ({ id }));
    const wanted = sample(things, ramp(step, [3, 3, 4, 4, 5, 6]));
    const look = (t: Thing) => art(t.id, t.tint && COLORS[t.tint]);
    // Raster mit Versatz: wimmelt, ohne dass sich etwas ganz verdeckt.
    const tall = ctx.stage.clientHeight > ctx.stage.clientWidth;
    const long = Math.ceil(Math.sqrt(count * 1.7));
    const short = Math.ceil(count / long);
    const [cols, rows] = tall ? [short, long] : [long, short];
    let target = 0;
    let busy = false;
    const sign = h('div', { class: 'wanted' });
    const els = things.map((t, i) => {
      const x = ((i % cols) + 0.5) * (100 / cols) + (rnd(7) - 3) * (4 / cols);
      const y = (Math.floor(i / cols) + 0.5) * (100 / rows) + (rnd(7) - 3) * (4 / rows);
      const el = h('button', { class: 'speck', 'aria-label': named(t.id).name, style: `left:clamp(var(--z) * 0.6, ${x}%, 100% - var(--z) * 0.6);top:clamp(var(--z) * 0.6, ${y}%, 100% - var(--z) * 0.6);--tilt:${rnd(30) - 15}deg`, html: look(t) });
      el.addEventListener('click', async () => {
        if (busy) return;
        const goal = wanted[target]!;
        if (t !== goal) {
          animate(el, 'nope');
          return void ctx.say(`${SEEK_LINES.other(t.id, t.tint)} ${SEEK_LINES.where(goal.id, goal.tint)}`);
        }
        busy = true;
        el.classList.add('found');
        el.removeAttribute('data-next');
        sfx.good();
        target++;
        await ctx.say(`${praise()} ${SEEK_LINES.found(t.id, t.tint)}`);
        busy = false;
        if (target === wanted.length) ctx.finish();
        else next();
      });
      return el;
    });
    const next = () => {
      const goal = wanted[target]!;
      sign.innerHTML = look(goal);
      els[things.indexOf(goal)]!.setAttribute('data-next', '');
      void ctx.say(SEEK_LINES.where(goal.id, goal.tint));
    };
    ctx.stage.append(h('div', { class: 'seek', style: `--cols:${cols};--rows:${rows}`, html: background(pick<BackgroundId>(['wiese', 'zimmer', 'wald', 'fluss'])) }, h('div', { class: 'specks' }, ...els), sign));
    next();
  },
};

/* ---------- Reime ---------- */

export const RHYMES: [string, string][] = [
  ['haus', 'maus'], ['hase', 'nase'], ['tisch', 'fisch'], ['hund', 'mund'], ['hose', 'dose'], ['kuh', 'schuh'], ['sonne', 'tonne'],
  ['boot', 'brot'], ['topf', 'knopf'], ['kanne', 'tanne'], ['flasche', 'tasche'], ['buch', 'tuch'], ['schlange', 'zange'], ['schwein', 'stein'],
  ['wal', 'schal'], ['hahn', 'zahn'],
];
export const RHYME_LINES = {
  ask: (a: string) => `Was reimt sich auf ${named(a).name}?`,
  pair: (a: string, b: string) => `${named(a).name}, ${named(b).name}!`,
  odd: (id: string) => `${named(id).name}!`,
};

const rhymes: Activity = {
  id: 'reime', title: 'Reimpaare', category: 'spiele', pack: 'entdecker', minLevel: 3, steps: true,
  icon: `<svg viewBox="0 0 100 100"><g transform="scale(.6)">${art('haus')}</g><g transform="translate(40 40) scale(.6)">${art('maus')}</g></svg>`,
  start(ctx) {
    const { step } = ctx;
    const mode = variant(step, 6, ['frage', 'stoerer', 'memory'] as const);
    const known = RHYMES.slice(0, ramp(step, [7, 9, 12, 16]));
    if (mode === 'memory') {
      const pairs = sample(known, ramp(step, [2, 3, 3, 4, 5, 6]));
      void ctx.say('Finde immer zwei Bilder, die sich reimen!');
      return memoryGame(ctx, {
        keys: pairs.map((_, i) => String(i)), front: (k, twin) => art(pairs[Number(k)]![twin ? 1 : 0]),
        matched: (k) => RHYME_LINES.pair(...pairs[Number(k)]!), showMs: 1600,
      });
    }
    const rounds = sample(known, ramp(step, [3, 4, 4, 5]));
    const next = (i: number): void => {
      const pair = rounds[i];
      if (!pair) return ctx.finish();
      const others = sample(known.filter((r) => r !== pair), ramp(step, [1, 2, 2, 3, 4])).map((r) => pick(r));
      if (mode === 'stoerer') {
        const odd = others[0]!;
        const question = `${RHYME_LINES.odd(pair[0])} ${RHYME_LINES.odd(odd)} ${RHYME_LINES.odd(pair[1])} Was reimt sich nicht?`;
        return choose(ctx, [...pair, odd].map((id) => ({ html: art(id), label: named(id).name, right: id === odd })), question, async () => {
          await ctx.say(`${praise()} ${RHYME_LINES.pair(...pair)} Das reimt sich!`);
          if (ctx.alive) next(i + 1);
        });
      }
      const [a, b] = Math.random() < 0.5 ? pair : ([pair[1], pair[0]] as const);
      choose(ctx, [b, ...others].map((id) => ({ html: art(id), label: named(id).name, right: id === b })),
        RHYME_LINES.ask(a), async () => {
          await ctx.say(`${RHYME_LINES.pair(a, b)} Das reimt sich!`);
          if (ctx.alive) next(i + 1);
        }, h('div', { class: 'card question', html: art(a) }));
    };
    next(0);
  },
};

/* ---------- Muster ---------- */

const patterns: Activity = {
  id: 'muster', title: 'Muster', category: 'spiele', pack: 'entdecker', minLevel: 3, steps: true,
  icon: `<svg viewBox="0 0 100 100"><circle cx="18" cy="50" r="15" fill="${COLORS.rot}"/><rect x="37" y="36" width="28" height="28" rx="5" fill="${COLORS.blau}"/><circle cx="84" cy="50" r="15" fill="${COLORS.rot}"/></svg>`,
  start(ctx) {
    const { step } = ctx;
    const plans = ramp(step, [
      [[0, 1]], [[0, 1], [0, 0, 1]], [[0, 0, 1], [0, 1, 1]], [[0, 1, 2], [0, 1, 1]], [[0, 1, 2], [0, 0, 1, 1]],
      [[0, 1, 1, 0], [0, 0, 1, 1]], [[0, 1, 0, 2], [0, 1, 2]], [[0, 1, 2, 1], [0, 0, 1, 2]], [[0, 1, 2, 3], [0, 1, 1, 2]],
    ]);
    const rounds = ramp(step, [3, 3, 4, 5]);
    const inMiddle = variant(step, 10, ['ende', 'mitte'] as const) === 'mitte';
    // Formen, Tiere oder dasselbe Ding in verschiedenen Farben.
    const styles: (() => { id: string; html: string }[])[] = [
      () => shuffle(SHAPE_IDS).map((id) => ({ id, html: shape(id) })),
      () => shuffle(ANIMALS).map(({ id }) => ({ id, html: art(id) })),
      () => {
        const id = pick(PAINTABLE);
        return shuffle(Object.entries(COLORS)).map(([name, color]) => ({ id: name, html: art(id, color) }));
      },
    ];
    const next = (round: number): void => {
      if (round === rounds) return ctx.finish();
      const plan = pick(plans);
      const kinds = styles[(step + round) % styles.length]!();
      const length = Math.min(8, plan.length === 2 ? 5 + rnd(2) : plan.length * 2 + (plan.length === 3 ? rnd(2) : 0));
      const at = (i: number) => kinds[plan[i % plan.length]!]!;
      const hole = inMiddle ? plan.length + rnd(length - plan.length) : length;
      const cells = Array.from({ length: length + 1 }, (_, i) => (i === hole ? h('span', { class: 'gap', text: '?' }) : h('span', { html: at(i).html })));
      const answer = at(hole);
      const options = kinds.slice(0, Math.max(new Set(plan).size, ramp(step, [2, 3, 3, 4, 5])));
      choose(ctx, options.map((k) => ({ html: k.html, label: k.id, right: k === answer })), inMiddle ? 'Was fehlt hier?' : 'Was kommt als Nächstes?', async () => {
        cells[hole]!.className = '';
        cells[hole]!.innerHTML = answer.html;
        await ctx.say(praise());
        if (ctx.alive) next(round + 1);
      }, h('div', { class: 'row tight pattern', style: `--n:${cells.length}` }, ...cells));
    };
    next(0);
  },
};

/* ---------- Labyrinth ---------- */

const labyrinth: Activity = {
  id: 'labyrinth', title: 'Labyrinth', category: 'spiele', pack: 'entdecker', minLevel: 3, steps: true,
  icon: '<svg viewBox="0 0 100 100" fill="none" stroke="#0b78a6" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 12 H88 V88 H12 V34 H66 V66 H36 V54"/></svg>',
  start(ctx) {
    const { step, stage } = ctx;
    const [long, short] = ramp(step, [[3, 3], [4, 3], [4, 4], [5, 4], [6, 4], [6, 5], [7, 5], [8, 5], [8, 6], [9, 6]] as const);
    const [cols, rows] = stage.clientHeight > stage.clientWidth ? [short, long] : [long, short];
    const maze = makeMaze(cols, rows);
    const goal = cols * rows - 1;
    // Ab Level 7 liegen Sterne im Labyrinth, die erst eingesammelt werden.
    const stars = new Set(step < 7 ? [] : sample(Array.from({ length: goal - 1 }, (_, i) => i + 1), ramp(step, [1, 1, 2, 2, 3, 4])));
    let here = 0;
    let done = false;
    const cells = maze.open.map((open, i) => h('div', {
      class: ['cell', !open.has(i + 1) && 'wr', !open.has(i + cols) && 'wb', !open.has(i - 1) && 'wl', !open.has(i - cols) && 'wt'].filter(Boolean).join(' '),
      'data-cell': i, html: i === goal ? art('fisch') : stars.has(i) ? art('stern') : '',
    }));
    const kibi = h('div', { class: 'walker', html: birdSvg() });
    const board = h('div', { class: 'maze', style: `--cols:${cols};--rows:${rows}` }, ...cells, kibi);
    const place = () => {
      kibi.style.left = `${((here % cols) / cols) * 100}%`;
      kibi.style.top = `${(Math.floor(here / cols) / rows) * 100}%`;
      cells[here]!.classList.add('trail');
      cells.forEach((c) => c.removeAttribute('data-next'));
      if (done) return;
      const paths = (stars.size ? [...stars] : [goal]).map((to) => route(maze, here, to)).filter((p) => p.length).sort((a, b) => a.length - b.length);
      const next = cells[paths[0]?.[0] ?? here]!;
      next.setAttribute('data-next', '');
      aim(next, () => ({ kind: 'trace', from: kibi, to: (paths[0] ?? []).slice(0, 4).map((c) => cells[c]) }));
    };
    const go = (cell: number) => {
      if (done || !maze.open[here]!.has(cell)) return;
      here = cell;
      if (stars.delete(here)) {
        cells[here]!.replaceChildren();
        sfx.good();
        if (!stars.size) void ctx.say('Alle Sterne! Jetzt zum Fisch!');
      } else tone(freq(['C5', 'D5', 'E5', 'G5'][here % 4]!), 0.1, 'glocke', 0.2);
      if (here === goal) {
        if (stars.size) void ctx.say('Hol erst alle Sterne!');
        else {
          done = true;
          sfx.good();
          void ctx.say('Mmh, ein Fisch! Danke, dass du mir geholfen hast!').then(() => ctx.finish());
        }
      }
      place();
    };
    const follow = (e: PointerEvent) => {
      const cell = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('.cell');
      if (!cell) return;
      // Schnelle Finger überspringen Felder: Kibi läuft kurze Stücke von selbst nach. Durch Wände geht es dabei nie.
      const path = route(maze, here, Number(cell.dataset.cell));
      if (path.length <= 2) path.forEach(go);
    };
    // Gezogen wird immer von Kibi aus.
    let holding = false;
    board.addEventListener('pointerdown', (e) => {
      board.setPointerCapture(e.pointerId);
      const r = kibi.getBoundingClientRect();
      holding = Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) < r.width * 0.9;
      if (!holding) showMe(board);
    });
    board.addEventListener('pointermove', (e) => e.buttons && holding && follow(e));
    stage.append(board);
    place();
    void ctx.say(stars.size ? 'Sammle alle Sterne und führ mich dann zum Fisch!' : 'Führ mich mit dem Finger zum Fisch!');
  },
};

export const thinkGames = [memory, soundMemory, seek, rhymes, patterns, labyrinth];
