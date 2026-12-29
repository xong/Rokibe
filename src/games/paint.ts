import type { Activity } from '../core/activity';
import { sheetSvg, SHEETS, type Sheet } from '../art/coloring';
import { art, COLORS } from '../art/things';
import { sfx } from '../core/audio';
import { animate, h, rnd } from '../core/dom';
import { carry } from './kit';
import { save } from '../core/store';

const PALETTE = [COLORS.rot, '#f58a3a', COLORS.gelb, COLORS.gruen, COLORS.blau, COLORS.lila, '#ee6fa3', '#8a5a2f', '#33323a', '#ffffff'];
const STAMPS = ['stern', 'blume', 'schmetterling', 'fisch'];
const MOTIFS = ['', 'katze', 'fisch', 'haus', 'schmetterling', 'auto', 'schnecke'];

const saved = (id: string, motif: string) => `rokibe-bild-${id}-${motif || 'frei'}`;

export const painting: Activity = {
  id: 'malen', title: 'Malen und Stempeln', category: 'spiele', pack: 'basis', freeSeconds: 180,
  icon: `<svg viewBox="0 0 100 100"><path d="M50 12 C22 12 6 32 8 54 C10 78 32 90 50 88 C62 86 54 74 60 66 C66 58 92 70 92 46 C92 26 74 12 50 12 Z" fill="#e0a45c"/><circle cx="32" cy="38" r="8" fill="${COLORS.rot}"/><circle cx="54" cy="28" r="8" fill="${COLORS.gelb}"/><circle cx="74" cy="42" r="8" fill="${COLORS.blau}"/><circle cx="28" cy="62" r="8" fill="${COLORS.gruen}"/></svg>`,
  start(ctx) {
    const canvas = h('canvas', { width: 1400, height: 1000 }) as HTMLCanvasElement;
    const g = canvas.getContext('2d')!;
    const outline = h('div', { class: 'outline' });
    const paper = h('div', { class: 'paper' }, outline, canvas);
    let color: string = PALETTE[0]!;
    let stamp: HTMLImageElement | null = null;
    let motif = '';
    let dirty = false;

    const store = () => {
      if (!dirty) return;
      dirty = false;
      try {
        localStorage.setItem(saved(ctx.profile.id, motif), canvas.toDataURL('image/webp', 0.7));
      } catch { /* Speicher voll: Das Bild bleibt nur bis zum Schließen. */ }
    };
    const load = (next: string) => {
      store();
      motif = next;
      outline.innerHTML = motif ? art(motif) : '';
      g.clearRect(0, 0, canvas.width, canvas.height);
      let old: string | null = null;
      try {
        old = localStorage.getItem(saved(ctx.profile.id, motif));
      } catch { /* ohne Speicher */ }
      if (!old) return;
      const img = new Image();
      img.onload = () => motif === next && g.drawImage(img, 0, 0);
      img.src = old;
    };

    // Jeder Finger malt seine eigene Linie.
    const last = new Map<number, { x: number; y: number }>();
    const at = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * canvas.width, y: ((e.clientY - r.top) / r.height) * canvas.height };
    };
    const line = (a: { x: number; y: number }, b: { x: number; y: number }) => {
      g.strokeStyle = color;
      g.lineWidth = color === '#ffffff' ? 90 : 38;
      g.globalCompositeOperation = color === '#ffffff' ? 'destination-out' : 'source-over';
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.lineTo(b.x + 0.1, b.y);
      g.stroke();
      dirty = true;
    };
    canvas.addEventListener('pointerdown', (e) => {
      canvas.setPointerCapture(e.pointerId);
      const p = at(e);
      if (stamp) {
        sfx.pop();
        g.globalCompositeOperation = 'source-over';
        g.save();
        g.translate(p.x, p.y);
        g.rotate((rnd(40) - 20) / 57);
        g.drawImage(stamp, -95, -99, 190, 198);
        g.restore();
        dirty = true;
        return;
      }
      last.set(e.pointerId, p);
      line(p, p);
    });
    canvas.addEventListener('pointermove', (e) => {
      const from = last.get(e.pointerId);
      if (!from) return;
      const p = at(e);
      line(from, p);
      last.set(e.pointerId, p);
    });
    for (const type of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(type, (e) => {
      last.delete(e.pointerId);
      store();
    });

    const tools = h('div', { class: 'tools' });
    const activate = (el: HTMLElement) => {
      tools.querySelector('.on')?.classList.remove('on');
      el.classList.add('on');
      sfx.tap();
    };
    PALETTE.forEach((c, i) => {
      const b = h('button', { class: `paint${c === '#ffffff' ? ' eraser' : ''}`, 'aria-label': c === '#ffffff' ? 'Radierer' : `Farbe ${i + 1}`, style: `background:${c}` });
      b.addEventListener('click', () => {
        color = c;
        stamp = null;
        activate(b);
      });
      if (i === 0) b.classList.add('on');
      tools.append(b);
    });
    STAMPS.forEach((id) => {
      const b = h('button', { class: 'paint stamp', 'aria-label': `Stempel ${id}`, html: art(id) });
      const img = new Image();
      img.src = `data:image/svg+xml,${encodeURIComponent(art(id).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="208" '))}`;
      b.addEventListener('click', () => {
        stamp = img;
        activate(b);
      });
      tools.append(b);
    });
    const motifs = h('div', { class: 'motifs' }, ...MOTIFS.map((id) => {
      const b = h('button', { class: 'paint sheet', 'aria-label': id || 'Leeres Blatt', html: id ? art(id) : '' });
      b.addEventListener('click', () => {
        sfx.tap();
        load(id);
      });
      return b;
    }));
    ctx.stage.append(h('div', { class: 'painter' }, motifs, paper, tools));
    ctx.cleanup(store);
    load('');
    void ctx.say('Mal, was du möchtest!');
  },
};

