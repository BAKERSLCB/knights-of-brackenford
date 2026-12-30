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
/** The spare step of history that Back uses up (see back() below). */
const SPARE_HASH = `${HOUSE_HASH}?in`;

export function bootHouse(): void {
  document.title = BRAND.name;
  ensureHouseStyles();
  const style = document.createElement('style'), host = document.createElement('div');
  style.textContent = GAME_CSS; document.head.append(style); document.body.append(host);
  applyTextSize(settings().textSize); houseAudio();
  initLandscapeGuard({ onBlock: () => {}, onUnblock: () => {}, picture: sideways });
  back();
  const title = (): void => openTitle(host, (house, game) => openGame(host, house, game, title));
  title();
}

/**
 * The browser's Back closes what is on top. For that the web keeps one spare step of history, `#house?in`.
 *
 * The step is made by setting the hash and never by history.pushState: Playwright's WebKit (26.0) crashes the
 * page the second time it reloads one that was pushed, on a page with nothing else in it.
 */
function back(): void {
  if (APP_PLATFORM !== 'web') { void installAndroidBack(); return; }
  const spare = (): void => { if (location.hash !== SPARE_HASH) location.hash = SPARE_HASH; };
  // Browsers skip steps that were added before a tap, so it is added at one. After a reload it is still there.
  addEventListener('click', spare, { capture: true });
  addEventListener('hashchange', () => {
    if (!location.hash.startsWith(HOUSE_HASH)) location.reload();
    else if (location.hash !== SPARE_HASH && closeTopMost()) spare();
  });
}
