import type { Activity, Ctx } from '../core/activity';
import { ANIMALS } from '../art/animals';
import { art, cap, COLORS, heap, nom, TINT_IDS, type Tint } from '../art/things';
import { freq, sfx, tone } from '../core/audio';
import { animate, h, pick, rnd, sample, shuffle } from '../core/dom';
import { ramp, variant } from '../core/steps';

export const PRAISE = ['Super!', 'Toll!', 'Genau!', 'Prima!', 'Ja, richtig!'];
export const praise = (): string => pick(PRAISE);

/** Zahlwörter von null bis zehn. */
export const NUMBERS = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn'];
const SCALE = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5'];
const range = (n: number, from = 1) => Array.from({ length: n }, (_, i) => i + from);

/* ---------- Seifenblasen ---------- */

const TINT_NAMES: Record<Tint, string> = { rot: 'roten', blau: 'blauen', gelb: 'gelben', gruen: 'grünen' };
const HUES: Record<Tint, number> = { rot: 0, blau: 215, gelb: 50, gruen: 125 };
const BUBBLE_FRIENDS = ['frosch', 'katze', 'ente', 'biene', 'fisch', 'maus', 'schmetterling', 'stern'];
const FRIEND_PLURAL: Record<string, string> = {
  frosch: 'Frösche', katze: 'Katzen', ente: 'Enten', biene: 'Bienen', fisch: 'Fische', maus: 'Mäuse', schmetterling: 'Schmetterlinge', stern: 'Sterne',
};
export const BUBBLE_LINES = {
  alle: () => 'Lass die Seifenblasen platzen!',
  farbe: (t: Tint) => `Nur die ${TINT_NAMES[t]} Blasen!`,
  freund: (id: string) => `Nur die Blasen mit den ${FRIEND_PLURAL[id]!.replace(/e$/, 'en')}!`,
  zahl: () => 'Der Reihe nach! Fang mit der Eins an.',
};

const bubbles: Activity = {
  id: 'seifenblasen', title: 'Seifenblasen', category: 'spiele', pack: 'basis', steps: true,
  icon: `<svg viewBox="0 0 100 100"><g fill="#bfeaf7" stroke="#59b9d6" stroke-width="4"><circle cx="40" cy="56" r="30"/><circle cx="76" cy="28" r="17"/><circle cx="80" cy="74" r="11"/></g><g stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"><path d="M22 52 q3 -14 15 -17 M68 25 q2 -6 7 -8"/></g></svg>`,
  start(ctx) {
    const { step } = ctx;
    const mode = variant(step, 4, step < 9 ? (['alle', 'farbe', 'freund'] as const) : (['alle', 'farbe', 'freund', 'zahl'] as const));
    const goal = mode === 'alle' ? ramp(step, [8, 12, 16, 20, 24]) : mode === 'zahl' ? ramp(step, [4, 5, 6, 8, 10]) : ramp(step, [5, 6, 8, 10, 12]);
    const seconds = ramp(step, [11, 10, 9, 8, 7, 6]);
    const tint = pick(TINT_IDS);
    const friend = pick(BUBBLE_FRIENDS);
    let popped = 0;
    void ctx.say(mode === 'farbe' ? BUBBLE_LINES.farbe(tint) : mode === 'freund' ? BUBBLE_LINES.freund(friend) : BUBBLE_LINES[mode]());

    const wanted = () => ctx.stage.querySelectorAll('.bubble[data-next]').length;
    const mark = () => {
      if (mode === 'zahl') ctx.stage.querySelectorAll('.bubble').forEach((b) => b.toggleAttribute('data-next', b.textContent === String(popped + 1) && !b.classList.contains('popped')));
    };
    const add = (first = false) => {
      if (!ctx.alive || popped >= goal) return;
      const size = ramp(step, [26, 24, 22, 20, 18]) + rnd(8);
      // Drei passende Blasen sind immer unterwegs, damit niemand lange warten muss.
      const right = mode === 'alle' || wanted() < 3 || Math.random() < 0.35;
      let inside: string | null = null;
      let hue = rnd(360);
      let number = 0;
      if (mode === 'alle' && Math.random() < 0.4) inside = pick(ANIMALS).id;
      if (mode === 'farbe') hue = HUES[right ? tint : pick(TINT_IDS.filter((t) => t !== tint))];
      if (mode === 'freund') inside = right ? friend : pick(BUBBLE_FRIENDS.filter((f) => f !== friend));
      if (mode === 'zahl') {
        const shown = new Set([...ctx.stage.querySelectorAll('.bubble:not(.popped)')].map((b) => Number(b.textContent)));
        number = range(goal - popped, popped + 1).find((n) => !shown.has(n)) ?? 0;
        if (!number) return;
      }
      const b = h('button', {
        class: `bubble${mode === 'farbe' ? ' strong' : ''}`, 'aria-label': 'Seifenblase', 'data-next': mode !== 'zahl' && right,
        style: `--size:${size}cqmin;left:${rnd(80)}%;--time:${seconds + rnd(4)}s;--hue:${hue};animation-delay:-${first ? rnd(5) : 1}s`,
        html: number ? `<span class="digit">${number}</span>` : inside ? art(inside) : '',
      });
      b.addEventListener('animationend', (e) => {
        if (e.animationName !== 'rise') return;
        b.remove();
        add();
        mark();
      });
      b.addEventListener('pointerdown', () => {
        if (b.classList.contains('popped') || popped >= goal) return;
        if (number ? number !== popped + 1 : !right) {
          sfx.hmm();
          return animate(b.firstElementChild ?? b, 'wobble');
        }
        b.classList.add('popped');
        b.removeAttribute('data-next');
        sfx.pop();
        popped++;
        if (number) void ctx.say(`${cap(NUMBERS[number]!)}!`);
        mark();
        ctx.later(() => b.remove(), 250);
        if (popped === goal) ctx.later(() => ctx.finish(), 700);
        else ctx.later(() => {
          add();
          mark();
        }, 200);
      });
      ctx.stage.append(b);
    };
    for (let i = 0; i < (mode === 'zahl' ? Math.min(goal, 7) : ramp(step, [6, 7, 8, 9])); i++) add(true);
    mark();
  },
};

