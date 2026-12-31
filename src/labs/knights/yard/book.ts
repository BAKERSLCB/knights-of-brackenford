// One book per kind. A sale changes which yard a name is in, never the family tree.
import { paddock, ride } from '../../../art/knights/yard';
import { help, PLACES, placeName, type Place } from './field';
import { act, animalPic, list, naming, p, pick, row, type Desk, type Page } from './parts';
import { trail } from './trailPages';
import { YARD as T } from './tuning';
import type { Animal, Lesson, Pair, Species, Yard } from './types';
import { FAMILY, HABIT, kind, titleOf, WHY } from './words';
import { breed, find, nameProblem, owned, practice, rooms, sell, skill, teach, unavailable, unrelated, whyNotPair } from './yard';

const giftLine = (a: Animal, trained = false): string => {
  const values = trained ? [skill(a, 0), skill(a, 1)] : a.gifts;
  return FAMILY[a.species].skills.map((name, i) => name + ' ' + values[i]).join(' · ');
};
function kin(y: Yard, a: Animal): string {
  if (a.parents) return a.parents.map((id) => find(y, id)!.name).join(' & ');
  return a.borrowed ? WHY.borrowed : 'No recorded parents';
}
function status(y: Yard, a: Animal): string {
  if (a.sale) return 'Sold to ' + a.sale.buyer;
  return unavailable(y, a) ?? kind(a);
}
function space(y: Yard, species: Species): string {
  const { used, limit } = rooms(y, species);
  return `${used} of ${limit} ${FAMILY[species].shelter}`;
}

function pupils(y: Yard, species: Species) {
  return y.animals.filter((a) => a.species === species && owned(a));
}
export function home(species: Species): Page {
  return (desk) => {
    const { y } = desk, all = pupils(y, species), young = all.find((a) => a.young);
    if (young) return lesson(young.id)(desk);
    const ready = all.filter((a) => !unavailable(y, a));
    for (const a of ready) {
      const b = ready.find((p) => unrelated(y, a, p));
      if (b) return choose([a.id, b.id])(desk);
    }
    return book(species)(desk);
  };
}
export const menagerie: Page = (d) => {
  const { y, open } = d;
  const first = (species: Species) => pupils(y, species)[0] ?? y.animals.find((a) => a.species === species)!;
  const packs = (['hound', 'falcon'] as const).map((species) => {
    const group = pupils(y, species), waiting = group.find((a) => a.young);
    const title = species === 'hound' ? 'Hounds' : 'Falcons';
    const info = !group.length ? 'No residents' : waiting ? 'Teach ' + waiting.name : species === 'hound' ? 'Track by scent' : 'Scout from above';
    return pick(title + ' ›', info, () => open(home(species)), { picture: animalPic(first(species)), disabled: !group.length });
  });
  const [dog, bird] = [pupils(y, 'hound')[0], pupils(y, 'falcon')[0]];
  const featured = dog ?? bird;
  return {
    title: 'The menagerie', art: paddock(featured, dog ? bird : undefined),
    caption: space(y, 'hound'), note: 'Hounds thrive in the wood. Falcons can see across the marsh.',
    body: [row(...packs), p('Choose a kind to raise a youngster, or open the animal book to try a companion in the field.')],
    tools: [act('Next week', d.next)], actions: [act('Animal book', () => open(book('hound')), true)],
  };
};

const bookTools = (d: Desk, species: Species) => [
  act(titleOf(species), () => d.open(book(species))),
  act('Next week', d.next),
];

export function book(species: Species, show?: string): Page {
  return ({ y, open, visit, view, next }) => {
    const stable = species === 'horse';
    const all = y.animals.filter((a) => (a.species === 'horse') === stable);
    const entries = [...all].sort((a, b) => Number(owned(b)) - Number(owned(a)) || b.born - a.born);
    const first = entries.find((a) => !a.sale && a.id === show) ?? entries.find((a) => !a.sale);
    const another = all.filter((a) => !unavailable(y, a));
    const ready = another.some((a) => another.some((b) => a.species === b.species && unrelated(y, a, b)));
    return {
      title: titleOf(species), art: paddock(first), caption: space(y, species),
      note: ready ? 'Choose a name to see the family or consider a sale.' : 'A pair needs two unrelated adults, rested and at home.',
      body: [list(...entries.map((a) => pick(a.name, status(y, a), () => open(profile(a.id)), { picture: animalPic(a) })))],
      tools: [act('Next week', next)], actions: [act(stable ? 'Choose a pair' : 'Menagerie', () => visit(view), true, stable && !ready)],
    };
  };
}

