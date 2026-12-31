import type { LordId } from '../neighbours';
import type { TableNews } from './results';
import { ordinal } from '../../utils/ordinal';

/** A good many of the neighbours have been waiting to say this. */
const past: Partial<Record<LordId, readonly [string, string]>> = {
  hedge: ['Past you. Mind the hedge.', 'That hedge was there to stop you.'],
  soup: ['Past you on one bowl.', 'You passed us. More pepper.'],
  cows: ['Even my cows are ahead.', 'You passed us. Send for the cows.'],
  noon: ['Past you before my nap.', 'You passed us during my nap.'],
  bills: ['Past you. Bill to follow.', 'You passed us. I’ll check the sums.'],
  moon: ['Past you. Thank the moon.', 'You passed us. I blame the moon.'],
  blunt: ['Lovely view from up here.', 'Well passed. I loathe you.'],
};

export const PIGEON = {
  season: 'Season table', before: 'Last table', points: 'Points', skip: 'Skip',
  yours: 'Your house', new: 'First table', waiting: 'The last pigeon is due…',
  satOut: 'You sat out', missed: (n: number, events: number) => `Missed ${n} of ${events}`,
  place: (was: number | undefined, now: number) => !was ? ordinal(now)
    : was === now ? `Still ${ordinal(now)}` : `${ordinal(was)} to ${ordinal(now)}`,
  reply(lord: LordId, { us, them, crossed, tie }: TableNews): { quote: string; pleased: boolean } {
    const ahead = them.now.place < us.now.place;
    const say = (quote: string, pleased = ahead) => ({ quote, pleased });
    if (tie === 'clerk') return say('Level. Your clerk picked you.');
    if (tie === 'wins') return say(ahead ? 'Level on points. Count our wins.' : 'Level. You won more events.');
    if (crossed) {
      const lines = past[lord];
      return say(lines?.[ahead ? 0 : 1] ?? (ahead ? 'Past you. Do keep up.' : 'You passed us. For now.'));
    }
    if (!us.was) return say(ahead ? 'A fine start. For us.' : 'It’s only the first count.');
    const gap = Math.abs(them.now.points - us.now.points);
    if (gap === 1) return say(ahead ? 'One point clear. Plenty.' : 'One more point. Just one.');
    if (them.was && them.was.place !== them.now.place) {
      const up = them.now.place < them.was.place, place = ordinal(them.now.place);
      return say(up ? `Up to ${place}. Make room.` : `Down to ${place}? Count again.`, up);
    }
    return say(ahead ? 'Still looking up at us?' : 'Still behind. Send a slower pigeon.');
  },
};
