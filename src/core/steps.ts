import { levelOf, type Level, type Profile } from './store';

/** Jedes Levelspiel hat gleich viele Level. Alle fünf Level gibt es einen Sticker. */
export const STEPS = 30;
export const BONUS_EVERY = 5;

/** Ältere Kinder steigen etwas weiter oben ein. */
const START: Record<Level, number> = { 1: 1, 2: 4, 3: 8 };

/** Höchstes Level, das dieses Kind spielen darf. */
export const openStep = (p: Profile, game: string): number =>
  p.allLevels ? STEPS : Math.min(STEPS, Math.max(START[levelOf(p.age)], (p.progress[game] ?? 0) + 1));

/** Hier geht es beim Öffnen des Spiels weiter. */
export const nextStep = (p: Profile, game: string): number =>
  Math.min(STEPS, Math.max(START[levelOf(p.age)], (p.progress[game] ?? 0) + 1));

export function stepDone(p: Profile, game: string, step: number): void {
  p.progress[game] = Math.max(p.progress[game] ?? 0, step);
}

/** Nach dem letzten Level geht es mit zufälligen schweren Leveln endlos weiter. */
export const stepAfter = (step: number, random: () => number = Math.random): number =>
  step < STEPS ? step + 1 : STEPS / 2 + 1 + Math.floor((random() * STEPS) / 2);

/** Verteilt die Werte gleichmäßig über alle Level. */
export const ramp = <T>(step: number, values: readonly T[]): T =>
  values[Math.min(values.length - 1, Math.floor(((step - 1) / STEPS) * values.length))]!;

/** Wechselt ab `from` reihum durch die Spielarten, vorher gilt immer die erste. */
export const variant = <T>(step: number, from: number, kinds: readonly T[]): T =>
  step < from ? kinds[0]! : kinds[(step - from + 1) % kinds.length]!;
