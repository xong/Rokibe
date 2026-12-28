import { acc, cap, nom } from '../art/things';
import type { Page, Story } from './types';

const fixed = (pages: Page[]) => () => pages;

const flight: Story = {
  id: 'erster-flug', title: 'Kibi lernt fliegen', cover: 'kibi', pack: 'basis',
  pages: fixed([
    { id: '1', bg: 'fluss', text: 'Am Fluss wohnt Kibi, der kleine Eisvogel. Seine Federn sind so blau wie das Wasser.', props: [
      { art: 'kibi', x: 50, y: 52, size: 46, says: 'Hallo, ich bin Kibi!', anim: 'hop' }, { art: 'schmetterling', x: 22, y: 34, size: 14, anim: 'float', says: 'Flatter, flatter!' }] },
    { id: '2', bg: 'fluss', text: 'Heute will Kibi zum ersten Mal ganz weit fliegen. Aber sein Bauch kribbelt ein bisschen.', props: [
      { art: 'kibi', x: 36, y: 54, size: 42, says: 'Uiuiui, das kribbelt!' }, { art: 'frosch', x: 74, y: 78, size: 22, says: 'Quaaak! Du schaffst das!', anim: 'hop' }] },
    { id: '3', bg: 'fluss', text: 'Der Frosch sagt: Ich konnte früher auch nicht hüpfen. Ich habe es einfach immer wieder versucht.', props: [
      { art: 'frosch', x: 60, y: 66, size: 38, says: 'Hüpf, hüpf!', anim: 'hop' }, { art: 'kibi', x: 24, y: 58, size: 32 }] },
    { id: '4', bg: 'wiese', text: 'Kibi breitet die Flügel aus. Eins, zwei, drei! Plumps, da sitzt er im weichen Gras.', props: [
      { art: 'kibi', x: 48, y: 72, size: 36, says: 'Hihi, das hat gekitzelt!' }, { art: 'gras', x: 30, y: 84, size: 22 }, { art: 'gras', x: 68, y: 84, size: 22 }, { art: 'schnecke', x: 84, y: 82, size: 18, says: 'Langsam geht es auch!' }] },
    { id: '5', bg: 'wiese', text: 'Kibi lacht und versucht es noch einmal. Der Wind hilft mit. Hui!', props: [
      { art: 'kibi', x: 52, y: 40, size: 38, says: 'Ich fliege!', anim: 'float' }, { art: 'wolke', x: 20, y: 26, size: 24, says: 'Huiii!' }, { art: 'biene', x: 80, y: 60, size: 16, says: 'Summ summ, bravo!', anim: 'float' }] },
    { id: '6', bg: 'fluss', text: 'Kibi fliegt über den ganzen Fluss! Alle Tiere winken ihm zu. Mutig sein heißt: es trotzdem versuchen.', props: [
      { art: 'kibi', x: 50, y: 30, size: 34, says: 'Juhu!', anim: 'float' }, { art: 'ente', x: 24, y: 78, size: 22, says: 'Quak quak!' }, { art: 'frosch', x: 50, y: 82, size: 20, says: 'Quaaak!' }, { art: 'hase', x: 76, y: 66, size: 24, says: 'Toll gemacht!', anim: 'hop' }] },
  ]),
};

