export const EVENTS = {
  hunt: { title: 'The Great Hunt', hook: 'Beat Torra to the boar' },
  melee: { title: 'Grand Melee', hook: 'Last one standing' },
  race: { title: 'The King’s Steeplechase', hook: 'One last gallop' },
  archery: { title: 'Mounted Archery', hook: 'Can you shoot at speed?' },
  castle: { title: 'Castle Assault', hook: 'Two flags. One ram too few.' },
  pig: { title: 'The Greased Pig', hook: 'Trust the ears, Pip' },
};

export type EventId = keyof typeof EVENTS;
export const VERDICTS = ['Keep', 'Change', 'Cut'] as const;
export type Verdict = (typeof VERDICTS)[number];

export const FAIR = {
  title: 'The Trial Grounds', back: 'All events', practice: 'Practice only · No house needed',
  next: 'Next event', again: 'Same draw', fresh: 'New draw', backToGame: 'Back to play',
  notes: 'Play notes', verdict: 'Verdict', copy: 'Copy notes', copied: 'Copied', manual: 'Select the text to copy',
  question: 'Which call would you take back?', placeholder: 'I wanted another go when…',
  guide: 'These notes last until you reload or leave the grounds. Copy them to take them with you.',
  waiting: 'Make a call to start.', silent: 'Sound off', sound: 'Sound on',
  draw: (seed: number) => `Draw ${seed}`, call: (n: number) => `Call ${n}`,
  tries: (n: number) => n === 1 ? '1 run' : `${n} runs`,
};
