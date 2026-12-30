// src/knights/game/matters/former.ts — somebody who used to be yours, left as a friend, and would like to finish where they started.
import { FORMER_WORDS } from '../../rivals';
import { welcomeBack, formerKnight, formerKnights, returnTerms, wouldComeBack } from '../former';
import { oneOf, type Matter } from './matter';

const W = FORMER_WORDS.back;
export const askBack: Matter = {
  id: 'askBack',
  callers: (game) => formerKnights(game).filter((r) => wouldComeBack(game, r)).map((r) => ({ who: r.id, pull: 3 })),
  stands: (game, { who }) => { const r = formerKnight(game, who); return r !== undefined && wouldComeBack(game, r); },
  scene(game, { who }) {
    const r = formerKnight(game, who)!, { wage, usual, seasons } = returnTerms(game, r);
    return {
      says: oneOf(game, ...W.says),
      answers: [
        { say: W.yes, more: W.costs(wage, usual, seasons > 1 ? 'next season' : 'this season'), also: (g) => welcomeBack(g, who), then: W.then(r.name) },
        { say: W.no, renown: -1, then: W.noThen(r.name) },
      ],
      never: { warning: W.warning, renown: -1, then: W.never(r.name) },
    };
  },
};
