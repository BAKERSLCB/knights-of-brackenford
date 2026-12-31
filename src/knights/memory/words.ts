// src/knights/memory/words.ts — how each fact is told. The names arrive ready to use, and `by` is "You" when it was you.
import type { FactKind } from './types';

export interface Told { by: string; to: string; other: string | null; about: string; /** Whether it was a good thing. */ good: boolean }

/** An oath doesn't say what it was about. */
const on = (about: string): string => (about ? ` about ${about}` : '');
/** Whoever a horse knew, if it knew anybody. */
const knew = (rider: string, who: string): string => (who === 'you' ? '' : who === rider ? ', who knew it well' : `. ${who} knew it well`);
export const TELL: Readonly<Record<FactKind, (t: Told) => string>> = {
  won: ({ by, about }) => `${by} won ${about}.`,
  lost: ({ by, about }) => `${by} rode in ${about} and lost.`,
  leftOut: ({ by, to, other, about }) => `${by} left ${to} out of ${about} and sent ${other ?? 'nobody'}.`,
  unpaid: ({ by, to }) => `${by} didn't pay ${to}.`,
  letGo: ({ by, to }) => `${by} sent ${to} away.`,
  sold: ({ by, to, other }) => `${by} sold ${to}${other ? ` to ${other}` : ''}.`,
  tempted: ({ by, to, about }) => `${by} went to ${to} in the dark and talked money${about ? `, and got them` : ''}.`,
  caught: ({ by, to }) => `${by} was caught doing something underhand at the camp of ${to}.`,
  tricked: ({ by, to }) => `${by} did something underhand to ${to} in the night.`,
  rumour: ({ by, to }) => `${by} started a rumour about ${to}.`,
  askedLow: ({ by, to, good }) => `${by} asked ${to} to do something underhand${good ? ', and it was the best night of their year' : ''}.`,
  granted: ({ by, to, about }) => `${by} said yes to ${to} about ${about}.`,
  refused: ({ by, to, other, about }) => `${by} said no to ${to} about ${about}${other ? `, and sided with ${other}` : ''}.`,
  unanswered: ({ by, to, about }) => `${by} never answered ${to} about ${about}.`,
  served: ({ by }) => `${by} has given you another season.`,
  spent: ({ by, to, about }) => `${by} sent ${to} out exhausted${about ? `, to ${about}` : ''}.`,
  wish: ({ by, about }) => `${by} ${about}.`,
  ranOut: ({ by, to, other }) => `${by} let the contract with ${to} run out${other ? `, and ${other} took them in` : ', and they left'}.`,
  poached: ({ by, other }) => `${by} talked ${other ?? 'somebody'} into leaving you, over supper.`,
  noContract: ({ by, to }) => `${by} let the contract with ${to} run out, and kept them on without a word.`,
  underpaid: ({ by, to }) => `${by} paid ${to} much less than they are worth now, all season.`,
  promised: ({ by, to, about }) => `${by} gave ${to} your word${on(about)}.`,
  kept: ({ by, to, about }) => `${by} kept your word to ${to}${on(about)}.`,
  broke: ({ by, to, about }) => `${by} broke your word to ${to}${on(about)}.`,
  couldnt: ({ to, about }) => `${to} was hurt, so you couldn't keep your word${on(about)}.`,
  saw: ({ to, other, about }) => `${to} saw you break your word to ${other ?? 'somebody'}${on(about)}.`,
  felt: ({ by, to, about, good }) => `Things went ${good ? 'well' : 'badly'} for ${about === 'captain' ? `your captain, ${by}, and ${to} felt it` : `${by}, and ${to} looks up to them`}.`,
  heroLeft: ({ by, to }) => `${by} left the house, and ${to} looked up to them.`,
  stoodDown: ({ by, to, other }) => `${by} made ${other ?? 'somebody else'} captain instead of ${to}.`,
  horseDied: ({ by, to, about }) => `${about} died under ${by}${knew(by, to)}.`,
  horseRisked: ({ by, to, about }) => `You sent ${about} out Tired or in its last season, and it died under ${by}${knew(by, to)}.`,
  rivalHorse: ({ by, to, about }) => `${about} died under ${to}, riding against ${by}.`,
  horseGiven: ({ by, to, other, about }) => `${by} gave ${about} to ${other ?? 'somebody else'}, and ${to} thought of ${about} as theirs.`,
  horseSold: ({ by, to, about }) => `${by} sold ${about}, who knew ${to}.`,
  worseGear: ({ by, to, other, about }) => `${by} sent ${to} to ${about} in much worse than you gave ${other ?? 'somebody else'}.`,
  hungry: ({ to }) => `The grain ran out in the snow, and ${to} went hungry.`,
  wintered: ({ to }) => `${to} had enough to eat all winter.`,
  harvestSupper: ({ by, to }) => `${by} gave a harvest supper, and ${to} had seconds.`,
  starved: ({ by }) => `${by} let the barn stand empty in a hard winter, and somebody died of it.`,
  halfBread: ({ by, to }) => `${by} put the house on half bread to feed the village, and ${to} went hungry.`,
  // What a knight hears from home, and an old rival who has been given a cottage.
  wellKept: ({ by, to }) => `${by} told ${to} how well you look after them.`,
  badlyKept: ({ by, to }) => `${by} told ${to} how badly you look after them.`,
  oldFoe: ({ by, to, about }) => `${by} gave a cottage to ${about}, who used to put ${to} on the ground.`,
  // A family who went, and another who lives here. With an `about`, they were turned away before they had lived on your land.
  friendGone: ({ by, to, other, about }) => `${by} ${about ? `turned ${other ?? 'somebody'} away` : `let ${other ?? 'somebody'} go`}, and ${to} liked them.`,
  foeGone: ({ by, to, other, about }) => `${by} ${about ? `turned ${other ?? 'somebody'} away` : `let ${other ?? 'somebody'} go`}, and ${to} never could stand them.`,
  // What went on at home while everybody was at a stage.
  minded: ({ to }) => `Somebody was there when ${to} fell out with next door.`,
  unminded: ({ by, to }) => `${by} were at a tourney when ${to} needed you.`,
  // Raiders, and the day everybody came to the gate.
  defended: ({ to }) => `Raiders came, and ${to} saw them run.`,
  raided: ({ by, to }) => `${by} let raiders get to ${to}.`,
  rebuilt: ({ by, to }) => `${by} helped ${to} put everything right after the raid.`,
  heard: ({ by, to }) => `${by} listened to ${to} when it mattered.`,
  shutOut: ({ by, to }) => `${by} kept the gates shut, with ${to} outside.`,
  // Land that changed hands over one joust. The first is what another lord has against you, and the second is what you have against them.
  landTaken: ({ by, to, about }) => `${by} took ${about} from ${to}, in one joust.`,
  landLost: ({ by, to, about }) => `${by} took ${about} from ${to}, in one joust.`,
  seatLost: ({ by, to }) => `${by} moved into the keep when ${to} lost it.`,
  seatBack: ({ by, to }) => `${by} got the keep back from ${to}.`,
  cameAlong: ({ by, to }) => `${to} went with ${by} to the barn, when the keep was lost.`,
  cameHome: ({ by }) => `${by} came home, after riding for somebody else.`,
  newLord: ({ by, to }) => `${by} beat the lord ${to} had before.`,
  plume: ({ by }) => `${by} was the best jouster of the season, and had a gold plume to prove it.`,
  // From a chariot. Both crews remember it, whichever was yours.
  thrown: ({ by, to }) => `${by} knocked ${to} out of a moving cart.`,
  wrecked: ({ by, to }) => `${by} wrecked a chariot with ${to} in it.`,
  // Two who fought as a pair. Whoever was left is cross with whoever gave the order.
  leftBelow: ({ by, to }) => `${by} left ${to} under Barrow Hill.`,
  fitted: ({ by, to, about }) => `${by} had ${about === 'ladle' ? 'a ladle' : about === 'iron' ? 'an iron hand' : 'a hook'} made for ${to}.`,
  fetched: ({ by, to }) => `${by} went back down Barrow Hill for ${to}.`,
  lostBelow: ({ by, to, other }) => `${by} left ${other ?? 'somebody'} under Barrow Hill and never got them back. ${to} knew them.`,
  wentBack: ({ by, to }) => `${by} went back for ${to} in the pairs, and got them up.`,
  leftThere: ({ by, to, other }) => `${by} told ${other ?? 'somebody'} to leave ${to} on the floor, and they were kicked there.`,
  noRematch: ({ by, to, other }) => `${by} never gave ${to} another go at ${other ?? 'somebody'}.`,
  cups: ({ by }) => `${by} won two morning cups in a season.`,
  scandal: ({ by, to }) => `${by} tilted your own stage, and ${to} was there to be tilted against.`,
  followed: ({ by, to }) => `${by} left to follow ${to}.`,
};
export const WHEN = (season: number, week: number): string => `Season ${season}, week ${week}.`;
/** For an id that isn't in the names, which would be a mistake somewhere. */
export const SOMEBODY = 'somebody';
