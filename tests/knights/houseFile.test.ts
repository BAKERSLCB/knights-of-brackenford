import { describe, expect, it, vi } from 'vitest';
import type { StorageLike } from '../../src/core/storage/local';
import { slotWriterLockName } from '../../src/core/storage/writerSession';
import { cyrb53 } from '../../src/utils/hash';
import { CHECKS, gameFrom, newGame, nextWeek, saveOf } from '../../src/knights/game';
import { HouseSaves, SAVE_VERSION, type HouseChange } from '../../src/knights/save';
import { houseSaveKey, HOUSE_LOCK_NAMESPACE } from '../../src/knights/save/keys';
import { houseFileName, readHouseFile } from '../../src/knights/ui/houseFile';
import { installLocks } from '../helpers/writerLocks';
import { storySave } from './storyBots';

const game = () => newGame({ seed: 7000, name: 'House Hert', colours: 'lastlight-teal' });
const a = houseSaveKey(1, 'a'), b = houseSaveKey(1, 'b');
const file = (text: string) => new Blob([text]);
const preview = async (text: string) => {
  const p = await readHouseFile(file(text));
  if (!p.ok) throw new Error(p.message);
  return p.change;
};
const tab = () => {
  const map = new Map([['brackenford-settings', 'my own settings']]);
  const store: StorageLike = {
    getItem: (k) => map.get(k) ?? null, setItem: (k, v) => { map.set(k, v); }, removeItem: (k) => { map.delete(k); },
  };
  return { map, store, saves: new HouseSaves({ checks: CHECKS, storage: () => store, now: () => 123456 }) };
};
/** A whole file, as a previous or a broken build could have saved it. */
function savedAs(fields: Partial<HouseChange> & { version?: number; savedAt?: number }) {
  const { checksum: _, ...save } = JSON.parse(storySave(game()));
  const body = JSON.stringify({ ...save, ...fields }).slice(1);
  return `{"checksum":"${cyrb53(body)}",${body}`;
}

