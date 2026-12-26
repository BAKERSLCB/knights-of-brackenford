// How to talk about the three different jobs a horse learns.
import type { StatId } from '../../art/knights/roster';
import type { Call } from '../../match/joust';
import type { Track } from './types';

export const SCHOOL = {
  pace: {
    name: 'Pace', call: 'spur', cue: 'Spur on', stat: 'speed', trait: 'Speed',
    ground: 'Race the rail', class: 'Flying start',
    lesson: 'Break cleanly at the flag. A winning call hits harder.',
    line: 'jumps at the flag. {name} is first down the rail.',
  },
  balance: {
    name: 'Balance', call: 'brace', cue: 'Set shield', stat: 'defense', trait: 'Defence',
    ground: 'Walk the winding poles', class: 'Sure footing',
    lesson: 'Hold the line under a blow. A losing call costs less.',
    line: 'plants both feet. {name} stays straight in the saddle.',
  },
  nerve: {
    name: 'Nerve', call: 'high', cue: 'Aim high', stat: 'piety', trait: 'Piety',
    ground: 'Lead past the drums', class: 'Quiet hands',
    lesson: 'Stay calm at the tilt. A little more on a win and less lost on a mistake.',
    line: 'keeps a level head. {name} has time to aim.',
  },
} as const satisfies Record<Track, { name: string; call: Call; cue: string; stat: StatId; trait: string; ground: string; class: string; lesson: string; line: string }>;
