import type { Activity, Ctx } from '../core/activity';
import { art } from '../art/things';
import { beatsOf, freq, melody, sfx, tone, type Melody, type Voice } from '../core/audio';
import { progress } from '../core/coach';
import { animate, h, rnd } from '../core/dom';
import { ramp, variant } from '../core/steps';

/** Klavier: Lieder mit leuchtenden Tasten nachspielen, Töne merken und frei klimpern. */
const WHITE = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'];
const BLACK: [note: string, after: number][] = [['C#4', 1], ['D#4', 2], ['F#4', 4], ['G#4', 5], ['A#4', 6]];
const COLORS = ['#e5484d', '#f58a3a', '#f7c325', '#4fae3f', '#3bb3b0', '#3b8fe0', '#8a63cf', '#ee6fa3'];

/** Nur überlieferte, gemeinfreie Melodien. Alle passen auf acht weiße Tasten. */
export const PIANO_SONGS: { title: string; animal: string; lines: Melody[] }[] = [
  { title: 'Alle meine Entchen', animal: 'ente', lines: ['C4 D4 E4 F4 G4:2 G4:2', 'A4 A4 A4 A4 G4:4', 'F4 F4 F4 F4 E4:2 E4:2', 'D4 D4 D4 D4 C4:4'].map(melody) },
  { title: 'Hänschen klein', animal: 'fuchs', lines: ['G4 E4 E4:2 F4 D4 D4:2', 'C4 D4 E4 F4 G4 G4 G4:2', 'G4 E4 E4:2 F4 D4 D4:2', 'C4 E4 G4 G4 C4:4'].map(melody) },
  { title: 'Summ, summ, summ', animal: 'biene', lines: ['G4:2 F4:2 E4:4', 'D4 E4 F4 D4 C4:4', 'E4 F4 G4 E4 D4 E4 F4 D4', 'G4:2 F4:2 E4:4', 'D4 E4 F4 D4 C4:4'].map(melody) },
  { title: 'Bruder Jakob', animal: 'baer', lines: ['C4 D4 E4 C4', 'C4 D4 E4 C4', 'E4 F4 G4:2', 'E4 F4 G4:2', 'G4:.5 A4:.5 G4:.5 F4:.5 E4 C4'].map(melody) },
  { title: 'Morgen kommt der Weihnachtsmann', animal: 'stern', lines: ['C4 C4 G4 G4 A4 A4 G4:2', 'F4 F4 E4 E4 D4 D4 C4:2', 'G4 G4 F4 F4 E4 E4 D4:2', 'C4 C4 G4 G4 A4 A4 G4:2', 'F4 F4 E4 E4 D4 D4 C4:2'].map(melody) },
  { title: 'Freude, schöner Götterfunken', animal: 'sonne', lines: ['E4 E4 F4 G4 G4 F4 E4 D4', 'C4 C4 D4 E4 E4:1.5 D4:.5 D4:2', 'E4 E4 F4 G4 G4 F4 E4 D4', 'C4 C4 D4 E4 D4:1.5 C4:.5 C4:2'].map(melody) },
];
export const PIANO_LINES = {
  play: 'Tippe immer auf die Taste, die leuchtet!',
  listen: 'Hör zu und spiel es nach!',
  again: 'Hör noch einmal zu!',
  done: 'Du hast alles nachgespielt!',
  free: 'Spiel auf dem Klavier, wie du magst!',
  song: (title: string) => `Das war: ${title}!`,
};

const BEAT = 430;
const ICON = `<svg viewBox="0 0 100 100"><rect x="6" y="18" width="88" height="66" rx="9" fill="#5b3a29"/>${[0, 1, 2, 3].map((i) => `<rect x="${13 + i * 19}" y="32" width="17" height="46" rx="4" fill="#fff"/><circle cx="${21.5 + i * 19}" cy="69" r="5" fill="${COLORS[i]}"/>`).join('')}<g fill="#22303a"><rect x="25" y="32" width="11" height="26" rx="3"/><rect x="44" y="32" width="11" height="26" rx="3"/></g></svg>`;

interface Piano { box: HTMLElement; key: (note: string) => HTMLElement; press: (note: string, seconds?: number) => void; voice: Voice }

