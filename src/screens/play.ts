import type { Activity, Ctx } from '../core/activity';
import { art } from '../art/things';
import { sfx } from '../core/audio';
import { aimOf, COACH_LINES, demonstrate } from '../core/coach';
import { h, pick } from '../core/dom';
import { hush, onSpeech, say } from '../core/speech';
import { BONUS_EVERY, nextStep, stepAfter, stepDone, STEPS } from '../core/steps';
import { levelOf, profile, save, state } from '../core/store';
import { gameEnded, takingTurns, whatNext } from '../core/turns';
import { awardSticker } from '../extras/places';
import { CHEERS, stickerLine } from './cheers';
import { levelMap, levelPath } from './levels';
import { ICONS, kibi, show } from './shell';

/** Kommt das Kind so lange nicht voran, zeigt Kibis Hand den nächsten Handgriff. Am Anfang eines Spiels hilft sie früher. */
const HELP_AFTER = 8000;
const HELP_AFTER_NEW = 5000;
const NEW_ROUNDS = 3;

/**
 * Beim Abwechseln wartet das nächste Kind. Deshalb endet dann jedes Spiel von selbst,
 * auch wenn es kein eigenes Ende hat oder das Kind nicht weiterkommt.
 */
const MINUTE = 60_000;
const TURN_FREE = 3 * MINUTE;
const TURN_LEVEL = 5 * MINUTE;
const TURN_STORY = 10 * MINUTE;
/** So lange läuft es nach der Ankündigung noch weiter. */
const LAST_FREE = 20_000;
const LAST_LEVEL = MINUTE;
/** Geschichten und Lieder enden selbst, nur nicht, wenn niemand mehr weiterblättert. */
const STORY_IDLE = 45_000;

/** Meldet der laufenden Aktivität, dass Spielzeit oder Runde vorbei sind. */
let announceEnd: (() => void) | null = null;
export const notifyTimeUp = (): void => announceEnd?.();

