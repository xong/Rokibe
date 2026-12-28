import { ExitGesture } from './exitGesture';
import { h } from './dom';
import { kidLock, platform } from './native';
import { save, state } from './store';

/**
 * Kindermodus: Das Gerät wird gesperrt (Android) und in der App fehlen alle Wege nach draußen.
 * Heraus kommt man nur mit der Zwei-Diagonalen-Geste aus Romevi.
 */
const gesture = new ExitGesture();
const CORNER = 120;
let swallow = false;
let timer: ReturnType<typeof setInterval> | undefined;
let onExit = () => {};

export const canUseCorners = (): boolean => navigator.maxTouchPoints >= 2;

export async function startKidMode(): Promise<void> {
  // Ohne Mehrfinger-Bildschirm (Vorschau am PC) käme man sonst nicht mehr heraus.
  state.kidMode = canUseCorners();
  save();
  await kidLock.lock(state.volumeCap, state.lockVolume);
}

async function leave(): Promise<void> {
  state.kidMode = false;
  save();
  await kidLock.unlock();
  onExit();
}

function drawCorners(): void {
  document.querySelector('.corners')?.remove();
  if (!gesture.firstDone) return;
  // Nach dem ersten Schritt leuchten die beiden anderen Ecken.
  document.body.append(h('div', { class: `corners ${gesture.firstDone}` }, h('i'), h('i')));
}

function onTouch(e: TouchEvent): void {
  if (!state.kidMode) return;
  if (e.type === 'touchstart' && e.touches.length === 1 && !gesture.isRunning) swallow = false;
  const touches = [...e.touches].map((t) => ({ x: t.clientX, y: t.clientY }));
  gesture.onTouches(touches, innerWidth, innerHeight, Math.min(CORNER, Math.min(innerWidth, innerHeight) / 3), performance.now());
  if (gesture.isRunning) {
    swallow = true;
    timer ??= setInterval(() => {
      const event = gesture.tick(performance.now());
      if (event !== 'none') void kidLock.vibrate();
      drawCorners();
      if (event === 'complete') void leave();
      if (!gesture.isRunning) {
        clearInterval(timer);
        timer = undefined;
      }
    }, 50);
  }
  if (swallow && e.cancelable) e.preventDefault(); // verhindert auch den Klick danach
}

/** Einmal beim Start: Geste überwachen und die Sperre laufend prüfen. */
export function watchKidMode(exit: () => void): void {
  onExit = exit;
  for (const type of ['touchstart', 'touchmove', 'touchend', 'touchcancel'] as const) {
    document.addEventListener(type, onTouch, { capture: true, passive: false });
  }
  if (platform !== 'android') return;
  // Nur Android sperrt selbst. Hat jemand die Sperre gelöst oder abgelehnt, verdeckt eine Seite die App.
  const cover = h('div', { class: 'cover-lock' }, h('h2', { text: 'Bildschirm sperren' }),
    h('p', { text: 'Der Kindermodus startet, sobald das Gerät gesperrt ist. Bestätige dafür die Abfrage von Android.' }),
    h('button', { class: 'primary', text: 'Jetzt sperren', click: () => void kidLock.lock(state.volumeCap, state.lockVolume) }),
    h('p', { class: 'hint-text', text: 'Beenden: zwei Finger in zwei diagonale Ecken, 2 Sekunden halten, dann die anderen beiden Ecken.' }));
  setInterval(async () => {
    if (document.hidden) return;
    const blocked = state.kidMode && !(await kidLock.isLocked());
    if (blocked && !cover.isConnected) document.body.append(cover);
    if (!blocked) cover.remove();
  }, 700);
}
