/**
 * Spielt jede Aktivität einmal im echten Browser durch, im Hoch- und Querformat.
 * Der Roboter tippt immer auf das, was die App selbst als nächsten Schritt markiert ([data-next]).
 * Aufruf: npm run build && npm run e2e   (benötigt Playwright; SHOTS=ordner speichert Bilder)
 */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { preview } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const SHOTS = process.env.SHOTS;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const only = process.env.ONLY?.split(',');

const server = await preview({ preview: { port: Number(process.env.PORT ?? 4179) }, logLevel: 'error' });
const URL = `http://localhost:${process.env.PORT ?? 4179}/`;
const browser = await chromium.launch();
const problems = [];
const expect = (ok, message) => ok || problems.push(message);

/** Zeit läuft zwölfmal schneller, sonst dauert allein das Zähneputzen zwei Minuten. */
const speedUp = () => {
  const F = 12;
  const { setTimeout: st, setInterval: si } = window;
  window.setTimeout = (fn, ms = 0, ...a) => st(fn, ms / F, ...a);
  window.setInterval = (fn, ms = 0, ...a) => si(fn, ms / F, ...a);
  const now = performance.now.bind(performance);
  performance.now = () => now() * F;
};

const kid = (over = {}) => ({ id: 'k1', name: 'Mika', age: 3, animal: 'fuchs', limitMin: 0, extraMin: 0, usedDay: '', usedMs: 0, stickers: ['kuh', 'ball'], placed: [], showAll: true, ...over });
const stateOf = (p, more = {}) => ({ onboarded: true, kidMode: false, current: 'k1', profiles: [kid(p)], volumeCap: 60, lockVolume: true, ...more });

