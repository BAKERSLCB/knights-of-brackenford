// Seed 7000 at the stage, with only the four contracts extended. The generator can be copied into
// the corresponding tests/knights/ directory of an earlier checkout so that it writes that game's save.
import { writeFileSync } from 'node:fs';
import { CHECKS, newGame, nextWeek, saveOf, type Game } from '../../src/knights/game';
import { decodeSave, encodeSave } from '../../src/knights/save/envelope';

const g = newGame({ seed: 7000, name: 'Briarwood', colours: 'lastlight-teal' });
const knights = g.house.knights.map((k) => ({ ...k, contract: { signed: 1, until: 99 * 12 } }));
let game: Game = { ...g, house: { ...g.house, knights } };
while (game.house.season < 2 || game.house.week < 6) game = nextWeek(game);
const { summary, sections } = saveOf(game);
const save = encodeSave({ summary, revision: 1, savedAt: 1 }, new Map(Object.entries(sections).map(([k, v]) => [k, JSON.stringify(v)])));
if (decodeSave(save, CHECKS).status !== 'ok') throw new Error('Invalid stage save');
writeFileSync(process.argv[2]!, save);
