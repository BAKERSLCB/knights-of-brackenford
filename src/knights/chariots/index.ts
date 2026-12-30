// src/knights/chariots/index.ts — the chariot race: four carts, three laps, and nothing you can do about it once it starts. Two heats
// and a final make a day of it. No drawing, no saving.
export * from './types';
export { anyBuild, HORSE_KINDS, plainBuild, turnout, USUAL } from './houses';
export { drawHeats, FIELD, finalists, patched, raceSeed, runFinal, runMeeting, standings, through, type FinalSetup, type Heat, type Meeting, type Ran } from './meeting';
export { creditsOf, lineOdds, raceBeat, runRace, startRace, type RaceSetup } from './race';
export { CHARIOT_TUNING } from './tuning';
export { asBehind, asDriver, BARS, barsOf, type Bar } from './works';
export { BAR_NAMES, CAUSE_NAMES, GROUND_TEXT, ORDERS_TEXT, WEAPON_TEXT, type Said } from './words';
export { addNote, buildLine, callOf, creditedTo, mattered, notesOf, ORDINALS, resultLine, sorted, type Cast, type Credited, type Note } from './telling';
