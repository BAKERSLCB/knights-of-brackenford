import type { Card } from '../trial';
import { gain, raid, type Castle, type Duty } from './rules';
import { CASTLE as T } from './tuning';
const posts = { ram: 'Torra on the ram', ladder: 'Cael on the wall', guard: 'Pip on watch' };
const won = { us: 'The red flag is yours!', them: 'They took your flag!', level: 'A flag apiece' };
const bell = { us: 'You win at the bell!', them: 'Red wins at the bell', level: 'A draw at the bell' };

export function card(s: Castle): Card {
  const total = (n: number) => s.end ? `${n} steps` : `${n}/${T.flag}`;
  const status: Card['status'] = [`Your crew · ${total(s.us)}`, `Red crew · ${total(s.them)}`];
  if (s.end) {
    const { took, won: side } = s.end;
    const short = T.flag - s.us;
    const atBell = side === 'level' ? `Both crews were ${short} step${short === 1 ? '' : 's'} short when the bell rang.` : 'Five pushes. The crew closest to a flag wins.';
    const detail = took === 'both' ? (side === 'level' ? 'Both banners fell together. The herald wants a rematch.' : 'Both flags fell. The crew with more steps wins.')
      : took === 'neither' ? atBell : took === 'red' ? 'Bram has asked for a taller castle.' : 'Your flag is halfway down the road.';
    return { status, prompt: '', calls: [], result: { title: (took === 'neither' ? bell : won)[side], won: side === 'us', detail } };
  }
  const { guarded, lane: attack, push } = raid(s);
  const warning = s.them + push >= T.flag;
  const lookout = `Red sends the ${attack} (+${push})${warning ? ' for your flag!' : '.'}`;
  if (!s.captain) return {
    status, turn: 'Captain', beat: `Take their flag in ${T.flag} steps. Five pushes. Pick a captain.`,
    prompt: `${lookout} Their ${guarded === 'ram' ? 'wall' : 'gate'} is open.`,
    calls: [
      { label: 'Torra · Ram', hint: '+1 on every heave' },
      { label: 'Cael · Ladder', hint: '+1 on every climb' },
      { label: 'Pip · Lookout', hint: 'Two saves at home' },
    ],
  };
  const hint = (duty: Duty) => `+${gain(s, duty)} · ${s.last === duty ? 'tired' : guarded === duty ? 'guarded' : 'open'}`;
  const beat = s.last ? s.last === 'guard' ? 'Pip threw them back. Your crew gained a step.'
    : `${posts[s.last]}. Let them rest to get their full push back.` : `${posts[s.captain]}. Two calls in a row tire the same crew.`;
  return { status, beat, turn: `Push ${s.round + 1} of ${T.bell}`, prompt: s.round === T.bell - 1 ? `Last call! ${lookout}` : lookout,
    calls: [
      { label: 'Heave with Torra', hint: hint('ram') },
      { label: 'Lift Cael', hint: hint('ladder') },
      { label: 'Call Pip home', hint: s.recalls ? `+1 · Block ${push} (${s.recalls} left)` : 'No recalls left', blocked: !s.recalls },
    ] };
}
