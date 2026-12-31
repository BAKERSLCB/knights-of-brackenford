// src/knights/ui/boot.ts — `/#house`: the house game, from the title on. src/main.ts sends every address here
// that isn't a lab's.
import { BRAND } from '../../brand';
import { APP_PLATFORM } from '../../platform';
import { closeTopMost, installAndroidBack } from '../../ui/back';
import { initLandscapeGuard } from '../../ui/orientation';
import { applyTextSize } from '../../ui/textSize';
import { GAME_CSS } from './gameStyle';
import { houseAudio, settings } from './settings';
import { openGame } from './shell';
import { sideways } from './sideways';
import { ensureHouseStyles } from './style';
import { openTitle } from './title';

export const HOUSE_HASH = '#house';

/** The ordinary house and the practice house share the same frame and Back behaviour. */
export function prepareHouse(hash = HOUSE_HASH): HTMLElement {
  document.title = BRAND.name;
  ensureHouseStyles();
  const style = document.createElement('style'), host = document.createElement('div');
  style.textContent = GAME_CSS; document.head.append(style); document.body.append(host);
  applyTextSize(settings().textSize); houseAudio();
  initLandscapeGuard({ onBlock: () => {}, onUnblock: () => {}, picture: sideways });
  back(hash);
  return host;
}

export function bootHouse(): void {
  const host = prepareHouse();
  const title = (): void => openTitle(host, (house, game, saved) => openGame(host, house, game, title, saved));
  title();
}

/**
 * The browser's Back closes what is on top. For that the web keeps one spare step of history, `#house?in`.
 *
 * The step is made by setting the hash and never by history.pushState: Playwright's WebKit (26.0) crashes the
 * page the second time it reloads one that was pushed, on a page with nothing else in it.
 */
function back(hash: string): void {
  const spareHash = `${hash}${hash.includes('?') ? '&' : '?'}in`;
  if (APP_PLATFORM !== 'web') { void installAndroidBack(); return; }
  const spare = (): void => { if (location.hash !== spareHash) location.hash = spareHash; };
  // Browsers skip steps that were added before a tap, so it is added at one. After a reload it is still there.
  addEventListener('click', spare, { capture: true });
  addEventListener('hashchange', () => {
    // The two practice books share a prefix. Back can take us from one to the other.
    if (location.hash !== hash && location.hash !== spareHash) location.reload();
    else if (location.hash !== spareHash && closeTopMost()) spare();
  });
}
