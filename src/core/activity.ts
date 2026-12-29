import type { SayOptions } from './speech';
import type { PackId } from './packs';
import type { Level, Profile } from './store';

/** Was ein Spiel, eine Geschichte oder ein Lied von der App bekommt. */
export interface Ctx {
  stage: HTMLElement;
  level: Level;
  /** Aktuelles Level (1 bis STEPS) bei Spielen mit `steps`, sonst 1. */
  step: number;
  profile: Profile;
  /** Spricht und merkt sich den Text, damit Kibi ihn auf Antippen wiederholt. false = unterbrochen. */
  say(text: string, options?: SayOptions): Promise<boolean>;
  /** Wie setTimeout, endet aber mit der Aktivität. */
  later(fn: () => void, ms: number): void;
  wait(ms: number): Promise<boolean>;
  /** Wird beim Verlassen aufgerufen. */
  cleanup(fn: () => void): void;
  /** Runde geschafft: Jubel, Sticker und bei abgelaufener Zeit das Ende. */
  finish(options?: { text?: string; calm?: boolean }): void;
  readonly alive: boolean;
}

/** `rollen`: Backen, Tierarzt und andere Spiele zum Nachahmen der Großen. */
export type Category = 'spiele' | 'rollen' | 'geschichten' | 'musik';

export interface Activity {
  id: string;
  title: string;
  icon: string;
  category: Category;
  pack: PackId;
  /** Ab welcher Altersstufe die Aktivität erscheint (1 = 2 Jahre, 2 = 3 Jahre, 3 = ab 4 Jahre). */
  minLevel?: Level;
  /**
   * Freies Spiel ohne eigenes Ende: zeigt einen Fertig-Knopf. Nach Ablauf der Spielzeit
   * bleiben so viele Sekunden, dann endet es sanft von selbst.
   */
  freeSeconds?: number;
  /** Spiel mit Leveln: `ctx.step` bestimmt Aufgabe und Schwierigkeit. */
  steps?: boolean;
  start(ctx: Ctx): void;
}
