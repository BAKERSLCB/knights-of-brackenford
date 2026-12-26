import { isHouseId } from '../../art/knights/palette';
import { isLessonReport } from '../tourney/lastPass';
import { isFilm, isLessonFilm } from './cup';
import { understands } from './leading';
import { HABITS, type HabitId } from '../armoury/horseWords';
import { COAT_KIND } from '../armoury/tuning';
import { STUD as T } from './tuning';
import { TRACKS, visitingId, type Invitation, type Page } from './types';

const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const text = (v: unknown): v is string => typeof v === 'string' && !!v.trim();
const count = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) >= 0;
const track = (v: unknown): boolean => TRACKS.some(k => k === v);
const invite=(v:unknown):v is Invitation=>record(v) && isHouseId(v.house) && text(v.horse) &&
  text(v.title) && count(v.turn) && v.turn>0 && text(v.rider) && text(v.beat);
function isRun(v:unknown):boolean {
  return record(v) && text(v.title) && text(v.knight) && text(v.rider) && count(v.turn) && v.turn>0 &&
    typeof v.cup==='boolean' && (v.track===undefined || track(v.track)) &&
    (v.from===undefined || text(v.from)) && (v.to===undefined || text(v.to)) &&
    Array.isArray(v.bouts) && v.bouts.length>0 && v.bouts.every(o=>record(o) && typeof o.label==='string' &&
      text(o.foe) && typeof o.won==='boolean' && count(o.us) && count(o.them) &&
      (o.lesson===undefined || (v.track!==undefined && isLessonReport(o.lesson))) &&
      (o.fallen===undefined || o.fallen==='us' || o.fallen==='them') && (o.fed===undefined || o.fed===true));
}
export function isPage(v: unknown): v is Page {
  if (!record(v) || !text(v.id) || !text(v.name) || !text(v.coat) || !Object.prototype.hasOwnProperty.call(COAT_KIND, v.coat)
    || !text(v.habit) || !Object.prototype.hasOwnProperty.call(HABITS, v.habit) || (v.sex !== 'mare' && v.sex !== 'stallion') || !track(v.gift)) return false;
  const { ability, parents, lessons, best, foster } = v;
  if (v.sale!==undefined) {
    const a=v.sale;
    if(!record(a) || !isHouseId(a.house) || !text(a.horse) || !text(a.rider) || !text(a.knight) ||
      !count(a.turn) || !count(a.price) || a.price<1 || !parents || !v.focus || !record(best) ||
      !count(best.turn) || a.turn<=best.turn || a.turn>best.turn+T.market.forWeeks) return false;
    const met=a.return;
    if(met!==undefined && (!record(met) || !count(met.turn) || met.turn<a.turn ||
      typeof met.won!=='boolean' || !text(met.title) || !text(met.rider) || !text(met.against))) return false;
  }
  if (v.invitation!==undefined && (!invite(v.invitation) || v.id!==visitingId(v.invitation) || parents)) return false;
  if (v.id.startsWith('visiting/') && !v.invitation) return false;
  if (!record(ability) || !TRACKS.every(k => count(ability[k]) && ability[k] > 0 && ability[k] <= T.cap)
    || TRACKS.reduce((sum, k) => sum + Number(ability[k]), 0) > T.total) return false;
  if (parents !== undefined && (!Array.isArray(parents) || parents.length !== 2 || !parents.every(text)
    || parents.includes(v.id) || parents[0] === parents[1] || !count(v.born))) return false;
  if (v.giftFrom !== undefined && (!text(v.giftFrom) || !Array.isArray(parents) || !parents.includes(v.giftFrom))) return false;
  if(v.reins!==undefined && (!Array.isArray(v.reins)||!v.reins.every(text)||new Set(v.reins).size!==v.reins.length)) return false;
  if (v.born !== undefined && !count(v.born)) return false;
  if (v.foaledAs !== undefined && !text(v.foaledAs)) return false;
  if (v.aim !== undefined && (!parents || !v.born || !record(v.aim) || !text(v.aim.rider) ||
      !text(v.aim.name) || !track(v.aim.track))) return false;
  if (foster !== undefined && !(record(foster) && text(foster.id) && text(foster.name)
    && (foster.trait === undefined || text(foster.trait) && understands(v.habit as HabitId,foster.trait)))) return false;
  if (v.pad!==undefined && (!record(v.pad)||!text(v.pad.id)||!text(v.pad.name)||!text(v.pad.maker)||!count(v.pad.turn)||!count(v.born)||v.pad.turn<v.born)) return false;
  if (v.ground !== undefined && !track(v.ground)) return false;
  if (!Array.isArray(lessons) || lessons.length > T.lessons || !lessons.every(o => record(o) && track(o.track) && count(o.turn) && text(o.rider) && text(o.name))
    || TRACKS.some(k => lessons.filter(l => l.track === k).length > T.perTrack)) return false;
  if (v.focus !== undefined && (!track(v.focus) || !lessons.some(l => l.track === v.focus))) return false;
  if (v.debut!==undefined && (!count(v.debut) || !v.debut || !v.starts)) return false;
  if(v.proof!==undefined) {
    const clip=v.proof;
    if(!v.starts||!isLessonFilm(clip)||clip[clip.side].mount.coat!==v.coat||
        !lessons.some(l=>l.track===clip.track&&l.turn<=clip.turn))return false;
  }
  if(v.film!==undefined) {
    const clip=v.film;
    if(!v.cups||!isFilm(clip)||clip.pass.winner!==clip.side||!record(best)||clip[clip.side].id!==best.knight||
      clip[clip.side].name!==best.rider||clip[clip.side].mount.coat!==v.coat)return false;
  }
  if(v.runs!==undefined && (!Array.isArray(v.runs) || !count(v.starts) || v.runs.length>Math.min(T.remember,v.starts) ||
      !v.runs.every(isRun) || !count(v.cups) || v.runs.filter(r=>r.cup).length>v.cups)) return false;
  return count(v.starts) && count(v.cups) && v.cups <= v.starts &&
    (best === undefined || (record(best) && count(best.turn) && text(best.rider) && text(best.title) && (best.knight===undefined || text(best.knight))));
}

/** Parents are filed before their descendants. The topological order rules out cycles, even in very old saves. */
export function checkBook(v: unknown): string | null {
  if (!record(v) || !Array.isArray(v.pages)) return 'The stud book is unreadable';
  if (v.visits!==undefined && (!Array.isArray(v.visits) || !v.visits.every(invite))) return 'An invitation has lost its owner';
  if (v.search!==undefined && (!record(v.search) || !count(v.search.turn) || !v.search.turn ||
    !text(v.search.title) || !text(v.search.rider))) return 'The visitor’s invitation is incomplete';
  const seen = new Map<string, Page>();
  const legitimate = (p: Page) => !p.parents || (seen.get(p.parents[0])?.sex === 'mare' && seen.get(p.parents[1])?.sex === 'stallion');
  const elsewhere=new Set<string>();
  for (const p of v.pages) {
    if (!isPage(p) || seen.has(p.id) || !legitimate(p)) return 'A page of the stud book is wrong';
    if (p.sale) {
      const owner=p.sale.house+'/'+p.sale.horse;
      if(elsewhere.has(owner)) return 'Two horses were given the same stall';
      elsewhere.add(owner);
    }
    seen.set(p.id,p);
  }
  const p = v.plan;
  if (p !== null && !(record(p) && count(p.due) && count(p.fee) && isPage(p.foal) && p.foal.parents &&
    p.foal.born === p.due && !seen.has(p.foal.id) && legitimate(p.foal))) return 'The foaling date or parents are missing';
  return null;
}
