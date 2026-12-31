import type { Activity } from '../core/activity';
import { VEHICLES, vehicle } from '../art/vehicles';
import { art, artInner, cap, COLORS, nom, TINT_IDS, TINTS, type Tint } from '../art/things';
import { sfx, tone } from '../core/audio';
import { aim, progress, showMe } from '../core/coach';
import { animate, h, pick, rnd, sample, shuffle } from '../core/dom';
import { dragAndDrop } from '../core/drag';
import { ramp, variant } from '../core/steps';
import { carry, grid, pickOne, rub, touches, type Point } from './kit';
import { NUMBERS } from './numbers';

const L = 'fill="none" stroke-linecap="round" stroke-linejoin="round"';
const svg = (inner: string) => `<svg class="art" viewBox="0 0 100 100" aria-hidden="true">${inner}</svg>`;

/* ---------- Tierarzt ---------- */

interface Ailment { sign: string; tool: string; spot: Point; size: number; says: string; ask: string; help: string }
/** Wehwehchen, das passende Werkzeug und die Stelle am Tier (Prozent). */
export const AILMENTS: Record<string, Ailment> = {
  splitter: { spot: [31, 88], size: 20, says: 'Da steckt ein Splitter in der Pfote!', ask: 'Was hilft gegen den Splitter?', help: 'Die Pinzette zieht den Splitter heraus.',
    sign: '<circle cx="50" cy="56" r="30" fill="#ff8d80" opacity=".6"/><path d="M50 60 L72 14" stroke="#8a5a2f" stroke-width="11" '+L+'/>',
    tool: '<path d="M40 6 Q28 40 48 94 M60 6 Q72 40 52 94" stroke="#8d95a1" stroke-width="11" '+L+'/><path d="M40 6 H60" stroke="#5e6470" stroke-width="13" '+L+'/>' },
  kratzer: { spot: [69, 88], size: 20, says: 'Autsch, da ist ein Kratzer!', ask: 'Was hilft gegen den Kratzer?', help: 'Ein Pflaster kommt auf den Kratzer.',
    sign: '<path d="M20 34 L70 24 M24 54 L80 46 M30 74 L74 68" stroke="#e5383f" stroke-width="9" '+L+'/>',
    tool: '<g transform="rotate(-24 50 50)"><rect x="6" y="32" width="88" height="36" rx="18" fill="#f3c39b"/><rect x="33" y="32" width="34" height="36" fill="#fbe3cf"/><g fill="#d99a6c"><circle cx="43" cy="43" r="3"/><circle cx="57" cy="43" r="3"/><circle cx="43" cy="57" r="3"/><circle cx="57" cy="57" r="3"/><circle cx="18" cy="50" r="3"/><circle cx="82" cy="50" r="3"/></g></g>' },
  beule: { spot: [50, 9], size: 24, says: 'Oje, da ist eine Beule am Kopf!', ask: 'Was hilft gegen die Beule?', help: 'Der Eisbeutel kühlt die Beule.',
    sign: '<path d="M18 80 Q20 26 50 26 Q80 26 82 80 Z" fill="#ff8d80"/><path d="M34 60 Q36 42 50 40" stroke="#fff" stroke-width="7" '+L+' opacity=".7"/><path d="M12 24 l8 10 M50 4 v12 M88 24 l-8 10" stroke="#ffcf33" stroke-width="7" '+L+'/>',
    tool: '<path d="M34 24 H66 Q94 44 88 74 Q82 94 50 94 Q18 94 12 74 Q6 44 34 24 Z" fill="#7fc4ee"/><rect x="34" y="8" width="32" height="18" rx="6" fill="#3b6fb5"/><path d="M50 40 V80 M33 50 L67 70 M67 50 L33 70" stroke="#fff" stroke-width="6" '+L+'/>' },
  schmutz: { spot: [50, 74], size: 26, says: 'Der Bauch ist ganz schmutzig!', ask: 'Was hilft gegen den Schmutz?', help: 'Der Schwamm wäscht den Schmutz ab.',
    sign: '<g fill="#7a5230"><circle cx="34" cy="40" r="17"/><circle cx="60" cy="34" r="13"/><circle cx="66" cy="62" r="18"/><circle cx="36" cy="70" r="11"/></g>',
    tool: '<rect x="8" y="26" width="84" height="52" rx="14" fill="#ffd34d"/><g fill="#e5a51e"><circle cx="28" cy="44" r="6"/><circle cx="52" cy="38" r="4"/><circle cx="72" cy="52" r="7"/><circle cx="42" cy="62" r="5"/></g><g fill="#fff" opacity=".9"><circle cx="16" cy="24" r="9"/><circle cx="34" cy="17" r="11"/><circle cx="56" cy="22" r="8"/></g>' },
  schnupfen: { spot: [50, 55], size: 22, says: 'Hatschi! Die Nase läuft.', ask: 'Was hilft gegen den Schnupfen?', help: 'Ein Taschentuch putzt die Nase.',
    sign: '<circle cx="50" cy="26" r="20" fill="#ff6f6f" opacity=".85"/><path d="M36 48 Q26 72 38 82 Q50 74 40 48 Z M62 48 Q54 66 62 76 Q74 68 66 48 Z" fill="#a8e06c" stroke="#7fbf47" stroke-width="3"/>',
    tool: '<path d="M10 50 H90 V84 Q90 92 82 92 H18 Q10 92 10 84 Z" fill="#59a5ea"/><path d="M26 50 Q20 20 38 26 Q46 4 58 20 Q80 12 74 50 Z" fill="#fff" stroke="#cfdbe2" stroke-width="4"/><path d="M28 72 H72" stroke="#fff" stroke-width="7" '+L+'/>' },
  fieber: { spot: [78, 42], size: 24, says: 'Ganz heiß! Das ist Fieber.', ask: 'Was hilft gegen das Fieber?', help: 'Die Medizin macht das Fieber weg.',
    sign: '<g transform="rotate(35 50 50)"><rect x="40" y="4" width="20" height="66" rx="10" fill="#fff" stroke="#b9c7d6" stroke-width="4"/><circle cx="50" cy="78" r="17" fill="#e5383f"/><path d="M50 74 V20" stroke="#e5383f" stroke-width="8" '+L+'/></g>',
    tool: '<rect x="24" y="30" width="52" height="64" rx="10" fill="#b0563a"/><rect x="34" y="8" width="32" height="20" rx="5" fill="#fff" stroke="#cfdbe2" stroke-width="3"/><rect x="24" y="46" width="52" height="32" fill="#fff"/><path d="M50 51 V73 M39 62 H61" stroke="#e5383f" stroke-width="8" '+L+'/>' },
  floh: { spot: [22, 42], size: 22, says: 'Das juckt! Da hüpft ein Floh.', ask: 'Was hilft gegen den Floh?', help: 'Der Kamm holt den Floh heraus.',
    sign: '<ellipse cx="50" cy="54" rx="26" ry="20" fill="#4b3a35"/><circle cx="36" cy="46" r="9" fill="#fff"/><circle cx="37" cy="47" r="5" fill="#22202a"/><path d="M34 74 L22 90 M52 76 L52 92 M68 70 L86 88 M36 34 Q30 22 20 22" stroke="#4b3a35" stroke-width="6" '+L+'/>',
    tool: '<path d="M6 22 H94 V44 H6 Z" fill="#8a63cf"/><path d="M13 44 V84 M25 44 V84 M37 44 V84 M49 44 V84 M61 44 V84 M73 44 V84 M85 44 V84" stroke="#8a63cf" stroke-width="7" '+L+'/>' },
};
export const VET_LINES = {
  ill: (id: string) => `${cap(nom(id))} braucht Hilfe!`,
  well: (id: string) => `${cap(nom(id))} ist wieder gesund!`,
  full: 'Das Wartezimmer ist voll! Hilf allen Tieren!',
  wrong: 'Das hilft hier nicht.',
};
/** Diese Tiere sitzen alle in derselben Haltung, die Stellen passen also überall. */
export const PATIENTS = ['hase', 'fuchs', 'maus', 'katze', 'baer', 'hund', 'esel', 'schwein'];

