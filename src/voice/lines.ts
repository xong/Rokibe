/** Alle Sätze, die Kibi sagen kann. Daraus vertont `npm run voice` die Stimme. Neue Texte hier ergänzen. */
import { BUBBLE_LINES, COUNTABLE, COUNT_LINES, HIDERS, LOUD_IDS, PEEK_LINES, PRAISE, SOUND_LINES } from '../games/simple';
import { CLOTHES, DRESS_LINES, FOOD, FOOD_LINES, nameLine, SHADOWS, SHAPE_IDS, SHAPE_LINES, SIZE_COUNT, THEMES, TIDY_LINES } from '../games/drag';
import { MEMORY_KEYS, MEMORY_LINES, RHYMES, RHYME_LINES, SEEK_LINES, SEEK_POOL, SOUND_KINDS } from '../games/think';
import { CAKE, COOKIES, FLAVOURS, PIZZA, SUNDAE } from '../art/food';
import { VEHICLES } from '../art/vehicles';
import { CATCH_IDS, CATCH_LINES, DIFF_LINES, DOT_LINES } from '../games/arcade';
import { CAKE_LINES, CREAM_NAMES, ICE_LINES, PIZZA_FREE, PIZZA_PICTURES } from '../games/bakery';
import { DOT_IDS } from '../games/dotids';
import { AILMENTS, CROPS, GARDEN_LINES, PATIENTS, VET_LINES, WASH_LINES } from '../games/jobs';
import { amount, GUESTS, guestLine } from '../games/kit';
import { PIANO_LINES, PIANO_SONGS } from '../games/piano';
import { NUMBERS } from '../games/numbers';
import { ANIMALS } from '../art/animals';
import { cap, nom, PAINTABLE, TINT_IDS } from '../art/things';
import { BONUS_EVERY, STEPS } from '../core/steps';
import { newProfile } from '../core/store';
import { COACH_LINES } from '../core/coach';
import { sentences } from '../core/voice';
import { BRUSH, FINGER_LINES, introduction, LANGUAGES, MOVES, WORDS } from '../extras/music';
import { SEASONS, STICKERS } from '../extras/places';
import { CHEERS, stickerLine, tapAnimal } from '../screens/cheers';
import { FAVOURITES, STORIES } from '../stories/content';
import { NAMES } from './names';

export interface Line { lang: string; text: string; /** Gutenachtgeschichte: langsamer. */ calm?: boolean }

const range = (n: number, from = 1) => Array.from({ length: n }, (_, i) => i + from);

