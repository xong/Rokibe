import { expect, it } from 'vitest';
import { artInner } from '../src/art/things';
import { newProfile } from '../src/core/store';
import { WORDS } from '../src/extras/music';
import { awardSticker, STICKERS } from '../src/extras/places';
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
