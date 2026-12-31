import { art, named } from '../art/things';
import { sfx } from '../core/audio';
import { h } from '../core/dom';
import { canUseCorners, startKidMode } from '../core/kidMode';
import { kidLock, platform } from '../core/native';
import { allowedMs, grantMinutes } from '../core/playTime';
import { deleteOwn, deletePage, loadPage, ownStories, pageKey, pageKeys, playBlob, record, saveOwn, savePage } from '../core/recordings';
import { newProfile, profile, save, state, type Profile } from '../core/store';
import { FAVOURITES, STORIES } from '../stories/content';
import { newTurns, players, shareLimit, startTurn, takingTurns, type Turns } from '../core/turns';
import { home } from './home';
import { ICONS, show } from './shell';

const LIMITS = [0, 5, 10, 15, 20, 30, 45, 60, 90];

const card = (title: string, ...children: (Node | string | null)[]) => h('section', { class: 'pcard' }, h('h2', { text: title }), ...children);
const note = (text: string) => h('p', { class: 'note', text });

function choice<T>(label: string, options: { value: T; text: string; icon?: string }[], current: T, change: (v: T) => void): HTMLElement {
  return h('div', { class: 'choice', role: 'group', 'aria-label': label }, h('span', { class: 'choicelabel', text: label }), h('div', { class: 'chips' }, ...options.map((o) => {
    const b = h('button', { class: `chip${o.icon ? ' pic' : ''}${o.value === current ? ' on' : ''}`, 'aria-pressed': o.value === current ? 'true' : 'false', 'aria-label': o.text, html: o.icon }, o.icon ? null : o.text);
    b.addEventListener('click', () => {
      change(o.value);
      save();
      parents();
    });
    return b;
  })));
}

function toggle(label: string, hint: string, value: boolean, change: (v: boolean) => void): HTMLElement {
  const input = h('input', { type: 'checkbox', checked: value }) as HTMLInputElement;
  input.addEventListener('change', () => {
    change(input.checked);
    save();
  });
  return h('label', { class: 'toggle' }, input, h('span', {}, label, hint ? h('small', { text: hint }) : null));
}

function nameField(p: Profile): HTMLElement {
  const input = h('input', { type: 'text', value: p.name, maxlength: 20, placeholder: 'Vorname', autocomplete: 'off' }) as HTMLInputElement;
  input.addEventListener('input', () => {
    p.name = input.value.trim();
    const chip = document.querySelector('.kids .chip.on');
    if (chip) chip.textContent = p.name || 'Ohne Namen';
    save();
  });
  return h('label', { class: 'field' }, h('span', { text: 'Name' }), input);
}

const label = (p: Profile) => p.name || 'Ohne Namen';

/** Auswahl, Hinzufügen und Entfernen von Kindern. */
function kidsEditor(p: Profile): HTMLElement {
  const many = state.profiles.length > 1;
  return h('div', { class: 'kids' },
    many ? choice('Wer spielt?', state.profiles.map((x) => ({ value: x.id, text: label(x) })), state.current, (v) => startTurn(state, v)) : null,
    h('div', { class: 'buttons' },
      h('button', { class: 'secondary', text: '+ Weiteres Kind', click: () => {
        const n = { ...newProfile(), limitMin: p.limitMin };
        state.profiles.push(n);
        shareLimit(state);
        startTurn(state, n.id);
        save();
        parents();
        document.querySelector<HTMLInputElement>('.field input')?.focus();
      } }),
      many ? confirmButton(`${label(p)} entfernen`, () => {
        state.profiles = state.profiles.filter((x) => x.id !== p.id);
        state.turns.skip = state.turns.skip.filter((id) => id !== p.id);
        if (state.profiles.length < 2) state.turns = newTurns();
        startTurn(state, state.profiles[0]!.id);
        save();
        parents();
      }) : null));
}