const wakeBear: Story = {
  id: 'weck-den-baeren', title: 'Weck den Bären!', cover: 'baer', pack: 'basis',
  pages: fixed([
    { id: '1', bg: 'wald', text: 'Der Frühling ist da! Aber der Bär schläft noch. Klopf dreimal an seine Tür!', props: [
      { art: 'tuer', x: 50, y: 60, size: 50 }, { art: 'busch', x: 18, y: 72, size: 30 }, { art: 'busch', x: 84, y: 74, size: 28 }], task: { prop: 0, times: 3, sound: 'knock', effect: 'shake' } },
    { id: '2', bg: 'hoehle', text: 'Schhh, da liegt er und schnarcht. Kitzel den Bären am Bauch!', props: [
      { art: 'baer', x: 50, y: 64, size: 56, anim: 'sleep' }, { art: 'kissen', x: 22, y: 82, size: 24 }], task: { prop: 0, times: 4, sound: 'tap', effect: 'shake' } },
    { id: '3', bg: 'wald', text: 'Der Bär kommt heraus und gähnt. Oh, eine Wolke ist vor der Sonne. Tippe auf die Wolke und puste sie weg!', props: [
      { art: 'sonne', x: 72, y: 26, size: 34 }, { art: 'wolke', x: 70, y: 28, size: 50, anim: 'float' }, { art: 'baer', x: 32, y: 66, size: 48, says: 'Uaaah!' }], task: { prop: 1, times: 3, sound: 'wind', effect: 'away' } },
    { id: '4', bg: 'wiese', text: 'Jetzt hat der Bär Hunger. Gib ihm den Honig!', props: [
      { art: 'baer', x: 36, y: 62, size: 54, says: 'Brumm, brumm!' }, { art: 'honig', x: 74, y: 74, size: 28 }], task: { prop: 1, times: 1, sound: 'pop', effect: 'away' } },
    { id: '5', bg: 'wiese', text: 'Mmh, lecker! Der Bär ist wach und satt. Er tanzt vor Freude. Danke fürs Helfen!', props: [
      { art: 'baer', x: 50, y: 58, size: 56, says: 'Brumm! Danke!', anim: 'hop' }, { art: 'blume', x: 18, y: 80, size: 24, says: 'Hallo Frühling!' }, { art: 'biene', x: 80, y: 40, size: 18, anim: 'float', says: 'Summ summ!' }] },
  ]),
};

const outing: Story = {
  id: 'wald-oder-see', title: 'Wald oder Fluss?', cover: 'rucksack', pack: 'geschichten',
  pages: fixed([
    { id: 'start', bg: 'wiese', text: 'Kibi packt seinen Rucksack. Heute machen wir einen Ausflug! Wohin wollen wir?', props: [
      { art: 'kibi', x: 40, y: 56, size: 44, says: 'Such dir etwas aus!' }, { art: 'rucksack', x: 70, y: 74, size: 28 }],
      choices: [{ art: 'baum', label: 'Wald', to: 'wald' }, { art: 'boot', label: 'Fluss', to: 'fluss' }] },
    { id: 'wald', bg: 'wald', text: 'Im Wald ist es schattig und still. Da raschelt etwas! Wen wollen wir besuchen?', props: [
      { art: 'kibi', x: 30, y: 58, size: 38 }, { art: 'busch', x: 70, y: 72, size: 36, anim: 'sway', says: 'Raschel, raschel!' }],
      choices: [{ art: 'igel', label: 'Igel', to: 'igel' }, { art: 'eule', label: 'Eule', to: 'eule' }] },
    { id: 'igel', bg: 'wald', text: 'Der Igel sammelt Blätter für sein Bett. Wir helfen ihm. Zum Dank zeigt er uns den schönsten Pilz im Wald.', props: [
      { art: 'igel', x: 36, y: 70, size: 40, says: 'Danke schön!', anim: 'hop' }, { art: 'blatt', x: 62, y: 80, size: 18, says: 'Raschel!' }, { art: 'pilz', x: 80, y: 74, size: 28, says: 'Nur anschauen, nicht essen!' }], to: 'heim' },
    { id: 'eule', bg: 'wald', text: 'Die Eule blinzelt müde. Sie schläft am Tag und ist nachts wach. Leise winken wir ihr zu.', props: [
      { art: 'eule', x: 50, y: 48, size: 46, says: 'Schuhuu!' }, { art: 'kibi', x: 20, y: 68, size: 30, says: 'Pssst!' }], to: 'heim' },
    { id: 'fluss', bg: 'fluss', text: 'Am Fluss glitzert das Wasser. Was machen wir hier?', props: [
      { art: 'kibi', x: 34, y: 54, size: 40, says: 'Hier bin ich zu Hause!' }, { art: 'fisch', x: 74, y: 82, size: 18, anim: 'float', says: 'Blubb!' }],
      choices: [{ art: 'boot', label: 'Boot fahren', to: 'boot' }, { art: 'ente', label: 'Enten treffen', to: 'enten' }] },
    { id: 'boot', bg: 'fluss', text: 'Wir segeln mit dem Boot über das Wasser. Der Wind bläst, und die Fische schwimmen neben uns her.', props: [
      { art: 'boot', x: 52, y: 64, size: 52, anim: 'sway', says: 'Ahoi!' }, { art: 'fisch', x: 20, y: 84, size: 16, anim: 'float', says: 'Blubb blubb!' }, { art: 'fisch', x: 84, y: 86, size: 14, anim: 'float', says: 'Blubb!' }], to: 'heim' },
    { id: 'enten', bg: 'fluss', text: 'Die Entenmama schwimmt mit ihren Küken vorbei. Eins, zwei, drei kleine Entchen!', props: [
      { art: 'ente', x: 28, y: 66, size: 38, says: 'Quak quak!' }, { art: 'ente', x: 54, y: 76, size: 20, says: 'Piep!', anim: 'hop' }, { art: 'ente', x: 69, y: 78, size: 20, says: 'Piep piep!', anim: 'hop' }, { art: 'ente', x: 84, y: 80, size: 20, says: 'Piep!', anim: 'hop' }], to: 'heim' },
    { id: 'heim', bg: 'wiese', text: 'Das war ein schöner Ausflug! Müde und froh gehen wir nach Hause. Beim nächsten Mal suchen wir einen anderen Weg aus.', props: [
      { art: 'kibi', x: 46, y: 56, size: 42, says: 'Das war schön!' }, { art: 'haus', x: 80, y: 56, size: 40 }], to: 'ende' },
  ]),
};

