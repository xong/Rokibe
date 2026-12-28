import { Capacitor } from '@capacitor/core';
import { TextToSpeech } from '@capacitor-community/text-to-speech';

/** Sprachausgabe: im App-Paket über die Systemstimme, im Browser über speechSynthesis. */

let current = 0;
let finishCurrent: (() => void) | null = null;
let watcher: ((text: string | null) => void) | null = null;

/** Meldet jeden gesprochenen Text (null = fertig), damit Kibi den Schnabel bewegt und die Sprechblase zeigt. */
export function onSpeech(fn: (text: string | null) => void): void {
  watcher = fn;
}

export interface SayOptions { lang?: string; rate?: number; pitch?: number; quiet?: boolean }

const readingTime = (text: string, rate: number) => 700 + (text.length * 75) / rate;

function browserVoice(lang: string): SpeechSynthesisVoice | undefined {
  const voices = speechSynthesis.getVoices().filter((v) => v.lang.replace('_', '-').startsWith(lang.slice(0, 2)));
  return voices.find((v) => /natural|premium|enhanced|google/i.test(v.name)) ?? voices[0];
}

/**
 * Spricht einen Text und wartet bis zum Ende. Ein neuer Aufruf unterbricht den alten.
 * Liefert false, wenn unterbrochen wurde. Fehlt eine Stimme, wartet die Funktion die Lesezeit ab,
 * damit Geschichten trotzdem im richtigen Tempo weiterlaufen.
 */
export async function say(text: string, options: SayOptions = {}): Promise<boolean> {
  const { lang = 'de-DE', rate = 0.92, pitch = 1.15, quiet = false } = options;
  hush();
  const id = ++current;
  if (!quiet) watcher?.(text);
  await Promise.race([
    speak(text, lang, rate, pitch),
    new Promise<void>((resolve) => (finishCurrent = resolve)),
  ]);
  if (id !== current) return false;
  finishCurrent = null;
  watcher?.(null);
  return true;
}

/** Bricht das Sprechen sofort ab. */
export function hush(): void {
  current++;
  finishCurrent?.();
  finishCurrent = null;
  if (Capacitor.isNativePlatform()) void TextToSpeech.stop().catch(() => {});
  else if ('speechSynthesis' in globalThis) speechSynthesis.cancel();
  watcher?.(null);
}

async function speak(text: string, lang: string, rate: number, pitch: number): Promise<void> {
  const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
  const minimum = readingTime(text, rate);
  if (Capacitor.isNativePlatform()) {
    try {
      // Obergrenze, falls das System das Ende nie meldet.
      await Promise.race([TextToSpeech.speak({ text, lang, rate, pitch }), wait(minimum * 3 + 4000)]);
    } catch {
      await wait(minimum);
    }
    return;
  }
  if (!('speechSynthesis' in globalThis) || !browserVoice(lang)) return wait(minimum);
  await new Promise<void>((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    u.voice = browserVoice(lang)!;
    u.rate = rate;
    u.pitch = pitch;
    u.onend = () => resolve();
    u.onerror = () => void wait(minimum).then(resolve);
    setTimeout(resolve, minimum * 3 + 4000);
    speechSynthesis.speak(u);
  });
}

if (!Capacitor.isNativePlatform() && 'speechSynthesis' in globalThis) speechSynthesis.getVoices(); // lädt die Liste vor
