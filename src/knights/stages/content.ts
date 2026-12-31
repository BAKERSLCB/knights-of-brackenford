// src/knights/stages/content.ts — every word about the tour: the wagon, the road and the table. The numbers are in tuning.ts.
import type { CargoId, CompetitionId } from '../tourney';
import { STAGES } from './tuning';

export const CARGO: Readonly<Record<CargoId, { name: string; does: string; without: string }>> = {
  joust: { name: 'Jousting kit', does: 'Saddles, shields, and more lances than you hope to need.', without: 'Nobody can enter the joust.' },
  armour: { name: 'Armour and clubs', does: 'For anything on foot: the melee, the castle, one against one, pairs, and anything with teeth. It rattles the whole way.', without: 'Nobody can enter anything on foot.' },
  bows: { name: 'Bows', does: 'For the parrot, and for hats.', without: 'Nobody can shoot at anything.' },
  smith: { name: 'The smith and anvil', does: 'Mends a cracked shield between two jousts. Hums.', without: 'What breaks stays broken all day.' },
  healer: { name: 'A healer', does: 'Gets anybody who was only a bit hurt back on their feet the same day.', without: 'Whoever is hurt sits out the rest, and some of next week.' },
  horse: { name: 'A spare horse', does: 'If one goes lame after a joust, you can still ride.', without: 'If a horse goes lame after a joust, that is the end of your joust.' },
  feast: { name: 'Supper for everybody', does: `Costs ${STAGES.feast.crowns} crowns. Earns ${STAGES.feast.renown} renown if supper gets there.`, without: 'You eat at somebody else’s table.' },
  goods: { name: 'Things to sell', does: `Turnips, eggs and a very ugly rug. Worth ${STAGES.goods} crowns if they get there.`, without: 'No market money.' },
  chariot: { name: 'The chariot', does: 'In pieces, with the horses walking behind. Somebody has numbered the pieces.', without: 'Nobody can enter the chariots.' },
};

/** An event in one word, for a line that adds up several. */
export const SHORT: Readonly<Partial<Record<CompetitionId, string>>> = { lists: 'joust', grand: 'joust', melee: 'melee', castle: 'castle', popinjay: 'popinjay', pies: 'pies', dragons: 'dash', poetry: 'poetry', hats: 'hats', chariots: 'chariots', foot: 'last one standing', pairs: 'pairs', beasts: 'beasts' };

