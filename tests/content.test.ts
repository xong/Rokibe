import { expect, it } from 'vitest';
// @ts-expect-error Vite liefert die Datei als Text
import robot from './e2e.mjs?raw';
import { ACTIVITIES } from '../src/catalog';
import { artInner } from '../src/art/things';
import { newProfile } from '../src/core/store';
import { WORDS } from '../src/extras/music';
import { awardSticker, STICKERS } from '../src/extras/places';
import { SHEETS, sheetSvg } from '../src/art/coloring';
import { hasClip, pieces } from '../src/core/voice';
import { allLines } from '../src/voice/lines';
import dots from '../src/games/dots.json';
import { DOT_IDS } from '../src/games/dotids';
import { limit, PIZZA_PICTURES } from '../src/games/bakery';
import { PIZZA } from '../src/art/food';
import { FAVOURITES, STORIES } from '../src/stories/content';

const DRAWN = ['kibi', 'kibi-schlaeft', 'herz'];

it('jede Geschichte ist lückenlos und jedes Bild vorhanden', () => {
  for (const story of STORIES) {
    const pages = story.pages({ ...newProfile(), name: 'Mika' });
    const ids = pages.map((p) => p.id);
    expect(new Set(ids).size, story.id).toBe(ids.length);
    const reached = new Set<string>();
    const walk = (id: string): void => {
      if (id === 'ende' || reached.has(id)) return;
      const page = pages.find((p) => p.id === id);
      if (!page) throw new Error(`${story.id}: Seite ${id} fehlt`);
      reached.add(id);
      for (const p of page.props) if (!DRAWN.includes(p.art)) artInner(p.art);
      if (page.task) expect(page.props[page.task.prop], `${story.id}/${id}`).toBeDefined();
      if (page.choices) return page.choices.forEach((c) => walk(c.to));
      const next = page.to ?? pages[pages.indexOf(page) + 1]?.id;
      if (next) walk(next);
    };
    walk(ids[0]!);
    expect(reached.size, `${story.id}: unerreichbare Seiten`).toBe(ids.length);
  }
});

it('jedes Lieblingstier und jeder Sticker ist gezeichnet', () => {
  [...FAVOURITES, ...STICKERS, ...Object.keys(WORDS)].forEach(artInner);
});

it('Sticker wiederholen sich nicht und enden, wenn alle da sind', () => {
  const p = newProfile();
  while (awardSticker(p));
  expect(new Set(p.stickers).size).toBe(STICKERS.length);
});

it('jedes Wort hat alle Sprachen', () => {
  for (const w of Object.values(WORDS)) expect(w).toHaveLength(6);
});

it('jeder Satz ist vertont', () => {
  expect(allLines().filter((l) => !hasClip(l.text, l.lang)).map((l) => l.text)).toEqual([]);
});

it('Texte zerfallen in Sätze, Namen stehen einzeln', () => {
  expect(pieces('Jetzt bist du dran: Xaver! Los!')).toEqual(['Jetzt bist du dran:', 'Xaver!', 'Los!']);
});

it('Ausmalbilder: jede Fläche ist einzeln färbbar', () => {
  expect(new Set(SHEETS.map((s) => s.id)).size).toBe(SHEETS.length);
  for (const s of SHEETS) expect(sheetSvg(s, ['#123456']).match(/data-area=/g), s.id).toHaveLength(s.areas.length);
});

it('Punkte verbinden: jedes Motiv hat genug Punkte mit Abstand für kleine Finger', () => {
  for (const id of DOT_IDS) {
    const points = (dots as unknown as Record<string, [number, number, number][]>)[id]!;
    expect(points.length, id).toBeGreaterThanOrEqual(11);
    points.forEach((a, i) => points.slice(i + 1).forEach((b) => expect(Math.hypot(a[0] - b[0], a[1] - b[1]), id).toBeGreaterThan(11)));
    expect(points.map((p) => p[2]).sort((a, b) => a - b), id).toEqual(points.map((_, i) => i));
  }
});

it('Pizzabilder nutzen nur vorhandene Zutaten und bleiben auf der Pizza', () => {
  for (const { text, parts } of PIZZA_PICTURES) for (const { id, at } of parts) {
    expect(PIZZA.some((t) => t.id === id), text).toBe(true);
    expect(Math.hypot(at[0] - 50, at[1] - 50), text).toBeLessThanOrEqual(36);
  }
});

it('Wünsche passen aufs Backblech', () => {
  expect(limit([['a', 5], ['b', 5], ['c', 5]], 9)).toEqual([['a', 5], ['b', 3], ['c', 1]]);
  expect(limit([['a', 2]], 9)).toEqual([['a', 2]]);
});

it('jedes Levelspiel wird vom Testroboter gespielt', () => {
  const list = /const GAMES = \[([^\]]+)\]/.exec(robot)![1]!;
  const games = ACTIVITIES.filter((a) => a.steps).map((a) => a.id);
  expect(games.length).toBeGreaterThan(20);
  expect(games.filter((id) => !list.includes(`'${id}'`))).toEqual([]);
});
