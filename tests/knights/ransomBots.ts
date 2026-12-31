// npx vite-node tests/knights/ransomBots.ts
// Same seeds for every pairing and the same actual melee for every negotiation. No tour fees or prizes.
import { STAT_IDS, type StatId } from '../../src/art/knights';
import { muster, type Fighter, type Side } from '../../src/knights/melee';
import { record, team, winnerOf } from '../../src/labs/knights/ransom/record';
import { afterMelee, decide, net, type Decision } from '../../src/labs/knights/ransom/ransom';
import type { Case } from '../../src/labs/knights/ransom/tuning';

const from = Number(process.env['RANSOM_FROM'] ?? 10001), bouts = Number(process.env['RANSOM_BOUTS'] ?? 10000);
const weaker = (s: Side): Fighter[] => team(s).map((f) => ({ ...f, stats: Object.fromEntries(
  STAT_IDS.map((id) => [id, Math.max(5, f.stats[id] - 15)]),
) as Record<StatId, number> }));
const policies: [Case, ...Decision[]][] = [
  ['usual', 'ask'], ['usual', 'free'], ['usual', 'horse'], ['usual', 'silly', 'wait', 'ask'],
  ['usual', 'wait', 'wait', 'ask'], ['usual', 'wait', 'wait', 'wait'], ['stage', 'ask'], ['stage', 'wait', 'wait'], ['eve', 'wait', 'wait'], ['grand', 'wait'],
];

function measure(name: string, left: Fighter[], right: Fighter[]): void {
  const wins = { left: 0, right: 0 }, kept = { left: 0, right: 0 };
  const totals = policies.map(([test, ...plan]) => ({ policy: [test, ...plan].join(' '), suppers: 0, away: 0, missed: 0, keeperNet: 0, tealNet: 0, horses: 0 }));
  for (let seed = from; seed < from + bouts; seed++) {
    const m = record(muster(seed, left, right)), keeper = winnerOf(m);
    wins[keeper]++;
    if (!afterMelee(m, keeper, 'usual')) continue;
    kept[keeper]++;
    for (const [i, [test, ...plan]] of policies.entries()) {
      let g = afterMelee(m, keeper, test)!;
      for (const action of plan) g = decide(g, action);
      if (!g.receipt) throw new Error(`Open claim at seed ${seed}, ${test} ${plan.join(' ')}`);
      const t = totals[i]!;
      t.suppers += g.suppers; t.away += g.away; t.missed += g.missed;
      t.keeperNet += net(g, g.keeper); t.tealNet += net(g, 'left'); t.horses += Number(!!g.receipt.horse);
    }
  }
  console.log(name, { from, bouts, wins, kept });
  const mean = (n: number): number => Number((n / bouts).toFixed(4));
  console.table(totals.map((t) => ({ ...t, netPerBout: mean(t.keeperNet), tealPerBout: mean(t.tealNet), missedPerBout: mean(t.missed) })));
}

if (!Number.isSafeInteger(bouts) || bouts < 1 || !Number.isSafeInteger(from) || from < 1) throw new Error('Use positive whole numbers.');
measure('Matched', team('left'), team('right'));
measure('Weaker Dragon', team('left'), weaker('right'));
measure('Weaker Teal', weaker('left'), team('right'));
