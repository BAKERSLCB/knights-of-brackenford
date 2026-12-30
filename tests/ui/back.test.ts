import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { closeTopMost, installAndroidBack, setBackLayer } from '../../src/ui/back';
import { el } from '../../src/ui/dom';
import { stubDocument } from './stubDom';

vi.mock('../../src/platform', async (original) => ({
  ...await original<typeof import('../../src/platform')>(), APP_PLATFORM: 'android',
}));
const app = vi.hoisted(() => ({ addListener: vi.fn(), toggleBackButtonHandler: vi.fn() }));
vi.mock('@capacitor/app', () => ({ App: app }));

beforeEach(() => { stubDocument(); });
afterEach(() => {
  while (closeTopMost());
  vi.unstubAllGlobals();
});

/** Something open on the page that Back takes away. */
function open(inside: HTMLElement = document.body): HTMLElement {
  const layer = el('div');
  inside.append(layer);
  setBackLayer(layer, () => layer.remove());
  return layer;
}

it('closes one layer per Back, the newest first', () => {
  const page = open(), dialog = open(), review = open(dialog);
  for (const top of [review, dialog, page]) {
    expect(top.isConnected).toBe(true);
    expect(closeTopMost()).toBe(true);
    expect(top.isConnected).toBe(false);
  }
  expect(closeTopMost()).toBe(false);
});

it('keeps a dialog that Back must not dismiss', () => {
  const page = open(), dialog = el('div');
  page.append(dialog);
  setBackLayer(dialog, () => {});
  expect(closeTopMost()).toBe(true);
  expect(dialog.isConnected && page.isConnected).toBe(true);
  dialog.remove();
});

it('skips a hidden overlay until it is shown again', () => {
  const page = open(), help = el('div');
  help.setAttribute('hidden', '');
  page.append(help);
  const dismiss = vi.fn(() => help.setAttribute('hidden', ''));
  setBackLayer(help, dismiss);
  help.removeAttribute('hidden');
  expect(closeTopMost()).toBe(true);
  expect(dismiss).toHaveBeenCalledOnce();
  expect(page.isConnected).toBe(true);
  expect(closeTopMost()).toBe(true);
  expect(dismiss).toHaveBeenCalledOnce();
  expect(page.isConnected).toBe(false);
});

it('forgets a layer once its element leaves the page', () => {
  open().remove();
  expect(closeTopMost()).toBe(false);
});

it('lets go of what has left the page without waiting for Back, and keeps what is still on its way', () => {
  const root = el('main'), shut = vi.fn(), old = open();
  setBackLayer(root, shut);
  const alive = vi.spyOn(old, 'isConnected', 'get');
  old.remove(); document.body.append(root);
  open(root).remove();
  alive.mockClear();
  // Nothing asks about the old page any more, so nothing here holds it.
  open(root).remove(); open(root).remove();
  expect(alive).not.toHaveBeenCalled();
  expect(closeTopMost()).toBe(true);
  expect(shut).toHaveBeenCalledOnce();
  root.remove();
});

it('gives Back to Android again once the last layer closes', async () => {
  await installAndroidBack();
  expect(app.addListener).toHaveBeenCalledWith('backButton', expect.any(Function));
  const back = app.addListener.mock.calls[0]![1];
  open(); open();
  await Promise.resolve();
  expect(app.toggleBackButtonHandler).toHaveBeenCalledWith({ enabled: true });
  back();
  await Promise.resolve();
  expect(app.toggleBackButtonHandler).toHaveBeenCalledTimes(1);
  back();
  await Promise.resolve();
  expect(app.toggleBackButtonHandler).toHaveBeenLastCalledWith({ enabled: false });
});
