import { YARD_LAB_HASH } from '../route';
import { YARD } from './tuning';

export const VIEWS = ['stable', 'pens', 'trail', 'market'] as const;
export type View = (typeof VIEWS)[number];
export interface Trial { view: View; seed: number }

export function fromHash(hash: string): Trial {
  const params = new URLSearchParams(hash.split('?')[1] ?? '');
  const raw = params.get('seed') ?? '';
  return {
    seed: /^\d{1,8}$/.test(raw) && Number(raw) > 0 ? Number(raw) : YARD.seed,
    view: VIEWS.find((view) => view === params.get('view')) ?? 'stable',
  };
}
export const hashFor = ({ view, seed }: Trial) => `${YARD_LAB_HASH}?view=${view}&seed=${seed}`;