export const STAGE_WORDS = {
  nobody: 'The Grand Tourney', at: (host: string) => `${host}’s stage`, yours: 'Your own stage',
  secret: { title: 'A secret', pitch: 'The host won’t say. They are very pleased with themselves about it.' },
  no: {
    late: 'The wagon has gone', stage: 'There is no stage this week', space: (n: number) => `That is ${n} too many for one wagon`, home: 'You own this one. Nobody needs a wagon to cross a lawn',
    away: 'You stayed at home', road: 'Choose how you are going first', order: 'Something else is on first', alone: 'Only the joust: nothing else would fit on the horse', twice: (name: string) => `${name} has done enough for one day`,
    left: { joust: 'The jousting kit is at home', armour: 'The armour is at home', bows: 'The bows are at home', chariot: 'The chariot is at home' } as Readonly<Partial<Record<CargoId, string>>>,
    poor: (n: number) => `Supper for eight houses costs ${n} crowns`, drill: 'There is a stage this week', busy: 'They are not at home this week',
  },
  feast: 'Supper for eight houses, on the road', feastWent: 'People are still talking about supper',
  stabling: 'Stabling, with a receipt',
  goods: 'Sold off the back of the wagon', best: 'Best house on the day', drill: 'Hard training',
  won: (place: string, points: number) => `${place}: your house was the best there, with ${points} points.`,
  took: (place: string, winner: string, yours: string, points: number) => `${place}: ${winner} went home the best house. Yours was ${yours}, with ${points === 1 ? '1 point' : `${points} points`}.`,
  missed: (place: string, winner: string) => `${place}: you stayed at home, and ${winner} went home the best house.`,
  champion: (points: number) => `The season is yours, with ${points} points. There is a cup, a song, and somebody has already dropped the cup.`,
  season: (winner: string, points: number, yours: string) => `${winner} won the season with ${points} points. Your house was ${yours}.`,
  prize: 'The season’s prize',
  /** The morning cup. */
  cup: {
    who: 'It teaches as much as any joust and tires them a third as much. The lances are the host’s, and cork, and everybody lands on a quilt, so nothing breaks and nobody is hurt. It is one of the two things they can do today. Winning is worth 3 renown. It is over once the first event starts.',
    closed: 'It is over once the first event starts.', evening: 'It is held in the morning, so your evening in camp is gone once somebody goes in.', ride: 'Ride it yourself', send: (name: string) => `Send ${name}`, pick: 'Who goes in for the cup?', aged: (age: number, legs: string) => `Aged ${age}. ${legs}. You hear how it went`,
    won: (name: string) => `${name} won the boots, and has not stopped squeaking since.`, final: (name: string, rival: string) => `${name} lost the final to ${rival}, by a squeak.`, out: (name: string, rival: string) => `${name} was out in the first round, to ${rival}.`,
    saw: 'Worth knowing:', could: (name: string, age: number, house: string, could: number) => `${name} of ${house} is ${age}, and could reach ${could}.`, rider: (could: number) => `Seen at a morning cup. Could reach ${could}.`,
    known: (name: string) => `${name} has won two morning cups this season, and people have started asking what they would cost.`, isKnown: 'Won two morning cups this season, so they cost more.',
    needs: 'There is a morning cup for one rider under twenty.', old: 'Twenty or over',
  },
  /** The best jouster of the season, and the gold plume. */
  plume: {
    title: 'The best jouster', how: 'A point for every joust won, two at the Grand Tourney, and one more for putting somebody on the grass. Whoever leads after the Grand Tourney wears a gold plume all next season.',
    none: 'Nobody has won a joust yet.', yours: 'yours', record: (won: string, falls: number) => `${won}${falls ? `, ${falls} on the grass` : ''}`,
    prize: 'The gold plume', wears: 'Wears the gold plume for the best jouster of last season.', rates: (place: string, points: string) => `${place} of all the jousters, with ${points}.`,
    won: (name: string, points: string) => `${name} is the best jouster of the season, with ${points}, and has a gold plume to prove it. It has already been in the soup.`,
    lost: (name: string, house: string, points: string) => `${name} of ${house} is the best jouster of the season, with ${points}, and has a gold plume to prove it.`,
    card: { headline: 'The gold plume!', under: (name: string, points: string) => `${name} is the best jouster in the land, with ${points}. Nobody else may wear one until next year.`, alt: (name: string) => `${name} on the top step in a gold plume, in front of a full crowd.`, occasion: 'Best jouster of the season' },
  },
  // ── The page ──
  best_: (n: number) => (n === 1 ? 'best at one stage' : `best at ${n} stages`), next: 'Next',
  final: {
    houses: (won: string, lost: string, up: number) => `${won} beat ${lost} in the final, with ${up} still standing.`,
    joust: (won: string, lost: string, a: number, b: number) => `${won} beat ${lost} in the final, ${a} to ${b}.`,
    floored: (won: string, lost: string) => `${won} was the last one standing. ${lost} was the other one.`, yielded: (won: string, lost: string) => `${lost} gave up, and ${won} was the last one standing.`, judged: (won: string, lost: string) => `Nobody would fall over, so the judges gave it to ${won} over ${lost}.`,
    fell: (won: string, lost: string) => `${won} put ${lost} on the grass in the final.`,
    walkover: (won: string, lost: string) => `${won} won the final by turning up. ${lost} had no horse left.`,
    ranked: (won: string, second: string) => `${won} won it, and ${second} came second.`, won: (who: string) => `${who} won it.`,
  },
  /** Where the points came from. `points` is what going out now is worth, and `all` is what winning the lot is. */
  score: {
    ahead: (won: number, points: string, all: string) => (won === 0 ? `Win three in a row to take it, and ${all}. Lose this one and you go home with ${points}.` : won === 1 ? `One down, two to go. Lose this one and you go home with ${points}. Win both for ${all}.` : `This is the final. Win it for ${all}. Lose it and you go home with ${points}.`),
    how: { won: 'won it', final: 'lost the final', semi: 'out in the semi-final', first: 'out in the quarter-final' }, yours: (how: string) => `You: ${how}.`, away: 'You weren’t in this one.',
    earned: (points: string, all: string) => `${points} for your house. Winning all three was worth ${all}.`, earnedAll: (points: string) => `${points} for your house, and nobody could have had more.`, ranked: (points: string) => `${points} for your house.`,
    only: 'The joust is the only event at this one, for all eight houses. There is something new at the next.', onlyWas: 'The joust was the only event, so everybody’s points came from that.',
    from: 'Everybody could enter the same events. This is what each house took from them.',
    lame: (name: string, round: string, rival: string) => `${name} won the ${round}, and then the horse went lame. There was no other to ride, so ${rival} went through without a joust. A spare horse on the wagon stops this happening.`,
  },
  page: {
    load: 'Your wagon', edit: 'Edit load', useLoad: 'Done', packed: 'Packed', needed: 'Needed', packIt: 'Pack', makeRoom: (n: string) => `Free ${n}`,
    renown: (n: number) => `The winner also earns ${n} renown.`, unload: 'Tap a packed item to take it off.',
    needs: (kit: string) => `Needs ${kit}`, missed: (events: string) => `You’ll miss ${events}.`, noRace: 'Needs a sound cart', winner: 'To win', skip: 'Skip this stage',
    ready: (free: number, tired: number) => `${free} free${tired ? ` · ${tired} tired` : ''}`, atHome: 'Stay at home?',
    how: 'How are you going?', on: 'What’s on', table: 'The season', day: 'The day so far', done: 'How it ended', go: 'Set off', stay: 'Stay at home', sit: 'Sit this one out', who: 'Choose who goes', noCart: 'There’s a chariot race here.', home: 'Home',
    pack: (used: number, all: number) => `${used} of ${all} spaces`, empty: 'An empty wagon gets there first, and then what?', points: 'Every point counts for the season.',
    double: 'Everything counts double here.', fit: (n: number, tired: number) => `${n === 1 ? '1 knight is' : `${n} knights are`} free to go${tired ? `, and ${tired} of them ${tired === 1 ? 'is' : 'are'} tired` : ''}.`,
    twice: 'Anybody can do two events in a day, but they do the second one tired.', yours: 'They are all coming to you. You have everything here already, and nobody has to pack.', open: 'Open the gates',
    stabling: (n: number) => `Stabling for the horses: ${n} crowns.`, ground: 'The ground',
    unbooked: 'Nobody has sent the invitations, so there will be no gate money. They are coming anyway.',
  },
  ways: {
    wagon: { label: 'Take the wagon', pitch: 'You choose who comes. What isn’t on the wagon stays at home.' },
    alone: { label: 'Send one jouster', pitch: 'One knight, one horse, and only the joust. Everybody else has the week at home.' },
    home: { label: 'Stay at home', pitch: 'No points, and nobody minds. The others hold it without you.' },
  },
  week: {
    title: 'A week at home', next: (n: number, place: string) => `${place} is ${n === 1 ? 'next week' : `in ${n} weeks`}.`, none: 'That was the last of the tour.', secret: 'and something nobody will talk about',
    drill: 'Who trains hard?', drillPitch: 'They learn much faster, and they get tired instead of rested. Everybody else puts their feet up.', on: 'Training hard', off: 'Resting', quests: 'The quest board', calendar: 'The calendar',
  },
} as const;
