// src/knights/neighbours/heirs.ts — who takes a house over when it falls (src/knights/falls/): one for each of the seven who start, in the
// same order. They have the same seat, colours and riding habit, and everything else is new: their name, the house's, and their letters.
import type { NeighbourId } from './content';
import type { Letter } from './types';

export const HEIRS = {
  crust: { of: 'soup', name: 'Sir Percival Crumb', house: 'Crumb Hall', opinion: 'Bread was here before soup, and will be here after it.' },
  stile: { of: 'hedge', name: 'Dame Agatha Stile', house: 'Stile End', opinion: 'A hedge is only a gate that gave up.' },
  goats: { of: 'cows', name: 'Lord Osric Tether', house: 'Tether Crag', opinion: 'Goats. He will not be taking questions.' },
  dawn: { of: 'noon', name: 'Lady Hesper Larke', house: 'Cockcrow', opinion: 'Everybody should be up by four, and she will come round to check.' },
  dice: { of: 'bills', name: 'Lord Jocelyn Punt', house: 'Punt Manor', opinion: 'Money is only interesting while it is in the air.' },
  rock: { of: 'moon', name: 'Dame Sybil Plumb', house: 'Plumb Keep', opinion: 'The moon is a rock. So are most things, if you look at them properly.' },
  lovely: { of: 'blunt', name: 'Lord Ambrose Fawning', house: 'Fawning Court', opinion: 'Everything is lovely, and he won\'t hear otherwise.' },
} as const satisfies Record<string, { of: NeighbourId; name: string; house: string; opinion: string }>;
export type HeirId = keyof typeof HEIRS;
export const HEIR_IDS = Object.keys(HEIRS) as HeirId[];

