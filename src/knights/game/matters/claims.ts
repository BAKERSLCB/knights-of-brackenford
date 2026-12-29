// src/knights/game/matters/claims.ts — another house has claimed some of your land, and has sent a herald to say so. You can meet them,
// pay them or give in. Say nothing, and their champion comes anyway.
import { CLAIM_WORDS, CLAIMS } from '../../claims';
import { FAMILY_WORDS } from '../../families';
import { turnOf } from '../../house';
import { againstYou, boughtOff, giveUp, theirClaim } from '../claims';
import type { Matter } from './matter';

const W = CLAIM_WORDS.court;
export const landClaim: Matter = {
  id: 'landClaim',
  callers: (game) => (againstYou(game)?.heard === turnOf(game.house) ? [{ who: 'perkin', ends: true }] : []),
  stands: (game) => againstYou(game) !== null,
  scene(game) {
    const a = againstYou(game)!, plot = FAMILY_WORDS.on(a.plot);
    return {
      says: W.says(theirClaim(game, a), plot),
      answers: [
        { say: W.ride, more: W.rideMore, then: W.rideThen },
        { say: W.pay, more: W.payMore, crowns: -CLAIMS.payOff, also: boughtOff, then: W.payThen },
        { say: W.give, more: W.giveMore(plot), also: (g) => { const done = giveUp(g); return done.ok ? done.game : g; }, then: W.giveThen },
      ],
      never: { warning: W.warning, then: W.never },
    };
  },
};
