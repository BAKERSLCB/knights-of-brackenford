import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { browserStorage, setMirroredStorage, type StorageLike } from '../../src/core/storage/local';
import {
  fileForKey, isMirroredKey, keyForFile, mirroredStorage, NativeMirror, startNativeMirror, type NativeFiles,
} from '../../src/core/storage/nativeMirror';
import { bootNativeMirror } from '../../src/core/storage/native';
import { IOS_CODE } from '../../src/core/storage/platform';
import { houseSaveKey, type Slot } from '../../src/knights/save/keys';
import { APP_PLATFORM, IS_IOS_APP } from '../../src/platform';
import capacitorConfig from '../../capacitor.config';

// In the iOS app every storage-layer write of a mirrored key goes to a native file too, and
// the two sides are synced at launch. Web and Android: untouched. How a house itself comes
// back from one is in tests/knights/save.test.ts.

const slotKey = (slot: number): string => houseSaveKey(slot as Slot, 'a');
/** Keys the browser may hold that are not a house. */
const OTHER_KEY = 'nrl-sim-save-slot-1';

function fakeStorage(): StorageLike & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k) => (map.has(k) ? map.get(k)! : null),
    setItem: (k, v) => { map.set(k, v); },
    removeItem: (k) => { map.delete(k); },
  };
}

type Call = { op: 'write' | 'rename' | 'remove' | 'read' | 'list' | 'exists'; name: string };

/** A Map-backed native directory. `failWhen` rejects matching calls; `hold` holds writes until released. */
function fakeFiles() {
  const files = new Map<string, string>();
  const calls: Call[] = [];
  let fail: ((c: Call) => boolean) | null = null;
  let gate: Promise<void> | null = null;
  const step = async (c: Call): Promise<void> => {
    calls.push(c);
    if (c.op === 'write' && gate) await gate;
    if (fail?.(c)) throw new Error(`native ${c.op} failed`);
  };
  const api: NativeFiles = {
    async list() { await step({ op: 'list', name: '' }); return [...files.keys()]; },
    async exists(name) { await step({ op: 'exists', name }); return files.has(name); },
    async read(name) {
      await step({ op: 'read', name });
      const v = files.get(name);
      if (v === undefined) throw new Error('missing');
      return v;
    },
    async write(name, text) { await step({ op: 'write', name }); files.set(name, text); },
    async rename(from, to) {
      await step({ op: 'rename', name: from });
      const v = files.get(from);
      if (v === undefined) throw new Error('missing');
      files.delete(from);
      files.set(to, v);
    },
    async remove(name) { await step({ op: 'remove', name }); files.delete(name); },
  };
  return {
    api, files, calls,
    failWhen(f: ((c: Call) => boolean) | null) { fail = f; },
    hold(): () => void {
      let release!: () => void;
      gate = new Promise<void>((r) => { release = r; });
      return () => { gate = null; release(); };
    },
  };
}

/** Fail every mutating native call from the nth one on: a stand-in for the app being killed there. */
function killAfter(native: ReturnType<typeof fakeFiles>, n: number): void {
  let seen = 0;
  native.failWhen((c) => (c.op === 'write' || c.op === 'rename' || c.op === 'remove') && seen++ >= n);
}

const quiet = () => vi.fn<(message: string, error?: unknown) => void>();
const F = fileForKey;

/** What a launch after the web view was wiped would put back. */
async function afterWipe(native: ReturnType<typeof fakeFiles>): Promise<Map<string, string>> {
  native.failWhen(null);
  const storage = fakeStorage();
  const mirror = new NativeMirror(native.api, quiet());
  await mirror.sync(storage, []);
  await mirror.idle();
  return storage.map;
}

afterEach(() => {
  setMirroredStorage(null);
  vi.unstubAllGlobals();
});