export const HEIR_LETTERS = {
  // ── Sir Percival Crumb, who believes in bread ────────────────────────────
  'crust-quiet': { from: 'crust', on: 'quiet',
    text: 'I have the house now. My aunt left forty barrels of soup and a note saying "you\'ll see". I am a baker by nature. I enclose a loaf. Is it a good loaf? Take your time. It has.',
    answers: [
      { say: 'It\'s the best loaf in the valley.', then: 'He read it aloud to the dough, for morale.', feeling: 2 },
      { say: 'It would be nice with some soup.', then: 'The reply is one crumb, in an envelope.', feeling: -1 },
      { say: 'It has broken a window.', then: 'He says that means the crust is right.', feeling: 1 },
    ] },
  'crust-gloat': { from: 'crust', on: 'gloat',
    text: '{rider} beat {knight}, on two rolls and a bun. I have been asked what my riders eat. I have been asked nothing else since I got here, and I have never been happier.',
    answers: [
      { say: 'What sort of bun?', then: 'Nine pages on the bun. There is a drawing.', feeling: 2 },
      { say: 'Well ridden, {rider}.', then: 'He has named a small roll after the occasion.', feeling: 1 },
      { say: '{knight} had soup.', then: 'He wrote back "I know", and underlined it.', feeling: -1 },
    ] },
  'crust-sulk': { from: 'crust', on: 'sulk',
    text: 'Your {knight} beat {rider} while I was minding the oven, so I saw none of it and the rolls burned as well. I would like an apology for one of the two.',
    answers: [
      { say: 'We\'re sorry about the rolls.', then: 'He says that was the one he meant.', feeling: 2 },
      { say: 'We\'re sorry about {rider}.', then: 'He says {rider} will get over it. The rolls can\'t.', feeling: 0 },
      { say: 'We aren\'t sorry about anything.', then: 'He has sent you the rolls.', feeling: -1 },
    ] },
  // ── Dame Agatha Stile, who believes in gates ─────────────────────────────
  'stile-quiet': { from: 'stile', on: 'quiet',
    text: 'I have taken on the house and eleven miles of hedge. I am putting a gate in all of it. People ought to be able to get at each other. Would you like one? You may have it wherever you quarrel most.',
    answers: [
      { say: 'Yes please, and leave it open.', then: 'A gate has come, and a goose has come through it.', feeling: 2 },
      { say: 'We quarrel most in the kitchen.', then: 'She is measuring the kitchen.', feeling: 1 },
      { say: 'We like it shut.', then: 'She says so did the last one, and look where he is.', feeling: -1 },
    ] },
  'stile-gloat': { from: 'stile', on: 'gloat',
    text: '{rider} went straight through {knight}, as one goes through a gate. I don\'t say it to be unkind. It is the nicest thing I know how to say about anybody.',
    answers: [
      { say: 'Then {knight} is honoured.', then: 'She has asked what sort of latch {knight} would like.', feeling: 2 },
      { say: '{knight} will be bolted next time.', then: 'She likes a bolt. She likes most ironwork.', feeling: 1 },
      { say: '{knight} isn\'t a gate.', then: 'She says everybody is, on the right day.', feeling: -1 },
    ] },
  'stile-sulk': { from: 'stile', on: 'sulk',
    text: 'Your {knight} has beaten my {rider}, who is in the yard, facing a wall. I have offered to put a gate in the wall. It didn\'t help. What do you do with yours?',
    answers: [
      { say: 'A biscuit, and nobody mentions it.', then: 'It worked. She has written it on the gatepost.', feeling: 2 },
      { say: 'We leave them. They come round.', then: '{rider} came round. It took until Thursday.', feeling: 1 },
      { say: 'Ours don\'t lose.', then: 'She has shut one gate. It is the one facing you.', feeling: -2 },
    ] },
  // ── Lord Osric Tether, who believes in goats ─────────────────────────────
  'goats-quiet': { from: 'goats', on: 'quiet',
    text: 'The cows have gone. There are goats. One of them has eaten the deeds to the house, so I can\'t prove that I live here. If anybody asks you, please say that I do.',
    answers: [
      { say: 'He lives there. We\'ve seen him.', then: 'He has framed it, very high up.', feeling: 2 },
      { say: 'Surely the goat lives there now.', then: 'He has taken advice, and you may be right.', feeling: 1 },
      { say: 'Bring back the cows.', then: 'A goat has eaten your letter. He says it agreed with him, and not with you.', feeling: -1 },
    ] },
  'goats-gloat': { from: 'goats', on: 'gloat',
    text: '{rider} beat your {knight}. We train with goats here. They come at you from the side, and they enjoy it. I could lend you one. You would have to want it.',
    answers: [
      { say: 'Lend us the goat.', then: 'It came, ate a saddle and went home by itself.', feeling: 2 },
      { say: 'We have a goose.', then: 'He went pale. He says that isn\'t allowed.', feeling: 1 },
      { say: 'Goats aren\'t training.', then: 'He read that to the goats. They have your address.', feeling: -1 },
    ] },
  'goats-sulk': { from: 'goats', on: 'sulk',
    text: 'Your {knight} beat {rider}. I told the goats myself. They took it well, then ate {rider}\'s hat. Kindly tell me the hat had nothing to do with it.',
    answers: [
      { say: 'It was a terrible hat.', then: 'He has thanked the goats.', feeling: 1 },
      { say: '{rider} rode well, in any hat.', then: 'He is having that sewn onto the next one.', feeling: 2 },
      { say: 'It was the rider.', then: 'He covered the goats\' ears first, and then he said it.', feeling: -1 },
    ] },
  // ── Lady Hesper Larke, who believes in mornings ──────────────────────────
  'dawn-quiet': { from: 'dawn', on: 'quiet',
    text: 'It is ten past four and I have done everything. The last lord left me a house with no working clocks and nine beds. I passed yours on my walk and there was not one light on. Is everybody well?',
    answers: [
      { say: 'We were all up, in the dark.', then: 'She is impressed. She is coming at three tomorrow.', feeling: 2 },
      { say: 'We were asleep, as is usual.', then: 'She has sent a cockerel, with instructions.', feeling: 0 },
      { say: 'Walk somewhere else.', then: 'She does, now. She hums as she passes.', feeling: -1 },
    ] },
  'dawn-gloat': { from: 'dawn', on: 'gloat',
    text: '{rider} beat {knight}, and had been awake for nine hours first. I make no comment. I only ask what time {knight} got up, and I would like it to the minute.',
    answers: [
      { say: 'Twenty to eight.', then: 'She has written back "Well, then."', feeling: 1 },
      { say: 'At four. It didn\'t help.', then: 'She is going through her notes, very upset.', feeling: -1 },
      { say: 'We\'ll have {knight} up at five.', then: 'She has cried a little, at dawn, facing east.', feeling: 2 },
    ] },
  'dawn-sulk': { from: 'dawn', on: 'sulk',
    text: 'Your {knight} beat {rider} in the afternoon. In the morning it would have been very different. I propose that everything is moved to half past five. Will you sign?',
    answers: [
      { say: 'We\'ll sign it.', then: 'So far it is you, her and the cockerel.', feeling: 2 },
      { say: 'Make it half past ten.', then: 'She has asked what people do until then.', feeling: 0 },
      { say: '{knight} would win at midnight.', then: 'She doesn\'t know what that is.', feeling: -1 },
    ] },
  // ── Lord Jocelyn Punt, who believes in luck ──────────────────────────────
  'dice-quiet': { from: 'dice', on: 'quiet',
    text: 'I won the house. I shan\'t say how, but it was double six. The last lady kept every receipt since the flood and I have bet the lot on a snail. He looks keen. Could you spare him some lettuce?',
    answers: [
      { say: 'Five crowns, for lettuce.', then: 'The snail ate it all and came in second, out of one. Nobody can explain it.', feeling: 2, crowns: -5 },
      { say: 'How keen?', then: 'He has written about the snail\'s eyes for two pages.', feeling: 1 },
      { say: 'We don\'t bet.', then: 'He says you do. You get up, don\'t you?', feeling: -1 },
    ] },
  'dice-gloat': { from: 'dice', on: 'gloat',
    text: '{rider} beat {knight}! I had bet against {rider}, so it has cost me a barn. I have never been so proud, or so cold. Tell {knight} it was very nearly worth it.',
    answers: [
      { say: 'Have some hay. You\'ll need it.', then: 'He has bet the hay.', feeling: 1 },
      { say: 'You must be very cold.', then: 'He laughed until the barn\'s new owner asked him to leave.', feeling: 2 },
      { say: 'It serves you right.', then: 'He says that is what the barn\'s new owner said.', feeling: -1 },
    ] },
  'dice-sulk': { from: 'dice', on: 'sulk',
    text: 'Your {knight} beat my {rider} at nine to one. Nine! I am not cross that you won. I am cross that nobody told me. Next time, a wink would do.',
    answers: [
      { say: 'Here is a wink.', then: 'He has put everything on it.', feeling: 2 },
      { say: 'We never saw it coming either.', then: 'He says that is what makes it beautiful.', feeling: 1 },
      { say: 'That would be cheating.', then: 'He has looked the word up, and doesn\'t care for it.', feeling: -1 },
    ] },
  // ── Dame Sybil Plumb, who believes in measuring ──────────────────────────
  'rock-quiet': { from: 'rock', on: 'quiet',
    text: 'The last lord had the windows painted black against the moon. I have scraped one and looked. It is a rock. I have written it on the door, to settle things. Do you have anything over there you would like looked at?',
    answers: [
      { say: 'Our goose. What is it?', then: 'She came, looked, and has asked for more time.', feeling: 2 },
      { say: 'Everything here is what it seems.', then: 'She says it never is, and she is coming with a ruler.', feeling: 1 },
      { say: 'We rather liked the moon.', then: 'You may go on liking it, she says. It won\'t mind. It is a rock.', feeling: -1 },
    ] },
  'rock-gloat': { from: 'rock', on: 'gloat',
    text: '{rider} struck {knight} two inches left of the middle, and {knight} fell four feet and one inch. There is no more to say about it. I have drawn a plan, in case there is.',
    answers: [
      { say: 'We make it four feet exactly.', then: 'She measured it again. She thanks you. She is shaken.', feeling: 2 },
      { say: 'It felt like more.', then: 'Feelings are in the other column, she says. There is no other column.', feeling: 0 },
      { say: 'It was the moon.', then: 'The plan came back with a rock on it. It is a real rock.', feeling: -1 },
    ] },
  'rock-sulk': { from: 'rock', on: 'sulk',
    text: 'Your {knight} has beaten my {rider}, who had the better horse, the longer arm and the wind. I have checked it three times. Please tell me what I have left out.',
    answers: [
      { say: '{knight} wanted it more.', then: 'She has asked for that in pounds and ounces.', feeling: 1 },
      { say: 'The ground slopes there.', then: 'It does! She hasn\'t slept so well in weeks.', feeling: 2 },
      { say: 'You left out that we\'re better.', then: 'She has added it, in pencil.', feeling: -1 },
    ] },
  // ── Lord Ambrose Fawning, who believes it is lovely ──────────────────────
  'lovely-quiet': { from: 'lovely', on: 'quiet',
    text: 'What a lovely house I have been given! What a lovely hole in the roof! And you are over there, being lovely too. I said to the cook, how lovely. She has left. Do write, and say something nice.',
    answers: [
      { say: 'What a lovely letter.', then: 'He had to sit down. There are no chairs. The floor was lovely.', feeling: 2 },
      { say: 'Mend the roof.', then: 'He heard "I love the roof", and has thanked you.', feeling: 1 },
      { say: 'Is everything all right?', then: 'There was a long pause. Then: "Lovely."', feeling: 0 },
    ] },
  'lovely-gloat': { from: 'lovely', on: 'gloat',
    text: '{rider} beat {knight}, and may I say how beautifully {knight} fell? People gasped. I gasped. If I am ever knocked off a horse I hope I look half as nice about it.',
    answers: [
      { say: 'Thank you. It took practice.', then: 'He has asked for lessons.', feeling: 2 },
      { say: 'Thank you, we think.', then: 'He says you are welcome, he thinks.', feeling: 1 },
      { say: 'Say what you mean.', then: 'He went the colour of milk. He meant it.', feeling: -2 },
    ] },
  'lovely-sulk': { from: 'lovely', on: 'sulk',
    text: 'Your {knight} beat my {rider}, and I couldn\'t be more pleased! I have told everybody how pleased I am. I told the wall. My jaw hurts. Well done, well done, well done.',
    answers: [
      { say: 'You\'re allowed to be cross.', then: 'He went into the garden and shouted "BOTHER". He feels wonderful.', feeling: 2 },
      { say: 'How kind of you.', then: 'He is still smiling. The cook\'s mother is worried.', feeling: 0 },
      { say: 'You\'re cross.', then: 'He has never been so lovely to anybody in his life.', feeling: -1 },
    ] },
} as const satisfies Record<string, Letter>;
