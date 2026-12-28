import type { Activity } from '../core/activity';
import { art } from '../art/things';
import { birdSvg } from '../art/bird';
import { sfx } from '../core/audio';
import { animate, h } from '../core/dom';
import { onSpeech } from '../core/speech';
import { BONUS_EVERY, nextStep, openStep, STEPS } from '../core/steps';
import type { Profile } from '../core/store';
import { ICONS, show } from './shell';

/** Alle Level eines Spiels als Seerosenblätter. Geschaffte lassen sich noch einmal spielen. */
export function levelMap(activity: Activity, p: Profile, start: (step: number) => void, goHome: () => void): void {
  const [now, open] = [nextStep(p, activity.id), openStep(p, activity.id)];
  const done = p.progress[activity.id] ?? 0;
  const pads = Array.from({ length: STEPS }, (_, i) => {
    const n = i + 1;
    const pad = h('button', {
      class: `step${n <= done ? ' past' : ''}${n === now ? ' now' : ''}${n > open ? ' shut' : ''}`, 'aria-label': `Level ${n}`,
      html: n === now ? birdSvg() : n % BONUS_EVERY === 0 ? `<span class="bonus">${art('stern')}</span>` : '',
    }, h('b', { text: String(n) }));
    pad.addEventListener('click', () => {
      if (n > open) {
        sfx.hmm();
        return animate(pad, 'nope');
      }
      sfx.good();
      start(n);
    });
    return pad;
  });
  const home = h('button', { class: 'round homebutton', 'aria-label': 'Zur Übersicht', html: ICONS.home });
  home.addEventListener('click', () => {
    sfx.tap();
    goHome();
  });
  show(h('div', { class: 'screen menu levels' }, home, h('h1', { text: activity.title }), h('div', { class: 'steps' }, ...pads)));
  onSpeech(() => {});
}

/** Die fünf Blätter der aktuellen Etappe. Kibi hüpft vom geschafften zum nächsten. */
export function levelPath(step: number): HTMLElement {
  const first = Math.floor((step - 1) / BONUS_EVERY) * BONUS_EVERY + 1;
  const from = step - first;
  const last = Math.min(from + 1, BONUS_EVERY - 1);
  return h('div', { class: 'path', style: `--from:${from};--to:${last}` },
    ...Array.from({ length: BONUS_EVERY }, (_, i) => h('span', {
      class: `step${i <= from ? ' past' : ''}`, html: i === BONUS_EVERY - 1 ? `<span class="bonus">${art('stern')}</span>` : '',
    }, h('b', { text: String(first + i) }))),
    h('div', { class: 'jumper', html: birdSvg() }));
}
