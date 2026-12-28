import type { Profile } from './store';

/** Tagesschlüssel in Ortszeit, damit die Spielzeit um Mitternacht neu beginnt. */
export function dayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

/** Beginnt einen neuen Tag, falls nötig. */
export function rollDay(p: Profile, today: string): void {
  if (p.usedDay === today) return;
  p.usedDay = today;
  p.usedMs = 0;
  p.extraMin = 0;
}

export const allowedMs = (p: Profile): number => (p.limitMin === 0 ? Infinity : (p.limitMin + p.extraMin) * 60_000);
export const isOver = (p: Profile): boolean => p.usedMs >= allowedMs(p);

/** Gibt ab jetzt weitere Minuten frei, auch wenn das Limit schon überschritten war. */
export function grantMinutes(p: Profile, minutes: number): void {
  if (p.limitMin === 0) return;
  const usedMin = Math.ceil(p.usedMs / 60_000);
  p.extraMin = Math.max(p.extraMin, usedMin - p.limitMin) + minutes;
}

/**
 * Zählt nur sichtbare Zeit. Große Sprünge (Gerät schlief, App im Hintergrund)
 * zählen nicht als Spielzeit.
 */
export class PlayClock {
  private last: number | null = null;

  /** Liefert die gezählten Millisekunden. */
  tick(p: Profile, now: number, playing: boolean): number {
    let counted = 0;
    if (playing && this.last !== null) {
      const delta = now - this.last;
      if (delta > 0 && delta < 5000) counted = delta;
    }
    p.usedMs += counted;
    this.last = playing ? now : null;
    return counted;
  }
}
