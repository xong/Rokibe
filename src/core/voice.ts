import { playSpeech } from './audio';
import index from '../voice/index.json';

/**
 * Kibis Stimme: Alle festen Sätze der App liegen vertont in einer einzigen Datei
 * (`public/voice/kibi.mp3`, erzeugt von `tools/voice.py`). Das Verzeichnis nennt je Satz
 * Anfang und Länge in Bytes und die Dauer in Millisekunden.
 */
type Entry = [start: number, bytes: number, ms: number];
const CLIPS = index as unknown as Record<string, Entry>;

export const clipKey = (text: string, lang = 'de'): string => `${lang.slice(0, 2)}|${text.trim()}`;
export const hasClip = (text: string, lang?: string): boolean => clipKey(text, lang) in CLIPS;

/** Zerlegt in Sätze. Namen stehen in den Texten immer als eigener Satz und lassen sich so einzeln sprechen. */
export const sentences = (text: string): string[] => text.match(/[^.!?:]+[.!?:]*/g)?.map((s) => s.trim()).filter((s) => /[\p{L}\d]/u.test(s)) ?? [];

/** Ganzer Text als eine Aufnahme, sonst satzweise. */
export const pieces = (text: string, lang?: string): string[] => (hasClip(text, lang) ? [text] : sentences(text));

let file: Promise<ArrayBuffer | null> | null = null;
/** Lädt die Stimme einmal in den Speicher. */
export function loadVoice(): Promise<ArrayBuffer | null> {
  file ??= (async () => {
    try {
      // Die Vorschau im Browser liefert die Stimme eingebettet mit.
      const inline = document.getElementById('kibi-voice')?.textContent;
      if (inline) return Uint8Array.from(atob(inline.trim()), (c) => c.charCodeAt(0)).buffer;
      const answer = await fetch('voice/kibi.mp3');
      return answer.ok ? await answer.arrayBuffer() : null;
    } catch {
      return null;
    }
  })();
  return file;
}

/** Spielt einen Satz ab. null = nicht vertont oder kein Ton möglich. */
export async function playClip(text: string, lang?: string): Promise<{ ms: number; stop: () => void } | null> {
  const clip = CLIPS[clipKey(text, lang)];
  if (!clip) return null;
  const all = await loadVoice();
  const stop = all && (await playSpeech(all.slice(clip[0], clip[0] + clip[1])));
  return stop ? { ms: clip[2], stop } : null;
}