describe('which keys are mirrored', () => {
  it('both copies of all three houses, and nothing else', () => {
    for (const slot of [1, 2, 3] as const) for (const copy of ['a', 'b'] as const) expect(isMirroredKey(houseSaveKey(slot, copy))).toBe(true);
    for (const key of [OTHER_KEY, 'nrlsim.lastSeenVersion', 'brackenford-settings', 'brackenford-save-4-a', 'brackenford-save-1', 'ph_posthog']) expect(isMirroredKey(key), key).toBe(false);
  });

  it('writes of other keys are not mirrored', async () => {
    const native = fakeFiles();
    const mirror = new NativeMirror(native.api, quiet());
    const s = mirroredStorage(fakeStorage(), mirror);
    s.setItem(OTHER_KEY, 'something else');
    s.removeItem('brackenford-settings');
    await mirror.idle();
    expect(native.calls).toEqual([]);
  });

  it('file names round-trip any key and tell the parts apart', () => {
    for (const key of ['brackenford-save-1-a', 'a/b%c.txt', 'x.txt.ready']) {
      expect(keyForFile(F(key))).toEqual({ key, part: 'final' });
      for (const part of ['ready', 'tmp', 'gone'] as const) expect(keyForFile(`${F(key)}.${part}`)).toEqual({ key, part });
    }
    expect(keyForFile('.DS_Store')).toBeNull();
  });
});

describe('boot sync: restore', () => {
  it('fills only the gaps: a key localStorage has is never overwritten', async () => {
    const native = fakeFiles();
    native.files.set(F(slotKey(1)), 'native-old');
    native.files.set(F(slotKey(2)), 'native-copy');
    const storage = fakeStorage();
    storage.map.set(slotKey(1), 'web-current');
    const restored = await new NativeMirror(native.api, quiet()).sync(storage, [slotKey(1)]);
    expect(restored).toEqual([slotKey(2)]);
    expect(storage.map.get(slotKey(1))).toBe('web-current');
    expect(storage.map.get(slotKey(2))).toBe('native-copy');
  });

  it('prefers the complete newer .ready copy, falls back to the file, never reads .tmp', async () => {
    const native = fakeFiles();
    native.files.set(F(slotKey(1)), 'old');
    native.files.set(F(slotKey(1)) + '.ready', 'new');
    native.files.set(F(slotKey(2)) + '.tmp', 'torn{');
    native.files.set(F(slotKey(3)), 'only');
    const map = await afterWipe(native);
    expect(map.get(slotKey(1))).toBe('new');
    expect(map.has(slotKey(2))).toBe(false);
    expect(map.get(slotKey(3))).toBe('only');
    expect(native.calls.some((c) => c.op === 'read' && c.name.endsWith('.tmp'))).toBe(false);
  });

  it('an unreadable .ready falls back to the last complete file', async () => {
    const native = fakeFiles();
    native.files.set(F(slotKey(1)), 'old');
    native.files.set(F(slotKey(1)) + '.ready', 'new');
    native.failWhen((c) => c.op === 'read' && c.name.endsWith('.ready'));
    const storage = fakeStorage();
    await new NativeMirror(native.api, quiet()).sync(storage, []);
    expect(storage.map.get(slotKey(1))).toBe('old');
  });

  it('never restores a key it does not mirror', async () => {
    const native = fakeFiles();
    native.files.set(F(OTHER_KEY), 'something else');
    expect((await afterWipe(native)).size).toBe(0);
  });

  it('reads the native copies in parallel', async () => {
    const native = fakeFiles();
    for (const s of [1, 2, 3]) native.files.set(F(slotKey(s)), `slot ${s}`);
    let inFlight = 0;
    let most = 0;
    const read = native.api.read.bind(native.api);
    native.api.read = async (name) => {
      inFlight++; most = Math.max(most, inFlight);
      await Promise.resolve();
      try { return await read(name); } finally { inFlight--; }
    };
    await new NativeMirror(native.api, quiet()).sync(fakeStorage(), []);
    expect(most).toBe(3);
  });
});

