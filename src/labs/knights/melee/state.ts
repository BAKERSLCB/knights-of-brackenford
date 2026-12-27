// src/labs/knights/melee/state.ts — whose side everyone is on, where yours stand, and on which seed. No DOM.
import { isKnightId, KNIGHT_IDS, KNIGHTS, type HouseId, type KnightId } from '../../../art/knights';
import { bestPlacing, muster, POSTS, TEAM, type Fighter, type Muster, type Placing, type Post } from '../../../knights/melee';
import { makeRecruit, type Order, type Recruit } from '../../../knights/people';
import type { Person } from '../folk';
import { makeRng } from '../../../utils/rng';
import { MELEE_LAB_HASH } from '../route';

export const HOUSE: Readonly<Record<'left' | 'right', HouseId>> = { left: 'lastlight-teal', right: 'dragon' };
/** Four of the eight are yours. The other four are not happy about it. */
export interface Bout { team: readonly KnightId[]; placing: Placing; seed: number; recruit?: Recruit }

const FIRST: readonly KnightId[] = ['torra', 'cael', 'pip', 'osric'];
const LETTER: Readonly<Record<Post, string>> = { front: 'f', flank: 's', banner: 'b' };

// The viewer can lend us one recruit in Pip's slot. The fight and art use the recruit's real id.
export const entrant = (slot: KnightId, recruit?: Recruit): Person => slot === 'pip' && recruit ? recruit : KNIGHTS[slot];
export const figuresFor = ({ recruit }: Bout): Record<string, Person> => Object.fromEntries(KNIGHT_IDS.map(slot => {
  const person = entrant(slot, recruit);
  return [person.id, person];
}));

export function fighter(slot: KnightId, side: 'left' | 'right', recruit?: Recruit): Fighter {
  const { id, name, order, stats } = entrant(slot, recruit);
  return { id, name, house: HOUSE[side], order: order as Order, stats };
}
export const rivalsOf = (team: readonly KnightId[]): KnightId[] => KNIGHT_IDS.filter((id) => !team.includes(id));
/** Somewhere sensible to stand them, to change or not. */
export const suggested = (team: readonly KnightId[], recruit?: Recruit): Placing => bestPlacing(team.map((id) => fighter(id, 'left', recruit)), { front: 2, flank: 1, banner: 1 });

/** Read `#meleelab?team=torra,cael,pip,osric&place=fbsf&seed=12`. Bad values are ignored. */
export function boutFromHash(hash: string, freshSeed: number): Bout {
  const q = new URLSearchParams(hash.split('?')[1] ?? ''), seed = q.get('seed') ?? '', roll = q.get('recruit') ?? '';
  const recruit = /^\d{1,10}$/.test(roll) && Number(roll) <= 0xffffffff ? makeRecruit(Number(roll)) : undefined;
  const asked = (q.get('team') ?? '').split(',').map(id => recruit && id === 'recruit' ? 'pip' : id).filter(isKnightId);
  const team = new Set(asked).size === TEAM && asked.length === TEAM ? asked : FIRST;
  const place = [...(q.get('place') ?? '')].map((c) => POSTS.find((p) => LETTER[p] === c)).filter((p): p is Post => p !== undefined);
  return { team, ...(recruit && { recruit }), placing: place.length === TEAM ? place : suggested(team, recruit), seed: /^\d{1,9}$/.test(seed) ? Number(seed) : freshSeed };
}
export function hashFor(b: Bout): string {
  const team = b.team.map(id => b.recruit && id === 'pip' ? 'recruit' : id);
  const guest = b.recruit ? `&recruit=${b.recruit.seed}` : '';
  return `${MELEE_LAB_HASH}?team=${team.join(',')}&place=${b.placing.map((p) => LETTER[p]).join('')}&seed=${b.seed}${guest}`;
}
/** The next seed along: a short number, easy to read out. */
export const nextSeed = (seed: number): number => makeRng(seed + 1).int(1, 99999);

export const musterFor = (b: Bout): Muster => muster(b.seed, b.team.map((id) => fighter(id, 'left', b.recruit)), rivalsOf(b.team).map((id) => fighter(id, 'right', b.recruit)));
