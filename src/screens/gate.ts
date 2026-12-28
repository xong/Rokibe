import { h, rnd } from '../core/dom';
import { ICONS } from './shell';

let openParents = () => {};
/** main.ts trägt hier den Elternbereich ein, das vermeidet einen Import-Kreis. */
export const setParentScreen = (fn: () => void): void => void (openParents = fn);

const HOLD_MS = 1500;

/** Schlossknopf für Eltern: gedrückt halten, dann eine Rechenaufgabe lösen. */
export function openGate(): HTMLElement {
  const button = h('button', { class: 'parentbutton', 'aria-label': 'Für Eltern: gedrückt halten' }, h('span', { html: ICONS.lock }), h('small', { text: 'Eltern: halten' }));
  let timer: ReturnType<typeof setTimeout>;
  const stop = () => {
    clearTimeout(timer);
    button.classList.remove('holding');
  };
  button.addEventListener('pointerdown', () => {
    button.classList.add('holding');
    timer = setTimeout(() => {
      stop();
      ask();
    }, HOLD_MS);
  });
  for (const type of ['pointerup', 'pointerleave', 'pointercancel']) button.addEventListener(type, stop);
  button.addEventListener('keydown', (e: KeyboardEvent) => e.key === 'Enter' && ask());
  return button;
}

function ask(): void {
  const a = 6 + rnd(4);
  const b = 3 + rnd(6);
  let typed = '';
  const shown = h('output', { text: '?' });
  const close = () => dialog.remove();
  const press = (key: string) => {
    typed = key === '⌫' ? typed.slice(0, -1) : (typed + key).slice(0, 2);
    shown.textContent = typed || '?';
    if (typed.length < 2 && Number(typed) !== a * b) return;
    if (Number(typed) === a * b) {
      close();
      openParents();
    } else {
      typed = '';
      shown.textContent = '?';
      shown.classList.add('nope');
      setTimeout(() => shown.classList.remove('nope'), 400);
    }
  };
  const dialog = h('div', { class: 'gate', role: 'dialog', 'aria-label': 'Elternbereich' }, h('div', { class: 'gatebox' },
    h('h2', { text: 'Für Eltern' }), h('p', {}, `${a} × ${b} = `, shown),
    h('div', { class: 'keys' }, ...['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0'].map((k) => h('button', { text: k, click: () => press(k) })),
      h('button', { text: 'Zurück', class: 'cancel', click: close }))));
  document.body.append(dialog);
}