async function open(viewport, state, { fast = true, touch = false } = {}) {
  const context = await browser.newContext({ viewport, hasTouch: touch, isMobile: touch });
  const page = await context.newPage();
  page.on('pageerror', (e) => problems.push(`Fehler: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && problems.push(`Konsole: ${m.text()}`));
  if (fast) await page.addInitScript(speedUp);
  if (state) await page.addInitScript((s) => localStorage.getItem('rokibe') ?? localStorage.setItem('rokibe', s), JSON.stringify(state));
  await page.goto(URL);
  return page;
}

const shot = (page, name) => (SHOTS ? page.screenshot({ path: `${SHOTS}/${name}.png` }) : null);

/** Tippt markierte Elemente an, bis gejubelt wird oder die Aktivität selbst endet. */
async function solve(page, name) {
  for (let i = 0; i < 250; i++) {
    if (await page.$('.party')) return true;
    if (!(await page.$('.play'))) return true;
    const box = await page.evaluate(() => {
      for (const el of document.querySelectorAll('.stage [data-next]')) {
        const r = el.getBoundingClientRect();
        const [x, y] = [r.left + r.width / 2, r.top + r.height / 2];
        if (r.width && x > 0 && y > 0 && x < innerWidth && y < innerHeight) return { x, y, w: r.width, h: r.height };
      }
      return null;
    });
    if (box) {
      if (Math.min(box.w, box.h) < 40) problems.push(`${name}: Tippfläche nur ${Math.round(box.w)}×${Math.round(box.h)}`);
      await page.mouse.click(box.x, box.y);
    } else {
      const done = await page.$('.donebutton');
      if (done && i > 3) await done.click();
    }
    await page.waitForTimeout(60);
  }
  return false;
}

/** Nichts Bedienbares darf aus dem Bild ragen. */
const outside = (page) => page.evaluate(() => [...document.querySelectorAll('.stage button, .stage .piece, .stage .jig, .stage .hole, .stage .eater, .stage .box, .stage .slot, .side > *')]
  .filter((el) => {
    if (el.closest('.bubble, .stickertray') || getComputedStyle(el).visibility === 'hidden') return false;
    const r = el.getBoundingClientRect();
    return r.left < -8 || r.top < -8 || r.right > innerWidth + 8 || r.bottom > innerHeight + 8;
  }).map((el) => el.className).slice(0, 3));

const SIZES = { handyquer: { width: 780, height: 360 }, handyhoch: { width: 390, height: 780 }, tablet: { width: 1180, height: 820 } };
let played = 0;

/** Eine Runde durch alle Menüs in einer Größe und Altersstufe. */
async function tour(size, age) {
  const page = await open(SIZES[size], stateOf({ age }));
  await shot(page, `${size}-0-start`);
  for (const pad of ['Spiele', 'Geschichten', 'Musik']) {
    await page.click(`.pad[aria-label="${pad}"]`);
    const ids = [];
    for (;;) {
      await page.waitForSelector('.tile');
      ids.push(...(await page.$$eval('.tile', (t) => t.map((x) => x.dataset.id))));
      await shot(page, `${size}-menu-${pad}-${ids.length}`);
      if (await page.$('.turn.next.off')) break;
      await page.click('.turn.next');
    }
    await page.click('.menu .homebutton');
    for (const [i, id] of ids.entries()) {
      if (only && !only.includes(id)) continue;
      await page.click(`.pad[aria-label="${pad}"]`);
      for (let n = 0; n < Math.floor(i / 6); n++) await page.click('.turn.next');
      await page.click(`.tile[data-id="${id}"]`);
      const name = `${size}-${age}-${id}`;
      await page.waitForTimeout(450);
      await shot(page, name);
      const cut = await outside(page);
      expect(!cut.length, `${name}: ragt aus dem Bild: ${cut}`);
      const solved = await solve(page, name);
      expect(solved, `${name}: nicht lösbar`);
      await shot(page, `${name}-ende`);
      played++;
      if (await page.$('.party')) await page.click('.party .round:not(.again)', { force: true });
      else if (!solved) await page.click('.homebutton');
      await page.waitForSelector('.menu', { timeout: 5000 });
      await page.click('.menu .homebutton');
    }
  }
  for (const pad of ['Sticker', 'Jahreszeiten']) {
    await page.click(`.pad[aria-label="${pad}"]`);
    await page.waitForTimeout(400);
    await shot(page, `${size}-${pad}`);
    await page.click('.homebutton');
  }
  await page.context().close();
}
const tours = [['handyquer', 3], ['handyquer', 5], ['handyhoch', 3], ['handyhoch', 5], ['tablet', 2], ['tablet', 5]];
await Promise.all(tours.map(([size, age]) => tour(size, age).catch((e) => problems.push(`${size}-${age}: ${e.message.split('\n')[0]}`))));

// Spielzeit: Das laufende Spiel darf zu Ende gespielt werden, danach ist Schluss.
{
  const today = new Date();
  const usedDay = `${today.getFullYear()}-${today.getMonth() + 1}-${today.getDate()}`;
  const page = await open(SIZES.tablet, stateOf({ limitMin: 5, usedDay, usedMs: 5 * 60_000 - 9000 }));
  await page.click('.pad[aria-label="Spiele"]');
  await page.click('.tile[data-id="formen"]');
  await page.waitForSelector('.lastround', { timeout: 8000 });
  await shot(page, 'zeit-1-letzte-runde');
  expect(await page.$('.stage .piece'), 'Zeitlimit: Spiel wurde abgebrochen');
  expect(await solve(page, 'zeitlimit'), 'Zeitlimit: Spiel nicht beendbar');
  await shot(page, 'zeit-2-jubel');
  expect(!(await page.$('.party .again')), 'Zeitlimit: „Noch einmal“ wird angeboten');
  await page.waitForSelector('.goodbye', { timeout: 8000 });
  await shot(page, 'zeit-3-schluss');
  await page.reload();
  expect(await page.waitForSelector('.goodbye', { timeout: 3000 }).catch(() => null), 'Zeitlimit: Neustart hebt es auf');
  // Eltern: halten, rechnen, zehn Minuten mehr.
  const lock = await (await page.$('.parentbutton')).boundingBox();
  await page.mouse.move(lock.x + 20, lock.y + 20);
  await page.mouse.down();
  await page.waitForSelector('.gate');
  await page.mouse.up();
  await shot(page, 'eltern-1-rechnen');
  const [a, b] = (await page.textContent('.gatebox p')).match(/\d+/g).map(Number);
  for (const digit of String(a * b)) await page.click(`.keys button:text-is("${digit}")`);
  await page.waitForSelector('.parents');
  if (SHOTS) {
    await page.setViewportSize({ width: 820, height: 2100 });
    await shot(page, 'eltern-2-bereich');
  }
  await page.click('text=10 Minuten mehr heute');
  await page.click('.pheader .round');
  expect(await page.waitForSelector('.home', { timeout: 3000 }).catch(() => null), 'Mehr Zeit wirkt nicht');
  await page.context().close();
}

// Mehrere Kinder: beim ersten Start anlegen, dann abwechselnd spielen.
{
  const page = await open(SIZES.tablet, null);
  await page.fill('.field input', 'Mika');
  await page.click('text=+ Weiteres Kind');
  await page.fill('.field input', 'Lena');
  await page.click('.chip[aria-label="Esel"]');
  await page.click('.chip:text-is("Nach jedem Spiel")');
  await page.click('.kids .chip:text-is("Mika")');
  if (SHOTS) {
    await page.setViewportSize({ width: 820, height: 1500 });
    await shot(page, 'kinder-1-anlegen');
    await page.setViewportSize(SIZES.tablet);
  }
  await page.click('text=Erst ohne Kindermodus ansehen');
  for (const [now, next] of [['Mika', 'Lena'], ['Lena', 'Mika']]) {
    expect((await page.textContent('.whoplays')).trim() === now, `Wechsel: ${now} sollte dran sein`);
    await shot(page, `kinder-2-${now}`);
    await page.click('.pad[aria-label="Spiele"]');
    await page.click('.tile[data-id="formen"]');
    await solve(page, 'wechsel');
    expect(!(await page.$('.party .again')), 'Wechsel: „Noch einmal“ wird angeboten');
    await page.waitForSelector('.handover', { timeout: 8000 });
    await shot(page, `kinder-3-${next}`);
    expect((await page.textContent('.handover h1')).includes(next), `Wechsel: ${next} wird nicht aufgerufen`);
    await page.click('.nextkid', { force: true });
    await page.waitForSelector('.home');
  }
  await page.context().close();
}

// Kindermodus: kein Elternknopf, heraus nur mit beiden Diagonalen.
{
  const page = await open({ width: 390, height: 780 }, stateOf({}, { kidMode: true }), { fast: false, touch: true });
  await page.waitForSelector('.home');
  expect(!(await page.$('.parentbutton')), 'Kindermodus: Elternknopf sichtbar');
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) });
  const hold = async (points, ms) => {
    await touch('touchStart', points);
    await page.waitForTimeout(ms);
    await touch('touchEnd', []);
  };
  const [falling, rising] = [[[15, 15], [375, 765]], [[15, 765], [375, 15]]];
  await hold(falling, 2300);
  await page.waitForTimeout(100);
  expect(await page.$('.corners.falling'), 'Kindermodus: kein Hinweis nach der ersten Diagonale');
  await shot(page, 'kindermodus-ecken');
  await hold(falling, 2300);
  expect(await page.$('.home'), 'Kindermodus: dieselbe Diagonale zweimal hat ihn beendet');
  await page.waitForTimeout(200);
  await hold(rising, 2300);
  expect(await page.waitForSelector('.parents', { timeout: 2000 }).catch(() => null), 'Kindermodus: Geste beendet ihn nicht');
  await page.context().close();
}

// Erster Start
{
  const page = await open({ width: 390, height: 780 }, null);
  await page.waitForSelector('.parents');
  await shot(page, 'eltern-0-willkommen');
  await page.fill('input[type=text]', 'Mika');
  await page.click('.chip:text-is("2")');
  expect((await page.inputValue('input[type=text]')) === 'Mika', 'Willkommen: Name geht verloren');
  await page.click('text=Erst ohne Kindermodus ansehen');
  await page.waitForSelector('.home');
  await page.click('.pad[aria-label="Spiele"]');
  await page.waitForSelector('.tile');
  expect(!(await page.$('.tile[data-id="memory"]')), 'Altersstufe: Memory schon mit 2 Jahren');
  await page.context().close();
}

await browser.close();
await server.close();
console.log(`${played} Durchläufe, ${problems.length} Probleme`);
for (const p of new Set(problems)) console.log(' -', p);
process.exit(problems.length ? 1 : 0);
