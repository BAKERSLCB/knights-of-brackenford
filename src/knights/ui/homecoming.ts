// src/knights/ui/homecoming.ts — knights riding out and coming home through the village, and the prizes that stay.
// A win is a ride up the south road with the prize on a cart; a beating is a muddy walk with the horse in tow. It
// looks for new rides itself each time the village comes back into view, so every quest and competition gets them.
import { dressed, inTown, TOWN, flagArt, FLAG_FRAMES, horseFrame, keepsakeArt, knightFrame, muddied, paradeBannerArt, prizeCartArt, trophyArt, trophyPileArt, type KeepsakePose } from '../../art/knights';
import { villagerArt, type Looks } from '../../art/knights/village/villagers';
import { trudgeFrame } from '../../art/knights/village/trudge';
import { castFor, type Traveller } from './roadside';
import { noise2, type PixelBuffer } from '../../art/pixel';
import { el } from '../../ui/dom';
import { gridToScreen } from '../../world/iso';
import { toCanvas } from '../../labs/knights/canvas';
import { frameAt, standing } from '../../labs/knights/villageCast';
import { Critters, roam, type Critter } from '../../labs/knights/villageCritters';
import type { Company, VillageStage } from '../../labs/knights/villageStage';
import { CHEESE_BITES, cheeseBites, keepsakesIn, ridesIn, type Desk, type Game, type Ride } from '../game';
import { BEYOND, headStart, processionAt, reactionAt, ROAD_HOME, SQUARE, type Cargo, type Homecoming, type KeepsakeId, type Marcher, type Procession } from '../homecoming';
import { turnOf } from '../house';
import { fieldAbout } from './horses';
import { isCalm } from './motion';
import { button } from './parts';
import { houseAudio } from './settings';
import { listSome } from './words';
import type { TrophyId } from '../trophies';

/** Where each prize lives, in the town. All of it is road, where nothing can be built. The middle of a goose's or a pig's rounds. */
type Home = { gx: number; gy: number; roams?: number };
const IN_TOWN: Readonly<Record<KeepsakeId, Home>> = {
  cup: { gx: 10.1, gy: 4.38 }, mask: { gx: 7.35, gy: 5.45 }, cheese: { gx: 7.5, gy: 5.6 }, goose: { gx: 9.9, gy: 5.3, roams: 0.55 }, pig: { gx: 5.6, gy: 9.5, roams: 0.4 }, goat: { gx: 10.7, gy: 9.35 },
  // Along the back of the north road, out of the way of whoever is walking down the middle.
  bust: { gx: 1.9, gy: 4.25 }, roses: { gx: 3.3, gy: 4.25 }, plaque: { gx: 4.6, gy: 4.25 }, bigcup: { gx: 5.9, gy: 4.3 }, colours: { gx: 11.6, gy: 4.2 }, boots: { gx: 12.9, gy: 4.25 }, fort: { gx: 14.2, gy: 4.3 }, plank: { gx: 15.7, gy: 4.3 },
  // And of the main street.
  scarecrow: { gx: 1.5, gy: 9.25 }, chair: { gx: 2.9, gy: 9.25 }, hedge: { gx: 4.2, gy: 9.25 }, pie: { gx: 6.8, gy: 9.25 }, egg: { gx: 11.6, gy: 9.3 }, mudflag: { gx: 13.3, gy: 9.3 }, parrot: { gx: 15.9, gy: 9.25 }, wheel: { gx: 14.6, gy: 9.25 }, loser: { gx: 8.05, gy: 9.25 }, props: { gx: 9.2, gy: 9.25 }, tusks: { gx: 8.8, gy: 4.25 },
};
export const HOMES = Object.fromEntries(Object.entries(IN_TOWN).map(([id, at]) => [id, inTown(at)])) as Readonly<Record<KeepsakeId, Home>>;

const pictures = new Map<string, HTMLCanvasElement>();
/** Painted once and kept: there are only a couple of dozen. */
function picture(key: string, paint: () => PixelBuffer, cache = pictures): HTMLCanvasElement {
  let c = cache.get(key);
  if (!c) cache.set(key, c = toCanvas(paint()));
  return c;
}
const prize = (pose: KeepsakePose): HTMLCanvasElement => picture(JSON.stringify(pose), () => keepsakeArt(pose));

