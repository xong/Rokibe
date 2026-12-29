/**
 * Leitet aus den Zeichnungen die Punkte für „Punkte verbinden“ ab: Umriss abtasten, dann der Reihe nach
 * die Punkte wählen, die die Form am besten treffen. Aufruf: node tools/dots.mjs (benötigt Playwright)
 */
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const { art } = await vite.ssrLoadModule('/src/art/things.ts');
const { DOT_IDS } = await vite.ssrLoadModule('/src/games/dotids.ts');
const browser = await chromium.launch();
const page = await browser.newPage();
const out = {};
for (const id of DOT_IDS) {
  out[id] = await page.evaluate(async (svg) => {
    const S = 416;
    const img = new Image();
    img.src = `data:image/svg+xml,${encodeURIComponent(svg.replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" `).replace('0 -4 100 104', '-2 -4 104 104'))}`;
    await img.decode();
    const c = Object.assign(document.createElement('canvas'), { width: S, height: S });
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    const a = g.getImageData(0, 0, S, S).data;
    const on = (x, y) => x >= 0 && y >= 0 && x < S && y < S && a[(y * S + x) * 4 + 3] > 100;
    // Größtes zusammenhängendes Stück
    const label = new Int32Array(S * S);
    let best = 0;
    let bestSize = 0;
    let n = 0;
    for (let i = 0; i < S * S; i++) {
      if (label[i] || !on(i % S, (i / S) | 0)) continue;
      n++;
      const stack = [i];
      label[i] = n;
      let size = 0;
      while (stack.length) {
        const p = stack.pop();
        size++;
        const [x, y] = [p % S, (p / S) | 0];
        for (const [u, v] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (on(u, v) && !label[v * S + u]) stack.push(v * S + u), (label[v * S + u] = n);
      }
      if (size > bestSize) [best, bestSize] = [n, size];
    }
    const inside = (x, y) => x >= 0 && y >= 0 && x < S && y < S && label[y * S + x] === best;
    // Umriss nach Moore ablaufen
    let start = label.indexOf(best);
    let [x, y] = [start % S, (start / S) | 0];
    const dirs = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
    const contour = [];
    let d = 6;
    const [sx, sy] = [x, y];
    do {
      contour.push([x, y]);
      for (let k = 0; k < 8; k++) {
        const t = (d + 6 + k) % 8;
        if (inside(x + dirs[t][0], y + dirs[t][1])) {
          [x, y] = [x + dirs[t][0], y + dirs[t][1]];
          d = t;
          break;
        }
      }
    } while ((x !== sx || y !== sy) && contour.length < 9000);
    const P = contour.filter((_, i) => i % 3 === 0).map(([u, v]) => [(u / S) * 104 - 2, (v / S) * 104 - 4]);
    // Reihum den Punkt wählen, der am weitesten von der bisherigen Verbindung abweicht.
    const far = (p, q, r) => {
      const [vx, vy] = [r[0] - q[0], r[1] - q[1]];
      const t = Math.min(1, Math.max(0, ((p[0] - q[0]) * vx + (p[1] - q[1]) * vy) / (vx * vx + vy * vy || 1)));
      return Math.hypot(p[0] - q[0] - t * vx, p[1] - q[1] - t * vy);
    };
    let second = 0;
    P.forEach((p, i) => Math.hypot(p[0] - P[0][0], p[1] - P[0][1]) > Math.hypot(P[second][0] - P[0][0], P[second][1] - P[0][1]) && (second = i));
    const chosen = [0, second];
    while (chosen.length < 20) {
      const order = [...chosen].sort((p, q) => p - q);
      let top = [-1, 0];
      order.forEach((from, k) => {
        const to = order[(k + 1) % order.length] || P.length;
        const end = to <= from ? P.length : to;
        for (let i = from + 1; i < end; i++) {
          if (order.some((o) => Math.hypot(P[o][0] - P[i][0], P[o][1] - P[i][1]) < 13)) continue;
          const f = far(P[i], P[from], P[end % P.length]) + 0.02 * Math.min(i - from, end - i);
          if (f > top[1]) top = [i, f];
        }
      });
      if (top[0] < 0) break;
      chosen.push(top[0]);
    }
    // [x, y, Rang]: Für ein leichtes Level zählen nur die wichtigsten Punkte.
    return chosen.map((i, rank) => [i, Math.round(P[i][0]), Math.round(P[i][1]), rank]).sort((p, q) => p[0] - q[0]).map(([, u, v, rank]) => [u, v, rank]);
  }, art(id));
  console.log(id, out[id].length);
}
writeFileSync('src/games/dots.json', `${JSON.stringify(out).replaceAll(']],', ']],\n')}\n`);
await browser.close();
await vite.close();
