import type { Activity, Ctx } from '../core/activity';
import { art, named } from '../art/things';
import { sfx } from '../core/audio';
import { h, pick } from '../core/dom';
import { hush, onSpeech, say } from '../core/speech';
import { levelOf, profile, save, state } from '../core/store';
import { gameEnded, nextKid, whatNext } from '../core/turns';
import { awardSticker } from '../extras/places';
import { ICONS, kibi, show } from './shell';

const HINT_AFTER = 9000;
const CHEERS = ['Super gemacht!', 'Das war toll!', 'Du bist spitze!', 'Juhu, geschafft!'];

/** Meldet der laufenden Aktivität, dass Spielzeit oder Runde vorbei sind. */
let announceEnd: (() => void) | null = null;
export const notifyTimeUp = (): void => announceEnd?.();

export function play(activity: Activity, goHome: () => void): void {
  const p = profile();
  const stage = h('div', { class: 'stage' });
  const bubble = h('p', { class: 'speech' });
  const bird = kibi(() => void repeat());
  const homeButton = h('button', { class: 'round homebutton', 'aria-label': 'Zur Übersicht', html: ICONS.home });
  const side = h('div', { class: 'side' }, homeButton, bird);
  const screen = h('div', { class: `screen play cat-${activity.category}`, 'data-activity': activity.id }, side, h('div', { class: 'main' }, bubble, stage));

  let alive = true;
  let finished = false;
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
    stage, level: levelOf(p.age), profile: p,
    get alive() { return alive; },
    async say(text, o = {}) {
      if (!alive) return false;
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
      if (o.calm) {
        end();
        return goHome();
      }
      celebrate(o.text ?? pick(CHEERS));
    },
  };
  const repeat = () => ctx.say(spoken, options);

  onSpeech((text) => {
    bird.dataset.mood = text ? 'spricht' : 'ruhig';
    if (text) bubble.textContent = text;
    bubble.classList.toggle('on', !!text);
  });

  // Nach einer Pause wackelt das, was als Nächstes dran ist.
  let lastTouch = performance.now();
  const touched = () => {
    lastTouch = performance.now();
    stage.querySelectorAll('.hint').forEach((el) => el.classList.remove('hint'));
  };
  screen.addEventListener('pointerdown', touched, { capture: true });
  screen.addEventListener('pointermove', (e) => e.buttons && touched(), { capture: true });
  const hintTimer = setInterval(() => {
    if (!finished && performance.now() - lastTouch > HINT_AFTER) stage.querySelector('[data-next]')?.classList.add('hint');
  }, 1000);

  homeButton.addEventListener('click', () => {
    sfx.tap();
    if (!finished) gameEnded(state.turns, false, performance.now() - started);
    end();
    goHome();
  });

  if (activity.freeSeconds) {
    const done = h('button', { class: 'round donebutton', 'aria-label': 'Fertig', html: ICONS.check });
    done.addEventListener('click', () => ctx.finish());
    side.append(done);
  }

  announceEnd = () => {
    if (finished || screen.classList.contains('lastround')) return;
    screen.classList.add('lastround');
    // Geschichten und Schlaflieder nicht unterbrechen, der Mond am Rand genügt.
    side.append(h('span', { class: 'moon', html: art('mond') }));
    if (activity.category === 'spiele') void say(`Du darfst noch fertig spielen. ${whatNext(state) === 'wechsel' ? `Danach ist ${nextKid(state)!.name || 'das nächste Kind'} dran.` : 'Danach ist Schluss für heute.'}`);
    if (activity.freeSeconds) later(() => ctx.finish(), activity.freeSeconds * 1000);
  };

  function celebrate(text: string): void {
    const sticker = awardSticker(p);
    gameEnded(state.turns, true, 0);
    save();
    const over = whatNext(state) !== 'weiter';
    sfx.win();
    const again = h('button', { class: 'round again', 'aria-label': 'Noch einmal', html: ICONS.again });
    const home = h('button', { class: 'round', 'aria-label': 'Zur Übersicht', html: ICONS.home });
    again.addEventListener('click', () => {
      end();
      play(activity, goHome);
    });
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
    const message = sticker ? `${text} Du bekommst einen Sticker: ${named(sticker).name}!` : text;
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
