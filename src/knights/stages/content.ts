// src/knights/stages/content.ts — every word about the tour: the wagon, the road and the table. The numbers are in tuning.ts.
import type { CargoId } from '../tourney';

export const CARGO: Readonly<Record<CargoId, { name: string; does: string; without: string }>> = {
  joust: { name: 'Jousting kit', does: 'Saddles, shields, and more lances than you hope to need.', without: 'Nobody can enter the joust.' },
  armour: { name: 'Armour and clubs', does: 'For the melee and the castle. It rattles the whole way.', without: 'Nobody can enter the melee or the castle.' },
  bows: { name: 'Bows', does: 'For the parrot, and for hats.', without: 'Nobody can shoot at anything.' },
  smith: { name: 'The smith, and an anvil', does: 'Mends a cracked shield between two jousts. Hums.', without: 'What breaks stays broken all day.' },
  healer: { name: 'A healer', does: 'Gets anybody who was only a bit hurt back on their feet the same day.', without: 'Whoever is hurt sits out the rest, and some of next week.' },
  horse: { name: 'A spare horse', does: 'Stands about looking spare.', without: 'If a horse goes lame after a joust, that is the end of your joust.' },
  feast: { name: 'Supper for everybody', does: 'You lay the table for all eight houses. Good for your name, bad for your purse.', without: 'You eat at somebody else’s table.' },
  goods: { name: 'Things to sell', does: 'Turnips, eggs, and a very ugly rug. Somebody will want them.', without: 'No market money.' },
};

export const STAGE_WORDS = {
  nobody: 'The Grand Tourney', at: (house: string) => `${house}’s stage`, yours: 'Your own stage',
  secret: { title: 'A secret', pitch: 'The host won’t say. They are very pleased with themselves about it.' },
  no: {
    late: 'The wagon has gone', stage: 'There is no stage this week', space: (n: number) => `That is ${n} too many for one wagon`, home: 'You own this one. Nobody needs a wagon to cross a lawn',
    away: 'You stayed at home', road: 'Choose how you are going first', order: 'Something else is on first', alone: 'Only the joust: nothing else would fit on the horse', twice: (name: string) => `${name} has done enough for one day`,
    left: { joust: 'The jousting kit is at home', armour: 'The armour is at home', bows: 'The bows are at home' } as Readonly<Partial<Record<CargoId, string>>>,
    poor: (n: number) => `Supper for eight houses costs ${n} crowns`, drill: 'There is a stage this week', busy: 'They are not at home this week',
  },
  feast: 'Supper for eight houses, on the road', feastWent: 'People are still talking about supper',
  goods: 'Sold off the back of the wagon', best: 'Best house on the day', drill: 'Hard training',
  won: (place: string, points: number) => `${place}: your house was the best there, with ${points} points. The trophy is ugly and it is yours.`,
  took: (place: string, winner: string, yours: string, points: number) => `${place}: ${winner} went home the best house. Yours was ${yours}, with ${points === 1 ? '1 point' : `${points} points`}.`,
  missed: (place: string, winner: string) => `${place}: you stayed at home, and ${winner} went home the best house.`,
  champion: (points: number) => `The season is yours, with ${points} points. There is a cup, a song, and somebody has already dropped the cup.`,
  season: (winner: string, points: number, yours: string) => `${winner} won the season with ${points} points. Your house was ${yours}.`,
  prize: 'The season’s prize',
} as const;