const vet: Activity = {
  id: 'tierarzt', title: 'Tierarzt', category: 'rollen', pack: 'berufe', steps: true,
  icon: `<svg viewBox="0 0 100 100"><g transform="translate(0 2) scale(.94)">${artInner('hund')}</g><g transform="translate(56 54) scale(.44)">${AILMENTS.kratzer!.tool}</g></svg>`,
  start(ctx) {
    const { step } = ctx;
    const mode = variant(step, 5, ['einzeln', 'wartezimmer'] as const);
    const all = Object.keys(AILMENTS);
    const queue = sample(PATIENTS, mode === 'einzeln' ? ramp(step, [1, 2, 2, 3, 3, 4]) : 1);
    const patient = (id: string, ills: string[]) => h('div', { class: 'patient', 'data-animal': id, html: art(id) }, ...ills.map((a) => {
      const { spot, size, sign } = AILMENTS[a]!;
      return h('div', { class: 'ill', 'data-id': a, style: `left:${spot[0]}%;top:${spot[1]}%;width:${size * 1.25}%`, html: svg(sign) });
    }));

    const next = (round: number): void => {
      if (round >= queue.length) return ctx.finish();
      let beds: HTMLElement[];
      let ills: string[];
      if (mode === 'wartezimmer') {
        const animals = sample(PATIENTS, ramp(step, [2, 3, 3, 4, 5]));
        ills = sample(all, animals.length);
        beds = animals.map((a, i) => patient(a, [ills[i]!]));
      } else {
        ills = sample(all, ramp(step, [1, 2, 3, 3, 4, 5, 6]));
        beds = [patient(queue[round]!, ills)];
      }
      const extras = sample(all.filter((a) => !ills.includes(a)), ramp(step, [1, 1, 2, 2, 2]));
      const tools = shuffle([...ills, ...extras]).map((a) => h('div', { class: 'piece', 'data-id': a, html: svg(AILMENTS[a]!.tool) }));
      const targets = beds.flatMap((b) => [...b.querySelectorAll<HTMLElement>('.ill')]);
      ctx.stage.replaceChildren(h('div', { class: mode === 'einzeln' ? 'split' : 'col' },
        h('div', { class: `row clinic${mode === 'einzeln' ? ' single' : ''}`, style: `--n:${beds.length}` }, ...beds), h('div', { class: 'row tray' }, ...tools)));
      const intro = mode === 'wartezimmer' ? VET_LINES.full : VET_LINES.ill(queue[round]!);
      const ask = (id: string) => (step < 8 ? AILMENTS[id]!.says : AILMENTS[id]!.ask);
      void ctx.say(`${intro} ${ask(ills[0]!)}`);
      let left = ills.length;
      const stop = dragAndDrop({
        items: tools, targets,
        goal: (i) => targets.find((t) => t.dataset.id === i.dataset.id && !t.classList.contains('healed')),
        onDrop(tool, spot) {
          const id = tool.dataset.id!;
          if (spot.dataset.id !== id || spot.classList.contains('healed')) {
            void ctx.say(VET_LINES.wrong);
            return false;
          }
          spot.innerHTML = id === 'kratzer' ? svg(AILMENTS.kratzer!.tool) : svg(HEART);
          spot.classList.add('healed');
          const bed = spot.parentElement!;
          left--;
          const open = targets.find((t) => !t.classList.contains('healed') && (mode === 'einzeln' || t.parentElement !== bed));
          if (mode === 'wartezimmer' || !left) animate(bed.firstElementChild!, 'hop');
          const well = mode === 'wartezimmer' || !left ? ` ${VET_LINES.well(bed.dataset.animal!)}` : '';
          void ctx.say(`${AILMENTS[id]!.help}${well}${open ? ` ${ask(open.dataset.id!)}` : ''}`).then(() => {
            if (left || !ctx.alive) return;
            stop();
            next(round + 1);
          });
          return true;
        },
      });
      ctx.cleanup(stop);
    };
    next(0);
  },
};
const HEART = '<path d="M50 84 C14 58 10 40 18 28 C26 16 42 18 50 34 C58 18 74 16 82 28 C90 40 86 58 50 84 Z" fill="#ff6f8f"/>';