const FIXED = [
  // Oberfläche
  'Hallo! Was wollen wir machen?', 'Toll gespielt! Jetzt bist du dran:', 'Jetzt ist das nächste Kind dran!',
  'Du darfst noch fertig spielen. Danach ist das nächste Kind dran. Danach ist Schluss für heute.',
  'Gleich ist das nächste Kind dran!', 'Gleich ist Schluss für heute!',
  'Schluss für heute! Kibi ist müde und schläft jetzt. Bis morgen!', 'Ende der Geschichte!',
  // Spiele
  BUBBLE_LINES.alle(), BUBBLE_LINES.zahl(), 'Hör gut zu!', 'Tippe die Tiere an und hör gut zu!', 'Wer versteckt sich da? Und wer ist das?', 'Pass gut auf!',
  'Hier macht alles Musik. Tippe auf die Blumen!', 'Wo sind mehr?', 'Schieb jede Form in ihr Loch! Geschafft!', 'Klein, mittel oder groß?',
  'Die Tiere haben Hunger. Schieb jedem sein Futter hin!', 'Die Tiere haben großen Hunger. Gib jedem so viel, wie es möchte!', 'Mmh, lecker! Jetzt sind alle satt!',
  'Räum auf! Schieb jede Farbe in ihre Kiste!', 'Schieb alles in die richtige Kiste!', 'Schau genau! Farbe und Ding müssen passen.', 'Alles aufgeräumt!',
  'Was ziehen wir an? Schieb es auf das Kind! Das passt heute nicht.', 'Schieb die Teile an ihren Platz!', 'Das Bild ist fertig!', 'Schieb jedes Bild auf seinen Schatten! Alle gefunden!', 'Wer wirft diesen Schatten?',
  'Finde immer zwei gleiche Bilder!', 'Schau genau hin! Auch die Farbe muss stimmen.', 'Finde zu jedem Bild den Schatten!', 'Finde zu jeder Zahl die Sterne!', 'Alle Paare gefunden!',
  'Hör zu und spiel es nach!', 'Hör noch einmal zu!', 'Du hast alles nachgespielt!', 'Finde zwei Karten, die gleich klingen!',
  'Finde immer zwei Bilder, die sich reimen!', 'Das reimt sich! Was reimt sich nicht?', 'Was fehlt hier?', 'Was kommt als Nächstes?',
  'Führ mich mit dem Finger zum Fisch!', 'Sammle alle Sterne und führ mich dann zum Fisch!', 'Alle Sterne! Jetzt zum Fisch!', 'Hol erst alle Sterne!', 'Mmh, ein Fisch! Danke, dass du mir geholfen hast!',
  'Mal, was du möchtest!', 'Such dir ein Bild aus!', 'Nimm eine Farbe und tippe auf eine Fläche!', 'Wunderschön! Dein Bild ist fertig!',
  // Backstube
  'Streich zuerst die Soße auf den Teig!', 'Jetzt kommt der Käse darauf!', PIZZA_FREE, 'Ab in den Ofen! Tippe auf den Ofen.', 'Jetzt wird gebacken. Mmh, wie das duftet!', 'Ping! Fertig!',
  'Guten Appetit! Tippe und iss alles auf!', 'Such eine Creme aus!', 'Streich die Torte rundherum ein!', 'Verzier die Torte, wie du magst!', 'Steck so viele Kerzen auf die Torte!',
  'Die Kerzen brennen. Tippe sie an und puste sie aus!', 'Alle Kerzen sind aus! Herzlichen Glückwunsch!', 'Roll zuerst den Teig aus!', 'Stich die Plätzchen aus!',
  'Jetzt kommt bunter Zuckerguss auf die Plätzchen!', ICE_LINES.free, ICE_LINES.order, ICE_LINES.recall, ICE_LINES.top, ...Object.values(COACH_LINES), 'Weißt du es noch? Fang unten an!',
  // Kleine Berufe
  VET_LINES.full, VET_LINES.wrong, 'Seif alles kräftig ein!', 'Und jetzt mit Wasser abspülen!', 'Willkommen beim Friseur! Schneide, färbe und locke die Haare!',
  GARDEN_LINES.dig, GARDEN_LINES.sow, GARDEN_LINES.water, GARDEN_LINES.grow, GARDEN_LINES.pick, GARDEN_LINES.done, GARDEN_LINES.tool,
  CATCH_LINES.all(), DOT_LINES.start, 'Alles gefunden!',
  // Musik, Sticker
  'Welches Lied möchtest du hören?', 'Schön gesungen!', 'Zeig mir deine Hände und mach mit!', 'Puh! Jetzt atmen wir tief ein. Und wieder aus.', 'Blitzeblank! Jetzt ausspucken.',
  'So klingen Wörter in anderen Sprachen!', 'Schieb die Sticker auf das Bild, wohin du magst!', 'Hier sammelst du Sticker. Spiel etwas, dann bekommst du einen!',
];

