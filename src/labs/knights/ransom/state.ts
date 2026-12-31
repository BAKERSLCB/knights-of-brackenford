// A reproducible address for the start of one week. The negotiation itself only lives on this page.
import type { Side } from '../../../knights/melee';
import { RANSOM_LAB_HASH } from '../route';
import { CASES, RANSOM as T, type Case } from './tuning';

export interface Trial { seed: number; side: Side; test: Case }
export function fromHash(hash: string): Trial {
  const args = new URLSearchParams(hash.split('?')[1] ?? ''), raw = args.get('seed') ?? '';
  const seed = /^\d{1,8}$/.test(raw) && Number(raw) > 0 ? Number(raw) : T.seed;
  return { seed, side: args.get('side') === 'right' ? 'right' : 'left', test: CASES.find((c) => c === args.get('case')) ?? 'usual' };
}
export const hashFor = ({ seed, side, test }: Trial): string => `${RANSOM_LAB_HASH}?seed=${seed}&side=${side}&case=${test}`;