describe('carrying a house to another device', () => {
  it('exports one slot, without opening it, and carries every section through another save', async () => {
    const { held } = installLocks();
    const source = tab(), dest = tab(), g = game(), later = nextWeek(g);
    const extra = { veryOld: ['Pip', 5] };
    const made = await source.saves.start(1, saveOf(g));
    if (!made.ok) throw new Error(made.message);
    const change = saveOf(later);
    expect(made.house.save({ ...change, sections: { ...change.sections, extra } }).ok).toBe(true);
    source.map.set(houseSaveKey(2, 'b'), 'unrelated');
    const before = new Map(source.map);
    const copy = source.saves.copy(1);
    if (!copy.ok) throw new Error(copy.message);
    expect(copy.text).toBe(source.map.get(a));
    expect(copy.text).not.toContain('my own settings');
    expect(held.size).toBe(1);
    expect(source.map).toEqual(before);
    made.house.close();
    const start = await preview(copy.text);
    expect(dest.map.size).toBe(1);
    const result = await dest.saves.start(2, start);
    if (!result.ok) throw new Error(result.message);
    result.house.close();
    expect(['a', 'b'].map((id) => JSON.parse(dest.map.get('brackenford-save-2-' + id)!).revision)).toEqual([1, 2]);
    expect(dest.map.get('brackenford-settings')).toBe('my own settings');
    const opened = await dest.saves.open(2);
    if (!opened.ok) throw new Error(opened.message);
    expect(opened.sections).toEqual(JSON.parse(copy.text).sections);
    const after = nextWeek(gameFrom(opened.sections)!);
    expect(after).toEqual(nextWeek(gameFrom(JSON.parse(copy.text).sections)!));
    expect(opened.house.save(saveOf(after)).ok).toBe(true);
    opened.house.close();
    expect(await dest.saves.open(2)).toMatchObject({ ok: true, sections: { extra, house: { week: 3 } } });
    expect(source.map).toEqual(before);
  });

  it('uses the working copy after damage and leaves newer, empty or unreadable slots alone', () => {
    const { map, saves } = tab();
    expect(saves.copy(1)).toMatchObject({ ok: false, reason: 'empty' });
    map.set(a, storySave(game())); map.set(b, 'cut short');
    expect(saves.copy(1)).toMatchObject({ ok: true, text: map.get(a), recovered: true });
    map.set(b, savedAs({ version: SAVE_VERSION + 1 }));
    expect(saves.copy(1)).toMatchObject({ ok: false, reason: 'newer' });
    map.delete(b); map.set(a, 'bad');
    expect(saves.copy(1)).toMatchObject({ ok: false, reason: 'damaged' });
    expect(new HouseSaves({ storage: () => null }).copy(1)).toMatchObject({ ok: false, reason: 'blocked' });
    expect(map.get(a)).toBe('bad');
  });

  it('upgrades a previous short season and fills older missing sections as opening the house would', async () => {
    const { sections } = saveOf(game());
    const house = { ...game().house, short: undefined };
    for (const k of ['boast', 'hall', 'longTable']) delete sections[k];
    const copy = await preview(savedAs({ version: 3, sections: { ...sections, house } }));
    expect(copy.sections.house).toMatchObject({ short: 1 });
    expect(copy.sections.hall).toBeDefined();
    expect(copy.sections.longTable).toBeDefined();
    expect(copy.sections.boast).toBeDefined();
    expect(gameFrom(copy.sections)!.house.knights).toEqual(game().house.knights);
  });

  it('checks the size before reading and gives different advice for a newer game and a failed read', async () => {
    const text = vi.fn(async () => { throw new Error('file gone'); });
    expect(await readHouseFile({ size: 6 * 1024 * 1024, text })).toMatchObject({ ok: false, message: expect.stringContaining('too big') });
    expect(text).not.toHaveBeenCalled();
    expect(await readHouseFile({ size: 1, text })).toMatchObject({ ok: false, message: expect.stringContaining('read') });
    expect(await readHouseFile(file(savedAs({ version: SAVE_VERSION + 1 })))).toMatchObject({ ok: false, message: expect.stringContaining('newer') });
    expect(houseFileName({ ...saveOf(game()).summary, houseName: '../My Place!/🐉' })).toBe('brackenford-my-place-s1-w1.json');
  });

  it('refuses a partial or inconsistent house even when the file was written whole', async () => {
    const { sections, summary } = saveOf(game());
    const bad = [
      '{', '{}', '{"format":"brackenford-house","version":1,"checksum":{"toString":1}}',
      storySave(game()).replace('House Hert', 'Fake House'), savedAs({ sections: {} }),
      savedAs({ sections: { ...sections, house: { ...game().house, knights: [] } } }),
      savedAs({ sections: { ...sections, competitions: { calendar: [] } } }),
      savedAs({ sections: { ...sections, competitions: undefined } }),
      savedAs({ sections: { ...sections, house: { ...game().house, tally: {} } } }),
      savedAs({ sections: { ...sections, extra: JSON.parse('{"__proto__":{"other":1}}') } }),
      savedAs({ sections: { ...sections, extra: JSON.parse('['.repeat(100) + ']'.repeat(100)) } }),
      savedAs({ summary: { ...summary, houseName: 'Elsewhere' } }),
      savedAs({ savedAt: 1e20 }),
    ];
    for (const text of bad) expect((await readHouseFile(file(text))).ok).toBe(false);
  });

  it.each(['wage', 'xp', 'record', 'joined', 'mount', 'look', 'traits'])('refuses a whole file when a knight lacks %s', async (field) => {
    const { sections } = saveOf(game()), h = game().house;
    const incomplete = { ...h.knights[0], [field]: field === 'record' || field === 'look' || field === 'mount' ? {} : field === 'traits' ? ['unknown'] : undefined };
    const house = { ...h, knights: [incomplete, ...h.knights.slice(1)] };
    expect((await readHouseFile(file(savedAs({ sections: { ...sections, house } })))).ok).toBe(false);
  });

  it('checks again at import, with the writer lock, and never replaces a house that has arrived since preview', async () => {
    const { held } = installLocks(), { saves, map } = tab();
    const change = await preview(storySave(game()));
    held.add(slotWriterLockName(1, HOUSE_LOCK_NAMESPACE));
    expect(await saves.start(1, change)).toMatchObject({ ok: false, reason: 'busy' });
    expect(map.has(a)).toBe(false);
    held.clear();
    map.set(b, storySave(nextWeek(game())));
    const before = new Map(map);
    expect(await saves.start(1, change)).toMatchObject({ ok: false, reason: 'occupied' });
    expect(map).toEqual(before);
  });

  it('leaves a clean retry when the second copy cannot be saved', async () => {
    installLocks();
    const { saves, map, store } = tab(), change = await preview(storySave(game()));
    const before = new Map(map), set = store.setItem;
    store.setItem = (k, v) => { if (k === b) throw Object.assign(new Error(), { name: 'QuotaExceededError' }); set(k, v); };
    expect(await saves.start(1, change)).toMatchObject({ ok: false, reason: 'full' });
    expect(map).toEqual(before);
    store.setItem = set;
    expect((await saves.start(1, change)).ok).toBe(true);
    expect(map.has(a) && map.has(b)).toBe(true);
  });

  it.each([[a, 'throw'], [a, 'missing'], [b, 'throw'], [b, 'missing']] as const)(
    'leaves a clean retry if the read after writing %s fails (%s)', async (key, fault) => {
      installLocks();
      const { saves, map, store } = tab(), change = await preview(storySave(game()));
      const before = new Map(map), get = store.getItem;
      store.getItem = (k) => {
        if (k !== key || !map.has(k)) return get(k);
        store.getItem = get;
        if (fault === 'throw') throw new Error('Transient read error');
        return null;
      };
      expect(await saves.start(1, change)).toMatchObject({ ok: false, reason: 'blocked' });
      expect(map).toEqual(before);
      const retry = await saves.start(1, change);
      if (!retry.ok) throw new Error(retry.message);
      retry.house.close();
      expect(map.has(a) && map.has(b)).toBe(true);
    });

  it.each([[a, a], [b, a], [a, b], [b, b]])('without locks, a rival write to %s while writing %s survives rollback', async (key, trigger) => {
    vi.stubGlobal('navigator', {});
    const { saves, map, store } = tab(), change = await preview(storySave(game()));
    const rival = storySave(nextWeek(game())), set = store.setItem;
    store.setItem = (k, v) => { set(k, v); if (k === trigger) map.set(key, rival); };
    expect(await saves.start(1, change)).toMatchObject({ ok: false, reason: 'changed' });
    expect(map.get(key)).toBe(rival);
    expect(map.has(key === a ? b : a)).toBe(false);
  });
});
