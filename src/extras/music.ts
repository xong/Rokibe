import type { Activity, Ctx } from '../core/activity';
import { ANIMALS } from '../art/animals';
import { birdSvg } from '../art/bird';
import { background } from '../art/scenes';
import { art, cap, nom } from '../art/things';
import { beatsOf, melody, playMelody, sfx, type Melody } from '../core/audio';
import { animate, h, shuffle } from '../core/dom';
import { hush, say } from '../core/speech';

/** Nur überlieferte Lieder, deren Text und Melodie gemeinfrei sind. */
interface Song { title: string; animal: string; beatMs: number; lines: [text: string, notes: Melody][] }

export const SONGS: Song[] = [
  { title: 'Alle meine Entchen', animal: 'ente', beatMs: 430, lines: [
    ['Alle meine Entchen', melody('C4 D4 E4 F4 G4:2 G4:2')],
    ['schwimmen auf dem See,', melody('A4 A4 A4 A4 G4:4')],
    ['schwimmen auf dem See,', melody('A4 A4 A4 A4 G4:4')],
    ['Köpfchen in das Wasser,', melody('F4 F4 F4 F4 E4:2 E4:2')],
    ['Schwänzchen in die Höh.', melody('D4 D4 D4 D4 C4:4')],
  ] },
  { title: 'Summ, summ, summ', animal: 'biene', beatMs: 430, lines: [
    ['Summ, summ, summ,', melody('G4:2 F4:2 E4:4')],
    ['Bienchen, summ herum!', melody('D4 E4 F4 D4 C4:4')],
    ['Ei, wir tun dir nichts zuleide,', melody('E4 F4 G4 E4 D4 E4 F4 D4')],
    ['flieg nur aus in Wald und Heide!', melody('E4 F4 G4 E4 D4 E4 F4 D4')],
    ['Summ, summ, summ,', melody('G4:2 F4:2 E4:4')],
    ['Bienchen, summ herum!', melody('D4 E4 F4 D4 C4:4')],
  ] },
  { title: 'Bruder Jakob', animal: 'baer', beatMs: 480, lines: [
    ['Bruder Jakob, Bruder Jakob,', melody('C4 D4 E4 C4 C4 D4 E4 C4')],
    ['schläfst du noch? Schläfst du noch?', melody('E4 F4 G4:2 E4 F4 G4:2')],
    ['Hörst du nicht die Glocken?', melody('G4:.75 A4:.25 G4:.5 F4:.5 E4 C4')],
    ['Hörst du nicht die Glocken?', melody('G4:.75 A4:.25 G4:.5 F4:.5 E4 C4')],
    ['Ding dang dong, ding dang dong.', melody('C4 G3 C4:2 C4 G3 C4:2')],
  ] },
  { title: 'Hänschen klein', animal: 'fuchs', beatMs: 430, lines: [
    ['Hänschen klein ging allein', melody('G4 E4 E4:2 F4 D4 D4:2')],
    ['in die weite Welt hinein.', melody('C4 D4 E4 F4 G4 G4 G4:2')],
    ['Stock und Hut steht ihm gut,', melody('G4 E4 E4:2 F4 D4 D4:2')],
    ['ist gar wohlgemut.', melody('C4 E4 G4 G4 C4:4')],
  ] },
];

const ICON = '<svg viewBox="0 0 100 100"><path d="M36 74 V22 L80 12 V64" stroke="#8a63cf" stroke-width="9" fill="none" stroke-linejoin="round"/><ellipse cx="25" cy="76" rx="15" ry="12" fill="#8a63cf"/><ellipse cx="69" cy="66" rx="15" ry="12" fill="#8a63cf"/></svg>';

