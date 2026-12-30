// Closing the house when the device won't save: the house must stay open and say so, and the last good save must stay as it was.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CHECKS, gameFrom, LINES, newGame, nextWeek, saveOf, SCREENS, type Undone } from '../../src/knights/game';
import { HouseSaves } from '../../src/knights/save';
import { openGame } from '../../src/knights/ui/shell';
import { closeTopMost } from '../../src/ui/back';
import { installLocks } from '../helpers/writerLocks';
import { StubNode, stubDocument } from '../ui/stubDom';

/** Somebody in the village has finished what they were doing. */
const done = vi.hoisted(() => vi.fn());
vi.mock('../../src/knights/ui/town', () => ({ townPicture: () => ({ node: new StubNode('div'), draw: () => {}, stage: {
  setHouse: () => {}, setWeek: () => {}, setLand: () => {}, setRuins: () => {}, setHomes: () => {}, setTime: () => {}, follow: () => {}, cover: () => {}, reveal: () => {}, pop: done, portrait: () => null, centreTile: () => ({ x: 5, y: 5 }), cast: { cheer: () => {} }, ghost: null, selected: null,
} }) }));
vi.mock('../../src/knights/joust/canvas', async (real) => ({ ...await real<object>(), toCanvas: () => new StubNode('canvas') }));
vi.mock('../../src/knights/ui/homecoming', () => ({ homecomings: () => ({ node: new StubNode('div'), look: () => {}, frame: () => {}, stop: () => {} }) }));
/** Whatever the week would leave undone. Nothing, for most of these: they are about saving. */
let left: Undone[] = [];
vi.mock('../../src/knights/game/undone', () => ({ undone: () => left }));
/** What was felt, and what was heard. */
const audio = vi.hoisted(() => ({ feel: vi.fn(), playSfx: vi.fn() }));
vi.mock('../../src/knights/ui/settings', () => ({ settings: () => ({ textSize: 'normal', muted: true, buzz: true }), changeSettings: () => {}, canBuzz: () => true, houseAudio: () => audio, wordyTells: () => false }));
vi.mock('../../src/knights/ui/faces', () => ({ face: () => new StubNode('span'), statIcon: () => new StubNode('span'), crowns: (n: number) => new StubNode('span', String(n)) }));
vi.mock('../../src/knights/ui/fixture', () => ({ fixtureCard: () => new StubNode('button') }));

/** A phone whose storage can be made to refuse every write. Slot 2 holds something that is nobody's business here. */
const kept = new Map<string, string>();
/** The screen's next frame, run by hand. */
let frame: (now: number) => void = () => {}, clock = 0;
const frames = (n: number): void => { clock = Math.max(clock, performance.now()); for (let i = 0; i < n; i++) frame(clock += 100); };
/** What the shell and the autosave are listening for. */
const heard = new Map<string, Set<() => void>>(), hear = (name: string, run: () => void): void => { heard.set(name, (heard.get(name) ?? new Set()).add(run)); };
const happen = (type: string): void => { for (const run of heard.get(type) ?? []) (run as (e: { type: string }) => void)({ type }); };
let full = false, held = new Set<string>();
const storage = {
  getItem: (k: string) => kept.get(k) ?? null, removeItem: (k: string) => { kept.delete(k); },
  setItem: (k: string, v: string) => { if (full) throw Object.assign(new Error('no room'), { name: 'QuotaExceededError' }); kept.set(k, v); },
};
const saves = (): HouseSaves => new HouseSaves({ checks: CHECKS, storage: () => storage });

