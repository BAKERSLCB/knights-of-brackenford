// src/knights/game/screens.ts — the screens that belong to the house itself. The village is always up, under all of them.
import { nameOffers } from '../house';
import { oathNotice, oathWaiting } from './oaths';
import { isOpen } from './opening';
import type { ScreenDef } from './system';
import type { Game } from './systems';

/** Names the knights have earned (src/knights/house/naming.ts). Open only while somebody has one waiting. */
const names: ScreenDef<Game> = { id: 'names', label: 'New names', when: (g) => nameOffers(g.house).length > 0, load: () => import('../ui/screens/names') };

export const HOUSE_SCREENS: readonly ScreenDef<Game>[] = [
  { id: 'knights', label: 'Your knights', when: (game) => isOpen(game, 'knights'), hello: 'knights', notice: oathNotice, waiting: oathWaiting, load: () => import('../ui/screens/knights') },
  names,
  { id: 'settings', label: 'Settings', load: () => import('../ui/screens/settings') },
];
