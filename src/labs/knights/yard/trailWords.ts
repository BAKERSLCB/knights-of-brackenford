import type { Gear } from './types';

export const GEAR: Record<Gear, string> = { bait: 'Bait', net: 'Soft net' };
export const TRAIL_WORDS = {
  past: 'That trip is over.', room: 'The pens are full. Make room before leaving.',
  rest: (week: number) => 'Resting until week ' + week,
  mount: 'That horse is away.', pet: 'Choose a rested adult companion.', poor: 'Too few crowns.',
  wood: {
    find: 'Stray hound', mount: 'Balance', guide: 'Torra', scent: 'An empty bowl. Try bait.',
    subjects: ['Old oak', 'Chapel wall'],
    signs: ['Fresh scratches in the bark. One very worried squirrel.', 'A muddy paw print on a stone. The bell rope is wet.'],
    assists: ['A low growl at the oak.', 'A telltale whimper under the bell.'],
    catch: 'One wag. Two wags. The hound follows you out.',
    escape: 'A flash of tail, then the wood falls quiet.',
  },
  marsh: {
    find: 'Wild falcon', mount: 'Pace', guide: 'Cael', scent: 'A wing caught in reeds. Bring a soft net.',
    subjects: ['Reed bed', 'Ferry post'],
    signs: ['A feather floats out of the rushes. Three stems twitch.', 'Bobbing rope, fresh claw marks. The ferry left at dawn.'],
    assists: ['A wing flutters among the rushes.', 'A talon glints above the ferry rope.'],
    catch: 'Free of the reeds, the falcon settles on a gauntlet.',
    escape: 'Two beats of the wings and the sky is empty.',
  },
} as const;