/* ---------- Ausmalbilder ---------- */

const TINTS = ['#e5484d', '#f58a3a', '#ffd23f', '#6bbf4b', '#2f8a4b', '#7fdcf0', '#3b8fe0', '#2c4a9a', '#8a63cf', '#f49ac1', '#8a5a2f', '#f3c39b', '#9aa1ab', '#33323a'];

export const coloring: Activity = {
  id: 'ausmalen', title: 'Ausmalbilder', category: 'spiele', pack: 'basis', freeSeconds: 180,
  icon: sheetSvg(SHEETS.find((s) => s.id === 'fisch')!, ['#cfeef6', '#f3dfa8', '#f58a3a', '#fff', '#ffd23f', '#3b8fe0', '#fff', '#ffd23f']),
  start(ctx) {
    const { profile } = ctx;
    let color: string | null = TINTS[0]!;

    /** Alle Motive als kleine Vorschau, schon Gemaltes ist zu sehen. */
    const gallery = () => {
      ctx.stage.replaceChildren(h('div', { class: 'gallery' }, ...SHEETS.map((sheet) => {
        const b = h('button', { class: 'thumb', 'aria-label': sheet.id, 'data-next': sheet === SHEETS[0], html: sheetSvg(sheet, profile.colored[sheet.id]) });
        b.addEventListener('click', () => {
          sfx.tap();
          open(sheet);
        });
        return b;
      })));
      void ctx.say('Such dir ein Bild aus!');
    };

    const open = (sheet: Sheet) => {
      const colors = (profile.colored[sheet.id] ??= []);
      const paper = h('div', { class: 'paper coloring', html: sheetSvg(sheet, colors) });
      const areas = [...paper.querySelectorAll<SVGElement>('.area')];
      let cheered = areas.every((_, i) => colors[i]);
      const mark = () => areas.forEach((a, i) => a.toggleAttribute('data-next', i === areas.findIndex((_, k) => !colors[k])));
      const fill = (i: number) => {
        const area = areas[i];
        if (!area || colors[i] === color) return;
        colors[i] = color;
        area.setAttribute('fill', color ?? '#fff');
        animate(area, 'dab');
        sfx.pop();
        save();
        mark();
        if (cheered || !areas.every((_, k) => colors[k])) return;
        cheered = true;
        sfx.win();
        animate(paper, 'hop');
        void ctx.say('Wunderschön! Dein Bild ist fertig!');
      };
      areas.forEach((area, i) => area.addEventListener('pointerdown', () => fill(i)));
      /** Farbe auf das Bild ziehen geht genauso wie erst tippen, dann tippen. */
      const dropColor = (e: PointerEvent) => fill(areas.indexOf(document.elementsFromPoint(e.clientX, e.clientY).find((el) => el.classList.contains('area')) as SVGElement));
      const choose = (el: HTMLElement, value: string | null) => {
        tools.querySelector('.on')?.classList.remove('on');
        el.classList.add('on');
        color = value;
        sfx.tap();
      };
      const tools = h('div', { class: 'tools' }, ...TINTS.map((t, i) => {
        const b = h('button', { class: `paint${t === color ? ' on' : ''}`, 'aria-label': `Farbe ${i + 1}`, style: `background:${t}` });
        carry(b, { start: () => choose(b, t), drop: dropColor });
        return b;
      }));
      const eraser = h('button', { class: `paint eraser${color ? '' : ' on'}`, 'aria-label': 'Radierer' });
      eraser.addEventListener('click', () => choose(eraser, null));
      const back = h('button', { class: 'paint sheet pages', 'aria-label': 'Anderes Bild', html: PAGES });
      back.addEventListener('click', () => {
        sfx.tap();
        gallery();
      });
      tools.append(eraser, back);
      ctx.stage.replaceChildren(h('div', { class: 'painter colorer' }, paper, tools));
      mark();
      void ctx.say('Nimm eine Farbe und tippe auf eine Fläche!');
    };
    gallery();
  },
};

const PAGES = '<svg viewBox="0 0 100 100"><g fill="#fff" stroke="#0b78a6" stroke-width="6"><rect x="8" y="10" width="36" height="36" rx="6"/><rect x="56" y="10" width="36" height="36" rx="6"/><rect x="8" y="56" width="36" height="36" rx="6"/><rect x="56" y="56" width="36" height="36" rx="6"/></g></svg>';