/* ---------- Fragen mit antippbaren Antworten ---------- */

/** Spalten für n Karten im Hochformat. */
const TALL: Record<number, number> = { 1: 1, 2: 2, 3: 3, 4: 2, 5: 3, 6: 3 };
/** Raster der Antwortkarten für CSS. Steht darüber noch ein Bild, bleibt es quer bei einer Reihe. */
function answerGrid(n: number, above = false): string {
  const wide = above || n < 5 ? n : 3;
  return `--wide:${wide};--wrows:${Math.ceil(n / wide)};--tall:${TALL[n]};--rows:${Math.ceil(n / TALL[n]!)}`;
}

/** Eine Frage mit antippbaren Antworten. Falsche Antworten kosten nichts, sie wackeln nur. */
export function choose(
  ctx: Ctx,
  options: { html: string; label: string; right: boolean }[],
  question: string,
  onRight: () => void,
  above?: HTMLElement,
): void {
  let done = false;
  const cards = shuffle(options).map((o) => {
    const card = h('button', { class: 'card big', 'aria-label': o.label, html: o.html, 'data-next': o.right });
    card.addEventListener('click', () => {
      if (done) return;
      if (o.right) {
        done = true;
        card.removeAttribute('data-next');
        card.classList.add('right');
        sfx.good();
        onRight();
      } else {
        sfx.hmm();
        animate(card, 'nope');
        void ctx.say(question);
      }
    });
    return card;
  });
  ctx.stage.replaceChildren(h('div', { class: 'col' }, above ?? null,
    h('div', { class: `row answers${above ? ' below' : ''}`, style: answerGrid(options.length, !!above) }, ...cards)));
  void ctx.say(question);
}

/* ---------- Wer macht Muh? ---------- */

const LOUD = ANIMALS.filter((a) => a.call);
export const SOUND_LINES = {
  shows: (id: string) => `${cap(nom(id))} macht ${LOUD.find((a) => a.id === id)!.call}!`,
  who: (id: string) => `Wer macht ${LOUD.find((a) => a.id === id)!.call}?`,
};
export const LOUD_IDS = LOUD.map((a) => a.id);

/** Ente und Frosch quaken beide, das wäre unfair. */
const fairAnimals = (n: number, without = ''): string[] => {
  const ids = shuffle(LOUD_IDS.filter((id) => id !== without));
  const drop = ids.indexOf('ente') < ids.indexOf('frosch') ? 'frosch' : 'ente';
  return ids.filter((id) => id !== drop).slice(0, n);
};

