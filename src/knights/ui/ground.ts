// src/knights/ui/ground.ts — where a stage is held, said on a page: what the ground is like, what else is odd, and what each of them does.
// The words are kept with the rules, in src/knights/tourney/ground.ts, which also keeps quiet about a host who won't say.
import { el } from '../../ui/dom';
import { isThere, type Game } from '../game';
import { numbersOf, placeNotes, type Offer, type Stop } from '../tourney';
import { toned } from './parts';

const about = (game: Game, { id, events }: Stop): ReturnType<typeof placeNotes> => (events[0] ? placeNotes(events[0], isThere(game, { id })) : []);
/** In a few words, such as "Fast ground, a rough crowd". Nothing for a stage with nothing to say. */
export const groundWords = (game: Game, stop: Stop): string => about(game, stop).map(({ name }, i) => (i ? name[0]!.toLowerCase() + name.slice(1) : name)).join(', ');
const lines = (notes: ReturnType<typeof placeNotes>): HTMLElement[] => (notes.length ? [el('div', { class: 'kh-ground' }, ...notes.map(({ name, rule }) => el('p', {}, toned('mixed', name), ' ', el('small', { text: rule }))))] : []);
/** The whole stage, with what each thing does. */
export const groundNote = (game: Game, stop: Stop): HTMLElement[] => lines(about(game, stop));
/** The same for one event, without whatever doesn't touch it. */
export const eventGround = (game: Game, offer: Offer): HTMLElement[] => (offer.stage ? lines(placeNotes(offer, isThere(game, { id: offer.stage.id }), (numbersOf(offer).sport ?? 'joust') === 'joust' ? 'joust' : 'other')) : []);
