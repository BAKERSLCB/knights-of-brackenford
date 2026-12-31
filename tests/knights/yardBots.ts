// npx vite-node tests/knights/yardBots.ts
// Each row gets the same first outings. A good guess is rewarded only when the draw would allow it.
import { PLACES } from '../../src/labs/knights/yard/field';
import { defaultPlan, resolveTrip, tracks } from '../../src/labs/knights/yard/trail';
import { startYard } from '../../src/labs/knights/yard/yard';

const trips = 2000;
const rows = PLACES.flatMap((place) => (['alone', 'watch', 'miss signs', 'close'] as const).map((call) => {
  let found = 0, hurt = 0, net = 0;
  for (let seed = 1; seed <= trips; seed++) {
    const y = startYard(seed), party = defaultPlan(y, place), { companion: _, ...solo } = party;
    const { site } = tracks(y, place);
    const { yard, result } = resolveTrip(y, call === 'alone' ? solo : party, call === 'close' ? 'close' : 'watch',
      call === 'miss signs' ? site === 0 ? 1 : 0 : site)!;
    if (yard.pending) found++;
    if (result.hurt) hurt++;
    net += (yard.pending?.worth ?? 0) - result.fee;
  }
  return { place, call, trips, found, hurt, netIfSold: net / trips };
}));
console.table(rows);
