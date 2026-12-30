// src/knights/deals/poaching.ts — every word said about a house that has been talking to one of yours in secret. Tone: docs/hub/tone.md, in armour.
export const POACH_WORDS = {
  /** What your captain, or somebody who looks up to them, comes to tell you. */
  says: [
    (name: string, house: string) => `I don\u2019t tell tales. ${name} has had three suppers with ${house} this week, and came home full every time. That\u2019s the whole tale.`,
    (name: string, house: string) => `Somebody from ${house} has been behind the stables with ${name}. They said it was about the horse. The horse was out.`,
    (name: string, house: string) => `${name} asked me how far it is to ${house}. I said why. ${name} said no reason, and wrote it down.`,
  ] as readonly ((name: string, house: string) => string)[],
  more: { say: (seasons: string) => `Offer more, to stay ${seasons}.`, terms: (wage: number, now: number) => `${wage} crowns a week, now ${now}`, then: (name: string, house: string) => `${name} signs before you have finished the sentence. ${house} is told by letter, and the letter is mostly a drawing of a gate.` },
  confront: {
    say: (name: string) => `Ask ${name} about it, in front of everybody.`, odds: (stops: string) => `${stops} it ends there. They may still want a better contract`,
    stopped: (name: string, house: string) => `${name} goes the colour of a beetroot, and sends ${house} their napkin back.`, stayed: (name: string) => `${name} says a knight may eat where they like. Then nobody says anything, and somebody drops a spoon.`,
  },
  sell: { say: (house: string) => `Sell them to ${house} now.`, then: (name: string, house: string) => `${house} pays up, and looks annoyed about it. They had been hoping for free. ${name} was already on the horse.` },
  pretend: { say: 'I didn\u2019t hear that.', more: (name: string) => `${name} goes when the season ends, unless they cheer up`, then: (teller: string) => `${teller} says they didn\u2019t say it. You both look at a wall for a while. It is a good wall.` },
  never: { warning: (name: string) => `${name} goes when the season ends, unless they cheer up.`, then: (teller: string) => `${teller} had something to tell you about supper, and has given up.` },
  /** Why there is no new contract, once you know. */
  no: (name: string, house: string) => `${house} has been talking to ${name}. Cheer them up first, or they go.`,
  /** In the week's news. */
  gone: (title: string, house: string) => `${title} has gone to ${house}, who had been feeding them for weeks`,
} as const;
