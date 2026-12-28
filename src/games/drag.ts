import type { Activity } from '../core/activity';
import { artInner, acc, art, cap, COLORS, nom } from '../art/things';
import { picture, type BackgroundId } from '../art/scenes';
import { sfx } from '../core/audio';
import { h, pick, rnd, sample, shuffle } from '../core/dom';
import { dragAndDrop } from '../core/drag';
import { praise } from './simple';

const SHAPES: Record<string, { name: string; svg: string; color: string }> = {
  kreis: { name: 'der Kreis', color: COLORS.rot, svg: '<circle cx="50" cy="50" r="42"/>' },
  quadrat: { name: 'das Quadrat', color: COLORS.blau, svg: '<rect x="11" y="11" width="78" height="78" rx="8"/>' },
  dreieck: { name: 'das Dreieck', color: COLORS.gelb, svg: '<path d="M50 10 L92 86 H8 Z" stroke-linejoin="round" stroke-width="8"/>' },
  stern: { name: 'der Stern', color: COLORS.lila, svg: '<path d="M50 8 L62 36 L92 39 L69 59 L76 90 L50 73 L24 90 L31 59 L8 39 L38 36 Z" stroke-linejoin="round" stroke-width="6"/>' },
  herz: { name: 'das Herz', color: '#ee6fa3', svg: '<path d="M50 88 C10 60 6 40 12 26 C20 8 42 10 50 28 C58 10 80 8 88 26 C94 40 90 60 50 88 Z"/>' },
  rechteck: { name: 'das Rechteck', color: COLORS.gruen, svg: '<rect x="4" y="26" width="92" height="48" rx="7"/>' },
};
export const shape = (id: string, color = SHAPES[id]!.color): string =>
  `<svg class="art" viewBox="0 0 100 100" fill="${color}" stroke="${color}" stroke-width="0">${SHAPES[id]!.svg}</svg>`;
export const SHAPE_IDS = Object.keys(SHAPES);

const shapes: Activity = {
  id: 'formen', title: 'Formen einsortieren', category: 'spiele', pack: 'basis',
  icon: `<svg viewBox="0 0 100 100"><g transform="scale(.52) translate(0 90)" fill="${COLORS.rot}">${SHAPES.kreis!.svg}</g><g transform="scale(.52) translate(92 90)" fill="${COLORS.blau}">${SHAPES.quadrat!.svg}</g><g transform="scale(.52) translate(46 0)" fill="${COLORS.gelb}" stroke="${COLORS.gelb}">${SHAPES.dreieck!.svg}</g></svg>`,
  start(ctx) {
    const ids = sample(SHAPE_IDS, [3, 4, 6][ctx.level - 1]!);
    const holes = shuffle(ids).map((id) => h('div', { class: 'hole', 'data-id': id, html: shape(id, '#d9b98d') }));
    const items = shuffle(ids).map((id) => h('div', { class: 'piece', 'data-id': id, html: shape(id) }));
    ctx.stage.append(h('div', { class: 'split' }, h('div', { class: 'row board' }, ...holes), h('div', { class: 'row tray' }, ...items)));
    void ctx.say('Welche Form passt in welches Loch?');
    let left = ids.length;
    ctx.cleanup(dragAndDrop({
      items, targets: holes,
      goal: (i) => holes.find((t) => t.dataset.id === i.dataset.id),
      onDrop(item, target) {
        const id = item.dataset.id!;
        if (id !== target.dataset.id) return false;
        target.innerHTML = shape(id);
        target.classList.add('filled');
        const last = --left === 0;
        void ctx.say(`${cap(SHAPES[id]!.name)}! ${last ? 'Geschafft!' : ''}`).then(() => last && ctx.finish());
        return true;
      },
    }));
  },
};

const FOOD: [animal: string, food: string][] = [
  ['hase', 'karotte'], ['hund', 'knochen'], ['maus', 'kaese'], ['baer', 'honig'], ['kuh', 'gras'], ['katze', 'fisch'], ['biene', 'blume'],
];