const songs: Activity = {
  id: 'lieder', title: 'Kinderlieder', category: 'musik', pack: 'musik', icon: ICON,
  start(ctx) {
    const cards = SONGS.map((song) => {
      const b = h('button', { class: 'card big', 'data-next': true, 'aria-label': song.title, html: art(song.animal) }, h('span', { text: song.title }));
      b.addEventListener('click', () => void sing(song));
      return b;
    });
    ctx.stage.append(h('div', { class: 'grid two' }, ...cards));
    void ctx.say('Welches Lied möchtest du hören?');

    const sing = async (song: Song) => {
      hush();
      const line = h('p', { class: 'lyrics' });
      const dancers = [0, 1, 2].map((i) => h('span', { class: 'dancer', style: `--beat:${song.beatMs * 2}ms;--shift:${i * -song.beatMs}ms`, html: i === 1 ? birdSvg() : art(song.animal) }));
      ctx.stage.replaceChildren(h('div', { class: 'scene' }, h('div', { class: 'scenery', html: background('wiese') }), h('div', { class: 'dancers' }, ...dancers), line));
      // Zwei Durchgänge, der zweite als Flöte zum Mitsingen.
      for (const voice of ['glocke', 'floete'] as const) {
        for (const [text, notes] of song.lines) {
          line.textContent = text;
          const stop = playMelody(notes, song.beatMs, voice, voice === 'glocke' ? 0.34 : 0.26);
          ctx.cleanup(stop);
          if (!(await ctx.wait(beatsOf(notes) * song.beatMs))) return;
        }
      }
      ctx.finish({ text: 'Schön gesungen!' });
    };
  },
};

const HAND = (up: number, wiggle = false) => {
  const fingers = [[22, 60, -38], [36, 30, -12], [50, 24, 0], [64, 30, 11], [78, 42, 24]] as const;
  return `<svg class="art hand${wiggle ? ' wiggle' : ''}" viewBox="0 0 100 110">${fingers.map(([x, y, r], i) =>
    `<g class="finger" style="--i:${i}"><rect x="${x - 6.5}" y="${i < up ? y : 60}" width="13" height="${i < up ? 90 - y : 28}" rx="6.500" fill="#f3c39b" transform="rotate(${r} ${x} 84)"/></g>`).join('')}<rect x="26" y="62" width="50" height="42" rx="18" fill="#f3c39b"/><circle cx="44" cy="80" r="2.500" fill="#2a2230"/><circle cx="58" cy="80" r="2.500" fill="#2a2230"/><path d="M45 88 q6 5 12 0" stroke="#2a2230" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`;
};

const PLAYS: [string, number, boolean][][] = [
  [['Das ist der Daumen,', 1, false], ['der schüttelt die Pflaumen,', 2, false], ['der hebt sie auf,', 3, false], ['der trägt sie nach Haus,', 4, false], ['und der kleine Schelm isst sie alle wieder auf!', 5, true]],
  [['Zehn kleine Zappelmänner zappeln hin und her,', 5, true], ['zehn kleinen Zappelmännern fällt das gar nicht schwer.', 5, true], ['Zehn kleine Zappelmänner spielen jetzt Versteck,', 5, false], ['zehn kleine Zappelmänner sind auf einmal weg!', 0, false]],
];
/** Der ganze Reim je Zeile, zum Vertonen. */
export const FINGER_LINES = PLAYS.flat().map(([text]) => text);

const fingerPlay: Activity = {
  id: 'fingerspiele', title: 'Fingerspiele', category: 'musik', pack: 'musik', icon: HAND(5),
  start(ctx) {
    void (async () => {
      await ctx.say('Zeig mir deine Hände und mach mit!');
      for (const lines of shuffle(PLAYS)) {
        for (const [text, up, wiggle] of lines) {
          if (!ctx.alive) return;
          const right = h('div', { html: HAND(up, wiggle) });
          const hands = lines === PLAYS[1] ? h('div', { class: 'row hands' }, h('div', { class: 'mirror', html: HAND(up, wiggle) }), right) : h('div', { class: 'row hands' }, right);
          ctx.stage.replaceChildren(h('div', { class: 'col' }, hands, h('p', { class: 'lyrics still', text })));
          await ctx.say(text, { quiet: true, rate: 0.8 });
          if (!(await ctx.wait(900))) return;
        }
      }
      ctx.finish();
    })();
  },
};

