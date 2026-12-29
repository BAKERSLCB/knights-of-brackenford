// src/knights/falls/words.ts — what the game says about a house on its way down, and about one that has gone.
import type { StepId, WoeId } from './types';

export const FALLS_WORDS = {
  step: {
    steady: { name: 'Steady', about: 'Nothing is falling off it.' },
    stretched: { name: 'Stretched', about: 'One bad season behind them. Another would make them shaky.' },
    shaky: { name: 'Shaky', about: 'Two bad seasons behind them. Another could finish them.' },
  } satisfies Record<StepId, { name: string; about: string }>,
  woe: { broke: 'couldn\u2019t pay their riders', last: 'came near the bottom of the seven', land: 'lost land to you', trouble: 'had trouble on their own land' } satisfies Record<WoeId, string>,
  why: (list: string): string => `Last season they ${list}.`,
  news: {
    stretched: (house: string, list: string): string => `${house} is stretched: they ${list} this season. The good candles have been put away.`,
    shaky: (house: string, list: string): string => `${house} is shaky. They ${list} this season, and people have started visiting to look at the furniture.`,
    holds: (house: string, list: string): string => `${house} is still shaky. They ${list} this season, and are being held up by habit.`,
    up: (house: string, step: StepId): string => (step === 'steady' ? `${house} has found its feet again. The good candles are back out.` : `${house} is looking less shaky. Somebody has mended the gate.`),
  },
  fell: {
    line: (was: string, lord: string, now: string, heir: string): string => `${was} has fallen. ${lord} left before breakfast, with one bag. ${heir} has the house now, and calls it ${now}.`,
    pushed: (plots: number): string => `You had a hand in it, and came away with ${plots === 1 ? 'a plot' : `${plots} plots`}. The other houses noticed which hand.`,
    asks: (who: string, was: string): string => `${who} rode for ${was} until last week, and is at your gate asking for work.`,
  },
  /** On their page. */
  was: (was: string, lord: string, season: number): string => `This was ${was} until the end of season ${season}, when ${lord} lost it.`,
  lend: {
    say: (crowns: number): string => `Lend them ${crowns} crowns`, note: (back: number): string => `Makes up for one thing that goes wrong this season. ${back} back a year later, if they are still there`,
    paid: (house: string): string => `Lent to ${house}`, news: (lord: string): string => `${lord} counted it, wrote it down, and had to go and stand by a window.`,
    back: (house: string): string => `${house} paid you back`, gone: (house: string): string => `${house} fell owing you money. The new lord has never heard of it.`,
    done: 'You have lent to them this season.', no: { fine: 'They don\u2019t need it', done: 'You have lent to them this season' },
  },
  exile: {
    role: 'Had a house, until lately',
    says: (was: string): string => `I had ${was}. You will have heard. I have one bag, and it\u2019s mostly hats. I wondered if there was a chair going.`,
    blames: (was: string): string => `I had ${was}, until you helped. I\u2019m not here to shout. I did that on the way. I would like a chair, and I would like you to watch me sit in it.`,
    stay: 'Have the good chair, and supper.', stayThen: 'They stayed a week and told everybody how well they were treated. Twice, they called it "my chair".',
    work: 'There\u2019s work here, if you want it.', workMore: 'They might even be good at it', workThen: 'They mucked out a stable in a velvet coat. By Friday they were whistling. By Saturday they had a cousin to go to.',
    go: 'The road is that way.', goThen: 'They bowed, which was worse than shouting. The village saw.',
    warning: 'They will sit on the step until the week ends, and be seen doing it.', never: 'They sat on your step all week with their bag on their knees, and then the step was empty.',
  },
} as const;