const feeding: Activity = {
  id: 'fuettern', title: 'Tiere füttern', category: 'spiele', pack: 'basis',
  icon: `<svg viewBox="0 0 100 100"><g transform="scale(.8)">${artInner('hase')}</g><g transform="translate(56 50) scale(.48)">${artInner('karotte')}</g></svg>`,
  start(ctx) {
    const pairs = sample(FOOD, [2, 3, 5][ctx.level - 1]!);
    const animals = shuffle(pairs).map(([a, f]) => h('div', { class: 'eater', 'data-id': f, 'data-animal': a, html: art(a) }));
    const foods = shuffle(pairs).map(([, f]) => h('div', { class: 'piece', 'data-id': f, html: art(f) }));
    ctx.stage.append(h('div', { class: 'col' }, h('div', { class: 'row' }, ...animals), h('div', { class: 'row tray' }, ...foods)));
    void ctx.say('Die Tiere haben Hunger. Was frisst wer?');
    let left = pairs.length;
    ctx.cleanup(dragAndDrop({
      items: foods, targets: animals,
      goal: (i) => animals.find((t) => t.dataset.id === i.dataset.id),
      onDrop(item, target) {
        if (item.dataset.id !== target.dataset.id) return false;
        target.append(h('span', { class: 'meal', html: art(item.dataset.id!) }));
        target.classList.add('fed');
        const last = --left === 0;
        const { animal, id } = target.dataset;
        void ctx.say(`Mmh, lecker! ${cap(nom(animal!))} mag ${acc(id!)}.${last ? ' Jetzt sind alle satt!' : ''}`).then(() => last && ctx.finish());
        return true;
      },
    }));
  },
};

const tidy: Activity = {
  id: 'aufraeumen', title: 'Aufräumen', category: 'spiele', pack: 'basis', icon: art('kiste', COLORS.blau),
  start(ctx) {
    const byKind = ctx.level === 3 && Math.random() < 0.5;
    const names: Record<string, string> = { rot: 'rote', blau: 'blaue', gelb: 'gelbe' };
    const groups = sample(byKind ? ['auto', 'ball', 'buch'] : ['rot', 'blau', 'gelb'], ctx.level === 1 ? 2 : 3);
    const count = [4, 6, 9][ctx.level - 1]!;
    const items = shuffle(Array.from({ length: count }, (_, i) => {
      const group = groups[i % groups.length]!;
      const html = byKind
        ? art(group, pick(Object.values(COLORS)))
        : art(pick(['auto', 'ball', 'klotz', 'buch', 'schaufel']), COLORS[group as 'rot']);
      return h('div', { class: 'piece small', 'data-id': group, html });
    }));
    const boxes = groups.map((g) => h('div', { class: 'box', 'data-id': g }, h('div', { class: 'inside' }),
      h('div', { html: byKind ? art('kiste') : art('kiste', COLORS[g as 'rot']) }), byKind ? h('span', { class: 'label', html: art(g, '#8a63cf') }) : null));
    ctx.stage.append(h('div', { class: 'col' }, h('div', { class: 'row tray' }, ...items), h('div', { class: 'row' }, ...boxes)));
    void ctx.say(byKind ? 'Was gehört in welche Kiste?' : 'Räum auf! Jede Farbe hat ihre Kiste.');
    let left = count;
    ctx.cleanup(dragAndDrop({
      items, targets: boxes,
      goal: (i) => boxes.find((t) => t.dataset.id === i.dataset.id),
      onDrop(item, box) {
        if (item.dataset.id !== box.dataset.id) return false;
        box.querySelector('.inside')!.append(h('span', { html: item.innerHTML }));
        if (--left === 0) void ctx.say('Alles aufgeräumt!').then(() => ctx.finish());
        else void ctx.say(byKind ? praise() : `In die ${names[box.dataset.id!]} Kiste!`);
        return true;
      },
    }));
  },
};

