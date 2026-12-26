// Reproduce the late-season fork from the loop study with today's actual calendar, riders and gear.
import type { Game } from '../../src/knights/game';
import { play, PLANS } from './gameBots';

export function lastMonday(): Game {
  let view: Game | undefined;
  play(332599, 1, PLANS.sensible, undefined, undefined, {
    after() {},
    week(game) {
      if (game.house.week === 11) view = game;
      return game;
    },
  });
  if (!view) throw Error('No invitation week');
  return view;
}
