export const EVENTS = {
  hunt: { title: 'The Great Hunt', hook: 'Beat Torra to the boar' },
  melee: { title: 'Grand Melee', hook: 'Last one standing' },
  race: { title: 'The King’s Steeplechase', hook: 'One last gallop' },
  archery: { title: 'Mounted Archery', hook: 'Outshoot Iri at speed' },
  castle: { title: 'Castle Assault', hook: 'Attack or defend?' },
  pig: { title: 'The Greased Pig', hook: 'Trust the ears, Pip' },
};

export const QUESTIONS: Record<EventId, string> = {
  hunt: 'When the boar turned, which call did you wish you could change?',
  melee: 'Which knight made you change your plan?',
  race: 'Where did you spend the last of your horse’s breath?',
  archery: 'Did Iri make you rush a shot?',
  castle: 'When did you want to pull Pip back?',
  pig: 'Was the pig’s trick fair?',
};

export type EventId = keyof typeof EVENTS;
export const VERDICTS = ['Keep', 'Change', 'Cut'] as const;
export type Verdict = (typeof VERDICTS)[number];

export const FAIR = {
  title: 'The Trial Grounds', back: 'All events', practice: 'Practice only · No house needed',
  next: 'Next event', again: 'Same draw', fresh: 'New draw', inPlay: 'In play', abandoned: 'Left early',
  notes: 'Play notes', verdict: 'Verdict', copy: 'Copy notes', copied: 'Copied', manual: 'Select the text to copy',
  placeholder: 'What made you want another go? What dragged?',
  guide: 'Copy your notes before leaving or reloading. Nothing is sent.',
  more: 'Wagon & yard', moreTitle: 'Wagon & yard', moreHelp: 'Opens in a new tab',
  finish: 'Finish', silent: 'Sound off', sound: 'Sound on',
  draw: (seed: number) => `Draw ${seed}`, call: (n: number) => `Call ${n}`,
  tries: (n: number) => n === 1 ? '1 run' : `${n} runs`,
};
