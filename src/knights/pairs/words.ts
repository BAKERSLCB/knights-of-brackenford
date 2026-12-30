// src/knights/pairs/words.ts — what everything in a pairs fight is called, and which choice did what.
// Knights are they/them throughout. Hits are said straight: the joke is never that somebody got hurt.
import type { Feeling } from '../bonds';
import { SIDES } from '../../match/joust';
import { isSolo } from './solo';
import { PAIRS_DAY } from './tuning';
import type { Exchange, Fetch, IfDown, PairArmour, PairBlow, PairMan, PairsFight, PairWeapon, Side, Stance, WayToFight } from './types';

export interface Choice { name: string; about: string }

export const WEAPON_INFO: Readonly<Record<PairWeapon, Choice>> = {
  sword: { name: 'Sword and shield', about: 'The shield stops a good part of what comes in.' },
  axe: { name: 'Great axe', about: 'The hardest hits here. Slow, and tiring to swing.' },
  spear: { name: 'Spear', about: 'Strikes first, and best with two on one. A shield spoils it.' },
  mace: { name: 'Mace', about: 'Goes through armour as if it weren’t there.' },
};
export const ARMOUR_INFO: Readonly<Record<PairArmour, Choice>> = {
  light: { name: 'Padded coat', about: 'Hard to hit, and still fresh at the end. Stops nothing.' },
  mail: { name: 'Mail', about: 'Takes the edge off every hit.' },
  plate: { name: 'Plate', about: 'Turns light blows. Wears its owner out.' },
};
export const WAY_INFO: Readonly<Record<WayToFight, Choice>> = {
  both: { name: 'Two on one', about: 'Beats a pair fighting one each. Loses to back to back.' },
  each: { name: 'One each', about: 'Beats a pair standing back to back. Loses to two on one.' },
  backs: { name: 'Back to back', about: 'Beats two on one, and gets breath back. Loses to one each.' },
};
export const DOWN_INFO: Readonly<Record<IfDown, Choice>> = {
  fetch: { name: 'Go back for them', about: 'Drag them up, once, and get hit while you do it. Piety and friendship help.' },
  leave: { name: 'Leave them', about: 'Hit much harder alone. They may get kicked while they’re down.' },
  yield: { name: 'Throw it in', about: 'You lose, and nobody gets hurt any worse.' },
};
/** What there is to say about the same thing on the tour, where they all go home together afterwards. */
export const DOWN_AFTER: Readonly<Record<IfDown, string>> = {
  fetch: 'Whoever is dragged up is more loyal for it, and they may end up friends.', leave: 'If they’re kicked, they’ll be less loyal to you, and may stop speaking to the other one.', yield: 'You’re out. Nobody holds it against anybody.',
};
/** What it means that two of yours feel like this. */
export const PAIR_FEELING: Readonly<Record<Feeling, string>> = {
  friends: 'Friends. They hit a bit better, and are good at getting each other up.', rivals: 'Rivals. They hit a bit better, to show the other one.', notSpeaking: 'Not Speaking. They fight worse, and are bad at getting each other up.',
};
/** Every house but yours does this for fun. */
export const PRACTISED = `The other houses’ pairs practise together all year. They fight ${PAIRS_DAY.drilled} points better at everything.`;
/** One against one: how somebody fights. */
export const STANCE_INFO: Readonly<Record<Stance, Choice>> = {
  rush: { name: 'Go at them', about: 'Beats somebody wearing you down. Loses to somebody waiting for it.' },
  wait: { name: 'Wait and hit back', about: 'Beats somebody rushing in. Loses to somebody patient.' },
  wear: { name: 'Wear them down', about: 'Beats somebody waiting. Loses to somebody rushing in.' },
};
/** The same weapons with nobody to help you use them. */
export const SOLO_WEAPON_INFO: Readonly<Record<PairWeapon, Choice>> = {
  ...WEAPON_INFO,
  axe: { name: 'Great axe', about: 'The hardest hits here. Tiring to swing.' },
  spear: { name: 'Spear', about: 'Strikes first and keeps them away. A shield spoils it.' },
  mace: { name: 'Mace', about: 'Goes through armour as if it weren’t there. Tiring to swing.' },
};
/** What to do when it's going badly. */
export const NEARLY_INFO: Readonly<Record<'on' | 'yield', Choice>> = {
  on: { name: 'Fight to the end', about: 'They might still win it. They might be carried off.' },
  yield: { name: 'Yield', about: 'They stop when they are nearly done. You lose, and nobody is carried off.' },
};
/** What is known about how a lord or lady's people fight. */
export const HABIT_SAYS: Readonly<Record<Stance, (lord: string) => string>> = {
  rush: (lord) => `${lord} teaches one thing, which is running at people. They mostly do it.`,
  wait: (lord) => `${lord}’s people mostly wait for you to miss. They’re told it’s manners.`,
  wear: (lord) => `${lord}’s people mostly keep going until you can’t.`,
};
/** The same for a pair. */
export const WAY_SAYS: Readonly<Record<WayToFight, (lord: string) => string>> = {
  both: (lord) => `${lord}’s pairs mostly pick one of you and both go for them. It saves arguing.`,
  each: (lord) => `${lord}’s pairs mostly take one each. Then they can see whose fault it was.`,
  backs: (lord) => `${lord}’s pairs mostly stand back to back. They lean, a bit.`,
};
const HELD: Readonly<Record<PairWeapon, string>> = { sword: 'sword', axe: 'great axe', spear: 'spear', mace: 'mace' };

/** One choice at work: a word or two for where it happened, and a line for the list at the end. `good` is for the side asking. */
export interface AtWork { good: boolean; short: string; long: string }