/** The prizes at home, as they are at this moment. `leave` is the one still on its cart. */
export function keepsakesAbout(game: Game, ms: number, hens: Critters['hens'], leave: Cargo | null): Critter[] {
  const out: Critter[] = [], turn = turnOf(game.house);
  for (const [id, won] of Object.entries(keepsakesIn(game)) as [KeepsakeId, number][]) {
    const home = HOMES[id];
    if (!home || id === leave) continue;
    const { gx, gy, roams } = home, put = (image: HTMLCanvasElement, dx = 0, dy = 0, right = true): void => { out.push({ gx: gx + dx, gy: gy + dy, right, image }); };
    if (id === 'goose') { const r = roam(ms, 7, roams!, 2600); out.push({ gx: gx + r.dx, gy: gy + r.dy, right: r.right, goose: true, image: prize({ id, honk: r.dashing || Math.floor(ms / 260) % 9 === 0 }) }); }
    else if (id === 'pig') { const r = roam(ms, 19, roams!, 5200); put(prize({ id, step: r.dashing ? Math.floor(ms / 120) % 4 : 0 }), r.dx, r.dy, r.right); }
    else if (id === 'goat') put(prize({ id, chew: Math.floor(ms / 340) % 5 < 2 }));
    else if (id === 'cheese') {
      const bites = cheeseBites(won, turn);
      if (bites >= CHEESE_BITES) continue;
      put(prize({ id, bites }));
      put(Math.floor(ms / 230) % 4 ? hens[0]!.down : hens[0]!.up, 0.42, -0.05, false);
      put(Math.floor(ms / 270) % 3 ? hens[1]!.down : hens[1]!.up, -0.05, 0.34, true);
    } else if (id === 'egg') put(prize({ id, rock: [0, 1, 0, -1, 0, 1, 0, 0][Math.floor(ms / 150) % 32] ?? 0 }));
    else put(prize({ id }));
  }
  return out;
}

/** This far down the south road, a rider is off the bottom of a phone. */
const OUT_OF_SIGHT = TOWN.gy + 12;
/** Where the south road leaves the town. */
const TOWN_END = { gx: ROAD_HOME[0]![0], gy: ROAD_HOME[0]![1] - BEYOND };

/** What to look at while they ride. */
const SQUARE_AT = inTown({ gx: 8.7, gy: 6 });

// A few spectators on public ground, clear of the cart stop. These are
// decorative village figures, never roster members, homes or tap targets.
const CROWD: readonly { gx: number; gy: number; look: Looks }[] = [
  inTown({ gx: 7.2, gy: 9.35, look: { gown: 0xc95b37, hat: 'cap' as const, beard: true } }),
  inTown({ gx: 9.6, gy: 9.85, look: { gown: 0x5484bb, hat: 'hood' as const, skin: 'brown' as const } }),
  inTown({ gx: 9.8, gy: 6.55, look: { gown: 0x944e84, hat: 'wimple' as const, long: true } }),
  inTown({ gx: 7.05, gy: 5.65, look: { gown: 0xd39d42, hat: 'straw' as const, kid: true } }),
];

// Everybody else, who only come out when the season is won. They line the way up from the crossroads and stand round the square, still
// on road or cobbles, so nothing can be built where they are.
const GOWNS = [0xc95b37, 0x5484bb, 0x944e84, 0xd39d42, 0x5b8a4a, 0xb8485c, 0x4f7f86, 0xe0c48a] as const, HATS = ['cap', 'hood', 'wimple', 'straw', 'kerchief', 'none'] as const;
const EVERYBODY: typeof CROWD = ([
  [5.9, 9.2], [6.6, 9.75], [7.75, 9.15], [9.35, 9.2], [10.3, 9.7], [11.1, 9.25],
  [8.05, 8.3], [8.95, 8.0], [8.05, 7.3], [8.97, 7.1], [8.05, 10.7], [8.95, 11.2],
  [7.1, 4.95], [6.6, 4.6], [10.85, 5.7], [11.3, 4.75], [10.3, 5.85], [7.6, 5.92], [9.35, 5.95],
] as const).map(([gx, gy], i) => inTown({ gx, gy, look: { gown: GOWNS[i % GOWNS.length]!, hat: HATS[(i * 5) % HATS.length]!, beard: i % 4 === 1, long: i % 3 === 0, kid: i % 5 === 2, skin: (['fair', 'brown', 'rosy', 'deep'] as const)[i % 4]! } }));

