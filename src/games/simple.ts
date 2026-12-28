import type { Activity, Ctx } from '../core/activity';
import { ANIMALS } from '../art/animals';
import { art, cap, nom } from '../art/things';
import { freq, sfx, tone } from '../core/audio';
import { animate, h, pick, rnd, sample, shuffle } from '../core/dom';

const PRAISE = ['Super!', 'Toll!', 'Genau!', 'Prima!', 'Ja, richtig!'];
export const praise = (): string => pick(PRAISE);

const bubbles: Activity = {
  id: 'seifenblasen', title: 'Seifenblasen', category: 'spiele', pack: 'basis',
  icon: `<svg viewBox="0 0 100 100"><g fill="#bfeaf7" stroke="#59b9d6" stroke-width="4"><circle cx="40" cy="56" r="30"/><circle cx="76" cy="28" r="17"/><circle cx="80" cy="74" r="11"/></g><g stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"><path d="M22 52 q3 -14 15 -17 M68 25 q2 -6 7 -8"/></g></svg>`,
  start(ctx) {
    const goal = [12, 16, 20][ctx.level - 1]!;
    let popped = 0;
    void ctx.say('Lass die Seifenblasen platzen!');
    const add = (first = false) => {
      if (!ctx.alive || popped >= goal) return;
      const size = 20 + rnd(12);
      const inside = Math.random() < 0.4 ? pick(ANIMALS) : null;
      const b = h('button', {
        class: 'bubble', 'data-next': true, 'aria-label': 'Seifenblase',
        style: `--size:${size}cqmin;left:${rnd(80)}%;--time:${7 + rnd(5)}s;--hue:${rnd(360)}${first ? `;animation-delay:-${rnd(4)}s` : ''}`,
        html: inside ? art(inside.id) : '',
      });
      b.addEventListener('animationend', (e) => {
        if (e.animationName !== 'rise') return;
        b.remove();
        add();
      });
      b.addEventListener('pointerdown', () => {
        if (b.classList.contains('popped')) return;
        b.classList.add('popped');
        b.removeAttribute('data-next');
        sfx.pop();
        popped++;
        ctx.later(() => b.remove(), 250);
        if (popped === goal) ctx.later(() => ctx.finish(), 700);
        else ctx.later(() => add(), 200);
      });
      ctx.stage.append(b);
    };
    for (let i = 0; i < 7; i++) add(true);
  },
};

const sounds: Activity = {
  id: 'werMachtMuh', title: 'Wer macht Muh?', category: 'spiele', pack: 'basis', icon: art('kuh'),
  start(ctx) {
    const loud = ANIMALS.filter((a) => a.call);
    const animals = sample(loud, 4);
    const heard = new Set<string>();
    const cards = animals.map((a) => {
      const card = h('button', { class: 'card big', 'aria-label': a.name, 'data-next': true, html: art(a.id) });
      card.addEventListener('click', async () => {
        animate(card, 'hop');
        card.removeAttribute('data-next');
        heard.add(a.id);
        await ctx.say(`${cap(nom(a.id))} macht: ${a.call}!`);
        if (heard.size === animals.length && ctx.alive) quiz(0);
      });
      return card;
    });
    ctx.stage.append(h('div', { class: 'grid two' }, ...cards));
    void ctx.say('Tippe die Tiere an und hör gut zu!');

    const rounds = [2, 4, 5][ctx.level - 1]!;
    const choices = [2, 3, 4][ctx.level - 1]!;
    let started = false;
    const quiz = (round: number, last = ''): void => {
      if (round === 0 && started) return;
      started = true;
      if (round === rounds) return ctx.finish();
      const options = sample(loud.filter((a) => a.id !== last), choices)
        // Ente und Frosch quaken beide, das wäre unfair.
        .filter((a, _, all) => !(a.id === 'frosch' && all.some((o) => o.id === 'ente')));
      const answer = pick(options);
      choose(ctx, options.map((o) => ({ html: art(o.id), label: o.name, right: o === answer })), `Wer macht ${answer.call}?`, async () => {
        await ctx.say(`${praise()} ${cap(nom(answer.id))} macht ${answer.call}!`);
        quiz(round + 1, answer.id);
      });
    };
  },
};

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
  ctx.stage.replaceChildren(h('div', { class: 'col' }, above ?? null, h('div', { class: 'row' }, ...cards)));
  void ctx.say(question);
}

