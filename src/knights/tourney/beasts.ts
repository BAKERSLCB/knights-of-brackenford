// src/knights/tourney/beasts.ts — the beast pen as an event of the tour: what is behind the gate, who goes in, and what it did to them.
// One knight from each house, each alone with the same beast. The fight is src/knights/beasts/.
import { BEASTS_TUNING, beastFor, HELPS, huntDay, STANCES, theirPlan, type Beast, type BeastPlan, type HuntPlace, type Hunter } from '../beasts';
import { OLD_FOOT } from '../pairs/foot';
import type { Competition, Entrant, Offer } from './types';

/** What yours is told: how to fight, and the one thing they take to help. */
export const BEAST_CALLS = STANCES.flatMap((s) => HELPS.map((h) => `${s}.${h}` as const));
export type BeastCall = (typeof BEAST_CALLS)[number];
export const beastCall = ({ stance, help }: BeastPlan): BeastCall => `${stance}.${help}`;
export function planOf(call: BeastCall): BeastPlan { const [stance, help] = call.split('.') as [BeastPlan['stance'], BeastPlan['help']]; return { stance, help }; }

/** How good a beast is by now. */
export const fierceIn = (season: number): number => { const { from, each, most } = BEASTS_TUNING.fierce; return Math.min(most, from + each * Math.max(0, season - 2)); };
/** What is behind the gate at this one. Everybody knows, from the day the calendar is out. */
export function beastAt({ beast, seed, season }: Pick<Offer, 'beast' | 'seed' | 'season'>): Beast {
  const animal = beast ?? beastFor(seed, 0);
  return { ...animal, fierce: fierceIn(season) + (animal.gerald ? BEASTS_TUNING.gerald.fiercer : 0) };
}
export const hunterOf = ({ id, name, house, stats, foot = OLD_FOOT }: Pick<Entrant, 'id' | 'name' | 'house' | 'stats' | 'foot'>): Hunter => ({ id, name, house, stats, ...foot });

/** The day before anybody goes in, or after everybody has. There is one call in it. */
export interface PenDay {
  seed: number; beast: Beast; hunters: readonly Hunter[];
  /** Yours, if one of them is. */
  me: string | null;
  call: BeastCall | null;
  places: readonly HuntPlace[] | null;
}
export function penDay(seed: number, { offer, entrants, mine }: Competition): PenDay {
  return { seed, beast: beastAt(offer), hunters: entrants.map(hunterOf), me: entrants.find((e) => mine.includes(e.id))?.id ?? null, call: null, places: null };
}
/** Yours is told, and the other seven decide for themselves. So does yours, with nobody to tell them. */
export function openGate(d: PenDay, call?: BeastCall): PenDay {
  const { seed, beast, hunters, me } = d, plans = new Map(hunters.map((who) => [who.id, who.id === me && call ? planOf(call) : theirPlan(seed, beast, who)]));
  return { ...d, call: me ? beastCall(plans.get(me)!) : BEAST_CALLS[0]!, places: huntDay(seed, beast, hunters.map((who) => ({ who, plan: plans.get(who.id)! }))) };
}

/** Whoever was mauled has their weapon trodden on, and a bad bite dents good armour. The same as for a fight on foot. */
export const penToll = (day: PenDay | null): { trodden: string[]; dented: string[] } => {
  const places = day?.places ?? [];
  return { trodden: places.filter((p) => p.mauled).map((p) => p.id), dented: places.filter((p) => p.dented).map((p) => p.id) };
};
