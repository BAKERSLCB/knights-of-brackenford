// Week six, from a fresh house. These steps exercise the same stage screen as the live save.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { departureArt, roadside } from '../../src/art/knights/road/wagon';
import { newGame, nextWeek, stageNow, type Desk, type Game } from '../../src/knights/game';
import { CARGO_IDS, numbersOf, pointsAt, textOf } from '../../src/knights/tourney';
import { programme } from '../../src/knights/ui/departure';
import { comfortProblems } from '../../src/knights/ui/rules';
import { open } from '../../src/knights/ui/screens/stage';
import { WAGON_CSS } from '../../src/knights/ui/wagonStyle';
import { StubNode, stubDocument } from '../ui/stubDom';

vi.mock('../../src/knights/ui/faces', async (real) => ({ ...(await real<object>()), face: () => new StubNode('span') }));
vi.mock('../../src/knights/joust/canvas', async (real) => ({ ...(await real<object>()), toCanvas: () => new StubNode('canvas') }));
beforeEach(() => stubDocument());
afterEach(() => { vi.unstubAllGlobals(); });

const COLOURS = 'lastlight-teal';
function week(when = 6): Game {
  let game = newGame({ seed: 19, name: 'Briarwood', colours: COLOURS });
  while (game.house.week < when) game = nextWeek(game);
  return game;
}
function departure(game = week()) {
  const saveNow = vi.fn(), home = vi.fn(), say = vi.fn(), go = vi.fn();
  const desk = { game: () => game, set: (next: Game) => { game = next; }, go, home, say, saveNow, tell: () => {} };
  const page = open(desk as unknown as Desk<Game>), root = page.node as unknown as StubNode;
  const get = (selector: string): StubNode => root.querySelector(selector)!;
  const item = (id: string): StubNode => get(`[data-cargo="${id}"]`);
  const tap = (name: string) => root.all().find((b) => b.tagName === 'BUTTON' && (b.textContent === name || b.attrs['aria-label'] === name))!.click();
  return { ...desk, page, root, get, item, tap };
}

