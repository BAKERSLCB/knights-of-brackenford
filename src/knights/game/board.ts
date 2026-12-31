// src/knights/game/board.ts — the village's notice, in order: what you are halfway through, this week's stage, what is gone when the week
// ends, what is new, and then everything that would keep. The words on each row are the `notice` of the screen it opens.
import { ARMOURY_TUNING } from '../armoury';
import type { HouseId } from '../../art/knights';
import { turnOf } from '../house';
import { SHORT, STAGE_WORDS as SAY } from '../stages';
import { textOf, type Offer } from '../tourney';
import { mayBoast } from './boast';
import { canEnter, finishedIn, onThisWeek } from './competitions';
import { mayChoose } from './hosting';
import { tentsBy } from './onward';
import { OPENS } from './opening';
import { onTheRoad, roadStory } from './road';
import { placeName, unseenEnd } from './stages';
import { nextUp, stageNow } from './tour';
import { undone } from './undone';
import { SCREENS, type Game } from './systems';

/** Rows before the ones that would keep. What ends this week is never left out, however many there are. */
export const BOARD_ROWS = 4;
/** What is offered nearly every week, by screen, and the turns it was news. The first time it says anything new it has a row like anything else. */
const KEEPS: Readonly<Record<string, readonly number[]>> = {
  stage: [], armoury: [ARMOURY_TUNING.opens], hiring: [OPENS.hiring, OPENS.oaths], feast: [OPENS.feast], keep: [OPENS.rooms], hosting: [OPENS.hosting], grounds: [OPENS.hosting], delve: [OPENS.delve],
};
/** These have a card of their own in the week of a stage. */
const DAY: readonly string[] = ['stage', 'road'];

export interface Notice { screen: string; text: string; about?: string }
/** This week's stage, or whatever you are halfway through. `host` is null where it belongs to nobody. */
export interface Fixture extends Notice { note: string; host: HouseId | null; on: boolean }
export interface Board { fixture: Fixture | null; /** Competitions on this week that aren't part of a stage. */ offers: readonly Offer[]; rows: readonly Notice[]; /** What would keep, for behind one row. */ later: readonly Notice[] }

function fixtureNow(game: Game): Fixture | null {
  const stop = stageNow(game), { running } = game.competitions;
  if (running) { const { title } = textOf(running.offer), at = running.offer.stage && stop; return { screen: 'contest', text: title, note: at ? placeName(game, stop) : '', host: at ? stop.host : null, on: true }; }
  if (!stop) return null;
  const card = { text: placeName(game, stop), host: stop.host, on: false }, next = nextUp(game);
  if (onTheRoad(game)) return { ...card, screen: 'road', note: roadStory(game)!.title };
  if (!game.stages.trip) return { ...card, screen: 'stage', note: stop.events.flatMap((o) => (o.stage!.secret ? [] : [SHORT[o.competition] ?? textOf(o).title])).join(', ').replace(/^./, (a) => a.toUpperCase()) };
  return next ? { ...card, screen: 'stage', note: textOf(next).title } : unseenEnd(game) ? { ...card, screen: 'stage', note: SAY.page.done } : null;
}

export function boardNow(game: Game): Board {
  const turn = turnOf(game.house), fixture = fixtureNow(game), ends = new Set(undone(game).map((u) => u.screen));
  // Nor is somebody still down the hole, whatever week it is, and nothing else goes before them.
  if (game.delve.below) ends.add('delve');
  // The chalk goes away with the week, but there is no need to warn anyone for staying quiet.
  if (mayBoast(game)) ends.add('boast');
  const calls = SCREENS.flatMap((s): Notice[] => { const text = s.notice?.(game); return text && !(DAY.includes(s.id) && stageNow(game)) ? [{ screen: s.id, text }] : []; });
  // Choosing the week of your own stage is only for now, unlike being able to hold one. So is a week in tents, unlike one at home.
  const onlyNow = (screen: string): boolean => (screen === 'hosting' && mayChoose(game).length > 0) || (screen === 'stage' && tentsBy(game) !== null);
  const keeps = ({ screen }: Notice): boolean => !ends.has(screen) && !!KEEPS[screen] && !KEEPS[screen].includes(turn) && !onlyNow(screen);
  const offers = fixture?.on ? [] : onThisWeek(game).filter((o) => !o.stage && !finishedIn(game, o.id) && canEnter(game, o));
  const under = (c: Notice): number => Number(c.screen === 'delve'), last = calls.filter((c) => ends.has(c.screen)).sort((a, b) => under(b) - under(a)), fresh = calls.filter((c) => !ends.has(c.screen) && !keeps(c)), room = Math.max(0, BOARD_ROWS - (fixture ? 1 : 0) - offers.length - last.length);
  const later = [...fresh.slice(room), ...calls.filter(keeps)], rows = [...last, ...fresh.slice(0, room)];
  // One thing by itself takes no more room than the row it would be behind.
  return { fixture, offers, ...(later.length > 1 ? { rows, later } : { rows: [...rows, ...later], later: [] }) };
}