interface Playing { party: Homecoming; ms: number; still: boolean; cast: Traveller[]; frames: Map<string, HTMLCanvasElement>; next?: Ride['next']; now: Procession; hoof: number; roared: number; cheered: boolean }

export interface Homecomings { node: HTMLElement; /** What is on the cart just now. */ carrying(): Cargo | null; /** Start one if there is a new result. */ look(): void; frame(passed: number): void; stop(): void }

export function homecomings(desk: Desk<Game>, stage: VillageStage): Homecomings {
  const { hens } = new Critters(), seen = new Set(ridesIn(desk.game()).map((r) => r.key));
  const words = el('p', { attrs: { role: 'status' } }), node = el('div', { class: 'kn-card kn-paper kh-homecoming' }, words, button('Skip', () => over()).node);
  let on: Playing | null = null;
  node.hidden = true;

  function stop(): void { on = null; node.hidden = true; }
  /** It has been seen, or skipped: on to whatever they were riding out for. */
  function over(): void { const next = on?.next; stop(); if (next) desk.go(next); }

  function look(): void {
    const game = desk.game(), fresh = ridesIn(game).filter((r) => !seen.has(r.key));
    for (const r of fresh) seen.add(r.key);
    // One is a treat and three is a queue: a competition that is waiting, then the last win, the last beating, or the last to leave.
    const ids = new Set(game.house.knights.map((k) => k.id));
    const here = fresh.reverse().filter((r) => r.party.knights.some((id) => ids.has(id)));
    const ride = here.find((r) => r.next) ?? here.find((r) => r.party.mood === 'won') ?? here.find((r) => r.party.mood === 'lost') ?? here[0];
    if (ride) begin(ride);
  }

  function begin(ride: Ride): void {
    const { party, next } = ride, cast = castFor(desk.game(), ride);
    if (!cast.length) return;
    const names = listSome(cast.map((k) => k.name)), still = isCalm(), one = { ...party, knights: cast.map((k) => k.id) };
    // Standing still is no way to leave.
    if (still && party.mood === 'out') return;
    on = { party: one, next, ms: party.mood === 'out' ? -350 : 0, still, cast, frames: new Map(), now: processionAt(one, 0, still), hoof: 0, roared: 0, cheered: false };
    words.textContent = party.title ? party.words : `${names} ${party.words}`;
    // On the way to a tourney, a hurried tap on Next week would leave it behind. And on the day the season is won, the list of jobs would cover half of them.
    node.classList.toggle('is-off', !!next || !!party.title); node.hidden = false;
    // A little of what is behind it too when there is a cup, so the words aren't over it on a small phone.
    const up = party.title ? 1.2 : 0;
    stage.reveal(SQUARE_AT.gx - up, SQUARE_AT.gy - up);
    // Nobody watches an empty square while they ride up a road that is out of the picture.
    if (!still && !stage.sees(TOWN_END.gx, TOWN_END.gy)) on.ms += headStart(party.mood, party.title);
    if (party.title && !still) houseAudio().playSfx('horn', { gain: 0.5 });
  }

  /** A silly trophy, or all seven of them, or null for any other prize. */
  const silly = (cargo: Cargo | null): PixelBuffer | null => (cargo === 'all-seven' ? trophyPileArt() : cargo?.startsWith('trophy-') ? trophyArt(cargo.slice('trophy-'.length) as TrophyId) : null);

  function frame(passed: number): void {
    if (!on) return;
    const p = on; p.ms += passed; p.now = processionAt(p.party, p.ms, p.still);
    // Nobody waits for the last tail to leave the map when there is a tourney to get to, or when it can't be seen.
    if (p.now.done || (p.party.mood === 'out' && p.now.marchers.length > 0 && p.now.marchers.every((m) => m.gy > OUT_OF_SIGHT && (p.next || !stage.sees(m.gx, m.gy))))) { over(); return; }
    if (p.still) return;
    const won = p.party.mood !== 'lost', audio = houseAudio();
    if (p.now.marchers.some((m) => m.moving) && p.ms - p.hoof > (won ? 170 : 420)) { p.hoof = p.ms; audio.playSfx('hoof', { gain: won ? 0.22 : 0.14, vary: true, gap: 0 }); }
    // Nobody stops shouting on the day the season is won.
    if (p.party.title && p.ms - p.roared > 1900) { p.roared = p.ms; audio.playSfx('cheer', { gain: 0.45, vary: true, gap: 0 }); }
    if (p.now.gathered && !p.cheered) {
      p.cheered = true; audio.playSfx('cheer', { gain: 0.7 });
      if (p.party.title) audio.playSfx('horn', { gain: 0.5 });
      if (p.party.cargo === 'chest') audio.playSfx('coins', { delay: 0.5, gain: 0.6 });
    }
  }

  // ── Drawing them ─────────────────────────────────────────────────────────
  function traveller(p: Playing, m: Marcher): Critter {
    const { figure, mounted, hurt } = p.cast[m.n]!, colour = desk.game().house.colours;
    const state = m.moving ? 'walk' : m.cheering === null ? 'idle' : 'cheer';
    const mode = m.kind === 'rider' && mounted ? 'mounted' : 'foot';
    const f = p.still ? 0 : m.moving ? Math.floor(p.ms / (m.kind === 'rider' ? 60 : 95) + m.n * 3) % 8 : frameAt(state, (m.cheering ?? 0) + m.n * 120);
    // The cast and kit are fixed for one procession. Release its frames with it.
    const image = picture(`${m.n}/${m.kind}/${colour}/${state}/${f}`, () => {
      if (m.kind === 'horse') return muddied(standing(horseFrame(figure.mount.coat, state, f, colour, figure.look.emblem, figure.look.pattern), 'mounted'));
      if (m.kind === 'walker') return muddied(standing(trudgeFrame(figure, colour, f, hurt, m.moving), 'foot'));
      return standing(knightFrame({ knight: figure, house: colour, state, frame: f, mode }), mode);
    }, p.frames);
    return { gx: m.gx, gy: m.gy, right: m.right, image, shadow: mode === 'mounted' || m.kind === 'horse' ? 16 : 7 };
  }

  function company(ms: number): Company {
    const game = desk.game(), p = on, { cargo = null } = p?.party ?? {};
    const critters = [...keepsakesAbout(game, ms, hens, cargo), ...fieldAbout(game.armoury.field, ms)];
    if (!p) return { critters, away: new Set() };
    for (const m of p.now.marchers) {
      const at = { gx: m.gx, gy: m.gy, right: m.right };
      if (m.kind === 'cart') {
        const pose: KeepsakePose = cargo === 'goose' ? { id: 'goose', honk: !p.still && Math.floor(p.ms / 300) % 3 === 0 } : cargo === 'pig' ? { id: 'pig', step: 0 } : cargo === 'goat' ? { id: 'goat', chew: false } : cargo === 'cheese' ? { id: 'cheese', bites: 0 } : cargo === 'egg' ? { id: 'egg', rock: 0 } : { id: (cargo ?? 'chest') as Exclude<KeepsakePose['id'], 'goose' | 'pig' | 'goat' | 'cheese' | 'egg'> };
        critters.push({ ...at, image: picture(`cart/${JSON.stringify(pose)}`, () => prizeCartArt(silly(cargo) ?? keepsakeArt(pose))), shadow: 13, ...(cargo === 'goose' ? { goose: true } : {}) });
      } else if (m.kind === 'hen') critters.push({ ...at, image: Math.floor(p.ms / 140) % 2 && m.moving ? hens[0]!.down : hens[0]!.up });
      else if (m.kind !== 'horse' || p.cast[m.n]!.mounted) critters.push(traveller(p, m));
    }
    const lead = p.now.marchers.find((m) => m.n === 0 && (m.kind === 'rider' || m.kind === 'walker'));
    const { title } = p.party, notice = (gx: number, gy: number, i = 0) => title ? cheering(p, lead, gx, gy, i) : p.still ? null : reactionAt(p.party.mood, lead, gx, gy);
    if (title || (!p.still && p.party.mood !== 'out')) (title ? [...CROWD, ...EVERYBODY] : CROWD).forEach(({ gx, gy, look }, i) => {
      const seen = notice(gx, gy, i), act = seen?.act ?? 'idle', frame = seen?.frame ?? 0;
      const image = picture(`crowd/${i}/${act}/${frame}`, () => villagerArt(look, act, frame));
      critters.push({ gx, gy, right: seen?.right ?? i % 2 === 0, image, shadow: 5 });
    });
    return { critters, notice, away: new Set(p.party.knights), ...(p.party.mood !== 'lost' ? { over: (ctx, corner) => festive(ctx, corner, p) } : {}) };
  }

  /** The season is won, and everybody anywhere near has their arms in the air. No two of them keep time. */
  function cheering(p: Playing, lead: Marcher | undefined, gx: number, gy: number, i: number): ReturnType<typeof reactionAt> {
    const to = lead ?? { gx: SQUARE_AT.gx, gy: SQUARE_AT.gy };
    if (Math.hypot(SQUARE_AT.gx - gx, SQUARE_AT.gy - gy) > 9) return null;
    return { right: to.gx - gx > to.gy - gy, act: 'cheer', frame: p.still ? 1 : Math.floor((p.ms + i * 170) / (120 + (i % 3) * 20)) % 4 };
  }

  /** The house's banner over whoever leads, and confetti once they are all in. */
  function festive(ctx: CanvasRenderingContext2D, corner: { x: number; y: number }, p: Playing): void {
    const { house: { colours }, banner: { raised } } = desk.game(), c = dressed(colours, raised?.pattern), lead = p.now.marchers.find((m) => m.kind === 'rider' && m.n === 0);
    if (lead) {
      const g = gridToScreen(lead.gx, lead.gy), x = Math.round(g.x) - corner.x - (lead.right ? 12 : -12), y = Math.round(g.y) - corner.y + (p.cast[0]!.mounted ? 0 : 17);
      const f = p.still ? 0 : Math.floor(p.ms / 130) % FLAG_FRAMES;
      ctx.fillStyle = '#3a2219'; ctx.fillRect(x - 1, y - 68, 3, 46); ctx.fillStyle = '#bb8850'; ctx.fillRect(x, y - 67, 1, 44);
      // A house from before there were banners still has its plain flag.
      if (raised) ctx.drawImage(picture(`banner/${colours}/${raised.pattern}/${raised.badge}/${f}`, () => paradeBannerArt(c, raised.badge, f).buf), x - 13, y - 71);
      else { ctx.save(); ctx.translate(x, y - 66); if (!lead.right) ctx.scale(-1, 1); ctx.drawImage(picture(`flag/${colours}/${f}`, () => flagArt(c, f).buf), -23, -4); ctx.restore(); }
    }
    const { title } = p.party;
    if (title ? p.still : !p.now.gathered) return;
    const mid = gridToScreen(SQUARE[0]![0], SQUARE[0]![1]), since = Math.max(...p.now.marchers.map((m) => m.cheering ?? 0)), paint = [c.cloth[3], c.trim[3], 0xfff6c8, c.cloth[4]].map((n) => `#${n.toString(16).padStart(6, '0')}`);
    // One good handful when they are all in, or the whole village emptying its pockets from start to finish.
    const pieces = title ? 170 : 70, wide = title ? 460 : 210, deep = title ? 170 : 50;
    for (let i = 0; i < pieces; i++) {
      const born = noise2(i, 1, 321) * 1100, age = title ? (p.ms + born * 2) % 2200 : since - born;
      if (age < 0 || age > 1500) continue;
      const x = mid.x + (noise2(i, 2, 321) - 0.5) * wide + Math.sin(age / 170 + i) * 4, y = mid.y - 120 + noise2(i, 3, 321) * deep + age * 0.06;
      ctx.fillStyle = paint[i % 4]!; ctx.fillRect(Math.round(x) - corner.x, Math.round(y) - corner.y, Math.floor(age / 160 + i) % 2 ? 3 : 2, 2);
    }
  }

  stage.company = company;
  return { node, look, frame, stop, carrying: () => on?.party.cargo ?? null };
}
