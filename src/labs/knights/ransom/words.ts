// The letters, the clerk's reckoning and every reason a house might turn you down.
import { HOUSES, KNIGHTS, type KnightId } from '../../../art/knights';
import { seasonAt, weekAt, type Day } from '../../../knights/house';
import type { Beat, Melee, Side } from '../../../knights/melee';
import { other } from '../../../match/joust';
import { upright, winnerOf } from './record';
import { ageOf, captainedBy, missesOnWait, net, spare, type Decision, type Horse, type Stay } from './ransom';
import { COLOURS, FOUR, RANSOM as T, type Case } from './tuning';

export const cases: Record<Case, string> = {
  usual: 'Full purses', short: 'Short of crowns', broke: 'Penniless losers',
  stage: 'Home for next stage', eve: 'Before the Grand', grand: 'At the Grand', transfer: 'A transfer due',
  retire: 'Last day of service', empty: 'No supper to spare', young: 'Young captains',
};
export const house = (s: Side): string => HOUSES[COLOURS[s]].name;
export const nameOf = (id: KnightId): string => KNIGHTS[id].name;
export const horseName = (horse: Horse): string => horse === 'hazel' ? 'Hazel' : 'Damson';
export const week = (d: Day): string => `Season ${seasonAt(d)} · Week ${weekAt(d)}`;
export const captain = (s: Side, test: Case): string => `Captain ${nameOf(FOUR[s][0])}, ${ageOf(s, test)}`;
export const risk = `All four standing, all four rivals down. If the losing captain falls on the last beat, the winners keep them for ransom. Ages ${T.age} and up.`;

export function by(d: Day, until: number): string {
  const end = { ...d, turn: until };
  return seasonAt(d) === seasonAt(end) ? `week ${weekAt(end)}` : 'week one next season';
}
/** A shout or a healing hand comes before the blows. A second wind comes afterwards. */
export function beatLine(b: Beat): string {
  const who = (id: string): string => nameOf(id as KnightId);
  const up = ({ id }: { id: string }): string => `${who(id)} got back up.`;
  const down = b.blows.filter((blow) => blow.floored).map((blow) => `${who(blow.by)} floored ${who(blow.on)}.`);
  return [...b.rises.map(up), ...down, ...b.winds.map(up)].join(' ');
}
export function result(m: Melee): string {
  const winner = winnerOf(m);
  return `${house(winner)} win · ${upright(m, winner)}–${upright(m, other(winner))} standing`;
}
export function noGuest(m: Melee, test: Case): string {
  const winner = winnerOf(m), home = other(winner);
  if (m.verdict?.by === 'judges') return 'The judges had their say. Nobody stays for supper on a points win.';
  if (m.verdict?.by === 'banner') return 'They took the banner. Cloth is all they get.';
  if (upright(m, winner) < T.standing || upright(m, home)) return 'Only a clean sweep with all four winners on their feet earns a ransom.';
  if (ageOf(home, test) < T.age) return `${nameOf(FOUR[home][0])} is under ${T.age}. The young go straight home.`;
  return 'Their captain was already down before the last beat.';
}

export function offer(g: Stay, a: Decision): string {
  const horse = spare(g), keep = g.keeper === g.you;
  switch (a) {
    case 'ask': return `Ask ${T.fair}`;
    case 'silly': return `Demand ${T.silly}`;
    case 'horse': return horse ? `Trade horse · ${horseName(horse)}` : keep ? 'Ask for a horse' : 'No spare horse';
    case 'free': return 'Send home free';
    case 'pay': return `Pay ${T.fair}`;
    case 'less': return `Offer ${T.half}`;
    case 'mercy': return 'Beg a favour';
    case 'agree': return g.reply?.kind === 'counter' ? `Agree to ${g.reply.amount}` : 'Agree';
    case 'next': return 'Next week';
    case 'wait': {
      const cost = keep ? `${T.supper} for supper` : 'they pay for supper';
      if (g.now.turn + 1 === g.until) return keep ? `Wait · ${cost}, then free` : 'Wait · home free next week';
      return missesOnWait(g) ? `Wait · ${keep ? cost + ', ' : ''}${nameOf(g.captain)} misses a start` : `Wait · ${cost}`;
    }
  }
}

export function news(g: Stay): string {
  const { reply, receipt } = g, who = nameOf(g.captain);
  if (g.thanks) return `“${who} came back singing your praises. Come to ${house(g.home)}. We owe you a supper.”`;
  if (receipt) {
    switch (receipt.end) {
      case 'paid': return `Agreed. ${house(g.home)} paid ${receipt.amount} crowns to ${house(g.keeper)}. ${receipt.amount === T.half && g.now.turn + 1 === g.until ? 'Better that than another supper.' : 'The purse covered it.'}`;
      case 'horse': return `Agreed. ${house(g.home)} had a spare horse. ${horseName(receipt.horse!)} now belongs to ${house(g.keeper)}.`;
      case 'free': return '“You sent our captain back for nothing. We’ll remember that.”';
      case 'mercy': return '“No gold, no horse? Go home and eat. You owe us a good turn.”';
      case 'noSupper': return 'The winners cannot afford supper. No board, no ransom.';
      case 'limit': return 'Time’s up. No ransom paid. The cook has barred the door.';
      case 'stage': return 'Home free before the next stage opens. Their name is on the list.';
      case 'grand': return 'Home free in time to enter the Grand. The herald insists.';
      case 'winter': return 'The season turned. Nobody owes a ransom in the new year.';
      case 'transfer': return 'The transfer fell due. Home first, then on to the new house.';
      case 'retire': return 'Service ended this morning. Home in time for the farewell.';
    }
  }
  if (reply) {
    switch (reply.why) {
      case 'reserve': return `“${T.reserve} crowns must feed the house. Take ${reply.amount} and no more.”`;
      case 'meet': return `“${T.half} won’t do. Make it ${reply.amount} and we’ll call it square.”`;
      case 'tooMuch': return `“${T.silly} crowns? We could build a castle for that. A small one.”`;
      case 'noMoney': return '“We haven’t a crown. Would you take a song?”';
      case 'noHorse': return '“Our last spare horse went to the miller. We’ve only the saddle.”';
      case 'noMercy': return '“You’ve enough to pay. We can hear it jingling.”';
    }
  }
  if (g.you === g.home) return `“We have your captain. They are well. They will not stop talking. Send ${T.fair} crowns.”`;
  return g.suppers ? 'A new week. Another offer? The cook is counting the loaves.' : `${who} fell on the last beat. What will you take to let them go?`;
}

export function where(g: Stay): string {
  if (g.left === 'transfer') return `Moved to ${HOUSES.emerald.name}`;
  if (g.left === 'retire') return 'Retired in good health';
  if (g.receipt) return `Home with ${house(g.home)}`;
  return `Captain of ${house(g.home)}`;
}
export function watch(g: Stay): string {
  const acting = nameOf(captainedBy(g, g.home));
  if (!g.receipt) return `${acting} leads. No starts or transfers.`;
  if (g.due === 'transfer' && !g.left) return 'Transfer due next week.';
  if (g.due === 'retire' && !g.left) return 'Retirement due next week.';
  return g.left ? `${acting} leads ${house(g.home)}.` : `${acting} leads again, fit to enter.`;
}
export function accounts(g: Stay): string {
  const gain = net(g, g.you);
  return `${g.suppers * T.supper} on supper · Your net ${gain > 0 ? '+' : ''}${gain} crowns`;
}
export const missed = (g: Stay): string => `${g.away} week${g.away === 1 ? '' : 's'} away · ${g.missed} start${g.missed === 1 ? '' : 's'} lost`;
