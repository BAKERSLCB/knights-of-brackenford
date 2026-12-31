// src/knights/game/menu.ts — the menu down the side of the house game: every place there is, always in the same order. Nothing in it
// comes or goes. What isn't there yet says when it will be, and what is empty says so (docs/knights/house-game.md, "The menu").
import { ARMOURY_TUNING } from '../armoury';
import { seasonAt, turnOf, weekAt } from '../house';
import { LODGERS } from '../lodgers';
import { ONWARD_WORDS } from '../stages';
import { TROPHY_NUMBERS } from '../trophies';
import { camped } from './onward';
import { OPENS } from './opening';
import { hasSaid } from './steward';
import { SCREENS, type Game } from './systems';

export type GroupId = 'season' | 'knights' | 'keep' | 'post';
interface Place {
  /** The screen it opens. */
  screen: string;
  /** The first turn it is sure to be there. */
  opens?: number;
  /** What to say while there is nothing in it. */
  none?: string;
}
interface Group {
  id: GroupId;
  label: string;
  places: readonly Place[];
  /** Screens you only get to from another page. The group stays lit while one is up. */
  steps: readonly string[];
}

/** A new screen goes in one of these, as a place or as a step. A test looks for any that were left out. */
export const MENU: readonly Group[] = [
  { id: 'season', label: 'Season', steps: ['entry', 'contest', 'road', 'camp', 'stranger', 'longTable', 'boast'], places: [
    { screen: 'stage', opens: OPENS.knights }, { screen: 'calendar', opens: OPENS.calendar }, { screen: 'quests', opens: OPENS.quests }, { screen: 'rivals', none: 'None met yet' }, { screen: 'trophies', opens: TROPHY_NUMBERS.opens }, { screen: 'delve', opens: OPENS.delve },
  ] },
  { id: 'knights', label: 'Knights', steps: ['contract', 'hall'], places: [
    { screen: 'knights', opens: OPENS.knights }, { screen: 'pages', opens: OPENS.pages }, { screen: 'armoury', opens: ARMOURY_TUNING.opens }, { screen: 'hiring', opens: OPENS.hiring }, { screen: 'infirmary', none: 'Nobody hurt' }, { screen: 'names', none: 'None yet' },
  ] },
  { id: 'keep', label: 'Keep', steps: ['grounds', 'claims', 'seat', 'raid', 'uprising'], places: [
    // A quest can bring a lodger home sooner. The first to come by themselves does it as week `first` ends.
    { screen: 'land', opens: OPENS.court }, { screen: 'feast', opens: OPENS.feast }, { screen: 'hosting', opens: OPENS.hosting }, { screen: 'keep', opens: OPENS.rooms }, { screen: 'lodgers', opens: LODGERS.first + 1, none: 'Nobody staying' }, { screen: 'banner' },
  ] },
  { id: 'post', label: 'Post', steps: ['liege'], places: [
    { screen: 'letters', opens: OPENS.post }, { screen: 'court', opens: OPENS.court, none: 'Nobody waiting' }, { screen: 'crier', opens: OPENS.calendar, none: 'No paper yet' },
  ] },
];

/** Which group a screen belongs to, or null for the village and Settings. */
export const groupOf = (screen: string | null): GroupId | null => MENU.find((g) => g.steps.includes(screen!) || g.places.some((p) => p.screen === screen))?.id ?? null;

export interface MenuPlace {
  screen: string;
  label: string;
  /** Null when it can be opened. Otherwise why not: `short` is for the row, and `why` for when it is tapped anyway. */
  shut: { locked: boolean; short: string; why: string } | null;
  /** Something there wants an answer. */
  waiting: boolean;
  /** Nobody has looked at it yet. */
  fresh: boolean;
}
export type MenuNow = readonly { id: GroupId; label: string; places: readonly MenuPlace[] }[];

/** What waits until you are home again, while you are in tents. */
const AWAY: readonly string[] = ['hiring', 'keep', 'court', 'delve'];
function shut(game: Game, label: string, { screen, opens = 0, none = '' }: Place): MenuPlace['shut'] {
  const { house } = game, day = { turn: opens, short: house.short };
  if (turnOf(house) >= opens && camped(game) && AWAY.includes(screen)) return { locked: true, short: ONWARD_WORDS.shut.short, why: ONWARD_WORDS.shut.why(label) };
  if (turnOf(house) >= opens) return { locked: false, short: none, why: `${label}: ${none.charAt(0).toLowerCase()}${none.slice(1)}.` };
  const season = seasonAt(day), week = weekAt(day);
  return season === house.season ? { locked: true, short: `Week ${week}`, why: `${label}: not until week ${week}.` } : { locked: true, short: `Season ${season}`, why: `${label}: not until week ${week} of season ${season}.` };
}

/** The whole menu as it is this moment. */
export const menuNow = (game: Game): MenuNow => MENU.map(({ id, label, places }) => ({ id, label, places: places.map((p) => {
  const def = SCREENS.find((s) => s.id === p.screen)!, open = def.when?.(game) !== false;
  return {
    screen: p.screen, label: def.label, shut: open ? null : shut(game, def.label, p),
    waiting: open && (def.waiting ? def.waiting(game) : !!def.notice?.(game)), fresh: open && !!def.hello && !hasSaid(game, def.hello),
  };
}) }));