export const MOVES: [text: string, animal: string, anim: string][] = [
  ['Hüpf wie ein Frosch!', 'frosch', 'm-jump'], ['Flieg wie ein Eisvogel! Schlag mit den Flügeln!', 'kibi', 'm-fly'],
  ['Stampf wie ein großer Bär!', 'baer', 'm-stomp'], ['Schleich leise wie eine Katze!', 'katze', 'm-sneak'],
  ['Wackel wie eine Ente!', 'ente', 'm-wobble'], ['Kriech langsam wie eine Schnecke!', 'schnecke', 'm-sneak'],
  ['Mach dich groß wie ein Baum und wieg dich im Wind!', 'baum', 'm-sway'],
];

const movement: Activity = {
  id: 'bewegung', title: 'Bewegungspause', category: 'musik', pack: 'musik', icon: art('frosch'),
  start(ctx) {
    void (async () => {
      for (const [text, animal, anim] of shuffle(MOVES).slice(0, 4)) {
        const bar = h('div', { class: 'timebar' }, h('i'));
        ctx.stage.replaceChildren(h('div', { class: 'col' }, h('div', { class: `mover ${anim}`, html: animal === 'kibi' ? birdSvg() : art(animal) }), bar));
        if (!(await ctx.say(text)) || !ctx.alive) if (!ctx.alive) return;
        bar.classList.add('run');
        const stop = playMelody(melody('C4 E4 G4 E4 F4 A4 G4:2 C4 E4 G4 E4 D4 G3 C4:2'), 320, 'horn', 0.2);
        ctx.cleanup(stop);
        if (!(await ctx.wait(8000))) return;
        sfx.good();
      }
      await ctx.say('Puh! Jetzt atmen wir tief ein. Und wieder aus.');
      if (ctx.alive) ctx.finish();
    })();
  },
};

export const BRUSH = ['Zuerst die Kauflächen unten. Hin und her!', 'Jetzt die Kauflächen oben. Hin und her!', 'Nun außen, in kleinen Kreisen. Eine Seite!', 'Und die andere Seite, immer im Kreis!', 'Jetzt innen. Fege von Rot nach Weiß!', 'Und noch einmal innen, oben und unten!'];
const BRUSH_SECONDS = 120;

const teeth: Activity = {
  id: 'zaehneputzen', title: 'Zähne putzen', category: 'musik', pack: 'basis', icon: art('zahn'),
  start(ctx) {
    const ring = h('div', { class: 'ring' });
    const count = h('span', { class: 'count' });
    ctx.stage.append(h('div', { class: 'col' }, h('div', { class: 'brushing' }, ring, h('div', { class: 'tooth', html: art('zahn') }), h('div', { class: 'brush', html: art('buerste') })), count));
    const tune = melody('G4 E4 E4:2 F4 D4 D4:2 C4 D4 E4 F4 G4 G4 G4:2 G4 E4 E4:2 F4 D4 D4:2 C4 E4 G4 G4 C4:4');
    const start = performance.now();
    let part = -1;
    let stopTune = () => {};
    ctx.cleanup(() => stopTune());
    const tick = () => {
      const passed = (performance.now() - start) / 1000;
      if (passed >= BRUSH_SECONDS) {
        stopTune();
        return ctx.finish({ text: 'Blitzeblank! Jetzt ausspucken.' });
      }
      ring.style.setProperty('--done', String(passed / BRUSH_SECONDS));
      const rest = Math.ceil(BRUSH_SECONDS - passed);
      count.textContent = `${Math.floor(rest / 60)}:${String(rest % 60).padStart(2, '0')}`;
      const now = Math.floor(passed / (BRUSH_SECONDS / BRUSH.length));
      if (now !== part) {
        part = now;
        stopTune();
        void ctx.say(BRUSH[now]!);
        ctx.later(() => (stopTune = playMelody(tune, 400, 'glocke', 0.16)), 4000);
      }
      ctx.later(tick, 200);
    };
    tick();
  },
};

