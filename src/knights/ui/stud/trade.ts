import { HOUSES } from '../../../art/knights/palette';
import { thingIn, worth } from '../../armoury';
import { sellingText, type Game } from '../../game';
import { acceptBid, type Bid } from '../../game/buyers';
import { SCHOOL, type Page, type Sale } from '../../stud';
import { toned } from '../parts';
import { card, div, label, paper, press, soft, text, title, type Book } from './parts';
import { date } from './results';

export function invitation(b: Book, bid: Bid): HTMLElement {
  const house = HOUSES[bid.house].name;
  return div('banner',div('desc',label(`${bid.price} crowns · ${house}`),text(`${bid.rider} wants to ride ${bid.name} against you.`)),
    press('Review bid',()=>b.show({tab:'school',horse:bid.id,dealing:true},true),null,true));
}

export function tradeDesk(b: Book, bid: Bid, page: Page): HTMLElement[] {
  const g=b.desk.game(), t=thingIn(g.armoury,bid.id)!, family=HOUSES[bid.house].name;
  const warning=sellingText(g,t);
  const sell=()=>{
    if(!b.here.sure) { b.show({sure:true,dealing:true},true); return; }
    const done=acceptBid(b.desk.game(),bid);
    b.act(done,`${family} paid ${bid.price} crowns.`,{tab:'lines',dealing:false,line:bid.id,horse:''});
    if(done.ok) b.desk.saveNow();
  };
  b.foot.append(press('Keep horse',()=>b.show({dealing:false},true)),
    press(b.here.sure?'Confirm sale':'Sell '+bid.name,sell,null,true,`${bid.price} crowns`));
  return [div('grid sb-half',
    paper(label(b.here.sure?'Confirm permanent sale':'A rival’s offer'),title(`${family} · ${bid.price} crowns`),
      div('row',b.stall(page),div('stack',text(`${page.name} won ${page.best!.title.replace(/^The /,'the ')} with ${page.best!.rider}.`),
        soft(`Normal sale ${worth(t,bid.turn)} crowns. This bid leaves ${g.house.crowns+bid.price} in the purse.`))),
      ...(warning?[toned('bad',warning)]:[])),
    card(label('Across the lists'),title(`${bid.rider} wants ${page.name}`),
      text(`You get a free stall. ${page.name} leaves for good and still knows ${SCHOOL[page.focus!].cue}. ${bid.rider} must earn trust.`),
      soft('The family stays on the books. A future defeat by this horse could earn a spring visit.'),
      soft(`Bids depend on the buyer’s purse and can change each week. Last chance ${date(bid.until)}.`)))];
}

export function traded(g:Game,p:Page,s:Sale):HTMLElement {
  const buyer=HOUSES[s.house].name, met=s.return;
  const a=g.houses.books[s.house]?.gear.armoury, here=a && thingIn(a,s.horse);
  return div('banner',div('desc',label(`${date(s.turn)} · Sold to ${buyer} for ${s.price} crowns`),
    text(met?`${met.rider} rode ${p.name} and ${met.won?'beat':'lost to'} ${met.against} at ${met.title.replace(/^The /,'the ')}. ${date(met.turn)}.`:
      `Sold for ${s.rider}. No return against us yet.`),
    soft(here?`In ${buyer}’s stable. The results below are from our own colours.`:`No longer in ${buyer}’s stable.`)));
}
