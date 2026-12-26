// The market, kitchen and winter reckoning share one receipt. Confirming rechecks the live state.
import { el } from '../../../ui/dom';
import { FARM, FOOD } from '../../farm';
import { firstHelping, inBlossom, larder, millQuote, readyFood, type Desk, type Game, type OpenScreen } from '../../game';
import { crowns } from '../faces';
import { PAGES, meals, outlook, sign, value, type Counter, type Leaf, type Ticket } from '../farm/book';
import { kitchen } from '../farm/kitchen';
import { market } from '../farm/market';
import { MARKET_CSS } from '../farm/style';
import { winter } from '../farm/winter';
import { picker, screen, toned } from '../parts';
import { cut, div, label, paper, press, soft, text, title } from '../stud/parts';
import { STUD_CSS } from '../stud/style';

function today(g: Game): Leaf {
  if (g.farm.fruit || g.farm.orchard?.stall?.season===g.house.season || readyFood(g,'strip') || readyFood(g,'yard') || g.farm.cakes || g.farm.dish || g.farm.foalOats || g.farm.hay==='ready') return 'kitchen';
  if (firstHelping(g) && !g.farm.strip || !millQuote(g).why) return 'strip';
  if (inBlossom(g)) return !g.farm.strip?'strip':!g.farm.yard?'yard':'kitchen';
  return g.house.week>=FARM.yard.first?'winter':'strip';
}

export function open(desk: Desk<Game>,about?: string): OpenScreen {
  for (const [id,css] of [['kn-stud',STUD_CSS],['kn-market',MARKET_CSS]] as const)
    if (!document.getElementById(id)) document.head.append(el('style',{ text:css,attrs:{id} }));
  const first=desk.game(), { last }=first.farm, h=div('row'), body=div('body'), foot=div('foot');
  const [key,rider,horse]=about?.split('|') ?? [];
  let pending: Ticket | undefined;
  const c: Counter={
    desk,foot,rider:rider ?? '',horse:horse ?? '',leaf:PAGES.find(p=>p.id===key)?.id ?? today(first),
    crop:firstHelping(first)?'turnips':rider==='orchard'?'apples':last?.crop ?? 'oats',
    animal:rider==='orchard'?'pigs':last?.animal ?? 'ducks',
    show(leaf,top=false) { pending=undefined;c.leaf=leaf;draw();if (top) scrollTop(); },
    review(t) { pending=t;draw();scrollTop(); },
  };
  const nav=picker<Leaf>('Farm pages',PAGES,key=>c.show(key,true));
  nav.node.classList.add('sb-tabs');
  const node=screen({ title:'Farm & food',back:{name:'Back to land',go:()=>pending?c.show(c.leaf,true):desk.go('land')},
    status:[h],body:[body],left:[nav.node],right:[foot] });
  node.classList.add('sb-book');
  function scrollTop() { const area=body.closest('.kn-body'); if (area) area.scrollTop=0; }
  function quote(t: Ticket) {
    const g=desk.game(), draft=t.act(g);
    const confirm=()=>{
      if(pending!==t) return;
      const done=t.act(desk.game());
      if(!done.ok){desk.say(done.message);return;}
      pending=undefined; c.leaf=t.after ?? c.leaf;
      desk.set(done.game);scrollTop();desk.say(t.title+' · done');
    };
    const cost=draft.ok?g.house.crowns-draft.game.house.crowns:0;
    foot.append(press('Back',()=>c.show(c.leaf,true)),press('Confirm',confirm,draft.ok?null:draft.message,true,
      cost>0?value(cost):cost<0?'Receive '+value(-cost):'No charge'));
    const use=t.food && (readyFood(g,'strip')?.kind===t.food || readyFood(g,'yard')?.kind===t.food);
    const head=div('stack',label('Check the order'),title(t.title));
    const receipt=paper(t.food?div('row',sign(t.food),head):head,text(t.terms));
    receipt.classList.add('fm-ask');
    if (!draft.ok) { receipt.append(toned('bad',draft.message));return receipt; }
    const after=draft.game, diff=after.farm.preserves-g.farm.preserves;
    if(t.choice)receipt.append(toned('mixed',t.choice));
    else if (use && !diff && t.food && FARM.rations[t.food]) receipt.append(toned('mixed',`Uses the batch. You give up ${meals(FARM.rations[t.food])} of ${FOOD[t.food].stored.toLowerCase()}.`));
    if (cost) receipt.append(soft(`Purse · ${g.house.crowns} → ${after.house.crowns} crowns`));
    receipt.append(cut(),div('grid sb-half',outlook(after),div('stack',label('Stored after this order'),title(`${larder(after).store} grain · ${after.farm.preserves} jars`))));
    return receipt;
  }
  function draw() {
    const g=desk.game();
    h.replaceChildren(el('span',{text:`S${g.house.season} · W${g.house.week}`}),crowns(g.house.crowns));
    foot.replaceChildren();nav.show(c.leaf);
    const view=pending?[quote(pending)]:c.leaf==='kitchen'?kitchen(c):c.leaf==='winter'?winter(c):market(c,c.leaf);
    body.replaceChildren(...view);
  }
  draw();
  return {node,changed:draw};
}