const sounds: Activity = {
  id: 'werMachtMuh', title: 'Wer macht Muh?', category: 'spiele', pack: 'basis', icon: art('kuh'), steps: true,
  start(ctx) {
    const { step } = ctx;
    const mode = step <= 2 ? 'kennenlernen' : variant(step, 7, ['quiz', 'folge'] as const);
    const choices = ramp(step, [2, 2, 3, 3, 4, 4, 5, 6]);

    /** Kibi macht mehrere Laute nach, das Kind tippt die Tiere in dieser Reihenfolge an. */
    const sequence = (round: number, last = 0): void => {
      if (round === last) return ctx.finish();
      const ids = fairAnimals(Math.max(3, choices));
      const order = sample(ids, Math.min(ids.length, ramp(step, [2, 2, 2, 3, 3, 4])));
      const question = `Hör gut zu! ${order.map((id) => `${LOUD.find((a) => a.id === id)!.call}!`).join(' ')}`;
      let at = 0;
      const cards = ids.map((id) => {
        const card = h('button', { class: 'card big', 'aria-label': id, html: art(id), 'data-next': id === order[0] });
        card.addEventListener('click', async () => {
          if (at >= order.length) return;
          if (id !== order[at]) {
            animate(card, 'nope');
            sfx.hmm();
            return void ctx.say(question);
          }
          at++;
          card.classList.add('right');
          cards.forEach((c, i) => c.toggleAttribute('data-next', ids[i] === order[at]));
          sfx.good();
          if (at < order.length) return;
          await ctx.say(praise());
          if (ctx.alive) sequence(round + 1, last);
        });
        return card;
      });
      ctx.stage.replaceChildren(h('div', { class: 'col' }, h('div', { class: 'row answers', style: answerGrid(ids.length) }, ...cards)));
      void ctx.say(question);
    };
    const quiz = (round: number, last = ''): void => {
      if (round === 0) return ctx.finish();
      const ids = fairAnimals(choices, last);
      const answer = pick(ids);
      choose(ctx, ids.map((id) => ({ html: art(id), label: id, right: id === answer })), SOUND_LINES.who(answer), async () => {
        await ctx.say(`${praise()} ${SOUND_LINES.shows(answer)}`);
        if (ctx.alive) quiz(round - 1, answer);
      });
    };
    const rounds = ramp(step, [2, 3, 4, 5]);
    if (mode === 'quiz') return quiz(rounds);
    if (mode === 'folge') return sequence(0, ramp(step, [2, 3, 3]));

    // Zum Einstieg erst alle Tiere anhören, dann raten.
    const ids = fairAnimals(4);
    const heard = new Set<string>();
    let asked = false;
    ctx.stage.append(h('div', { class: 'grid two' }, ...ids.map((id) => {
      const card = h('button', { class: 'card big', 'aria-label': id, 'data-next': true, html: art(id) });
      card.addEventListener('click', async () => {
        animate(card, 'hop');
        card.removeAttribute('data-next');
        heard.add(id);
        await ctx.say(SOUND_LINES.shows(id));
        if (heard.size < ids.length || asked || !ctx.alive) return;
        asked = true;
        quiz(rounds);
      });
      return card;
    })));
    void ctx.say('Tippe die Tiere an und hör gut zu!');
  },
};

/* ---------- Kuckuck ---------- */

export const HIDERS = ['hase', 'fuchs', 'maus', 'igel', 'katze', 'baer', 'ente', 'frosch', 'hund', 'schwein', 'eule', 'esel', 'schaf', 'kuh'];
export const PEEK_LINES = {
  found: (id: string) => `Kuckuck! Da ist ${nom(id)}!`,
  where: (id: string) => `Wo ist ${nom(id)}?`,
  other: (id: string) => `Das ist ${nom(id)}.`,
};