/* ---------- Autowäsche ---------- */

const PAINTS: Record<Tint, string> = { rot: COLORS.rot, blau: COLORS.blau, gelb: COLORS.gelb, gruen: COLORS.gruen };
export const WASH_LINES = {
  dirty: (id: string) => `${cap(vehicleName(id))} ist ganz schmutzig!`,
  clean: (id: string) => `${cap(vehicleName(id))} glänzt wieder!`,
  paint: (t: Tint) => `Jetzt noch neue Farbe! Bitte einmal ${t === 'gruen' ? 'grün' : t}!`,
};
const vehicleName = (id: string) => `${{ m: 'der', f: 'die', n: 'das' }[VEHICLES[id]!.gender]} ${VEHICLES[id]!.name}`;

const carwash: Activity = {
  id: 'autowaschen', title: 'Autowäsche', category: 'rollen', pack: 'berufe', steps: true,
  icon: `<svg viewBox="0 0 100 100"><svg x="2" y="26" width="96" height="66">${vehicle('auto', COLORS.rot)}</svg><g fill="#fff" stroke="#a9d3e6" stroke-width="2"><circle cx="30" cy="36" r="13"/><circle cx="48" cy="26" r="16"/><circle cx="67" cy="34" r="12"/><circle cx="82" cy="50" r="8"/><circle cx="18" cy="52" r="8"/></g></svg>`,
  start: (ctx) => void (async () => {
    const { step } = ctx;
    const ids = Object.keys(VEHICLES);
    const count = ramp(step, [1, 1, 2, 2, 3]);
    // Jedes Level beginnt mit einem anderen Fahrzeug.
    const queue = Array.from({ length: count }, (_, i) => ids[(step - 1 + i * 3) % ids.length]!);
    const spray = variant(step, 4, ['waschen', 'lackieren'] as const) === 'lackieren';
    for (const id of queue) {
      let color = PAINTS[pick(TINT_IDS)];
      const picture = h('div', { class: 'layer', html: vehicle(id, color) });
      const dirt = h('div', { class: 'layer dirt', html: mud(ramp(step, [7, 9, 12, 15])) });
      const car = h('div', { class: 'carbox driving' }, picture, dirt);
      // Sonst führe der Wagen noch einmal los, sobald das Leuchten beim Lackieren endet.
      car.addEventListener('animationend', (e) => e.target === car && car.classList.remove('driving'));
      const aside = h('div', { class: 'aside bar' });
      ctx.stage.replaceChildren(h('div', { class: 'col garage' }, car, aside));
      // Schmutz nur auf dem Fahrzeug zeigen: Die Silhouette dient als Maske.
      dirt.style.setProperty('--mask', `url("data:image/svg+xml,${encodeURIComponent(vehicle(id, '#000').replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '))}")`);
      sfx.wind();
      void ctx.say(`${WASH_LINES.dirty(id)} Seif alles kräftig ein!`);
      const cells = grid(ramp(step, [22, 19, 17]), (_, y) => y > 12 && y < 92);
      const foam = await rub(ctx, car, { cells, radius: 13, dab(g, x, y, r) {
        for (let i = 0; i < 5; i++) {
          const [a, d, s] = [Math.random() * 6.3, Math.random() * r * 0.8, r * (0.25 + Math.random() * 0.3)];
          g.beginPath();
          g.arc(x + d * Math.cos(a), y + d * Math.sin(a), s, 0, 7);
          g.fillStyle = 'rgb(255 255 255 / 0.92)';
          g.strokeStyle = 'rgb(150 205 228 / 0.7)';
          g.lineWidth = 2;
          g.fill();
          g.stroke();
        }
      } });
      if (!ctx.alive) return;
      dirt.remove();
      void ctx.say('Und jetzt mit Wasser abspülen!');
      const rinse = rub(ctx, car, {
        cells, radius: 13,
        draw: (g) => g.drawImage(foam, 0, 0),
        dab(g, x, y, r) {
          g.globalCompositeOperation = 'destination-out';
          g.beginPath();
          g.arc(x, y, r, 0, 7);
          g.fill();
        },
      });
      foam.remove(); // liegt jetzt als Kopie auf der Leinwand zum Abspülen
      (await rinse).remove();
      if (!ctx.alive) return;
      if (spray) {
        const wish = pick(TINT_IDS.filter((t) => PAINTS[t] !== color));
        const cans = shuffle(TINT_IDS);
        void ctx.say(WASH_LINES.paint(wish));
        await pickOne(aside, cans.map((t) => ({ label: TINTS[t], html: svg(`<rect x="26" y="34" width="48" height="60" rx="9" fill="${PAINTS[t]}"/><rect x="36" y="14" width="28" height="18" rx="5" fill="#cfd3da"/><path d="M14 10 l12 6 M10 24 h14 M14 38 l12 -6" stroke="${PAINTS[t]}" stroke-width="6" stroke-linecap="round"/>`) })), car, cans.indexOf(wish));
        if (!ctx.alive) return;
        color = PAINTS[wish];
        picture.innerHTML = vehicle(id, color);
        aside.replaceChildren();
        sfx.wind();
        await ctx.wait(500);
      }
      car.classList.add('shiny');
      sfx.good();
      await ctx.say(WASH_LINES.clean(id));
      if (!ctx.alive) return;
      car.classList.add('leaving');
      tone(330, 0.25, 'horn', 0.3);
      tone(330, 0.35, 'horn', 0.3, 0.32);
      if (!(await ctx.wait(1000))) return;
    }
    ctx.finish();
  })(),
};
const mud = (n: number) => `<svg viewBox="0 0 200 130">${Array.from({ length: n * 2 }, () => {
  const [x, y, r] = [10 + rnd(180), 14 + rnd(100), 7 + rnd(11)];
  return `<g fill="#7a5230"><circle cx="${x}" cy="${y}" r="${r}"/><circle cx="${x + r}" cy="${y + r * 0.6}" r="${r * 0.6}"/><circle cx="${x - r * 0.9}" cy="${y + r * 0.5}" r="${r * 0.5}"/></g>`;
}).join('')}</svg>`;

