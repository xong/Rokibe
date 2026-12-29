import type { Activity } from '../core/activity';
import { ANIMALS } from '../art/animals';
import { background, seasonBackground, seasonOf, type Season } from '../art/scenes';
import { art, THINGS } from '../art/things';
import { sfx } from '../core/audio';
import { aim } from '../core/coach';
import { animate, h } from '../core/dom';
import { carry } from '../games/kit';
import { save, type Profile } from '../core/store';
import { introduce } from './music';

/** Alle sammelbaren Sticker. */
export const STICKERS = [
  ...ANIMALS.map((a) => a.id),
  ...THINGS.map((t) => t.id).filter((id) => !['tuer', 'nase', 'mund', 'tonne', 'dose', 'tisch', 'gras', 'busch', 'kiste', 'stein', 'toepfchen', 'zahn', 'buerste', 'kissen', 'salat', 'heu', 'zange', 'tuch', 'topf', 'knopf', 'flasche'].includes(id)),
];

/** Schenkt einen neuen Sticker, solange noch welche fehlen. */
export function awardSticker(p: Profile, random: () => number = Math.random): string | null {
  const missing = STICKERS.filter((s) => !p.stickers.includes(s));
  if (!missing.length) return null;
  const id = missing[Math.floor(random() * missing.length)]!;
  p.stickers.push(id);
  return id;
}

export const album: Activity = {
  id: 'sticker', title: 'Stickeralbum', category: 'spiele', pack: 'basis', freeSeconds: 60, icon: art('stern'),
  start(ctx) {
    const { profile } = ctx;
    const scene = h('div', { class: 'albumscene', html: background('wiese') });
    const tray = h('div', { class: 'stickertray' });
    const position = (e: PointerEvent) => {
      const r = scene.getBoundingClientRect();
      const clamp = (v: number) => Math.min(95, Math.max(5, v));
      return { x: clamp(((e.clientX - r.left) / r.width) * 100), y: clamp(((e.clientY - r.top) / r.height) * 100) };
    };
    const put = (s: { id: string; x: number; y: number }) => {
      const el = h('div', { class: 'sticker placed', style: `left:${s.x}%;top:${s.y}%`, role: 'button', 'aria-label': s.id, html: art(s.id) });
      let start = { x: 0, y: 0 };
      el.addEventListener('pointerdown', (e) => {
        el.setPointerCapture(e.pointerId);
        start = { x: e.clientX, y: e.clientY };
        scene.append(el); // nach vorn holen
        el.setPointerCapture(e.pointerId);
      });
      el.addEventListener('pointermove', (e) => {
        if (!el.hasPointerCapture(e.pointerId)) return;
        Object.assign(s, position(e));
        el.style.left = `${s.x}%`;
        el.style.top = `${s.y}%`;
      });
      el.addEventListener('pointerup', (e) => {
        save();
        if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 10) return;
        animate(el, 'hop');
        introduce(ctx, s.id);
      });
      scene.append(el);
    };
    const fill = () => {
      const free = profile.stickers.filter((id) => !profile.placed.some((p) => p.id === id));
      tray.replaceChildren(...free.map((id) => {
        const b = h('button', { class: 'sticker', 'aria-label': id, html: art(id) });
        // Nach oben aufs Bild ziehen. Seitwärts wischen blättert weiter durch die Sticker.
        carry(b, { to: () => scene, drop(e) {
          const s = { id, ...position(e) };
          profile.placed.push(s);
          save();
          put(s);
          sfx.pop();
          introduce(ctx, id);
          fill();
        } });
        aim(b, () => ({ kind: 'drag', from: b, to: [scene] }));
        return b;
      }));
      tray.append(h('span', { class: 'tally', text: `${profile.stickers.length} von ${STICKERS.length}` }));
    };
    profile.placed.forEach(put);
    fill();
    ctx.stage.append(h('div', { class: 'album' }, scene, tray));
    void ctx.say(profile.stickers.length ? 'Schieb die Sticker auf das Bild, wohin du magst!' : 'Hier sammelst du Sticker. Spiel etwas, dann bekommst du einen!');
  },
};

