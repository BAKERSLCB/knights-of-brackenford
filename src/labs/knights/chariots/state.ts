// src/labs/knights/chariots/state.ts — which chariots race in the lab, and on which seed. No DOM.
import { CART_KINDS, PART_KINDS } from '../../../knights/armoury/content';
import { HORSE_KINDS, GROUNDS, ORDERS_GIVEN, plainBuild, runRace, turnout, WEAPON_KINDS, type Build, type Entrant, type Ground, type Race, type Step } from '../../../knights/chariots';
import type { Rig } from '../../../knights/chariots/screen';
import { makeRecruit } from '../../../knights/people';
import { branch } from '../../../knights/people/roll';
import { STYLE_IDS, type StyleId } from '../../../knights/rivals/styles';
import { KNIGHTS, type Badge, type HouseId, type KnightId } from '../../../art/knights';
import { makeRng } from '../../../utils/rng';
import { CHARIOT_LAB_HASH } from '../route';

export interface Meet { me: Build; them: Build | null; ground: Ground; seed: number }
const HOUSE: Readonly<Record<StyleId, readonly [name: string, house: HouseId, badge: Badge]>> = {
  soup: ['Marrowfat', 'lionheart', 'pie'], hedge: ['Grubb', 'rusty-hedge', 'leaf'], cows: ['Catchpole', 'emerald', 'claw'], noon: ['Lull', 'silverwind', 'snail'], bills: ['Strake', 'royal-guard', 'lion'], moon: ['Oddwick', 'shadow', 'star'], blunt: ['Blunt', 'dragon', 'boot'],
};
export const USUAL_ME: Build = plainBuild('racer', 'steady', 'ram', 'pole', 'inside');

/** `racer.fast.ram.pole.hunt`, and a number after any of the first four is its step: `war2.heavy1.hubs.axe.hunt`. */
export const buildCode = ({ cart, horses: [h], part, weapon, orders }: Build): string => [cart, h, part!, weapon!].map((x) => `${x.kind}${x.step || ''}`).concat(orders).join('.');
export function buildOf(code: string): Build | null {
  const [c = '', h = '', p = '', w = '', o = ''] = code.split('.'), read = <K extends string>(s: string, kinds: readonly K[]): { kind: K; step: Step } | null => { const m = /^([a-z]+)([012]?)$/.exec(s), kind = kinds.find((k) => k === m?.[1]); return kind ? { kind, step: Number(m![2] || 0) as Step } : null; };
  const cart = read(c, CART_KINDS), horse = read(h, HORSE_KINDS), part = read(p, PART_KINDS), weapon = read(w, WEAPON_KINDS), orders = ORDERS_GIVEN.find((x) => x === o);
  return cart && horse && part && weapon && orders ? { cart, horses: [horse, horse], part, weapon, orders } : null;
}
/** Read `#chariotlab?me=racer.fast.ram.pole.hunt&them=war.heavy.hubs.axe.hunt&ground=mud&seed=12`. Bad values are ignored. */
export function meetFromHash(hash: string, freshSeed: number): Meet {
  const q = new URLSearchParams(hash.split('?')[1] ?? ''), seed = q.get('seed') ?? '';
  return { me: buildOf(q.get('me') ?? '') ?? USUAL_ME, them: buildOf(q.get('them') ?? ''), ground: GROUNDS.find((g) => g === q.get('ground')) ?? 'firm', seed: /^\d{1,9}$/.test(seed) ? Number(seed) : freshSeed };
}
export const hashFor = (m: Meet): string => `${CHARIOT_LAB_HASH}?me=${buildCode(m.me)}${m.them ? `&them=${buildCode(m.them)}` : ''}${m.ground === 'firm' ? '' : `&ground=${m.ground}`}&seed=${m.seed}`;
/** The next seed along: a short number, easy to read out. */
export const nextSeed = (seed: number): number => makeRng(seed + 1).int(1, 99999);

/** You in the lab's colours, and three houses. The first of them brings `them`, if that was asked for. */
export function meetRace(m: Meet): { race: Race; rigs: Rig[] } {
  const rivals = branch(m.seed, 'lab field').shuffle(STYLE_IDS).slice(0, 3), crew = (id: KnightId) => ({ id, name: KNIGHTS[id].name, house: 'you', order: KNIGHTS[id].order as 'Squire', stats: KNIGHTS[id].stats });
  const rigs: Rig[] = [{ name: 'You', house: 'lastlight-teal', badge: 'goose', driver: KNIGHTS.pip, behind: KNIGHTS.bram, build: m.me }], entrants: Entrant[] = [{ id: 'you', driver: crew('pip'), behind: crew('bram'), build: m.me }];
  rivals.forEach((h, i) => {
    const [name, house, badge] = HOUSE[h], [driver, behind] = [0, 1].map((n) => ({ ...makeRecruit(m.seed * 10 + i * 2 + n, { tier: 'solid' }), id: `${h}-${n}` })) as [ReturnType<typeof makeRecruit>, ReturnType<typeof makeRecruit>], build = i === 0 && m.them ? m.them : turnout(m.seed, h, m.me);
    rigs.push({ name, house, badge, driver, behind, build }); entrants.push({ id: h, build, driver: { ...driver, house: h }, behind: { ...behind, house: h } });
  });
  return { race: runRace({ seed: m.seed, entrants, ground: m.ground }), rigs };
}
