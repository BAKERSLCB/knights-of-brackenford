// src/knights/pages/words.ts — everything said about pages and the coach. Drafts.

/** Where a child came from. It stays with them for life. */
export const CHILD_TALES = [
  'The baker\u2019s youngest. Has been up since four every day of their life, and thinks this is a rest.',
  'One of the miller\u2019s nine. Nobody at home has noticed yet.',
  'Used to mind the geese. Has the scars, and the footwork.',
  'Rang the chapel bell until the day it rang back.',
  'Carried water for the smith, and answered back in the same voice.',
  'Found asleep in your hay, holding a stick like a lance.',
  'Climbed the keep wall to ask for a place. The gate was open.',
  'The ferryman\u2019s child. Can swim, swear and tie eleven knots.',
  'Ran errands for the tavern, and knows what everybody owes.',
  'Has fought the scarecrow every evening since spring. It is about even.',
] as const;

/** What they say at court. {name} is theirs. 190 characters at most. */
export const CHILD_ASKS = [
  'I\u2019m {name}. I can carry things, and I don\u2019t cry much. I\u2019d like to be a knight. I know that it starts with the carrying.',
  'I\u2019ve watched every joust from the wall. I know what they all do wrong. I\u2019m {name}. When do I start?',
  'My name\u2019s {name}. I\u2019ve brought my own spoon. My mother says you can keep me if you feed me, and she wants the spoon back.',
  'I\u2019m {name}, please. I\u2019ve practised falling off the wall. I\u2019m good at it now. Can I fall off something with legs?',
] as const;

/** And a child off your own land, whom you have known for years. */
export const LOCAL_ASKS = [
  'It\u2019s me, {name}. From down the lane. I\u2019ve grown. I\u2019d like to be a knight, please, and I already know where everything is.',
  'You know me. I\u2019m {name}. I\u2019ve been hitting your scarecrow since I was small. He\u2019s given up. I\u2019d like to try somebody who hits back.',
  'I\u2019m {name}. You\u2019ve seen me on the wall. I\u2019ve asked at home, and they said to ask you, and then they went quiet and did my collar.',
] as const;

