/**
 * Spielt jede Aktivität einmal im echten Browser durch, im Hoch- und Querformat.
 * Der Roboter macht immer den Handgriff, den auch Kibis Zeigehand vormacht ([data-next] und wayOf).
 * PART=alle spielt jedes Level jedes Spiels auf drei Bildschirmgrößen. So läuft es auf GitHub vor jedem Bau der App.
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

const kid = (over = {}) => ({ known: {}, id: 'k1', name: 'Mika', age: 3, animal: 'fuchs', limitMin: 0, extraMin: 0, usedDay: '', usedMs: 0, stickers: ['kuh', 'ball'], placed: [], showAll: true, progress: {}, ...over });
const stateOf = (p, more = {}) => ({ onboarded: true, kidMode: false, current: 'k1', profiles: [kid(p)], volumeCap: 60, lockVolume: true, ...more });

async function open(viewport, state, { fast = true, touch = true } = {}) {
  const context = await browser.newContext({ viewport, hasTouch: touch, isMobile: touch });
  const page = await context.newPage();
  page.on('pageerror', (e) => problems.push(`Fehler: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && problems.push(`Konsole: ${m.text()}`));
  if (fast) await page.addInitScript(speedUp);
  await page.addInitScript(() => {
    window.spokenByDevice = [];
    window.steps = 0;
    addEventListener('progress', () => window.steps++, true);
  });
  if (state) await page.addInitScript((s) => localStorage.getItem('rokibe') ?? localStorage.setItem('rokibe', s), JSON.stringify(state));
  await page.goto(URL);
  return page;
}

const shot = (page, name) => (SHOTS ? page.screenshot({ path: `${SHOTS}/${name}.png` }) : null);

/** Echte Berührungen wie auf dem Handy. Die Maus verhält sich beim Schieben anders und übersieht Fehler. */
async function finger(page) {
  if (page.finger) return page.finger;
  const cdp = await page.context().newCDPSession(page);
  const send = (type, at) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: at ? [{ x: at[0], y: at[1], id: 1 }] : [] });
  return (page.finger = async (way) => {
    await send('touchStart', way[0]);
    for (let k = 1; k < way.length; k++) for (let i = 1; i <= 5; i++) {
      const [a, b] = [way[k - 1], way[k]];
      await send('touchMove', [a[0] + ((b[0] - a[0]) * i) / 5, a[1] + ((b[1] - a[1]) * i) / 5]);
    }
    await send('touchEnd');
  });
}

/** Zusätzliche Kontrollen: Ist nach dem Handgriff wirklich passiert, was das Kind sehen soll? */
const LACK = { rote: '#e5484d', blaue: '#3b8fe0', gelbe: '#f7c325', grüne: '#4fae3f' };
const RESULTS = {
  autowaschen: async (page, did) => {
    const color = LACK[did.label];
    if (color && !(await page.waitForFunction((c) => document.querySelector('.carbox .layer')?.innerHTML.includes(c), color, { timeout: 1500 }).catch(() => null))) return `Lack wird nicht ${did.label}`;
  },
};

/**
 * Macht den markierten Handgriff, bis gejubelt wird oder die Aktivität selbst endet.
 * Jeder Handgriff muss sofort etwas bewirken. Klappt er erst beim zweiten Versuch, ist das schon ein Fehler:
 * Genau so blieb das Lackieren in der Autowäsche unbemerkt kaputt.
 */
