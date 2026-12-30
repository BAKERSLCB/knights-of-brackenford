// The menu down the side: everything has a place in it, nothing in it moves, and what can't be opened says why.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { groupOf, MENU, menuNow, newGame, nextWeek, SCREENS, type Game, type MenuPlace } from '../../src/knights/game';
import { turnOf } from '../../src/knights/house';

const start = (seed = 7): Game => newGame({ seed, name: 'House Test', colours: 'lastlight-teal' });
const places = (g: Game): MenuPlace[] => menuNow(g).flatMap((m) => m.places), place = (g: Game, screen: string): MenuPlace => places(g).find((p) => p.screen === screen)!;

describe('the menu', () => {
  it('has one place, or one page that leads to it, for every screen but Settings', () => {
    const all = MENU.flatMap((g) => [...g.places.map((p) => p.screen), ...g.steps]);
    expect([...all, 'settings'].sort()).toEqual(SCREENS.map((s) => s.id).sort());
    for (const { places: rows } of MENU) expect(rows.length).toBeLessThanOrEqual(6);
  });
  it('knows which group a screen is in', () => {
    expect([groupOf(null), groupOf('settings'), groupOf('entry'), groupOf('armoury'), groupOf('liege')]).toEqual([null, null, 'season', 'knights', 'post']);
  });
  it('never moves or drops anything, and always says why something is shut, for two seasons', () => {
    let game = start(4);
    const names = places(game).map((p) => p.label);
    while (game.house.season <= 2) {
      const now = places(game);
      expect(now.map((p) => p.label)).toEqual(names);
      for (const p of now) if (p.shut) { expect(p.shut.short, p.screen).toMatch(/^.{4,16}$/); expect(p.waiting || p.fresh, p.screen).toBe(false); }
      game = nextWeek(game);
    }
    expect(places(game).some((p) => p.shut?.locked)).toBe(false);
  });
  it('opens each place in the week it said it would', () => {
    let game = start(11);
    const said = new Map(places(game).flatMap((p) => (p.shut?.locked ? [[p.screen, p.shut] as const] : [])));
    expect(said.get('quests')).toMatchObject({ short: 'Week 5', why: 'Quests: not until week 5.' });
    expect(said.get('hosting')).toMatchObject({ short: 'Season 2', why: 'Host a tourney: not until week 1 of season 2.' });
    const opened = new Map<string, string>();
    while (opened.size < said.size) {
      game = nextWeek(game);
      for (const p of places(game)) if (!p.shut?.locked && said.has(p.screen) && !opened.has(p.screen)) opened.set(p.screen, `not until week ${game.house.week}${game.house.season > 1 ? ` of season ${game.house.season}` : ''}.`);
      if (turnOf(game.house) > 30) break;
    }
    // A quest can bring a lodger home before their week.
    for (const [screen, shut] of said) if (screen !== 'lodgers') expect(shut.why, screen).toContain(opened.get(screen));
  });
  it('says what is empty, and has a dot for what is new or waiting', () => {
    const first = start();
    expect(place(first, 'infirmary').shut).toEqual({ locked: false, short: 'Nobody hurt', why: 'Infirmary: nobody hurt.' });
    expect(place(first, 'banner').shut).toBeNull();
    expect(places(first).filter((p) => p.waiting || p.fresh)).toEqual([]);
    expect(place(nextWeek(first), 'calendar')).toMatchObject({ shut: null, fresh: true });
  });
  it('is the only way back to the village from a page, so no page has a button of its own for it', () => {
    const dir = new URL('../../src/knights/ui/screens/', import.meta.url);
    for (const f of readdirSync(dir)) expect(readFileSync(new URL(f, dir), 'utf8'), f).not.toMatch(/back: \{ name: 'Back to the village'/);
  });
});
