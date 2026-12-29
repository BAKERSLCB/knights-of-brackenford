// src/knights/trouble/words.ts — what the game says about raids and uprisings. Nobody is ever killed in either.
import type { ChoiceId, LootId } from './types';

const n1 = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`;
/** What they are after, and what is left when they have been. */
export const LOOT: Readonly<Record<LootId, { after: string; lost: string; gone: string; map: string }>> = {
  crop: { after: 'They burn crops.', lost: 'The crop burns, so there is no harvest from this plot.', gone: 'The barley went up like a bishop\u2019s eyebrows. The smell of toast lasted for days.', map: 'Burnt' },
  grain: { after: 'They want the grain in the barn.', lost: 'They carry off some of the grain.', gone: 'They took the sacks from the top of the pile. The sacks from the bottom have been asking after them.', map: 'Robbed' },
  herd: { after: 'They drive off animals.', lost: 'The animals are driven off.', gone: 'The animals were last seen going north at a trot, and enjoying it.', map: 'Emptied' },
  logs: { after: 'They take cut timber.', lost: 'The timber is carted away.', gone: 'They took every log, and swept up. That was the part that hurt.', map: 'Stripped' },
};

export const RAID_WORDS = {
  title: 'Raiders', over: 'After the raid',
  /** The week before, in the news and on the page. */
  hear: (plot: string): string => `Tracks round ${plot}, and somebody has been counting the fences. Raiders, next week.`,
  notice: (plot: string): string => `Raiders are coming for ${plot}`, today: (plot: string): string => `Raiders at ${plot} this week`, after: (plot: string): string => `Put ${plot} right`,
  pitch: (plot: string, soon: boolean): string => `${soon ? 'They come next week, while everybody is at the tourney' : 'They come this week, while everybody is at the tourney'}. They have been seen looking at ${plot} and nodding.`,
  strangers: 'Nobody knows whose they are. Their hoods are home-made, and their horses are very well brushed.',
  lives: (family: string): string => `${family} live there.`, livesOne: (family: string): string => `${family} lives there.`,
  // The two sides.
  sides: 'Who would be there', ours: 'Your side', theirs: 'Theirs', knight: 'Stays at home', watch: 'Hired watch', watchNote: 'They have their own lantern',
  vanes: 'Been waiting for this', indoors: 'Stays indoors', indoorsMany: 'Stay indoors', brings: (n: number): string => n1(n, 'hand'),
  everybody: 'If every knight at home stayed', staying: 'With whoever is staying', chance: (chance: string): string => `A ${chance} chance of seeing them off.`,
  live: 'Whoever goes to the tourney isn\u2019t here. You choose who goes on the day, and the count changes as you do.',
  // What to do about it.
  choose: 'What to do',
  stand: { label: 'Stand and fight', chosen: 'Everybody will be there.' }, hide: { label: 'Hide everything', chosen: 'The animals are in the chapel. Sister Agnes has been told it is a festival.' },
  pay: { label: 'Pay them to go away', then: (crowns: number): string => `${crowns} crowns, left on a tree stump. They took the stump as well.` },
  win: 'If you see them off:', lose: 'If you don\u2019t:', always: 'Whoever stays:',
  gains: (crowns: number, renown: number): string => `${crowns} crowns that they drop, and ${renown} renown. Everybody who came thinks more of you.`,
  loses: (renown: number, weeks: number): string => `You lose ${renown} renown, the plot pays no dues until it is put right, and the family who live there won\u2019t forget. Whoever is in front may be hurt for ${n1(weeks, 'week')}.`,
  hides: (crowns: number, renown: number): string => `Nothing burns and nobody fights. They take ${crowns} crowns of whatever is left lying about, and you lose ${renown} renown.`,
  pays: (crowns: number): string => `${crowns} crowns, now. They don\u2019t come this year. There will be more of them next year, because they will tell their friends.`,
  hire: (crowns: number): string => `Hire a watch, ${crowns} crowns`, hireNote: (n: number): string => `${n1(n, 'more hand')} on your side, for this raid`, hired: 'A watch is hired',
  poor: (cost: number, has: number): string => `Costs ${cost} crowns and you have ${has}`, late: 'It is over', none: 'There is no raid on its way.',
  // How it went.
  won: ['They came over the hill, saw who was waiting, and remembered that they had left something on the stove.', 'It lasted as long as it takes to boil an egg. They were gone before it was done.', 'They got as far as the ducks. Nobody had warned them about the ducks.'] as readonly string[],
  wonBy: (who: string): string => `${who} was in front.`, hush: (house: string, crowns: number): string => `One of them dropped a very nice glove, with ${house}\u2019s crest on it. ${house} have sent ${crowns} crowns, and hope that nobody will mention gloves.`,
  lost: (who: string | null): string => (who ? `${who} held the gate for as long as there was a gate.` : 'There was nobody there but a scarecrow. It did its best.'),
  hurt: (who: string): string => `${who} was hit with the gate.`, hid: 'They searched for an hour, and went off with a wheelbarrow and somebody\u2019s good trousers.',
  news: { won: (plot: string): string => `Raiders came for ${plot}, and left without it.`, lost: (plot: string): string => `Raiders got to ${plot}.`, hid: 'Raiders came, and found an empty yard and a wheelbarrow.', paid: 'Raiders were paid to go somewhere else.' },
  purse: { dropped: 'dropped by raiders', name: 'seeing off raiders', shame: 'raiders on your land', left: 'left lying about for raiders', watch: 'a hired watch', paid: 'paid to raiders', mends: (plot: string): string => `putting ${plot} right` },
  // Afterwards.
  excused: (n: number): string => `${n === 1 ? 'One family is' : `${n} families are`} excused until the damage is put right.`,
  mend: (crowns: number): string => `Help them put it right, ${crowns} crowns`, mendNote: 'They pay their dues again, and think a lot more of you',
  mended: (plot: string): string => `Half your household is on ${plot} with a hammer. One of them is hitting nails.`, noCrop: 'It won\u2019t bring the crop back this year.',
  ruined: (what: string): string => `${what} by raiders. No dues from here until it is put right, or the season ends.`, wasMended: 'Raiders were here. It has been put right.', cropGone: 'No harvest from here this year.',
  sacks: (n: number): string => `You lose ${n1(n, 'sack')} of grain.`,
} as const;

export const UNREST_WORDS = {
  title: 'How it is going down', steps: ['Quiet', 'Muttering', 'Meetings in the barn', 'Pitchforks'] as readonly string[],
  about: [
    'Nobody is any crosser than usual.', 'People stop talking when you walk past. Then they start again, louder.',
    'There are meetings in the barn. They say it is choir practice. Nobody in there can sing.', 'Somebody is sharpening pitchforks. Hay doesn\u2019t need them sharp.',
  ] as readonly string[],
  /** As each step begins, in the week\u2019s news. */
  began: ['', 'There is muttering on your land. More than half the families are unhappy.', 'There are meetings in the barn at night, and you aren\u2019t invited.', 'Every pitchfork on your land has been sharpened. Somebody will be coming to see you.'] as readonly string[],
  better: 'Fewer people stop talking when you walk past.',
  count: (sore: number, of: number): string => `${sore} of ${of} families are Grumbling or worse.`,
  next: (weeks: number, step: string): string => `${n1(weeks, 'more week')} like this and it is: ${step.toLowerCase()}.`,
  cure: 'It goes down again once fewer than half of them are unhappy. Lower dues, a full barn in winter and a yes at court all help.',
  barrel: (crowns: number): string => `Stand them a barrel, ${crowns} crowns`, barrelNote: 'Every unhappy family thinks a little better of you', barrelSoon: (weeks: number): string => `They are still getting over the last one, for ${n1(weeks, 'week')}`, barrelNone: 'Nobody needs one',
  barrelThen: 'You say sorry, and then you say it again after the barrel, when it goes down better.', barrelFor: 'a barrel and an apology',
  told: (weeks: number): string => (weeks > 0 ? `They have told you they will come up to the keep in ${n1(weeks, 'week')}. If fewer of them are unhappy by then, they won\u2019t.` : 'They are at the gate today.'),
  notice: (weeks: number): string => (weeks > 0 ? `Your people march in ${n1(weeks, 'week')}` : 'Your people are at the gate'),
  off: 'Nobody marched. The pitchforks are back in the hay, and slightly embarrassed.',
  // At court.
  says: (family: string, sore: number, of: number, weeks: number): string => `I speak for ${sore} families of ${of}. We\u2019re tired of it. Put it right, or in ${n1(weeks, 'week')} we all come up here, with the forks. We\u2019ve voted. ${family} counted.`,
  lower: 'You\u2019re right. Light dues, from today.', lowerMore: 'Light dues for every family, and nobody marches', lowerThen: 'There is a silence. They had prepared for a no. Somebody has to put a very long speech away.',
  purse: 'Take this, and share it out.', purseMore: 'Shared between every unhappy family, and nobody marches', purseThen: 'It is counted, shared out, and counted again. One coin is left over. They are still discussing it.',
  go: 'Go home.', goMore: (weeks: number): string => `They march in ${n1(weeks, 'week')}, unless they feel better by then`, goThen: 'They go home. They walk in step, which is new.',
  never: (weeks: number): string => `They will take it as a no, and march in ${n1(weeks, 'week')}.`, neverThen: (family: string, weeks: number): string => `${family} waited all day to tell you something, and then left a note. It says: ${n1(weeks, 'week')}. There is a drawing of a fork.`,
  // On the day.
  gate: 'At the gate', pitch: (sore: number): string => `${n1(sore, 'family', 'families')} and every pitchfork you own. Somebody has made a banner. It says ENOUGH, and underneath, in smaller letters, PLEASE.`,
  choose: 'What do you do?', who: 'Who goes out to them?', whoFor: 'It takes piety. They have to be believed.', chance: (chance: string): string => `A ${chance} chance of being listened to`, nobodyHome: 'Nobody is at home to send',
  giveIn: { label: 'Give them what they want', does: (crowns: number, renown: number): string => `Light dues from today, for the rest of the season, and ${crowns} crowns between them. You lose ${renown} renown. Everybody remembers that you listened.` },
  talk: { label: 'Send somebody out to talk', good: (renown: number): string => `They go home, and think better of you. ${renown} renown.`, bad: (sacks: number, renown: number): string => `${sacks ? `They help themselves to ${n1(sacks, 'sack')} from the barn` : 'They find the barn empty, and mention it to everybody'}, and you lose ${renown} renown.` },
  shut: { label: 'Keep the gates shut', does: (weeks: number, renown: number): string => `They stand there all day, and go home. Nobody pays any dues for ${n1(weeks, 'week')}, you lose ${renown} renown, and every family thinks much worse of you.` },
  then: {
    giveIn: 'You read the list out loud, and say yes to all of it, including the part about the goose. By dusk they are singing. By midnight you wish you had said no to the singing.',
    talkGood: '{who} sits down on the bridge and listens for four hours. Nobody has ever done that before. They go home a bit dazed.', talkBad: '{who} gets as far as \u201cNow then\u201d. It turns out the barn door was never very strong.',
    shut: 'They stand in front of the gate until it gets dark. Then somebody pushes a turnip under it, slowly, as a message.', nobody: 'Nobody came out. In the end they opened the barn, took what they thought was fair, and left a receipt.',
  } as Readonly<Record<'giveIn' | 'talkGood' | 'talkBad' | 'shut' | 'nobody', string>>,
  news: { giveIn: 'Your people came to the gate, and you gave them what they wanted.', talkGood: 'Your people came to the gate, and {who} talked them home.', talkBad: 'Your people came to the gate, and went home by way of the barn.', shut: 'Your people came to the gate, and you kept it shut.', nobody: 'Your people came to the gate, and nobody came out.' } as Readonly<Record<'giveIn' | 'talkGood' | 'talkBad' | 'shut' | 'nobody', string>>,
  purseLine: 'shared out at the gate', shame: 'an uprising', name: 'talking them home', strike: (weeks: number): string => `Nobody is paying dues for ${n1(weeks, 'more week')}.`,
  no: { none: 'There is nobody at the gate.', who: 'Choose who goes', picks: 'Choose one first' }, doIt: 'Decide',
} as const;
export type Ending = keyof typeof UNREST_WORDS.then;
export const endingOf = (how: ChoiceId | 'nobody', good: boolean): Ending => (how === 'talk' ? (good ? 'talkGood' : 'talkBad') : how);
