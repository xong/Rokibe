/** Kleine Helfer für DOM und Zufall. Bewusst ohne Framework, damit die App klein und offline bleibt. */

type Attrs = Record<string, string | number | boolean | undefined | ((e: any) => void)>;

/** Erzeugt ein Element. `html` setzt eigenes Markup (nur App-Grafiken), `text` immer sicheren Text. */
export function h(tag: string, attrs: Attrs = {}, ...children: (Node | string | null)[]): HTMLElement {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === false) continue;
    if (typeof value === 'function') el.addEventListener(key, value as EventListener);
    else if (key === 'html') el.innerHTML = String(value);
    else if (key === 'text') el.textContent = String(value);
    else el.setAttribute(key, value === true ? '' : String(value));
  }
  for (const child of children) if (child !== null) el.append(child);
  return el;
}

export const rnd = (n: number): number => Math.floor(Math.random() * n);
export const pick = <T>(list: readonly T[]): T => list[rnd(list.length)]!;

export function shuffle<T>(list: readonly T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = rnd(i + 1);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

export const sample = <T>(list: readonly T[], n: number): T[] => shuffle(list).slice(0, n);

/** Startet eine einmalige CSS-Animation neu. */
export function animate(el: Element, name: string): void {
  el.classList.remove(name);
  void (el as HTMLElement).offsetWidth;
  el.classList.add(name);
  // Kopfschütteln heißt überall „falsch“. Häuft sich das, hilft Kibis Zeigehand.
  if (name === 'nope') el.dispatchEvent(new CustomEvent('miss', { bubbles: true }));
}