const cap = (s: string): string => s[0]!.toUpperCase() + s.slice(1);
const manOf = (f: PairsFight, id: string): PairMan => f.men.find((m) => m.who.id === id)!;
const nameOf = (f: PairsFight, id: string): string => manOf(f, id).who.name;

/** What a blow owes to somebody's choice, or null if it was only a swing. */
export function blowAtWork(f: PairsFight, { did }: Pick<Exchange, 'did'>, b: PairBlow, side: Side): AtWork | null {
  if (!b.because) return null;
  const { orders } = f, by = manOf(f, b.by), on = manOf(f, b.on), landed = b.hurt > 0, a = by.who.name, t = on.who.name, arm = HELD[by.who.weapon.kind], coat = on.who.armour.kind;
  const friend = f.men.find((m) => m.side === on.side && m !== on)?.who.name ?? '';
  const said = ((): readonly [short: string, long: string] => {
    switch (b.because.why) {
      case 'weapon':
        if (!landed) return ['Too slow', `${a}’s ${arm} was too slow for ${t}.`];
        if (arm === 'mace' && coat !== 'light') return ['Mace', `${a}’s mace went straight through ${t}’s ${coat}.`];
        return [cap(arm), arm === 'spear' ? `${a}’s spear got to ${t} where a sword wouldn’t.` : `${a}’s ${arm} hit ${t} hard.`];
      case 'shield': return ['Shield', `${t}’s shield stopped ${a}’s ${arm}.`];
      case 'armour': return landed ? ['Plate', `${t}’s plate turned a blow.`] : ['Dodged', `${t} got out of the way, which you can’t do in plate.`];
      case 'way': {
        if (!landed) return did[on.side] === 'backs' ? [WAY_INFO.backs.name, `${t} and ${friend} were back to back, and saw ${a} coming.`] : ['Outnumbered', `${a} had two of them to deal with.`];
        if (did[by.side] === 'both') return [WAY_INFO.both.name, `Two on one was too much for ${t}.`];
        if (did[by.side] === 'backs') return [WAY_INFO.backs.name, `${t} ran in at two people standing back to back.`];
        return [WAY_INFO.each.name, did[on.side] === 'backs' ? `${a} got round behind ${t}.` : `Nobody was watching ${a}, so ${t} got hit.`];
      }
      case 'down':
        if (b.because.side === by.side) return ['Alone', `${a} was on their own, and hit ${t} with everything.`];
        return did[on.side] === 'fetch' ? ['Caught', `${t} was hit going back for ${friend}.`] : ['Wide open', `${t} was on their own, and stopped being careful.`];
      case 'stance':
        if (!landed) return ['Worn down', `${t} had worn ${a} down, and it showed.`];
        if (b.counter) return ['Hit back', `${a} let ${t} miss, and hit them for it.`];
        return b.because.side === by.side && orders[by.side].stance === 'rush' ? ['Straight in', `${a} was in before ${t} was ready.`] : ['Worn down', `${a} had worn ${t} down, and then hit them.`];
      case 'wind': return landed ? ['Out of breath', `${t} was too tired to get out of the way.`] : ['Too tired', `${a} was too tired to land it.`];
    }
  })();
  // A blow that armour turned went the way of whoever was wearing it.
  return { good: (landed && !b.turned) === (by.side === side), short: said[0], long: said[1] };
}
export function fetchAtWork(f: PairsFight, { by, on, up }: Fetch, side: Side): AtWork {
  const a = nameOf(f, by), t = nameOf(f, on), ours = manOf(f, by).side === side;
  return up ? { good: ours, short: 'Back up', long: `${a} went back for ${t}, and got them up.` } : { good: !ours, short: 'Too heavy', long: `${a} went back for ${t}, and couldn’t lift them.` };
}
export const bootAtWork = (f: PairsFight, { on }: Exchange['boots'][number], side: Side): AtWork =>
  ({ good: manOf(f, on).side !== side, short: 'Kicked', long: `${nameOf(f, on)} was kicked while they were down. Nobody went back.` });

/** What the choices did, for one side: each thing once, in the order it first happened, and how many times it did. */
export interface Tallied extends AtWork { times: number }
export function choicesAtWork(f: PairsFight, side: Side): Tallied[] {
  const all = new Map<string, Tallied>();
  const add = (w: AtWork | null): void => { if (!w) return; const was = all.get(w.long); all.set(w.long, { ...w, times: (was?.times ?? 0) + 1 }); };
  for (const x of f.exchanges) {
    for (const g of x.fetches) add(fetchAtWork(f, g, side));
    for (const b of x.blows) add(blowAtWork(f, x, b, side));
    for (const k of x.boots) add(bootAtWork(f, k, side));
    for (const s of SIDES) if (x.did[s] === 'yield') add({ good: s !== side, short: DOWN_INFO.yield.name, long: isSolo(f) ? `${f.men.find((m) => m.side === s)!.who.name} put a hand up and stopped${s === side ? ', as you told them to' : ''}.` : s === side ? 'They threw it in when one went down, as you told them to.' : 'They threw it in when one of them went down.' });
  }
  return [...all.values()];
}

/** How it ended, in a line. */
export function verdictText(f: PairsFight): string {
  if (!f.verdict) return '';
  const { winner, by } = f.verdict, won = f.men.filter((m) => m.side === winner), lost = f.men.filter((m) => m.side !== winner), pair = (men: readonly PairMan[]): string => men.map((m) => m.who.name).join(' and ');
  if (by === 'yield') return lost.length > 1 ? `${pair(lost)} throw it in.` : `${pair(lost)} yields.`;
  if (by === 'judges') return `Time. The judges give it to ${pair(won)}.`;
  const up = won.filter((m) => m.health > 0);
  return up.length > 1 ? `${pair(up)} are both still standing.` : `${pair(up)} is the last one standing.`;
}