const peekaboo: Activity = {
  id: 'kuckuck', title: 'Kuckuck!', category: 'spiele', pack: 'basis', steps: true,
  icon: `<svg viewBox="0 0 100 100"><g transform="translate(20 0) scale(.62)">${art('hase')}</g><g transform="translate(0 22) scale(.98)">${art('busch')}</g></svg>`,
  start(ctx) {
    const { step } = ctx;
    const mode = variant(step, 6, ['suchen', 'wer', 'huetchen'] as const);
    const spots = ['busch', 'kiste', 'haus', 'stein', 'baum', 'tonne'];
    const rounds = mode === 'suchen' ? ramp(step, [3, 4, 5, 6]) : ramp(step, [2, 3, 3, 4]);
    const places = mode === 'huetchen' ? ramp(step, [2, 3, 3, 4]) : ramp(step, [2, 2, 3, 3, 4, 5, 6]);
    const friends = shuffle(HIDERS);

    /** Baut die Verstecke. `inside[i]` sitzt in Versteck i. */
    const build = (covers: string[], inside: (string | null)[], where: number, tap: (i: number, el: HTMLElement) => void) => {
      const els = covers.map((cover, i) => {
        const el = h('button', { class: 'hide', 'aria-label': 'Versteck', 'data-next': i === where },
          inside[i] ? h('span', { class: 'friend', html: art(inside[i]!) }) : null, h('span', { class: 'cover', html: art(cover) }));
        el.addEventListener('click', () => tap(i, el));
        return el;
      });
      ctx.stage.replaceChildren(h('div', { class: `row hides${step <= 3 ? ' peeking' : ''}`, style: `--n:${covers.length}` }, ...els));
      return els;
    };
    const reveal = async (el: HTMLElement, id: string, round: number) => {
      el.removeAttribute('data-next');
      el.classList.add('open');
      sfx.good();
      await ctx.say(PEEK_LINES.found(id));
      if (ctx.alive) next(round + 1);
    };

    const next = (round: number): void => {
      if (round === rounds) return ctx.finish();
      const friend = friends[round]!;
      let done = false;
      if (mode === 'suchen') {
        const where = rnd(places);
        build(sample(spots, places), range(places, 0).map((i) => (i === where ? friend : null)), where, (i, el) => {
          if (done) return;
          if (i !== where) {
            animate(el, 'nope');
            return sfx.knock();
          }
          done = true;
          void reveal(el, friend, round);
        });
        return void ctx.say(round === 0 ? 'Wer versteckt sich da?' : 'Und wer ist das?');
      }
      if (mode === 'wer') {
        // Überall sitzt jemand. Gesucht ist ein bestimmtes Tier.
        const inside = shuffle([friend, ...sample(friends.filter((f) => f !== friend), places - 1)]);
        build(sample(spots, places), inside, inside.indexOf(friend), (i, el) => {
          if (done || el.classList.contains('open')) return;
          if (inside[i] === friend) {
            done = true;
            return void reveal(el, friend, round);
          }
          el.classList.add('open');
          sfx.pop();
          void ctx.say(`${PEEK_LINES.other(inside[i]!)} ${PEEK_LINES.where(friend)}`);
          ctx.later(() => el.classList.remove('open'), 2600);
        });
        return void ctx.say(PEEK_LINES.where(friend));
      }
      void shuffleBoxes(friend, round);
    };

    /** Hütchenspiel: Das Tier verschwindet in einer Kiste, dann tauschen die Kisten die Plätze. */
    const shuffleBoxes = async (friend: string, round: number) => {
      const where = rnd(places);
      let ready = false;
      const colors = Object.values(COLORS);
      const els = build(range(places).map(() => 'kiste'), range(places, 0).map((i) => (i === where ? friend : null)), -1, (i, el) => {
        if (!ready) return;
        if (i !== where) {
          animate(el, 'nope');
          return sfx.knock();
        }
        ready = false;
        void reveal(el, friend, round);
      });
      els.forEach((el) => el.style.setProperty('--c', colors[4]!));
      els[where]!.classList.add('open');
      if (!(await ctx.say(`Pass gut auf! ${PEEK_LINES.other(friend)}`)) && !ctx.alive) return;
      els[where]!.classList.remove('open');
      if (!(await ctx.wait(700))) return;
      const slot = range(places, 0); // slot[i] = Platz von Kiste i
      const pace = ramp(step, [900, 800, 700, 600, 500]);
      for (let k = 0; k < ramp(step, [1, 2, 3, 4, 5, 6]) + round; k++) {
        const [a, b] = sample(range(places, 0), 2) as [number, number];
        [slot[a], slot[b]] = [slot[b]!, slot[a]!];
        els.forEach((el, i) => {
          el.style.transition = `translate ${pace}ms ease-in-out`;
          el.style.translate = `calc(${slot[i]! - i} * (100% + 4cqmin)) 0`;
        });
        sfx.tap();
        if (!(await ctx.wait(pace + 120))) return;
      }
      ready = true;
      els[where]!.setAttribute('data-next', '');
      void ctx.say(PEEK_LINES.where(friend));
    };
    next(0);
  },
};

