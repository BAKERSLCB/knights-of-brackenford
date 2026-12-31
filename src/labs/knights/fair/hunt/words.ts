import type { Card } from '../trial';
import { canBlock, fork, turn, type Hunt } from './rules';
import { HUNT as H } from './tuning';

const tell = { bolt: 'Ears up. He’ll bolt!', charge: 'Tusks down. He’s charging!', swerve: 'A glance left. He’ll swerve!' };
const clue = {
  charge: 'Deep gouges. He may turn. A net would help.',
  bolt: 'Long straight tracks. He’ll be quick on the flat.',
  swerve: 'Prints zigzag. Be ready to sidestep.',
};
const line = {
  block: 'Pip cut across. Torra lost two strides to the brambles.',
  tracks: 'Two strides closer.',
  shortcut: 'A clean shortcut! Four strides.',
  brambles: 'The brambles got Pip. No ground gained.',
  net: 'The net’s ready. Just the one stride.',
};
const ends = { pip: 'Pip takes the ribbon!', torra: 'Torra got there first', boar: 'The boar keeps his ribbon' };
const habit = { 25: 'Briars', 50: 'Thickets', 75: 'A gap in the hedge' };

export function card(s: Hunt): Card {
  const { pace, chance } = fork(s), { tell: mood, rival, needed, reach, outOfReach } = turn(s);
  const chase = s.leg < H.legs;
  const status: [string, string] = [`Pip · ${s.pip} stride${s.pip === 1 ? '' : 's'}${s.net ? ' + net' : ''}`, `Torra · ${s.torra}${chase ? (s.torra === 1 ? ' stride' : ' strides') : ` + ${reach} reach`}`];
  if (s.finish) {
    const { winner, effort, reach: total } = s.finish;
    const why = winner === 'boar' ? `Both short of ${H.ribbon}. He’s off to the pub.`
      : total === rival ? (s.pip > s.torra ? 'Pip was closer.' : s.pip === s.torra ? 'Torra had the inside.' : 'Torra was closer.')
      : winner === 'pip' ? 'The boar runs free.' : 'Pip gets the mud.';
    return { status, prompt: '', calls: [], result: { won: winner === 'pip', title: ends[winner],
      detail: `Pip ${s.pip} + ${effort} = ${total}. Torra ${rival}. ${why}` } };
  }
  const beat = s.last === 'tracks' && s.leg === 1 ? clue[mood]
    : s.last === 'tracks' && s.leg === 2 ? (s.pip >= s.torra ? 'A good line. One bend to go.' : 'One bend left to catch Torra.')
    : s.last ? line[s.last] : 'Three bends. Take the ribbon off the boar before Torra.';
  if (chase) return { status, beat, prompt: `Bend ${s.leg + 1} of ${H.legs} · ${habit[chance]}. Torra gains ${pace}.`,
    calls: [
      { label: 'Follow tracks', hint: `+${H.track} · Read the trail` },
      { label: 'Cut through', hint: `${chance}% for +${H.cut} or 0` },
      { label: 'Ready net', hint: s.net ? 'Already set' : `+${H.prepare} · Stops a charge`, blocked: s.net },
      ...(canBlock(s) ? [{ label: 'Cut her off', hint: `+${H.block} · Torra loses ${H.slow}` }] : []),
    ] };
  const gap = needed - s.pip;
  const reachHint = (call: 0 | 1 | 2) => `+${H.reach[mood][call]} reach`;
  return { status, beat: outOfReach ? 'Too far for a clean catch. Time for something daft.' : beat, prompt: `${tell[mood]} ${gap > 0 ? `You need +${gap} reach.` : 'You’re in reach!'}`,
    calls: [
      { label: 'Grab ribbon', hint: reachHint(0) },
      { label: 'Sidestep', hint: reachHint(1) },
      { label: 'Cast net', hint: s.net ? reachHint(2) : 'No net ready', blocked: !s.net },
      ...(outOfReach ? [{ label: 'Wild dive', hint: `${H.desperate} in ${H.outOf} to win` }] : []),
    ] };
}
