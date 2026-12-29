// src/knights/game/matters/exile.ts — somebody whose house has fallen comes to see you, once. They may have a good idea whose fault it was.
import { FALLS_WORDS } from '../../falls';
import { exileCame, exileNow, lastExile, lostBy } from '../falls';
import type { Matter } from './matter';

const W = FALLS_WORDS.exile;
export const exile: Matter = {
  id: 'exile',
  callers: (game) => (exileNow(game) ? [{ who: 'exile', ends: true }] : []),
  stands: (game) => exileNow(game) !== null,
  scene(game) {
    const f = lastExile(game)!, was = lostBy(f);
    return {
      says: (f.pushed ? W.blames : W.says)(was),
      answers: [
        { say: W.stay, crowns: -40, renown: 6, also: exileCame, then: W.stayThen },
        { say: W.work, more: W.workMore, renown: 1, also: exileCame, then: W.workThen },
        { say: W.go, renown: -3, also: exileCame, then: W.goThen },
      ],
      never: { warning: W.warning, renown: -2, also: exileCame, then: W.never },
    };
  },
};