/* ---------- Klangwiese ---------- */

const meadow: Activity = {
  id: 'klangwiese', title: 'Klangwiese', category: 'spiele', pack: 'basis', freeSeconds: 60,
  icon: art('blume', '#f58a3a'),
  start(ctx) {
    const notes = ['C4', 'D4', 'E4', 'G4', 'A4', 'C5', 'D5', 'E5'];
    const colors = ['#e5484d', '#f58a3a', '#f7c325', '#4fae3f', '#3bb3b0', '#3b8fe0', '#8a63cf', '#ee6fa3'];
    const actions = new Map<Element, () => void>();
    const flowers = notes.map((note, i) => {
      const el = h('div', { class: 'flower', role: 'button', 'aria-label': `Ton ${i + 1}`, style: `--lift:${(i % 2) * 8}cqmin`, html: art('blume', colors[i]) });
      actions.set(el, () => tone(freq(note), 0.8, 'glocke', 0.45));
      return el;
    });
    const drums = ([['frosch', 'trommel'], ['biene', 'rassel'], ['schnecke', 'horn'], ['eule', 'floete']] as const).map(([id, voice]) => {
      const el = h('div', { class: 'flower drum', role: 'button', 'aria-label': id, html: art(id) });
      const f = voice === 'horn' ? freq('C3') : freq('G4');
      actions.set(el, () => tone(f, 0.5, voice, voice === 'trommel' ? 0.8 : 0.35));
      return el;
    });
    // Auch Wischen über die Wiese macht Musik, mit mehreren Fingern gleichzeitig.
    const under = new Map<number, Element | null>();
    const touch = (e: PointerEvent) => {
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('.flower') ?? null;
      if (el === under.get(e.pointerId)) return;
      under.set(e.pointerId, el);
      if (!el) return;
      actions.get(el)?.();
      animate(el, 'hop');
    };
    const field = h('div', { class: 'meadow' }, h('div', { class: 'row tight' }, ...flowers), h('div', { class: 'row' }, ...drums));
    field.addEventListener('pointerdown', (e) => {
      field.setPointerCapture(e.pointerId);
      touch(e);
    });
    field.addEventListener('pointermove', (e) => under.has(e.pointerId) && touch(e));
    for (const type of ['pointerup', 'pointercancel'] as const) field.addEventListener(type, (e) => under.delete(e.pointerId));
    ctx.stage.append(field);
    void ctx.say('Hier macht alles Musik. Tippe auf die Blumen!');
  },
};

/* ---------- Zählen ---------- */

/** Zählbare Dinge mit Mehrzahl. */
export const COUNTABLE: Record<string, string> = {
  apfel: 'Äpfel', ball: 'Bälle', blume: 'Blumen', stern: 'Sterne', fisch: 'Fische', pilz: 'Pilze', ente: 'Enten', auto: 'Autos',
};
export const COUNT_LINES = {
  pick: (n: number) => `Pflücke ${NUMBERS[n]} Äpfel!`,
  these: (n: number, id: string) => (n === 1 ? `Das ist ${nom(id).replace(/^der|^das/, 'ein').replace(/^die/, 'eine')}.` : `Das sind ${NUMBERS[n]} ${COUNTABLE[id]}.`),
  howMany: (id: string) => `Wie viele ${COUNTABLE[id]} sind das?`,
  plus: (a: number, b: number) => `${cap(NUMBERS[a]!)} plus ${NUMBERS[b]}. Wie viele sind das zusammen?`,
  sum: (a: number, b: number) => `${cap(NUMBERS[a]!)} plus ${NUMBERS[b]} sind ${NUMBERS[a + b]}!`,
};

