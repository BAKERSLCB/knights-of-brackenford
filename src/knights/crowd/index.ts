// The people at the rail have no save of their own. Everything they know was public
// before the first pass, or happened here in front of them.
import type { HouseId } from '../../art/knights';
import type { JoustMatch } from '../../match/joust';
import type { Game } from '../game';
import type { HouseKnight, Line } from '../house';
import { TROPHIES, type TrophyId } from '../trophies';
import type { Competition } from '../tourney';
import { SONGS } from './content';
import { SUPPORT } from './tuning';

type RecordBook = Pick<Game, 'house' | 'competitions' | 'stages' | 'trophies' | 'memory'>;
export interface Following {
  house: HouseId;
  seats: number;
  away: boolean;
  quiet: boolean;
  /** Only the favourite riding in this very joust gets a greeting. */
  greeting: string | null;
  trophy?: TrophyId;
  starter: string;
  ladle: boolean;
  goose: boolean;
  missed: number;
  againstPlume: boolean;
}

function seatsFor({ house, stages, trophies }: RecordBook): number {
  const wins = house.seasons.reduce((n, s) => n + s.won, house.tally.won);
  const prizes = Object.values(trophies.at).reduce((n, t) => n + t.won, 0);
  const titles = stages.past.filter((s) => s.table[0]?.house === house.colours).length;
  const score = wins + prizes * SUPPORT.trophy + titles * SUPPORT.season;
  return SUPPORT.rows.find((r) => score >= r.from)!.seats;
}

/** Whoever did the riding, not merely a passenger in the wagon. */
function broughtHome({ competitions, stages, trophies }: RecordBook, id: string): TrophyId | undefined {
  const last = trophies.last;
  if (!last?.won || !trophies.at[last.won]?.yours) return;
  const stage = stages.results.find((s) => s.id === last.stage);
  return stage?.events.some((e) => competitions.finished.some((f) => f.id === e.id && f.finishes.some((p) => p.knightId === id))) ? last.won : undefined;
}

/** Count earlier bouts today too. The house doesn't add them to a record until the competition ends. */
function favourite({ house }: RecordBook, c: Competition): { knight: HouseKnight; wins: number } | null {
  let best = null;
  for (const k of house.knights) {
    if (!c.mine.includes(k.id)) continue;
    const today = c.bouts.filter((b) => b.by !== 'walkover' && b.winner === k.id);
    const wins = (k.record.ridden ? k.record.won : 0) + today.length;
    if (wins > (best?.wins ?? 0)) best = { knight: k, wins };
  }
  return best;
}

function greeting(game: RecordBook, k: HouseKnight, wins: number): Pick<Following, 'greeting' | 'trophy'> {
  const { id, name, deeds } = k, trophy = broughtHome(game, id);
  if (trophy) return { greeting: SONGS.trophy(name, TROPHIES[trophy].name, game.trophies.at[trophy]!.won > 1), trophy };
  const grand = game.memory.facts.some((f) => !f.knows && f.by.house === game.house.colours && f.by.people.includes(id) && f.what === 'won' && f.about === 'grand');
  if (grand) return { greeting: SONGS.grand(name) };
  if (game.stages.plume?.id === id) return { greeting: SONGS.plume(name) };
  if (game.stages.cups?.[id]) return { greeting: SONGS.cup(name) };
  if (deeds?.['won:goose']) return { greeting: SONGS.goose(name) };
  if (deeds?.['won:novices']) return { greeting: SONGS.boots(name) };
  return { greeting: SONGS.wins(name, wins) };
}

const sad = (l: Line): boolean => l.what === 'lostBelow' || l.what === 'leftBelow' || (l.what === 'horse' && !!l.at);

export function followingFor(game: RecordBook, { riders: { left, right } }: JoustMatch): Following | null {
  const { house, competitions, stages } = game, c = competitions.running;
  if (!c || left.house !== house.colours || !c.mine.includes(left.id)) return null;
  const { offer, bouts } = c;
  // No near rail on a bridge, and no invitation to a private challenge.
  if (offer.road || offer.claim || ['grudge', 'stranger', 'bridge', 'ogre'].includes(offer.competition)) return null;
  const k = house.knights.find((r) => r.id === left.id);
  if (!k) return null;
  const stage = offer.stage ?? (offer.cup && competitions.calendar.find((o) => o.stage?.id === offer.cup)?.stage);
  const quiet = right.house === house.colours || house.diary.lines.some(sad) || !!house.lastWeek?.lines.some(sad);
  const chosen = quiet ? null : favourite(game, c);
  const last = [...competitions.finished].reverse().find((f) => f.finishes.some((p) => p.knightId === k.id));
  return {
    house: house.colours, seats: seatsFor(game), away: !!stage && stage.host !== house.colours, quiet,
    ...(chosen?.knight === k ? greeting(game, k, chosen.wins) : { greeting: null }),
    starter: k.id, ladle: 'fitted' in k.look && k.look.fitted === 'ladle', goose: offer.competition === 'goose',
    missed: last && !bouts.some((b) => b.by !== 'walkover' && (b.left === k.id || b.right === k.id)) ? Math.max(0, house.week - last.week - 1) : 0,
    againstPlume: stages.plume?.id === right.id,
  };
}

/** For the verdict pennants. A loss gets a wince and no words at all. */
export function winSong(fans: Following, { riders: { left }, passes, verdict }: JoustMatch): string | null {
  if (fans.quiet || fans.starter !== left.id || fans.house !== left.house || verdict?.winner !== 'left') return null;
  const { name } = left;
  if (fans.ladle) return SONGS.soup(name);
  if (fans.againstPlume) return SONGS.upset(name);
  if (fans.missed >= SUPPORT.missed) return SONGS.return(name, fans.missed);
  if (fans.goose) return SONGS.gooseWon(name);
  if (verdict.by === 'unhorsing') return SONGS.off(name);
  if (passes.some(({ score }) => score.left < score.right)) return SONGS.comeback(name);
  return SONGS.win(name);
}