beforeEach(() => {
  left = []; heard.clear(); done.mockClear(); kept.clear(); kept.set('nrl-save-1', 'rugby'); full = false;
  ({ held } = installLocks()); stubDocument();
  Object.assign(document, { visibilityState: 'visible', addEventListener: hear, removeEventListener: () => {} });
  const page = { addEventListener: () => {}, removeEventListener: () => {}, setTimeout, clearTimeout, location: { reload: () => {} }, devicePixelRatio: 1 };
  vi.stubGlobal('window', page);
  for (const name of ['removeEventListener', 'cancelAnimationFrame']) vi.stubGlobal(name, () => 0);
  vi.stubGlobal('addEventListener', hear);
  vi.stubGlobal('requestAnimationFrame', (run: (now: number) => void) => { frame = run; return 1; });
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

/** Open a house saved in week 2, then play into week 3 with the storage full. */
async function stuck() {
  const game = nextWeek(newGame({ seed: 7, name: 'House Test', colours: 'lastlight-teal' })), made = await saves().start(1, saveOf(game));
  if (!made.ok) throw new Error(made.message);
  const host = new StubNode('div'), left = vi.fn();
  (document.body as unknown as StubNode).appendChild(host);
  openGame(host as never, made.house, game, left);
  const find = (words: string) => host.all().find((n) => n.tagName === 'BUTTON' && n.textContent.includes(words));
  const tap = async (words: string): Promise<void> => { await vi.waitFor(() => expect(find(words), words).toBeTruthy(), 20_000); find(words)!.click(); await Promise.resolve(); };
  await Promise.resolve();
  const before = new Map(kept);
  full = true;
  await tap('Next week'); await tap('Back to work'); await tap('Settings');
  const trouble = host.querySelector('.kh-trouble')!;
  return { host, left, find, tap, before, trouble };
}
async function stored(): Promise<number> {
  const read = await saves().open(1);
  if (!read.ok) throw new Error(read.message);
  read.house.close();
  return gameFrom(read.sections)!.house.week;
}

/** Let the village run until some of them have finished something. */
const untilDone = (n = 1): Promise<void> => vi.waitFor(async () => { frames(60); await Promise.resolve(); expect(done.mock.calls.length).toBeGreaterThanOrEqual(n); }, 20_000);
/** The week in the newest copy on the phone, read without opening the house a second time. */
const storedNow = async (): Promise<number> => Math.max(...[...kept].filter(([k]) => k.startsWith('brackenford-save-1-')).map(([, v]) => JSON.parse(v).sections.house.week as number));

describe('closing a house that can’t be saved', () => {
  it('keeps the house open, says why, and leaves the last good save alone', async () => {
    const { host, left, tap, before, trouble } = await stuck();
    await tap('Save and close');
    expect(left).not.toHaveBeenCalled();
    expect(host.childNodes).toHaveLength(1);
    expect(trouble.hidden).toBe(false);
    expect(trouble.textContent).toContain('no room left to save');
    expect(host.textContent).toContain('Week 3');
    expect(kept).toEqual(before);
    // Its lock is still held, so another tab can't open it and play on from the older save.
    expect(held.size).toBe(1);
  }, 30_000);

  it('closes with everything saved once there is room', async () => {
    const { host, left, tap } = await stuck();
    await tap('Save and close');
    full = false;
    await tap('Save and close');
    expect(left).toHaveBeenCalledTimes(1);
    expect(host.childNodes).toHaveLength(0);
    await vi.waitFor(() => expect(held.size).toBe(0));
    expect(await stored()).toBe(3);
    expect(kept.get('nrl-save-1')).toBe('rugby');
  }, 30_000);

  it('can be tried again from the message, without closing', async () => {
    const { left, tap, trouble } = await stuck();
    await tap('Save and close');
    full = false;
    await tap('Try again');
    expect(trouble.hidden).toBe(true);
    expect(left).not.toHaveBeenCalled();
    await tap('Save and close');
    expect(await stored()).toBe(3);
  }, 30_000);

  it('takes the message down when any later save works, not only a retry', async () => {
    const { left, find, tap, trouble } = await stuck();
    await tap('Save and close');
    full = false;
    await tap('Village'); await tap('Next week');
    expect(trouble.hidden).toBe(true);
    expect(left).not.toHaveBeenCalled();
    expect(await storedNow()).toBe(4);
    full = true;
    await tap('Back to work'); await tap('Next week');
    // They stayed. A save that fails now is told, but doesn't offer to throw the week away.
    expect(trouble.hidden).toBe(false);
    expect(find('Try again')).toBeTruthy();
    expect(find('Close without saving')).toBeUndefined();
    await tap('Back to work'); // the paper has loaded, so nothing is still on its way when the test ends
  }, 60_000);

  it('keeps the way out while the village runs on by itself, and drops it when they open a page', async () => {
    const { find, tap } = await stuck();
    await tap('Village');
    closeTopMost();
    expect(find('Close without saving')).toBeTruthy();
    await untilDone();
    expect(find('Close without saving')).toBeTruthy();
    await tap('Settings');
    expect(find('Close without saving')).toBeUndefined();
    await tap('Save and close');
    expect(find('Close without saving')).toBeTruthy();
  }, 60_000);

  it('drops the way out once they play on with the phone still full', async () => {
    const { find, tap, trouble } = await stuck();
    await tap('Save and close');
    expect(find('Close without saving')).toBeTruthy();
    await tap('Village'); await tap('Next week');
    expect(trouble.hidden).toBe(false);
    expect(find('Close without saving')).toBeUndefined();
    await tap('Back to work');
  }, 60_000);

  it('does the same for Back from the village', async () => {
    const { left, tap, trouble } = await stuck();
    await tap('Village');
    closeTopMost();
    expect(left).not.toHaveBeenCalled();
    expect(trouble.hidden).toBe(false);
    full = false; closeTopMost();
    expect(left).toHaveBeenCalledTimes(1);
    expect(await stored()).toBe(3);
  }, 30_000);

  it('offers a way out to someone who can’t make room, and it goes back to the last good save', async () => {
    const { left, find, tap, before } = await stuck();
    expect(find('Close without saving')).toBeUndefined();
    await tap('Save and close');
    await tap('Close without saving');
    expect(left).toHaveBeenCalledTimes(1);
    expect(kept).toEqual(before);
    full = false;
    expect(await stored()).toBe(2);
  }, 30_000);
});

describe('a week going by in the village', () => {
  it('is not saved as each of them finishes, and is saved when the game is put away', async () => {
    const { tap } = await stuck();
    full = false;
    await tap('Village');
    const before = new Map(kept);
    await untilDone(3);
    expect(kept).toEqual(before);
    Object.assign(document, { visibilityState: 'hidden' }); happen('visibilitychange');
    expect(kept).not.toEqual(before);
    expect(await storedNow()).toBe(3);
  }, 30_000);
});

describe('a page whose file is not there', () => {
  const settings = SCREENS.find((s) => s.id === 'settings')!;
  afterEach(() => vi.restoreAllMocks());
  const without = async (online: boolean) => {
    const at = await stuck(), reload = vi.fn();
    full = false; await at.tap('Try again'); await at.tap('Village');
    vi.spyOn(settings, 'load').mockRejectedValue(new Error('404'));
    vi.stubGlobal('navigator', { onLine: true }); vi.stubGlobal('location', { pathname: '/', reload });
    vi.stubGlobal('fetch', () => (online ? Promise.resolve({ ok: true }) : Promise.reject(new Error('no signal'))));
    await at.tap('Settings');
    return { ...at, reload };
  };
  it('offers the newer edition once the week is saved, and keeps offering it', async () => {
    const { tap, find, trouble, reload } = await without(true);
    await vi.waitFor(() => expect(trouble.hidden).toBe(false));
    expect(trouble.textContent).toContain('There is a newer edition');
    expect(await storedNow()).toBe(3);
    const up = find('Reload');
    await tap('Next week');
    expect(up).toBeTruthy();
    // The same one: a new alert after every save would be read out every time.
    expect(find('Reload')).toBe(up);
    // A reload would lose what can't be saved.
    full = true; await tap('Reload');
    expect(reload).not.toHaveBeenCalled();
    full = false; await tap('Try again'); await tap('Reload');
    expect(reload).toHaveBeenCalledOnce();
    await tap('Back to work');
  }, 60_000);
  it('says to try again when there is no signal', async () => {
    const { host, trouble } = await without(false);
    await vi.waitFor(() => expect(host.querySelector('.kh-say')!.textContent).toContain('Try it again'));
    expect(trouble.hidden).toBe(true);
  }, 30_000);
});

describe('what the steward says', () => {
  afterEach(() => { vi.useRealTimers(); });
  const on = (host: StubNode): boolean => host.querySelector('.kh-steward')!.className.includes('is-on');
  it('goes a moment after a tap that came too soon, instead of staying for good', async () => {
    vi.useFakeTimers(); Object.assign(window, { setTimeout, clearTimeout });
    const made = await saves().start(1, saveOf(newGame({ seed: 7, name: 'House Test', colours: 'lastlight-teal' })));
    if (!made.ok) throw new Error(made.message);
    const host = new StubNode('div'); (document.body as unknown as StubNode).appendChild(host);
    openGame(host as never, made.house, newGame({ seed: 7, name: 'House Test', colours: 'lastlight-teal' }), () => {});
    expect(host.querySelector('.kh-steward')!.textContent).toBe(LINES.village);
    vi.advanceTimersByTime(300); happen('pointerdown');
    expect(on(host)).toBe(true);
    vi.advanceTimersByTime(3000);
    expect(on(host)).toBe(false);
  });
  it('makes room for itself on a page, and goes without being asked', async () => {
    const { host, tap, find } = await stuck();
    await tap('Knights'); await tap('Your knights');
    await vi.waitFor(() => expect(find('Send them away')).toBeTruthy(), 20_000);
    expect(on(host)).toBe(true);
    // A choice low in the list starts its card from the top.
    const card = host.querySelector('.kh-knight')! as unknown as { scrollTop: number }; card.scrollTop = 300;
    host.all().filter((n) => n.className.includes('kh-pick') && n.tagName === 'BUTTON').pop()!.click();
    expect(card.scrollTop).toBe(0);
    await vi.waitFor(() => expect(on(host)).toBe(false), { timeout: 8000 });
  }, 40_000);
});

describe('ending a week with something undone', () => {
  const row: Undone = { what: 'Nobody has set off', cost: 'It is held without you.', screen: 'settings' };
  const card = (host: StubNode): StubNode => host.querySelector('.kh-undone')!;

  it('asks first, and does nothing until you say so', async () => {
    const { host, tap } = await stuck();
    await tap('Village');
    left = [row]; audio.feel.mockClear(); audio.playSfx.mockClear();
    await tap('Next week');
    expect(card(host).hidden).toBe(false);
    expect(card(host).textContent).toContain('It is held without you.');
    expect(host.textContent).toContain('Week 3');
    await tap('Not yet');
    expect(card(host).hidden).toBe(true);
    await tap('Next week');
    closeTopMost();
    expect(card(host).hidden).toBe(true);
    expect(host.textContent).toContain('Week 3');
    // The tick is for a week turning, not for being asked about it.
    expect(audio.feel).not.toHaveBeenCalled();
    await tap('Next week'); await tap('End the week anyway');
    expect(audio.feel.mock.calls).toEqual([['tick']]);
    // Wages go out in silence.
    expect(audio.playSfx).not.toHaveBeenCalled();
    expect(card(host).hidden).toBe(true);
    expect(host.textContent).toContain('Week 4');
    await tap('Back to work');
  }, 30_000);

  it('takes you to whatever it is', async () => {
    const { host, tap, find } = await stuck();
    await tap('Village');
    left = [row];
    await tap('Next week'); await tap('Nobody has set off');
    expect(card(host).hidden).toBe(true);
    await vi.waitFor(() => expect(find('Save and close')).toBeTruthy());
    expect(host.textContent).toContain('Week 3');
  }, 30_000);
});