const TURN_MODES: { value: Turns['mode']; text: string }[] = [
  { value: 'aus', text: 'Aus' }, { value: 'spiel', text: 'Nach jedem Level' },
  ...[3, 5, 10, 15].map((n) => ({ value: n, text: `Alle ${n} Min.` })),
];

function turnsCard(): HTMLElement {
  const { turns } = state;
  if (state.profiles.length < 2) return card('Abwechselnd spielen', note('Lege mindestens zwei Kinder an, dann können sie sich beim Spielen abwechseln.'));
  const on = turns.mode !== 'aus';
  return card('Abwechselnd spielen',
    choice('Wechsel', TURN_MODES, turns.mode, (v) => {
      turns.mode = v;
      shareLimit(state);
      startTurn(state, state.current);
    }),
    on && state.profiles.length > 2 ? h('div', { class: 'choice' }, h('span', { class: 'choicelabel', text: 'Wer macht mit?' }),
      ...state.profiles.map((x) => toggle(label(x), '', !turns.skip.includes(x.id), (v) => {
        turns.skip = v ? turns.skip.filter((id) => id !== x.id) : [...turns.skip, x.id];
        shareLimit(state);
      }))) : null,
    note('„Nach jedem Level“ gilt auch für jede Geschichte und jedes Lied. Kibi ruft das nächste Kind auf, das dann auf sein Lieblingstier tippt. Alle bekommen gleich viel Spielzeit: Hat ein Kind überzogen, dürfen die anderen das aufholen. Ein laufendes Level darf noch eine Minute zu Ende gespielt werden, eine Geschichte ganz. Spiele ohne eigenes Ende wie Malen hören nach 3 Minuten von selbst auf, ein Level spätestens nach 5. Jedes Kind behält sein Alter, seine Level und seine Sticker.'));
}

/** Teilt sich dieses Kind die Spielzeit mit anderen? */
const sharing = (p: Profile) => takingTurns(state) && players(state).includes(p);
const timeTitle = (p: Profile) => (sharing(p) ? 'Spielzeit für jedes Kind' : state.profiles.length > 1 ? `Spielzeit für ${label(p)}` : 'Spielzeit');

const animalChoice = (p: Profile) => choice('Lieblingstier', FAVOURITES.map((id) => ({ value: id, text: named(id).name, icon: art(id) })), p.animal, (v) => (p.animal = v));
const ageChoice = (p: Profile) => choice('Alter', [2, 3, 4, 5, 6].map((n) => ({ value: n, text: n === 6 ? '6+' : String(n) })), p.age, (v) => (p.age = v));
const limitChoice = (p: Profile) => choice('Spielzeit pro Tag', LIMITS.map((n) => ({ value: n, text: n === 0 ? 'Unbegrenzt' : `${n} Min.` })), p.limitMin, (v) => {
  p.limitMin = v;
  p.extraMin = 0;
  if (players(state).includes(p)) shareLimit(state, v);
});

const startButton = () => h('button', {
  class: 'primary', text: 'Kindermodus starten',
  click: async () => {
    sfx.tap();
    state.onboarded = true;
    save();
    await startKidMode();
    home(true);
  },
});

const exitSteps = () => h('div', { class: 'exit' },
  h('div', { class: 'phone falling' }, h('i'), h('i')), h('div', { class: 'phone rising' }, h('i'), h('i')),
  h('p', { text: 'Beenden: Lege zwei Finger in zwei schräg gegenüberliegende Ecken und halte sie 2 Sekunden. Halte dann innerhalb von 5 Sekunden die beiden anderen Ecken.' }));

const lockHelp = () => platform === 'ios'
  ? note('iPhone und iPad erlauben keiner App, sich selbst zu sperren. Schalte einmalig unter Einstellungen › Bedienungshilfen den „Geführten Zugriff“ ein. Dann hier starten, dreimal die Seitentaste drücken und auf „Start“ tippen.')
  : h('div', {}, note('Android heftet die App an. Schalte einmalig unter „App-Anpinnen“ (Samsung: „Fenster anheften“) die Option „Vor dem Lösen nach PIN fragen“ ein, denn Android hat zusätzlich eine eigene Geste zum Lösen.'),
    platform === 'android' ? h('button', { class: 'secondary', text: 'Sicherheitseinstellungen öffnen', click: () => void kidLock.openSecuritySettings() }) : null,
    canUseCorners() ? null : note('In dieser Vorschau ohne Touchscreen bleibt der Elternknopf sichtbar.'));