/** Tasten, die sofort bei Berührung klingen. Mehrere Finger spielen mehrere Töne. */
function piano(ctx: Ctx, onKey: (note: string) => void, black = false): Piano {
  const keys = new Map<string, HTMLElement>();
  const make = (note: string, cls: string, style: string) => {
    const k = h('div', { class: cls, role: 'button', 'aria-label': `Taste ${note}`, 'data-note': note, style });
    keys.set(note, k);
    return k;
  };
  const box = h('div', { class: 'piano' }, ...WHITE.map((n, i) => make(n, 'pkey', `--c:${COLORS[i]}`)),
    ...(black ? BLACK.map(([n, after]) => make(n, 'pkey black', `left:${(after / WHITE.length) * 100}%`)) : []));
  const self: Piano = {
    box, voice: 'klavier', key: (note) => keys.get(note)!,
    press(note, seconds = 1.1) {
      tone(freq(note), seconds, self.voice, 0.42);
      const k = self.key(note);
      k.classList.add('down');
      ctx.later(() => k.classList.remove('down'), 220);
    },
  };
  box.addEventListener('pointerdown', (e) => {
    const note = (e.target as Element).closest<HTMLElement>('.pkey')?.dataset.note;
    if (note) onKey(note);
  });
  return self;
}

/** Spielt Töne vor, die Tasten bewegen sich mit. false = Spiel wurde verlassen. */
async function perform(ctx: Ctx, p: Piano, notes: Melody, beat = BEAT): Promise<boolean> {
  for (const [note, beats] of notes) {
    if (!ctx.alive) return false;
    p.press(note, Math.max(0.5, (beats * beat) / 1000));
    if (!(await ctx.wait(beats * beat))) return false;
  }
  return true;
}

/** Lied: Die nächste Taste leuchtet. Falsche Tasten klingen auch, das Lied wartet einfach. */
function songGame(ctx: Ctx): void {
  const { step } = ctx;
  const song = PIANO_SONGS[(step - 1) % PIANO_SONGS.length]!;
  const notes = song.lines.slice(0, ramp(step, [1, 2, 3, 4, 5])).flat();
  let at = 0;
  let playing = true;
  const dancer = h('div', { class: 'pianofriend', html: art(song.animal) });
  const dots = notes.map(([n]) => h('i', { style: `--c:${COLORS[WHITE.indexOf(n)]}` }));
  const p = piano(ctx, (note) => {
    p.press(note);
    if (!playing || note !== notes[at]![0]) return;
    dots[at]!.classList.add('on');
    animate(dancer, 'hop');
    progress(p.box);
    at++;
    if (at < notes.length) return mark();
    playing = false;
    mark();
    void finale();
  });
  const mark = () => WHITE.forEach((n) => {
    const now = playing && n === notes[at]![0];
    const k = p.key(n);
    // Zweimal derselbe Ton: Das Leuchten setzt kurz aus, damit man den zweiten erkennt.
    if (now && k.classList.contains('now')) animate(k, 'twice');
    k.classList.toggle('now', now);
    k.toggleAttribute('data-next', now);
  });
  const finale = async () => {
    if (!(await ctx.wait(700))) return;
    sfx.good();
    if (!(await ctx.wait(500))) return;
    dancer.classList.add('dancing');
    // Zur Belohnung spielt Kibi das ganze Stück noch einmal im richtigen Takt.
    if (!(await perform(ctx, p, notes, beatsOf(notes) > 20 ? 300 : 380))) return;
    await ctx.say(PIANO_LINES.song(song.title));
    ctx.finish();
  };
  ctx.stage.append(h('div', { class: 'col pianobox' }, h('div', { class: 'row pianotop' }, dancer, h('div', { class: 'notes' }, ...dots)), p.box));
  mark();
  void ctx.say(PIANO_LINES.play);
}

