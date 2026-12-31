import { describe, expect, it } from 'vitest';
import { nom, acc } from '../src/art/things';
import { ExitGesture } from '../src/core/exitGesture';
import { isUnlocked } from '../src/core/packs';
import { allowedMs, dayKey, grantMinutes, isOver, PlayClock, rollDay } from '../src/core/playTime';
import { addTurnTime, gameEnded, newTurns, nextKid, shareLimit, startTurn, whatNext, type Turns } from '../src/core/turns';
import type { Profile } from '../src/core/store';
import { nextStep, openStep, ramp, stepAfter, stepDone, STEPS, variant } from '../src/core/steps';
import { makeMaze, route } from '../src/games/maze';

const kid = (over: Partial<Profile> = {}): Profile => ({
  id: 'a', name: '', age: 3, animal: 'hase', limitMin: 20, extraMin: 0, usedDay: '2026-1-1', usedMs: 0,
  stickers: [], placed: [], showAll: false, progress: {}, known: {}, allLevels: false, colored: {}, ...over,
});

describe('Ecken-Geste (wie in Romevi)', () => {
  const [tl, tr, bl, br] = [{ x: 20, y: 30 }, { x: 980, y: 30 }, { x: 20, y: 1970 }, { x: 980, y: 1970 }];
  const run = (g: ExitGesture, from: number, to: number) => {
    const events: string[] = [];
    for (let t = from; t <= to; t += 50) {
      const e = g.tick(t);
      if (e !== 'none') events.push(e);
    }
    return events;
  };
  const touch = (g: ExitGesture, now: number, ...t: { x: number; y: number }[]) => g.onTouches(t, 1000, 2000, 200, now);

  it('beide Diagonalen nacheinander beenden', () => {
    const g = new ExitGesture();
    touch(g, 0, tl, br);
    expect(run(g, 0, 2500)).toEqual(['first']);
    touch(g, 2500);
    touch(g, 3500, bl, tr);
    expect(run(g, 3500, 6000)).toEqual(['complete']);
    expect(g.isRunning).toBe(false);
  });
  it('eine Diagonale dauerhaft oder doppelt beendet nicht', () => {
    const g = new ExitGesture();
    touch(g, 0, tl, br);
    expect(run(g, 0, 60_000)).toEqual(['first']);
    touch(g, 60_100);
    touch(g, 60_200, tl, br);
    expect(run(g, 60_200, 70_000)).toEqual([]);
  });
  it('zu kurzes Halten zählt nicht, nach langer Pause beginnt sie von vorn', () => {
    const g = new ExitGesture();
    touch(g, 0, tl, br);
    expect(run(g, 0, 1900)).toEqual([]);
    run(g, 1950, 2000);
    touch(g, 2000);
    run(g, 2000, 7100);
    expect(g.firstDone).toBeNull();
  });
  it('andere Griffe zählen nicht', () => {
    for (const wrong of [[tl, tr], [tl, bl], [tl], [tl, br, { x: 500, y: 1000 }], [tl, { x: 500, y: 1000 }]]) {
      const g = new ExitGesture();
      touch(g, 0, ...wrong);
      expect(g.isRunning).toBe(false);
    }
  });
});

describe('Spielzeit', () => {
  it('endet genau am Limit, unbegrenzt nie', () => {
    expect(isOver(kid({ usedMs: 20 * 60_000 - 1 }))).toBe(false);
    expect(isOver(kid({ usedMs: 20 * 60_000 }))).toBe(true);
    expect(isOver(kid({ limitMin: 0, usedMs: 1e12 }))).toBe(false);
  });
  it('mehr Zeit zählt ab jetzt, auch nach langem Überziehen', () => {
    const p = kid({ usedMs: 35 * 60_000 });
    grantMinutes(p, 10);
    expect(allowedMs(p) - p.usedMs).toBe(10 * 60_000);
  });
  it('beginnt am nächsten Tag neu', () => {
    const p = kid({ usedMs: 99, extraMin: 10 });
    rollDay(p, '2026-1-1');
    expect(p.usedMs).toBe(99);
    rollDay(p, dayKey(new Date(2026, 0, 2)));
    expect([p.usedMs, p.extraMin]).toEqual([0, 0]);
  });
  it('zählt Pausen und Standby nicht mit', () => {
    const p = kid();
    const c = new PlayClock();
    c.tick(p, 0, true);
    c.tick(p, 1000, true);
    c.tick(p, 2000, false);
    c.tick(p, 9000, true);
    c.tick(p, 10_000, true);
    c.tick(p, 9_999_000, true);
    expect(p.usedMs).toBe(2000);
  });
});

