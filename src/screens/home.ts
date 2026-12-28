import type { Activity, Category } from '../core/activity';
import { birdSvg } from '../art/bird';
import { background, seasonBackground, seasonOf } from '../art/scenes';
import { art } from '../art/things';
import { album, seasons, visibleActivities } from '../catalog';
import { sfx } from '../core/audio';
import { animate, h } from '../core/dom';
import { ownStories } from '../core/recordings';
import { hush, onSpeech, say } from '../core/speech';
import { isOver } from '../core/playTime';
import { profile, state } from '../core/store';
import { ownActivity } from '../stories/engine';
import { openGate } from './gate';
import { play } from './play';
import { ICONS, kibi, show } from './shell';

const speak = (bird: HTMLElement) => onSpeech((text) => (bird.dataset.mood = text ? 'spricht' : 'ruhig'));

/** Zugang für Eltern. Im Kindermodus fehlt er, dann gilt nur die Ecken-Geste. */
const parentButton = () => (state.kidMode ? null : openGate());

export function home(greet = false): void {
  const p = profile();
  if (isOver(p)) return goodbye();
  const greeting = () => void say(`Hallo${p.name ? ` ${p.name}` : ''}! Was wollen wir machen?`);
  const bird = kibi(() => {
    animate(bird, 'hop');
    greeting();
  });
  const pad = (label: string, icon: string, open: () => void) => {
    const b = h('button', { class: 'pad', 'aria-label': label }, h('span', { class: 'leaf' }), h('span', { class: 'icon', html: icon }), h('span', { class: 'label', text: label }));
    b.addEventListener('click', () => {
      sfx.tap();
      open();
    });
    return b;
  };
  const list = (title: string, category: Category) => () => void menu(title, category);
  show(h('div', { class: 'screen home' },
    h('div', { class: 'scenery', html: seasonBackground(seasonOf(new Date().getMonth())) }),
    h('div', { class: 'perch' }, bird),
    h('div', { class: 'pads' },
      pad('Spiele', art('ball'), list('Spiele', 'spiele')),
      pad('Geschichten', art('buch'), list('Geschichten', 'geschichten')),
      pad('Musik', '<svg viewBox="0 0 100 100"><path d="M36 74 V22 L80 12 V64" stroke="#8a63cf" stroke-width="10" fill="none" stroke-linejoin="round"/><ellipse cx="25" cy="76" rx="15" ry="12" fill="#8a63cf"/><ellipse cx="69" cy="66" rx="15" ry="12" fill="#8a63cf"/></svg>', list('Musik und Bewegung', 'musik')),
      pad('Sticker', art('stern'), () => play(album, home)),
      pad('Jahreszeiten', art('blatt'), () => play(seasons, home))),
    parentButton()), hush);
  speak(bird);
  if (greet) greeting();
}

async function menu(title: string, category: Category): Promise<void> {
  const activities: Activity[] = visibleActivities(category, profile());
  const own = category === 'geschichten' ? (await ownStories()).map(ownActivity) : [];
  const all = [...own, ...activities];
  const perPage = 6;
  let page = 0;
  const grid = h('div', { class: 'tiles' });
  const back = h('button', { class: 'round homebutton', 'aria-label': 'Zur Übersicht', html: ICONS.home });
  const prev = h('button', { class: 'round turn prev', 'aria-label': 'Zurückblättern', html: ICONS.back });
  const next = h('button', { class: 'round turn next', 'aria-label': 'Weiterblättern', html: ICONS.next });
  const dots = h('div', { class: 'dots' });
  const pages = Math.ceil(all.length / perPage);
  const draw = () => {
    grid.replaceChildren(...all.slice(page * perPage, (page + 1) * perPage).map((a) => {
      const b = h('button', { class: 'tile', 'data-id': a.id, 'aria-label': a.title }, h('span', { class: 'icon', html: a.icon }), h('span', { class: 'label', text: a.title }));
      b.addEventListener('click', () => {
        sfx.tap();
        play(a, () => (isOver(profile()) ? goodbye() : void menuAt(category, title, page)));
      });
      return b;
    }));
    prev.classList.toggle('off', page === 0);
    next.classList.toggle('off', page >= pages - 1);
    dots.replaceChildren(...Array.from({ length: pages > 1 ? pages : 0 }, (_, i) => h('i', { class: i === page ? 'on' : '' })));
  };
  const turn = (by: number) => () => {
    page = Math.min(pages - 1, Math.max(0, page + by));
    sfx.tap();
    draw();
  };
  prev.addEventListener('click', turn(-1));
  next.addEventListener('click', turn(1));
  back.addEventListener('click', () => {
    sfx.tap();
    home();
  });
  page = Math.min(startPage, Math.max(0, pages - 1));
  startPage = 0;
  draw();
  show(h('div', { class: `screen menu cat-${category}` }, back, h('h1', { text: title }), h('div', { class: 'shelf' }, prev, grid, next), dots), hush);
  onSpeech(() => {});
}

let startPage = 0;
function menuAt(category: Category, title: string, page: number): Promise<void> {
  startPage = page;
  return menu(title, category);
}

/** Schluss für heute: Kibi schläft. Weiter geht es nur mit den Eltern oder am nächsten Tag. */
export function goodbye(): void {
  const bird = h('div', { class: 'kibi', 'data-mood': 'schlaeft', html: birdSvg() });
  const screen = h('div', { class: 'screen goodbye' }, h('div', { class: 'scenery', html: background('nacht') }), h('div', { class: 'sleeper' }, bird, h('span', { class: 'zzz', text: 'z z z' })),
    h('p', { text: 'Schluss für heute!' }), h('p', { class: 'small', text: 'Kibi schläft jetzt. Morgen spielen wir weiter.' }), parentButton());
  // Um Mitternacht oder nach „mehr Zeit“ geht es wieder los.
  const check = setInterval(() => !isOver(profile()) && home(), 5000);
  show(screen, () => {
    clearInterval(check);
    hush();
  });
  onSpeech(() => {});
  void say('Schluss für heute! Kibi ist müde und schläft jetzt. Bis morgen!', { rate: 0.85 });
}
