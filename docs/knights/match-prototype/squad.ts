// Five of yours, and how they get on.
import { KNIGHTS, type Knight } from '../../../src/art/knights';
const IDS = ['torra', 'cael', 'osric', 'bram', 'hesper'] as const;
export interface Mate { id: string; name: string; knight: Knight; stats: Record<string, number> }
export const SQUAD: readonly Mate[] = IDS.map((id) => ({ id, name: KNIGHTS[id].name, knight: KNIGHTS[id], stats: KNIGHTS[id].stats as unknown as Record<string, number> }));
export const squad = (id: string): Mate => SQUAD.find((m) => m.id === id)!;
const BONDS: Record<string, 'friends' | 'rivals' | 'silent'> = { 'cael-torra': 'friends', 'bram-osric': 'silent', 'bram-torra': 'rivals', 'hesper-osric': 'friends' };
export const bondOf = (a: string, b: string): 'friends' | 'rivals' | 'silent' | undefined => BONDS[[a, b].sort().join('-')];
export const between = (a: string, b: string): string => { const x = squad(a).name, y = squad(b).name; return { friends: `${x} and ${y} are friends. That helps.`, rivals: `${x} and ${y} are rivals. They hit harder to show off.`, silent: `${x} and ${y} aren’t speaking. That hurts.`, none: `${x} and ${y} get on well enough.` }[bondOf(a, b) ?? 'none']; };
