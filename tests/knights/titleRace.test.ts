// The title sums, held against whole seasons that bots really play: tents, carts, a stage of their own, and events nobody went to. Whatever the
// steward says at any moment, the season has to end as he said.
import { expect, it, vi } from 'vitest';
import type { Game } from '../../src/knights/game';

const seen: Game[] = [];
// Every state a player could have looked at the page in: before and after anything that moves the week on.
vi.mock('../../src/knights/game', async (real) => {
  const all = await real<Record<string, unknown>>();
  const watched = (f: (...a: unknown[]) => unknown) => (...a: unknown[]): unknown => { seen.push(a[0] as Game); const r = f(...a) as { game?: Game } | Game; const g = 'house' in r ? r : r.game; if (g) seen.push(g as Game); return r; };
  return { ...all, ...Object.fromEntries(['setOff', 'takeWay', 'rideOn', 'goOn', 'sendFor', 'enterCompetition', 'finish', 'sitOut', 'nextWeek'].map((name) => [name, watched(all[name] as (...a: unknown[]) => unknown)])) };
});
import { eightHouses, onTheRoad, seasonTable, tentsBy, titleSums, tourOf } from '../../src/knights/game';
import { tableOf } from '../../src/knights/stages';
import { pointsAt } from '../../src/knights/tourney';
import { sumsText } from '../../src/knights/ui/sums';
import { PLANS, play } from './gameBots';

it('is never wrong about how a season ends, whatever the house gets up to', () => {
  const said = new Set<string>(), places = new Set<string>();
  for (const [seed, plan] of [[5, PLANS.nomad], [7924, PLANS.sensible]] as const) {
    seen.length = 0; play(seed, 3, plan);
    for (const season of [1, 2, 3]) {
      const all = seen.filter((g) => g.stages.season === season && g.house.season === season), end = all.find((g) => g.stages.results.some((r) => r.host === null && r.done))!;
      const { results } = end.stages, houses = eightHouses(end), me = houses[0]!, final = seasonTable(end).map((r) => r.house), stops = tourOf(end);
      const got = (id: string, h: string): number => results.flatMap((r) => r.events).find((e) => e.id === id)?.points[h as typeof me] ?? 0;
      /** Whether yours was top once this event was over. */
      const topAfter = (id: string): boolean => { const at = results.findIndex((r) => r.events.some((e) => e.id === id)), day = results[at]!; return tableOf(houses, [...results.slice(0, at), { ...day, events: day.events.slice(0, day.events.findIndex((e) => e.id === id) + 1) }])[0]!.house === me; };
      // What the sums stand on: no two houses are paid for the same place, and only one that might leave its kit at home isn't paid at all.
      for (const o of stops.flatMap((s) => s.events)) { const left = houses.map((_, i) => pointsAt(o, i + 1)); for (const h of houses) { const n = got(o.id, h); if (n) { expect(left, `${o.id} ${h}`).toContain(n); left.splice(left.indexOf(n), 1); } } }
      let gone: readonly string[] = [];
      for (const g of new Set(all)) {
        const sums = titleSums(g);
        if (!sums) continue;
        const { need: n, events } = sums, day = events.filter((e) => e.stage!.id === events[0]!.stage!.id), last = day[day.length - 1]!.id, about = `season ${season}, week ${g.house.week}: ${sumsText(g, sums)}`, top = 'season' in n && !n.season ? topAfter(last) : final[0] === me;
        said.add(n.what); places.add(onTheRoad(g) ? 'road' : tentsBy(g) ? 'tents' : g.competitions.running ? 'riding' : g.stages.trip?.how ?? 'home');
        const did = 'aims' in n && n.aims.every((a) => got(a.id, me) >= pointsAt(events.find((e) => e.id === a.id)!, a.place));
        expect(sums.out, about).not.toContain(final[0]); expect(gone.filter((h) => !sums.out.includes(h as typeof me)), about).toEqual([]); gone = sums.out;
        if (sums.champion) expect(final[0], about).toBe(sums.champion);
        if (n.what === 'safe') expect(top, about).toBe(true);
        if (n.what === 'do' && did) expect(n.season ? top : topAfter(n.aims[n.aims.length - 1]!.id), about).toBe(true);
        if (n.what === 'ahead' && got(n.id, me) > got(n.id, n.of)) expect(top, about).toBe(true);
        if (n.what === 'hold' && did && (n.season ? events : day).reduce((sum, e) => sum + got(e.id, n.of), 0) <= n.most) expect(top, about).toBe(true);
        if (n.what === 'later') expect(topAfter(last), about).toBe(false);
        if (n.what === 'out') { expect(final[0], about).not.toBe(me); expect(final.indexOf(me) + 1, about).toBeGreaterThanOrEqual(n.best); }
        if (sums.instead?.what === 'place' && sums.instead.sure) expect(final.indexOf(me) + 1, about).toBeLessThanOrEqual(sums.instead.place);
      }
    }
  }
  expect(said.size).toBeGreaterThan(3); for (const at of ['road', 'tents', 'riding', 'wagon', 'home']) expect([...places]).toContain(at);
}, 120_000);