describe('boot sync: reconcile (localStorage wins)', () => {
  it('rewrites a native copy older than localStorage, so a later wipe brings back the newer save', async () => {
    const native = fakeFiles();
    native.files.set(F(slotKey(1)), 'week 3'); // the app was suspended before week 4 reached native
    const storage = fakeStorage();
    storage.map.set(slotKey(1), 'week 4');
    const mirror = new NativeMirror(native.api, quiet());
    await mirror.sync(storage, [...storage.map.keys()]);
    await mirror.idle();
    expect(native.files.get(F(slotKey(1)))).toBe('week 4');
    expect((await afterWipe(native)).get(slotKey(1))).toBe('week 4');
  });

  it('copies a key with no native file yet, and leaves a matching one alone', async () => {
    const native = fakeFiles();
    native.files.set(F(slotKey(2)), 'same');
    const storage = fakeStorage();
    storage.map.set(slotKey(1), 'from before the mirror');
    storage.map.set(slotKey(2), 'same');
    storage.map.set(OTHER_KEY, 'something else');
    const mirror = new NativeMirror(native.api, quiet());
    await mirror.sync(storage, [...storage.map.keys()]);
    await mirror.idle();
    expect(native.files.get(F(slotKey(1)))).toBe('from before the mirror');
    expect(native.calls.filter((c) => c.op === 'write' && c.name.startsWith(F(slotKey(2))))).toEqual([]);
    expect(native.files.has(F(OTHER_KEY))).toBe(false);
  });

  it('a key localStorage has but native marked deleted is written again (localStorage wins)', async () => {
    const native = fakeFiles();
    native.files.set(F(slotKey(1)) + '.gone', '');
    const storage = fakeStorage();
    storage.map.set(slotKey(1), 'kept');
    const mirror = new NativeMirror(native.api, quiet());
    await mirror.sync(storage, [slotKey(1)]);
    await mirror.idle();
    expect([...native.files]).toEqual([[F(slotKey(1)), 'kept']]);
  });
});