const goodNight: Story = {
  id: 'gute-nacht', title: 'Gute Nacht am Fluss', cover: 'mond', pack: 'basis', bedtime: true,
  pages: fixed([
    { id: '1', bg: 'nacht', text: 'Die Sonne ist untergegangen. Am Fluss wird es ganz still.', props: [{ art: 'kibi', x: 48, y: 58, size: 38 }] },
    { id: '2', bg: 'nacht', text: 'Der Frosch sitzt auf seinem Blatt und gähnt. Gute Nacht, kleiner Frosch.', props: [{ art: 'frosch', x: 48, y: 70, size: 38, anim: 'sleep' }] },
    { id: '3', bg: 'nacht', text: 'Die Entchen kuscheln sich unter Mamas Flügel. Dort ist es warm und weich. Gute Nacht, ihr Entchen.', props: [
      { art: 'ente', x: 46, y: 66, size: 40, anim: 'sleep' }, { art: 'ente', x: 68, y: 80, size: 18, anim: 'sleep' }, { art: 'ente', x: 24, y: 80, size: 18, anim: 'sleep' }] },
    { id: '4', bg: 'nacht', text: 'Der Igel rollt sich in seinem Blätterbett zusammen. Er atmet ein, und er atmet aus. Gute Nacht, kleiner Igel.', props: [
      { art: 'igel', x: 50, y: 70, size: 36, anim: 'sleep' }, { art: 'blatt', x: 30, y: 84, size: 16 }, { art: 'blatt', x: 70, y: 86, size: 16 }] },
    { id: '5', bg: 'nacht', text: 'Der Mond scheint leise auf das Wasser. Er passt auf alle auf.', props: [{ art: 'stern', x: 30, y: 24, size: 12, anim: 'float' }, { art: 'stern', x: 54, y: 34, size: 9, anim: 'float' }] },
    { id: '6', bg: 'nacht', text: 'Kibi macht die Augen zu. Und du machst deine Augen auch zu. Schlaf gut. Gute Nacht.', props: [{ art: 'kibi-schlaeft', x: 48, y: 60, size: 40, anim: 'sleep' }] },
  ]),
};

