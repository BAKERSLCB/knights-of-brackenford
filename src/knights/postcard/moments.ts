// src/knights/postcard/moments.ts — which moments are worth a postcard, and what goes on each. The words are the
// Crier's own: it is asked what it would print if nothing else had happened. Says what to paint; card.ts paints it.
import type { Figure, HouseId } from '../../art/knights';
import { withReaction } from '../../art/knights/reaction';
import { ON_PODIUM, type Landing, type Picture, type Player } from '../../art/knights/moments';
import { sceneFor, type Ending, type SceneId } from '../../art/knights/quests';
import { coatsOf, lookOf, type Drawn } from '../chariots/screen/rig';
import { printCrier, type CrierWeek, type Story } from '../crier';
import { asSeen, drawnAs, riderIn, type Game, type Homecoming } from '../game';
import { knightIn } from '../house';
import { nameList, questDef } from '../quests';
import { blowsIn, crewIn, numbersOf, textOf, isStranger, type Blow, type Bout, type Competition, type CompetitionId } from '../tourney';
import { STAGE_WORDS } from '../stages';
import { ALT } from './words';

/** Use the same result in the paper and on its shared copy. Ordinary news keeps the usual face. */
export function storyFigure(game: Game, story: Story): Figure | undefined {
  const k = story.knightId ? knightIn(game.house, story.knightId) : undefined;
  const who = story.portrait ?? (k && asSeen(game, k));
  if (!who) return undefined;
  switch (story.kind) {
    case 'win': case 'questWon': case 'unhorsing': case 'ownSide': case 'smash': case 'flattens': case 'champions': case 'plumeWon': case 'knighted': return withReaction(who, 'victory');
    case 'loss': case 'questLost': case 'fall': case 'crash': case 'flattened': case 'mauled': case 'runnerUp': case 'held': return withReaction(who, 'defeat');
    default: return who;
  }
}

/** A recorded cast survives retirement. For older postcards use the people still here. */
export function questFigures(game: Game, party: readonly { id: string; figure?: Figure }[], ending: Ending): Figure[] {
  const reaction = ending === 'won' ? 'victory' : ending === 'lost' ? 'defeat' : undefined;
  return party.flatMap(({ id, figure }) => {
    if (figure) return [withReaction(figure, reaction)];
    const k = knightIn(game.house, id);
    return k ? [withReaction(asSeen(game, k), reaction)] : [];
  });
}

/** The painted part: a competition's moment, or a quest's scene. */
export type Art = { kind: 'moment'; picture: Picture } | { kind: 'quest'; scene: SceneId; ending: 'won' | 'lost'; who: readonly Figure[] };

export interface Moment {
  headline: string;
  under: string;
  art: Art;
  /** The picture in words. */
  alt: string;
  /** What it was, for the bottom of the card: "The Pig Fair Tilt". */
  occasion: string;
  season: number;
  week: number;
  /** Whose badge goes on the stamp. */
  about: string | null;
}

/** What the Crier would lead with if this were all that happened. The same dice as the real paper, so if it does lead the paper it reads the same there. */
function writtenUp({ house, crier }: Game, week: number, season: number, news: Pick<CrierWeek, 'competitions' | 'quests'>): Story {
  const { crowns, renown } = house, quiet = { season, week, crowns: { from: crowns, to: crowns }, renown: { from: renown, to: renown }, lines: [] };
  // Only the papers from before it: a story isn't told differently because it has been told.
  const back = crier.back.filter((e) => e.season < season || (e.season === season && e.week < week));
  return printCrier({ house: { ...house, owed: 0, lastWeek: quiet }, back, ...news })!.lead;
}

const LANDS_IN: Partial<Readonly<Record<CompetitionId, Landing>>> = { pigfair: 'mud', garden: 'roses', bridge: 'river', ogre: 'river' };

/** Somebody worth looking at coming off a horse, or null. */
function falling(game: Game, c: Competition, b: Bout | undefined): { picture: Picture; alt: string } | null {
  // There has to be a horse to come off.
  if (!b?.fallen || numbersOf(c.offer).sport === 'foot') return null;
  const rider = withReaction(riderIn(game, c, b.winner), 'victory');
  const faller = withReaction(riderIn(game, c, b.fallen), 'defeat');
  const masked = isStranger({ id: b.fallen }), into = LANDS_IN[c.offer.competition] ?? 'grass';
  return { picture: { what: 'fall', rider, faller: { ...faller, masked }, into }, alt: ALT.fall(rider.name, faller.name, into) };
}

/** Somebody leaving a chariot because of somebody in another one, or null. */
function overboard(game: Game, c: Competition, blow: Blow | undefined): { picture: Picture; alt: string } | null {
  if (!blow?.by) return null;
  const { on, by, what } = blow, first = on.people[0]!, rig = (house: HouseId): Drawn => { const [driver, behind] = crewIn(c, house).map((e) => riderIn(game, c, e.id)); return drawnAs(game, house, [driver!, behind!], crewIn(c, house)[0].chariot!.build); };
  const did = rig(by.house), out = riderIn(game, c, first.id), { weapon } = did.build, glad = (who: Figure): Player => ({ ...withReaction(who, 'victory'), house: by.house });
  const holds = weapon && weapon.kind !== 'shield' && weapon.kind !== 'net' ? { kind: weapon.kind, step: weapon.step ?? 0 } : null;
  return { picture: { what: 'cart', chariot: { house: by.house, driver: glad(did.driver), behind: glad(did.behind), look: lookOf(did), horses: coatsOf(did), holds }, out: withReaction(out, 'defeat'), wreck: what === 'wrecked' ? lookOf(rig(on.house)) : null }, alt: ALT.cart(by.who.name, out.name, what === 'wrecked') };
}