const peekaboo: Activity = {
  id: 'kuckuck', title: 'Kuckuck!', category: 'spiele', pack: 'basis',
  icon: `<svg viewBox="0 0 100 100"><g transform="translate(20 0) scale(.62)">${art('hase')}</g><g transform="translate(0 22) scale(.98)">${art('busch')}</g></svg>`,
  start(ctx) {
    const rounds = [4, 5, 6][ctx.level - 1]!;
    const spots = ['busch', 'kiste', 'haus', 'stein', 'baum', 'tonne'];
    const friends = shuffle(['hase', 'fuchs', 'maus', 'igel', 'katze', 'baer', 'ente', 'frosch']);
    const next = (round: number) => {
      if (round === rounds) return ctx.finish();
      const hidden = friends[round]!;
      const places = sample(spots, ctx.level === 1 ? 2 : ctx.level === 2 ? 3 : 4);
      const where = rnd(places.length);
      let found = false;
      const els = places.map((place, i) => {
        const el = h('button', { class: `hide${i === where ? ' has' : ''}`, 'aria-label': place, 'data-next': i === where },
          i === where ? h('span', { class: 'friend', html: art(hidden) }) : null, h('span', { class: 'cover', html: art(place) }));
        el.addEventListener('click', async () => {
          if (found) return;
          if (i !== where) {
            animate(el, 'nope');
            sfx.knock();
            return;
          }
          found = true;
          el.removeAttribute('data-next');
          el.classList.add('open');
          sfx.good();
          await ctx.say(`Kuckuck! Da ist ${nom(hidden)}!`);
          next(round + 1);
        });
        return el;
      });
      ctx.stage.replaceChildren(h('div', { class: `row hides level${ctx.level}` }, ...els));
      void ctx.say(round === 0 ? 'Wer versteckt sich da?' : 'Und wer ist das?');
    };
    next(0);
  },
};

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

const counting: Activity = {
  id: 'zaehlen', title: 'Zählen im Garten', category: 'spiele', pack: 'basis', minLevel: 2, icon: art('apfel'),
  start(ctx) {
    const words = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn'];
    const max = [3, 5, 10][ctx.level - 1]!;
    const SPOTS = [[26, 24], [46, 12], [66, 20], [18, 42], [38, 34], [58, 38], [80, 38], [30, 54], [50, 54], [70, 56]] as const;
    const goals = sample(Array.from({ length: max - 1 }, (_, i) => i + 2), Math.min(3, max - 1)).sort((a, b) => a - b);
    const next = (round: number) => {
      const goal = goals[round];
      if (!goal) return ctx.finish();
      const total = Math.min(10, goal + (ctx.level > 1 ? 1 + rnd(2) : 0));
      let picked = 0;
      const basket = h('div', { class: 'basket' });
      const number = h('div', { class: 'number', text: String(goal) });
      const apples = sample(SPOTS, total).map(([x, y]) => {
        const a = h('button', { class: 'apple', 'aria-label': 'Apfel', 'data-next': true, style: `left:${x}%;top:${y}%`, html: art('apfel') });
        a.addEventListener('click', async () => {
          if (picked >= goal || a.classList.contains('gone')) return;
          a.classList.add('gone');
          a.removeAttribute('data-next');
          basket.append(h('span', { html: art('apfel') }));
          picked++;
          tone(freq(['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5'][picked - 1]!), 0.3);
          if (picked < goal) return void ctx.say(`${cap(words[picked]!)}!`);
          apples.forEach((el) => el.removeAttribute('data-next'));
          await ctx.say(`${cap(words[picked]!)}! Das sind ${words[goal]} Äpfel. ${praise()}`);
          next(round + 1);
        });
        return a;
      });
      ctx.stage.replaceChildren(h('div', { class: 'split' },
        h('div', { class: 'appletree', html: art('baum') }, ...apples),
        h('div', { class: 'col' }, number, basket)));
      void ctx.say(`Pflücke ${words[goal]} Äpfel!`);
    };
    next(0);
  },
};

export const simpleGames = [bubbles, sounds, peekaboo, meadow, counting];