/* ---------- Garten ---------- */

/** Was im Beet wächst: Mehrzahl für die Ansage. */
export const CROPS: Record<string, string> = { karotte: 'Karotten', salat: 'Salate', blume: 'Blumen', erdbeere: 'Erdbeeren', tomate: 'Tomaten', kuerbis: 'Kürbisse', sonnenblume: 'Sonnenblumen' };
const CROP_ART: Record<string, string> = {
  erdbeere: svg('<path d="M50 96 C20 78 8 46 20 28 C32 16 68 16 80 28 C92 46 80 78 50 96 Z" fill="#e5383f"/><g fill="#ffe08a"><circle cx="34" cy="44" r="4"/><circle cx="52" cy="40" r="4"/><circle cx="68" cy="46" r="4"/><circle cx="42" cy="62" r="4"/><circle cx="60" cy="64" r="4"/><circle cx="50" cy="80" r="4"/></g><path d="M50 26 L24 30 L34 18 L26 6 L44 14 L50 2 L56 14 L74 6 L66 18 L76 30 Z" fill="#4fae3f"/>'),
  tomate: svg('<circle cx="50" cy="56" r="40" fill="#e5412f"/><path d="M50 30 L28 34 L38 22 L30 10 L46 18 L50 4 L54 18 L70 10 L62 22 L72 34 Z" fill="#4fae3f"/><path d="M22 54 Q24 38 36 34" stroke="#ff9d8a" stroke-width="7" '+L+'/>'),
  kuerbis: svg('<path d="M50 26 Q46 10 58 4" stroke="#4e9d3a" stroke-width="9" '+L+'/><g fill="#f58a3a"><ellipse cx="24" cy="60" rx="20" ry="30"/><ellipse cx="76" cy="60" rx="20" ry="30"/></g><g fill="#ff9f4d"><ellipse cx="38" cy="60" rx="18" ry="34"/><ellipse cx="62" cy="60" rx="18" ry="34"/></g><ellipse cx="50" cy="60" rx="13" ry="35" fill="#ffb066"/>'),
  sonnenblume: svg(`<path d="M50 50 V98 M50 82 Q30 80 26 66 M50 88 Q70 86 74 72" stroke="#4e9d3a" stroke-width="7" ${L}/><g fill="#ffcf33">${Array.from({ length: 12 }, (_, i) => `<ellipse cx="50" cy="10" rx="8" ry="15" transform="rotate(${i * 30} 50 36)"/>`).join('')}</g><circle cx="50" cy="36" r="17" fill="#7a4a2a"/>`),
};
const crop = (id: string) => CROP_ART[id] ?? art(id);
const TOOLS = [
  { id: 'schaufel', html: art('schaufel') },
  { id: 'samen', html: svg('<path d="M18 8 H82 V92 H18 Z" fill="#fff3dc" stroke="#d9b277" stroke-width="5" stroke-linejoin="round"/><path d="M18 8 H82 V26 H18 Z" fill="#4fae3f"/><g fill="#8a5a2f"><ellipse cx="38" cy="52" rx="6" ry="9"/><ellipse cx="60" cy="48" rx="6" ry="9"/><ellipse cx="50" cy="72" rx="6" ry="9"/></g>') },
  { id: 'kanne', html: svg('<path d="M66 40 Q96 36 90 66 Q86 80 68 78" stroke="#3b8fe0" stroke-width="8" '+L+'/><path d="M30 58 L8 30" stroke="#3b8fe0" stroke-width="11" '+L+'/><path d="M2 36 L16 22" stroke="#2a6fb5" stroke-width="8" '+L+'/><path d="M28 34 H70 V88 H28 Z" fill="#59a5ea"/>') },
];
export const GARDEN_LINES = {
  want: (id: string) => `Wir pflanzen ${CROPS[id]}!`,
  pack: (id: string) => `Wo sind die Samen für die ${id === 'salat' ? 'Salate' : CROPS[id]}?`,
  dig: 'Grab zuerst Löcher in die Erde!', sow: 'Jetzt kommen die Samen hinein.', water: 'Die Samen haben Durst. Gieß die Beete!',
  grow: 'Schau, wie alles wächst!', pick: 'Alles ist reif! Jetzt wird geerntet.', done: 'Was für eine schöne Ernte!',
  tool: 'Welches Werkzeug brauchen wir jetzt?',
};

