/**
 * Nachsichtiges Antippen. Browser melden einen Klick nur, wenn der Finger still hält und kein anderer
 * auf dem Bildschirm liegt. Kleine Kinder rutschen beim Tippen und halten das Gerät mit dem Daumen auf dem Bild.
 * Bleibt der Klick deshalb aus, wird er hier nachgeholt.
 */
import { showMe } from './coach';

const LATE = 60; // so lange darf der echte Klick auf sich warten lassen

export function forgivingTaps(): void {
  const pressed = new Map<number, HTMLElement>();
  const clicked = new WeakMap<Element, number>();
  const helped = new WeakMap<Element, number>();
  document.addEventListener('pointerdown', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('button');
    if (b && !b.closest('.parents, .gate, .cover-lock, .gallery, .stickertray')) pressed.set(e.pointerId, b);
  }, { capture: true });
  document.addEventListener('pointercancel', (e) => pressed.delete(e.pointerId), { capture: true });
  document.addEventListener('click', (e) => {
    const b = (e.target as Element).closest('button');
    if (!b) return;
    // Kam der echte Klick doch noch, zählt er nicht doppelt.
    if (e.isTrusted && Date.now() - (helped.get(b) ?? 0) < 350) return e.stopImmediatePropagation();
    clicked.set(b, Date.now());
  }, { capture: true });
  document.addEventListener('pointerup', (e) => {
    const b = pressed.get(e.pointerId);
    pressed.delete(e.pointerId);
    if (!b) return;
    const r = b.getBoundingClientRect();
    const [mx, my] = [r.width * 0.3, r.height * 0.3];
    const near = e.clientX > r.left - mx && e.clientX < r.right + mx && e.clientY > r.top - my && e.clientY < r.bottom + my;
    // Weit weggeschoben ist kein Tippen. Dann zeigt Kibi, wie es gemeint ist.
    if (!near) return void (b.isConnected && showMe(b));
    const since = Date.now();
    setTimeout(() => {
      if (!b.isConnected || (clicked.get(b) ?? 0) >= since) return;
      helped.set(b, Date.now());
      b.click();
    }, LATE);
  }, { capture: true });
}
