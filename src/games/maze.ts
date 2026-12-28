/** Labyrinth als reine Logik, damit es sich testen lässt. */
export interface Maze {
  size: number;
  /** Für jede Zelle die direkt erreichbaren Nachbarn. */
  open: Set<number>[];
}

/** Tiefensuche: Jede Zelle ist erreichbar und es gibt genau einen Weg. */
export function makeMaze(size: number, random: () => number = Math.random): Maze {
  const open = Array.from({ length: size * size }, () => new Set<number>());
  const seen = new Set([0]);
  const stack = [0];
  while (stack.length) {
    const cell = stack[stack.length - 1]!;
    const options = neighbours(cell, size).filter((n) => !seen.has(n));
    if (!options.length) {
      stack.pop();
      continue;
    }
    const next = options[Math.floor(random() * options.length)]!;
    open[cell]!.add(next);
    open[next]!.add(cell);
    seen.add(next);
    stack.push(next);
  }
  return { size, open };
}

export function neighbours(cell: number, size: number): number[] {
  const x = cell % size;
  const y = Math.floor(cell / size);
  return [
    ...(x > 0 ? [cell - 1] : []), ...(x < size - 1 ? [cell + 1] : []),
    ...(y > 0 ? [cell - size] : []), ...(y < size - 1 ? [cell + size] : []),
  ];
}

/** Weg von a nach b ohne den Start, mit dem Ziel. */
export function route({ open }: Maze, from: number, to: number): number[] {
  const before = new Map<number, number>([[from, from]]);
  const queue = [from];
  for (const cell of queue) {
    for (const next of open[cell]!) {
      if (before.has(next)) continue;
      before.set(next, cell);
      queue.push(next);
    }
  }
  const path: number[] = [];
  for (let c = to; c !== from; c = before.get(c)!) path.unshift(c);
  return path;
}
