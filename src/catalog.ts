import type { Activity, Category } from './core/activity';
import { isUnlocked } from './core/packs';
import { levelOf, type Profile } from './core/store';
import { album, seasons } from './extras/places';
import { musicActivities } from './extras/music';
import { arcadeGames } from './games/arcade';
import { bakeryGames } from './games/bakery';
import { jobGames } from './games/jobs';
import { dragGames } from './games/drag';
import { coloring, painting } from './games/paint';
import { pianoGames, pianoMusic } from './games/piano';
import { simpleGames } from './games/simple';
import { thinkGames } from './games/think';
import { storyActivities } from './stories/engine';

export const ACTIVITIES: Activity[] = [...simpleGames, ...dragGames, coloring, painting, ...arcadeGames, ...thinkGames, ...bakeryGames, ...jobGames, ...pianoGames, ...storyActivities, ...musicActivities, ...pianoMusic];
export { album, seasons };

/** Was dieses Kind sieht: passend zum Alter und freigeschaltet. */
export const visibleActivities = (category: Category, p: Profile): Activity[] =>
  ACTIVITIES.filter((a) => a.category === category && isUnlocked(a.pack) && (p.showAll || (a.minLevel ?? 1) <= levelOf(p.age)));
