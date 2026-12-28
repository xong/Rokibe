import { sfx } from './audio';
import { animate } from './dom';

/**
 * Ziehen mit großzügigem Einrasten. Für kleine Hände geht es auch ohne Ziehen:
 * erst das Ding antippen, dann das Ziel.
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
  const waiting = items.slice(visible);
  waiting.forEach((el) => (el.hidden = true));
  const off = new AbortController();
  const { signal } = off;

  const hint = () => {
    [...items, ...targets].forEach((el) => el.removeAttribute('data-next'));
    // Ohne Ziel (falsches Kleidungsstück) führt der Hinweis zum nächsten passenden Ding.
    const next = (selected && goal(selected)) ?? items.find((i) => open.has(i) && !i.hidden && goal(i));
    next?.setAttribute('data-next', '');
  };
  const select = (item: HTMLElement | null) => {
    selected?.classList.remove('selected');
    selected = item;
    item?.classList.add('selected');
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

  for (const item of items) {
    item.classList.add('drag');
    item.addEventListener('pointerdown', (down) => {
      if (!open.has(item) || !down.isPrimary) return;
      down.preventDefault();
      item.setPointerCapture(down.pointerId);
      onPick?.(item);
      const wasSelected = selected === item;
      let moved = false;
      item.classList.add('dragging');
      const move = (e: PointerEvent) => {
        const dx = e.clientX - down.clientX;
        const dy = e.clientY - down.clientY;
        if (Math.hypot(dx, dy) > 10) moved = true;
        item.style.translate = `${dx}px ${dy}px`;
      };
      const up = (e: PointerEvent) => {
        stop.abort();
        item.classList.remove('dragging');
        const target = e.type === 'pointerup' && moved ? nearest(targets, e.clientX, e.clientY) : null;
        if (target) tryDrop(item, target);
        else select(moved || wasSelected ? null : item);
        item.style.translate = '';
      };
      const stop = new AbortController();
      signal.addEventListener('abort', () => stop.abort());
      item.addEventListener('pointermove', move, { signal: stop.signal });
      item.addEventListener('pointerup', up, { signal: stop.signal });
      item.addEventListener('pointercancel', up, { signal: stop.signal });
    }, { signal });
  }
  for (const target of targets) {
    target.addEventListener('click', () => selected && tryDrop(selected, target), { signal });
  }
  hint();
  return () => off.abort();
}

function nearest(targets: HTMLElement[], x: number, y: number): HTMLElement | null {
  let best: HTMLElement | null = null;
  let bestDistance = Infinity;
  for (const t of targets) {
    const r = t.getBoundingClientRect();
    if (x < r.left - r.width * SNAP || x > r.right + r.width * SNAP) continue;
    if (y < r.top - r.height * SNAP || y > r.bottom + r.height * SNAP) continue;
    const d = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2));
    if (d < bestDistance) [best, bestDistance] = [t, d];
  }
  return best;
}