describe('writes', () => {
  it('mirrors a write after localStorage took it', async () => {
    const native = fakeFiles();
    const mirror = new NativeMirror(native.api, quiet());
    const storage = fakeStorage();
    const s = mirroredStorage(storage, mirror);
    s.setItem(slotKey(1), 'v1');
    expect(storage.map.get(slotKey(1))).toBe('v1'); // the working copy at once
    await mirror.idle();
    expect([...native.files]).toEqual([[F(slotKey(1)), 'v1']]);
  });

  it('applies one key\'s writes in order and the last one wins', async () => {
    const native = fakeFiles();
    const mirror = new NativeMirror(native.api, quiet());
    const s = mirroredStorage(fakeStorage(), mirror);
    const release = native.hold(); // the first native write is slow
    s.setItem(slotKey(1), 'v1');
    s.setItem(slotKey(1), 'v2');
    s.setItem(slotKey(1), 'v3');
    release();
    await mirror.idle();
    expect([...native.files]).toEqual([[F(slotKey(1)), 'v3']]);
    // v2 was superseded while v1 was in flight: two native writes, not three.
    expect(native.calls.filter((c) => c.op === 'write')).toHaveLength(2);
  });

  it('a crash at any step of an overwrite leaves the old value or the new one, never a torn one or nothing', async () => {
    for (let n = 0; n < 8; n++) {
      const native = fakeFiles();
      native.files.set(F(slotKey(1)), 'old');
      const mirror = new NativeMirror(native.api, quiet());
      killAfter(native, n);
      mirror.set(slotKey(1), 'new');
      await mirror.idle();
      expect(['old', 'new'], `killed at step ${n}`).toContain((await afterWipe(native)).get(slotKey(1)));
    }
  });

  it('never removes the only good copy: a write cut short after removing the file, then another write killed at any step', async () => {
    for (let n = 0; n < 8; n++) {
      const native = fakeFiles();
      native.files.set(F(slotKey(1)) + '.ready', 'week 5'); // the file was removed, the rename never ran
      const mirror = new NativeMirror(native.api, quiet());
      killAfter(native, n);
      mirror.set(slotKey(1), 'week 6');
      await mirror.idle();
      expect(['week 5', 'week 6'], `killed at step ${n}`).toContain((await afterWipe(native)).get(slotKey(1)));
    }
  });

  it('a write cut short with both .ready (newer) and the file (older) left: the newer is never lost', async () => {
    for (let n = 0; n < 8; n++) {
      const native = fakeFiles();
      native.files.set(F(slotKey(1)), 'week 4');
      native.files.set(F(slotKey(1)) + '.ready', 'week 5'); // killed before the old file was removed
      const mirror = new NativeMirror(native.api, quiet());
      killAfter(native, n);
      mirror.set(slotKey(1), 'week 6');
      await mirror.idle();
      expect(['week 5', 'week 6'], `killed at step ${n}`).toContain((await afterWipe(native)).get(slotKey(1)));
    }
  });

  it('a later write clears the deleted marker', async () => {
    const native = fakeFiles();
    const mirror = new NativeMirror(native.api, quiet());
    const s = mirroredStorage(fakeStorage(), mirror);
    s.setItem(slotKey(1), 'v1');
    s.removeItem(slotKey(1));
    await mirror.idle();
    expect([...native.files.keys()]).toEqual([F(slotKey(1)) + '.gone']);
    s.setItem(slotKey(1), 'new house');
    await mirror.idle();
    expect([...native.files]).toEqual([[F(slotKey(1)), 'new house']]);
    expect((await afterWipe(native)).get(slotKey(1))).toBe('new house');
  });
});

describe('deletes cannot come back', () => {
  it('a delete leaves only the marker, and a wipe restores nothing', async () => {
    const native = fakeFiles();
    const mirror = new NativeMirror(native.api, quiet());
    const s = mirroredStorage(fakeStorage(), mirror);
    s.setItem(slotKey(1), 'v1');
    await mirror.idle();
    native.files.set(F(slotKey(1)) + '.ready', 'half-way'); // a write interrupted earlier
    s.removeItem(slotKey(1));
    await mirror.idle();
    expect([...native.files.keys()]).toEqual([F(slotKey(1)) + '.gone']);
    expect((await afterWipe(native)).size).toBe(0);
  });

  it('killed at any step of a delete, the save does not come back, and the next launch finishes the removal', async () => {
    for (let n = 1; n < 5; n++) { // step 0 is the marker itself: see the next test
      const native = fakeFiles();
      native.files.set(F(slotKey(1)), 'old');
      native.files.set(F(slotKey(1)) + '.ready', 'newer');
      const mirror = new NativeMirror(native.api, quiet());
      killAfter(native, n);
      mirror.remove(slotKey(1));
      await mirror.idle();
      expect((await afterWipe(native)).has(slotKey(1)), `killed at step ${n}`).toBe(false);
      expect([...native.files.keys()], `cleaned after step ${n}`).toEqual([F(slotKey(1)) + '.gone']);
    }
  });

  it('a delete whose marker cannot be written still removes every copy, and is logged', async () => {
    const native = fakeFiles();
    native.files.set(F(slotKey(1)), 'old');
    native.files.set(F(slotKey(1)) + '.ready', 'newer');
    native.failWhen((c) => c.op === 'write' && c.name.endsWith('.gone'));
    const log = quiet();
    const mirror = new NativeMirror(native.api, log);
    mirror.remove(slotKey(1));
    await mirror.idle();
    expect(native.files.size).toBe(0);
    expect(log).toHaveBeenCalledOnce();
    expect((await afterWipe(native)).size).toBe(0);
  });

  it('a delete queued behind a write wins, and a write behind a delete wins', async () => {
    const native = fakeFiles();
    const mirror = new NativeMirror(native.api, quiet());
    const s = mirroredStorage(fakeStorage(), mirror);
    let release = native.hold();
    s.setItem(slotKey(1), 'v1');
    s.removeItem(slotKey(1));
    release();
    await mirror.idle();
    expect((await afterWipe(native)).size).toBe(0);
    release = native.hold();
    s.setItem(slotKey(1), 'v2');
    s.removeItem(slotKey(1));
    s.setItem(slotKey(1), 'v3');
    release();
    await mirror.idle();
    expect([...native.files]).toEqual([[F(slotKey(1)), 'v3']]);
  });
});

