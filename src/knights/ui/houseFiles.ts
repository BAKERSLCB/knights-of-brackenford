// src/knights/ui/houseFiles.ts — the house list's file drawer. No house is open here.
// Asking for a file never holds a lock. The final tap tries the empty slot again under its lock.
import { isHouseId } from '../../art/knights';
import { setBackLayer } from '../../ui/back';
import { el } from '../../ui/dom';
import { APP_PLATFORM } from '../../platform';
import { armsFrom } from '../game';
import { saveHouseFile } from '../postcard/send';
import type { HouseSaves, HouseSummary, Slot, SlotListing } from '../save';
import { bannerPicture, dress } from './banner';
import { crowns, face } from './faces';
import { houseFileName, readHouseFile } from './houseFile';
import { button, screen } from './parts';

type Preview = Extract<Awaited<ReturnType<typeof readHouseFile>>, { ok: true }>;

function details(s: HouseSummary, zoom = 1): HTMLElement {
  const arms = armsFrom(s.arms);
  return el('div', { class: 'kh-slot-name' },
    ...(arms && isHouseId(s.colours) ? [bannerPicture(zoom, s.colours, arms).node] : []),
    el('div', {}, el('h2', { text: s.houseName }), el('p', {}, `Season ${s.season}, week ${s.week}. `, crowns(s.crowns))));
}

export function houseFiles(page: HTMLElement, saves: HouseSaves, done: (imported?: Slot) => void): void {
  let writing = false;
  const back = (): void => { if (!writing) done(); };
  const show = (node: HTMLElement, close: () => void): void => {
    page.replaceChildren(node);
    setBackLayer(node, close);
    node.querySelector<HTMLElement>('.kn-body')?.focus();
  };

  async function send(s: Extract<SlotListing, { status: 'ready' }>, from: HTMLElement): Promise<void> {
    if (writing || !from.isConnected) return;
    const copy = saves.copy(s.slot);
    if (!copy.ok) return list(copy.message);
    if (copy.lastPlayed !== s.lastPlayed || copy.summary.houseName !== s.summary.houseName || copy.recovered !== s.recovered) {
      return list('This house changed in another tab. Check the new details before exporting.');
    }
    writing = true;
    const failed = 'Can’t save a file here. Try allowing downloads on this device.';
    try {
      const file = new File([copy.text], houseFileName(copy.summary), { type: 'application/json' });
      const result = await saveHouseFile(file);
      if (from.isConnected) list(result === 'cancelled' ? '' : result === 'failed' ? failed
        : result === 'saved' ? `Look in Downloads for ${file.name}` : 'Check the copy where you chose to save it.');
    } catch { list(failed); }
    finally { writing = false; }
  }

  function pick(slot: Slot): HTMLElement {
    const input = el('input', { attrs: { type: 'file', accept: '.json,application/json', hidden: '', 'aria-label': 'Choose a house file' } });
    const choose = button('Import', () => {
      if (writing) return;
      try { input.click(); }
      catch { list('Can’t open files here. Allow access to files and try again.'); }
    });
    input.addEventListener('change', async () => {
      const file = input.files?.[0];
      if (!file || writing || !input.isConnected) return;
      input.value = '';
      choose.block('Reading…');
      const read = await readHouseFile(file);
      if (!input.isConnected || writing) return;
      if (!read.ok) return list(read.message);
      try { preview(slot, read); }
      catch { list('Can’t read the knights in this copy. Try another file.'); }
    });
    return el('div', {}, choose.node, input);
  }

  function card(s: SlotListing): HTMLElement {
    const node = el('article', { class: 'kn-card kh-slot', attrs: { 'aria-label': `Slot ${s.slot}` } },
      el('p', { class: 'kn-soft', text: `Slot ${s.slot}` }));
    if (s.status === 'empty') node.append(el('h2', { text: 'Empty' }), pick(s.slot));
    else if (s.status === 'ready') {
      node.classList.add('has-house');
      if (isHouseId(s.summary.colours)) dress(node, s.summary.colours);
      node.append(details(s.summary));
      if (s.recovered) node.append(el('p', { class: 'kn-soft', text: 'The latest save was damaged. This copies the previous one.' }));
      node.append(button('Export', () => { void send(s, node); }).node);
    } else node.append(el('p', { text: s.message }));
    return node;
  }

  function list(message = ''): void {
    const all = saves.list();
    const tip = !all.some((s) => s.status === 'empty') ? 'No empty slot. Import needs one. You can still export a copy.'
      : !all.some((s) => s.status === 'ready') ? 'Pick a slot, then choose your house’s JSON file.'
      : APP_PLATFORM === 'web' ? 'Export a copy or check a file before importing.'
      : 'Export a copy to Files or check one before importing.';
    show(screen({ title: 'House files', back: { name: 'Back to houses', go: back }, body: [
      el('p', { class: 'kh-file-tip', text: message || tip, attrs: { role: 'status' } }),
      el('div', { class: 'kh-slots kh-files' }, ...all.map(card)),
    ] }), back);
  }

  function preview(slot: Slot, read: Preview): void {
    const { change, house, savedAt } = read, { summary } = change, knights = house.knights.length;
    const cancel = (): void => { if (!writing) list(); };
    const confirm = button(`Import to slot ${slot}`, () => { void putHere(); }, { kind: 'main' });
    async function putHere(): Promise<void> {
      if (writing || !confirm.node.isConnected) return;
      writing = true;
      confirm.block('Saving…');
      try {
        const saved = await saves.start(slot, change);
        if (!saved.ok) {
          if (saved.reason === 'occupied' || saved.reason === 'changed') return list(`Slot ${slot} changed. Pick an empty slot and try again.`);
          if (saved.reason === 'full') return list('Not enough room. Keep your file, free some space and try again.');
          return list(saved.message);
        }
        saved.house.close();
        done(slot);
      } catch { list('Can’t finish the import. Keep your file and check the slots.'); }
      finally { writing = false; }
    }
    const party = house.knights.slice(0, 4);
    const card = el('article', { class: 'kn-card kh-preview' }, details(summary, 1),
      el('div', { class: 'kh-preview-party' }, ...party.map((k) => face(k, house.colours, 36)),
        el('p', { text: `${knights} ${knights === 1 ? 'knight' : 'knights'} · Saved ${new Date(savedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}` })),
      el('p', { class: 'kn-soft', text: `This puts a copy in empty slot ${slot}. Your file stays as it is.` }));
    if (isHouseId(summary.colours)) dress(card, summary.colours);
    show(screen({ title: 'Import this house?', body: [card], left: [button('Cancel', cancel).node], right: [confirm.node] }), cancel);
  }
  list();
}