function podium(on: Landing | undefined, winners: readonly (Player & { name: string })[], above?: Player & { name: string }): { picture: Picture; alt: string } {
  const names = nameList(winners.slice(0, ON_PODIUM).map((k) => k.name));
  const team = winners.map((k) => withReaction(k, above ? 'defeat' : 'victory'));
  const picture: Picture = { what: 'podium', winners: team, ...(on ? { on } : {}), ...(above ? { above: withReaction(above, 'victory') } : {}) };
  return { picture, alt: above ? ALT.second(names, above.name) : ALT.first(names) };
}

/** A finished competition as a postcard, or null if there is nothing in it to send anybody. */
export function competitionMoment(game: Game, c: Competition): Moment | null {
  const { season, week, competition } = c.offer, story = writtenUp(game, week, season, { competitions: [c] });
  const mine = (id: string): boolean => c.mine.includes(id), last = c.bouts[c.bouts.length - 1], on = LANDS_IN[competition];
  const player = (id: string): Player & { name: string } => riderIn(game, c, id);
  const seen = ((): { picture: Picture; alt: string } | null => {
    switch (story.kind) {
      // The joust that settled it, if somebody left a horse. Otherwise the cup.
      case 'win': return (last && last.winner === story.knightId && !mine(last.fallen ?? '') ? falling(game, c, last) : null) ?? podium(on, [player(story.knightId!)]);
      case 'houseWin': return podium(on, c.mine.map(player));
      case 'fall': return falling(game, c, c.bouts.find((b) => b.fallen === story.knightId));
      case 'unhorsing': return falling(game, c, c.bouts.find((b) => b.winner === story.knightId && b.fallen && !mine(b.fallen)));
      case 'smash': return overboard(game, c, blowsIn(c).find((b) => b.by?.who.id === story.knightId && !mine(b.on.people[0]!.id)));
      case 'crash': return overboard(game, c, blowsIn(c).find((b) => b.on.people[0]!.id === story.knightId && b.by));
      case 'ownSide': return falling(game, c, c.bouts.find((b) => mine(b.left) && mine(b.right) && b.winner === story.knightId));
      case 'held': return falling(game, c, c.bouts.find((b) => b.winner === story.knightId && b.fallen));
      // Only a knockout ends with the winner in the last joust.
      case 'runnerUp': return last?.label === 'Final' && !mine(last.winner) ? podium(on, [player(story.knightId!)], player(last.winner)) : null;
      default: return null;
    }
  })();
  if (!seen) return null;
  return { headline: story.headline, under: story.under, art: { kind: 'moment', picture: seen.picture }, alt: seen.alt, occasion: textOf(c.offer).title, season, week, about: story.knightId ?? c.mine[0] ?? null };
}

/** Somebody who has just earned a move or a name: putting somebody on the ground today, or with the cup, or null if they did neither. */
export function honourMoment(game: Game, c: Competition, knightId: string, headline: string, under: string): Moment | null {
  const { season, week, competition } = c.offer, fell = c.bouts.find((b) => b.winner === knightId && b.fallen && !c.mine.includes(b.fallen)), won = ['knockout', 'duel'].includes(numbersOf(c.offer).shape) && c.bouts[c.bouts.length - 1]?.winner === knightId;
  const seen = falling(game, c, fell) ?? (won ? podium(LANDS_IN[competition], [riderIn(game, c, knightId)]) : null);
  return seen && { headline, under, art: { kind: 'moment', picture: seen.picture }, alt: seen.alt, occasion: textOf(c.offer).title, season, week, about: knightId };
}

/** One of yours with the gold plume, or null. */
export function plumeMoment(game: Game): Moment | null {
  const { plume } = game.stages, k = plume && knightIn(game.house, plume.id), { headline, under, alt, occasion } = STAGE_WORDS.plume.card;
  if (!plume || !k) return null;
  const { season, week, colours } = game.house;
  return { headline, under: under(k.name, plume.points === 1 ? '1 point' : `${plume.points} points`), art: { kind: 'moment', picture: podium(undefined, [{ ...asSeen(game, k), house: colours }]).picture }, alt: alt(k.name), occasion, season, week, about: k.id };
}

/** Somebody home from a quest, however it went. A disaster is the better card. */
export function questMoment(game: Game, news: Homecoming): Moment {
  const { questId, success, party } = news, { title, kind } = questDef(questId), ending = success ? 'won' : 'lost' as const, scene = sceneFor({ id: questId, kind });
  // They came home as last week ended, so that is the week it belongs to.
  const { season, week } = game.house.lastWeek ?? game.house;
  const story = writtenUp(game, week, season, { quests: [news] });
  const who = questFigures(game, party, ending);
  return { headline: story.headline, under: story.under, art: { kind: 'quest', scene, ending, who }, alt: ALT.quest(scene, ending, nameList(party.map((k) => k.name))), occasion: title, season, week, about: story.knightId };
}