export const LANGUAGES = [
  { code: 'de-DE', name: 'Deutsch' }, { code: 'en-GB', name: 'English' }, { code: 'fr-FR', name: 'Français' },
  { code: 'es-ES', name: 'Español' }, { code: 'it-IT', name: 'Italiano' }, { code: 'tr-TR', name: 'Türkçe' },
];
export const WORDS: Record<string, string[]> = {
  hund: ['Hund', 'dog', 'chien', 'perro', 'cane', 'köpek'], katze: ['Katze', 'cat', 'chat', 'gato', 'gatto', 'kedi'],
  kuh: ['Kuh', 'cow', 'vache', 'vaca', 'mucca', 'inek'], fisch: ['Fisch', 'fish', 'poisson', 'pez', 'pesce', 'balık'],
  ente: ['Ente', 'duck', 'canard', 'pato', 'anatra', 'ördek'], baer: ['Bär', 'bear', 'ours', 'oso', 'orso', 'ayı'],
  apfel: ['Apfel', 'apple', 'pomme', 'manzana', 'mela', 'elma'], ball: ['Ball', 'ball', 'ballon', 'pelota', 'palla', 'top'],
  haus: ['Haus', 'house', 'maison', 'casa', 'casa', 'ev'], baum: ['Baum', 'tree', 'arbre', 'árbol', 'albero', 'ağaç'],
  sonne: ['Sonne', 'sun', 'soleil', 'sol', 'sole', 'güneş'], blume: ['Blume', 'flower', 'fleur', 'flor', 'fiore', 'çiçek'],
};

const words: Activity = {
  id: 'woerter', title: 'Wörter der Welt', category: 'musik', pack: 'entdecker', freeSeconds: 60,
  icon: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" fill="#3fb0d2"/><path d="M22 30 Q40 16 50 28 Q46 44 32 46 Q24 60 16 54 Q12 40 22 30 Z M60 44 Q82 34 88 52 Q80 78 64 80 Q56 66 60 44 Z" fill="#6bbf4b"/></svg>`,
  start(ctx) {
    let lang = 1;
    const cards = shuffle(Object.keys(WORDS)).slice(0, 6).map((id) => {
      const label = h('span');
      const card = h('button', { class: 'card big', 'data-id': id, 'aria-label': WORDS[id]![0]!, html: art(id) }, label);
      card.addEventListener('click', async () => {
        animate(card, 'hop');
        const l = lang;
        if (l !== 0 && !(await ctx.say(WORDS[id]![0]!, { quiet: true }))) return;
        void ctx.say(WORDS[id]![l]!, { lang: LANGUAGES[l]!.code, quiet: true, rate: 0.8 });
      });
      return card;
    });
    const label = () => cards.forEach((c) => (c.querySelector(':scope > span')!.textContent = WORDS[c.dataset.id!]![lang]!));
    const tabs = LANGUAGES.map((l, i) => {
      const b = h('button', { class: `lang${i === lang ? ' on' : ''}`, text: l.name });
      b.addEventListener('click', () => {
        lang = i;
        tabs.forEach((t, j) => t.classList.toggle('on', j === i));
        label();
        sfx.tap();
        void say(l.name, { lang: l.code, quiet: true });
      });
      return b;
    });
    label();
    ctx.stage.append(h('div', { class: 'col' }, h('div', { class: 'row langs' }, ...tabs), h('div', { class: 'grid three' }, ...cards)));
    void ctx.say('So klingen Wörter in anderen Sprachen!');
  },
};

export const musicActivities = [songs, fingerPlay, movement, teeth, words];

/** Name eines Bildes, bei Tieren mit Ruf. */
export function introduction(id: string): string {
  const call = ANIMALS.find((a) => a.id === id)?.call;
  return call ? `${cap(nom(id))}! ${call}!` : `${cap(nom(id))}!`;
}
export const introduce = (ctx: Ctx, id: string): void => void ctx.say(introduction(id));
