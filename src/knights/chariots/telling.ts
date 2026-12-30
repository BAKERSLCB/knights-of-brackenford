// src/knights/chariots/telling.ts — what is said about a race: a line for the crowd as each thing happens, and which of your choices
// did it. Knights are they/them throughout.
import { KIND_TEXT } from '../armoury/content';
import { creditsOf } from './race';
import { TURNS, type Cause, type Credit, type Moment, type Race } from './types';
import { CAUSE_NAMES, ORDERS_TEXT, WEAPON_TEXT } from './words';

/** What to call each cart, by its place on the grid: a house's short name. `me` is yours, or null when you're only watching. */
export interface Cast { names: readonly string[]; me: number | null }

export const ORDINALS = ['First', 'Second', 'Third', 'Last'] as const;
/** "You" or "Strake", and "your" or "Strake’s". */
const callers = ({ names, me }: Cast): { name: (i: number) => string; own: (i: number) => string } =>
  ({ name: (i) => (i === me ? 'You' : names[i]!), own: (i) => (i === me ? 'your' : `${names[i]}’s`) });
const cap = (s: string): string => s[0]!.toUpperCase() + s.slice(1);

/** One of a few lines, always the same one for the same moment of the same race. */
const choose = (r: Race, beat: number, m: Moment, ...lines: readonly string[]): string => lines[(r.seed + beat * 7 + m.who * 3 + (m.on ?? 0)) % lines.length]!;

/** What the caller shouts, or null for the things nobody would mention. */
export function callOf(r: Race, beat: number, m: Moment, cast: Cast): string | null {
  const { name, own } = callers(cast), { me } = cast, w = m.who, j = m.on ?? w, mine = w === me, atMe = m.on !== undefined && j === me;
  const arm = (i: number): string => (i === me ? r.carts[i]!.who.behind.name : name(i)), one = (...lines: string[]): string => choose(r, beat, m, ...lines);
  switch (m.what) {
    case 'chopped': return one(`${arm(w)} buries the axe in ${own(j)} wheel.`, `${cap(own(j))} cart loses a plank to ${arm(w)}.`);
    case 'thrown': return atMe ? one(`${arm(w)} catches ${arm(j)} under the chin. Out they go.`, `${arm(j)} leaves the cart backwards.`) : one(`${arm(w)} catches ${own(j)} second in the teeth. Out they go.`, `${cap(own(j))} second leaves the cart backwards.`);
    case 'struck': return atMe ? `${arm(w)} cracks ${arm(j)} across the ribs.` : one(`${arm(w)} cracks somebody in ${own(j)} cart.`, `That was ${own(j)} second’s helmet. It’s a bowl now.`);
    case 'netted': return one(`${arm(w)} throws the net, and ${own(j)} wheels eat it.`, `${cap(own(j))} horses are wearing a net.`);
    case 'blocked': {
      if (r.carts[w]!.who.build.weapon?.kind === 'net') return `${arm(w)} throws the net at nothing.`;
      const by = m.credits[0]?.cause; return `${arm(j)} takes it on the ${by === 'part' ? 'boards' : by === 'weapon' ? 'shield' : 'arm'}.`;
    }
    case 'clipped': return mine ? one('You hit the wall. Something in the wheel splits.', 'You cut it too fine. The wall wins.') : one(`${name(w)} takes the corner too tight. Wood goes everywhere.`, `${name(w)} finds the wall.`);
    case 'wreckage': return mine ? 'You go straight into what’s lying there.' : `${name(w)} goes straight into what’s lying there.`;
    case 'cow': return mine ? 'You hit the cow. The cow hasn’t noticed.' : `${name(w)} hits the cow. The cow hasn’t noticed.`;
    case 'squeezed': return mine ? `No room. ${name(j)} forces you off the line.` : atMe ? `No room for both. ${name(w)} gives way.` : null;
    case 'rammed': return mine ? one(`You go straight through ${own(j)} side.`, `You drive ${name(j)} into the boards.`) : atMe ? one(`${name(w)} hits you side on. You feel that in your teeth.`, `${name(w)} comes through your side.`) : one(`${name(w)} drives ${name(j)} into the boards.`, `${name(w)} goes through ${own(j)} side.`);
    case 'bounced': return mine ? `You hit ${name(j)} and come off worse.` : atMe ? `${name(w)} comes at you. You hold.` : `${name(w)} bounces off ${name(j)}.`;
    case 'missed': return mine ? `${name(j)} swings wide. You ram thin air.` : atMe ? `${name(w)} lunges. You’re already out of reach.` : null;
    case 'spiked': return mine || atMe ? `${cap(own(j))} spikes go through ${own(w)} spokes.` : null;
    case 'wrecked': return mine ? one(`Your wheel goes. Then the axle. Then ${r.carts[w]!.who.driver.name}.`, 'Your cart was one thing. It is now several.') : one(`${cap(own(w))} cart comes apart. ${lost(r, beat, w) ? 'The driver goes' : 'Both of them go'} under it.`, `That’s the end of ${name(w)}. The horses don’t look back.`);
    default: return null;
  }
}
/** Down the last straight: who is in front, and how far off the next one is. `gap` is in the film's pixels. */
export function homeCall({ names, me }: Cast, first: number, second: number | null, gap: number): string {
  const lead = `Home straight. ${first === me ? 'You lead' : `${names[first]} leads`}.`;
  if (second === null) return `${lead} Nobody else is left.`;
  return `${lead} ${second === me ? 'You’re' : `${names[second]} is`} ${gap < 85 ? 'on the wheel' : gap < 150 ? 'next' : 'miles back'}.`;
}

