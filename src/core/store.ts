import { newTurns, type Turns } from './turns';

/** Alle Einstellungen und Fortschritte. Sie bleiben ausschließlich auf dem Gerät. */

export interface PlacedSticker { id: string; x: number; y: number }

export interface Profile {
  id: string;
  name: string;
  age: number;
  animal: string;
  /** Spielzeit pro Tag in Minuten, 0 = unbegrenzt. */
  limitMin: number;
  /** Heute zusätzlich erlaubte Minuten. */
  extraMin: number;
  usedDay: string;
  usedMs: number;
  stickers: string[];
  placed: PlacedSticker[];
  showAll: boolean;
  /** Höchstes geschafftes Level je Spiel. */
  progress: Record<string, number>;
  /** Wie oft das Kind jedes Spiel schon beendet hat. Am Anfang zeigt Kibi mehr. */
  known: Record<string, number>;
  /** Von den Eltern freigegeben: Alle Level sind wählbar. */
  allLevels: boolean;
  /** Farben der Ausmalbilder: je Motiv eine Farbe pro Fläche. */
  colored: Record<string, (string | null)[]>;
}

export interface State {
  onboarded: boolean;
  kidMode: boolean;
  current: string;
  profiles: Profile[];
  volumeCap: number;
  lockVolume: boolean;
  turns: Turns;
}

const KEY = 'rokibe';

export function newProfile(): Profile {
  return {
    id: Math.random().toString(36).slice(2, 10),
    name: '', age: 3, animal: 'hase', limitMin: 20, extraMin: 0,
    usedDay: '', usedMs: 0, stickers: [], placed: [], showAll: false, progress: {}, known: {}, allLevels: false, colored: {},
  };
}

function load(): State {
  const first = newProfile();
  const defaults: State = {
    onboarded: false, kidMode: false, current: first.id, profiles: [first], volumeCap: 60, lockVolume: true, turns: newTurns(),
  };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<State> | null;
    if (!saved?.profiles?.length) return defaults;
    const profiles = saved.profiles.map((p) => ({ ...newProfile(), ...p }));
    const current = profiles.some((p) => p.id === saved.current) ? saved.current! : profiles[0]!.id;
    return { ...defaults, ...saved, profiles, current, turns: { ...newTurns(), ...saved.turns } };
  } catch {
    return defaults; // Speicher gesperrt oder beschädigt: Die App läuft trotzdem.
  }
}

export const state: State = load();

export function save(): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch { /* ohne Speicher gelten die Werte bis zum Schließen */ }
}

export const profile = (): Profile => state.profiles.find((p) => p.id === state.current) ?? state.profiles[0]!;

export type Level = 1 | 2 | 3;
export const levelOf = (age: number): Level => (age <= 2 ? 1 : age === 3 ? 2 : 3);