const garden: Activity = {
  id: 'garten', title: 'Gärtnern', category: 'rollen', pack: 'berufe', steps: true,
  icon: `<svg viewBox="0 0 100 100"><path d="M4 74 Q50 62 96 74 V92 Q50 98 4 92 Z" fill="#8a5a2f"/><g transform="translate(4 20) scale(.5)">${artInner('karotte')}</g><g transform="translate(46 4) scale(.7)">${artInner('blume')}</g></svg>`,
  start: (ctx) => void (async () => {
    const { step } = ctx;
    const plots = ramp(step, [2, 3, 4, 5, 6, 8]);
    const ids = sample(Object.keys(CROPS), ramp(step, [1, 1, 2, 2, 3]));
    const plan = Array.from({ length: plots }, (_, i) => ids[i % ids.length]!);
    // Ab Level 6 wählt das Kind das Werkzeug selbst, ab Level 4 auch die richtigen Samen.
    const ownTools = step >= 6;
    const waterings = ramp(step, [1, 2, 2, 3]);
    const beds = plan.map((id) => h('button', { class: 'plot', 'aria-label': 'Beet', 'data-crop': id }, h('span', { class: 'soil' }), h('span', { class: 'plant' })));
    const bar = h('div', { class: 'aside bar' });
    const basket = h('div', { class: 'basket' });
    const field = h('div', { class: 'plots', style: `--n:${Math.ceil(plots / (plots > 3 ? 2 : 1))};--tall:${plots > 3 ? 2 : plots === 3 ? 3 : 2}` }, ...beds);
    ctx.stage.append(h('div', { class: 'col gardenbox' }, field, bar));
    beds.forEach((b) => b.addEventListener('pointerdown', () => showMe(b)));

    /** Ein Arbeitsschritt: Das Werkzeug wird über jedes Beet gezogen, je nach Aufgabe auch mehrmals. */
    const phase = async (text: string, tool: number, act: (bed: HTMLElement, n: number) => void, times = 1) => {
      if (!ctx.alive) return;
      const counts = beds.map(() => 0);
      let done = false;
      const mark = () => beds.forEach((b, i) => b.toggleAttribute('data-next', i === counts.findIndex((c) => c < times)));
      await new Promise<void>((resolve) => {
        const held = TOOLS.map((t, k) => {
          const b = h('button', { class: 'topping', 'aria-label': t.id, html: t.html });
          let above = -1;
          let wrong = false;
          carry(b, { to: () => field, start() {
            above = -1;
            wrong = false;
          }, over(e) {
            const now = beds.findIndex((bed) => touches(bed, e));
            if (now === above || done) return;
            above = now;
            if (now < 0) return;
            if (k !== tool) {
              if (wrong) return;
              wrong = true;
              sfx.hmm();
              animate(beds[now]!, 'nope');
              return void ctx.say(GARDEN_LINES.tool);
            }
            if (counts[now]! >= times) return;
            act(beds[now]!, ++counts[now]!);
            progress(field);
            mark();
            if (!counts.every((c) => c >= times)) return;
            done = true;
            resolve();
          } });
          return b;
        });
        beds.forEach((b) => aim(b, () => ({ kind: 'drag', from: held[tool], to: [b] })));
        const offered = ownTools ? held : [held[tool]!];
        bar.replaceChildren(h('div', { class: 'toppings', style: `--k:${offered.length}` }, ...offered));
        mark();
        void ctx.say(ownTools ? `${text} ${GARDEN_LINES.tool}` : text);
      });
      await ctx.wait(700);
    };

    await phase(`${GARDEN_LINES.want(ids[0]!)} ${GARDEN_LINES.dig}`, 0, (b) => {
      b.classList.add('dug');
      sfx.knock();
    });
    if (step >= 4 && ctx.alive) {
      for (const id of ids) {
        const packs = shuffle([id, ...sample(Object.keys(CROPS).filter((c) => !ids.includes(c)), ramp(step, [1, 2, 3]))]);
        void ctx.say(GARDEN_LINES.pack(id));
        await pickOne(bar, packs.map((p) => ({ label: p, html: `<span class="seedbag">${crop(p)}</span>` })), field, packs.indexOf(id));
        if (!(await ctx.wait(500))) return;
      }
    }
    await phase(GARDEN_LINES.sow, 1, (b) => {
      b.classList.add('sown');
      sfx.pop();
    });
    await phase(GARDEN_LINES.water, 2, (b, n) => {
      b.classList.add('wet');
      b.style.setProperty('--grow', String(n / (waterings + 1)));
      b.querySelector('.plant')!.innerHTML = SPROUT;
      animate(b, 'splash');
      tone(900, 0.1, 'rassel', 0.12);
    }, waterings);
    if (!ctx.alive) return;
    await ctx.say(GARDEN_LINES.grow);
    beds.forEach((b) => {
      b.querySelector('.plant')!.innerHTML = crop(b.dataset.crop!);
      b.style.setProperty('--grow', '1');
      b.classList.add('ripe');
    });
    sfx.good();
    if (!(await ctx.wait(700))) return;
    bar.replaceChildren(basket);
    let n = 0;
    void ctx.say(GARDEN_LINES.pick);
    await new Promise<void>((resolve) => {
      const plants = beds.map((b) => b.querySelector<HTMLElement>('.plant')!);
      plants.forEach((p) => p.style.setProperty('--grow', '1'));
      ctx.cleanup(dragAndDrop({
        items: plants, targets: [basket], goal: () => basket,
        onDrop(plant) {
          const bed = plant.parentElement!;
          basket.append(h('span', { html: crop(bed.dataset.crop!) }));
          bed.classList.remove('ripe', 'sown', 'dug');
          if (++n < plots) void ctx.say(`${cap(NUMBERS[n]!)}!`);
          else resolve();
          return true;
        },
      }));
    });
    if (!(await ctx.wait(700))) return;
    if (!ctx.alive) return;
    await ctx.say(GARDEN_LINES.done);
    if (ctx.alive) ctx.finish();
  })(),
};
const SPROUT = svg('<path d="M50 98 V52" stroke="#4e9d3a" stroke-width="9" '+L+'/><path d="M50 60 Q18 62 14 30 Q48 28 50 60 Z M50 54 Q82 56 86 22 Q52 22 50 54 Z" fill="#6bbf4b"/>');