const personal: Story = {
  id: 'dein-abenteuer', title: 'Dein Abenteuer', cover: 'stern', pack: 'geschichten', personal: true,
  pages(p) {
    // Der Name steht immer als eigener Satz, damit Kibi ihn einzeln sprechen kann.
    const name = `${p.name || 'Mika'}!`;
    const a = p.animal;
    return [
      { id: '1', bg: 'zimmer', text: `Es war einmal ein Kind, das hieß: ${name} Eines Morgens klopfte es ans Fenster. Draußen saß Kibi!`, props: [
        { art: 'kibi', x: 72, y: 34, size: 28, says: `Guten Morgen! ${name}`, anim: 'hop' }, { art: 'teddy', x: 28, y: 74, size: 28, says: 'Kuschel, kuschel!' }] },
      { id: '2', bg: 'wiese', text: `${name} Komm schnell, rief Kibi. Ich habe eine Überraschung für dich! Auf der Wiese wartete ${nom(a)}.`, props: [
        { art: a, x: 60, y: 62, size: 48, says: `Hallo! ${name}`, anim: 'hop' }, { art: 'kibi', x: 24, y: 52, size: 32, says: 'Überraschung!' }] },
      { id: '3', bg: 'wald', text: `${cap(nom(a))} hatte etwas verloren: einen goldenen Stern. Alle suchten überall. Findest du ihn auch? Tippe auf den Stern!`, props: [
        { art: 'stern', x: 74, y: 74, size: 18, anim: 'sway' }, { art: 'busch', x: 40, y: 74, size: 32 }, { art: a, x: 18, y: 66, size: 34, says: 'Wo ist er nur?' }], task: { prop: 0, times: 1, sound: 'pop', effect: 'hop' } },
      { id: '4', bg: 'nacht', text: `Zusammen brachten sie den Stern zurück an den Himmel. Dort leuchtet er jetzt, extra für dich! ${name}`, props: [
        { art: 'stern', x: 40, y: 24, size: 24, anim: 'float', says: 'Blink, blink!' }, { art: a, x: 40, y: 72, size: 36 }, { art: 'kibi', x: 66, y: 68, size: 30 }] },
      { id: '5', bg: 'zimmer', text: `Danke! ${name} Du bist ein richtig guter Freund, sagten alle. Und wenn du aus dem Fenster schaust, winkt der Stern zurück.`, props: [
        { art: 'herz', x: 50, y: 30, size: 22, anim: 'float' }, { art: a, x: 32, y: 66, size: 40, says: `Danke! ${name}`, anim: 'hop' }, { art: 'kibi', x: 68, y: 66, size: 34, says: 'Bis bald!' }] },
    ];
  },
};

const kita: Story = {
  id: 'kita', title: 'Der erste Kita-Tag', cover: 'rucksack', pack: 'geschichten',
  pages: fixed([
    { id: '1', bg: 'zimmer', text: 'Heute geht der kleine Hase zum ersten Mal in die Kita. Sein Rucksack ist gepackt, und der Teddy darf mit.', props: [
      { art: 'hase', x: 40, y: 60, size: 48, says: 'Ich bin schon groß!' }, { art: 'rucksack', x: 68, y: 74, size: 26 }, { art: 'teddy', x: 84, y: 76, size: 22, says: 'Ich komme mit!' }] },
    { id: '2', bg: 'zimmer', text: 'Mama gibt ihm einen Kuss. Der Hase ist traurig, dass sie geht. Traurig sein ist in Ordnung. Mama kommt nachher wieder.', props: [
      { art: 'hase', x: 34, y: 54, size: 56, says: 'Bis später, mein Schatz!' }, { art: 'hase', x: 62, y: 70, size: 34, says: 'Bis später, Mama!' }] },
    { id: '3', bg: 'zimmer', text: 'Da kommt der Fuchs mit Bauklötzen. Magst du mitspielen?, fragt er. Zusammen bauen sie einen hohen Turm.', props: [
      { art: 'fuchs', x: 26, y: 64, size: 42, says: 'Komm, wir bauen!' }, { art: 'klotz', x: 52, y: 82, size: 17 }, { art: 'klotz', x: 52, y: 66, size: 17 }, { art: 'klotz', x: 52, y: 50, size: 17, says: 'Hoppla!' }, { art: 'hase', x: 78, y: 68, size: 38, anim: 'hop' }] },
    { id: '4', bg: 'zimmer', text: 'Und schon ist Mama wieder da! Der Hase erzählt ihr alles. Morgen will er wieder in die Kita.', props: [
      { art: 'hase', x: 36, y: 54, size: 56, says: 'Da bin ich wieder!' }, { art: 'hase', x: 64, y: 68, size: 36, says: 'Mama!', anim: 'hop' }] },
  ]),
};