/** Erster Start: nur das Nötigste. */
export function welcome(): void {
  const p = profile();
  show(h('div', { class: 'screen parents' }, h('div', { class: 'plist' },
    h('header', {}, h('h1', { text: 'Willkommen bei Rokibe' }), note('Richte die App kurz für dein Kind ein. Alles bleibt auf diesem Gerät.')),
    card(state.profiles.length > 1 ? 'Deine Kinder' : 'Dein Kind', kidsEditor(p), nameField(p), ageChoice(p), animalChoice(p)),
    state.profiles.length > 1 ? turnsCard() : null,
    card(timeTitle(p), limitChoice(p), note('Ist die Zeit um, darf dein Kind das Spiel oder die Geschichte noch beenden. Danach schläft Kibi.')),
    card('Kindermodus', lockHelp(), exitSteps(), startButton(),
      h('button', { class: 'secondary', text: 'Erst ohne Kindermodus ansehen', click: () => {
        state.onboarded = true;
        save();
        home(true);
      } })))));
}

export function parents(): void {
  if (!state.onboarded) {
    const top = document.querySelector('.parents')?.scrollTop ?? 0;
    welcome();
    document.querySelector('.parents')!.scrollTop = top;
    return;
  }
  const scroll = document.querySelector('.parents')?.scrollTop ?? 0;
  const p = profile();
  const used = Math.floor(p.usedMs / 60_000);
  const allowed = allowedMs(p);
  const more = h('button', { class: 'secondary', text: '10 Minuten mehr heute', click: () => {
    for (const x of sharing(p) ? players(state) : [p]) grantMinutes(x, 10);
    shareLimit(state);
    save();
    parents();
  } });
  const recordings = h('div', { class: 'recordings' });
  const close = h('button', { class: 'round', 'aria-label': 'Schließen', html: ICONS.home, click: () => home() });
  show(h('div', { class: 'screen parents' }, h('div', { class: 'plist' },
    h('header', { class: 'pheader' }, h('h1', { text: 'Elternbereich' }), close),
    card('Kindermodus', lockHelp(), exitSteps(), startButton()),
    card(timeTitle(p), limitChoice(p),
      h('p', { text: `Heute gespielt: ${sharing(p) ? players(state).map((x) => `${label(x)} ${Math.floor(x.usedMs / 60_000)}`).join(', ') : used}${allowed === Infinity ? '' : ` von ${Math.round(allowed / 60_000)}`} Minuten` }),
      p.limitMin ? more : null, note('Ist die Zeit um, darf dein Kind das Spiel oder die Geschichte noch beenden. Danach schläft Kibi bis zum nächsten Tag.')),
    card('Kinder',
      kidsEditor(p), nameField(p), ageChoice(p), animalChoice(p),
      toggle('Alle Spiele zeigen', 'Auch Spiele, die für ältere Kinder gedacht sind.', p.showAll, (v) => (p.showAll = v)),
      toggle('Alle Level freigeben', 'Sonst öffnet sich ein Level erst, wenn das vorige geschafft ist.', p.allLevels, (v) => (p.allLevels = v)),
      Object.keys(p.progress).length ? confirmButton('Level neu beginnen', () => {
        p.progress = {};
        save();
        parents();
      }) : null),
    turnsCard(),
    card('Deine Stimme', note('Sprich Geschichten selbst ein. Kibi spielt dann deine Aufnahme statt seiner eigenen Stimme.'), recordings),
    card('Kibis Stimme', note('Kibis Stimme ist computererzeugt (Supertonic 3 von Supertone, Lizenz OpenRAIL-M) und braucht kein Internet. Nur seltene Vornamen spricht die Stimme deines Geräts.')),
    platform === 'android' ? card('Lautstärke',
      choice('Höchstens', [40, 60, 80, 100].map((v) => ({ value: v, text: `${v} %` })), state.volumeCap, (v) => (state.volumeCap = v)),
      toggle('Lautstärketasten sperren', 'Gilt nur im Kindermodus.', state.lockVolume, (v) => (state.lockVolume = v))) : null)));
  document.querySelector('.parents')!.scrollTop = scroll;
  void drawRecordings(recordings);
}

