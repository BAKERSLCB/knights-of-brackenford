// src/knights/ui/screens/settings.ts — how it looks and sounds on this device, and the way out.
import { el } from '../../../ui/dom';
import { TEXT_SIZES } from '../../../ui/textSize';
import type { Desk, Game, OpenScreen } from '../../game';
import { button, picker, screen } from '../parts';
import { canBuzz, changeSettings, houseAudio, settings, wordyTells } from '../settings';

const SOUND = [{ id: 'on', label: 'On' }, { id: 'off', label: 'Off' }] as const;

const TELLS = [{ id: 'seen', label: 'Just show me' }, { id: 'words', label: 'Tells in words' }] as const;

export function open(desk: Desk<Game>): OpenScreen {
  const show = (): void => { sizes.show(settings().textSize); sound.show(settings().muted ? 'off' : 'on'); buzz.show(settings().buzz ? 'on' : 'off'); tells.show(wordyTells() ? 'words' : 'seen'); };
  const sizes = picker('Text size', TEXT_SIZES, (textSize) => { changeSettings({ textSize }); show(); });
  const sound = picker('Sound', SOUND, (id) => { changeSettings({ muted: id === 'off' }); show(); });
  // Turning it on is a taste of it.
  const buzz = picker('Buzz', SOUND, (id) => { changeSettings({ buzz: id === 'on' }); if (id === 'on') houseAudio().feel('medium'); show(); });
  const tells = picker('Reading a rival', TELLS, (id) => { changeSettings({ tellWords: id === 'words' }); show(); });
  show();
  return { node: screen({
    title: 'Settings',
    body: [el('div', { class: 'kh-row' }, el('div', {}, el('h2', { text: 'Sound' }), sound.node), ...(canBuzz() ? [el('div', {}, el('h2', { text: 'Buzz' }), buzz.node)] : [])), el('h2', { class: 'kh-gap', text: 'Text size' }), sizes.node,
      el('h2', { class: 'kh-gap', text: 'Reading a rival' }), tells.node, el('p', { class: 'kn-soft', text: 'Before a joust, your rival gives something away. Spot it yourself, or have it called out.' }),
      el('p', { class: 'kn-soft kh-gap', text: 'The house saves itself after everything you do.' })],
    right: [button('Save and close', () => desk.leave()).node],
  }) };
}