export function profile(id: string): Page {
  return (desk) => {
    const { y, open } = desk, a = find(y, id)!, { species } = a, f = FAMILY[species];
    if (a.young) return lesson(id)(desk);
    const sale = a.sale, actions = [];
    if (!unavailable(y, a)) actions.push(act('See offer', () => open(offer(id))));
    if (species !== 'horse' && !unavailable(y, a)) actions.push(act('Field test', () => open(fieldTest(id, species === 'hound' ? 'wood' : 'marsh')), true));
    else if (a.lesson !== undefined && species === 'horse') actions.push(act(a.sale ? 'Replay ride' : 'Test ride', () => open(comparison(id, a.lesson!)), true));
    else if (!unavailable(y, a)) {
      const b = pupils(y, species).find((p) => !unavailable(y, p) && unrelated(y, p, a));
      if (b) actions.push(act('Find a mate', () => open(choose([a.id, b.id])), true));
    }
    return {
      title: a.name, art: paddock(a), caption: kind(a) + ' · ' + a.coat, note: HABIT[a.habit],
      body: [
        p(giftLine(a, true), 'yd-bright'),
        p(a.lesson === undefined ? 'No lessons yet.' : f.skills[a.lesson] + ' +' + T.bonus + ' from practice.'),
        p('Parents · ' + kin(y, a)),
        ...(a.parents ? [row(...a.parents.map((pid) => act(find(y, pid)!.name, () => open(profile(pid)))))] : []),
        ...(sale ? [p(`Sold to ${sale.buyer} for ${sale.crowns} crowns in week ${sale.week}.`, 'yd-good')] : unavailable(y, a) ? [p(unavailable(y, a)!)] : []),
      ],
      tools: bookTools(desk, species), actions,
    };
  };
}

function choose(pair: Pair): Page {
  return (d) => {
    const { y, open } = d, [a, b] = pair.map((id) => find(y, id)!), { species } = a;
    const f = FAMILY[species], why = whyNotPair(y, pair), kinds = [...new Set([kind(a), kind(b)])];
    const range = (i: Lesson) => {
      const lo = Math.min(a.gifts[i], b.gifts[i]), hi = Math.max(a.gifts[i], b.gifts[i]);
      return f.skills[i] + ' ' + (lo === hi ? String(lo) : lo + '–' + hi);
    };
    return {
      title: 'Raise a ' + f.baby, art: paddock(a, b), caption: space(y, species),
      note: `The ${f.baby} takes one gift from each parent. Tap a name to change the pair.`,
      body: [
        row(...[a, b].map((p, i) => pick(p.name + ' ›', kind(p), () => open(replace(pair, i)), { picture: animalPic(p), label: 'Change ' + p.name }))),
        p('Possible gifts · ' + range(0) + ' and ' + range(1), 'yd-bright'),
        p(kinds.join(' or ') + ' · ' + T.pair[species] + ' crowns · 1 week'),
        ...(why ? [p(why, 'yd-warn')] : []),
      ],
      tools: bookTools(d, species),
      actions: [act('Review pair', () => open(review(pair)), true, !!why)],
    };
  };
}
function replace(pair: Pair, index: number): Page {
  return ({ y, open }) => {
    const still = find(y, pair[1 - index]!)!, selected = find(y, pair[index]!)!;
    const cards = y.animals.filter((a) => a.species === still.species && !a.sale && a !== still).map((a) => {
      const problem = unavailable(y, a) ?? (!unrelated(y, a, still) ? WHY.kin : '');
      return pick(a.name, problem || giftLine(a), () => open(choose(index ? [still.id, a.id] : [a.id, still.id])),
        { chosen: a === selected, disabled: !!problem, picture: animalPic(a) });
    });
    return {
      title: 'A mate for ' + still.name, art: paddock(still), caption: giftLine(still), note: HABIT[still.habit],
      body: [list(...cards)], actions: [act('Back', () => open(choose(pair)))],
    };
  };
}
function review(pair: Pair): Page {
  return ({ y, open, change }) => {
    const [a, b] = pair.map((id) => find(y, id)!), price = T.pair[a.species], birth = y.week + T.weeksToBirth;
    const confirm = (): void => {
      const next = breed(y, pair);
      if (next !== y) change(next, lesson(next.animals[next.animals.length - 1]!.id));
    };
    return {
      title: 'Book the pair?', art: paddock(a, b), caption: space(y, a.species) + ' · 1 more needed',
      note: `Both parents rest until week ${birth + T.rest}. The youngster will need one week of lessons.`,
      body: [p(a.name + ' · ' + kin(y, a)), p(b.name + ' · ' + kin(y, b)),
        p(`A ${FAMILY[a.species].baby} arrives in week ${birth}.`, 'yd-bright'),
        p(`Pay ${price} crowns. You’ll have ${y.crowns - price} left.`)],
      actions: [act('Back', () => open(choose(pair))), act('Breed • ' + price, confirm, true)],
    };
  };
}