function* speech(): Generator<string> {
  yield* FIXED;
  yield* PRAISE;
  yield* CHEERS;
  for (const n of range(STEPS / BONUS_EVERY)) yield `Level ${n * BONUS_EVERY} geschafft!`;
  for (const id of STICKERS) yield* [stickerLine(id), introduction(id)];
  for (const id of FAVOURITES) yield tapAnimal(id);
  for (const name of ['Mika', ...NAMES]) yield `${name}!`;
  // Einfache Spiele
  for (const t of TINT_IDS) yield* [BUBBLE_LINES.farbe(t), TIDY_LINES.color(t)];
  for (const id of ['frosch', 'katze', 'ente', 'biene', 'fisch', 'maus', 'schmetterling', 'stern']) yield BUBBLE_LINES.freund(id);
  for (const a of ANIMALS) if (a.call) yield `${a.call}!`;
  for (const id of LOUD_IDS) yield* [SOUND_LINES.shows(id), SOUND_LINES.who(id)];
  for (const id of HIDERS) yield* [PEEK_LINES.found(id), PEEK_LINES.where(id), PEEK_LINES.other(id)];
  for (const n of range(20)) yield `${cap(NUMBERS[n]!)}!`;
  for (const n of range(10)) yield COUNT_LINES.pick(n);
  for (const id of Object.keys(COUNTABLE)) yield* [COUNT_LINES.howMany(id), ...range(10).map((n) => COUNT_LINES.these(n, id))];
  for (const a of range(5)) for (const b of range(5)) yield* [COUNT_LINES.plus(a, b), COUNT_LINES.sum(a, b)];
  // Ziehspiele
  for (const id of SHAPE_IDS) yield SHAPE_LINES.name(id);
  for (const i of range(SIZE_COUNT, 0)) yield SHAPE_LINES.size(i);
  for (const [animal, food] of FOOD) yield* [FOOD_LINES.likes(animal, food), FOOD_LINES.full(animal)];
  for (const t of THEMES) yield* [t.text, t.done];
  for (const id of Object.keys(CLOTHES)) yield* [DRESS_LINES.right(id), DRESS_LINES.wrong(id)];
  for (const id of SHADOWS) yield nameLine(id);
  // Backstube
  for (const id of GUESTS) yield* [...['eine Pizza', 'eine Torte', 'Plätzchen', 'ein Eis'].map((d) => guestLine(id, d)), ...range(9).map((n) => CAKE_LINES.age(nom(id), n))];
  for (const p of PIZZA_PICTURES) yield p.text;
  for (const t of [...PIZZA, ...CAKE, ...COOKIES]) for (const n of range(5)) yield amount(t, n);
  for (const t of SUNDAE) yield amount(t, 1);
  for (const name of CREAM_NAMES) yield CAKE_LINES.cream(name);
  for (const n of range(9)) yield CAKE_LINES.candles(n);
  for (const f of FLAVOURS) yield* [`${f[1]}!`, ICE_LINES.first(f[1]), ICE_LINES.next(f[1])];
  // Kleine Berufe
  for (const id of PATIENTS) yield* [VET_LINES.ill(id), VET_LINES.well(id)];
  for (const a of Object.values(AILMENTS)) yield* [a.says, a.ask, a.help];
  for (const id of Object.keys(VEHICLES)) yield* [WASH_LINES.dirty(id), WASH_LINES.clean(id)];
  for (const t of TINT_IDS) yield WASH_LINES.paint(t);
  for (const id of Object.keys(CROPS)) yield* [GARDEN_LINES.want(id), GARDEN_LINES.pack(id)];
  // Fangen, Unterschiede, Punkte
  for (const id of CATCH_IDS) yield CATCH_LINES.only(id);
  for (const n of range(5)) yield* [DIFF_LINES.ask(n), DIFF_LINES.left(n)];
  for (const id of DOT_IDS) yield DOT_LINES.found(id);
  // Denkspiele
  for (const id of MEMORY_KEYS) yield MEMORY_LINES.twice(id);
  for (const id of SHADOWS) yield MEMORY_LINES.shadow(id);
  for (const id of PAINTABLE) for (const t of TINT_IDS) yield* [MEMORY_LINES.tint(id, t), SEEK_LINES.where(id, t), SEEK_LINES.other(id, t), SEEK_LINES.found(id, t)];
  for (const kind of Object.values(SOUND_KINDS)) yield `${cap(kind.name)}!`;
  for (const id of SEEK_POOL) yield* [SEEK_LINES.where(id), SEEK_LINES.other(id), SEEK_LINES.found(id)];
  for (const [a, b] of RHYMES) yield* [RHYME_LINES.ask(a), RHYME_LINES.ask(b), RHYME_LINES.pair(a, b), RHYME_LINES.pair(b, a), RHYME_LINES.odd(a), RHYME_LINES.odd(b)];
  // Musik und Jahreszeiten
  yield* [PIANO_LINES.play, PIANO_LINES.listen, PIANO_LINES.again, PIANO_LINES.done, PIANO_LINES.free, ...PIANO_SONGS.map((s) => PIANO_LINES.song(s.title))];
  yield* FINGER_LINES;
  yield* MOVES.map(([text]) => text);
  yield* BRUSH;
  for (const s of Object.values(SEASONS)) yield* [s.text, ...s.things.map((t) => t[4])];
}

export function allLines(): Line[] {
  const lines = new Map<string, Line>();
  const add = (text: string, lang = 'de', calm = false) => {
    const key = `${lang}|${text.trim()}`;
    if (!lines.has(key)) lines.set(key, { lang, text: text.trim(), ...(calm && { calm }) });
  };
  // Geschichten: jede Seite an einem Stück, das klingt am natürlichsten. Persönliche satzweise.
  for (const story of STORIES) {
    if (story.personal) {
      for (const animal of FAVOURITES) for (const page of story.pages({ ...newProfile(), animal })) {
        for (const text of [page.text, ...page.props.map((p) => p.says ?? '')]) sentences(text).forEach((s) => add(s));
      }
    } else for (const page of story.pages(newProfile())) {
      add(page.text, 'de', story.bedtime);
      for (const p of page.props) if (p.says) sentences(p.says).forEach((s) => add(s));
    }
  }
  for (const text of speech()) sentences(text).forEach((s) => add(s));
  LANGUAGES.forEach((l, i) => {
    add(l.name, l.code.slice(0, 2));
    for (const word of Object.values(WORDS)) add(word[i]!, l.code.slice(0, 2));
  });
  return [...lines.values()];
}
