// src/knights/game/matters/demands.ts — somebody comes to say that everybody is coming. There is never an uprising without this first.
import { FAMILIES, FAMILY_WORDS, isFamilyId } from '../../families';
import { UNREST, UNREST_WORDS as W } from '../../trouble';
import { barrelCosts, lightDues, metHalfway, nameTheDay, soreNow, spokesman, unrestNow } from '../uprising';
import { ignored, no, yes, type Answer, type Matter } from './matter';

export const demands: Matter = {
  id: 'demands',
  callers: (game) => { const who = spokesman(game); return who ? [{ who, ends: true }] : []; },
  stands: (game, { who }) => isFamilyId(who) && !game.trouble.uprising,
  scene(game, { who }) {
    if (!isFamilyId(who)) throw new Error(`No family called ${who}`);
    const sore = [...new Set([who, ...soreNow(game)])], { of } = unrestNow(game), name = FAMILY_WORDS.up(FAMILIES[who].name), { notice } = UNREST;
    const lower: Answer[] = game.estate.dues === 'light' ? [] : [{ say: W.lower, more: W.lowerMore, marks: [{ ...yes(...sore), weight: 2 }], also: (g) => metHalfway(lightDues(g)), then: W.lowerThen }];
    return {
      says: W.says(name, sore.length, Math.max(of, sore.length), notice),
      answers: [...lower, { say: W.purse, more: W.purseMore, crowns: -barrelCosts(game) * 2, marks: [{ ...yes(...sore), weight: 2 }], also: metHalfway, then: W.purseThen }, { say: W.go, more: W.goMore(notice), marks: [no(...sore)], also: (g) => nameTheDay(g, who), then: W.goThen }],
      never: { warning: W.never(notice), then: W.neverThen(name, notice), marks: [ignored(...sore)], also: (g) => nameTheDay(g, who) },
    };
  },
};
