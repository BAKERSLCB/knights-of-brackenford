import { afterEach, beforeEach, expect, it, vi } from 'vitest';

// Which page an address opens (src/main.ts). The real pages are walked in a browser by
// scripts/e2e-webkit.mjs; here each is a stand-in that says it was opened.
const opened = vi.hoisted(() => vi.fn());
vi.mock('../src/ui/fonts', () => ({}));
vi.mock('../src/knights/ui/boot', () => ({ bootHouse: () => opened('house') }));
vi.mock('../src/labs/knights/boot', () => ({ bootKnightsLab: () => opened('knights lab') }));
vi.mock('../src/labs/knights/joust/boot', () => ({ bootJoustLab: () => opened('joust lab') }));

const page = { hash: '', replace: vi.fn((hash: string) => { page.hash = hash; }) };
/** Loads the page at this address, and says what opened. */
async function visit(hash: string): Promise<string> {
  page.hash = hash;
  vi.resetModules(); opened.mockClear();
  await import('../src/main');
  await vi.waitFor(() => expect(opened).toHaveBeenCalledOnce());
  return opened.mock.calls[0]![0] as string;
}

beforeEach(() => { vi.stubGlobal('location', page); });
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.clearAllMocks(); });

it('the plain address opens the house, at #house', async () => {
  expect(await visit('')).toBe('house');
  expect(page.replace).toHaveBeenCalledExactlyOnceWith('#house');
});

it('leaves a #house link as it is, with or without options', async () => {
  for (const hash of ['#house', '#house?in']) expect(await visit(hash)).toBe('house');
  expect(page.replace).not.toHaveBeenCalled();
});

it('sends an old rugby link, or any other, to the house', async () => {
  for (const hash of ['#lab', '#artlab', '#houses', '#rugby']) {
    expect(await visit(hash)).toBe('house');
    expect(page.hash).toBe('#house');
  }
});

it('opens a lab at its own address, but never in a release build', async () => {
  expect(await visit('#knightslab')).toBe('knights lab');
  expect(await visit('#joustlab?seed=12')).toBe('joust lab');
  vi.stubEnv('VITE_RELEASE', '1');
  expect(await visit('#knightslab')).toBe('house');
});