/** Whether the knight behind had gone before this beat ended. */
const lost = (r: Race, beat: number, i: number): boolean => r.beats[beat - 1]!.carts[i]!.alone;

/** A choice of yours at work: a word or two for where it happened, and a sentence for the list. `good` is whether it helped you. */
export interface Credited { cause: Cause; pop: string; text: string; good: boolean; /** The cart it is said over. */ over: number }

const kind = (r: Race, i: number): { cart: string; horses: string } => { const { cart, horses: [a, b] } = r.carts[i]!.who.build; return { cart: KIND_TEXT.cart[cart.kind].name, horses: a.kind === b.kind ? `${KIND_TEXT.horse[a.kind].name}s` : 'Mixed pair' }; };

/** What one moment was to whoever is in cart `me`, or null if it was nothing to do with them. */
export function creditedTo(r: Race, beat: number, m: Moment, cast: Cast): Credited | null {
  const { me, names } = cast; if (me === null) return null;
  const c: Credit | undefined = m.credits.find((x) => x.of === me), mine = m.who === me, atMe = m.on === me;
  if (!c && !mine && !atMe) return null;
  const { who } = r.carts[me]!, { build } = who, second = who.behind.name, driver = who.driver.name, w = names[m.who]!, j = m.on === undefined ? '' : names[m.on]!, its = kind(r, me), cart = its.cart.toLowerCase(), horses = its.horses.toLowerCase();
  const say = (over: number, cause: Cause, good: boolean, pop: string, text: string): Credited => ({ over, cause, good, pop, text }), cause = c?.cause;
  switch (m.what) {
    case 'up':
      if (cause === 'horses') return say(me, 'horses', true, its.horses, `The ${horses} pulled you past somebody.`);
      if (cause === 'cart') return say(me, 'cart', true, its.cart, `The ${cart} got you past somebody.`);
      if (cause === 'driver') return say(me, 'driver', true, driver, `${driver} found a way past somebody.`);
      return cause === 'ground' ? say(me, 'ground', true, 'Your ground', 'The ground suited your horses, and you went past somebody.') : null;
    case 'down':
      if (cause === 'horses') return r.beats[beat - 2]!.carts[me]!.horse < 45 ? say(me, 'horses', false, 'Horses spent', `The ${horses} had nothing left and you were passed.`) : say(me, 'horses', false, 'Too slow', `The ${horses} couldn’t keep up on the straight.`);
      if (cause === 'cart') return say(me, 'cart', false, 'Too heavy', `The ${cart} was slow on the straight and you were passed.`);
      if (cause === 'driver') return say(me, 'driver', false, 'Outdriven', `${driver} let somebody past.`);
      return cause === 'ground' ? say(me, 'ground', false, 'Hard going', 'The ground didn’t suit your horses, and you were passed.') : null;
    case 'chopped': return mine ? say(m.on!, 'weapon', true, 'Axe', `${second}’s axe opened up ${j}’s cart.`) : say(me, 'weapon', false, 'Chopped', `${w}’s axe bit into your cart.`);
    case 'struck': return mine ? say(m.on!, 'weapon', true, 'Pole', `${second}’s pole landed on ${j}’s crew.`) : say(me, 'weapon', false, 'Hit', `${w}’s pole caught your crew.`);
    case 'thrown': return mine ? say(m.on!, 'weapon', true, 'Knocked out', `${second} knocked ${j}’s second clean out of the cart.`) : say(me, 'behind', false, 'One down', `${second} was knocked off the back, and you raced on with nobody to fight.`);
    case 'netted': return mine ? say(m.on!, 'weapon', true, 'Net', `The net tangled ${j}’s wheels.`) : say(me, 'weapon', false, 'Netted', `${w}’s net got into your wheels.`);
    case 'blocked':
      if (atMe && cause === 'weapon') return say(me, 'weapon', true, 'Shield', `The shield turned ${w} away.`);
      if (atMe && cause === 'part') return say(me, 'part', true, 'High sides', `The high sides took a hit meant for ${second}.`);
      return mine && c && !c.good ? say(me, 'weapon', false, 'Net wasted', 'The net caught nobody.') : null;
    case 'clean':
      if (cause === 'part') return say(me, 'part', true, 'Wide axle', 'The wide axle held on a corner that should have broken you.');
      if (cause === 'driver') return say(me, 'driver', true, driver, `${driver} missed the wall by a hand.`);
      if (cause === 'cart') return say(me, 'cart', true, its.cart, `The ${cart} turned inside the wall.`);
      return say(me, 'orders', true, 'Inside', 'You took the inside, and the wall stayed where it was.');
    case 'clipped': case 'wreckage': case 'cow':
      if (cause === 'cart') return say(me, 'cart', false, 'Won’t turn', `The ${cart} wouldn’t turn in time.`);
      if (cause === 'horses') return say(me, 'horses', false, 'Horses spent', `The ${horses} were too tired to make the turn.`);
      if (cause === 'driver') return say(me, 'driver', false, 'Bad line', `${driver} got the turn wrong.`);
      if (cause === 'ground') return say(me, 'ground', false, 'Mud', 'You slid into the wall in the mud.');
      return m.what === 'clipped' ? say(me, 'orders', false, 'Hit the wall', 'You cut it too fine and hit the wall.') : m.what === 'cow' ? say(me, 'orders', false, 'Cow', 'You hit a cow. The cow won.') : say(me, 'orders', false, 'Hit a wreck', 'You drove into what was lying in the lane.');
    case 'squeezed':
      if (c?.good) return say(me, cause!, true, cause === 'driver' ? driver : cause === 'cart' ? its.cart : 'Held the inside', cause === 'driver' ? `${driver} got to the inside first, and ${w} had to give way.` : cause === 'cart' ? `The ${cart} held the inside, and ${w} had to give way.` : `You held the inside against ${w}.`);
      return say(me, cause!, false, 'Squeezed out', cause === 'driver' ? `${j} got to the inside before ${driver} did.` : cause === 'cart' ? `The ${cart} couldn’t hold the inside against ${j}.` : `${j} got to the inside first.`);
    case 'rested': return say(me, 'orders', true, 'Rested', 'Going wide gave the horses a breather.');
    case 'rammed':
      if (mine) return cause === 'part' ? say(m.on!, 'part', true, 'Ram', `The ram went through ${j}’s side.`) : cause === 'cart' ? say(m.on!, 'cart', true, its.cart, `Your weight flattened ${j}.`) : say(m.on!, 'orders', true, 'Hunted', `You hunted ${j} down.`);
      return cause === 'part' ? say(me, 'part', false, 'Axle caught', `The wide axle gave ${w} something to hit.`) : cause === 'cart' ? say(me, 'cart', false, 'Too light', `${w} threw your ${cart} around.`) : say(me, 'orders', false, 'Rammed', `${w} rammed you.`);
    case 'bounced':
      if (mine) return cause === 'cart' ? say(me, 'cart', false, 'Too light', `Your ${cart} was too light to move ${j}.`) : say(me, 'orders', false, 'Bounced', `You went after ${j} and bounced off.`);
      return c ? say(me, 'cart', true, its.cart, `${w} bounced off you.`) : null;
    case 'missed': return mine ? say(me, 'orders', false, 'Missed', `${j} swung wide and you rammed air.`) : null;
    case 'spiked': return c?.good ? say(m.who, 'part', true, 'Spikes', `Your spikes chewed up ${w}.`) : say(me, 'orders', false, 'Spiked', `You got too close to ${j}’s spikes.`);
    case 'wrecked':
      if (atMe && !mine) return say(m.who, m.credits.find((x) => x.of === me)?.cause ?? (build.orders === 'hunt' ? 'orders' : 'weapon'), true, 'Wrecked', `You wrecked ${w}.`);
      return say(me, cause ?? 'cart', false, 'Wrecked', `${cause === 'orders' ? 'Your orders took you into the thick of it, and the' : 'The'} ${cart} came apart on lap ${Math.ceil(beat / 4)}.`);
  }
}

