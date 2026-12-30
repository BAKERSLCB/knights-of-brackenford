// src/knights/rivals/formerWords.ts — everything said about somebody who used to ride for you. {rival} is them, and {knight} is whoever
// they are up against today.
import type { Call } from '../../match/joust/types';
import type { Parting } from './former';

/** What they say before a joust: the first time since they left, and after that. */
export const FORMER_TAUNTS: Readonly<Record<Parting, { first: readonly string[]; again: readonly string[] }>> = {
  walked: {
    first: [
      '{rival} has brought your old spoon back. They have not washed it.',
      '{rival} would like you to know that the new place has cushions.',
      '{rival} waves at you, then remembers, and turns it into a stretch.',
    ],
    again: ['{rival} still hums your supper song. They change the words now.', '{rival} asks {knight} who has their old bed. It is not a friendly question.'],
  },
  poached: {
    first: [
      '{rival} is wearing very new boots, and walks past you twice so that you can see them.',
      '{rival} says it was never about the money. The money jingles.',
      '{rival} has a new lord, a new saddle, and trouble looking you in the eye.',
    ],
    again: ['{rival} has new boots again. It has become a habit.', '{rival} says hello to everybody but you, and drops a glove.'],
  },
  wronged: {
    first: [
      '{rival} has your promise written down. They have brought it with them. It is on the lance.',
      '{rival} asks whether today is also something you are going to do later.',
      '{rival} has told their whole camp what you said, and then what you did.',
    ],
    again: ['{rival} has not forgotten. They have it embroidered.', '{rival} asks {knight} whether you have promised them anything yet.'],
  },
  sold: {
    first: [
      '{rival} would like to show you what you got such a good price for.',
      '{rival} has asked the herald to read out what you were paid. Twice.',
      '{rival} has kept the receipt. They have learned to read it upside down, from the horse.',
    ],
    again: ['{rival} says their price has gone up since. They say it to everybody.', '{rival} asks {knight} what they think they would fetch.'],
  },
  letGo: {
    first: [
      '{rival} has been looking forward to this since you showed them the gate.',
      '{rival} walked here the long way, past your keep, whistling.',
      '{rival} packed in ten minutes when you asked them to. They have had time to think since.',
    ],
    again: ['{rival} has found a house with a better gate, and says so.', '{rival} asks {knight} whether they have packed.'],
  },
  friends: {
    first: [
      '{rival} has brought you a pie. They would still like to win.',
      '{rival} hugs {knight}, which takes a while in armour, and has to be undone by a squire.',
      '{rival} asks after everybody by name, including the goose. Then the visor comes down.',
    ],
    again: ['{rival} has saved you a seat for afterwards. Whoever loses is buying.', '{rival} winks at {knight}. It is hard to tell in a helmet, so they say “wink”.'],
  },
};

/** After the first joust since they left, whoever won it. */
export const FORMER_NEWS: Readonly<Record<'won' | 'lost', Readonly<Record<Parting, string>>>> = {
  won: {
    walked: '{rival} walked out on you. Today they walked home, because somebody has their horse.',
    poached: '{rival} lost to you in their new boots, and one of the boots is still in the mud.',
    wronged: 'You beat {rival}, and it settled nothing. They have added it to the list.',
    sold: '{rival} has lost to you. Their new lord is asking about the price again.',
    letGo: '{rival} lost, shook hands, and looked back at your side of the field for a bit too long.',
    friends: '{rival} lost and laughed about it, and has eaten most of the pie they brought you.',
  },
  lost: {
    walked: '{rival} has beaten you, and rode the long way round past your tent to mention it.',
    poached: '{rival} has beaten you. Their new lord has sent you a very short thank you note.',
    wronged: '{rival} has beaten you, and says that now you are nearly even. Nearly.',
    sold: '{rival} has beaten you. Somebody has worked out what you were paid for each tooth.',
    letGo: '{rival} has beaten you, and has asked whether that gate is still open. They are joking.',
    friends: '{rival} has beaten you and says sorry four times. It doesn\u2019t help.',
  },
};

/** The same after a fight on foot, where nobody had a horse to lose. */
export const FORMER_ON_FOOT = { won: '{rival} used to be yours. Today you beat them, and they have gone to sit somewhere else.', lost: '{rival} has beaten you, with a swing they learned in your yard.' } as const;
const CALL: Readonly<Record<Call, string>> = { high: 'aimed high', brace: 'set the shield', spur: 'spurred on' };
export const FORMER_WORDS = {
  /** What they know, with nothing left out, so that it can be used. */
  knows: (rival: string, call: Call, times: number, of: number): string => `${rival} knows how you ride. You have ${CALL[call]} in ${times} of your last ${of} passes, and they will try to beat that one.`,
  mixed: (rival: string): string => `${rival} knows how you ride, but you mix your calls too well for it to help.`,
  /** For a fight on foot, where how you ride is no use to anybody. */
  onFoot: (rival: string): string => `${rival} knows how you ride. That is no help to anybody on foot.`,
  /** Instead of how their house rides, once you have spied on them. */
  seen: 'They know how you ride, and will go by that.',
  tells: 'You know them too: what they give away is true more often than with anybody else.',
  asked: 'They have asked to be drawn against you.',
  pays: 'They walked out on you. Win, this once, and there is',
  /** Under their name before you enter, and on the Rivals page. */
  tag: 'Used to be yours',
  seeks: 'Used to be yours, and has asked for you first',
  how: {
    walked: 'Walked out when their contract ended', poached: 'Was talked into leaving you', wronged: 'Left with a promise you broke',
    sold: 'You sold them', letGo: 'You sent them away', friends: 'Left as a friend',
  } satisfies Readonly<Record<Parting, string>>,
  /** At the morning court. */
  back: {
    says: [
      'I\u2019ve ridden for other people, and they were very civil. I\u2019d like to finish where I started, if you\u2019ll have me.',
      'My knees have asked me to stop soon. I\u2019ve told them I\u2019d rather stop here.',
    ],
    yes: 'Your hook is still there. Hang your coat on it.', costs: (wage: number, usual: number, until: string): string => `${wage} a week instead of ${usual}, until ${until} ends`,
    then: (name: string): string => `${name} knows which stair creaks, and steps over it. By supper they are in the wrong chair, and nobody says so.`,
    no: 'We\u2019ve filled the bed. Stay for supper.', noThen: (name: string): string => `${name} stays for supper, tells all the old stories, and leaves before anybody has to say anything.`,
    warning: 'they will ride home, and people will hear about it.', never: (name: string): string => `${name} waited in the yard until it got dark, and then rode home. The cook saw.`,
    role: (order: string, house: string): string => `${order}, of ${house}. Used to be yours`,
  },
} as const;
