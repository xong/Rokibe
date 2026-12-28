/** Erzeugt App-Symbole und Startbilder für Android und iOS aus der Zeichnung von Kibi. */
import { createRequire } from 'node:module';
import { readdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const { birdSvg } = await vite.ssrLoadModule('/src/art/bird.ts');
await vite.close();
const browser = await chromium.launch();
const page = await browser.newPage();

/** scale = Größe von Kibi im Bild, shape = Ecken des Hintergrunds, bg leer = durchsichtig */
async function render(file, w, h, { scale, bg = '#bfe6f2', radius = 0 }) {
  await page.setViewportSize({ width: w, height: h });
  const size = Math.min(w, h) * scale;
  await page.setContent(`<style>*{margin:0}html,body{background:transparent}.b-lid{display:none}
    div{width:${w}px;height:${h}px;display:grid;place-items:center;border-radius:${radius}%;overflow:hidden;background:${bg || 'transparent'}}
    svg{width:${size}px;height:${size}px}</style><div>${birdSvg()}</div>`);
  writeFileSync(file, await page.screenshot({ omitBackground: true }));
}

const res = 'android/app/src/main/res';
for (const [density, legacy, adaptive] of [['mdpi', 48, 108], ['hdpi', 72, 162], ['xhdpi', 96, 216], ['xxhdpi', 144, 324], ['xxxhdpi', 192, 432]]) {
  await render(`${res}/mipmap-${density}/ic_launcher.png`, legacy, legacy, { scale: 0.8, radius: 22 });
  await render(`${res}/mipmap-${density}/ic_launcher_round.png`, legacy, legacy, { scale: 0.68, radius: 50 });
  await render(`${res}/mipmap-${density}/ic_launcher_foreground.png`, adaptive, adaptive, { scale: 0.5, bg: '' });
}
const sizeOf = (png) => [png.readUInt32BE(16), png.readUInt32BE(20)];
const { readFileSync } = await import('node:fs');
for (const dir of readdirSync(res).filter((d) => d.startsWith('drawable'))) {
  for (const f of readdirSync(`${res}/${dir}`).filter((n) => n === 'splash.png')) {
    const file = `${res}/${dir}/${f}`;
    await render(file, ...sizeOf(readFileSync(file)), { scale: 0.42 });
  }
}
const assets = 'ios/App/App/Assets.xcassets';
for (const set of ['AppIcon.appiconset', 'Splash.imageset']) {
  for (const f of readdirSync(`${assets}/${set}`).filter((n) => n.endsWith('.png'))) {
    const file = `${assets}/${set}/${f}`;
    await render(file, ...sizeOf(readFileSync(file)), { scale: set.startsWith('App') ? 0.8 : 0.2 });
  }
}
await browser.close();
