// src/knights/game/matters/pages.ts — a child who would like to be a page, and an old knight who would like to stay and shout at them.
import { STAT_NAMES } from '../../../art/knights';
import { CHILD_ASKS, LOCAL_ASKS, PAGE_WORDS as W } from '../../pages';
import { trait } from '../../people';
import { saidSo } from '../ageing';
import { asCoach, stayAsCoach, takeInPage, teachersFree, turnAwayPage, whyNotCoach } from '../pages';
import { isOpen } from '../opening';
import { settlerIn } from '../families';
import { grewUpAs } from '../souls';
import { ignored, lastCame, no, oneOf, PRICES, the, wages, yes, type Matter } from './matter';

export const askPage: Matter = {
  id: 'askPage',
  // They ask once, so they always get in.
  callers: (game) => (game.pages.asking && isOpen(game, 'court') ? [{ who: 'page', ends: true }] : []),
  scene(game) {
    const { name, id } = game.pages.asking!, teachers = teachersFree(game).slice(0, 2), own = grewUpAs(id);
    // Their family will remember what you said, if they are still here to.
    const home = own && settlerIn(game, own.family) ? own.family : null, glad = home ? { marks: [yes(home)] } : {}, sorry = home ? { marks: [no(home)] } : {};
    return {
      says: oneOf(game, ...(own ? LOCAL_ASKS : CHILD_ASKS)).split('{name}').join(name),
      answers: [
        ...teachers.map((t) => ({ say: W.teach(t.name), more: W.teachMore(name, STAT_NAMES[t.stat].toLowerCase(), t.traits.map((id) => trait(id).name)), ...glad, also: (g: typeof game) => takeInPage(g, t.id), then: W.teachThen(name, t.name) })),
        ...(teachers.length < 2 ? [{ say: W.sweep, more: W.sweepMore(name), ...glad, also: (g: typeof game) => takeInPage(g, null), then: W.sweepThen(name) }] : []),
        { say: W.no, more: own ? W.noFarm(name) : W.noMore(name), ...sorry, also: turnAwayPage, then: W.noThen(name) },
      ],
      never: { warning: W.never.warning(name), then: own ? W.never.home(name) : W.never.then(name), ...(home ? { marks: [ignored(home)] } : {}), also: turnAwayPage },
    };
  },
};

export const askCoach: Matter = {
  id: 'askCoach',
  callers(game) {
    if (!isOpen(game, 'court') || !isOpen(game, 'pages') || game.pages.staying) return [];
    // Not on the morning they say they are stopping: that is a conversation of its own.
    const told = new Set(saidSo(game).map((k) => k.id));
    return game.house.knights.filter((k) => whyNotCoach(game, k.id) === null && !told.has(k.id) && !lastCame(game, 'askCoach', k.id)).slice(0, 1).map((k) => ({ who: k.id, pull: 3 }));
  },
  stands: (game, { who }) => game.pages.staying === null && whyNotCoach(game, who) === null,
  scene(game, { who }) {
    const k = the(game, who), c = asCoach(game, k);
    return {
      says: W.asks,
      answers: [
        { say: W.stay, more: W.stayMore(k.name, c.pay, STAT_NAMES[c.stat].toLowerCase(), game.pages.coach?.name ?? null), marks: [yes(who)], also: (g) => { const done = stayAsCoach(g, who); return done.ok ? done.game : g; }, then: W.stayThen(k.name) },
        { say: W.gold, crowns: -wages(k, PRICES.farewell), marks: [yes(who)], then: W.goldThen(k.name) },
        { say: W.shush, marks: [no(who)], then: W.shushThen(k.name) },
      ],
      never: { warning: W.notNow.warning(k.name), then: W.notNow.then(k.name) },
    };
  },
};
