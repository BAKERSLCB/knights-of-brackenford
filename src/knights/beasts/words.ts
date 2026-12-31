// src/knights/beasts/words.ts — what everything in a beast fight is called, what each choice does, and which one did what.
// Knights are they/them throughout. Bites are said straight: the joke is never that somebody got hurt.
import type { AtWork, Choice, PairArmour, PairWeapon, Tallied } from '../pairs';
import { BELL, WEAPON as HELD } from './content';
import { parry, takes } from './gerald';
import { BEASTS_TUNING as T } from './tuning';
import type { Beast, BeastAct, BeastFight, BeastKind, BeastMood, Help, Stance } from './types';

export interface BeastInfo extends Choice { /** In the middle of a sentence. */ the: string; /** One of them. */ one: string; /** What to do about it. */ weak: string }
export const BEAST_INFO: Readonly<Record<BeastKind, BeastInfo>> = {
  boar: { name: 'Boar', the: 'the boar', one: 'the boar', about: 'Charges with its head down, and hits like a cart.', weak: 'It can’t turn quickly, and it will run straight on to a spear.' },
  wolves: { name: 'Wolves', the: 'the wolves', one: 'a wolf', about: 'Three of them, and they don’t take turns.', weak: 'They hate fire. When two are down, the last one runs.' },
  bear: { name: 'Bear', the: 'the bear', one: 'the bear', about: 'Slow, until it stands up. Then one swipe can end it.', weak: 'Food can hold it up, and it struggles to catch anybody who keeps moving.' },
};
export const MOOD_INFO: Readonly<Record<BeastMood, Choice>> = {
  hungry: { name: 'Hungry', about: 'Bites more, and will stop for meat, and for longer.' },
  jumpy: { name: 'Jumpy', about: 'Terrified of fire. Harder to get a net on.' },
  scarred: { name: 'Scarred', about: 'Slower, with a hide that takes the edge off swords and spears.' },
  young: { name: 'Young', about: 'Can’t take as much, but too quick for an axe or a mace.' },
};
export const STANCE_INFO: Readonly<Record<Stance, Choice>> = {
  stand: { name: 'Stand firm', about: 'Back to the fence. Gets breath back.' },
  move: { name: 'Keep moving', about: 'Hard to catch, and tiring.' },
  at: { name: 'Go at it', about: 'Lands more and hits harder.' },
};
export const HELP_INFO: Readonly<Record<Help, Choice>> = {
  net: { name: 'Net', about: 'Tangles it up, so that it’s easy to hit.' },
  torch: { name: 'Torch', about: 'Burns all fight, and keeps it off you.' },
  meat: { name: 'Raw meat', about: 'Something hungry stops to eat, and is easy to hit.' },
};
const COAT: Readonly<Record<PairArmour, string>> = { light: 'padded coat', mail: 'mail', plate: 'plate' };

/** “A hungry boar”, “Three young wolves”. */
export const beastName = ({ kind, mood, gerald }: Pick<Beast, 'kind' | 'mood' | 'gerald'>): string => (gerald ? BELL.name : kind === 'wolves' ? `Three ${mood} wolves` : `A ${mood} ${kind}`);

// ── What a choice does to this one, read off the numbers ─────────────────────
const cap = (s: string): string => s[0]!.toUpperCase() + s.slice(1);
const inTen = (p: number): string => { const n = Math.min(10, Math.max(0, Math.round(p * 10))); return n === 10 ? 'Nearly always works' : `Works ${n} times in 10`; };
const lands = (by: number, the: string): string => (by >= 0.03 ? `Lands more often on ${the}.` : by <= -0.03 ? `Lands less often on ${the}.` : '');
const catches = (by: number, the: string): string => (by <= -0.03 ? `Harder for ${the} to catch.` : by >= 0.03 ? `Easier for ${the} to catch.` : '');
const join = (...all: string[]): string => all.filter(Boolean).join(' ');

export function beastWeapon(beast: Beast, weapon: PairWeapon): string {
  const { kind, mood } = beast;
  const { the } = BEAST_INFO[kind], m = T.moods[mood];
  return join(
    { sword: 'The shield keeps some of it off you.', axe: 'The hardest hits here, and tiring to swing.', spear: '', mace: 'Hits a little harder than a sword.' }[weapon],
    kind === 'boar' && weapon === 'spear' ? 'Standing firm, it may run straight on to it.' : '',
    parry(beast, weapon) ? BELL.parries(weapon) : lands(T.kinds[kind].fit[weapon] + (m.fit?.[weapon] ?? 0), the), m.hide && (weapon === 'sword' || weapon === 'spear') ? 'The scars take the edge off it.' : '',
  ) || 'Nothing for it or against it here.';
}
export function beastArmour({ kind }: Beast, armour: PairArmour): string {
  const k = T.kinds[kind];
  return join(catches(k.caught[armour], BEAST_INFO[kind].the), k.soak[armour] >= 1.2 ? 'Takes a lot off every bite.' : k.soak[armour] ? 'Takes some off every bite.' : 'Stops nothing.', armour === 'plate' ? 'Wears its owner out.' : armour === 'light' ? 'Saves breath.' : '');
}
export function beastStance({ kind }: Beast, stance: Stance): string {
  return join(STANCE_INFO[stance].about, kind === 'wolves' ? { stand: 'Fewer of them come at once.', move: 'More of them come at once.', at: '' }[stance] : '', stance === 'move' && T.kinds[kind].guard.move < 0 ? '' : catches(T.kinds[kind].guard[stance], BEAST_INFO[kind].the));
}
export function beastHelp(beast: Beast, help: Help): string {
  const { kind, mood } = beast;
  const k = T.kinds[kind], m = T.moods[mood], { the, one } = BEAST_INFO[kind];
  if (help === 'torch') return join(`${cap(the)} ${kind === 'wolves' ? 'catch' : 'catches'} you less, all fight.`, kind === 'wolves' ? 'Fewer come at once.' : '', m.shy ? 'Much less, for a jumpy one.' : '');
  const long = k.holds[help] + (help === 'meat' ? m.eats ?? 0 : 0);
  return `${beast.gerald ? `Works ${Math.round(takes(beast, help) * 100)} times in 100` : inTen(takes(beast, help))}. ${help === 'net' ? `Holds ${one}` : `${cap(one)} stops to eat`} for ${long === 1 ? 'a round' : `${long} rounds`}, and it’s easier to hit.`;
}