/* ---------- Friseur ---------- */

interface Customer { skin: string; hair: string; face: string }
const face = (extra = '') => `<circle cx="84" cy="112" r="5.500" fill="#2a2230"/><circle cx="116" cy="112" r="5.500" fill="#2a2230"/><circle cx="86" cy="110" r="1.800" fill="#fff"/><circle cx="118" cy="110" r="1.800" fill="#fff"/><path d="M86 130 Q100 142 114 130" stroke="#2a2230" stroke-width="3.500" ${L}/><g fill="#ff8d80" opacity=".5"><circle cx="72" cy="126" r="7"/><circle cx="128" cy="126" r="7"/></g>${extra}`;
const CUSTOMERS: Customer[] = [
  { skin: '#f3c39b', hair: '#7a4a2a', face: face() },
  { skin: '#8a5a3c', hair: '#2a2230', face: face() },
  { skin: '#fbdcc4', hair: '#f0b84a', face: face('<g fill="#d98d5f"><circle cx="74" cy="118" r="1.500"/><circle cx="80" cy="122" r="1.500"/><circle cx="126" cy="118" r="1.500"/><circle cx="120" cy="122" r="1.500"/></g>') },
  { skin: '#d9a06c', hair: '#33262a', face: face() },
  { skin: '#f0b84a', hair: '#c96f2a', face: '<circle cx="84" cy="108" r="6" fill="#2a2230"/><circle cx="116" cy="108" r="6" fill="#2a2230"/><ellipse cx="100" cy="130" rx="20" ry="15" fill="#fff3dc"/><path d="M92 122 H108 L100 131 Z" fill="#7a4a2a"/><path d="M100 131 V135 Q92 142 86 136 M100 135 Q108 142 114 136" stroke="#7a4a2a" stroke-width="3" '+L+'/>' },
  { skin: '#a5d8e8', hair: '#f4fbff', face: '<circle cx="84" cy="108" r="9" fill="#fff"/><circle cx="116" cy="108" r="9" fill="#fff"/><circle cx="85" cy="109" r="5" fill="#2a2230"/><circle cx="115" cy="109" r="5" fill="#2a2230"/><path d="M82 128 Q100 146 118 128 Z" fill="#22384a"/><path d="M90 129 l3 6 3 -6 M104 129 l3 6 3 -6" fill="#fff"/>' },
];
const HAIR_COLORS = ['#e5484d', '#3b8fe0', '#4fae3f', '#ee6fa3', '#8a63cf', '#f7c325', '#7a4a2a', '#2a2230'];
const STRANDS = 25;
const EXTRAS: Record<string, string> = {
  schleife: '<path d="M100 48 L66 30 V68 Z M100 48 L134 30 V68 Z" fill="#ee6fa3"/><circle cx="100" cy="48" r="9" fill="#c94f85"/>',
  krone: '<path d="M64 60 L58 20 L80 38 L100 12 L120 38 L142 20 L136 60 Z" fill="#ffd34d" stroke="#e0a51e" stroke-width="3" stroke-linejoin="round"/><circle cx="100" cy="46" r="6" fill="#e5484d"/>',
  brille: '<g fill="#fff" fill-opacity=".35" stroke="#e5484d" stroke-width="5"><circle cx="82" cy="112" r="16"/><circle cx="118" cy="112" r="16"/></g><path d="M96 110 Q100 106 104 110" stroke="#e5484d" stroke-width="5" fill="none"/>',
  blume: '<g fill="#f7c325"><circle cx="136" cy="62" r="8"/><circle cx="148" cy="71" r="8"/><circle cx="143" cy="85" r="8"/><circle cx="129" cy="85" r="8"/><circle cx="124" cy="71" r="8"/></g><circle cx="136" cy="75" r="7" fill="#e5484d"/>',
};
const icon = {
  schere: svg('<path d="M30 8 L62 66 M70 8 L38 66" stroke="#8d95a1" stroke-width="9" '+L+'/><g fill="none" stroke="#e5484d" stroke-width="9"><circle cx="30" cy="78" r="13"/><circle cx="70" cy="78" r="13"/></g>'),
  wuchs: svg('<path d="M36 6 H64 V26 Q86 38 86 62 V80 Q86 94 72 94 H28 Q14 94 14 80 V62 Q14 38 36 26 Z" fill="#a6e08c"/><rect x="34" y="2" width="32" height="13" rx="4" fill="#3f9a3f"/><path d="M50 82 V44 M34 60 L50 42 L66 60" stroke="#fff" stroke-width="9" '+L+'/>'),
  locken: svg('<path d="M50 10 C80 10 80 34 54 34 C26 34 26 58 54 58 C82 58 78 88 48 88" stroke="#8a63cf" stroke-width="12" '+L+'/>'),
};

