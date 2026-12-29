// src/knights/game/trouble.ts — raids and uprisings as one system: their share of the save and the week, and their pages. The rules are
// raids.ts and uprising.ts, and what they mean for everybody else is troubled.ts.
import { FAMILY_WORDS, isFamilyId } from '../families';
import { isHouseId } from '../../art/knights/palette';
import { isPlotId } from '../../art/knights/village/plots';
import { turnOf } from '../house';
import { LOOT_IDS, RAID_WORDS, UNREST, UNREST_WORDS, type TroubleState } from '../trouble';
import { hearOfRaid, newYear, toRebuild } from './raids';
import { raidComing } from './troubled';
import { atTheGate, brew, unrestNow } from './uprising';
import { firstProblem, isRecord, type System } from './system';
import type { Game } from './systems';

/** What the end of a week leaves behind. A raid can be looked back at for a week. */
function weekOver(start: Game, last: boolean): Game {
  const { raid, past } = start.trouble, old = raid && raid.turn < turnOf(start.house), kept = past.slice(-UNREST.keeps);
  const game = hearOfRaid(brew(old || kept.length < past.length ? { ...start, trouble: { ...start.trouble, raid: old ? null : raid, past: kept } } : start));
  return last ? newYear(game) : game;
}

const isTurn = (v: unknown): boolean => Number.isInteger(v) && (v as number) >= 0;
const isNumber = (v: unknown): boolean => Number.isInteger(v);
const isLoot = (v: unknown): boolean => LOOT_IDS.some((l) => l === v);
const sums = (v: Record<string, unknown>): boolean => ['crowns', 'renown', 'sacks'].every((k) => isNumber(v[k])) && typeof v.good === 'boolean' && (v.who === undefined || typeof v.who === 'string');
const isRaid = (v: unknown): boolean => v === null || (isRecord(v) && isTurn(v.turn) && isPlotId(v.plot) && (v.by === null || isHouseId(v.by)) && isTurn(v.size) && ['stand', 'hide'].includes(String(v.plan)) && typeof v.watch === 'boolean'
  && (v.done === undefined || (isRecord(v.done) && sums(v.done) && ['stand', 'hide', 'pay'].includes(String(v.done.how)) && isTurn(v.done.ours) && (v.done.loot === undefined || isLoot(v.done.loot)))));
const isUprising = (v: unknown): boolean => v === null || (isRecord(v) && isTurn(v.told) && isTurn(v.on) && isFamilyId(v.by) && (v.done === undefined || (isRecord(v.done) && sums(v.done) && ['giveIn', 'talk', 'shut', 'nobody'].includes(String(v.done.how)))));

export const trouble: System<Game, 'trouble'> = {
  id: 'trouble',
  fresh: (): TroubleState => ({ raid: null, paid: false, ruins: {}, anger: 0, uprising: null, barrel: 0, strike: 0, past: [] }),
  check: (v) => (isRecord(v) ? firstProblem([isRaid(v.raid) && typeof v.paid === 'boolean', 'the raiders make no sense'], [isRecord(v.ruins) && Object.entries(v.ruins).every(([id, r]) => isPlotId(id) && isRecord(r) && isTurn(r.turn) && isLoot(r.loot)), 'nobody knows what was burnt'],
    [['anger', 'barrel', 'strike'].every((k) => isTurn(v[k])) && isUprising(v.uprising), 'the pitchforks have been counted wrong'], [Array.isArray(v.past) && v.past.every((p) => isRecord(p) && isTurn(p.turn) && typeof p.good === 'boolean' && ['raid', 'uprising'].includes(String(p.what))), 'nobody remembers the raids']) : 'not an object'),
  steps: [{ id: 'trouble', when: 'season', run: (game, { lastOfSeason }) => weekOver(game, lastOfSeason) }],
  screens: [{
    id: 'raid', label: RAID_WORDS.title, load: () => import('../ui/screens/raid'),
    notice: (game) => {
      const raid = raidComing(game), [ruin] = toRebuild(game), turn = turnOf(game.house);
      return raid ? (raid.turn === turn ? RAID_WORDS.today : RAID_WORDS.notice)(FAMILY_WORDS.on(raid.plot)) : ruin && turn - game.trouble.ruins[ruin]!.turn < 2 ? RAID_WORDS.after(FAMILY_WORDS.on(ruin)) : null;
    },
  }, {
    id: 'uprising', label: UNREST_WORDS.gate, load: () => import('../ui/screens/uprising'), waiting: (game) => atTheGate(game) !== null,
    notice: (game) => { const { marches } = unrestNow(game); return marches === null ? null : UNREST_WORDS.notice(marches); },
  }],
};
