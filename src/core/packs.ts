/**
 * Inhaltspakete. Jedes Spiel und jede Geschichte gehört zu genau einem Paket.
 *
 * Heute ist alles frei. Soll ein Paket später Geld kosten, genügt `free: false`; den Kauf
 * meldet dann der Store über `grantPack`. Gesperrte Inhalte sieht das Kind nicht,
 * Kaufangebote gehören ausschließlich in den Elternbereich.
 */
export const PACKS = {
  basis: { title: 'Grundpaket', free: true },
  entdecker: { title: 'Entdecker', free: true },
  backstube: { title: 'Backstube', free: true },
  berufe: { title: 'Kleine Berufe', free: true },
  geschichten: { title: 'Geschichtenwelt', free: true },
  musik: { title: 'Musik und Bewegung', free: true },
} as const satisfies Record<string, { title: string; free: boolean }>;

export type PackId = keyof typeof PACKS;

const owned = new Set<PackId>();

/** Vom Bezahl-Modul aufzurufen, nachdem der Store den Kauf bestätigt hat. */
export const grantPack = (id: PackId): void => void owned.add(id);

export const isUnlocked = (id: PackId, packs: Record<string, { free: boolean }> = PACKS): boolean =>
  packs[id]!.free || owned.has(id);