async function solve(page, name, id) {
  const badge = () => page.$eval('.levelbadge', (b) => b.textContent).catch(() => null);
  const step = await badge();
  const move = await finger(page);
  let idle = 0;
  let restless = 0;
  let covered = 0;
  let lastSpot = '';
  const until = Date.now() + 90_000;
  for (let i = 0; Date.now() < until; i++) {
    // Der kleine Jubel ist im Zeitraffer schnell vorbei, dann zählt das nächste Level.
    if ((await page.$('.party')) || (await badge()) !== step) return true;
    if (!(await page.$('.play'))) return true;
    const box = await page.evaluate(() => {
      let hidden = null;
      for (const el of document.querySelectorAll('.stage [data-next]')) {
        const r = el.getBoundingClientRect();
        const [x, y] = [r.left + r.width / 2, r.top + r.height / 2];
        if (!(r.width && x > 0 && y > 0 && x < innerWidth && y < innerHeight)) continue;
        const { kind, start, way } = window.wayOf(el);
        // Liegt etwas darüber, trifft der Finger nicht. Dann erst einmal das nächste passende Ding.
        const top = document.elementFromPoint(...way[0]);
        if (kind !== 'slide' && kind !== 'trace' && kind !== 'rub' && !start.contains(top)) {
          hidden ??= start.getAttribute('aria-label') ?? start.className;
          continue;
        }
        const s = start.getBoundingClientRect();
        // Rutscht das Ding gerade noch an seinen Platz? Der Zeitraffer beschleunigt Animationen nicht mit.
        const moving = [start, el].some((x) => x.getAnimations().some((a) => a.playState === 'running' && a.effect.getComputedTiming().endTime !== Infinity));
        window.before = { el, steps: window.steps, at: way.flat().map(Math.round).join() };
        const seen = kind === 'rub' || way.every(([a, b]) => a > 0 && b > 0 && a < innerWidth && b < innerHeight);
        return { kind, way, seen, moving, w: s.width, h: s.height, label: start.getAttribute('aria-label') };
      }
      return hidden && { hidden };
    });
    if (box?.hidden) {
      if (++covered === 60) problems.push(`${name}: ${box.hidden} ist verdeckt`);
      if (covered > 60) return true;
      await page.waitForTimeout(100);
      continue;
    }
    covered = 0;
    // Wer gerade erst hereinfährt, wird noch nicht angefasst. Seifenblasen und Fallendes ruhen nie.
    const spot = box?.way.flat().map(Math.round).join();
    if (box && box.kind !== 'slide' && box.label !== 'Seifenblase' && (spot !== lastSpot || !box.seen || box.moving) && restless++ < 30) {
      lastSpot = spot;
      await page.waitForTimeout(50);
      continue;
    }
    lastSpot = '';
    if (box) {
      if (!box.seen) problems.push(`${name}: Ziel liegt außerhalb des Bildes (${box.label ?? '?'})`);
      restless = 0;
      if (box.kind !== 'trace' && Math.min(box.w, box.h) < 40) problems.push(`${name}: Tippfläche nur ${Math.round(box.w)}×${Math.round(box.h)}`);
      await move(box.way);
      // Fortschritt, ein neuer nächster Schritt oder das Ende. Beim Korb und bei Blasen bewegt sich ohnehin alles.
      const worked = box.kind === 'slide' || await page.waitForFunction(() => {
        const { el, steps, at } = window.before;
        if (window.steps > steps || document.querySelector('.party') || !el.isConnected || !el.hasAttribute('data-next')) return true;
        // Beim Nachfahren wandert der Startpunkt mit. Ein weggelaufenes Ziel ist dagegen kein Fortschritt.
        return window.wayOf(el).kind === 'trace' && window.wayOf(el).way.flat().map(Math.round).join() !== at;
      }, null, { timeout: 700, polling: 30 }).catch(() => null);
      if (worked) {
        idle = 0;
        const wrong = await RESULTS[id]?.(page, box);
        if (wrong) problems.push(`${name}: ${wrong}`);
      } else {
        // Eine Seifenblase kann dem Finger davonschweben, alles andere hält still.
        const most = box.label === 'Seifenblase' ? 10 : 3;
        if (++idle >= most || most === 3) problems.push(`${name}: Handgriff wirkt nicht (${box.kind} „${box.label ?? '?'}“)`);
        if (idle >= most) return true;
      }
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
    if (el.closest('.bubble, .stickertray, .gallery') || getComputedStyle(el).visibility === 'hidden') return false;
    const r = el.getBoundingClientRect();
    return r.left < -8 || r.top < -8 || r.right > innerWidth + 8 || r.bottom > innerHeight + 8;
  }).map((el) => el.className).slice(0, 3));

const SIZES = { handyquer: { width: 780, height: 360 }, handyhoch: { width: 390, height: 780 }, tablet: { width: 1180, height: 820 } };
let played = 0;

