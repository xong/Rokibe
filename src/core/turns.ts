import { isOver } from './playTime';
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

interface Group { current: string; profiles: Profile[]; turns: Turns }

export const newTurns = (): Turns => ({ mode: 'aus', skip: [], ms: 0, due: false });

/** Das nächste Kind der Reihe nach, das mitspielt und heute noch Zeit hat. */
export function nextKid({ current, profiles, turns }: Group): Profile | null {
  if (turns.mode === 'aus') return null;
  const at = profiles.findIndex((p) => p.id === current);
  for (let i = 1; i < profiles.length; i++) {
    const p = profiles[(at + i) % profiles.length]!;
    if (!turns.skip.includes(p.id) && !isOver(p)) return p;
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
  const over = isOver(kid);
  if ((over || group.turns.due) && nextKid(group)) return 'wechsel';
  return over ? 'schluss' : 'weiter';
}
