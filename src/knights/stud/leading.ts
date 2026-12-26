import type { HabitId } from '../armoury/horseWords';
import { STUD } from './tuning';
import type { Page } from './types';

// An old hand or an unlikely accomplice can get through to a particular youngster.
// Nobody loses trust for being ordinary. Keep the memory even if that knight has gone.
const leading: Record<HabitId,Record<string,string>> = {
  drums: {
    'cool-head':'{rider} sits on the drum. By dusk {horse} has come close enough to try the drumsticks.',
    'old-campaigner':'{rider} knows the drum call for supper. It is the only one {horse} cares to learn.',
  },
  biter: {
    'carrot-pockets':'{rider} offers a carrot before a hand. {horse} takes the carrot. All fingers accounted for.',
    'mother-hen':'{rider} gives {horse} an old belt for the teeth. A new belt is quietly ordered.',
  },
  shadow: {
    'team-player':'{horse} follows {rider} all the way round the field. On the second lap they swap places.',
    'mother-hen':'{rider} counts the household at supper and gets one too many. {horse} is in the queue.',
  },
  careful: {
    'perfectionist':'{rider} straightens every pole. {horse} walks the course once and points out a crooked one.',
    'takes-notes':'{rider} has a page on every stone in the yard. {horse} has a second opinion.',
  },
  sleeper: {
    'heavy-sleeper':'The keeper finds {rider} and {horse} asleep on opposite sides of the same gate.',
    'old-campaigner':'{rider} can sleep standing up. {horse} teaches the advanced course.',
  },
  gates: {
    'good-nose':'{horse} knows how to open the gate. {rider} knows which gate leads to the pantry.',
    'takes-notes':'{rider} records four ways to open the gate. {horse} demonstrates a fifth.',
  },
  hats: {
    'crowd-darling':'The crowd throws caps for {rider}. {horse} thinks this a splendid arrangement.',
    'show-off':'{rider} bows low. {horse} takes the hat. The keeper asks for an encore.',
  },
  puddles: {
    'iron-seat':'{horse} clears the puddle. {rider} lands on the dry side too, still holding the rope.',
    daredevil:'{rider} takes the first puddle at a run. {horse} picks a much larger one.',
  },
  goose: {
    geese:'At the pond {rider} freezes. {horse} steps between knight and goose and leads the way home.',
    'dragon-manners':'{rider} bows to the goose as one would to a dragon. {horse} permits a pat.',
  },
  sighs: {
    sunny:'{rider} whistles the tune. {horse} supplies the long, low notes.',
    'slow-burner':'{horse} sighs. {rider} waits. By the third try they are walking the length of the yard.',
  },
};
type Foal = Pick<Page,'name'|'habit'>;
export const understands = (habit: HabitId,id: string) => Object.prototype.hasOwnProperty.call(leading[habit],id);
export function firstLead(p: Foal,k: {name:string;traits:readonly string[]}) {
  const trait=k.traits.find(t=>understands(p.habit,t));
  const line=trait?leading[p.habit][trait]!:'{rider} spends a week leading {horse}. By the end it is the other way round.';
  return { steps:STUD.handling+(trait?1:0),trait,text:line.replace(/\{(rider|horse)\}/g,(_,key:string)=>key==='rider'?k.name:p.name) };
}
export function leadStory(p: Page) {
  return p.foster ? firstLead(p,{name:p.foster.name,traits:p.foster.trait?[p.foster.trait]:[]}).text : undefined;
}