/** One line for each thing that happened, counted if it happens again. */
export interface Note extends Credited { times: number; beat: number }
/** Everything your choices did up to and including a beat, latest last. */
export function notesOf(r: Race, cast: Cast, upTo: number = r.beats.length): Note[] {
  const out: Note[] = [];
  for (const b of r.beats.slice(0, upTo)) for (const m of b.moments) { const c = creditedTo(r, b.number, m, cast); if (c) addNote(out, c, b.number); }
  return out;
}
export function addNote(notes: Note[], c: Credited, beat: number): void {
  const at = notes.findIndex((n) => n.text === c.text), times = at < 0 ? 1 : notes.splice(at, 1)[0]!.times + 1;
  notes.push({ ...c, times, beat });
}
/** For the end: what helped and what didn't, the ones that happened most first. */
export const sorted = (notes: readonly Note[]): { helped: Note[]; cost: Note[] } => {
  const by = (good: boolean): Note[] => notes.filter((n) => n.good === good).sort((a, b) => b.times - a.times || a.beat - b.beat);
  return { helped: by(true), cost: by(false) };
};

/** How it went, in a line, for a page that isn't showing it. */
export function resultLine(r: Race, { names, me }: Cast): string {
  const first = r.places![0]!, won = names[first]!;
  if (me === null) { const second = r.places![1]; return `${won} won it${second === undefined ? '' : `, from ${names[second]}`}.`; }
  const place = r.places!.indexOf(me), out = r.carts[me]!.out;
  if (place === 0) return out === null ? 'You won it.' : 'Nobody finished. You got the furthest, so you won it.';
  return out !== null ? `Wrecked on lap ${Math.ceil(out / 4)}. ${won} won it.` : `${ORDINALS[place]}. ${won} won it.`;
}
/** How many of a crew's choices were seen to matter. */
export const mattered = (r: Race, i: number): number => creditsOf(r, i).length;

/** The seven choices as a reader would say them: "Racer, two fast horses, ram, pole. Takes the inside." */
export function buildLine({ cart, horses: [a, b], part, weapon, orders }: Race['carts'][number]['who']['build']): string {
  const horse = (k: typeof a.kind): string => KIND_TEXT.horse[k].name.split(' ')[0]!.toLowerCase(), pair = a.kind === b.kind ? `two ${horse(a.kind)} horses` : `a ${horse(a.kind)} horse and a ${horse(b.kind)} one`;
  return `${[KIND_TEXT.cart[cart.kind].name, pair, part ? KIND_TEXT.part[part.kind].name.toLowerCase() : 'nothing bolted on', weapon ? WEAPON_TEXT[weapon.kind].name.toLowerCase() : 'empty hands'].join(', ')}. ${cap(ORDERS_TEXT[orders].usually)}.`;
}
export { CAUSE_NAMES, TURNS };