// ── What happened ────────────────────────────────────────────────────────────
/** One choice at work. `good` is for the knight. */
export type BeastAtWork = AtWork;
export type BeastTallied = Tallied;

/** What one thing owes to a choice, or null if it was only luck. */
export function actAtWork({ beast: { kind }, who: { name, weapon, armour }, plan }: BeastFight, a: BeastAct): BeastAtWork | null {
  const { one } = BEAST_INFO[kind], arm = HELD[weapon.kind], coat = COAT[armour.kind], One = cap(one);
  const say = (good: boolean, short: string, long: string): BeastAtWork => ({ good, short, long });
  if (a.is === 'flee') return null;
  if (a.is === 'help') {
    if (a.dodged) return say(false, 'He remembers!', plan.help === 'net' ? 'Gerald ducked a net that would have held him before.' : 'Gerald passed up meat he’d have stopped for before.');
    if (plan.help === 'net') return a.holds ? say(true, 'Netted', `The net held ${one}.`) : say(false, 'Net missed', `The net didn’t hold ${one}.`);
    return a.holds ? say(true, 'Eating', `${One} stopped to eat.`) : say(false, 'Not hungry', `${One} walked straight over the meat.`);
  }
  if (!a.because) return null;
  if (a.is === 'strike') {
    if (a.set) return say(true, 'On to the spear', `${One} ran on to ${name}’s spear.`);
    switch (a.because) {
      case 'remembered': return say(false, 'He remembers!', `Gerald saw the ${arm} coming. That blow would have landed before.`);
      case 'weapon': return a.hurt ? say(true, cap(arm), `The ${arm} was a good thing to bring.`) : say(false, 'Too slow', `${name}’s ${arm} was too slow for ${one}.`);
      case 'stance': return say(true, STANCE_INFO.at.name, `${name} went at it, and it paid off.`);
      case 'help': return say(true, 'Free hit', `${name} hit ${one} while it was ${plan.help === 'net' ? 'tangled up' : 'eating'}.`);
      case 'wind': return say(false, 'Too tired', `${name} was too tired to land it.`);
      default: return null;
    }
  }
  const hit = a.hurt > 0;
  switch (a.because) {
    case 'shield': return say(true, 'Shield', `The shield kept ${one} off.`);
    case 'armour': return a.turned ? say(true, armour.kind === 'plate' ? 'Plate' : 'Mail', `The ${coat} took the worst of it.`) : hit ? say(false, 'Too heavy', `${name} couldn’t get clear in ${coat}.`) : say(true, 'Dodged', `${name} got clear, which you can do in a ${coat}.`);
    case 'stance': return hit
      ? say(false, 'Caught', { stand: `${name} stood still, and got caught.`, move: `${name} kept moving, and one got round behind.`, at: `${name} went at it, and got caught.` }[plan.stance])
      : say(true, plan.stance === 'stand' ? 'Stood firm' : 'Moved', plan.stance === 'stand' ? 'With the fence behind them, nothing got round the back.' : `${name} kept moving, and ${one} missed.`);
    case 'help': return say(true, 'Torch', `${One} shied away from the fire.`);
    case 'wind': return say(false, 'Out of breath', `${name} was too tired to get clear.`);
    default: return null;
  }
}

/** What the choices did: each thing once, in the order it first happened, and how many times it did. */
export function beastAtWork(f: BeastFight): BeastTallied[] {
  const all = new Map<string, BeastTallied>();
  for (const r of f.rounds) for (const a of r.acts) { const w = actAtWork(f, a); if (w) all.set(w.long, { ...w, times: (all.get(w.long)?.times ?? 0) + 1 }); }
  return [...all.values()];
}

/** How it ended, in a line. */
export function endText({ verdict, beast: { kind, gerald }, who: { name } }: BeastFight): string {
  if (gerald && verdict) return verdict.won ? `Gerald bows to ${name}. Bout won!` : verdict.by === 'time' ? 'The horn! A draw with Gerald.' : `Gerald wins this bout. The handlers help ${name} up.`;
  switch (verdict?.by) {
    case 'killed': return kind === 'wolves' ? `${name} got all three of them.` : `${cap(BEAST_INFO[kind].the)} isn’t getting up. ${name} is.`;
    case 'fled': return 'The last wolf has seen enough, and it’s over the fence.';
    case 'mauled': return `The handlers drag ${kind === 'wolves' ? 'them' : 'it'} off ${name}.`;
    case 'time': return 'Time. The handlers get ropes on it, and nobody wins.';
    default: return '';
  }
}
