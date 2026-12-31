import { allowedMs, isOver } from './playTime';
import type { Profile } from './store';

/** Abwechselnd spielen: nach jedem Spiel oder nach einer festen Zeit ist das nächste Kind dran. */
export interface Turns {
  /** 'aus', 'spiel' (nach jedem Spiel) oder Minuten je Runde. */
  mode: 'aus' | 'spiel' | number;
  /** Kinder, die gerade nicht mitspielen. */
  skip: string[];
  /** Spielzeit in der laufenden Runde. */
  ms: number;
  /** Runde vorbei: Sobald das laufende Spiel zu Ende ist, wird gewechselt. */
  due: boolean;
}

export interface Group { current: string; profiles: Profile[]; turns: Turns }

export const newTurns = (): Turns => ({ mode: 'aus', skip: [], ms: 0, due: false });

/** So viel Rückstand gilt noch als gleich lange gespielt. Länger als die Nachspielzeit, sonst wechselten sich die Kinder endlos ab. */
export const FAIR_MS = 90_000;
/** Weiter als so viel übers Limit zieht niemand die anderen mit. */
const CATCH_UP_MS = 10 * 60_000;

/** Alle, die beim Abwechseln mitmachen. */
export const players = ({ profiles, turns }: Group): Profile[] => (turns.mode === 'aus' ? [] : profiles.filter((p) => !turns.skip.includes(p.id)));
export const takingTurns = (group: Group): boolean => players(group).length > 1;

/**
 * Genug gespielt für heute? Beim Abwechseln reicht die eigene Zeit allein nicht:
 * Hat ein Kind sein letztes Spiel überzogen, holen die anderen das noch auf.
 */
export function hasEnough(group: Group, kid: Profile): boolean {
  if (!isOver(kid)) return false;
  const all = players(group);
  if (all.length < 2 || !all.includes(kid)) return true;
  const longest = Math.max(...all.map((p) => p.usedMs));
  return kid.usedMs >= Math.min(longest, allowedMs(kid) + CATCH_UP_MS) - FAIR_MS;
}

/** Wer sich abwechselt, hat dieselbe Spielzeit am Tag. Ohne Vorgabe gilt die kürzeste. */
export function shareLimit(group: Group, limitMin?: number): void {
  if (!takingTurns(group)) return;
  const all = players(group);
  const limits = all.map((p) => p.limitMin).filter((n) => n > 0);
  const limit = limitMin ?? (limits.length ? Math.min(...limits) : 0);
  const extra = limitMin === undefined ? Math.max(...all.map((p) => p.extraMin)) : 0;
  for (const p of all) [p.limitMin, p.extraMin] = [limit, extra];
}

/** Das nächste Kind der Reihe nach, das mitspielt und heute noch Zeit hat. */
export function nextKid(group: Group): Profile | null {
  const { current, profiles, turns } = group;
  if (turns.mode === 'aus') return null;
  const at = profiles.findIndex((p) => p.id === current);
  for (let i = 1; i < profiles.length; i++) {
    const p = profiles[(at + i) % profiles.length]!;
    if (!turns.skip.includes(p.id) && !hasEnough(group, p)) return p;
  }
  return null;
}

/** Zählt die Spielzeit der Runde mit. */
export function addTurnTime(turns: Turns, ms: number): void {
  turns.ms += ms;
  if (typeof turns.mode === 'number' && turns.ms >= turns.mode * 60_000) turns.due = true;
}

/** Ein Spiel ging zu Ende. Kurz hineinschauen und wieder gehen zählt nicht als Runde. */
export function gameEnded(turns: Turns, finished: boolean, playedMs: number): void {
  if (turns.mode === 'spiel' && (finished || playedMs >= 60_000)) turns.due = true;
}

export function startTurn(group: Group, kid: string): void {
  group.current = kid;
  group.turns.ms = 0;
  group.turns.due = false;
}

/** Was nach dem laufenden Spiel kommt: weiterspielen, Wechsel oder Schluss für heute. */
export function whatNext(group: Group): 'weiter' | 'wechsel' | 'schluss' {
  const kid = group.profiles.find((p) => p.id === group.current)!;
  const over = hasEnough(group, kid);
  if ((over || group.turns.due) && nextKid(group)) return 'wechsel';
  return over ? 'schluss' : 'weiter';
}
