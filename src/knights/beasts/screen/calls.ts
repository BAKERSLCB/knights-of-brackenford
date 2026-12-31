// src/knights/beasts/screen/calls.ts — what is called out during a beast fight when no choice of yours had anything to do with it.
import type { BeastKind } from '../types';

export interface Calls {
  gate: string; comes: string; deep: string; time: string; handlers: string; flee?: string;
  hard(name: string): string; down(name: string): string; kill(name: string): string;
}
export const CALLS: Readonly<Record<BeastKind, Calls>> = {
  boar: {
    gate: 'The gate goes up. It’s already running.', comes: 'Here it comes.', deep: 'That went in to the bone. It’s still coming.', time: 'Time! Get the ropes.', handlers: 'Handlers! Get in there!',
    hard: (name) => `A tusk goes into ${name}’s leg.`, down: (name) => `${name} goes up in the air, and comes down badly.`, kill: (name) => `${name} finishes it.`,
  },
  wolves: {
    gate: 'The gate goes up. Three of them.', comes: 'They don’t wait to be asked.', deep: 'It yelps. The others don’t like that.', time: 'Time! Get the ropes.', handlers: 'Handlers! All of you!', flee: 'The last one has seen enough. It’s over the fence.',
    hard: (name) => `It has ${name} by the arm, and won’t let go.`, down: (name) => `They have ${name} on the ground.`, kill: () => 'One less.',
  },
  bear: {
    gate: 'The gate goes up. It takes its time.', comes: 'It stands up.', deep: 'That opened it up. Now it’s angry.', time: 'Time! Get more rope.', handlers: 'Handlers! Slowly!',
    hard: (name) => `Claws, right across ${name}’s chest.`, down: (name) => `One swipe, and ${name} is down.`, kill: () => 'It sways, and sits down, and doesn’t get up.',
  },
};

export const GERALD_CALLS = {
  ...CALLS.bear,
  gate: 'The Bell Ringers strike up. A little early.',
  comes: 'Gerald stands for the applause.',
  deep: 'Right on the padding!',
  time: 'Time! A draw. Gerald asks for a sandwich.',
  handlers: 'The handlers whistle. Gerald whistles back.',
  bow: (name: string) => `The bell! Gerald bows to ${name}.`,
};