const dentist: Story = {
  id: 'zahnarzt', title: 'Beim Zahnarzt', cover: 'zahn', pack: 'geschichten',
  pages: fixed([
    { id: '1', bg: 'praxis', text: 'Der kleine Bär geht heute zum Zahnarzt. Er hat ein bisschen Herzklopfen. Papa hält seine Tatze.', props: [
      { art: 'baer', x: 34, y: 54, size: 56, says: 'Ich bin bei dir.' }, { art: 'baer', x: 62, y: 70, size: 34, says: 'Hmm, wie wird das wohl?' }] },
    { id: '2', bg: 'praxis', text: 'Die Zahnärztin ist eine freundliche Eule. Sie sagt: Mach den Mund ganz weit auf, wie ein Löwe!', props: [
      { art: 'eule', x: 30, y: 56, size: 48, says: 'Aaaah!' }, { art: 'baer', x: 68, y: 64, size: 44, says: 'Aaaaah!' }] },
    { id: '3', bg: 'praxis', text: 'Sie zählt die Zähne mit einem kleinen Spiegel. Das kitzelt nur. Alle Zähne sind da und glänzen!', props: [
      { art: 'zahn', x: 30, y: 62, size: 26, anim: 'hop', says: 'Eins!' }, { art: 'zahn', x: 50, y: 58, size: 26, anim: 'hop', says: 'Zwei!' }, { art: 'zahn', x: 70, y: 62, size: 26, anim: 'hop', says: 'Drei!' }] },
    { id: '4', bg: 'praxis', text: 'Fertig! Der kleine Bär ist stolz. Abends putzt er seine Zähne besonders gründlich.', props: [
      { art: 'baer', x: 42, y: 60, size: 48, says: 'Das war gar nicht schlimm!', anim: 'hop' }, { art: 'buerste', x: 74, y: 66, size: 26, says: 'Schrubb, schrubb!' }] },
  ]),
};