export const PAGE_WORDS = {
  teach: (teacher: string): string => `${teacher} will teach you.`,
  teachMore: (name: string, stat: string, habits: readonly string[]): string => `${name} gets a page\u2019s bed and learns ${stat}${habits.length ? `. Might pick up ${habits.join(' or ')}` : ''}`,
  teachThen: (name: string, teacher: string): string => `${teacher} looks ${name} up and down, which doesn\u2019t take long, and hands over a bucket. ${name} has never been so happy with a bucket.`,
  sweep: 'You can sweep up until somebody has time for you.',
  sweepMore: (name: string): string => `${name} gets a page\u2019s bed, and nobody to learn from yet`,
  sweepThen: (name: string): string => `${name} sweeps the whole yard, and then the road, and is on the way to the next village when somebody fetches them back.`,
  no: 'Not this year. Go home, and grow.',
  noMore: (name: string): string => `${name} goes home, and won\u2019t ask again`,
  noFarm: (name: string): string => `${name} goes home to work on the land, and won\u2019t ask again`,
  noThen: (name: string): string => `${name} says thank you, gets as far as the gate, and then runs.`,
  never: { home: (name: string): string => `${name} waited in the yard all week with a bundle, and then went home and picked up a hoe.`, warning: (name: string): string => `${name} will go home, and won\u2019t ask again.`, then: (name: string): string => `${name} waited in the yard all week with a bundle. On the last day, somebody\u2019s mother came for the bundle and the child.` },
  // In the week's news.
  rides: (name: string, by: string | null, trait: string | null): string => `${name} is sixteen, and rides for you now.${by ? ` ${by} taught them everything${trait ? `, ${trait} included` : ''}.` : ' Nobody taught them. It shows in places.'}`,
  ridesHome: (title: string, family: string, by: string | null): string => `${title} is sixteen, and rides for you now. ${family[0]!.toUpperCase()}${family.slice(1)} have come up to the wall to watch.${by ? ` ${by} taught them, and is looking at the sky.` : ''}`,
  noBed: (name: string): string => `${name} is old enough to ride, but every knight\u2019s bed is taken. They have moved their blanket nearer the door.`,
  lost: (name: string, teacher: string | null): string => `${name} has nobody to learn from${teacher ? `, now that ${teacher} has gone` : ''}.`,
  coach: (name: string): string => `${name} has retired, and is your coach now. They have a whistle.`,
  coachPay: (name: string): string => `Half pay for ${name}, your coach`,
  coachUnpaid: (name: string): string => `There was nothing left to pay ${name} with, so there is no coaching next week.`,
  coachGoes: (name: string): string => `${name} has hung up the whistle and gone home.`,
  lesson: (coach: string): string => `coached by ${coach}`,
  // Staying on as coach.
  asks: 'When I stop, I don\u2019t have to stop altogether. I could stand at the side and shout. Half pay would do, and I\u2019ve my own whistle.',
  stay: 'Stay, and shout at them.',
  stayMore: (name: string, pay: number, stat: string, old: string | null): string => `${name} will be your coach for ${pay} crowns a week, and teaches ${stat}${old ? `. ${old} goes home` : ''}`,
  stayThen: (name: string): string => `${name} blows the whistle once, to seal it. Three horses sit down.`,
  gold: 'Take this, and have a rest. You\u2019ve earned one.',
  goldThen: (name: string): string => `${name} takes it, and looks at the whistle for a while, and puts it in the same pocket.`,
  shush: 'We\u2019ve enough shouting.',
  shushThen: (name: string): string => `${name} says that they hadn\u2019t noticed any. They say it quite quietly.`,
  notNow: { warning: (name: string): string => `${name} won\u2019t ask twice.`, then: (name: string): string => `${name} has given the whistle to a child, and everybody is sorry about it.` },
  refuses: {
    stranger: 'They don\u2019t live here any more.', notRetiring: (name: string): string => `${name} isn\u2019t retiring`, sour: (name: string): string => `${name} isn\u2019t happy enough here to stay`,
    teaches: (page: string): string => `Already teaching ${page}`, noPage: 'They have already gone home.', cottage: (name: string): string => `${name} is having a cottage instead`,
  },
  // On the page.
  title: 'Pages and coach',
  empty: 'No pages yet. A child from the village comes to the morning court to ask, once or twice a season.',
  about: 'Pages can\u2019t ride until they are sixteen. Until then they learn from whoever you give them to, look up to them, and may pick up one of their traits, good or bad.',
  beds: (n: number, of: number): string => `${n} of ${of} pages\u2019 beds taken`,
  from: (season: number): string => `Can ride from the start of season ${season}.`,
  waits: 'Old enough to ride, and waiting for a knight\u2019s bed.',
  nobody: 'Nobody teaches them, so they learn slowly.',
  learnsFrom: (teacher: string, stat: string): string => `Learns ${stat} from ${teacher}`,
  taughtMost: (teacher: string, weeks: number): string => `Longest with ${teacher}: ${weeks === 1 ? '1 week' : `${weeks} weeks`}. That is whose habits they may pick up.`,
  choose: 'Choose a teacher', change: 'Change teacher', nobodyYet: 'Nobody', nobodyNote: 'They sweep, and learn slowly',
  home: 'Send them home', homeSure: 'Sure? They won\u2019t be back',
  sentHome: (name: string): string => `${name} has gone home, and has left the bucket very clean.`,
  noCoach: 'No coach. When one of your knights has said that this season is their last, they can stay as one: half pay, no bed, and extra lessons in what they were best at.',
  willStay: (name: string): string => `${name} stays as your coach when this season ends.`,
  coaches: (stat: string): string => `Teaches ${stat} for`,
  ask: (name: string): string => `Ask ${name} to stay`, askNote: (pay: number, stat: string, best: number, old: string | null): string => `${pay} crowns a week. Teaches ${stat}, up to ${best}${old ? `. ${old} goes home` : ''}`,
  lessonsFor: (name: string): string => `${name} gets the extra lessons this week.`, unpaid: 'Wasn\u2019t paid last week, so there is no coaching this week.', letGo: 'Let the coach go',
  most: (stat: string, best: number): string => `Can take anybody up to ${best} in ${stat}, and no further.`,
  nobodyToCoach: 'Nobody at home has anything left to learn from them this week.',
  whom: 'Who gets the extra lessons?', needsMost: 'Whoever needs it most',
  raisedHere: 'Raised here',
  raisedBy: (by: string | null, trait: string | null): string => (by ? `Taught by ${by}${trait ? `, and picked up ${trait}` : ''}` : 'Taught by nobody in particular'),
  fromLand: (family: string): string => `Grew up on your land, one of ${family}.`,
  gone: 'Rides somewhere else now, or not at all',
  // On a knight's own page.
  grewUp: (by: string | null, trait: string | null): string => `Was a page here. ${by ? `Taught by ${by}${trait ? `, and picked up ${trait} from them` : ''}.` : 'Nobody taught them.'}`,
  teaching: (page: string, age: number): string => `Teaching ${page}, who is ${age}.`,
  taught: (names: string): string => `Taught ${names}.`,
  notice: (name: string): string => `${name} has nobody to learn from`,
} as const;