/** Kleidung liegt im selben Koordinatensystem wie das Kind (200 × 300), passt also immer genau. */
const CLOTHES: Record<string, { name: string; svg: string; box: string; order: number }> = {
  gummistiefel: { name: 'die Gummistiefel', box: '50 215 100 80', order: 1, svg: '<path d="M68 224 H94 V280 Q94 290 84 290 H62 Q54 290 56 280 L68 270 Z M132 224 H106 V280 Q106 290 116 290 H138 Q146 290 144 280 L132 270 Z" fill="#f7c325"/><path d="M68 232 H94 M106 232 H132" stroke="#d99a1e" stroke-width="5"/>' },
  regenjacke: { name: 'die Regenjacke', box: '40 110 120 105', order: 3, svg: '<path d="M72 126 Q100 136 128 126 L156 184 L140 194 L130 172 V210 H70 V172 L60 194 L44 184 Z" fill="#f7c325"/><path d="M100 132 V210" stroke="#d99a1e" stroke-width="3"/><g fill="#fff"><circle cx="107" cy="152" r="3.500"/><circle cx="107" cy="172" r="3.500"/><circle cx="107" cy="192" r="3.500"/></g>' },
  regenhut: { name: 'der Regenhut', box: '40 8 120 65', order: 4, svg: '<path d="M62 52 Q62 14 100 14 Q138 14 138 52 Z" fill="#f7c325"/><path d="M46 60 Q100 38 154 60 Q150 68 100 60 Q50 68 46 60 Z" fill="#d99a1e"/>' },
  muetze: { name: 'die Mütze', box: '45 -2 110 65', order: 4, svg: '<circle cx="100" cy="12" r="11" fill="#fff"/><path d="M60 50 Q60 16 100 16 Q140 16 140 50 Z" fill="#e5484d"/><rect x="55" y="44" width="90" height="15" rx="7.500" fill="#fff"/>' },
  schal: { name: 'der Schal', box: '55 105 90 75', order: 4, svg: '<path d="M68 114 Q100 130 132 114 V128 Q100 144 68 128 Z M110 130 H128 L132 172 H112 Z" fill="#4fae3f"/><path d="M112 162 H131 M111 150 H130" stroke="#fff" stroke-width="4"/>' },
  winterjacke: { name: 'die Winterjacke', box: '35 108 130 110', order: 3, svg: '<path d="M70 126 Q100 136 130 126 L162 184 L144 198 L134 178 V214 H66 V178 L56 198 L38 184 Z" fill="#3b8fe0"/><path d="M66 158 H134 M66 186 H134" stroke="#2a6fb5" stroke-width="4"/><path d="M100 132 V214" stroke="#fff" stroke-width="4"/><circle cx="49" cy="196" r="10" fill="#e5484d"/><circle cx="151" cy="196" r="10" fill="#e5484d"/>' },
  winterstiefel: { name: 'die Winterstiefel', box: '50 215 100 80', order: 1, svg: '<path d="M68 230 H94 V280 Q94 290 84 290 H62 Q54 290 56 280 L68 270 Z M132 230 H106 V280 Q106 290 116 290 H138 Q146 290 144 280 L132 270 Z" fill="#8a5a2f"/><rect x="63" y="222" width="34" height="13" rx="6" fill="#fff"/><rect x="103" y="222" width="34" height="13" rx="6" fill="#fff"/>' },
  sonnenhut: { name: 'der Sonnenhut', box: '30 4 140 62', order: 4, svg: '<path d="M66 50 Q66 14 100 14 Q134 14 134 50 Z" fill="#ffe9a8"/><ellipse cx="100" cy="51" rx="64" ry="12" fill="#ffe9a8"/><path d="M66 42 Q100 52 134 42 V51 Q100 61 66 51 Z" fill="#ee6fa3"/>' },
  sonnenbrille: { name: 'die Sonnenbrille', box: '58 62 84 36', order: 5, svg: '<path d="M66 72 H94 V80 Q94 92 80 92 Q66 92 66 80 Z M106 72 H134 V80 Q134 92 120 92 Q106 92 106 80 Z" fill="#33323a"/><path d="M94 76 H106 M60 74 H66 M134 74 H140" stroke="#33323a" stroke-width="5"/>' },
  sandalen: { name: 'die Sandalen', box: '50 250 100 45', order: 1, svg: '<path d="M56 284 H96 V292 H56 Z M104 284 H144 V292 H104 Z" fill="#8a5a2f"/><path d="M60 284 Q74 268 92 284 M108 284 Q126 268 140 284" stroke="#e5484d" stroke-width="7" fill="none"/>' },
};
const CHILD = `<path d="M82 200 V282 M118 200 V282" stroke="#f3c39b" stroke-width="19" stroke-linecap="round"/><path d="M64 286 h30 M106 286 h30" stroke="#f3c39b" stroke-width="13" stroke-linecap="round"/><path d="M76 138 L54 186 M124 138 L146 186" stroke="#f3c39b" stroke-width="16" stroke-linecap="round"/><path d="M74 124 Q100 134 126 124 L142 152 L128 160 V200 H72 V160 L58 152 Z" fill="#8fd6c8"/><path d="M71 194 H129 V226 H103 L100 212 L97 226 H71 Z" fill="#5f7cc0"/><rect x="90" y="108" width="20" height="22" fill="#f3c39b"/><circle cx="100" cy="74" r="42" fill="#f3c39b"/><path d="M57 76 C52 26 88 22 104 26 C140 26 150 50 142 78 C136 62 126 56 118 48 C100 60 74 58 66 60 C62 64 60 70 57 76 Z" fill="#7a4a2a"/><circle cx="83" cy="80" r="5" fill="#2a2230"/><circle cx="117" cy="80" r="5" fill="#2a2230"/><path d="M88 95 Q100 106 112 95" stroke="#2a2230" stroke-width="3" fill="none" stroke-linecap="round"/><g fill="#ff9d8a" opacity=".6"><circle cx="72" cy="92" r="6"/><circle cx="128" cy="92" r="6"/></g>`;

