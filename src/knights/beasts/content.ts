// The Bell Ringers count from Gerald's end of the pen.
import { counted } from '../../utils/count';
import type { PairWeapon } from '../pairs';
import { bellRecord, keepsGerald, takes, type GeraldBout, type GeraldDay } from './gerald';
import { BEASTS_TUNING as T } from './tuning';
import type { GeraldCard, Trick } from './types';

export const WEAPON: Readonly<Record<PairWeapon, string>> = { sword: 'sword', axe: 'great axe', spear: 'spear', mace: 'mace' };
const plural = { sword: 'Swords', axe: 'Axes', spear: 'Spears', mace: 'Maces' };
const count = (wins: number, draws: number) => `${counted(wins, 'win')} · ${counted(draws, 'draw')}`;
export const BELL = {
  name: 'Gerald the Unbeaten',
  title: 'The Beast Pen · Gerald',
  rules: `${T.gerald.rounds} rounds to make him bow. One defeat and he retires after the last bout.`,
  first: 'First outing. The Bell Ringers are his two keepers. Only one can keep time.',
  weak: (guard?: Trick) => 'Swords and spears lose their edge. Try ' + (guard === 'axe' ? 'a mace.' : guard === 'mace' ? 'an axe.' : 'an axe or a mace.'),
  order: 'Beat Gerald with the most strength left to win the Pen. If nobody does, whoever wears him out most wins the event.',
  bed: 'Make him a bed by the keep',
  home: 'Asleep by the keep. The tax man now writes.',
  invite: 'One of ours made him bow. There’s room for him by the keep.',
  away: 'Retired to the orchard. Three trees have asked for a transfer.',
  wonBoth: 'brought home Gerald’s bell. Nobody is getting any sleep.',
  wonPen: 'won the Pen. Gerald is still unbeaten.',
  wonBout: (name: string) => `made Gerald bow. ${name} took the Pen.`,
  result: { bowed: 'Beat Gerald', mauled: 'Gerald won', time: 'Draw' },
  heading: (day: GeraldDay) => day.field[0]!.result === 'bowed' ? 'Gerald hangs up his bell' : 'Gerald will be back',
  fans: (wins: number) => counted(wins + T.gerald.founders, 'Bell Ringer'),
  parries: (w: PairWeapon) => `${plural[w]} lose up to ${Math.round(T.gerald.parries * 100)} points of hit chance.`,
  score: (wins: number, draws: number, losses = 0) => `${count(wins, draws)}${losses ? ` · ${counted(losses, 'loss', 'losses')}` : ''}`,
  pitch: ({ wins, draws }: GeraldCard) => `${wins + draws ? count(wins, draws) + '. ' : ''}${BELL.rules}`,
};

export function rememberedBy(gerald: GeraldCard, next = false): string {
  const lesson = gerald.learned;
  if (!lesson) return BELL.weak();
  const { name, trick } = lesson;
  if (trick === 'net' || trick === 'meat') {
    const before = Math.round(T.kinds.bear.takes[trick] * 100);
    const now = Math.round(takes({ kind: 'bear', mood: 'scarred', gerald }, trick) * 100);
    const learned = trick === 'net' ? 'net held. He ducks' : 'meat stopped him. He sniffs first';
    return `${name}’s ${learned} ${next ? 'next season' : 'now'}. ${trick === 'net' ? 'Nets work' : 'Meat works'} ${now} times in 100, down from ${before}.`;
  }
  return `${name} landed a blow. He guards against the ${WEAPON[trick]} ${next ? 'next season' : 'now'}. ${BELL.parries(trick)}`;
}

/** The board honours every bout winner. The winner of the event gets the one bell. */
export function afterGerald(day: GeraldDay): string {
  const [first] = day.field, { losses } = bellRecord([day]);
  if (!losses) return `${first!.name} won the Pen. Nobody beat Gerald. The Bell Ringers want an encore.`;
  const more = day.field.slice(1).filter((b) => b.result === 'bowed').map((b) => b.name);
  const others = more.length < 2 ? more[0] : `${more.slice(0, -1).join(', ')} and ${more[more.length - 1]}`;
  return `${first!.name} beat Gerald and won the Pen. ${others ? `${others} beat him too. ` : ''}The Bell Ringers give ${first!.name} his bell.`;
}
export function boutWords(b: GeraldBout): string {
  const took = b.help === 'torch' ? 'Torch' : b.help === 'net' ? (b.held ? 'Net held' : 'Net missed') : (b.held ? 'Stopped for meat' : 'Ignored the meat');
  return `${took} · ${counted(b.blows, 'hit')} with the ${WEAPON[b.weapon]} · ${counted(b.rounds, 'round')}`;
}
export const retirement = (day: GeraldDay, home = false): string => day.field[0]!.result !== 'bowed' ? '' : home ? BELL.home : keepsGerald(day) ? BELL.invite : BELL.away;
