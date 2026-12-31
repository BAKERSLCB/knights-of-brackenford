// One ticket, then two calls in the clearing. Only the return settles that week's bill.
import { KNIGHTS } from '../../../art/knights/roster';
import { expedition, type Moment } from '../../../art/knights/yard/trail';
import { help, PLACES, placeName, type Place } from './field';
import { wagon } from './market';
import { act, animalPic, list, naming, p, pick, row, type Desk, type Page } from './parts';
import {
  companions, defaultPlan, hurt, local, mounts, price, resolveTrip, rideBonus, settle, stopTrip, tracks,
  type Approach, type Plan, type Result, type Site,
} from './trail';
import { GEAR, TRAIL_WORDS as SAY } from './trailWords';
import { YARD as T } from './tuning';
import type { Gear, Yard } from './types';
import { HABIT, kind } from './words';
import { find, nameProblem, rooms } from './yard';

function scene(y: Yard, plan: Plan, moment: Moment = 'route') {
  const companion = find(y, plan.companion ?? ''), mount = find(y, plan.mount)!;
  return expedition(plan.place === 'wood', {
    rider: plan.rider, coat: mount.coat,
    ...(companion && companion.species !== 'horse' ? { friend: { species: companion.species, coat: companion.coat } } : {}),
  }, moment);
}

export function trail(friend?: string, place: Place = 'wood'): Page {
  return ({ y, open, next, visit }) => {
    const plan = defaultPlan(y, place, friend), here = SAY[place], space = rooms(y, 'hound').free;
    return {
      title: 'Follow a trail', art: scene(y, plan), caption: placeName[place] + ' · ' + here.find, note: here.scent,
      body: [
        row(...PLACES.map((to) => pick(placeName[to], SAY[to].find, () => open(trail(friend, to)), { chosen: to === place }))),
        p(`${here.guide} knows the paths. A horse with ${here.mount} helps.`, 'yd-bright'),
        space ? p('Bring one animal home or set it free.') : p(SAY.room, 'yd-warn'),
      ],
      tools: [act('Next week', next)],
      actions: [space ? act('Choose party', () => open(party(plan)), true) : act('Menagerie', () => visit('pens'), true)],
    };
  };
}

function party(plan: Plan): Page {
  return ({ y, open, next }) => {
    const { place, rider } = plan, horse = find(y, plan.mount)!, pal = find(y, plan.companion ?? '');
    const here = SAY[place], guide = rider === local(place), resting = hurt(y, rider);
    return {
      title: 'Who rides out?', art: scene(y, plan), caption: placeName[place] + ' · ' + here.find,
      note: pal ? pal.name + ' · ' + HABIT[pal.habit] : 'No companion. Rely on the tracks you can see.',
      body: [
        row(
          pick(KNIGHTS[rider].name + ' ›', resting ? SAY.rest(y.wellIn[rider]) : guide ? 'Knows the paths' : 'New to this trail', () => open(edit(plan, 'rider'))),
          pick(horse.name + ' ›', here.mount + ' ' + rideBonus(horse, place), () => open(edit(plan, 'mount')), { picture: animalPic(horse) }),
        ),
        pick((pal?.name ?? 'Alone') + ' ›', pal ? 'Companion · ' + kind(pal) : 'Choose a companion', () => open(edit(plan, 'companion')), pal ? { picture: animalPic(pal) } : {}),
        p('Tap a name to change the party.'),
      ],
      tools: [act('Next week', next)], actions: [act('Back', () => open(trail(plan.companion, place))), act('Pack', () => open(pack(plan)), true, resting)],
    };
  };
}
function edit(plan: Plan, role: 'rider' | 'mount' | 'companion'): Page {
  return ({ y, open }) => {
    const { place, companion, ...solo } = plan;
    const back = (next: Plan) => open(party(next));
    const options = role === 'rider' ? (['torra', 'cael'] as const).map((id) => {
      const resting = hurt(y, id);
      return pick(KNIGHTS[id].name, resting ? SAY.rest(y.wellIn[id]) : id === local(place) ? 'Knows the paths' : 'Free to go',
        () => back({ ...plan, rider: id }), { chosen: plan.rider === id, disabled: resting });
    }) : role === 'mount' ? mounts(y).map((a) => pick(a.name,
      SAY[place].mount + ' ' + rideBonus(a, place) + (a.borrowed ? ' · On loan' : ''), () => back({ ...plan, mount: a.id }),
      { chosen: plan.mount === a.id, picture: animalPic(a) })) : [
      pick('Alone', 'Read the tracks', () => back({ ...solo, place }), { chosen: !companion }),
      ...companions(y).map((a) => pick(a.name, `+${help(a, place, 'bait')} bait · +${help(a, place, 'net')} net`, () => back({ ...plan, companion: a.id }),
        { chosen: companion === a.id, picture: animalPic(a) })),
    ];
    return {
      title: { rider: 'Free knights', mount: 'Choose a mount', companion: 'A helping paw' }[role],
      art: scene(y, plan), caption: placeName[place],
      note: role === 'companion' ? 'Extra chances in 100 before the limit. Only rested, grown companions can go.' :
        SAY[place].guide + ' knows the paths. A horse with ' + SAY[place].mount + ' helps.',
      body: [list(...options)], actions: [act('Back', () => back(plan))],
    };
  };
}

