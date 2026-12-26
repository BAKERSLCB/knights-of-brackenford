// A line is counted from the records, including horses long since retired or sold.
// Never grant a stat for being descended from a winner. A good name opens other stables.
import { founder } from './stock';
import type { Page, Stud } from './types';

const searchMare: Page = { ...founder('guest-fern',{name:'Silver Fern',coat:'grey',habit:'careful',since:1}),
  sex:'mare',gift:'pace',ability:{pace:5,balance:3,nerve:2} };
const debutSire: Page = { ...founder('guest-horn',{name:'Morning Horn',coat:'roan',habit:'sighs',since:1}),
  sex:'stallion',gift:'nerve',ability:{pace:3,balance:2,nerve:5} };
const winnerMare: Page = { ...founder('guest-crown',{name:'Crown Thistle',coat:'black',habit:'gates',since:1}),
  sex:'mare',gift:'balance',ability:{pace:3,balance:5,nerve:2} };
export const guests = [searchMare,debutSire,winnerMare] as const;

export function invitations(book: Stud) {
  const {search,pages}=book;
  const ran=pages.filter(p=>p.born && p.starts), firstDay=(p:Page)=>p.debut ?? p.best?.turn ?? Infinity;
  const first=ran.sort((a,b)=>firstDay(a)-firstDay(b))[0];
  const winner=ran.filter(p=>p.cups).sort((a,b)=>(a.best?.turn ?? Infinity)-(b.best?.turn ?? Infinity))[0];
  return [
    {for:'search',horse:searchMare,open:!!search,
      why:search ? `${search.rider} brought back an invitation from “${search.title}”.`:'Bring a successful search party home.'},
    {for:'debut',horse:debutSire,open:!!first,
      why:first ? `Invited after ${first.name} rode out for this house.`:'Ride a horse raised here in a tournament.'},
    {for:'win',horse:winnerMare,open:!!winner,
      why:winner ? `Invited after ${winner.name} won a tournament.`:'Win a tournament on a horse raised here.'},
  ] as const;
}

function walk(start: Page,neighbours: (p: Page)=>readonly (Page | undefined)[]) {
  const queue=[start], seen=new Set([start.id]);
  for (const p of queue) for (const next of neighbours(p)) {
    if (!next || seen.has(next.id)) continue;
    seen.add(next.id); queue.push(next);
  }
  return queue.slice(1);
}
export function familyOf(pages: readonly Page[],id: string) {
  const index=new Map(pages.map(p=>[p.id,p])), root=index.get(id);
  if (!root) return;
  const generations=new Map<string,number>(), children=new Map<string,Page[]>();
  // Book order is parents first. Some founders have no known ancestors.
  for (const p of pages) {
    let generation=1;
    for (const parent of p.parents ?? []) {
      const branch=children.get(parent) ?? [];
      branch.push(p); children.set(parent,branch);
      generation=Math.max(generation,1+(generations.get(parent) ?? 0));
    }
    generations.set(p.id,generation);
  }
  const descendants=walk(root,p=>children.get(p.id) ?? []);
  const ancestors=walk(root,p=>p.parents?.map(id=>index.get(id)) ?? []);
  const giftLine=walk(root,p=>p.giftFrom ? [index.get(p.giftFrom)] : []);
  const family=[root,...descendants];
  return {generation:generations.get(id)!,descendants,ancestors,giftLine,
    starts:family.reduce((n,p)=>n+p.starts,0),wins:family.reduce((n,p)=>n+p.cups,0)};
}

/** Longest unbroken line of cup winners ending here. Book order always puts the parents first. */
export function coloursOf(pages:readonly Page[],id:string) {
  const lines=new Map<string,Page[]>();
  for(const p of pages) {
    const parents=(p.parents??[]).map(k=>lines.get(k)??[]);
    // Break equal lengths in favour of a partnership that lasted across generations.
    const carried=(line:Page[])=>Number(!!p.best?.knight && line[line.length-1]?.best?.knight===p.best.knight);
    const longest=parents.sort((a,b)=>b.length-a.length || carried(b)-carried(a))[0]??[];
    const line=p.cups?[...longest,p]:[];
    if(p.id===id) {
      const same=p.best?.knight && line.length>1 && line.every(h=>h.best?.knight===p.best!.knight);
      return {line,shared:same?p.best!.rider:undefined};
    }
    lines.set(p.id,line);
  }
  return;
}
