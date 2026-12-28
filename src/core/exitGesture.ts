/** Position eines Fingers in Pixeln. */
export interface Touch { x: number; y: number }
export type Diagonal = 'falling' | 'rising';

/**
 * Eltern-Geste aus Romevi: zwei Finger halten zwei diagonal gegenüberliegende Ecken,
 * danach halten zwei Finger die beiden anderen Ecken.
 *
 * Zwei Schritte, weil ein Kind das Gerät beim Festhalten zufällig an einer Diagonale greifen kann.
 */
export class ExitGesture {
  private held: Diagonal | null = null;
  private heldSince = 0;
  private firstDoneAt = 0;
  /** Die bereits gehaltene Diagonale, solange die Geste auf den zweiten Schritt wartet. */
  firstDone: Diagonal | null = null;

  constructor(private readonly holdMs = 2000, private readonly gapMs = 5000) {}

  get isRunning(): boolean {
    return this.held !== null || this.firstDone !== null;
  }

  /** Bei jeder Änderung der aufliegenden Finger aufrufen. */
  onTouches(touches: Touch[], width: number, height: number, corner: number, now: number): void {
    const diagonal = diagonalOf(touches, width, height, corner);
    if (diagonal !== this.held) {
      this.held = diagonal;
      this.heldSince = now;
    }
  }

  /** Regelmäßig aufrufen: Ruhende Finger erzeugen keine Touch-Ereignisse. */
  tick(now: number): 'none' | 'first' | 'complete' {
    const { held, firstDone } = this;
    if (held && held !== firstDone && now - this.heldSince >= this.holdMs) {
      if (firstDone) {
        this.reset();
        return 'complete';
      }
      this.firstDone = held;
      this.firstDoneAt = now;
      return 'first';
    }
    if (firstDone) {
      if (held === firstDone) this.firstDoneAt = now; // Die Frist beginnt erst beim Loslassen.
      else if (!held && now - this.firstDoneAt > this.gapMs) this.firstDone = null;
    }
    return 'none';
  }

  reset(): void {
    this.held = null;
    this.firstDone = null;
  }
}

function diagonalOf(touches: Touch[], width: number, height: number, corner: number): Diagonal | null {
  if (touches.length !== 2) return null;
  const [left, right] = [...touches].sort((a, b) => a.x - b.x) as [Touch, Touch];
  if (left.x > corner || right.x < width - corner) return null;
  const top = (t: Touch) => t.y <= corner;
  const bottom = (t: Touch) => t.y >= height - corner;
  if (top(left) && bottom(right)) return 'falling';
  if (bottom(left) && top(right)) return 'rising';
  return null;
}