/** Nach einem Level geht es von selbst weiter. Dann zurück zur Übersicht. */
async function leaveLevel(page, name, step) {
  if (await page.$('.party .again')) return page.click('.party .round:not(.again)', { force: true });
  await page.waitForFunction((n) => !document.querySelector('.party') && document.querySelector('.levelbadge')?.textContent === String(n), step + 1, { timeout: 8000 })
    .catch(() => problems.push(`${name}: nach Level ${step} geht es nicht weiter`));
  await page.click('.homebutton');
}

/** Öffnet ein Spiel, egal in welchem Menü und auf welcher Seite es steht. */
async function enterGame(page, id) {
  for (const pad of ['Spiele', 'Backen & mehr']) {
    await page.click(`.pad[aria-label="${pad}"]`);
    for (;;) {
      if (await page.$(`.tile[data-id="${id}"]`)) return page.click(`.tile[data-id="${id}"]`);
      if (await page.$('.turn.next.off')) break;
      await page.click('.turn.next');
    }
    await page.click('.menu .homebutton');
  }
  throw new Error(`Spiel ${id} fehlt`);
}

/** Spielt ausgewählte Level aller Levelspiele. */
const GAMES = ['seifenblasen', 'werMachtMuh', 'kuckuck', 'zaehlen', 'formen', 'fuettern', 'aufraeumen', 'anziehen', 'puzzle', 'schatten', 'memory', 'geraeuschememory', 'wimmelbild', 'reime', 'muster', 'labyrinth',
  'fangen', 'unterschiede', 'punkte', 'pizza', 'torte', 'plaetzchen', 'eisdiele', 'tierarzt', 'autowaschen', 'garten', 'klavier'];

async function levels(size, steps, games = GAMES) {
  const page = await open(SIZES[size], stateOf({ age: 5, allLevels: true }));
  for (const id of games) {
    if (only && !only.includes(id)) continue;
    await page.goto(URL);
    await enterGame(page, id);
    for (const step of steps) {
      const name = `${size}-${id}-level${step}`;
      await page.click('.levelbadge');
      await page.waitForSelector('.steps');
      await page.click(`.step[aria-label="Level ${step}"]`);
      await page.waitForTimeout(450);
      await shot(page, name);
      const cut = await outside(page);
      expect(!cut.length, `${name}: ragt aus dem Bild: ${cut}`);
      expect(await solve(page, name, id), `${name}: nicht lösbar`);
      played++;
      if (!(await page.$('.party'))) continue;
      if (await page.$('.party .again')) {
        await page.waitForTimeout(100);
        await page.click('.party .again', { force: true });
      }
      await page.waitForSelector('.party', { state: 'detached', timeout: 8000 }).catch(() => problems.push(`${name}: nächstes Level startet nicht`));
    }
    await unspoken(page, `${size}-${id}`);
  }
  await page.context().close();
}

