import { stallArt, type Badge, type Coat } from '../../../art/knights';
import { foalInStall, type YoungPose } from '../../../art/knights/foal';
import { dressed as patterned } from '../../../art/knights/arms';
import { el } from '../../../ui/dom';
import { COAT_KIND, HABITS, thingIn, type Step } from '../../armoury';
import { asSeen, type Desk, type Game, type YardAction } from '../../game';
import { whereabouts, type HouseKnight } from '../../house';
import { toCanvas } from '../../joust/canvas';
import { SCHOOL, TRACKS, type Page, type Track } from '../../stud';
import { face } from '../faces';
import { isCalm } from '../motion';
import { button } from '../parts';

export type Tab = 'school' | 'pair' | 'foal' | 'lines';
export interface Place {
  tab: Tab;
  dam: string;
  sire: string;
  horse: string;
  rider: string;
  track: Track;
  line: string;
  sure: boolean;
  compare?: boolean;
}
export interface Book {
  desk: Desk<Game>;
  here: Place;
  show(change: Partial<Place>, top?: boolean): void;
  act(result: YardAction, said: string, move?: Partial<Place>): void;
  foot: HTMLElement;
  trial(horse: string, rider: string, track: Track): void;
  stall(p: Page): HTMLCanvasElement;
}
export const div = (kind: string, ...kids: (string | Node)[]) => el('div',{ class:'sb-' + kind },...kids);
export const text = (words: string) => el('p',{ text:words });
export const soft = (words: string) => el('p',{ class:'sb-quiet',text:words });
export const label = (words: string) => el('span',{ class:'sb-key',text:words });
export const title = (words: string) => el('h2',{ text:words });
export const tag = (words: string) => el('span',{ class:'sb-knot',text:words });
export const card = (...kids: Node[]) => el('section',{ class:'kn-card sb-card' },...kids);
export const paper = (...kids: Node[]) => el('section',{ class:'kn-card sb-card kn-paper' },...kids);
export const row = (...kids: Node[]) => div('row sb-wrap',...kids);
export const cut = () => el('hr',{ class:'sb-rule' });
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const birth = (p: Page) => `${cap(p.coat)} · ${COAT_KIND[p.coat]} ${p.sex}`;
export const knack = (p: Page) => `${SCHOOL[p.gift].name} gift · ${HABITS[p.habit]}`;
export const tiny = (p: Page) => `${cap(p.sex)} · ${SCHOOL[p.gift].name} ${p.ability[p.gift]}`;

export function press(words: string, tap: () => void, why: string | null = null, main = false, note = ''): HTMLButtonElement {
  const b = button(words,tap,{ kind: main ? 'main' : 'plain', note });
  b.block(why);
  return b.node;
}

export function choose(labelText: string, current: string, options: { id: string; text: string }[], pick: (key: string) => void) {
  const s = el('select',{ attrs: { 'aria-label':labelText } },...options.map(o => el('option',{ text:o.text,attrs:{ value:o.id } })));
  s.value = current;
  s.addEventListener('change', () => pick(s.value));
  return s;
}

export const tile = (used: boolean, click: () => void, ...children: Node[]) => el('button',{
  class:'kn-btn sb-tile', attrs: { type:'button','aria-pressed':String(used) }, onClick: click }, ...children);

export function images(g: Game) {
  const raised = g.banner.raised, livery = patterned(g.house.colours,raised?.pattern), badge: Badge = raised?.badge ?? 'cross';
  const seen = new Map<string,HTMLCanvasElement>();
  const active: { coat: Coat; step: Step; canvas: HTMLCanvasElement; young?:YoungPose }[] = [];
  const frame = (coat: Coat,step: Step,i: number,young?:YoungPose) => {
    const key = coat + '-' + step + '-' + i + (young ? JSON.stringify(young):'');
    if (!seen.has(key)) seen.set(key,toCanvas(young ? foalInStall(livery,young,i) : stallArt(livery,{ coat,step },i,badge)));
    return seen.get(key)!;
  };
  let at = 0;
  const animate = () => {
    if (document.hidden) return;
    at++;
    active.forEach(({ coat,step,canvas,young },i) => canvas.getContext('2d')?.drawImage(frame(coat,step,(at+i*3)%8,young),0,0));
  };
  const clock = isCalm() ? 0 : window.setInterval(animate,195);
  return {
    stall(p: Page) {
      const { coat } = p, step = thingIn(g.armoury,p.id)?.step ?? 0;
      const young:YoungPose|undefined=p.id.startsWith('foal-') ? {coat,goose:p.habit==='goose',saddle:p.lessons.length>0,
        age:g.stud.plan || !g.brings.foal?0:g.house.week>=10 || g.house.week<=3?2:g.house.week>=7?1:0} : undefined;
      const start = frame(coat,step,0,young);
      const canvas = el('canvas',{ class:'sb-avatar',attrs:{ width:String(start.width),height:String(start.height),'aria-hidden':'true' } });
      canvas.getContext('2d')?.drawImage(start,0,0);
      active.push({ coat,step,canvas,...(young?{young}:{}) });
      return canvas;
    },
    clear: () => { active.length = 0; },
    stop: () => clearInterval(clock),
  };
}
export function stats(p: Page) {
  return div('stats',...TRACKS.map(k => {
    const gift = p.gift === k, n = p.ability[k];
    return div('stat' + (gift ? ' sb-gift' : ''),SCHOOL[k].name + (gift ? ' ★' : ''),
      el('span',{class:'sb-bars',attrs:{ 'aria-hidden':'true' }},...Array.from({ length:5 },(_,i)=>el('i',{ class:i<n?'sb-lit':'' }))),
      el('strong',{ text:String(n) }));
  }));
}
export const portrait = (book: Book,p: Page) => div('row sb-summary',book.stall(p),stats(p));

export function who(g: Game,k: HouseKnight) {
  const w = whereabouts(g.house,k.id);
  return w.at === 'home' ? k.name : `${k.name} · ${w.at === 'hurt' ? 'hurt' : w.errand.title}`;
}
export function riderPicker(b: Book, k: HouseKnight, note: string): HTMLElement {
  const g = b.desk.game();
  return div('row',face(asSeen(g,k),g.house.colours,46),
    div('stack sb-grow',choose('Knight',k.id,g.house.knights.map(r=>({ id:r.id,text:who(g,r) })),rider => b.show({ rider })),soft(note)));
}
export const today = (b: Book) => b.desk.game().house.knights.find(k=>k.id===b.here.rider) ?? b.desk.game().house.knights[0]!;
