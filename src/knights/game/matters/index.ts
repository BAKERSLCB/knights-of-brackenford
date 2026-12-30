// src/knights/game/matters/index.ts — everything anybody can come to the morning court about. One line each.
import { backPay, contract, enough, lastSeason, leftAtHome, plaque, quarrel, thanks, tiredLegs } from './knights';
import { askedAbout, bid } from './bids';
import { follow } from './captain';
import { AFFAIR_MATTERS, comeHome } from './affairs';
import { askPlot, askShelter, askWork } from './families';
import { askLeave } from './leaving';
import { demands } from './demands';
import { landClaim } from './claims';
import { exile } from './exile';
import { askBack } from './former';
import { askCottage, askHand } from './hands';
import type { Matter } from './matter';
import { askCoach, askPage } from './pages';
import { whisper } from './poaching';
import { askWord } from './promises';
import { horseOffer, oldHorse, sameHorse, smithsTime } from './armoury';
import { bellRope, gooseBed, portrait, snoring, turnip, wedding } from './village';

export const MATTERS: readonly Matter[] = [
  lastSeason, bid, whisper, askPage, askCoach, contract, follow, enough, leftAtHome, backPay, quarrel, tiredLegs, plaque, askWord, thanks,
  sameHorse, smithsTime, horseOffer, oldHorse,
  landClaim, askedAbout, exile, askBack, demands, askLeave, askPlot, askCottage, askWork, askShelter, askHand, ...AFFAIR_MATTERS, comeHome,
  turnip, snoring, bellRope, portrait, wedding, gooseBed,
];
export type { Answer, Caller, Mark, Matter, Scene, Upshot } from './matter';
