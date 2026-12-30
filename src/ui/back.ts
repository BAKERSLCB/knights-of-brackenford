// src/ui/back.ts — what Back closes. The house game keeps the browser's own step of history
// (src/knights/ui/boot.ts); here is the stack of what is open, and Android's Back button.
import { APP_PLATFORM } from '../platform';

type Action = () => void;
let sync: Action | undefined;
/** Everything Back can close. Each lives while its element is on the page. `seen`: it has been there. */
let layers: { owner: Element; action: Action; seen: boolean }[] = [];

/**
 * Give Back a custom action while the owner element stays in the page. The newest
 * attached, visible layer wins. Pass a no-op to keep a dialog that must not be dismissed.
 */
export function setBackLayer(owner: Element, action: Action): void {
  // What has gone from the page is let go here too: a website nobody presses Back on would keep every page it opened.
  // One that was never there is still on its way.
  for (const l of layers) l.seen ||= l.owner.isConnected;
  layers = layers.filter((l) => l.owner !== owner && (l.owner.isConnected || !l.seen));
  layers.push({ owner, action, seen: owner.isConnected });
  if (sync) queueMicrotask(sync);
}

function topAction(): Action | null {
  for (let i = layers.length - 1; i >= 0; i--) {
    const { owner, action } = layers[i]!;
    if (!owner.isConnected) layers.splice(i, 1);
    // A hidden overlay stays registered but waits.
    else if (!owner.hasAttribute('hidden')) return action;
  }
  return null;
}

export function closeTopMost(): boolean {
  const action = topAction();
  if (!action) return false;
  action();
  return true;
}

/** Android's Back button closes what is on top. The website does its own, and an iPhone has none. */
export async function installAndroidBack(): Promise<void> {
  if (APP_PLATFORM !== 'android') return;
  const { App } = await import('@capacitor/app');
  await App.addListener('backButton', () => { closeTopMost(); if (sync) queueMicrotask(sync); });
  // Disabled in capacitor.config.ts so the original dispatcher handles an empty stack.
  let enabled = false;
  sync = () => {
    const needed = topAction() !== null;
    if (enabled === needed) return;
    enabled = needed;
    void App.toggleBackButtonHandler({ enabled });
  };
  sync();
}