describe('setting off', () => {
  it('puts real rewards on the buttons, the trophy beside them, and the stories behind them', () => {
    const { root, get, game, go } = departure();
    expect(root.querySelectorAll('.kn-main')).toHaveLength(1);
    expect(get('.kn-main').textContent).toBe('Who goes?');
    expect(get('.kh-loaded').textContent).toContain('8 of 8 spaces');
    expect(get('.kh-trophy').textContent).toBe('The Ladle is theirs');
    expect(get('.kh-trophy').querySelector('.kh-crowns')).toBeNull();
    get('.kh-trophy').click(); expect(go).toHaveBeenCalledWith('trophies');
    const first = stageNow(game())!.events[0]!, winner = numbersOf(first).prizes.find((p) => p.place === 1)!;
    const row = get('.kh-contest'), details = get('.kh-pitch');
    expect(row.textContent).toContain(textOf(first).title);
    expect(row.textContent).toContain(`${winner.crowns} crowns`);
    expect(row.textContent).toContain(`${pointsAt(first, 1)} points`);
    expect(details.hidden).toBe(true); expect(row.attrs['aria-expanded']).toBe('false');
    row.click(); expect(details.hidden).toBe(false); expect(details.textContent).toContain(textOf(first).pitch);
    expect(row.attrs['aria-expanded']).toBe('true');
    row.click(); expect(details.hidden).toBe(true);
  });

  it('keeps an unannounced entry secret in the text, picture, stakes and warnings', () => {
    const stop = stageNow(week())!, o = stop.events[0]!;
    const entry = { ...o, stage: { ...o.stage!, secret: true as const } };
    const board = programme({ ...stop, events: [entry] }, [], null, []) as unknown as StubNode;
    expect(board.querySelector('.kh-contest')!.textContent).toBe('A secret');
    expect(board.querySelector('.kh-cargo')).toBeNull();
    expect(board.querySelector('.kh-crowns')).toBeNull();
    expect(board.textContent).not.toContain(textOf(o).title);
    expect(board.textContent).not.toContain(textOf(o).pitch);
  });

  it('shows doubled first-place points at the Grand Tourney', () => {
    const { root } = departure(week(12));
    const prizes = root.querySelectorAll('.kh-stakes');
    expect(prizes).toHaveLength(3);
    for (const stake of prizes) expect(stake.textContent).toContain('20 points');
  });

  it('previews lost entries, accounts for weight, and commits only on setting off', () => {
    const { get, item, tap, page, game, saveNow, say } = departure();
    get('.kh-repack').click();
    expect(item('armour').attrs['aria-disabled']).toBe('true');
    expect(item('armour').textContent).toContain('Free 2 spaces');
    item('bows').click();
    expect(get('.kn-status').textContent).toContain('7 of 8 spaces');
    expect(get('.kh-total').textContent).toContain('You’ll miss The Popinjay');
    expect(item('armour').textContent).toContain('Free 1 space');
    item('armour').click(); expect(item('armour').attrs['aria-pressed']).toBe('false');
    tap('Done'); expect(get('.kh-contest').textContent).toContain('Needs bows');
    tap('Who goes?'); tap('Back');
    get('.kh-repack').click(); item('bows').click(); page.back!(); // discard the edit
    expect(get('.kh-loaded').textContent).toContain('7 of 8 spaces');
    get('.kh-repack').click(); item('bows').click(); tap('Done');
    expect(get('.kh-contest').textContent).not.toContain('Needs bows');
    expect(game().stages.trip).toBeNull(); expect(saveNow).not.toHaveBeenCalled();
    tap('Who goes?'); tap('Set off');
    expect(say).not.toHaveBeenCalled(); expect(saveNow).toHaveBeenCalledOnce();
    expect(game().stages.trip?.cargo).toContain('bows');
  });

  it('preserves even an empty load on both routes back and sends only the jousting kit with a lone rider', () => {
    const { get, item, tap, page, game, root } = departure();
    get('.kh-repack').click();
    for (const id of CARGO_IDS) if (item(id).attrs['aria-pressed'] === 'true') item(id).click();
    tap('Done'); tap('Who goes?'); page.back!();
    expect(get('.kh-loaded').textContent).toContain('0 of 8 spaces');
    tap('Send one jouster'); tap('Back');
    expect(get('.kh-loaded').textContent).toContain('0 of 8 spaces');
    tap('Send one jouster');
    expect(root.querySelectorAll('.kh-pick').filter((n) => n.attrs['aria-pressed'] === 'true')).toHaveLength(1);
    tap('Set off');
    expect(game().stages.trip).toMatchObject({ how: 'alone', cargo: ['joust'] });
  });

  it('asks before sitting out', () => {
    const { tap, game, saveNow } = departure();
    tap('Stay at home'); tap('Back'); expect(saveNow).not.toHaveBeenCalled();
    tap('Stay at home'); tap('Skip this stage');
    expect(game().stages.trip?.how).toBe('home'); expect(saveNow).toHaveBeenCalledOnce();
  });

  it('explains missing kit and money before trying to travel', () => {
    const game = week(), { get, item } = departure({ ...game, house: { ...game.house, crowns: 1 } });
    get('.kh-repack').click(); item('joust').click(); item('bows').click();
    expect(item('feast').textContent).toContain('costs 35 crowns');
    expect(item('chariot').textContent).toContain('need a cart');
    for (const id of ['chariot', 'feast']) {
      expect(item(id).attrs['aria-disabled']).toBe('true');
      item(id).click(); expect(item(id).attrs['aria-pressed']).toBe('false');
    }
  });
});

it('adds countryside on the two sides without changing a pixel of the wagon', () => {
  const centre = departureArt(COLOURS, CARGO_IDS, 'cross'), wide = roadside(centre);
  const margin = (wide.w - centre.w) / 2;
  expect(margin).toBeGreaterThan(0);
  expect(wide.h).toBe(centre.h);
  expect(wide.opaqueCount()).toBe(wide.w * wide.h);
  for (let y = 0; y < centre.h; y++) {
    const row = wide.data.subarray((y * wide.w + margin) * 4, (y * wide.w + margin + centre.w) * 4);
    expect(row.every((channel, i) => channel === centre.data[y * centre.w * 4 + i])).toBe(true);
  }
});

it('paints every item and the house colours and badge in the actual picture', () => {
  const full = departureArt(COLOURS, CARGO_IDS, 'cross').data;
  const same = (pixels: Uint8ClampedArray) => pixels.every((b, i) => b === full[i]);
  expect(same(departureArt(COLOURS, CARGO_IDS, 'cross').data)).toBe(true);
  for (const id of CARGO_IDS) expect(same(departureArt(COLOURS, CARGO_IDS.filter((c) => c !== id), 'cross').data), id).toBe(false);
  expect(same(departureArt(COLOURS, CARGO_IDS, 'goose').data)).toBe(false);
  expect(same(departureArt('royal-guard', CARGO_IDS, 'cross').data)).toBe(false);
  expect(comfortProblems(WAGON_CSS)).toEqual([]);
});
