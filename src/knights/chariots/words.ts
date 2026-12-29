// src/knights/chariots/words.ts — what the choices are called and what each is for. The player chooses by these, so they have to be true.
import type { Cause, Ground, Orders, WeaponKind } from './types';
import type { Bar } from './works';

export interface Said { name: string; about: string }

export const CAUSE_NAMES: Readonly<Record<Cause, string>> = { driver: 'Driver', behind: 'Behind them', cart: 'Cart', horses: 'Horses', part: 'Bolted on', weapon: 'Weapon', orders: 'Orders', ground: 'The ground' };

export const ORDERS_TEXT: Readonly<Record<Orders, Said & { /** Of a rival: "Lady Strake usually takes the inside". */ usually: string }>> = {
  inside: { name: 'Take the inside', about: 'The shortest way round. The wall is right there.', usually: 'takes the inside' },
  hunt: { name: 'Hunt them', about: 'Go for whoever is nearest.', usually: 'hunts' },
  save: { name: 'Save the horses', about: 'Wide until halfway, then everything.', usually: 'starts slow' },
};
/** What each is for on a chariot, which isn't always what it's for on foot. */
export const WEAPON_TEXT: Readonly<Record<WeaponKind, Said>> = {
  pole: { name: 'Pole', about: 'Knocks people out of their carts.' },
  axe: { name: 'Axe', about: 'Breaks the cart, not the crew.' },
  net: { name: 'Net', about: 'One throw. It costs somebody a lot of ground.' },
  shield: { name: 'Big shield', about: 'Stops about half of what comes at you. Never hits back.' },
};
export const BAR_NAMES: Readonly<Record<Bar, string>> = { speed: 'Speed', stay: 'Staying power', corners: 'Cornering', tough: 'Toughness', ram: 'Ramming', fight: 'Fighting' };
/** Said before a race, when it isn't firm. */
export const GROUND_TEXT: Readonly<Record<Ground, Said>> = {
  firm: { name: 'Firm', about: 'Nothing to complain about.' },
  fast: { name: 'Fast', about: 'Suits fast horses. Heavy ones tire sooner.' },
  soft: { name: 'Soft', about: 'Suits heavy horses. Fast ones hate it.' },
  mud: { name: 'Deep mud', about: 'Every turn is harder, and only heavy horses like it.' },
};