const WEATHER = [
  { text: 'Es regnet!', bg: '#a9c1d4', fall: 'regen', wear: ['gummistiefel', 'regenjacke', 'regenhut'] },
  { text: 'Es schneit und ist kalt!', bg: '#cfe2f3', fall: 'schnee', wear: ['muetze', 'schal', 'winterjacke', 'winterstiefel'] },
  { text: 'Die Sonne scheint, es ist heiß!', bg: '#ffe7a3', fall: 'sonne', wear: ['sonnenhut', 'sonnenbrille', 'sandalen'] },
];

const dressing: Activity = {
  id: 'anziehen', title: 'Anziehen fürs Wetter', category: 'spiele', pack: 'entdecker',
  icon: `<svg viewBox="28 -2 144 144">${CHILD}${CLOTHES.muetze!.svg}${CLOTHES.schal!.svg}</svg>`,
  start(ctx) {
    const weather = pick(WEATHER);
    const extras = sample(Object.keys(CLOTHES).filter((c) => !weather.wear.includes(c)), [0, 1, 3][ctx.level - 1]!);
    const doll = h('div', { class: 'doll', html: `<svg viewBox="28 -6 144 304">${CHILD}${Object.entries(CLOTHES).sort((a, b) => a[1].order - b[1].order).map(([id, c]) => `<g data-wear="${id}" style="display:none">${c.svg}</g>`).join('')}</svg>` });
    const items = shuffle([...weather.wear, ...extras]).map((id) =>
      h('div', { class: 'piece', 'data-id': id, html: `<svg class="art" viewBox="${CLOTHES[id]!.box}">${CLOTHES[id]!.svg}</svg>` }));
    const sky = h('div', { class: `weather ${weather.fall}`, style: `background:${weather.bg}` },
      ...Array.from({ length: weather.fall === 'sonne' ? 0 : 26 }, () => h('i', { style: `left:${rnd(100)}%;animation-delay:${-rnd(30) / 10}s` })),
      weather.fall === 'sonne' ? h('span', { class: 'sun', html: art('sonne') }) : null, doll);
    ctx.stage.append(h('div', { class: 'split' }, sky, h('div', { class: 'row tray' }, ...items)));
    void ctx.say(`${weather.text} Was ziehen wir an?`);
    let left = weather.wear.length;
    ctx.cleanup(dragAndDrop({
      items, targets: [doll],
      goal: (i) => (weather.wear.includes(i.dataset.id!) ? doll : undefined),
      onDrop(item) {
        const id = item.dataset.id!;
        if (!weather.wear.includes(id)) {
          void ctx.say(`${cap(CLOTHES[id]!.name)}? Das passt nicht zum Wetter.`);
          item.classList.add('unfit');
          return false;
        }
        doll.querySelector<SVGElement>(`[data-wear="${id}"]`)!.style.display = '';
        const last = --left === 0;
        void ctx.say(`${cap(CLOTHES[id]!.name)}! ${last ? 'Fertig, jetzt können wir raus!' : ''}`).then(() => last && ctx.finish());
        return true;
      },
    }));
  },
};

const MOTIFS: [BackgroundId, [string, number, number, number][]][] = [
  ['wiese', [['kuh', 210, 270, 270], ['schaf', 520, 300, 230], ['sonne', 420, 30, 170]]],
  ['fluss', [['ente', 230, 330, 240], ['boot', 520, 210, 270], ['fisch', 420, 470, 120]]],
  ['wald', [['baer', 220, 230, 300], ['fuchs', 540, 280, 250], ['pilz', 480, 480, 100]]],
  ['zimmer', [['teddy', 220, 250, 290], ['ball', 560, 400, 150], ['katze', 480, 220, 200]]],
  ['nacht', [['eule', 230, 200, 280], ['igel', 540, 320, 220]]],
];