/** Löschen braucht einen zweiten Tipp. */
function confirmButton(text: string, action: () => void): HTMLElement {
  const b = h('button', { class: 'danger', text });
  let armed = false;
  b.addEventListener('click', () => {
    if (armed) return action();
    armed = true;
    b.textContent = 'Wirklich? Nochmal tippen';
    setTimeout(() => {
      armed = false;
      b.textContent = text;
    }, 3000);
  });
  return b;
}

/** Aufnahmeknopf: erster Tipp startet, zweiter speichert. */
function recorder(label: string, store: (blob: Blob) => Promise<unknown>, done: () => void): HTMLElement {
  const b = h('button', { class: 'secondary rec', text: label });
  let finish: (() => Promise<Blob>) | null = null;
  b.addEventListener('click', async () => {
    try {
      if (!finish) {
        finish = await record();
        b.textContent = '■ Fertig';
        b.classList.add('on');
        return;
      }
      const stop = finish;
      finish = null;
      await store(await stop());
      done();
    } catch {
      finish = null;
      b.classList.remove('on');
      b.textContent = 'Kein Zugriff auf Mikrofon oder Speicher';
    }
  });
  return b;
}

let openStory = '';
async function drawRecordings(box: HTMLElement): Promise<void> {
  const redraw = () => void drawRecordings(box);
  const [keys, own] = [new Set(await pageKeys()), await ownStories()];
  const title = h('input', { type: 'text', placeholder: 'Titel, zum Beispiel: Omas Märchen', maxlength: 40 }) as HTMLInputElement;
  const stories = STORIES.filter((s) => !s.personal).map((s) => {
    const pages = s.pages(profile());
    const count = pages.filter((x) => keys.has(pageKey(s.id, x.id))).length;
    const details = h('details', { open: openStory === s.id }, h('summary', { text: `${s.title} (${count} von ${pages.length} Seiten)` }), ...pages.map((x) => {
      const key = pageKey(s.id, x.id);
      return h('div', { class: 'recpage' }, h('p', { text: x.text }), h('div', { class: 'buttons' },
        recorder(keys.has(key) ? 'Neu aufnehmen' : 'Aufnehmen', (blob) => savePage(key, blob), redraw),
        keys.has(key) ? h('button', { class: 'secondary', text: 'Anhören', click: async () => {
          const blob = await loadPage(key);
          if (blob) playBlob(blob);
        } }) : null,
        keys.has(key) ? confirmButton('Löschen', () => void deletePage(key).then(redraw)) : null));
    })) as HTMLDetailsElement;
    details.addEventListener('toggle', () => {
      if (details.open) openStory = s.id;
      else if (openStory === s.id) openStory = '';
    });
    return details;
  });
  box.replaceChildren(
    h('h3', { text: 'Eigene Geschichte erzählen' }), title,
    recorder('Aufnahme starten', (blob) => saveOwn({ id: crypto.randomUUID?.() ?? String(Date.now()), title: title.value.trim() || 'Unsere Geschichte', animal: profile().animal, blob }), redraw),
    ...own.map((o) => h('div', { class: 'recpage' }, h('p', { text: o.title }), h('div', { class: 'buttons' },
      h('button', { class: 'secondary', text: 'Anhören', click: () => void playBlob(o.blob) }), confirmButton('Löschen', () => void deleteOwn(o.id).then(redraw))))),
    h('h3', { text: 'Geschichten aus der App einsprechen' }), ...stories);
}
