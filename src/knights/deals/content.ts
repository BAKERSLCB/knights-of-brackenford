// src/knights/deals/content.ts — every word said over a deal. Anybody is "they", and jokes are dry. Tone: docs/hub/tone.md, in armour.
export const DEAL_WORDS = {
  /** On the list of things to do, before you go in. */
  tent: (yours: string | undefined, sale: number, listens: boolean): string => `${[yours ? `Somebody has a price for ${yours}.` : '', sale ? `${sale === 1 ? 'One rider is' : 'Two riders are'} for sale.` : '', listens ? 'One more isn’t, and might come anyway.' : ''].filter(Boolean).join(' ')} Looking is free. A deal takes the evening.`,
  selling: 'For one of yours', buying: 'For sale', tempting: 'Not for sale, but listening',
  pick: 'Choose who changes hands',
  sell: { label: (name: string) => `Sell ${name}`, offer: (house: string, crowns: number, name: string) => `${house} will give you ${crowns} crowns for ${name}.` },
  more: { label: 'Ask for a fifth more', what: (crowns: number, pays: string, rest: string, walks: string) => `${pays} of the time they pay ${crowns}. ${rest} of the time they pay what they said. ${walks} of the time they walk off, and that was your evening.` },
  buy: { label: (name: string) => `Buy ${name}`, from: (house: string, crowns: number) => `${house} wants ${crowns} crowns.` },
  tempt: { label: (name: string) => `Tempt ${name}`, what: (crowns: number, works: string, house: string) => `${works} of the time they come, for ${crowns} crowns. If not, it costs nothing. Either way ${house} will like you a lot less, and will never forget it.` },
  about: (order: string, age: number, rated: number, trait: string) => `${order}, ${age}. Rated ${rated}.${trait ? ` ${trait}.` : ''}`,
  terms: (wage: number, seasons: number) => `${wage} crowns a week, ${seasons === 1 ? 'until the season ends' : `for ${seasons} seasons`}.`,
  /** What they think of going, by how loyal they are. */
  thinks: { leaving: (n: string) => `${n} has packed already.`, restless: (n: string) => `${n} would go tonight.`, content: (n: string) => `${n} would sooner stay, but wouldn’t make a speech.`, loyal: (n: string) => `${n} doesn’t want to go.`, devoted: (n: string) => `${n} thinks you are joking.` },
  /** Why somebody else's rider would listen. */
  unhappy: { paid: 'Paid less than they are worth, and has done the sums', bench: 'Always packed, never picked' },
  stays: 'They ride for the new house from the next stage. Nobody changes sides overnight.', breaksWord: (name: string) => `You told ${name} you wouldn’t sell them. This breaks your word.`, breaksPlace: (names: string) => `Better than ${names}, whom you promised nobody would take their place. This breaks your word.`,
  no: { nobody: 'Nobody is buying, and nobody is for sale', gone: 'That one has gone', full: 'Every bed in the house is taken', poor: (crowns: number) => `That takes ${crowns} crowns`, owing: 'Nobody sells to a house that owes wages', today: 'They ride for you from the next stage' },
  /** On a button at the morning court. */
  court: {
    paid: (crowns: number) => `+${crowns} crowns`, pay: (crowns: number) => `\u2212${crowns} crowns`, leaves: (name: string) => `${name} leaves`, breaksWord: 'Breaks your word to them', breaksPlace: (names: string) => `Breaks your word to ${names}`,
    terms: (name: string, wage: number, seasons: number) => `${name} is ${wage} crowns a week, ${seasons === 1 ? 'until the season ends' : `for ${seasons} seasons`}`,
  },
  /** In the house's own diary. */
  diary: { sold: (name: string, house: string) => `Sold ${name} to ${house}`, bought: (title: string, house: string) => `${title} from ${house}`, news: (title: string, house: string) => `${title} has left ${house} and rides for you now.` },
  told: {
    sell: '{house} counted it out in the dark, twice. {name} shook everybody’s hand and took their own mug.', more: '{house} said it was robbery, and paid it. {name} was a little flattered.', less: '{house} laughed for some time, and paid what they had said. {name} went with them.', walked: '{house} said good night, very politely. {name} heard all of it.',
    buy: '{name} came across with one bag and a chair nobody asked about.', came: '{name} listened, looked back at their own fire once, and carried their bag across the field in the dark.', stayed: '{name} listened to all of it, and then told {house} all of it.',
  },
  did: { paid: (crowns: number) => `${crowns} crowns to you.`, cost: (crowns: number) => `It cost ${crowns} crowns.`, gone: (name: string, house: string) => `${name} rides for ${house} from the next stage.`, came: (name: string) => `${name} rides for you from the next stage.`, minds: (house: string) => `${house} will never forget it.`, nothing: 'Nobody changed hands.' },
} as const;