function lesson(id: string): Page {
  return ({ y, change, open }) => {
    const a = find(y, id)!, f = FAMILY[a.species], input = naming(a.name, T.nameLength), error = p('', 'yd-warn');
    const teachThis = (i: Lesson): void => {
      const next = teach(y, id, input.value, i);
      if (next !== y) change(next, a.species === 'horse' ? comparison(id, i) : fieldTest(id, a.species === 'hound' ? 'wood' : 'marsh'));
      else {
        error.textContent = nameProblem(y, input.value, id) ?? WHY.unnamed;
        input.focus();
      }
    };
    return {
      title: 'Name your ' + f.baby, art: paddock(a), caption: kin(y, a) + ' · ' + kind(a),
      note: giftLine(a) + '. ' + HABIT[a.habit],
      body: [input, error, p(`One lesson to graduate in week ${y.week + T.weeksToTeach}. Pick a skill.`, 'yd-bright'),
        row(...([0, 1] as const).map((i) => pick(f.skills[i] + ' +' + T.bonus, f.lessons[i], () => teachThis(i))))],
      actions: [act('Decide later', () => open(book(a.species)))],
    };
  };
}
function fieldTest(id: string, place: Place): Page {
  return (d) => {
    const { y, open } = d, a = find(y, id)!;
    const diff = (where: Place) => '+' + help(a, where, 'bait') + ' bait · +' + help(a, where, 'net') + ' net';
    return {
      title: a.name + ' in the field', art: paddock(a), caption: kind(a) + ' · ' + giftLine(a, true),
      note: HABIT[a.habit],
      body: [p('Extra chances in 100. Going alone adds nothing.'),
        row(...PLACES.map((where) => pick(placeName[where], diff(where), () => open(fieldTest(id, where)), { chosen: where === place }))),
        p(FAMILY[a.species].skills[0] + ' helps with bait. ' + FAMILY[a.species].skills[1] + ' helps with nets.', 'yd-bright')],
      tools: bookTools(d, a.species),
      actions: [act('Family', () => open(profile(id))), act('Take on trail', () => d.visit('trail', trail(id, place)), true)],
    };
  };
}
function comparison(id: string, course: Lesson): Page {
  return (d) => {
    const { y, open } = d, a = find(y, id)!, { before, after } = practice(a, course);
    return {
      title: a.name + (a.sale ? ' · Replay' : ' graduates'), art: ride(a.coat, before, after, course === 1), ride: true,
      caption: 'Torra’s test ride · ' + (course === 0 ? 'Straight' : 'Bends'),
      note: 'The white mark shows where ' + a.name + ' would be without the lesson.',
      body: [p(giftLine(a, true) + ' · ' + FAMILY.horse.skills[a.lesson!] + ' lesson', 'yd-bright'),
        row(...['Straight', 'Bends'].map((name, i) => pick(name, FAMILY.horse.skills[i]!, () => open(comparison(id, i ? 1 : 0)), { chosen: i === course }))),
        p(`Before ${before.toFixed(1)} s · Now ${after.toFixed(1)} s`),
        p(before === after ? 'Same time here. Try the other course.' : `${(before - after).toFixed(1)} s quicker with the lesson.`, 'yd-good')],
      tools: bookTools(d, a.species),
      actions: [act('Family', () => open(profile(id))), ...(a.sale ? [] : [act('See offer', () => open(offer(id)), true)])],
    };
  };
}
function offer(id: string): Page {
  return ({ y, open, change }) => {
    const a = find(y, id)!, f = FAMILY[a.species];
    const take = (): void => { const next = sell(y, id); if (next !== y) change(next, profile(id)); };
    return {
      title: f.buyer + ' offers ' + a.worth, art: paddock(a), caption: a.name + ' · ' + kind(a), note: f.offer,
      body: [p(`Sell ${a.name} for ${a.worth} crowns? You’ll have ${y.crowns + a.worth}.`, 'yd-bright'),
        p(`${a.name} leaves your yard for good. The family stays in the book.`)],
      actions: [act('Keep', () => open(profile(id))), act('Sell • ' + a.worth, take, true)],
    };
  };
}
