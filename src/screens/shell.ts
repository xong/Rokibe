import { birdSvg } from '../art/bird';
import { h } from '../core/dom';

export const app = document.getElementById('app')!;

export const ICONS = {
  home: '<svg viewBox="0 0 100 100"><path d="M10 50 L50 14 L90 50 M22 44 V84 H42 V62 H58 V84 H78 V44" stroke="currentColor" stroke-width="11" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  again: '<svg viewBox="0 0 100 100"><path d="M78 34 A34 34 0 1 0 84 56 M82 12 V36 H58" stroke="currentColor" stroke-width="11" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  check: '<svg viewBox="0 0 100 100"><path d="M18 54 L42 76 L84 26" stroke="currentColor" stroke-width="15" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  lock: '<svg viewBox="0 0 100 100"><rect x="20" y="44" width="60" height="44" rx="10" fill="currentColor"/><path d="M32 44 V30 Q32 12 50 12 Q68 12 68 30 V44" stroke="currentColor" stroke-width="9" fill="none"/></svg>',
  back: '<svg viewBox="0 0 100 100"><path d="M66 18 L32 50 L66 82" stroke="currentColor" stroke-width="15" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  next: '<svg viewBox="0 0 100 100"><path d="M34 18 L68 50 L34 82" stroke="currentColor" stroke-width="15" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};

/** Kibi als Knopf: Antippen wiederholt die Ansage. */
export function kibi(onTap?: () => void): HTMLElement {
  const el = h('button', { class: 'kibi', 'aria-label': 'Kibi', 'data-mood': 'ruhig', html: birdSvg() });
  if (onTap) el.addEventListener('click', onTap);
  return el;
}

/** Wechselt den Bildschirm. `leave` läuft beim nächsten Wechsel. */
let leaveCurrent = () => {};
export function show(screen: HTMLElement, leave: () => void = () => {}): void {
  leaveCurrent();
  leaveCurrent = leave;
  app.replaceChildren(screen);
}
