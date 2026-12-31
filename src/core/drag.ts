import { sfx } from './audio';
import { aim, progress, showMe } from './coach';
import { animate } from './dom';

/**
 * Ziehen mit großzügigem Einrasten. Angetipptes bewegt sich nicht, stattdessen zeigt Kibi das Schieben.
 */
export interface DragOptions {
  items: HTMLElement[];
  targets: HTMLElement[];
  /** true = passt. Das Spiel zeigt das Ergebnis dann selbst an. */
  onDrop: (item: HTMLElement, target: HTMLElement) => boolean;
  /** Das richtige Ziel, für den Hinweis nach einer Pause. */
  goal: (item: HTMLElement) => HTMLElement | undefined;
  onPick?: (item: HTMLElement) => void;
  /** Höchstens so viele Teile gleichzeitig zeigen. Für jedes erledigte rückt eines nach. */
  visible?: number;
}

const SNAP = 0.35; // Ziele fangen auch 35 % außerhalb ihres Rands.

export function dragAndDrop({ items, targets, onDrop, goal, onPick, visible = Infinity }: DragOptions): () => void {
  const open = new Set(items);
  /** Ziele, zu denen noch etwas gehört. Sie leuchten, sobald das Kind etwas in der Hand hat. */
  const wanting = () => targets.filter((t) => [...open].some((i) => goal(i) === t));
  const call = (on: boolean) => {
    const now = on ? wanting() : [];
    targets.forEach((t) => t.classList.toggle('calling', now.includes(t)));
  };
  const waiting = items.slice(visible);
  waiting.forEach((el) => (el.hidden = true));
  const off = new AbortController();
  const { signal } = off;

  const hint = () => {
    items.forEach((el) => el.removeAttribute('data-next'));
    // Dinge ohne Ziel (falsches Kleidungsstück) werden übersprungen.
    const next = items.find((i) => open.has(i) && !i.hidden && goal(i));
    next?.setAttribute('data-next', '');
  };
  const tryDrop = (item: HTMLElement, target: HTMLElement) => {
    if (!onDrop(item, target)) {
      sfx.hmm();
      animate(target, 'nope');
      return;
    }
    open.delete(item);
    const next = waiting.shift();
    if (next) {
      item.hidden = true;
      item.after(next); // rückt genau in die Lücke
      next.hidden = false;
    } else item.classList.add('done');
    sfx.good();
    progress(target);
    hint();
  };

  for (const item of items) {
    item.classList.add('drag');
    aim(item, () => ({ kind: 'drag', to: [goal(item)] }));
    item.addEventListener('pointerdown', (down) => {
      // Kein Blick auf isPrimary: Oft liegt schon ein Daumen auf dem Bild.
      if (!open.has(item) || item.classList.contains('dragging')) return;
      down.preventDefault();
      item.setPointerCapture(down.pointerId);
      onPick?.(item);
      let moved = false;
      item.classList.add('dragging');
      call(true);
      const move = (e: PointerEvent) => {
        const dx = e.clientX - down.clientX;
        const dy = e.clientY - down.clientY;
        if (Math.hypot(dx, dy) > 10) moved = true;
        item.style.translate = `${dx}px ${dy}px`;
      };
      const up = (e: PointerEvent) => {
        stop.abort();
        item.classList.remove('dragging');
        // Erst messen, dann das Leuchten abschalten: Es verändert Größe und Lage der Ziele.
        const left = wanting();
        const target = nearest(targets, e.clientX, e.clientY, goal(item)) ?? (left.length === 1 && approached(left[0]!, down, e) ? left[0]! : null);
        call(false);
        item.style.translate = '';
        if (e.type !== 'pointerup') return;
        if (!moved) return showMe(item);
        if (target) tryDrop(item, target);
      };
      const stop = new AbortController();
      signal.addEventListener('abort', () => stop.abort());
      item.addEventListener('pointermove', move, { signal: stop.signal });
      item.addEventListener('pointerup', up, { signal: stop.signal });
      item.addEventListener('pointercancel', up, { signal: stop.signal });
    }, { signal });
  }
  for (const target of targets) target.addEventListener('click', () => open.size && showMe(target), { signal });
  hint();
  return () => off.abort();
}

const reach = (t: Element, x: number, y: number): number => {
  const r = t.getBoundingClientRect();
  return Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2));
};
/** Der Finger kam dem Ziel mindestens um die halbe Strecke näher. */
export const approached = (t: Element, from: PointerEvent, to: PointerEvent): boolean =>
  reach(t, to.clientX, to.clientY) < reach(t, from.clientX, from.clientY) / 2;

/** Bei knappen Entscheidungen gewinnt das richtige Ziel: Hier zählt das Wissen, nicht das Zielen. */
function nearest(targets: HTMLElement[], x: number, y: number, right?: HTMLElement): HTMLElement | null {
  let best: HTMLElement | null = null;
  let bestDistance = Infinity;
  for (const t of targets) {
    const r = t.getBoundingClientRect();
    if (x < r.left - r.width * SNAP || x > r.right + r.width * SNAP) continue;
    if (y < r.top - r.height * SNAP || y > r.bottom + r.height * SNAP) continue;
    const d = reach(t, x, y) * (t === right ? 0.6 : 1);
    if (d < bestDistance) [best, bestDistance] = [t, d];
  }
  return best;
}