const cost = (y: Yard, gear: Gear): string => price(y, gear) ? price(y, gear) + ' crowns' : 'Use 1 of ' + y.provisions[gear] + ' stored';
function pack(plan: Plan): Page {
  return ({ y, open }) => {
    const pal = find(y, plan.companion ?? ''), fee = price(y, plan.gear), why = stopTrip(y, plan);
    const home = y.week + T.trail.weeks, w = wagon(y);
    const market = w.last < home ? w.guest.name + ' leaves while you’re away.' : w.guest.name + ' leaves at the end of that week.';
    return {
      title: 'Pack for the trail', art: scene(y, plan), caption: placeName[plan.place] + ' · ' + SAY[plan.place].find,
      note: SAY[plan.place].scent + ' Turning back still uses your supplies and week.',
      body: [
        row(...(['bait', 'net'] as const).map((gear) => pick(GEAR[gear], cost(y, gear), () => open(pack({ ...plan, gear })), { chosen: plan.gear === gear }))),
        why ? p(why, 'yd-warn') : p(`Home week ${home} with ${y.crowns - fee} crowns. ${market}`, 'yd-bright'),
        p(pal ? `${pal.name} adds up to ${help(pal, plan.place, plan.gear)} chances in 100.` : 'You’ll read the signs on your own.'),
      ],
      actions: [act('Back', () => open(party(plan))), act(fee ? 'Set out • ' + fee : 'Use supplies', () => open(approach(plan)), true, !!why)],
    };
  };
}

function home(d: Desk, plan: Plan, how: Approach, site: Site): void {
  const done = resolveTrip(d.y, plan, how, site);
  if (done) d.change(done.yard, returned(plan, done.result));
}
function approach(plan: Plan): Page {
  return (d) => {
    const { y, open } = d, here = SAY[plan.place], close = T.trail.score.close;
    return {
      title: 'Fresh tracks', art: scene(y, plan, 'tracks'), caption: GEAR[plan.gear] + ' · ' + placeName[plan.place],
      note: here.signs[tracks(y, plan.place).site],
      body: [
        p('Choose how close to get.', 'yd-bright'),
        list(pick('Watch quietly', 'No risk of hurt', () => open(spot(plan, 'watch'))),
          pick('Creep closer', 'Up to +' + close + ' in 100. See the hiding place.', () => open(spot(plan, 'close')))),
        p('If you creep closer and miss, your knight rests one week.', 'yd-warn'),
      ],
      lock: true, actions: [act('Turn back', () => home(d, plan, 'retreat', 0))],
    };
  };
}
function spot(plan: Plan, how: 'watch' | 'close'): Page {
  return (d) => {
    const { y } = d, here = SAY[plan.place], { site } = tracks(y, plan.place), pal = find(y, plan.companion ?? '');
    return {
      title: plan.gear === 'bait' ? 'Lay the bait' : 'Set the soft net', art: scene(y, plan, how === 'close' ? 'close' : 'tracks'),
      caption: placeName[plan.place], note: here.signs[site],
      body: [
        p(how === 'close' ? 'You see it at the ' + here.subjects[site].toLowerCase() + '.' :
          pal ? pal.name + ' signals you. ' + here.assists[site] : 'Which hiding place fits the signs?', 'yd-bright'),
        row(...([0, 1] as const).map((where) => act(here.subjects[where], () => home(d, plan, how, where)))),
        p(how === 'close' ? 'A miss means one week off.' : 'A miss costs only the trip.'),
      ],
      lock: true, actions: [act('Turn back', () => home(d, plan, 'retreat', 0))],
    };
  };
}

function returned(plan: Plan, result: Result): Page {
  return ({ y, open, change, visit }) => {
    const { ending, extra, fee } = result, animal = y.pending, here = SAY[plan.place];
    const label = `Week ${y.week} · ${fee ? fee + ' crowns spent' : GEAR[plan.gear] + ' used'}`;
    const art = scene(y, plan, ending), friend = find(y, plan.companion ?? '');
    const why = p((result.right ? 'Right spot.' : ending === 'found' ? 'It changed hiding places.' : 'Wrong spot.') + (friend ? ` ${friend.name} added ${extra} chances in 100.` : ' No companion.'), 'yd-bright');
    if (animal) {
      const input = naming(animal.name, T.nameLength), error = p('', 'yd-warn');
      const decide = (name: string | null) => {
        const next = settle(y, animal.id, name);
        if (next !== y) change(next, arrival(plan, animal.id, name === null));
        else {
          error.textContent = nameProblem(y, input.value) ?? SAY.room;
          input.focus();
        }
      };
      return {
        title: 'A new friend', art, caption: label, note: here.catch, body: [why, input, error, p('Keep and name the ' + animal.species + ', or let it go.')],
        lock: true, actions: [act('Release', () => decide(null)), act('Keep', () => decide(input.value), true)],
      };
    }
    const retreat = ending === 'retreated', who = KNIGHTS[plan.rider].name;
    return {
      title: retreat ? 'Turned back' : 'It got away', art, caption: label,
      note: retreat ? who + ' led the party home. No animal was disturbed.' : here.escape,
      body: [...(retreat ? [] : [why]), result.hurt ? p(`${who} slipped. Back on duty in week ${y.wellIn[plan.rider]}.`, 'yd-warn') : p('Everyone came home safely.')],
      actions: [act('Menagerie', () => visit('pens')), act('Next trail', () => open(trail()), true)],
    };
  };
}
function arrival(plan: Plan, id: string, released: boolean): Page {
  return ({ y, open, inspect }) => {
    const a = find(y, id);
    return {
      title: a ? a.name + ' is home' : 'Set free', art: scene(y, plan, released ? 'retreated' : 'found'),
      caption: rooms(y, 'hound').free + ' pens free', note: a ? HABIT[a.habit] : 'The trail goes quiet.',
      body: [p(a ? kind(a) + ' · Ready to join you next time.' : 'The animal is back where you found it.')],
      actions: [act('Next trail', () => open(trail())), ...(a ? [act('Meet ' + a.name, () => inspect(a), true)] : [])],
    };
  };
}