describe('only accepted local changes reach recovery', () => {
  it.each(['set', 'remove'] as const)('a silent local %s failure cannot replace the last good native copy', async operation => {
    const native = fakeFiles();
    const mirror = new NativeMirror(native.api, quiet());
    const base = fakeStorage();
    const storage = mirroredStorage(base, mirror);
    const key = slotKey(2);
    storage.setItem(key, 'accepted');
    await mirror.idle();
    base.setItem = () => {};
    base.removeItem = () => {};
    if (operation === 'set') storage.setItem(key, 'rejected');
    else storage.removeItem(key);
    await mirror.idle();
    expect(native.calls.filter(c => c.op === 'write')).toHaveLength(1);
    expect((await afterWipe(native)).get(key)).toBe('accepted');
  });

  it('only reports a boot restore once the web view has accepted its native bytes', async () => {
    const native = fakeFiles();
    native.files.set(F(slotKey(2)), 'saved');
    const base = fakeStorage();
    base.setItem = () => {};
    const mirror = new NativeMirror(native.api, quiet());
    expect(await mirror.sync(base, [])).toEqual([]);
    expect(native.files.get(F(slotKey(2)))).toBe('saved');
  });
});

describe('a native failure never breaks the game', () => {
  it('a failed native write is logged; the localStorage write stands and the next write still lands', async () => {
    const native = fakeFiles();
    const log = quiet();
    const mirror = new NativeMirror(native.api, log);
    const storage = fakeStorage();
    const s = mirroredStorage(storage, mirror);
    native.failWhen((c) => c.op === 'write');
    expect(() => s.setItem(slotKey(1), 'v1')).not.toThrow();
    expect(storage.map.get(slotKey(1))).toBe('v1');
    await mirror.idle();
    expect(log).toHaveBeenCalledOnce();
    native.failWhen(null);
    s.setItem(slotKey(1), 'v2');
    await mirror.idle();
    expect(native.files.get(F(slotKey(1)))).toBe('v2');
  });

  it('a localStorage write that throws is not mirrored', async () => {
    const native = fakeFiles();
    const mirror = new NativeMirror(native.api, quiet());
    const storage = fakeStorage();
    storage.setItem = () => { throw new Error('QuotaExceededError'); };
    const s = mirroredStorage(storage, mirror);
    expect(() => s.setItem(slotKey(1), 'v')).toThrow('QuotaExceededError');
    await mirror.idle();
    expect(native.calls).toEqual([]);
  });

  it('an unlistable native directory restores nothing and boot goes on, mirrored', async () => {
    const native = fakeFiles();
    native.failWhen((c) => c.op === 'list');
    const storage = fakeStorage();
    storage.map.set(slotKey(1), 'save');
    const install = vi.fn();
    const { start } = await startNativeMirror({ ios: true, storage, keys: () => [...storage.map.keys()], loadFiles: async () => native.api, install, log: quiet() });
    expect(start).toBe('active');
    expect(install).toHaveBeenCalledOnce();
    expect(storage.map.get(slotKey(1))).toBe('save');
  });

  it('a native layer that will not load leaves boot with localStorage and nothing mirrored', async () => {
    const install = vi.fn();
    const log = quiet();
    const { start } = await startNativeMirror({ ios: true, storage: fakeStorage(), keys: () => [], loadFiles: () => Promise.reject(new Error('no plugin')), install, log });
    expect(start).toBe('failed');
    expect(install).not.toHaveBeenCalled();
    expect(log).toHaveBeenCalledOnce();
  });
});

