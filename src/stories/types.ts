import type { BackgroundId } from '../art/scenes';
import type { PackId } from '../core/packs';
import type { Profile } from '../core/store';

/** Ein Bild in der Szene. x/y = Mitte in Prozent, size in Prozent der Szenenhöhe. */
export interface Prop {
  art: string;
  x: number;
  y: number;
  size: number;
  /** Spricht Kibi beim Antippen. */
  says?: string;
  anim?: 'hop' | 'float' | 'sway' | 'sleep';
  flip?: boolean;
}

/** Mitmachen: das genannte Bild so oft antippen, erst dann geht es weiter. */
export interface Task { prop: number; times: number; sound: 'knock' | 'wind' | 'pop' | 'tap'; effect: 'shake' | 'away' | 'hop' }

export interface Page {
  id: string;
  bg: BackgroundId;
  text: string;
  props: Prop[];
  task?: Task;
  /** Entscheidung: führt zu einer Seiten-id. */
  choices?: { art: string; label: string; to: string }[];
  /** Nächste Seite, sonst einfach die folgende. 'ende' beendet die Geschichte. */
  to?: string;
}

export interface Story {
  id: string;
  title: string;
  cover: string;
  pack: PackId;
  /** Ruhige Geschichte: langsam, wird dunkler, blättert selbst um und endet still. */
  bedtime?: boolean;
  /** Ändert sich je nach Kind und kann deshalb nicht selbst eingesprochen werden. */
  personal?: boolean;
  pages: (profile: Profile) => Page[];
}
