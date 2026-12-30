// src/knights/deals/court.ts — every word said when a bid comes to the morning court, and when you ask about somebody else's rider.
// A knight or a rider is always "they". Tone: docs/hub/tone.md, in armour.
import type { LoyaltyWord } from '../loyalty/types';
import type { NoId } from './deals';

export const BID_WORDS = {
  /** What the knight says, standing there with the offer in their hand. */
  says: {
    devoted: (house: string, crowns: number) => `${house} will give you ${crowns} crowns for me. I laughed. Then I noticed that nobody else was laughing.`,
    loyal: (house: string, crowns: number) => `${house} will give you ${crowns} crowns for me. I\u2019d sooner stay. I\u2019ve only just got my chair the right height.`,
    content: (house: string, crowns: number) => `${house} will give you ${crowns} crowns for me. I don\u2019t mind either way. I practised saying that, and it still isn\u2019t true.`,
    restless: (house: string, crowns: number) => `${house} will give you ${crowns} crowns for me. I\u2019ve been to look at the beds. I\u2019m only mentioning the beds.`,
    leaving: (house: string, crowns: number) => `${house} will give you ${crowns} crowns for me. I\u2019ve packed. It isn\u2019t because of this. I was packed already.`,
  } satisfies Readonly<Record<LoyaltyWord, (house: string, crowns: number) => string>>,
  /** The second time, once you have asked for more. */
  paysMore: (house: string, crowns: number) => `${house} went very quiet, and then said ${crowns} crowns. I didn\u2019t know I was worth that. I may have to sit down.`,
  noMore: (house: string, crowns: number) => `${house} laughed for some time. It is still ${crowns} crowns. I laughed too, to be polite, and now I feel strange about it.`,
  sell: { say: (name: string) => `Take the crowns. Good luck, ${name}.`, honest: 'One price, and no haggling', then: (name: string, house: string) => `${name} shakes everybody\u2019s hand twice, takes their own mug, and rides off with ${house}. The dog goes as far as the bridge.` },
  more: {
    say: (crowns: number) => `Ask them for ${crowns}.`, odds: (pays: string, walks: string) => `${pays} they pay it, ${walks} they walk off`,
    then: { more: 'The herald comes back out of breath, and holding a bigger purse.', less: 'The herald comes back with the same purse, and an expression.', walked: (house: string, name: string) => `${house} says good day, very politely, and keeps the crowns. ${name} heard all of it.` },
  },
  no: {
    say: 'Tell them no.', then: (name: string) => `${name} tells everybody at supper what they are worth, and that you turned it down. The number goes up twice before pudding.`,
    sour: (name: string) => `${name} nods, and goes to look at the road for a while. It is a good road. It goes to other houses.`,
  },
  stay: { say: (name: string) => `Tell them no. I won\u2019t sell you, ${name}.`, then: (name: string) => `${name} asks for that in writing, and then has it read out by somebody with a nicer voice.` },
  never: { warning: (house: string) => `${house} will take it as a no.`, then: (house: string, name: string) => `${house} never heard back about ${name}, and has spent the crowns on a hedge.` },
} as const;

export const ASK_WORDS = {
  /** On a rider's card. */
  ask: 'Ask about them', send: 'Send Perkin to ask', about: (crowns: number) => `About ${crowns} crowns.`,
  yes: 'They would come.', no: 'They wouldn\u2019t come.', gone: (name: string) => `Perkin is asking about ${name}, and will be back next week.`,
  why: {
    paid: 'Paid less than they are worth.', captain: (name: string) => `They have heard good things from ${name}, your captain.`, sour: (name: string) => `They have heard ${name}, your captain, complaining.`, feud: 'There is bad blood between you.', sold: 'You sent them away once.', owing: 'They have heard about the wages.',
    wants: { glory: 'They want to win the Grand Tourney, and your riders look likelier.', money: 'They want to be the best paid, and would be.', name: 'They want a name, and nobody here does what they do better.', company: 'They want good company, and yours seem to like each other.', captaincy: 'They want to be a captain, and you haven\u2019t got one.', pupil: 'They want somebody to teach, and you have pages.' },
    not: { glory: 'They want to win the Grand Tourney, and don\u2019t think you will.', money: 'They want to be the best paid, and wouldn\u2019t be.', name: 'They want a name, and would be in somebody\u2019s shadow.', company: 'They want good company, and have heard yours at breakfast.', captaincy: 'They want to be a captain, and you have one.', pupil: 'They want somebody to teach, and you have no pages.' },
  },
  whyNot: { early: 'Nobody sells anybody yet', fair: (week: number) => `Nobody sells until the fair in week ${week}`, nextFair: 'Nobody sells until next season\u2019s fair', out: 'Perkin is out asking about somebody else', full: 'You have no bed for anybody', owing: 'Nobody sells to a house that owes wages' },
  court: {
    yes: (lord: string, crowns: number, name: string) => `${lord} says yes. ${crowns} crowns for ${name}. It was said before I had finished knocking, which I thought was sad.`,
    no: {
      few: (lord: string, name: string) => `${lord} says no. With ${name} gone they couldn\u2019t fill a bench. I saw the bench. It is a short bench.`,
      best: (lord: string, name: string) => `${lord} says no, not ${name}, not for the moon. Then I was asked what else you had apart from the moon. Then it was still no.`,
      glory: (lord: string, name: string) => `${lord} says no. They mean to win everything this season, and ${name} is most of how.`,
      keeps: (lord: string, name: string) => `${lord} says ${name} isn\u2019t for sale. I asked why. I was shown the gate, which was nice, but I had seen it coming in.`,
      last: (lord: string, name: string) => `${lord} says ${name} is stopping when the season ends, and has bought a chair. You can\u2019t compete with a chair.`,
      them: (lord: string, name: string) => `${lord} said yes. ${name} said no. ${name} said it for longer.`,
    } satisfies Readonly<Record<NoId | 'them', (lord: string, name: string) => string>>,
    pay: { say: 'Pay it, and bring them home.', then: (name: string) => `${name} arrives with one bag and a chair nobody asked about, and wants to know which peg is theirs.` },
    dear: { say: 'It\u2019s too much. Say thank you.', more: 'Nobody minds', then: 'Perkin says thank you so well that they give him a bun.' },
    fine: { say: 'Fair enough.', more: 'Nobody minds', then: 'Perkin looks relieved. He had been told there might be a second question.' },
    pie: { say: 'Send a pie. No hard feelings.', more: (lord: string) => `${lord} thinks a little more of you`, then: (lord: string) => `The pie arrives in very nearly one piece. ${lord} has kept the dish.` },
    tempt: { say: (name: string) => `Then ask ${name}, after dark.`, more: (works: string, crowns: number, lord: string) => `${works} they come, for ${crowns} crowns. ${lord} never forgets it`, came: (name: string) => `${name} listened, looked back at the lit windows once, and got up behind Perkin. The horse has complained.`, stayed: (name: string, lord: string) => `${name} listened to all of it, and then told ${lord} all of it. Perkin left by a window.` },
    never: { warning: 'the answer won\u2019t keep.', then: 'Perkin waited all week to tell you what they said, and has now forgotten it.' },
  },
} as const;
