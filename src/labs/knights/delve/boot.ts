// src/labs/knights/delve/boot.ts — `/#delvelab`: the hole under Barrow Hill, with any three of the eight, on any seed.
//
// Saves nothing. What you have learnt, and your best, last until the page is closed. The address carries who, what and which hole, so a good
// one can be sent to someone: #delvelab?party=torra.sword.mail_bram.axe.plate_pip.mace.light&bag=net.bandages&seed=12
import { KNIGHT_IDS } from '../../../art/knights';
import { newLore, openDelve, type DelveScreen } from '../../../knights/delve/screen';
import { houseAudio, settings } from '../../../knights/ui/settings';
import { applyTextSize } from '../../../ui/textSize';
import { h, labLink, reloadOnHop } from '../controls';
import { DELVE_LAB_HASH, KNIGHTS_LAB_HASH } from '../route';
import { KNIGHTS_LAB_CSS } from '../style';
import { DELVE_HOUSE, hashForPacking, nextSeed, packingFromHash, someone } from './state';

export interface DelveLab extends Pick<DelveScreen, 'root' | 'stage' | 'trip' | 'packing' | 'scene'> { stop(): void }

export function bootDelveLab(): DelveLab {
  document.title = 'Delve lab · Knights of Brackenford';
  const share = (hash: string): void => history.replaceState(null, '', location.pathname + location.search + hash), pack = packingFromHash(location.hash, nextSeed(Date.now() % 99999));
  // Ahead of the screen's own stylesheet, which has the last word on anything they share.
  const style = h('style', { text: KNIGHTS_LAB_CSS }); document.head.append(style);
  applyTextSize(settings().textSize);
  const screen = openDelve(document.body, {
    folk: KNIGHT_IDS.map((id) => { const p = someone(id); return { id, name: p.name, figure: p, stats: p.stats }; }), pack, house: DELVE_HOUSE, lore: newLore(), nextSeed, audio: houseAudio(),
    onPack: (p) => share(hashForPacking(p)), tools: [labLink('Art lab', KNIGHTS_LAB_HASH, 'Go to the art lab')],
  });
  screen.root.classList.add('kl');
  const unhop = reloadOnHop(DELVE_LAB_HASH);
  share(hashForPacking(pack));
  return { ...screen, stop: () => { unhop(); screen.close(); style.remove(); } };
}
