// src/knights/stages/onward.ts — the words for going straight on from one stage to the next, and for the week in tents between them.
export const ONWARD_WORDS = {
  title: 'A week in tents',
  no: { none: 'There is nowhere to go straight on to', home: 'They aren’t here to go on', nobody: 'Choose somebody to go on', free: 'They can’t come now', nothing: 'There is nothing like that here', full: (n: number) => (n === 1 ? 'Only one of them can go' : `No more than ${n} on this one`) },
  supper: 'Supper in tents', jobs: 'Odd jobs for the locals', practised: 'Practising behind the tents', never: 'home again',
  empty: (weeks: number, families: boolean) => `Nobody has been at home for ${weeks} weeks. The hens are running the kitchen, and there was a vote.${families ? ' Every family on your land thinks a little less of you.' : ''}`,
  /** On the page once a stage is over. */
  ask: 'Home, or straight on?', askPitch: (place: string) => `${place} is in two weeks. You could go straight there, and put the tents up by the wall.`,
  look: 'Straight on?', change: 'Change who goes on', going: (who: string, place: string) => `Going straight on to ${place}: ${who}.`,
  /** Choosing who. */
  who: (place: string) => `Straight on to ${place}?`, tap: 'Tap whoever is going on. Everybody else goes home, and can still ride over for the stage.', all: 'Everybody goes home', go: 'Go straight on',
  on: 'Goes on', off: 'Goes home', count: (on: number, off: number) => `${on} ${on === 1 ? 'goes' : 'go'} on, ${off} ${off === 1 ? 'goes' : 'go'} home.`,
  card: { rest: 'Rest', road: 'The road', meets: 'On the way', wagon: 'The wagon', supper: 'Money', land: 'The land', waits: 'At home', hurt: 'Hurt' },
  sums: {
    rest: (home: number, tents: number, soup: number, older: { than: number; rest: number }) =>
      `A week takes ${tents} off their tiredness in a tent, ${home + soup} at home${soup ? ` including ${soup} for soup` : ''}. Over ${older.than}, they get ${home - older.rest} less in either place. Practice is the same unless they go on a quest or watch somebody.`,
    road: (far: string) => `${far} from home, and you are spared it: you will be there already.`,
    meets: 'You meet whatever is on the road at the start of next week, and have the rest of it to get over it.',
    wagon: (what: string) => `What you have is what you have: ${what}.`, empty: 'There is nothing left on it.', cannot: (what: string) => `Nobody could enter ${what}.`,
    supper: (n: number, jobs: number) => `Supper costs ${n} crowns. The locals pay ${jobs} for odd jobs, less for each of you with something better to do. Nobody in a tent earns anything in your own village.`, supperEach: (n: number, jobs: number) => `Supper costs ${n} crowns a head. The locals pay ${jobs} for odd jobs.`,
    raid: 'Raiders are coming while you would be away, and only whoever is at home can see them off.', nobody: 'Nobody will be at home at all.', twice: 'There will be something else to mind the week after.',
    waits: 'Hiring and the rooms wait until you are back, and so does whoever is looking for work. Whoever comes to court is told you are away, and only finds you on their last day.',
    healer: 'Your healer sees that they mend as fast as at home.', slower: 'With no healer on the wagon, anybody hurt takes a week longer.',
  },
  legs: (home: string, tents: string) => `At the stage: ${tents} from a tent, ${home} from home`, same: (word: string) => `At the stage: ${word} either way`,
  /** The week itself. */
  by: (place: string) => `You are in tents by the wall. ${place} is next week, and you are already there.`, whatNow: 'What does everybody do?', next: (what: string) => `Next week: ${what}.`,
  onWagon: (what: string) => `On the wagon: ${what}.`, eats: (n: number, jobs: number) => `Supper this week is ${n} crowns${jobs ? `, and odd jobs for the locals bring in ${jobs}` : ''}.`, minds: (who: string) => `${who} is seeing to it.`, nobodyMinds: 'Nobody is at home to see to it.',
  doing: {
    how: 'Tap something to do, and then whoever does it. Everybody else rests, and does odd jobs. Nothing happens until the week ends.', drill: 'They learn much faster, and get more tired instead of less.',
    one: 'One knight can go.', upTo: (n: number) => `Up to ${n} can go.`, takes: (stats: string) => `It takes ${stats}.`, who: (names: string) => `${names} will.`,
    chance: (names: string, chance: string) => `${names}: a ${chance} chance.`, good: (pays: string, host: string) => `If it goes well: ${pays}, and ${host} will like you more.`,
    bad: (weeks: number, host: string) => `If not: hurt, missing the stage${weeks > 1 ? ` and ${weeks - 1 === 1 ? 'the week' : `${weeks - 1} weeks`} after it` : ''}, and ${host} will like you less.`,
    watch: (event: string) => `Watch them get ready: ${event}`, rider: (name: string) => `You will know what ${name} wears and does, for certain.`, side: (host: string) => `You will know how ${host}’s side lines up.`, watchCosts: 'It takes one knight all week, with no rest. One time in ten they are seen, and one thing is put on for their benefit.',
    fit: { ideal: (why: string) => `Ideal. ${why}`, good: (why: string) => `Good. ${why}`, fair: (why: string) => `Fair. ${why}`, poor: (why: string) => `Poor. ${why}` }, saw: (who: string) => `${who} watched all week`,
  },
  resting: 'Resting, and odd jobs', drill: 'Training hard', bed: 'In bed', minding: 'At home',
  /** Sending home for somebody, on the morning of the stage. */
  more: { ask: 'Send home for more', title: 'Who comes to meet you?', pitch: (road: string) => `Anybody at home can still ride over before the first event. ${road} Whoever stays minds the land.`, go: 'Send for them', nobody: 'Choose who comes', comes: 'Comes', stays: 'Stays', there: (word: string) => `${word} when they get there` },
  /** What is locked while they are away. */
  shut: { short: 'You are away', why: (what: string) => `${what}: it waits until you are home.` },
  /** On the road there. */
  arrive: 'Put the tents up',
  /** What the road says about a stage, for whoever won’t be at it until next week. */
  early: { 'You miss the first event.': 'You lose a day, and everybody is a little more tired.', 'misses this stage and the week after it': 'misses this week and the stage', 'misses this stage and 2 weeks after it': 'misses this week, the stage and the week after it', 'You go straight on to the stage.': 'You go straight on to the field.' },
} as const;
