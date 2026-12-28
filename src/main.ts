import '@fontsource/baloo-2/latin-500.css';
import '@fontsource/baloo-2/latin-700.css';
import './styles.css';
import { suspendAudio, unlockAudio } from './core/audio';
import { watchKidMode } from './core/kidMode';
import { dayKey, isOver, PlayClock, rollDay } from './core/playTime';
import { hush } from './core/speech';
import { profile, save, state } from './core/store';
import { setParentScreen } from './screens/gate';
import { home } from './screens/home';
import { parents, welcome } from './screens/parents';
import { notifyTimeUp } from './screens/play';

unlockAudio();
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
rollDay(profile(), dayKey(new Date()));
let ticks = 0;
setInterval(() => {
  const p = profile();
  rollDay(p, dayKey(new Date()));
  const wasOver = isOver(p);
  const playing = !document.hidden && !document.querySelector('.parents, .goodbye, .gate, .cover-lock');
  clock.tick(p, performance.now(), playing);
  if (++ticks % 5 === 0) save();
  if (wasOver || !isOver(p)) return;
  save();
  if (document.querySelector('.play')) notifyTimeUp();
  else home(); // Übersicht: hier läuft nichts mehr, also gleich Schluss
}, 1000);

if (state.onboarded) home();
else welcome();
