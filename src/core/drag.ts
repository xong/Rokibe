import { sfx } from './audio';
import { aim, showMe } from './coach';
import { animate } from './dom';

/**
 * Ziehen mit großzügigem Einrasten. Für kleine Hände geht es auch ohne Ziehen:
 * erst das Ding antippen, dann das Ziel. Kommt nur noch ein Ziel infrage, genügt das Antippen.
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
  let selected: HTMLElement | null = null;
  const flying = new Set<HTMLElement>();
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
    [...items, ...targets].forEach((el) => el.removeAttribute('data-next'));
    // Ohne Ziel (falsches Kleidungsstück) führt der Hinweis zum nächsten passenden Ding.
    const next = (selected && goal(selected)) ?? items.find((i) => open.has(i) && !i.hidden && goal(i));
    next?.setAttribute('data-next', '');
    if (next && !targets.includes(next)) aim(next, () => ({ kind: 'drag', to: [goal(next)] }));
  };
  const select = (item: HTMLElement | null) => {
    selected?.classList.remove('selected');
    selected = item;
    item?.classList.add('selected');
    call(!!item);
    hint();
  };
  const tryDrop = (item: HTMLElement, target: HTMLElement) => {
    if (onDrop(item, target)) {
      open.delete(item);
      const next = waiting.shift();
      if (next) {
        item.hidden = true;
        item.after(next); // rückt genau in die Lücke
        next.hidden = false;
      } else item.classList.add('done');
      sfx.good();
    } else {
      sfx.hmm();
      animate(target, 'nope');
    }
    select(null);
  };

  /** Fliegt nach dem Antippen von selbst zum einzigen Ziel. */
  const fly = (item: HTMLElement, target: HTMLElement) => {
    flying.add(item);
    const [a, b] = [item.getBoundingClientRect(), target.getBoundingClientRect()];
    const to = `translate(${b.left + b.width / 2 - a.left - a.width / 2}px, ${b.top + b.height / 2 - a.top - a.height / 2}px)`;
    item.animate([{ transform: 'none' }, { transform: to }], { duration: 280, easing: 'ease-in-out' });
    setTimeout(() => {
      flying.delete(item);
      if (!signal.aborted && item.isConnected) tryDrop(item, target);
    }, 280);
  };

  for (const item of items) {
    item.classList.add('drag');
    item.addEventListener('pointerdown', (down) => {
      // Kein Blick auf isPrimary: Oft liegt schon ein Daumen auf dem Bild.
      if (!open.has(item) || flying.has(item) || item.classList.contains('dragging')) return;
      down.preventDefault();
      item.setPointerCapture(down.pointerId);
      onPick?.(item);
      const wasSelected = selected === item;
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
        const left = wanting();
        const sole = left.length === 1 ? left[0]! : null;
        const lifted = e.type === 'pointerup';
        const target = lifted && moved ? nearest(targets, e.clientX, e.clientY, goal(item)) ?? (sole && approached(sole, down, e) ? sole : null) : null;
        item.style.translate = '';
        if (target) tryDrop(item, target);
        else if (lifted && !moved && sole) {
          select(null);
          fly(item, sole);
        } else select(moved || wasSelected ? null : item);
      };
      const stop = new AbortController();
      signal.addEventListener('abort', () => stop.abort());
      item.addEventListener('pointermove', move, { signal: stop.signal });
      item.addEventListener('pointerup', up, { signal: stop.signal });
      item.addEventListener('pointercancel', up, { signal: stop.signal });
    }, { signal });
  }
  for (const target of targets) {
    target.addEventListener('click', () => (selected ? tryDrop(selected, target) : open.size && showMe(target)), { signal });
  }
  hint();
  return () => off.abort();
}

const reach = (t: HTMLElement, x: number, y: number): number => {
  const r = t.getBoundingClientRect();
  return Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2));
};
/** Der Finger kam dem Ziel mindestens um die halbe Strecke näher. */
const approached = (t: HTMLElement, from: PointerEvent, to: PointerEvent): boolean =>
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