/** Eine Runde durch alle Menüs in einer Größe und Altersstufe. */
async function tour(size, age) {
  const page = await open(SIZES[size], stateOf({ age }));
  await shot(page, `${size}-0-start`);
  for (const pad of ['Spiele', 'Backen & mehr', 'Geschichten', 'Musik']) {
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
      const step = Number(await page.$eval('.levelbadge', (b) => b.textContent).catch(() => 0));
      // Ausmalbilder und Friseur haben kein Ziel. Ausmalen wird weiter unten eigens geprüft.
      if (id === 'ausmalen' || id === 'friseur') await page.click('.donebutton');
      const solved = await solve(page, name);
      expect(solved, `${name}: nicht lösbar`);
      await shot(page, `${name}-ende`);
      played++;
      if (step) await leaveLevel(page, name, step);
      else if (await page.$('.party')) await page.click('.party .round:not(.again)', { force: true });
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
  await unspoken(page, `${size}-${age}`);
  await page.context().close();
}

/** Alles, was nicht in Kibis Stimme vertont ist. */
async function unspoken(page, where) {
  if (!process.env.MUTE) for (const text of new Set(await page.evaluate(() => window.spokenByDevice))) problems.push(`Nicht vertont (${where}): ${text}`);
}
const part = process.env.PART; // 'level', 'rest' oder 'alle', damit sich die Prüfung aufteilen lässt
const report = (where) => (e) => problems.push(`${where}: ${e.message.split('\n').slice(0, 8).join(' ')}`);
if (part === 'alle') {
  // Jedes Spiel, jedes Level. SHARD=2/8 nimmt den zweiten von acht Teilen, WORKERS spielt mehrere Spiele gleichzeitig.
  const [nth, of] = (process.env.SHARD ?? '1/1').split('/').map(Number);
  const sizes = process.env.SIZES?.split(',') ?? Object.keys(SIZES);
  const jobs = sizes.flatMap((size, s) => GAMES.map((id, g) => ({ size, id, n: g + s }))).filter((j) => j.n % of === nth - 1 && (!only || only.includes(j.id)));
  await Promise.all(Array.from({ length: Number(process.env.WORKERS ?? 2) }, async () => {
    for (let j; (j = jobs.shift());) {
      const t = Date.now();
      await levels(j.size, (process.env.LEVELS?.split(',') ?? Array.from({ length: 30 }, (_, i) => i + 1)).map(Number), [j.id]).catch(report(`${j.size} ${j.id}`));
      console.log(`${problems.some((p) => p.startsWith(`${j.size}-${j.id}-`) || p.startsWith(`${j.size} ${j.id}:`)) ? 'FEHLER' : 'ok    '} ${j.id} (${j.size}, ${Math.round((Date.now() - t) / 1000)} s)`);
    }
  }));
} else if (part !== 'rest') {
  const [size, from] = (process.env.LEVELS ?? 'handyquer:1').split(':');
  await levels(size, Array.from({ length: Math.ceil((31 - from) / 3) }, (_, i) => Number(from) + i * 3)).catch(report(`Level ${size}`));
}
const rest = part !== 'level' && part !== 'alle';
const tours = !rest ? [] : [['handyquer', 3], ['handyquer', 5], ['handyhoch', 3], ['handyhoch', 5], ['tablet', 2], ['tablet', 5]];
await Promise.all(tours.map(([size, age]) => tour(size, age).catch((e) => problems.push(`${size}-${age}: ${e.message.split('\n')[0]}`))));

// Spielzeit: Das laufende Spiel darf zu Ende gespielt werden, danach ist Schluss.
if (rest) {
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
if (rest) {
  const page = await open(SIZES.tablet, null);
  await page.fill('.field input', 'Mika');
  await page.click('text=+ Weiteres Kind');
  await page.fill('.field input', 'Lena');
  await page.click('.chip[aria-label="Esel"]');
  await page.click('.chip:text-is("Nach jedem Level")');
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

// Abwechseln: Auch ein Spiel ohne eigenes Ende, ein liegen gelassenes Level und eine nicht weitergeblätterte Geschichte geben irgendwann ab.
if (rest) await Promise.all([['Spiele', 'malen'], ['Spiele', 'formen'], ['Musik', 'klavierfrei'], ['Geschichten', 'weck-den-baeren']].map(async ([pad, id]) => {
  const page = await open(SIZES.tablet, stateOf({}, { profiles: [kid(), kid({ id: 'k2', name: 'Lena' })], turns: { mode: 'spiel', skip: [], ms: 0, due: false } }));
  await page.click(`.pad[aria-label="${pad}"]`);
  await page.waitForSelector('.tile');
  while (!(await page.$(`.tile[data-id="${id}"]`))) await page.click('.turn.next');
  await page.click(`.tile[data-id="${id}"]`);
  expect(await page.waitForSelector('.handover', { timeout: 75_000 }).catch(() => null), `Abwechseln: ${id} endet nicht von selbst`);
  await unspoken(page, `Abwechseln ${id}`);
  await page.context().close();
}));

// Gerecht: Mika hat acht statt fünf Minuten gespielt, also darf Lena aufholen, obwohl auch ihre Zeit um ist.
if (rest) {
  const today = new Date();
  const usedDay = `${today.getFullYear()}-${today.getMonth() + 1}-${today.getDate()}`;
  const two = (a, b) => stateOf({}, { profiles: [kid({ limitMin: 5, usedDay, usedMs: a * 60_000 }), kid({ id: 'k2', name: 'Lena', limitMin: 5, usedDay, usedMs: b * 60_000 })], turns: { mode: 'spiel', skip: [], ms: 0, due: false } });
  let page = await open(SIZES.tablet, two(8, 5));
  expect(await page.waitForSelector('.handover', { timeout: 3000 }).catch(() => null), 'Abwechseln: Lena darf nicht aufholen');
  await page.click('.nextkid', { force: true });
  expect(await page.waitForSelector('.home', { timeout: 3000 }).catch(() => null), 'Abwechseln: Lena kann nicht spielen');
  await page.context().close();
  page = await open(SIZES.tablet, two(8, 7.8));
  expect(await page.waitForSelector('.goodbye', { timeout: 3000 }).catch(() => null), 'Abwechseln: kein Schluss, obwohl beide gleich lange gespielt haben');
  await page.context().close();
}

// Kindermodus: kein Elternknopf, heraus nur mit beiden Diagonalen.
if (rest) {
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

// „Weck den Bären!“: Die Wolke muss nach jedem Tipp noch ganz erreichbar sein, auch wenn die Animation fertig ist.
if (rest) await Promise.all(Object.values(SIZES).map(async (viewport) => {
  const page = await open(viewport, stateOf({}), { fast: false });
  await page.click('.pad[aria-label="Geschichten"]');
  await page.click('.tile[data-id="weck-den-baeren"]');
  for (const times of [3, 4, 3]) {
    for (let i = 0; i < times; i++) {
      await page.waitForTimeout(1100);
      const box = await (await page.$('.prop.target')).boundingBox();
      const visible = box.x >= -box.width * 0.2 && box.x + box.width <= viewport.width + box.width * 0.2;
      expect(visible, `Bär ${viewport.width}: Ziel ragt nach ${i} Tipps aus dem Bild`);
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    }
    await page.click('.nextpage.pulse', { force: true });
  }
  expect(await page.waitForSelector('.storytext:has-text("Honig")', { timeout: 3000 }).catch(() => null), `Bär ${viewport.width}: Wolke lässt sich nicht wegpusten`);
  await page.context().close();
}));

// Ausmalbilder: Farbe wählen, Fläche tippen, nach dem Neustart ist alles noch da.
if (rest) {
  const page = await open(SIZES.tablet, stateOf({}));
  const enter = async () => {
    await page.click('.pad[aria-label="Spiele"]');
    while (!(await page.$('.tile[data-id="ausmalen"]'))) await page.click('.turn.next');
    await page.click('.tile[data-id="ausmalen"]');
  };
  await enter();
  const sheets = await page.$$eval('.thumb', (t) => t.map((x) => x.getAttribute('aria-label')));
  for (const id of sheets) {
    await page.click(`.thumb[aria-label="${id}"]`);
    // Jede Fläche muss irgendwo mit dem Finger zu treffen sein.
    const hidden = await page.evaluate(() => {
      const paper = document.querySelector('.coloring .sheet').getBoundingClientRect();
      const hits = {};
      for (let x = paper.left; x < paper.right; x += 6) for (let y = paper.top; y < paper.bottom; y += 6) {
        const a = document.elementFromPoint(x, y)?.dataset?.area;
        if (a !== undefined) hits[a] = (hits[a] ?? 0) + 1;
      }
      return [...document.querySelectorAll('.coloring .area')].map((a) => a.dataset.area).filter((a) => (hits[a] ?? 0) < 8);
    });
    expect(!hidden.length, `Ausmalen ${id}: Flächen kaum zu treffen: ${hidden}`);
    const count = await page.$$eval('.coloring .area', (all) => {
      all.forEach((a, i) => {
        document.querySelectorAll('.colorer .paint:not(.eraser, .pages)')[(i * 5) % 14].click();
        a.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      });
      return all.length;
    });
    await page.waitForTimeout(120);
    await shot(page, `ausmalen-${id}`);
    const saved = await page.evaluate((s) => JSON.parse(localStorage.getItem('rokibe')).profiles[0].colored[s]?.filter(Boolean).length, id);
    expect(saved === count, `Ausmalen ${id}: ${saved} von ${count} Flächen gespeichert`);
    await page.click('.pages');
  }
  await page.reload();
  await enter();
  expect(await page.$eval('.thumb .area', (a) => a.getAttribute('fill') !== '#fff'), 'Ausmalen: Bild ist nach dem Neustart weg');
  await shot(page, 'ausmalen-galerie');
  await page.context().close();
}

// Erster Start
if (rest) {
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
