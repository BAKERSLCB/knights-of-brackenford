// src/knights/tourney/offer.ts — what one competition on the calendar is called and how it is run. Nearly
// always that is its row in tuning.ts and content.ts. One held at your own place (src/knights/hosting/) is
// run like a row, with a name, a standard and prizes of its own. Ask here, not the tables, whenever there is an offer to hand.
import { BELL } from '../beasts';
import { COMPETITIONS, CUP_PITCH, STAGE_PITCH, type CompetitionText } from './content';
import { COMPETITION_NUMBERS, CUP_NUMBERS, STAGE_NUMBERS, TOUR, TOURNEY_TUNING as T, type CompetitionNumbers } from './tuning';
import type { Offer } from './types';

type Which = Pick<Offer, 'competition' | 'hosted' | 'stage' | 'claim' | 'cup' | 'beast'>;

/** How much higher than its row a competition's level is by this season. */
function harderBy({ competition, season }: Pick<Offer, 'competition' | 'season'>): number {
  return competition === T.harder.never ? 0 : Math.min(T.harder.most, T.harder.each * Math.max(0, season - 1));
}

export function numbersOf(offer: Which & Pick<Offer, 'season'>): CompetitionNumbers {
  const { competition, hosted, stage, claim } = offer, row = COMPETITION_NUMBERS[competition];
  if (offer.cup) return CUP_NUMBERS;
  // The rivals of a tour get better by themselves, and whoever turns up is whoever a house sends.
  if (stage) return { ...row, ...STAGE_NUMBERS[competition], fee: 0, ...(hosted ? { prizes: hosted.prizes } : {}) };
  // One of yours at most, or people talk. They ride free: they live here.
  if (hosted) return { ...row, enter: [1, 1], level: hosted.level, prizes: hosted.prizes, fee: 0 };
  if (claim) return { ...row, prizes: claim.prizes, fee: claim.fee };
  return { ...row, level: row.level + harderBy(offer) };
}
/** The joust a new house rides before anything else. It is where they learn to watch the rival, so the first thing they see is true. */
export const firstEver = ({ competition, season, week }: Pick<Offer, 'competition' | 'season' | 'week'>): boolean => season === 1 && week === 1 && competition === TOUR.first.opening[1];
export const textOf = ({ competition, hosted, stage, claim, cup, beast }: Which): CompetitionText => {
  if (beast?.gerald) return { title: BELL.title, pitch: BELL.pitch(beast.gerald) };
  if (cup) return { ...COMPETITIONS[competition], pitch: CUP_PITCH };
  const text = hosted ?? claim ?? COMPETITIONS[competition], pitch = stage && !hosted ? STAGE_PITCH[competition] : undefined;
  return pitch ? { ...text, pitch } : text;
};
