// src/knights/ui/words.ts — how the screens put things. Everything a competition says about itself, in plain words.
import { legsCost, numbersOf, SHAPE_NAMES, type Legs, type Offer, type Outlook } from '../tourney';
import type { Finished, Game } from '../game';
import { knightIn } from '../house';

export const list = (words: readonly string[]): string => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`);
/** The same, for a party that can be the whole house: "Torra, Cael and 10 more". */
export const listSome = (words: readonly string[], most = 4): string => (words.length > most ? `${words.slice(0, 2).join(', ')} and ${words.length - 2} more` : list(words));
export const plural = (n: number, one: string): string => `${n} ${one}${n === 1 ? '' : 's'}`;
export const percent = (part: number): string => `${Math.round(part * 100)}%`;
/** Under this, the chance of winning a whole knockout, or holding a whole bridge, says nothing but "don't", so an entry page says how the first of it looks. */
const LONG_SHOT = 0.1;
/** What it says, by the chance of getting past them. */
const AGAINST: readonly (readonly [from: number, says: (them: string) => string])[] = [[0.65, (t) => `Should beat ${t}`], [0.4, (t) => `About even against ${t}`], [0.2, (t) => `${t} is better, on paper`], [0, (t) => `Needs ${t} to sneeze`]];
/** How somebody's day looks, and `all`, their chance of winning the lot, where that has been left out of it. */
export function oddsText({ win, points, first }: Outlook, stage: boolean): { says: string; all: number | null } {
  const long = win < LONG_SHOT && first !== undefined;
  return { says: `${long ? AGAINST.find(([from]) => first.win >= from)![1](first.name) : `${percent(win)} chance of winning`}${stage ? `, about ${plural(Math.round(points), 'point')}` : ''}`, all: long ? win : null };
}
export const ORDINAL = ['', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'] as const;

export const LEGS_WORDS: Readonly<Record<Legs, string>> = { fresh: 'Fresh', fine: 'Fine', tired: 'Tired', spent: 'Spent' };
/** What their legs are doing to these knights, in one line. */
export function legsText(names: readonly string[], legs: Legs): string {
  const who = `${list(names)} ${names.length === 1 ? 'is' : 'are'}`;
  if (legs === 'fresh') return `${who} well rested.`;
  if (legs === 'fine') return `${who} good to ride. Riding every week would soon tire them.`;
  return `${who} ${legs}: ${legsCost(legs)} off every stat in competitions${legs === 'spent' ? ', and twice as likely to be hurt' : ''}.${legs === 'spent' ? ' Being sent out like this costs loyalty.' : ''}`;
}

/** "Knockout, 4 riders". Nobody rides anything in an odd contest. */
export function shapeOf(offer: Offer): string {
  const { shape, riders, asHouse, teams, races, sport } = numbersOf(offer);
  if (sport === 'foot') return `${SHAPE_NAMES[shape]}, ${riders} knights, one against one on foot`;
  if (sport === 'beasts') return `One at a time, ${riders} knights, all against the same beast`;
  if (races) return 'Two heats and a final, 8 houses, 2 to a chariot';
  if (sport === 'pairs') return `${SHAPE_NAMES.knockout}, 8 houses, two against two on foot`;
  if (teams) return `${SHAPE_NAMES.knockout}, 8 houses, ${riders / 8} a side on foot`;
  if (shape === 'contest' && asHouse) return `${SHAPE_NAMES.house}, ${riders / 2} a side on foot`;
  return shape === 'duel' ? SHAPE_NAMES.duel : `${SHAPE_NAMES[shape]}, ${shape === 'bridge' ? plural(riders - 1, 'challenger') : plural(riders, shape === 'contest' ? 'knight' : 'rider')}`;
}
/** Who may enter, or null for anybody. */
export function whoFor(offer: Offer): string | null {
  const { orders, noBetterThan, renown, under } = numbersOf(offer);
  const all = [...(orders ? [`${list(orders.map((o) => `${o}s`))} only`] : []), ...(noBetterThan === undefined ? [] : [`Riders rated ${noBetterThan} or less`]), ...(under === undefined ? [] : [`Riders under ${under}`]), ...(renown ? [`Houses with ${renown} renown`] : [])];
  return all.length ? `${all.join('. ')}.` : null;
}
export function howMany(offer: Offer, [few, most]: readonly [number, number] = numbersOf(offer).enter): string {
  return few === most ? `Send ${plural(few, 'knight')}` : `Send ${few} to ${most} knights`;
}
/** The main events: the ones worth ringing on a calendar. */
export const isBig = (o: Pick<Offer, 'competition' | 'hosted'>): boolean => o.hosted !== undefined || o.competition === 'quarterday' || o.competition === 'grand';

/** "Torra: Won it". One for each knight, best first; a house's knights share one. */
export function howItWent(game: Game, f: Finished): string {
  const name = (id: string): string => knightIn(game.house, id)?.name ?? 'Somebody who has left';
  if (!f.finishes.length) return 'Nobody of yours rode';
  const same = f.finishes.every((o) => o.for === f.finishes[0]?.for);
  return same ? `${list(f.finishes.map((o) => name(o.knightId)))}: ${f.finishes[0]?.for ?? ''}` : f.finishes.map((o) => `${name(o.knightId)}: ${o.for}`).join('. ');
}
