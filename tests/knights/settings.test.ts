// What the device remembers for every house (src/knights/ui/settings.ts), and what it means for the joust.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const kept = new Map<string, string>();
/** The settings as the game finds them when it is opened again. */
const reopen = async () => { vi.resetModules(); return import('../../src/knights/ui/settings'); };
beforeEach(() => { kept.clear(); vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { kept.set(k, v); }, removeItem: (k: string) => { kept.delete(k); } }); });
afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

describe('the buzz', () => {
  it('is on until it is turned off, and then stays off, whatever the sound is doing', async () => {
    let s = await reopen();
    expect(s.settings().buzz).toBe(true);
    s.changeSettings({ muted: true }); s = await reopen(); expect(s.settings()).toMatchObject({ muted: true, buzz: true });
    s.changeSettings({ muted: false, buzz: false }); s = await reopen(); expect(s.settings()).toMatchObject({ muted: false, buzz: false });
  });
});

describe('tells in words', () => {
  it('follows the text size until the player picks, then remembers what they picked', async () => {
    let s = await reopen();
    expect(s.wordyTells()).toBe(false);
    s.changeSettings({ textSize: 'large' }); expect(s.wordyTells()).toBe(true);
    s = await reopen(); expect(s.settings().tellWords).toBeUndefined(); expect(s.wordyTells()).toBe(true);
    s.changeSettings({ tellWords: false });
    s = await reopen(); expect(s.wordyTells()).toBe(false);
    s.changeSettings({ textSize: 'normal', tellWords: true });
    s = await reopen(); expect(s.wordyTells()).toBe(true);
  });

  it('is on for a new house\'s first joust, unless the player has said not to', async () => {
    const s = await reopen();
    expect(s.wordyTells(true)).toBe(true); expect(s.wordyTells()).toBe(false);
    s.changeSettings({ tellWords: false }); expect(s.wordyTells(true)).toBe(false);
  });

  it('ignores a kept value that makes no sense, and settings from before there was a choice', async () => {
    for (const old of ['{"textSize":"larger","muted":true,"tellWords":"yes"}', '{"textSize":"larger","muted":true}']) {
      kept.set('brackenford-settings', old);
      const s = await reopen();
      expect(s.settings()).toEqual({ textSize: 'larger', muted: true, buzz: true }); expect(s.wordyTells()).toBe(true);
    }
  });
});