/** Merken: Kibi spielt kurze Folgen vor, das Kind spielt sie nach. */
function echoGame(ctx: Ctx): void {
  const { step } = ctx;
  const rounds = 3;
  const length = ramp(step, [2, 2, 3, 3, 4, 5]);
  const range = ramp(step, [3, 4, 5, 6, 8]);
  let round = 0;
  let at = 0;
  let listening = false;
  let tune: Melody = [];
  const dancer = h('div', { class: 'pianofriend', html: art('eule') });
  const lamps = Array.from({ length: rounds }, () => h('i', { style: '--c:#f7c325' }));
  const mark = () => WHITE.forEach((n) => p.key(n).toggleAttribute('data-next', listening && n === tune[at]?.[0]));
  const show = async (text: string) => {
    listening = false;
    at = 0;
    mark();
    await ctx.say(text);
    if (!(await ctx.wait(250)) || !(await perform(ctx, p, tune, 620))) return;
    listening = true;
    mark();
  };
  const next = () => {
    let last = -1;
    tune = Array.from({ length }, () => {
      let i = rnd(range);
      if (i === last) i = (i + 1) % range;
      last = i;
      return [WHITE[i]!, 1] as const;
    });
    void show(PIANO_LINES.listen);
  };
  const p = piano(ctx, (note) => {
    if (!listening) return; // Erst zuhören.
    p.press(note);
    if (note !== tune[at]![0]) {
      animate(p.key(note), 'nope');
      listening = false;
      mark();
      return ctx.later(() => void show(PIANO_LINES.again), 700);
    }
    progress(p.box);
    animate(dancer, 'hop');
    at++;
    if (at < tune.length) return mark();
    listening = false;
    mark();
    lamps[round]!.classList.add('on');
    round++;
    ctx.later(() => sfx.good(), 450);
    ctx.later(() => {
      if (round < rounds) return next();
      void ctx.say(PIANO_LINES.done).then(() => ctx.finish());
    }, 1100);
  });
  ctx.stage.append(h('div', { class: 'col pianobox' }, h('div', { class: 'row pianotop' }, dancer, h('div', { class: 'notes lamps' }, ...lamps)), p.box));
  next();
}

const pianoGame: Activity = {
  id: 'klavier', title: 'Klavier', category: 'spiele', pack: 'musik', steps: true, icon: ICON,
  start: (ctx) => (variant(ctx.step, 4, ['lied', 'merken'] as const) === 'lied' ? songGame(ctx) : echoGame(ctx)),
};

const SOUNDS: [voice: Voice, label: string, picture: string][] = [
  ['klavier', 'Klavier', ICON],
  ['glocke', 'Glocke', '<svg viewBox="0 0 100 100"><path d="M50 12 Q76 14 76 46 Q76 66 88 76 H12 Q24 66 24 46 Q24 14 50 12 Z" fill="#f7c325"/><circle cx="50" cy="84" r="9" fill="#c98f12"/></svg>'],
  ['floete', 'Flöte', '<svg viewBox="0 0 100 100"><g transform="rotate(-38 50 50)"><rect x="4" y="40" width="92" height="20" rx="9" fill="#c98a4b"/><g fill="#5b3a29"><circle cx="36" cy="50" r="4.5"/><circle cx="50" cy="50" r="4.5"/><circle cx="64" cy="50" r="4.5"/><circle cx="78" cy="50" r="4.5"/></g></g></svg>'],
  ['horn', 'Trompete', '<svg viewBox="0 0 100 100"><path d="M8 46 H60 Q78 46 90 24 V80 Q78 58 60 58 H8 Z" fill="#f58a3a"/><rect x="28" y="56" width="32" height="22" rx="9" fill="none" stroke="#c96a1e" stroke-width="7"/><g fill="#c96a1e"><rect x="30" y="32" width="7" height="16"/><rect x="42" y="32" width="7" height="16"/></g></svg>'],
];

const freePiano: Activity = {
  id: 'klavierfrei', title: 'Freies Klavier', category: 'musik', pack: 'musik', freeSeconds: 120, icon: ICON,
  start(ctx) {
    const p = piano(ctx, (note) => {
      p.press(note);
      progress(p.box);
    }, true);
    const sounds = SOUNDS.map(([voice, label, picture], i) => {
      const b = h('button', { class: `sound${i === 0 ? ' on' : ''}`, 'aria-label': label, html: picture });
      b.addEventListener('click', () => {
        p.voice = voice;
        sounds.forEach((x) => x.classList.toggle('on', x === b));
        tone(freq('C5'), 0.7, voice, 0.4);
      });
      return b;
    });
    ctx.stage.append(h('div', { class: 'col pianobox' }, h('div', { class: 'row pianotop' }, ...sounds), p.box));
    void ctx.say(PIANO_LINES.free);
  },
};

export const pianoGames = [pianoGame];
export const pianoMusic = [freePiano];
