import '@fontsource/baloo-2/latin-500.css';
import '@fontsource/baloo-2/latin-700.css';
import './styles.css';
import { suspendAudio, unlockAudio } from './core/audio';
import { watchKidMode } from './core/kidMode';
import { dayKey, PlayClock, rollDay } from './core/playTime';
import { hush } from './core/speech';
import { forgivingTaps } from './core/tap';
import { loadVoice } from './core/voice';
import { profile, save, state } from './core/store';
import { addTurnTime, shareLimit, whatNext } from './core/turns';
import { setParentScreen } from './screens/gate';
import { home } from './screens/home';
import { parents, welcome } from './screens/parents';
import { notifyTimeUp } from './screens/play';

unlockAudio();
forgivingTaps();
void loadVoice();
setParentScreen(parents);
watchKidMode(parents);

// Nichts, was ein Kind aus Versehen auslösen könnte.
for (const type of ['contextmenu', 'dragstart', 'gesturestart']) document.addEventListener(type, (e) => e.preventDefault());

document.addEventListener('visibilitychange', () => {
  suspendAudio(document.hidden);
  if (document.hidden) {
    hush();
    save();
  }
});

// Spielzeit zählen: nur sichtbar, nicht im Elternbereich und nicht auf dem Schlussbildschirm.
const clock = new PlayClock();
const newDay = () => state.profiles.forEach((p) => rollDay(p, dayKey(new Date())));
newDay();
shareLimit(state);
let ticks = 0;
setInterval(() => {
  newDay();
  const before = whatNext(state);
  const playing = !document.hidden && !document.querySelector('.parents, .goodbye, .handover, .gate, .cover-lock');
  addTurnTime(state.turns, clock.tick(profile(), performance.now(), playing));
  if (++ticks % 5 === 0) save();
  if (!playing || before !== 'weiter' || whatNext(state) === 'weiter') return;
  save();
  if (document.querySelector('.play')) notifyTimeUp();
  else home(); // Übersicht: hier läuft nichts mehr, also gleich Schluss oder Wechsel
}, 1000);

if (state.onboarded) home();
else welcome();
