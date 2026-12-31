// src/knights/armoury — everything the house owns and lends its knights: horses, gear, and what becomes of them. No drawing, no DOM.
export { add, bringIn, dressFor, EMPTY, kitOf, kitWords, lentCoat, moveIn, nameOf, OLD_SET, OLD_WEAPON, onlyFor, pieceName, priceOf, ready, spareOf, takeOut, theFind, thingIn, treasureName, upgradeOf, whyNotUse, type NewThing, type Owner } from './armoury';
export { bestAgainst, edgeOf, type Choices } from './answers';
export { CART_KINDS, FOOT_KINDS, KIND_TEXT, MATTERED, PART_KINDS, STEP_NAMES, textOf, type CartKind, type FootKind, type KindText, type PartKind } from './content';
export { checkArmoury } from './check';
export { afterFoot, footOf, footPiece, footWords, isForFoot, worn, type FootToll } from './foot';
export { afterRace, buildOf, builtOf, CREW_WEAPONS, crewFor, crewThings, fitsIn, harness, isHeld, OLD_SHIELD, pullNotes, whyNotCrew, wreckRisk, type Ended, type Raced } from './crew';
export { dressed, type Dress } from './dress';
export { FIND_IDS, findEffects, FINDS, isFind, TREASURE_KINDS, type Find, type FindId, type TreasureKind } from './finds';
export { ageOf, habitOf, horseLegs, horseNotes, horsesAfter, horsesWeek, horseWords, inLastSeason, isHorse, knowsRider, longTogether, onlyKnow, promiseHorse, rollHorse, seasonsOf, toGrass, type HorseNews, type HorseNote, type HorseThing } from './horses';
export { DEATH, HABITS, horseText, NOTES as HORSE_NOTES, WHY, type HabitId } from './horseWords';
export { plainKit, TASTES, usualKit } from './tastes';
export { dealerAt, dealerBack, horsesOn, lookedAt } from './dealer';
export { buy, FOR_RACES, FOR_SALE, goodsFor, improve, mend, mendNow, mendQueue, mendTakes, roomFor, sell, takes, worth, workDone, type Deal, type Goods, type Sold, type Yard } from './shop';
export { ARMOURY_TUNING, COAT_KIND, HORSE_TUNING } from './tuning';
export type { Armoury, Bill, Cost, Crew, Damage, FieldHorse, ForSale, HorseSelf, Kinds, Outing, Packed, Seen, Step, Thing, ThingSlot, Wearing } from './types';
export { afterEvent, billTotal, costText, dueNow } from './wear';
