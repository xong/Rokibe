/**
 * Bedient die Spiele wie ein kleines Kind: antippen statt ziehen, ziehen statt antippen, ungenau,
 * mit rutschendem Finger und mit dem Daumen auf dem Bild. Aufruf: npm run build && npm run touch
 */
import { createRequire } from 'node:module';
import { preview } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const PORT = Number(process.env.PORT ?? 4178);
let failed = 0;
const log = (ok, t) => {
  if (!ok) failed++;
  console.log(ok ? 'ok    ' : 'FEHLER', t);
};

async function main() {
  const server = await preview({ preview: { port: PORT }, logLevel: 'error' });
  const b = await chromium.launch();
  const open = async (id, level = 1, known = 9) => {
    const c = await b.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true });
    const p = await c.newPage();
    p.on('pageerror', (e) => log(false, id + ' ' + e.message));
    const kid = { id: 'k1', name: '', age: 5, animal: 'fuchs', limitMin: 0, showAll: true, allLevels: true, stickers: [], placed: [], known: { [id]: known }, progress: { [id]: level - 1 } };
    await p.addInitScript((s) => localStorage.setItem('rokibe', s), JSON.stringify({ onboarded: true, kidMode: false, current: 'k1', profiles: [kid], volumeCap: 60, lockVolume: true }));
    await p.goto(`http://localhost:${PORT}/`);
    let found = false;
    for (const pad of ['Spiele', 'Backen & mehr']) {
      if (found) break;
      await p.click(`.pad[aria-label="${pad}"]`);
      for (;;) {
        if (await p.$(`.tile[data-id="${id}"]`)) {
          await p.click(`.tile[data-id="${id}"]`);
          found = true;
          break;
        }
        if (await p.$('.turn.next.off')) break;
        await p.click('.turn.next');
      }
      if (!found) await p.click('.menu .homebutton');
    }
    const badge = await p.$('.levelbadge');
    if (badge && (await badge.textContent()) !== String(level)) {
      await badge.click();
      await p.click(`.step[aria-label="Level ${level}"]`);
    }
    await p.waitForTimeout(700);
    const cdp = await c.newCDPSession(p);
    const T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
    const mid = async (sel, n = 0) => {
      const r = await (await p.$$(sel))[n].boundingBox();
      return [r.x + r.width / 2, r.y + r.height / 2];
    };
    const tap = async ([x, y], extra = [], slip = 0) => {
      await T('touchStart', [...extra, { x, y, id: 1 }]);
      if (slip) await T('touchMove', [...extra, { x: x + slip, y, id: 1 }]);
      await p.waitForTimeout(60);
      await T('touchEnd', []);
      if (extra.length) await T('touchStart', extra);
      await p.waitForTimeout(500);
    };
    const drag = async (a, z, extra = []) => {
      await T('touchStart', [...extra, { x: a[0], y: a[1], id: 1 }]);
      for (let i = 1; i <= 8; i++) await T('touchMove', [...extra, { x: a[0] + ((z[0] - a[0]) * i) / 8, y: a[1] + ((z[1] - a[1]) * i) / 8, id: 1 }]);
      await T('touchEnd', []);
      if (extra.length) await T('touchStart', extra);
      await p.waitForTimeout(500);
    };
    return { p, T, mid, tap, drag, thumb: { x: 1100, y: 60, id: 9 }, count: (s) => p.$$eval(s, (x) => x.length) };
  };
  const wrongOne = (g, sel) => g.p.$$eval(sel, (t) => t.findIndex((x) => !x.hasAttribute('data-next')));

  const tests = [
    async () => {
      const g = await open('eisdiele', 3);
      const all = await g.count('.scoop');
      await g.tap(await g.mid('.topping[data-next]'));
      log((await g.count('.scoop.place')) === all - 1, 'Eis: antippen legt Kugel');
      await g.tap(await g.mid('.topping', await wrongOne(g, '.topping')));
      log((await g.count('.scoop.place')) === all - 1, 'Eis: falsche Sorte bleibt weg');
      await g.drag(await g.mid('.topping[data-next]'), await g.mid('.dish .cone'));
      log((await g.count('.scoop.place')) === 0, 'Eis: ziehen legt Kugel');
    },
    async () => {
      const g = await open('eisdiele', 1);
      await g.T('touchStart', [g.thumb]);
      await g.tap(await g.mid('.topping'), [g.thumb]);
      await g.drag(await g.mid('.topping', 1), [500, 300], [g.thumb]);
      log((await g.count('.scoop:not(.place)')) === 2, 'Eis: geht mit Daumen auf dem Bild');
    },
    async () => {
      const g = await open('formen', 1);
      await g.T('touchStart', [g.thumb]);
      const id = await g.p.$eval('.piece[data-next]', (x) => x.dataset.id);
      const z = await g.mid(`.hole[data-id="${id}"]`);
      await g.drag(await g.mid('.piece[data-next]'), [z[0] + 60, z[1] + 60], [g.thumb]);
      log((await g.count('.hole.filled')) === 1, 'Formen: ungenau ziehen mit Daumen auf dem Bild');
      await g.tap(await g.mid('.piece:not(.done)'), [g.thumb]);
      await g.p.waitForTimeout(400);
      log((await g.count('.hole.filled')) === 2, 'Formen: letztes Teil nur antippen');
    },
    async () => {
      const g = await open('formen', 9);
      await g.tap(await g.mid('.piece'));
      log((await g.count('.hole.calling')) >= 3, 'Formen: Löcher leuchten nach dem Antippen');
    },
    async () => {
      const g = await open('formen', 1);
      await g.tap(await g.mid('.hole'));
      await g.p.waitForTimeout(200);
      log((await g.count('.coach')) === 1, 'Formen: Tipp aufs Loch zeigt die Hand');
    },
    async () => {
      const g = await open('anziehen', 1);
      await g.tap(await g.mid('.piece[data-next]'));
      await g.p.waitForTimeout(400);
      const worn = await g.p.$$eval('[data-wear]', (x) => x.filter((e) => e.style.display !== 'none').length);
      log(worn === 1, 'Anziehen: antippen genügt');
    },
    async () => {
      const g = await open('zaehlen', 3);
      await g.drag(await g.mid('.apple'), await g.mid('.basket'));
      log((await g.count('.basket span')) === 1, 'Zählen: Apfel in den Korb ziehen');
      await g.tap(await g.mid('.apple:not(.gone)'), [], 18);
      await g.p.waitForTimeout(200);
      log((await g.count('.basket span')) === 2, 'Zählen: verrutschter Tipp zählt genau einmal');
    },
    async () => {
      const g = await open('garten', 1);
      const a = await g.mid('.still');
      const beds = [await g.mid('.plot'), await g.mid('.plot', 1)];
      await g.T('touchStart', [{ x: a[0], y: a[1], id: 1 }]);
      for (const q of beds) for (let i = 1; i <= 6; i++) await g.T('touchMove', [{ x: a[0] + ((q[0] - a[0]) * i) / 6, y: a[1] + ((q[1] + 20 - a[1]) * i) / 6, id: 1 }]);
      log((await g.count('.plot.dug')) === 2, 'Garten: Schaufel über die Beete ziehen');
      await g.T('touchEnd', []);
    },
    async () => {
      const g = await open('kuckuck', 1, 0);
      const wrong = await wrongOne(g, '.hide');
      await g.tap(await g.mid('.hide', wrong));
      await g.tap(await g.mid('.hide', wrong));
      await g.p.waitForTimeout(600);
      log((await g.count('.coach')) === 1, 'Kuckuck: nach zwei Fehlern hilft die Hand');
      await g.tap(await g.mid('.side .kibi'));
      log((await g.count('.coach')) === 1, 'Kibi antippen zeigt die Hand');
    },
    async () => {
      const g = await open('ausmalen', 1);
      await g.tap(await g.mid('.thumb'));
      await g.drag(await g.mid('.colorer .paint', 3), await g.mid('.coloring'));
      log(await g.p.$$eval('.area', (x) => x.some((a) => a.getAttribute('fill') === '#6bbf4b')), 'Ausmalen: Farbe aufs Bild ziehen');
    },
    async () => {
      const g = await open('friseur', 1);
      const r = await (await g.p.$('.head')).boundingBox();
      await g.drag(await g.mid('.dye', 1), [r.x + r.width * 0.5, r.y + r.height * 0.12]);
      log(await g.p.$$eval('.fronthair path', (x) => x.some((a) => a.getAttribute('stroke') === '#3b8fe0')), 'Friseur: Farbe ins Haar ziehen');
    },
  ];
  await Promise.all(tests.map((f) => f().catch((e) => log(false, e.message.split('\n')[0]))));
  await b.close();
  await server.close();
  process.exit(failed ? 1 : 0);
}
await main();
