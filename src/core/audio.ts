/** Musik und Geräusche werden direkt erzeugt und brauchen keine Dateien. */

let ctx: AudioContext | null = null;
let out: GainNode;

function audio(): AudioContext | null {
  if (!ctx) {
    try {
      ctx = new AudioContext();
      const limiter = ctx.createDynamicsCompressor();
      out = ctx.createGain();
      out.gain.value = 0.5;
      out.connect(limiter).connect(ctx.destination);
    } catch {
      return null;
    }
  }
  if (ctx.state !== 'running') void ctx.resume();
  return ctx;
}

// Browser erlauben Ton erst nach der ersten Berührung.
export const unlockAudio = (): void => addEventListener('pointerdown', () => void audio(), { capture: true });

export type Voice = 'glocke' | 'floete' | 'geige' | 'trommel' | 'rassel' | 'horn' | 'klavier';
const NOTES = 'C C# D D# E F F# G G# A A# B'.split(' ');

/** "A4" → 440 Hz */
export function freq(note: string): number {
  const m = /^([A-G]#?)(\d)$/.exec(note);
  if (!m) throw new Error(`Unbekannte Note ${note}`);
  return 440 * 2 ** ((NOTES.indexOf(m[1]!) + 12 * (Number(m[2]) - 4) - 9) / 12);
}

function noise(ac: AudioContext, seconds: number): AudioBufferSourceNode {
  const buffer = ac.createBuffer(1, Math.ceil(ac.sampleRate * seconds), ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource();
  src.buffer = buffer;
  return src;
}

/** Spielt einen Ton. `at` ist der Abstand zu jetzt in Sekunden. */
export function tone(f: number, seconds = 0.5, voice: Voice = 'glocke', volume = 0.4, at = 0, bus?: AudioNode): void {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime + at;
  const gain = ac.createGain();
  gain.connect(bus ?? out);
  gain.gain.setValueAtTime(0.0001, t);
  if (voice === 'trommel' || voice === 'rassel') {
    const src = noise(ac, 0.3);
    const filter = ac.createBiquadFilter();
    filter.type = voice === 'trommel' ? 'lowpass' : 'highpass';
    filter.frequency.value = voice === 'trommel' ? 300 : 5000;
    gain.gain.linearRampToValueAtTime(volume, t + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + (voice === 'trommel' ? 0.25 : 0.12));
    src.connect(filter).connect(gain);
    src.start(t);
    if (voice === 'trommel') {
      const osc = ac.createOscillator();
      osc.frequency.setValueAtTime(150, t);
      osc.frequency.exponentialRampToValueAtTime(55, t + 0.2);
      osc.connect(gain);
      osc.start(t);
      osc.stop(t + 0.3);
    }
    return;
  }
  // Obertöne und Hüllkurve machen aus demselben Oszillator verschiedene Instrumente.
  const shape = {
    glocke: { partials: [[1, 1], [2, 0.35], [3.01, 0.12]], type: 'sine', attack: 0.005, decays: true },
    klavier: { partials: [[1, 1], [2, 0.5], [3, 0.22], [4, 0.12], [5, 0.05]], type: 'sine', attack: 0.004, decays: true },
    floete: { partials: [[1, 1], [2, 0.12]], type: 'sine', attack: 0.06, decays: false },
    geige: { partials: [[1, 0.35]], type: 'sawtooth', attack: 0.1, decays: false },
    horn: { partials: [[1, 0.6], [2, 0.2]], type: 'triangle', attack: 0.04, decays: false },
  }[voice] as { partials: [number, number][]; type: OscillatorType; attack: number; decays: boolean };
  gain.gain.linearRampToValueAtTime(volume, t + shape.attack);
  if (!shape.decays) gain.gain.setValueAtTime(volume, t + Math.max(shape.attack, seconds * 0.8));
  gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds + (shape.decays ? 0.3 : 0.05));
  for (const [ratio, level] of shape.partials) {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = shape.type;
    osc.frequency.value = f * ratio;
    g.gain.value = level;
    osc.connect(g).connect(gain);
    osc.start(t);
    osc.stop(t + seconds + 0.4);
  }
}

export const sfx = {
  tap: () => tone(660, 0.06, 'glocke', 0.2),
  pop: () => {
    const ac = audio();
    if (!ac) return;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    const t = ac.currentTime;
    osc.frequency.setValueAtTime(380 + Math.random() * 200, t);
    osc.frequency.exponentialRampToValueAtTime(1300, t + 0.07);
    g.gain.setValueAtTime(0.5, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + 0.12);
  },
  good: () => ['E5', 'G5', 'C6'].forEach((n, i) => tone(freq(n), 0.18, 'glocke', 0.3, i * 0.09)),
  /** Freundlich, kein „falsch“-Geräusch. */
  hmm: () => ['E4', 'D4'].forEach((n, i) => tone(freq(n), 0.15, 'floete', 0.18, i * 0.14)),
  win: () => ['C5', 'E5', 'G5', 'C6', 'G5', 'C6'].forEach((n, i) => tone(freq(n), 0.25, 'glocke', 0.3, i * 0.13)),
  knock: () => tone(100, 0.1, 'trommel', 0.8),
  wind: () => {
    const ac = audio();
    if (!ac) return;
    const src = noise(ac, 0.9);
    const filter = ac.createBiquadFilter();
    const g = ac.createGain();
    const t = ac.currentTime;
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(400, t);
    filter.frequency.linearRampToValueAtTime(1100, t + 0.4);
    filter.frequency.linearRampToValueAtTime(300, t + 0.9);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.5, t + 0.3);
    g.gain.linearRampToValueAtTime(0.001, t + 0.9);
    src.connect(filter).connect(g).connect(out);
    src.start(t);
  },
};

export type Melody = readonly (readonly [note: string, beats: number])[];

/** Schreibweise "C4 D4:2 -:1" → Noten mit Länge in Schlägen, "-" ist eine Pause. */
export const melody = (text: string): Melody =>
  text.trim().split(/\s+/).map((part) => {
    const [note, beats] = part.split(':');
    return [note!, Number(beats ?? 1)] as const;
  });

export const beatsOf = (m: Melody): number => m.reduce((sum, [, beats]) => sum + beats, 0);

/** Spielt eine Melodie und liefert eine Funktion zum sofortigen Stoppen. */
export function playMelody(m: Melody, beatMs: number, voice: Voice = 'glocke', volume = 0.3): () => void {
  const ac = audio();
  if (!ac) return () => {};
  const bus = ac.createGain();
  bus.connect(out);
  let at = 0.05;
  for (const [note, beats] of m) {
    const len = (beats * beatMs) / 1000;
    if (note !== '-') tone(freq(note), len * 0.9, voice, volume, at, bus);
    at += len;
  }
  return () => bus.disconnect();
}

/** Spielt einen vertonten Satz. Liefert eine Funktion zum Stoppen, null wenn (noch) kein Ton möglich ist. */
export async function playSpeech(data: ArrayBuffer): Promise<(() => void) | null> {
  const ac = audio();
  if (!ac) return null;
  try {
    const buffer = await ac.decodeAudioData(data);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    src.connect(ac.destination);
    src.start();
    return () => src.stop();
  } catch {
    return null;
  }
}

/** Im Hintergrund verstummt alles. */
export function suspendAudio(hidden: boolean): void {
  if (!ctx) return;
  if (hidden) void ctx.suspend();
  else void ctx.resume();
}
