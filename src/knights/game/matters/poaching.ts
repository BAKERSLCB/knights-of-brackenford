// src/knights/game/matters/poaching.ts — somebody loyal has seen a rival house talking to one of yours, and tells you. Who, and with
// whom, is ../poaching.ts, and the words are src/knights/deals/poaching.ts.
import { CONTRACT_WORDS } from '../../contracts';
import { DEALS, POACH_WORDS as W } from '../../deals';
import { overallOf, turnOf } from '../../house';
import { houseName } from '../../neighbours';
import { lengthsOf, signed, termsFor } from '../contracts';
import { nowFor, poacherOf, stopsThere, talkOver, toldYou, whoTells } from '../poaching';
import { no, the, type Answer, type Matter } from './matter';

export const whisper: Matter = {
  id: 'whisper',
  callers: (game) => { const teller = whoTells(game); return teller ? [{ who: teller.id, about: [game.poaching.talk!.id], ends: true, pull: overallOf(teller) / 100 }] : []; },
  stands: (game, { about }) => { const { talk } = game.poaching; return !!talk && !talk.told && talk.id === about[0] && poacherOf(game, the(game, talk.id)) !== null; },
  scene(game, { who, about }) {
    const teller = the(game, who), k = the(game, about[0]), by = poacherOf(game, k)!, house = houseName(game, by), quiet = talkOver(game), owing = game.house.owed > 0;
    const n = Math.min(2, Math.max(...lengthsOf(k))) as 1 | 2, usual = owing ? null : termsFor(quiet, k, n, true), wage = usual && Math.max(k.wage + 1, Math.round(usual.wage * DEALS.poach.more)), crowns = nowFor(game, k, by), stops = stopsThere(game, k.id);
    const answers: Answer[] = [
      ...(usual && wage ? [{ say: W.more.say(CONTRACT_WORDS.seasons(n)), crowns: -usual.fee, more: W.more.terms(wage, k.wage), also: (g: Parameters<typeof talkOver>[0]) => talkOver(signed(g, the(g, k.id), { ...usual, wage })), then: W.more.then(k.name, house) }] : []),
      { say: W.confront.say(k.name), more: W.confront.odds(`${Math.round(100 * DEALS.poach.stops)}%`), marks: [no(k.id)], also: stops ? talkOver : toldYou, then: stops ? W.confront.stopped(k.name, house) : W.confront.stayed(k.name) },
      ...(crowns ? [{ say: W.sell.say(house), deal: { what: 'sell' as const, id: k.id, house: by, crowns }, also: talkOver, then: W.sell.then(k.name, house) }] : []),
      { say: W.pretend.say, more: W.pretend.more(k.name), also: toldYou, then: W.pretend.then(teller.name) },
    ];
    return { says: W.says[turnOf(game.house) % W.says.length]!(k.name, house), answers, never: { warning: W.never.warning(k.name), then: W.never.then(teller.name), also: toldYou } };
  },
};
