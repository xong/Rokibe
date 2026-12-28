import type { Activity } from '../core/activity';
import { art, COLORS } from '../art/things';
import { sfx } from '../core/audio';
import { h, rnd } from '../core/dom';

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
