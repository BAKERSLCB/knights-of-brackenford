// src/knights/game/matters/bids.ts — a house wants to buy one of your knights, who has come to tell you, and Perkin with the answer
// about somebody else's. Who, and for how much, is ../bids.ts, and the words are src/knights/deals/court.ts.
import { ASK_WORDS, BID_WORDS as W, DEALS } from '../../deals';
import { atHome, turnOf } from '../../house';
import { isRestless, loyaltyWord } from '../../loyalty';
import { houseName, lordAt, warm } from '../../neighbours';
import { askMore, bidFor, costsAfterDark, heard, settled, wouldListen, wouldSay } from '../bids';
import { comesAfterDark } from '../deals';
import { houseOfRider, rivalsOf } from '../houses';
import { refusesPromise } from '../promises';
import type { Game } from '../systems';
import { ignored, no, the, yes, type Answer, type Matter } from './matter';

const share = (n: number): string => `${Math.round(100 * n)}%`;
/** Lady Blunt makes one honest offer. Ask for more and there isn't one. */
const isHonest = (game: Game, house: string): boolean => rivalsOf(game).find((h) => h.house === house)?.style === 'blunt';

export const bid: Matter = {
  id: 'bid',
  callers: (game) => game.bids.open.filter((b) => b.turn === turnOf(game.house) && atHome(game.house).some((k) => k.id === b.id)).map((b) => ({ who: b.id, ends: true })),
  stands: (game, { who }) => bidFor(game, who) !== undefined,
  scene(game, { who }) {
    const k = the(game, who), b = bidFor(game, who)!, house = houseName(game, b.house), over = (g: Game): Game => settled(g, who), sour = isRestless(k.loyalty), honest = isHonest(game, b.house);
    const { more } = DEALS, how = wouldSay(game, b);
    const answers: Answer[] = [
      { say: W.sell.say(k.name), deal: { what: 'sell', id: who, house: b.house, crowns: b.crowns }, ...(honest ? { more: W.sell.honest } : {}), also: over, then: W.sell.then(k.name, house) },
      ...(b.asked || honest ? [] : [{ say: W.more.say(b.more), more: W.more.odds(share(more.pays), share(more.walks)), back: true as const, also: (g: Game) => askMore(g, who), then: how === 'walked' ? W.more.then.walked(house, k.name) : W.more.then[how] }]),
      { say: W.no.say, marks: [sour ? no(who) : yes(who)], also: over, then: sour ? W.no.sour(k.name) : W.no.then(k.name) },
      ...(refusesPromise(game, who, 'stay') ? [] : [{ say: W.stay.say(k.name), promise: 'stay' as const, also: over, then: W.stay.then(k.name) }]),
    ];
    return {
      says: b.asked === 'more' ? W.paysMore(house, b.crowns) : b.asked === 'less' ? W.noMore(house, b.crowns) : W.says[loyaltyWord(k.loyalty.now)](house, b.crowns), answers,
      never: { warning: W.never.warning(house), then: W.never.then(house, k.name), ...(sour ? { marks: [ignored(who)] } : {}), also: over },
    };
  },
};

export const askedAbout: Matter = {
  id: 'askedAbout',
  callers: (game) => (game.bids.asked?.answer ? [{ who: 'perkin', ends: true }] : []),
  stands: (game) => { const a = game.bids.asked; return !!a?.answer && houseOfRider(game, a.id) === a.house; },
  scene(game) {
    const { id, house, answer } = game.bids.asked!, C = ASK_WORDS.court, lord = lordAt(game, house)!.name, { name } = rivalsOf(game).flatMap((h) => h.riders).find((r) => r.id === id)!, never = { ...C.never, also: heard };
    if ('crowns' in answer!) return { says: C.yes(lord, answer.crowns, name), never, answers: [{ say: C.pay.say, deal: { what: 'buy', id, crowns: answer.crowns }, also: heard, then: C.pay.then(name) }, { ...C.dear, also: heard }] };
    const { pie } = DEALS.ask, { tempt } = C, listens = answer!.no !== 'last' && answer!.no !== 'them' && wouldListen(game, id), crowns = costsAfterDark(game, id);
    return {
      says: C.no[answer!.no](lord, name), never,
      answers: [{ ...C.fine, also: heard },
        { say: C.pie.say, more: C.pie.more(lord), crowns: -pie.crowns, also: (g) => heard({ ...g, neighbours: warm(g.neighbours, house, pie.feeling) }), then: C.pie.then(lord) },
        ...(listens ? [{ say: tempt.say(name), deal: { what: 'tempt' as const, id, crowns }, more: tempt.more(share(DEALS.tempt.works), crowns, lord), also: heard, then: comesAfterDark(game, id) ? tempt.came(name) : tempt.stayed(name, lord) }] : [])],
    };
  },
};
