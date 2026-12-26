// A lesson changes the value of one call, never the chance of guessing the opposing call.
import type { StatId } from '../../art/knights/roster';
import type { Effect } from '../../match/joust';
import { SCHOOL } from './content';
import { STUD } from './tuning';
import { TRACKS, type Page, type Track } from './types';

export type RiderStats = Readonly<Record<StatId, number>>;
export interface RideCard { horse: string; name: string; track: Track; edge: number }

/** All the parts in percentage points of the normal call advantage. Also useful for previewing a first lesson. */
export function fitFor(p: Page, track: Track, stats: RiderStats, knows: boolean) {
  const t = STUD.touch, marks = p.lessons.filter(l => l.track === track).length;
  const parts = { foundation: t.base, aptitude: t.aptitude * p.ability[track], gift: p.gift === track ? t.gift : 0,
    ground: p.ground === track ? t.ground : 0, skill: Math.floor(stats[SCHOOL[track].stat] / t.skillStep),
    bond: knows ? t.knows : 0, mastery: marks >= STUD.perTrack ? t.second : 0 };
  return { ...parts, edge: Math.min(t.max, Object.values(parts).reduce((sum,n) => sum + n,0)) };
}

export function rideWords({ name, track, edge }: RideCard): string {
  const benefit = track === 'pace' ? `${edge}% more advantage` : track === 'balance' ? `${edge}% less disadvantage` :
    `${edge/2}% more advantage or less disadvantage`;
  return `${name} · ${SCHOOL[track].cue} · ${benefit} on the call`;
}

export function isCard(c: unknown): c is RideCard {
  const r = c as Partial<RideCard> | null;
  return !!r && typeof r.horse === 'string' && !!r.horse && typeof r.name === 'string' && !!r.name &&
    !!r.track && TRACKS.includes(r.track) && typeof r.edge === 'number' && Number.isInteger(r.edge) && r.edge > 0 && r.edge <= STUD.touch.max;
}

/** asJouster uses the kit in the tent for this pass, including a change of horse. */
export function schoolEffects(cards?: readonly RideCard[], horse?: string): Effect[] {
  const card = horse && Array.isArray(cards) && cards.find((c: RideCard) => isCard(c) && c.horse === horse);
  if (!card) return [];
  const { name, track, edge }: RideCard = card, how = SCHOOL[track], extra = edge / (track === 'nerve' ? 200 : 100);
  return [{ id: `school-${track}`, name: `${name} · ${how.class}`, line: `${name} ${how.line}`,
    when: { calls: [how.call] }, rules: [{ kind: 'edge', ...(track !== 'balance' ? { won: 1 + extra } : {}), ...(track !== 'pace' ? { lost: 1 - extra } : {}) }] }];
}