it('Labyrinth: jede Zelle ist über offene Wege erreichbar', () => {
  for (let i = 0; i < 200; i++) {
    const m = makeMaze(6, 4);
    for (let cell = 1; cell < 24; cell++) {
      let here = 0;
      for (const step of route(m, 0, cell)) {
        expect(m.open[here]!.has(step)).toBe(true);
        here = step;
      }
      expect(here).toBe(cell);
    }
  }
});

it('Kostenpflichtige Pakete sind bis zum Kauf gesperrt', () => {
  expect(isUnlocked('entdecker', { entdecker: { free: false } })).toBe(false);
  expect(isUnlocked('entdecker', { entdecker: { free: true } })).toBe(true);
});

it('Artikel stimmen', () => {
  expect([nom('hase'), acc('hase'), acc('ball'), acc('katze'), nom('haus')]).toEqual(['der Hase', 'den Hasen', 'den Ball', 'die Katze', 'das Haus']);
});

describe('Abwechselnd spielen', () => {
  const group = (turns: Partial<Turns>, ...kids: Partial<Profile>[]) => ({
    current: 'a', turns: { ...newTurns(), ...turns }, profiles: ['a', 'b', 'c'].map((id, i) => kid({ id, ...kids[i] })),
  });
  const full = { usedMs: 20 * 60_000 };

  it('geht reihum', () => {
    const g = group({ mode: 'spiel' });
    const order = [];
    for (let i = 0; i < 4; i++) {
      gameEnded(g.turns, true, 0);
      expect(whatNext(g)).toBe('wechsel');
      startTurn(g, nextKid(g)!.id);
      expect(whatNext(g)).toBe('weiter');
      order.push(g.current);
    }
    expect(order).toEqual(['b', 'c', 'a', 'b']);
  });
  it('überspringt Kinder ohne Restzeit und solche, die nicht mitmachen', () => {
    expect(nextKid(group({ mode: 'spiel' }, {}, full))!.id).toBe('c');
    expect(nextKid(group({ mode: 'spiel', skip: ['b', 'c'] }))).toBeNull();
  });
  it('wechselt nach Zeit, kurzes Hineinschauen zählt nicht als Spiel', () => {
    const g = group({ mode: 5 });
    addTurnTime(g.turns, 299_999);
    expect(whatNext(g)).toBe('weiter');
    addTurnTime(g.turns, 1);
    expect(whatNext(g)).toBe('wechsel');
    const s = group({ mode: 'spiel' });
    gameEnded(s.turns, false, 5000);
    expect(whatNext(s)).toBe('weiter');
  });
  it('Zeit um: das nächste Kind kommt dran, Schluss erst wenn alle fertig sind', () => {
    expect(whatNext(group({ mode: 'spiel' }, full))).toBe('wechsel');
    expect(whatNext(group({ mode: 'spiel' }, full, full, full))).toBe('schluss');
    expect(whatNext(group({}, full))).toBe('schluss');
  });
  it('nach Ablauf der Spielzeit haben alle gleich lange gespielt', () => {
    // Jedes Level überzieht unterschiedlich, trotzdem darf am Ende niemand deutlich mehr Zeit gehabt haben.
    for (const mode of ['spiel', 3, 5, 10] as const) for (let seed = 1; seed < 60; seed++) {
      let x = seed;
      const random = () => (x = (x * 48271) % 2147483647) / 2147483647;
      const g = group({ mode }, {}, { usedMs: random() * 15 * 60_000 }); // B hat heute schon gespielt
      let rounds = 0;
      while (whatNext(g) !== 'schluss') {
        if (whatNext(g) === 'wechsel') startTurn(g, nextKid(g)!.id);
        const p = g.profiles.find((k) => k.id === g.current)!;
        // Ein Level dauert bis 4 Minuten, endet aber spätestens eine Minute nach der Ankündigung.
        let left = 20_000 + random() * 220_000;
        let grace = 60_000;
        while (left > 0 && grace > 0) {
          p.usedMs += 1000;
          addTurnTime(g.turns, 1000);
          left -= 1000;
          if (whatNext(g) !== 'weiter') grace -= 1000;
        }
        gameEnded(g.turns, true, 0);
        expect(++rounds).toBeLessThan(500);
      }
      const times = g.profiles.map((p) => p.usedMs);
      expect(Math.max(...times) - Math.min(...times), `${mode}/${seed}`).toBeLessThanOrEqual(90_000);
      expect(Math.min(...times)).toBeGreaterThanOrEqual(20 * 60_000);
      expect(Math.max(...times)).toBeLessThan(23 * 60_000);
    }
  });
  it('wer sich abwechselt, hat dieselbe Spielzeit', () => {
    const g = group({ mode: 'spiel', skip: ['c'] }, { limitMin: 30 }, { limitMin: 15, extraMin: 10 }, { limitMin: 60 });
    shareLimit(g);
    expect(g.profiles.map((p) => [p.limitMin, p.extraMin])).toEqual([[15, 10], [15, 10], [60, 0]]);
    shareLimit(g, 45);
    expect(g.profiles.map((p) => p.limitMin)).toEqual([45, 45, 60]);
    const off = group({}, { limitMin: 30 }, { limitMin: 15 });
    shareLimit(off);
    expect(off.profiles.map((p) => p.limitMin)).toEqual([30, 15, 20]);
  });
  it('allein mit Restzeit geht es einfach weiter', () => {
    expect(whatNext(group({ mode: 'spiel', due: true }, {}, full, full))).toBe('weiter');
  });
});

