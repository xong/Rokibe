/**
 * Kibis Zeigehand: macht den nächsten Handgriff vor. Beim Ziehen reist das echte Ding mit,
 * denn Zweijährige verstehen eine Hand allein noch nicht als Stellvertreter für die eigene.
 */
export type Gesture = 'tap' | 'drag' | 'rub' | 'slide' | 'trace';
export interface Aim {
  kind: Gesture;
  /** Womit die Bewegung beginnt. Ohne Angabe das markierte Ding selbst. */
  from?: Element | null;
  /** Stationen der Bewegung. */
  to?: (Element | null | undefined)[];
}

const aims = new WeakMap<Element, () => Aim>();
/** Sagt, welcher Handgriff zu einem mit `data-next` markierten Ding gehört. Ohne Angabe ist es Antippen. */
export const aim = (el: Element, how: () => Aim): void => void aims.set(el, how);
export const aimOf = (el: Element): Aim => aims.get(el)?.() ?? { kind: 'tap' };

/** Das Verb zur Bewegung, gesprochen während die Hand sie vormacht. */
export const COACH_LINES: Record<Gesture, string> = {
  tap: 'Tippe hier drauf!',
  drag: 'Schieb es mit dem Finger dorthin!',
  rub: 'Reib mit dem Finger hin und her!',
  slide: 'Schieb den Korb hin und her!',
  trace: 'Fahr mit dem Finger entlang!',
};

/** Das Kind tippt auf etwas, das allein nichts tut: Dann zeigt Kibi sofort, wie es geht. */
export const showMe = (el: Element): void => void el.dispatchEvent(new CustomEvent('showme', { bubbles: true }));

const HAND = '<svg viewBox="0 0 100 120"><path d="M34 12 Q34 3 43 3 Q52 3 52 12 V50 Q54 45 61 46 Q68 47 68 54 Q71 50 77 52 Q83 54 83 61 Q87 59 91 62 Q95 65 95 71 V86 Q95 117 65 117 Q46 117 36 101 L15 72 Q10 64 16 59 Q22 55 28 61 L34 68 Z" fill="#fff" stroke="#22384a" stroke-width="5" stroke-linejoin="round"/><path d="M52 50 V66 M68 56 V69 M83 62 V72" stroke="#22384a" stroke-width="4" stroke-linecap="round"/></svg>';
const TIP = [0.43, 0.04] as const; // Fingerspitze in der Zeichnung

const middle = (el: Element): [number, number] => {
  const r = el.getBoundingClientRect();
  return [r.left + r.width / 2, r.top + r.height / 2];
};

/** Das Kind ist einen Schritt weiter: Die Zeit bis zur nächsten Hilfe beginnt von vorn. */
export const progress = (el: Element): void => void el.dispatchEvent(new CustomEvent('progress', { bubbles: true }));

/** Weg des Fingers auf dem Bildschirm. Den nimmt die Zeigehand und in den Tests auch der Roboter. */
export function wayOf(el: Element): { kind: Gesture; start: Element; way: [number, number][] } {
  const { kind, from, to = [] } = aimOf(el);
  const start = from ?? el;
  const at = middle(start);
  const stops = to.filter((t): t is Element => !!t).map(middle);
  let way: [number, number][] = [at, ...stops];
  if (kind === 'rub') {
    const w = el.getBoundingClientRect().width * 0.9;
    way = [at, [at[0] + w, at[1]], [at[0] - w * 0.4, at[1] + w * 0.4], [at[0] + w, at[1] + w * 0.7]];
  }
  // Der Korb fährt nur waagerecht.
  if (kind === 'slide') {
    const y = start.getBoundingClientRect().top + start.getBoundingClientRect().height * 0.15;
    way = way.map(([x]) => [x, y]);
  }
  return { kind, start, way };
}
(globalThis as { wayOf?: typeof wayOf }).wayOf = wayOf; // nur für Tests

/** Zeigt den Handgriff zweimal. Liefert die Funktion zum Abbrechen. */
export function demonstrate(screen: HTMLElement, el: Element): () => void {
  const { kind, start, way } = wayOf(el);
  const at = way[0]!;

  const layer = document.createElement('div');
  layer.className = 'coach';
  const hand = document.createElement('div');
  hand.className = 'hand';
  hand.innerHTML = HAND;
  const move = way.length > 1;
  const time = move ? 1700 + way.length * 250 : 1300;
  const place = (x: number, y: number) => `translate(${x}px, ${y}px)`;
  const size = Math.min(130, Math.max(64, Math.min(innerWidth, innerHeight) * 0.17));
  hand.style.cssText = `width:${size}px;left:${-size * TIP[0]}px;top:${-size * 1.2 * TIP[1]}px`;

  /** Erscheinen, drücken, fahren, loslassen, verschwinden. */
  const frames = (x0: number, y0: number, fade: number): Keyframe[] => [
    { transform: place(way[0]![0] - x0, way[0]![1] - y0), opacity: 0, offset: 0 },
    { transform: place(way[0]![0] - x0, way[0]![1] - y0), opacity: fade, offset: 0.12 },
    ...way.map(([x, y], i) => ({ transform: place(x - x0, y - y0), opacity: fade, offset: 0.22 + (0.58 * i) / Math.max(1, way.length - 1), easing: 'ease-in-out' })),
    { transform: place(way.at(-1)![0] - x0, way.at(-1)![1] - y0), opacity: fade, offset: 0.9 },
    { transform: place(way.at(-1)![0] - x0, way.at(-1)![1] - y0), opacity: 0, offset: 1 },
  ];
  const timing = { duration: time, iterations: 2, fill: 'both' as const };

  if ((kind === 'drag' || kind === 'slide') && move) {
    const r = start.getBoundingClientRect();
    const twin = start.cloneNode(true) as HTMLElement;
    twin.removeAttribute('data-next');
    twin.classList.remove('hint', 'selected', 'on', 'nope');
    twin.classList.add('twin');
    Object.assign(twin.style, { position: 'absolute', left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, margin: '0', padding: getComputedStyle(start).padding, translate: 'none' });
    layer.append(twin);
    twin.animate(frames(way[0]![0], way[0]![1], 0.85), timing);
  }
  const ripple = document.createElement('div');
  ripple.className = 'ripple';
  if (!move) {
    ripple.style.transform = place(...at);
    layer.append(ripple);
  }
  layer.append(hand);
  hand.animate(frames(0, 0, 1), timing);
  // Der Finger drückt sichtbar auf.
  hand.firstElementChild!.animate(
    move ? [{ scale: 1.15 }, { scale: 1.15, offset: 0.13 }, { scale: 0.95, offset: 0.22 }, { scale: 0.95, offset: 0.82 }, { scale: 1.15, offset: 0.92 }, { scale: 1.15 }]
      : [{ scale: 1.2 }, { scale: 1.2, offset: 0.3 }, { scale: 0.9, offset: 0.45 }, { scale: 1.2, offset: 0.62 }, { scale: 1.2 }],
    { duration: time, iterations: 2 },
  ).onfinish = () => layer.remove();
  screen.append(layer);
  return () => layer.remove();
}