const puzzle: Activity = {
  id: 'puzzle', title: 'Puzzle', category: 'spiele', pack: 'basis',
  icon: '<svg viewBox="0 0 100 100"><path d="M12 28 H36 C28 10 62 10 54 28 H78 V48 C96 40 96 74 78 66 V90 H12 Z" fill="#4fae3f"/><path d="M12 28 H36 C28 10 62 10 54 28 H78 V48 H12 Z" fill="#fff" opacity=".18"/></svg>',
  start(ctx) {
    const [cols, rows] = ([[2, 1], [2, 2], [3, 2]] as const)[ctx.level - 1]!;
    const big = ctx.level === 3 && Math.random() < 0.5 ? ([4, 3] as const) : ([cols, rows] as const);
    const [cx, cy] = ctx.level === 1 && Math.random() < 0.5 ? ([2, 2] as const) : big;
    const [bg, parts] = pick(MOTIFS);
    const image = `url("data:image/svg+xml,${encodeURIComponent(picture(bg, parts))}")`;
    const style = (i: number) => {
      const x = i % cx;
      const y = Math.floor(i / cx);
      return `background-size:${cx * 100}% ${cy * 100}%;background-position:${cx > 1 ? (x / (cx - 1)) * 100 : 0}% ${cy > 1 ? (y / (cy - 1)) * 100 : 0}%`;
    };
    const ids = Array.from({ length: cx * cy }, (_, i) => i);
    const slots = ids.map((i) => h('div', { class: 'slot', 'data-id': i, style: `background-image:${image};${style(i)}` }));
    const items = shuffle(ids).map((i) => h('div', { class: 'jig', 'data-id': i, style: `background-image:${image};${style(i)}` }));
    const board = h('div', { class: 'puzzle' }, ...slots);
    const wrap = h('div', { class: 'split', style: `--cols:${cx};--rows:${cy}` }, board, h('div', { class: 'row tray' }, ...items));
    ctx.stage.append(wrap);
    void ctx.say('Setz das Bild zusammen!');
    let left = ids.length;
    ctx.cleanup(dragAndDrop({
      items, targets: slots,
      goal: (i) => slots[Number(i.dataset.id)],
      onDrop(item, slot) {
        if (item.dataset.id !== slot.dataset.id) return false;
        slot.classList.add('filled');
        if (--left === 0) {
          board.classList.add('whole');
          void ctx.say('Das Bild ist fertig!').then(() => ctx.finish());
        }
        return true;
      },
    }));
  },
};

const shadows: Activity = {
  id: 'schatten', title: 'Schattenraten', category: 'spiele', pack: 'entdecker', minLevel: 2,
  icon: `<svg viewBox="0 0 100 100"><g transform="translate(18 0) scale(.88)" style="filter:brightness(0) opacity(.35)">${artInner('ente')}</g><g transform="translate(-4 8) scale(.88)">${artInner('ente')}</g></svg>`,
  start(ctx) {
    const pool = ['kuh', 'hase', 'ente', 'fuchs', 'schnecke', 'auto', 'baum', 'haus', 'schirm', 'karotte', 'schluessel', 'boot', 'stern', 'fisch', 'maus'];
    const ids = sample(pool, [2, 3, 5][ctx.level - 1]!);
    const targets = shuffle(ids).map((id) => h('div', { class: 'eater shadow', 'data-id': id, html: art(id) }));
    const items = shuffle(ids).map((id) => h('div', { class: 'piece', 'data-id': id, html: art(id) }));
    ctx.stage.append(h('div', { class: 'col' }, h('div', { class: 'row' }, ...targets), h('div', { class: 'row tray' }, ...items)));
    void ctx.say('Zu wem gehört welcher Schatten?');
    let left = ids.length;
    ctx.cleanup(dragAndDrop({
      items, targets,
      goal: (i) => targets.find((t) => t.dataset.id === i.dataset.id),
      onDrop(item, target) {
        if (item.dataset.id !== target.dataset.id) return false;
        target.classList.remove('shadow');
        const last = --left === 0;
        void ctx.say(`${cap(nom(item.dataset.id!))}! ${last ? 'Alle gefunden!' : ''}`).then(() => last && ctx.finish());
        return true;
      },
    }));
    sfx.tap();
  },
};

export const dragGames = [shapes, feeding, tidy, dressing, puzzle, shadows];