describe('Level', () => {
  it('startet je nach Alter und öffnet eines nach dem anderen', () => {
    expect([2, 3, 5].map((age) => nextStep(kid({ age }), 'x'))).toEqual([1, 4, 8]);
    const p = kid({ age: 2 });
    stepDone(p, 'x', 1);
    expect([nextStep(p, 'x'), openStep(p, 'x'), nextStep(p, 'y')]).toEqual([2, 2, 1]);
    stepDone(p, 'x', 12);
    stepDone(p, 'x', 3); // ein altes Level noch einmal gespielt
    expect(nextStep(p, 'x')).toBe(13);
    stepDone(p, 'x', STEPS);
    expect(nextStep(p, 'x')).toBe(STEPS);
    expect(openStep(kid({ allLevels: true }), 'x')).toBe(STEPS);
  });
  it('geht nach dem letzten Level mit schweren Leveln weiter', () => {
    expect(stepAfter(1)).toBe(2);
    expect([stepAfter(STEPS, () => 0), stepAfter(STEPS, () => 0.999)]).toEqual([16, 30]);
  });
  it('wird gleichmäßig schwerer und wechselt die Aufgaben', () => {
    const values = Array.from({ length: STEPS }, (_, i) => ramp(i + 1, [1, 2, 3]));
    expect([values[0], values[9], values[10], values[29]]).toEqual([1, 1, 2, 3]);
    expect([3, 4, 5, 6].map((s) => variant(s, 4, ['a', 'b', 'c']))).toEqual(['a', 'b', 'c', 'a']);
  });
});