export const SEASONS: Record<Season, { icon: string; text: string; things: [id: string, x: number, y: number, size: number, says: string][] }> = {
  fruehling: { icon: 'blume', text: 'Im Frühling blühen die Bäume, und die Vögel bauen Nester.', things: [
    ['blume', 20, 70, 26, 'Die Blumen wachsen!'], ['hase', 42, 66, 28, 'Der Hase hoppelt über die Wiese.'], ['schmetterling', 58, 34, 16, 'Der erste Schmetterling!'], ['ente', 74, 78, 24, 'Die Ente hat Küken bekommen.'], ['biene', 30, 32, 14, 'Die Biene sucht Blüten.']] },
  sommer: { icon: 'sonne', text: 'Im Sommer ist es warm, und wir können baden.', things: [
    ['eis', 24, 66, 26, 'Mmh, ein kaltes Eis!'], ['ball', 44, 82, 18, 'Wir spielen Ball am Wasser.'], ['boot', 70, 72, 32, 'Das Boot schaukelt auf dem Fluss.'], ['frosch', 88, 84, 18, 'Der Frosch kühlt sich ab.'], ['schmetterling', 50, 34, 15, 'Der Schmetterling tanzt in der Sonne.']] },
  herbst: { icon: 'blatt', text: 'Im Herbst werden die Blätter bunt und fallen herunter.', things: [
    ['blatt', 24, 78, 18, 'Raschel, raschel, bunte Blätter!'], ['pilz', 42, 66, 22, 'Jetzt wachsen die Pilze.'], ['igel', 62, 68, 26, 'Der Igel sucht sich ein Winterquartier.'], ['schirm', 82, 60, 28, 'Es regnet! Gut, dass wir einen Schirm haben.'], ['apfel', 34, 88, 14, 'Die Äpfel sind reif.']] },
  winter: { icon: 'schneemann', text: 'Im Winter ist es kalt, und manchmal schneit es.', things: [
    ['schneemann', 30, 62, 38, 'Ein Schneemann mit Karottennase!'], ['hut', 54, 70, 16, 'Eine Kopfbedeckung hält warm.'], ['tasse', 70, 70, 20, 'Heißer Kakao tut jetzt gut.'], ['fuchs', 86, 66, 28, 'Der Fuchs hat ein dickes Winterfell.'], ['stern', 50, 24, 12, 'Es ist früh dunkel, und die Sterne funkeln.']] },
};

export const seasons: Activity = {
  id: 'jahreszeiten', title: 'Jahreszeiten', category: 'spiele', pack: 'entdecker', freeSeconds: 60, icon: art('blatt'),
  start(ctx) {
    const scene = h('div', { class: 'scene' });
    const order = Object.keys(SEASONS) as Season[];
    const tabs = order.map((s) => {
      const b = h('button', { class: 'seasontab', 'aria-label': s, html: art(SEASONS[s].icon) });
      b.addEventListener('click', () => {
        sfx.tap();
        show(s);
      });
      return b;
    });
    const show = (s: Season) => {
      tabs.forEach((t, i) => t.classList.toggle('on', order[i] === s));
      const flakes = s === 'winter' || s === 'herbst' ? h('div', { class: `flakes ${s}` }, ...Array.from({ length: 22 }, (_, i) => h('i', { style: `left:${(i * 37) % 100}%;animation-delay:${-(i * 13) % 80 / 10}s` }))) : null;
      scene.replaceChildren(h('div', { class: 'scenery', html: seasonBackground(s) }), h('div', { class: 'props' }, ...SEASONS[s].things.map(([id, x, y, size, says]) => {
        const el = h('button', { class: 'prop', style: `left:${x}%;top:${y}%;--size:${size}`, 'aria-label': says }, h('span', { html: art(id) }));
        el.addEventListener('click', () => {
          animate(el.firstElementChild!, 'hop');
          void ctx.say(says);
        });
        return el;
      })));
      if (flakes) scene.append(flakes);
      void ctx.say(SEASONS[s].text);
    };
    ctx.stage.append(h('div', { class: 'seasons' }, scene, h('div', { class: 'row tight tabs' }, ...tabs)));
    show(seasonOf(new Date().getMonth()));
  },
};