const counting: Activity = {
  id: 'zaehlen', title: 'Zählen im Garten', category: 'spiele', pack: 'basis', minLevel: 2, icon: art('apfel'), steps: true,
  start(ctx) {
    const { step } = ctx;
    const mode = variant(step, 4, step < 12 ? (['pfluecken', 'wieviele', 'mehr'] as const) : (['pfluecken', 'wieviele', 'plus', 'mehr'] as const));
    const max = ramp(step, [3, 4, 5, 6, 7, 8, 9, 10]);
    const rounds = ramp(step, [2, 3, 3, 4]);
    const group = (id: string, n: number) => h('div', { class: 'card question', html: heap(id, n) });
    const digits = (answer: number, limit: number) => {
      const n = Math.min(limit, ramp(step, [2, 3, 3, 4]));
      const near = range(limit).filter((x) => x !== answer).sort((a, b) => Math.abs(a - answer) - Math.abs(b - answer) || Math.random() - 0.5);
      return [answer, ...near.slice(0, n - 1)].map((x) => ({ html: `<b class="digit">${x}</b>`, label: String(x), right: x === answer }));
    };

    const orchard = (round: number): void => {
      if (round === rounds) return ctx.finish();
      const SPOTS = [[26, 24], [46, 12], [66, 20], [18, 42], [38, 34], [58, 38], [80, 38], [30, 54], [50, 54], [70, 56]] as const;
      const goal = Math.max(2, max - rounds + 1 + round);
      const total = Math.min(10, goal + ramp(step, [0, 1, 2, 3]));
      let picked = 0;
      const basket = h('div', { class: 'basket' });
      const apples = sample(SPOTS, total).map(([x, y]) => {
        const a = h('button', { class: 'apple', 'aria-label': 'Apfel', 'data-next': true, style: `left:${x}%;top:${y}%`, html: art('apfel') });
        a.addEventListener('click', async () => {
          if (picked >= goal || a.classList.contains('gone')) return;
          a.classList.add('gone');
          a.removeAttribute('data-next');
          basket.append(h('span', { html: art('apfel') }));
          picked++;
          tone(freq(SCALE[picked - 1]!), 0.3);
          if (picked < goal) return void ctx.say(`${cap(NUMBERS[picked]!)}!`);
          apples.forEach((el) => el.removeAttribute('data-next'));
          await ctx.say(`${cap(NUMBERS[picked]!)}! ${COUNT_LINES.these(goal, 'apfel')} ${praise()}`);
          if (ctx.alive) orchard(round + 1);
        });
        return a;
      });
      ctx.stage.replaceChildren(h('div', { class: 'split' },
        h('div', { class: 'appletree', html: art('baum') }, ...apples),
        h('div', { class: 'col' }, h('div', { class: 'number', text: String(goal) }), basket)));
      void ctx.say(COUNT_LINES.pick(goal));
    };
    const howMany = (round: number, last = 0): void => {
      if (round === rounds) return ctx.finish();
      const id = pick(Object.keys(COUNTABLE));
      const n = pick(range(max).filter((x) => x !== last));
      choose(ctx, digits(n, Math.max(3, max)), COUNT_LINES.howMany(id), async () => {
        await ctx.say(`${praise()} ${COUNT_LINES.these(n, id)}`);
        if (ctx.alive) howMany(round + 1, n);
      }, group(id, n));
    };
    const plus = (round: number): void => {
      if (round === rounds) return ctx.finish();
      const id = pick(Object.keys(COUNTABLE));
      const a = 1 + rnd(Math.min(5, max - 1));
      const b = 1 + rnd(Math.min(5, max - a));
      choose(ctx, digits(a + b, max), COUNT_LINES.plus(a, b), async () => {
        await ctx.say(COUNT_LINES.sum(a, b));
        if (ctx.alive) plus(round + 1);
      }, h('div', { class: 'row tight sum' }, group(id, a), h('b', { class: 'sign', text: '+' }), group(id, b)));
    };
    const more = (round: number): void => {
      if (round === rounds) return ctx.finish();
      const id = pick(Object.keys(COUNTABLE));
      const gap = ramp(step, [3, 2, 2, 1]);
      const b = 1 + rnd(Math.max(1, max - gap));
      const a = Math.min(10, b + gap);
      choose(ctx, [a, b].map((n) => ({ html: heap(id, n), label: String(n), right: n === a })), 'Wo sind mehr?', async () => {
        await ctx.say(`${praise()} ${COUNT_LINES.these(a, id)}`);
        if (ctx.alive) more(round + 1);
      });
    };
    ({ pfluecken: orchard, wieviele: howMany, plus, mehr: more })[mode](0);
  },
};

export const simpleGames = [bubbles, sounds, peekaboo, meadow, counting];
