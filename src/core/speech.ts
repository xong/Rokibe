import { Capacitor } from '@capacitor/core';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import { pieces, playClip } from './voice';

/**
 * Sprachausgabe. Feste Sätze kommen aus Kibis vertonter Stimme. Nur was dort fehlt,
 * etwa ein seltener Vorname, spricht die Stimme des Geräts.
 */

let current = 0;
let finishCurrent: (() => void) | null = null;
let stopClip: (() => void) | null = null;
let watcher: ((text: string | null) => void) | null = null;

/** Meldet jeden gesprochenen Text (null = fertig), damit Kibi den Schnabel bewegt und die Sprechblase zeigt. */
export function onSpeech(fn: (text: string | null) => void): void {
  watcher = fn;
}

/** `rate` und `pitch` gelten nur für die Gerätestimme. */
export interface SayOptions { lang?: string; rate?: number; pitch?: number; quiet?: boolean }

const PAUSE = 160; // zwischen zwei Sätzen
const pause = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const readingTime = (text: string, rate: number) => 700 + (text.length * 75) / rate;

function browserVoice(lang: string): SpeechSynthesisVoice | undefined {
  const voices = speechSynthesis.getVoices().filter((v) => v.lang.replace('_', '-').startsWith(lang.slice(0, 2)));
  return voices.find((v) => /natural|premium|enhanced|google/i.test(v.name)) ?? voices[0];
}

/**
 * Spricht einen Text und wartet bis zum Ende. Ein neuer Aufruf unterbricht den alten.
 * Liefert false, wenn unterbrochen wurde.
 */
export async function say(text: string, options: SayOptions = {}): Promise<boolean> {
  const { lang = 'de-DE', rate = 0.92, pitch = 1.15, quiet = false } = options;
  hush();
  const id = ++current;
  if (!quiet) watcher?.(text);
  const interrupted = new Promise<void>((resolve) => (finishCurrent = resolve));
  const read = async () => {
    for (const [i, piece] of pieces(text, lang).entries()) {
      if (i) await pause(PAUSE);
      if (id !== current) return;
      const clip = await playClip(piece, lang);
      if (id !== current) return clip?.stop();
      if (!clip) await speak(piece, lang, rate, pitch);
      else {
        stopClip = clip.stop;
        await pause(clip.ms);
      }
    }
  };
  await Promise.race([read(), interrupted]);
  if (id !== current) return false;
  finishCurrent = null;
  stopClip = null;
  watcher?.(null);
  return true;
}

/** Bricht das Sprechen sofort ab. */
export function hush(): void {
  current++;
  finishCurrent?.();
  finishCurrent = null;
  stopClip?.();
  stopClip = null;
  if (Capacitor.isNativePlatform()) void TextToSpeech.stop().catch(() => {});
  else if ('speechSynthesis' in globalThis) speechSynthesis.cancel();
  watcher?.(null);
}

/** Gerätestimme. Fehlt auch die, vergeht die Lesezeit, damit alles im richtigen Tempo weiterläuft. */
async function speak(text: string, lang: string, rate: number, pitch: number): Promise<void> {
  (globalThis as { spokenByDevice?: string[] }).spokenByDevice?.push(`${lang.slice(0, 2)}|${text}`); // nur für Tests
  const minimum = readingTime(text, rate);
  if (Capacitor.isNativePlatform()) {
    try {
      // Obergrenze, falls das System das Ende nie meldet.
      await Promise.race([TextToSpeech.speak({ text, lang, rate, pitch }), pause(minimum * 3 + 4000)]);
    } catch {
      await pause(minimum);
    }
    return;
  }
  if (!('speechSynthesis' in globalThis) || !browserVoice(lang)) return pause(minimum);
  await new Promise<void>((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    u.voice = browserVoice(lang)!;
    u.rate = rate;
    u.pitch = pitch;
    u.onend = () => resolve();
    u.onerror = () => void pause(minimum).then(resolve);
    setTimeout(resolve, minimum * 3 + 4000);
    speechSynthesis.speak(u);
  });
}

if (!Capacitor.isNativePlatform() && 'speechSynthesis' in globalThis) speechSynthesis.getVoices(); // lädt die Liste vor