describe('boot on iOS', () => {
  it('syncs, installs the mirror, and mirrors from then on', async () => {
    const native = fakeFiles();
    native.files.set(F(slotKey(2)), 'slot-2-from-native');
    const storage = fakeStorage();
    storage.map.set(slotKey(1), 'slot-1');
    let installed: StorageLike | null = null;
    const { start, mirror } = await startNativeMirror({
      ios: true, storage, keys: () => [...storage.map.keys()], loadFiles: async () => native.api,
      install: (s) => { installed = s; }, log: quiet(),
    });
    expect(start).toBe('active');
    expect(storage.map.get(slotKey(2))).toBe('slot-2-from-native');
    installed!.setItem(slotKey(3), 'slot-3');
    await mirror!.idle();
    expect(native.files.get(F(slotKey(1)))).toBe('slot-1');
    expect(native.files.get(F(slotKey(3)))).toBe('slot-3');
  });

  it('main.ts awaits the mirror before the house can read a save', () => {
    const main = readFileSync(new URL('../../src/main.ts', import.meta.url), 'utf8');
    const mirror = main.indexOf('if (IOS_CODE) await bootNativeMirror();');
    expect(mirror).toBeGreaterThan(0);
    expect(main.indexOf("import('./knights/ui/boot')")).toBeGreaterThan(mirror);
  });
});

describe('web and Android: the mirror is off', () => {
  it('IOS_CODE is the iPhone build flag, a build-time literal (false in this web build)', () => {
    expect(APP_PLATFORM).toBe('web');
    expect(IS_IOS_APP).toBe(false);
    expect(IOS_CODE).toBe(IS_IOS_APP);
    // On the raw define, so the bundler can fold it and drop the Capacitor imports.
    const src = readFileSync(new URL('../../src/platform.ts', import.meta.url), 'utf8');
    expect(src).toContain("export const IS_IOS_APP: boolean = typeof __NRL_PLATFORM__ !== 'undefined' && __NRL_PLATFORM__ === 'ios';");
    const native = readFileSync(new URL('../../src/core/storage/native.ts', import.meta.url), 'utf8');
    expect(native.match(/import\('\.\/capacitorFiles'\)/g)).toHaveLength(1);
    expect(native.match(/IOS_CODE \? import\('\.\/capacitorFiles'\)/g)).toHaveLength(1);
  });

  it('startNativeMirror off iOS loads nothing and installs nothing', async () => {
    const loadFiles = vi.fn();
    const install = vi.fn();
    expect((await startNativeMirror({ ios: false, storage: fakeStorage(), keys: () => [], loadFiles, install })).start).toBe('inactive');
    expect(loadFiles).not.toHaveBeenCalled();
    expect(install).not.toHaveBeenCalled();
  });

  it('bootNativeMirror in a browser (and the Android app) leaves browserStorage as it was', async () => {
    const before = browserStorage();
    expect(await bootNativeMirror()).toBe('inactive');
    expect(browserStorage()).toBe(before);
  });

  it('the Android app links only the Back, share sheet and buzz plugins, and keeps its id', () => {
    // Filesystem and Share are for the postcards. The mirror goes by IOS_CODE, above, not by which plugins are linked.
    expect(capacitorConfig.android?.includePlugins).toEqual(['@capacitor/app', '@capacitor/filesystem', '@capacitor/haptics', '@capacitor/share']);
    // Changing the id makes a different app, without its houses (#35).
    expect(capacitorConfig.appId).toBe('au.straightcooked.bigrugbycoach');
  });
});