const sharing: Story = {
  id: 'streit', title: 'Der rote Ball', cover: 'ball', pack: 'geschichten',
  pages: fixed([
    { id: '1', bg: 'wiese', text: 'Die Katze und der Hund finden einen roten Ball. Meiner!, ruft die Katze. Nein, meiner!, ruft der Hund.', props: [
      { art: 'katze', x: 24, y: 64, size: 42, says: 'Meiner!' }, { art: 'ball', x: 50, y: 78, size: 20, says: 'Boing!' }, { art: 'hund', x: 76, y: 64, size: 42, says: 'Nein, meiner!' }] },
    { id: '2', bg: 'wiese', text: 'Beide sind wütend. Der Hund stampft mit der Pfote auf. Die Katze fängt an zu weinen.', props: [
      { art: 'katze', x: 24, y: 66, size: 42, says: 'Ich bin traurig.' }, { art: 'hund', x: 76, y: 66, size: 42, says: 'Ich bin wütend!', anim: 'sway' }] },
    { id: '3', bg: 'wiese', text: 'Kibi setzt sich dazu. Atmet einmal tief durch, sagt er. Was könntet ihr zusammen mit dem Ball machen?', props: [
      { art: 'kibi', x: 50, y: 46, size: 36, says: 'Einatmen. Und ausatmen.' }, { art: 'katze', x: 20, y: 70, size: 36 }, { art: 'hund', x: 80, y: 70, size: 36 }],
      choices: [{ art: 'ball', label: 'Hin und her rollen', to: '4a' }, { art: 'mond', label: 'Abwechseln', to: '4b' }] },
    { id: '4a', bg: 'wiese', text: 'Die Katze rollt den Ball zum Hund, und der Hund rollt ihn zurück. Zu zweit macht es viel mehr Spaß!', props: [
      { art: 'katze', x: 20, y: 66, size: 42, says: 'Fang!' }, { art: 'ball', x: 50, y: 78, size: 20, anim: 'sway', says: 'Roll, roll!' }, { art: 'hund', x: 80, y: 66, size: 42, says: 'Zurück zu dir!', anim: 'hop' }], to: '5' },
    { id: '4b', bg: 'wiese', text: 'Erst darf die Katze spielen, dann der Hund. Warten ist manchmal schwer, aber es klappt!', props: [
      { art: 'katze', x: 34, y: 62, size: 44, says: 'Jetzt bist du dran!', anim: 'hop' }, { art: 'ball', x: 56, y: 78, size: 20 }, { art: 'hund', x: 80, y: 66, size: 38, says: 'Danke!' }], to: '5' },
    { id: '5', bg: 'wiese', text: 'Am Ende sind sie wieder Freunde. Entschuldigung, sagt der Hund. Entschuldigung, sagt die Katze.', props: [
      { art: 'katze', x: 38, y: 62, size: 46, says: 'Freunde!' }, { art: 'hund', x: 63, y: 62, size: 46, says: 'Freunde!' }, { art: 'herz', x: 50, y: 24, size: 18, anim: 'float' }] },
  ]),
};

const potty: Story = {
  id: 'toepfchen', title: 'Das Töpfchen', cover: 'toepfchen', pack: 'geschichten',
  pages: fixed([
    { id: '1', bg: 'zimmer', text: 'Im Zimmer steht etwas Neues. Ist das ein Hut?, fragt das kleine Schwein.', props: [
      { art: 'schwein', x: 34, y: 60, size: 48, says: 'Was ist denn das?' }, { art: 'toepfchen', x: 70, y: 76, size: 28, says: 'Ich bin kein Hut!' }] },
    { id: '2', bg: 'zimmer', text: 'Nein, sagt Papa. Das ist ein Töpfchen! Da kannst du Pipi und Kacka hineinmachen.', props: [
      { art: 'schwein', x: 30, y: 52, size: 58, says: 'Probier es mal aus!' }, { art: 'schwein', x: 58, y: 70, size: 34 }, { art: 'toepfchen', x: 80, y: 78, size: 26 }] },
    { id: '3', bg: 'zimmer', text: 'Das kleine Schwein setzt sich hin und wartet. Es kommt nichts. Macht nichts, sagt Papa. Wir versuchen es morgen wieder.', props: [
      { art: 'toepfchen', x: 48, y: 80, size: 34 }, { art: 'schwein', x: 48, y: 56, size: 42, says: 'Hmm, hmm, hmm.' }, { art: 'buch', x: 76, y: 80, size: 18 }] },
    { id: '4', bg: 'zimmer', text: 'Am nächsten Tag macht es plötzlich: Pling, pling! Geschafft! Danach waschen sich alle die Hände.', props: [
      { art: 'schwein', x: 44, y: 58, size: 48, says: 'Ich hab es geschafft!', anim: 'hop' }, { art: 'toepfchen', x: 74, y: 78, size: 28, says: 'Pling, pling!' }] },
  ]),
};

export const STORIES: Story[] = [flight, wakeBear, outing, goodNight, personal, kita, dentist, sharing, potty];

/** Tiere, die Eltern als Lieblingstier wählen können. */
export const FAVOURITES = ['hase', 'hund', 'katze', 'baer', 'fuchs', 'esel', 'kuh', 'schaf', 'schwein', 'ente', 'maus', 'frosch', 'igel', 'eule'];
export const favouriteLabel = (id: string): string => acc(id).split(' ').slice(1).join(' ');
