// src/knights/rivals/tuning.ts — every number in the feuds, and what moving it does.
export const RIVALS_TUNING = {
  /** Bad blood from each joust. Being beaten stings more than winning, and landing in the mud stings most. */
  heat: { won: 1, lost: 2, fell: 1 },
  /** And from a chariot race, whoever did it to whom. One is never enough to start a feud with a stranger. Two are. */
  cart: { thrown: 2, wrecked: 3 },
  /** The heat that each feud level starts at. Lower makes feuds quicker to start. */
  levels: [0, 4, 9, 15] as const,
  /** Heat never goes above this, so even an old feud can cool down. */
  most: 20,
  /** The share of the heat that lasts into a new season. */
  keeps: 0.5,
  /** Extra renown for settling a feud, by the level it had reached. A Matter of Honour pays 14 on its own, and a grudge on the tour counts as level 1 at least. */
  settling: [0, 4, 8, 14] as const,
  /** On the tour: beaten by this many points is badly, how many can begin in a season, and how many stages there are to meet at before it is forgotten. */
  grudge: { points: 5, season: 3, stages: 2 },
  /** Who the Masked Stranger is: the chance of the baker, then of an old knight of yours if you have any. Otherwise it is a rival. */
  stranger: { baker: 0.1, old: 0.35 },
  /** Jousts against a house, all three of its riders together, before you hear a rumour of how they ride, and before you are told plainly. */
  learn: { rumour: 2, habit: 6 },
  /** How often a rival with a hat dares yours to ride for it, by feud level. Higher puts more hats on the wrong heads. */
  dares: [0, 0.35, 0.6, 0.85] as const,
  /** Weeks a rival stays bandaged after you knock them off. A big tourney comes every 4. */
  bruisedFor: 4,
  /** Somebody who used to be yours. */
  former: {
    /** How many of your last calls they go by, and how few aren't enough to tell anybody anything. */
    calls: 30, fewest: 9,
    /** How much likelier they are to make the call that beats your favourite, if you have one. Higher punishes a habit harder. */
    lean: 6,
    /** How much more often their tell is true, against you. */
    tells: 0.12,
    /** Renown for beating somebody who walked out on you, once. */
    renown: 8,
    /** They left on good terms if they were this loyal on the day. */
    fond: 60,
    /** They may ask to come home from this age, or in their last season, once they have been gone this many weeks, for this share of what they would ask anybody else. */
    back: { age: 35, weeks: 12, wage: 0.75 },
  },
  /** The feud level at which a rival who isn't ahead stops being nervous of you and is furious instead. */
  furiousFrom: 2,
} as const;
