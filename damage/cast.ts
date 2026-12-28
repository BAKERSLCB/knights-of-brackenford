import type { HouseId } from '../src/art/knights/palette';
import { isKnightId, KNIGHTS, type Figure, type KnightId } from '../src/art/knights/roster';
import { makeRecruit } from '../src/knights/people/recruit';
import type { Order } from '../src/knights/people/tuning';

export interface Cast {
  id: KnightId | 'recruit';
  figure: Figure;
  house: HouseId;
  name: string;
  order: string;
  quote: string;
  seed?: number;
}

const lines: Record<KnightId, string> = {
  bram: 'Had a spare.',
  pip: 'Did I pass?',
  cael: 'There goes archery.',
  torra: 'Keep the glove.',
  hesper: 'Vow still holds.',
  iri: 'Still got both wings.',
  osric: 'Alms, please.',
  aldous: 'Right flank, hold!',
};

const recruits: Record<Order, string> = {
  Squire: 'Still hiring?',
  Berserker: 'Again!',
  Archer: 'Best sell the bow.',
  Crusader: 'I liked that glove.',
  Templar: 'I gave my word.',
  Paladin: 'A fair trade.',
  Cleric: 'A relic already!',
  Commander: 'Send a spare man.',
};

export function castFor(id: Cast['id'] = 'bram', seed = 186): Cast {
  if (id === 'recruit') {
    const figure = makeRecruit(seed);
    const { name, house, order } = figure;
    return { id, figure, name, house, order, quote: recruits[order], seed: figure.seed };
  }
  const figure = KNIGHTS[id];
  const { name, house, order } = figure;
  return { id, figure, name, house, order, quote: lines[id] };
}

export function castFromHash(hash: string): Cast {
  const [id, query] = hash.replace(/^#/, '').split('?');
  if (id !== 'recruit') return castFor(isKnightId(id) ? id : 'bram');
  const seed = new URLSearchParams(query).get('seed');
  return castFor(id, seed && /^\d+$/.test(seed) && Number(seed) <= 0xffffffff ? Number(seed) : undefined);
}