const salon: Activity = {
  id: 'friseur', title: 'Friseur', category: 'rollen', pack: 'berufe', freeSeconds: 180,
  icon: `<svg viewBox="30 20 140 140"><path d="M44 130 C20 60 60 24 100 24 C140 24 180 60 156 130 C160 150 146 150 142 134 H58 C54 150 40 150 44 130 Z" fill="#ee6fa3"/><circle cx="100" cy="112" r="48" fill="#f3c39b"/>${face()}<path d="M54 98 Q70 62 100 66 Q130 62 146 98 Q120 84 100 84 Q80 84 54 98 Z" fill="#ee6fa3"/></svg>`,
  start(ctx) {
    let at = rnd(CUSTOMERS.length);
    type Tool = 'schere' | 'wuchs' | 'locken' | 'farbe';
    let tool: Tool = 'schere';
    let color = HAIR_COLORS[0]!;
    let cutOnce = false;

    const seat = () => {
      const who = CUSTOMERS[at]!;
      const strands = Array.from({ length: STRANDS }, () => ({ length: 0.75 + Math.random() * 0.2, curly: false, color: who.hair }));
      const worn = new Set<string>();
      const head = h('div', { class: 'head', html: `<svg viewBox="0 0 200 220"><path d="M30 220 Q34 172 100 170 Q166 172 170 220 Z" fill="#7fc4ee"/><rect x="88" y="150" width="24" height="30" fill="${who.skin}"/><g class="backhair"></g><circle cx="52" cy="116" r="9" fill="${who.skin}"/><circle cx="148" cy="116" r="9" fill="${who.skin}"/><circle cx="100" cy="112" r="48" fill="${who.skin}"/>${who.face}<g class="fronthair"></g><g class="worn"></g></svg>` });
      const lines = strands.map(() => document.createElementNS('http://www.w3.org/2000/svg', 'path'));
      const roots = strands.map((_, i) => {
        const a = ((205 - (i * 230) / (STRANDS - 1)) * Math.PI) / 180;
        return { a, x: 100 + 46 * Math.cos(a), y: 108 - 46 * Math.sin(a) };
      });
      const front = head.querySelector('.fronthair')!;
      const draw = (i: number) => {
        const s = strands[i]!;
        const { a, x, y } = roots[i]!;
        const long = 12 + s.length * 66;
        // Oben steht das Haar ab, an den Seiten fällt es nach unten.
        const [dx, dy] = [Math.cos(a) * long * 0.75, -Math.sin(a) * long * 0.75 + long * 0.3 * (1 - Math.max(0, Math.sin(a)))];
        const [ex, ey] = [x + dx, y + dy];
        const n = 4;
        const side = 9;
        const d = s.curly
          ? `M${x} ${y} ${Array.from({ length: n }, (_, k) => {
            const [mx, my] = [x + (dx * (k + 0.5)) / n, y + (dy * (k + 0.5)) / n];
            const w = (k % 2 ? -1 : 1) * side;
            return `Q${mx - (dy / long) * w * 1.6} ${my + (dx / long) * w * 1.6} ${x + (dx * (k + 1)) / n} ${y + (dy * (k + 1)) / n}`;
          }).join(' ')}`
          : `M${x} ${y} Q${x + Math.cos(a) * long * 0.45} ${y - Math.sin(a) * long * 0.55} ${ex} ${ey}`;
        lines[i]!.setAttribute('d', d);
        lines[i]!.setAttribute('stroke', s.color);
      };
      lines.forEach((l, i) => {
        l.setAttribute('fill', 'none');
        l.setAttribute('stroke-width', '15');
        l.setAttribute('stroke-linecap', 'round');
        front.append(l);
        draw(i);
      });
      const cap2 = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      cap2.setAttribute('d', 'M53 104 Q56 62 100 60 Q144 62 147 104 Q132 80 100 80 Q68 80 53 104 Z');
      front.append(cap2);
      const top = () => cap2.setAttribute('fill', strands[STRANDS >> 1]!.color);
      top();
      let snip = 0;
      const work = (e: PointerEvent) => {
        const r = head.getBoundingClientRect();
        const [x, y] = [((e.clientX - r.left) / r.width) * 200, ((e.clientY - r.top) / r.height) * 220];
        let hit = false;
        strands.forEach((s, i) => {
          const { a, x: rx, y: ry } = roots[i]!;
          const long = 12 + s.length * 66;
          const [ex, ey] = [rx + Math.cos(a) * long * 0.75, ry - Math.sin(a) * long * 0.75 + long * 0.3 * (1 - Math.max(0, Math.sin(a)))];
          // Abstand zur Strähne als Strecke
          const t = Math.min(1, Math.max(0, ((x - rx) * (ex - rx) + (y - ry) * (ey - ry)) / ((ex - rx) ** 2 + (ey - ry) ** 2)));
          if (Math.hypot(x - rx - t * (ex - rx), y - ry - t * (ey - ry)) > 15) return;
          hit = true;
          if (tool === 'schere') s.length = Math.min(s.length, Math.max(0, t * s.length - 0.02));
          else if (tool === 'wuchs') s.length = Math.min(1, s.length + 0.12);
          else if (tool === 'locken') s.curly = curl;
          else s.color = color;
          draw(i);
        });
        if (Math.hypot(x - 100, y - 76) < 24 && tool === 'farbe') cap2.setAttribute('fill', color);
        else if (tool === 'farbe' && hit) top();
        if (hit) {
          cutOnce = true;
          head.removeAttribute('data-next');
        }
        if (hit && performance.now() - snip > 120) {
          snip = performance.now();
          if (tool === 'schere') tone(2400, 0.05, 'rassel', 0.25);
          else if (tool === 'wuchs') tone(500 + rnd(300), 0.1, 'floete', 0.1);
          else tone(700, 0.06, 'glocke', 0.1);
        }
      };
      let curl = true;
      head.addEventListener('pointerdown', () => showMe(head));
      /** Jedes Werkzeug wird aus der Schale ins Haar gezogen und wirkt, solange es darüberfährt. */
      const toolButton = (html: string, label: string, t: Tool, cls = '', c = color) => {
        const b = h('button', { class: `topping ${cls}`, 'aria-label': label, html });
        carry(b, { to: () => head, over: work, start() {
          [tool, color] = [t, c];
          sfx.tap();
          // Noch einmal mit dem Lockenstab macht das Haar wieder glatt.
          curl = strands.filter((s) => s.curly).length < STRANDS / 2;
        } });
        return b;
      };
      const wearButton = ([id, inner]: [string, string]) => {
        const b = h('button', { class: 'topping', 'aria-label': id, html: `<svg class="art" viewBox="${id === 'brille' ? '60 90 80 44' : id === 'blume' ? '114 52 44 44' : '54 8 92 62'}">${inner}</svg>` });
        // Zum Aufsetzen auf den Kopf ziehen, noch einmal nimmt es wieder ab.
        carry(b, { to: () => head, start: () => sfx.tap(), drop() {
          if (worn.has(id)) worn.delete(id);
          else worn.add(id);
          b.classList.toggle('worn', worn.has(id));
          head.querySelector('.worn')!.innerHTML = [...worn].map((w) => EXTRAS[w]).join('');
          sfx.pop();
        } });
        return b;
      };
      const nextOne = h('button', { class: 'topping nextone', 'aria-label': 'Nächster Kunde', html: svg('<path d="M34 18 L68 50 L34 82" stroke="#fff" stroke-width="15" '+L+'/>') });
      nextOne.addEventListener('click', () => {
        sfx.good();
        at = (at + 1) % CUSTOMERS.length;
        seat();
      });
      const scissors = toolButton(icon.schere, 'Schere', 'schere');
      const bar = h('div', { class: 'toppings salonbar', style: '--k:8' }, scissors,
        toolButton(icon.wuchs, 'Haarwuchsmittel', 'wuchs'), toolButton(icon.locken, 'Lockenstab', 'locken'),
        ...HAIR_COLORS.map((c) => toolButton('', 'Haarfarbe', 'farbe', 'dye', c)),
        ...Object.entries(EXTRAS).map(wearButton), nextOne);
      bar.querySelectorAll<HTMLElement>('.dye').forEach((b, i) => (b.style.background = HAIR_COLORS[i]!));
      // Zu Beginn zeigt die Hand, dass die Schere ins Haar gehört.
      head.toggleAttribute('data-next', !cutOnce);
      aim(head, () => ({ kind: 'drag', from: scissors, to: [front] }));
      ctx.stage.replaceChildren(h('div', { class: 'split kitchen' }, h('div', { class: 'dish salon' }, head), h('div', { class: 'aside' }, bar)));
    };
    seat();
    void ctx.say('Willkommen beim Friseur! Schneide, färbe und locke die Haare!');
  },
};

export const jobGames = [salon, vet, carwash, garden];
