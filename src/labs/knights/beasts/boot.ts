// src/labs/knights/beasts/boot.ts — `/#beastlab`: any knight against any beast, with anything, on any seed.
//
// Saves nothing. The address carries all of it, so a good fight can be sent to someone:
// #beastlab?who=torra&with=spear.mail.stand.net&beast=boar.hungry.65&seed=12
import { KNIGHT_IDS } from '../../../art/knights';
import { BEAST_INFO, BEAST_KINDS, BEAST_MOODS, beastArmour, beastHelp, beastStance, beastWeapon, HELP_INFO, HELPS, MOOD_INFO, STANCE_INFO, STANCES } from '../../../knights/beasts';
import { openBeast, type BeastPhase } from '../../../knights/beasts/screen';
import { ARMOUR_INFO, guarding, hitting, PAIR_ARMOURS, PAIR_WEAPONS, WEAPON_INFO } from '../../../knights/pairs';
import { houseAudio } from '../../../knights/ui/settings';
import { button, h, labLink, reloadOnHop } from '../controls';
import { PAIRS_LAB_CSS } from '../pairs/style';
import { BEAST_LAB_HASH, KNIGHTS_LAB_HASH } from '../route';
import { KNIGHTS_LAB_CSS } from '../style';
import { FIERCE, fightForHunt, hashForHunt, huntFromHash, nextSeed, shuffledHunt, someone, stranger, type Hunt } from './state';
import { BEAST_LAB_CSS } from './style';

export interface BeastLab { root: HTMLElement; hunt(): Hunt; phase(): BeastPhase; stop(): void }

export function bootBeastLab(): BeastLab {
  document.title = 'Beast lab · Knights of Brackenford';
  let hunt = huntFromHash(location.hash, nextSeed(Date.now() % 99999)), draft = hunt;
  const share = (): void => history.replaceState(null, '', location.pathname + location.search + hashForHunt(hunt));
  const show = (x: Hunt) => ({ fight: fightForHunt(x), figure: someone(x.who), occasion: `Seed ${x.seed}` });
  const beastButton = button('Choose', () => showPanel(panel.hidden), { attrs: { 'aria-expanded': 'false', 'aria-controls': 'bf-panel' } });

  // ── What is in there, and who goes in ────────────────────────────────────
  const pick = <T extends string>(name: string, all: readonly T[], label: (x: T) => string, value: T, set: (x: T) => void, note?: string): HTMLElement => {
    const s = h('select', { attrs: { 'aria-label': name } }, ...all.map((x) => { const at = h('option', { text: label(x), attrs: { value: x } }); if (x === value) at.setAttribute('selected', ''); return at; }));
    s.addEventListener('change', () => { set(s.value as T); drawPanel(); });
    return h('label', {}, h('span', { text: name }), s, ...(note === undefined ? [] : [h('span', { class: 'bf-note', text: note })]));
  };
  const form = h('div', { class: 'pf-form' });
  const panel = h('section', { class: 'pf-panel', attrs: { id: 'bf-panel', role: 'dialog', 'aria-label': 'Choose the beast and who faces it', tabindex: '-1' } }, form,
    h('div', { class: 'pf-foot' }, button('Anything', () => { draft = shuffledHunt(nextSeed(draft.seed)); drawPanel(); }), button('Close', () => showPanel(false)), button('Fight', () => { showPanel(false); rebook(draft); }, { class: 'pf-go' })));
  panel.hidden = true;
  const STRANGER = 'stranger';
  function drawPanel(): void {
    const { who, weapon, armour, stance, help, beast } = draft, set = (o: Partial<Hunt>): void => { draft = { ...draft, ...o }; }, info = BEAST_INFO[beast.kind], k = someone(who), folk: string[] = [...((KNIGHT_IDS as readonly string[]).includes(who) ? [] : [who]), ...KNIGHT_IDS, STRANGER];
    form.replaceChildren(
      h('fieldset', {}, h('legend', { text: 'Behind the gate' }),
        h('div', { class: 'pf-row' }, pick('What', BEAST_KINDS, (x) => BEAST_INFO[x].name, beast.kind, (kind) => set({ beast: { ...beast, kind } })), pick('What it’s like', BEAST_MOODS, (x) => MOOD_INFO[x].name, beast.mood, (mood) => set({ beast: { ...beast, mood } })), pick('How fierce', [...new Set([...FIERCE, beast.fierce])].sort((a, b) => a - b).map(String), (x) => x, String(beast.fierce), (x) => set({ beast: { ...beast, fierce: Number(x) } }))),
        h('p', { class: 'bf-beast', text: `${info.about} ${info.weak} ${MOOD_INFO[beast.mood].name}: ${MOOD_INFO[beast.mood].about[0]!.toLowerCase()}${MOOD_INFO[beast.mood].about.slice(1)}` }),
        pick('Who goes in', folk, (id) => (id === STRANGER ? 'A stranger' : someone(id).name), who, (id) => set({ who: id === STRANGER ? stranger(nextSeed(draft.seed + 7)) : id }), `Hitting ${Math.round(hitting(k))}. Not being caught ${Math.round(guarding(k))}.`)),
      h('fieldset', {}, h('legend', { text: 'With' }),
        h('div', { class: 'pf-row' }, pick('Weapon', PAIR_WEAPONS, (x) => WEAPON_INFO[x].name, weapon, (x) => set({ weapon: x }), beastWeapon(beast, weapon)), pick('Armour', PAIR_ARMOURS, (x) => ARMOUR_INFO[x].name, armour, (x) => set({ armour: x }), beastArmour(beast, armour))),
        h('div', { class: 'pf-row' }, pick('How they fight', STANCES, (x) => STANCE_INFO[x].name, stance, (x) => set({ stance: x }), beastStance(beast, stance)), pick('One thing to help', HELPS, (x) => HELP_INFO[x].name, help, (x) => set({ help: x }), beastHelp(beast, help)))),
    );
  }
  function showPanel(open: boolean): void {
    if (open) { draft = hunt; drawPanel(); }
    const had = panel.contains(document.activeElement);
    panel.hidden = !open; beastButton.setAttribute('aria-expanded', String(open)); screen.pause(open);
    if (open) panel.focus({ preventScroll: true }); else if (had) beastButton.focus({ preventScroll: true });
  }

  // ── The fight ────────────────────────────────────────────────────────────
  // Ahead of the screen's own stylesheet, which has the last word on anything they share.
  const style = h('style', { text: KNIGHTS_LAB_CSS + PAIRS_LAB_CSS + BEAST_LAB_CSS });
  document.head.append(style);
  const screen = openBeast(document.body, {
    ...show(hunt), audio: houseAudio(),
    endings: [{ label: 'Anything', act: () => rebook(shuffledHunt(nextSeed(hunt.seed))) }, { label: 'New seed', act: () => rebook({ ...hunt, seed: nextSeed(hunt.seed) }) }],
    tools: { start: [labLink('Art lab', KNIGHTS_LAB_HASH, 'Go to the art lab')], end: [beastButton] },
  });
  screen.root.classList.add('kl'); screen.root.append(panel);
  function rebook(to: Hunt): void { hunt = to; share(); screen.load(show(to)); }

  const onKey = (e: KeyboardEvent): void => { if (e.key === 'Escape' && !panel.hidden) showPanel(false); };
  window.addEventListener('keydown', onKey);
  const unhop = reloadOnHop(BEAST_LAB_HASH);
  share();
  return { root: screen.root, hunt: () => hunt, phase: screen.phase, stop: () => { window.removeEventListener('keydown', onKey); unhop(); screen.close(); style.remove(); } };
}