export function play(activity: Activity, goHome: () => void, level?: number): void {
  const p = profile();
  const step = activity.steps ? (level ?? nextStep(p, activity.id)) : 1;
  const stage = h('div', { class: 'stage' });
  const bubble = h('p', { class: 'speech' });
  const bird = kibi(() => void repeat());
  const homeButton = h('button', { class: 'round homebutton', 'aria-label': 'Zur Übersicht', html: ICONS.home });
  const side = h('div', { class: 'side' }, homeButton, bird);
  const screen = h('div', { class: `screen play cat-${activity.category}`, 'data-activity': activity.id }, side, h('div', { class: 'main' }, bubble, stage));

  let alive = true;
  let finished = false;
  let closing = false; // sanft beendet, das Spiel selbst darf nichts mehr sagen
  const started = performance.now();
  let spoken = '';
  let options = {};
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const cleanups: (() => void)[] = [];

  const end = () => {
    if (!alive) return;
    alive = false;
    timers.forEach(clearTimeout);
    cleanups.forEach((fn) => fn());
    clearInterval(hintTimer);
    clearInterval(turnTimer);
    announceEnd = null;
    onSpeech(() => {});
    hush();
  };
  const later = (fn: () => void, ms: number) => {
    const t = setTimeout(() => {
      timers.delete(t);
      if (alive) fn();
    }, ms);
    timers.add(t);
  };

  const ctx: Ctx = {
    stage, level: levelOf(p.age), step, profile: p,
    get alive() { return alive; },
    async say(text, o = {}) {
      if (!alive || closing) return false;
      if (!o.quiet) {
        spoken = text;
        options = o;
      }
      return (await say(text, o)) && alive;
    },
    later,
    wait: (ms) => new Promise((resolve) => {
      later(() => resolve(true), ms);
      cleanups.push(() => resolve(false));
    }),
    cleanup: (fn) => void cleanups.push(fn),
    finish(o = {}) {
      if (finished || !alive) return;
      finished = true;
      coachOff();
      p.known[activity.id] = (p.known[activity.id] ?? 0) + 1;
      if (o.calm) {
        end();
        return goHome();
      }
      if (!activity.steps) return celebrate(o.text ?? pick(CHEERS));
      stepDone(p, activity.id, step);
      if (step % BONUS_EVERY === 0 || step === STEPS) celebrate(`${pick(CHEERS)} Level ${step} geschafft!`);
      else levelUp();
    },
  };
  const repeat = () => {
    const done = ctx.say(spoken, options);
    if (coached) coach();
    return done;
  };

  onSpeech((text) => {
    bird.dataset.mood = text ? 'spricht' : 'ruhig';
    if (text) bubble.textContent = text;
    bubble.classList.toggle('on', !!text);
  });

  // Geschichten und Lieder haben eigene Zeichen, dort wackelt nur das nächste Ding.
  const coached = activity.category === 'spiele' || activity.category === 'rollen';
  const fresh = (p.known[activity.id] ?? 0) < NEW_ROUNDS;
  let coachOff = () => {};
  let quiet = 0; // Vorführungen, seit das Kind zuletzt etwas getan hat
  let told = 0;
  let misses = 0;
  let lastNext: Element | null = null;
  let lastStep = performance.now(); // zuletzt vorangekommen oder Hilfe bekommen
  let lastTouch = 0;
  let explained = false;
  const nextThing = () => [...stage.querySelectorAll('[data-next]')].find((el) => {
    const r = el.getBoundingClientRect();
    return r.width && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight;
  });
  const coach = () => {
    const el = nextThing();
    if (!el || finished || !alive) return;
    coachOff();
    coachOff = demonstrate(screen, el);
    misses = 0;
    lastStep = performance.now();
    // Das passende Verb dazu, aber nie Kibi ins Wort fallen und nicht nerven.
    if (bird.dataset.mood !== 'spricht' && told < 3) {
      told++;
      void say(COACH_LINES[aimOf(el).kind]);
    }
  };
  const touched = () => {
    lastTouch = performance.now();
    quiet = 0;
    stage.querySelectorAll('.hint').forEach((el) => el.classList.remove('hint'));
  };
  screen.addEventListener('pointerdown', touched, { capture: true });
  screen.addEventListener('pointermove', (e) => e.buttons && touched(), { capture: true });
  const stepped = () => {
    lastStep = performance.now();
    misses = 0;
  };
  screen.addEventListener('progress', () => {
    stepped();
    coachOff(); // verstanden
  });
  const hintTimer = setInterval(() => {
    if (finished) return;
    const next = nextThing();
    if (!next) return stepped();
    // Fallendes Obst und Seifenblasen wechseln von allein, das ist noch kein Fortschritt des Kindes.
    if (next !== lastNext && aimOf(next).kind !== 'slide' && !next.matches('.bubble')) stepped();
    lastNext = next;
    const now = performance.now();
    // Solange Kibi die Aufgabe noch erklärt, zählt die Zeit nicht.
    if (!explained && bird.dataset.mood === 'spricht') return void (lastStep = now);
    explained = true;
    // Auch wer eifrig probiert, bekommt Hilfe, nur nicht mitten in einer Bewegung.
    if (now - lastStep < (coached && fresh ? HELP_AFTER_NEW : HELP_AFTER) || now - lastTouch < 350) return;
    next.classList.add('hint');
    if (coached && quiet < 4) {
      quiet++;
      coach();
    }
  }, 250);
  // Mehrmals daneben: nicht warten, sondern gleich helfen.
  screen.addEventListener('miss', () => {
    if (coached && ++misses >= (fresh ? 2 : 3)) {
      misses = 0;
      later(coach, 700);
    }
  });
  screen.addEventListener('showme', () => coached && later(coach, 60));

  const story = !activity.freeSeconds && !coached;
  const turnBegan = state.turns.ms; // zählt nur sichtbare Zeit
  let announcedAt = 0;
  const turnTimer = setInterval(() => {
    if (finished || !takingTurns(state)) return;
    const { turns } = state;
    if (!screen.classList.contains('lastround')) {
      if (turns.mode !== 'spiel' || turns.due || turns.ms - turnBegan < (activity.freeSeconds ? TURN_FREE : story ? TURN_STORY : TURN_LEVEL)) return;
      turns.due = true;
      if (whatNext(state) !== 'weiter') announceEnd?.();
      return;
    }
    const over = turns.ms - announcedAt;
    if (story) {
      const waiting = !!nextThing() && bird.dataset.mood !== 'spricht';
      if (waiting && over > STORY_IDLE && performance.now() - lastTouch > STORY_IDLE) wrapUp();
    } else if (over >= (activity.freeSeconds ? LAST_FREE : LAST_LEVEL)) wrapUp();
  }, 500);

  /** Beendet das laufende Spiel freundlich, damit das nächste Kind drankommt. */
  function wrapUp(): void {
    if (finished || !alive) return;
    if (activity.freeSeconds) return ctx.finish();
    finished = closing = true;
    coachOff();
    gameEnded(state.turns, true, 0);
    save();
    sfx.good();
    const cheer = kibi();
    cheer.dataset.mood = 'jubelt';
    screen.append(h('div', { class: 'party small' }, cheer));
    void say('Das hast du gut gemacht!').then(() => later(() => {
      end();
      goHome();
    }, 500));
  }

  homeButton.addEventListener('click', () => {
    sfx.tap();
    if (!finished) gameEnded(state.turns, false, performance.now() - started);
    end();
    goHome();
  });

  if (activity.steps) {
    // Die Zahl zeigt das Level. Antippen öffnet die Levelkarte.
    const badge = h('button', { class: 'levelbadge', 'aria-label': `Level ${step}, Levelkarte öffnen`, text: String(step) });
    badge.addEventListener('click', () => {
      sfx.tap();
      if (!finished) gameEnded(state.turns, false, performance.now() - started);
      end();
      if (whatNext(state) !== 'weiter') return goHome();
      levelMap(activity, p, (n) => play(activity, goHome, n), goHome);
    });
    side.append(badge);
  }

  if (activity.freeSeconds) {
    const done = h('button', { class: 'round donebutton', 'aria-label': 'Fertig', html: ICONS.check });
    done.addEventListener('click', () => ctx.finish());
    side.append(done);
  }

  announceEnd = () => {
    if (finished || screen.classList.contains('lastround')) return;
    screen.classList.add('lastround');
    announcedAt = state.turns.ms;
    const change = whatNext(state) === 'wechsel';
    const shared = takingTurns(state);
    // Geschichten und Schlaflieder nicht unterbrechen, der Mond am Rand genügt.
    side.append(h('span', { class: 'moon', html: art('mond') }));
    if (activity.category === 'spiele' || activity.category === 'rollen') {
      if (shared && activity.freeSeconds) void say(change ? 'Gleich ist das nächste Kind dran!' : 'Gleich ist Schluss für heute!');
      else void say(`Du darfst noch fertig spielen. ${change ? 'Danach ist das nächste Kind dran.' : 'Danach ist Schluss für heute.'}`);
    }
    if (activity.freeSeconds && !shared) later(() => ctx.finish(), activity.freeSeconds * 1000);
  };

  const goOn = () => {
    end();
    play(activity, goHome, activity.steps ? stepAfter(step) : undefined);
  };

  /** Kleiner Jubel nach einem Level: Kibi hüpft ein Seerosenblatt weiter, dann geht es von selbst los. */
  function levelUp(): void {
    gameEnded(state.turns, true, 0);
    save();
    const over = whatNext(state) !== 'weiter';
    sfx.win();
    screen.append(h('div', { class: 'party small' }, levelPath(step)));
    void ctx.say(pick(CHEERS)).then(() => later(() => {
      if (!over) return goOn();
      end();
      goHome();
    }, 500));
  }

  function celebrate(text: string): void {
    const sticker = awardSticker(p);
    gameEnded(state.turns, true, 0);
    save();
    const over = whatNext(state) !== 'weiter';
    sfx.win();
    const again = h('button', { class: 'round again', 'aria-label': activity.steps ? 'Nächstes Level' : 'Noch einmal', html: activity.steps ? ICONS.next : ICONS.again });
    const home = h('button', { class: 'round', 'aria-label': 'Zur Übersicht', html: ICONS.home });
    again.addEventListener('click', goOn);
    home.addEventListener('click', () => {
      end();
      goHome();
    });
    const colors = ['#e5484d', '#f7c325', '#4fae3f', '#3b8fe0', '#8a63cf', '#f58a3a'];
    const confetti = h('div', { class: 'confetti' }, ...Array.from({ length: 36 }, (_, i) =>
      h('i', { style: `left:${(i * 29) % 100}%;background:${colors[i % 6]};animation-delay:${((i * 7) % 12) / 10}s` })));
    const cheer = kibi();
    cheer.dataset.mood = 'jubelt';
    screen.append(h('div', { class: 'party' }, confetti, cheer,
      sticker ? h('div', { class: 'won', html: art(sticker) }) : null,
      over ? null : h('div', { class: 'row' }, home, again)));
    if (activity.steps) screen.querySelector('.party')!.append(levelPath(step));
    const message = sticker ? `${text} ${stickerLine(sticker)}` : text;
    void ctx.say(message).then(() => {
      if (!over || !alive) return;
      later(() => {
        end();
        goHome(); // zeigt den Schlussbildschirm oder den Wechsel
      }, 1200);
    });
  }

  show(screen, end);
  activity.start(ctx);
  if (whatNext(state) !== 'weiter') announceEnd();
}
