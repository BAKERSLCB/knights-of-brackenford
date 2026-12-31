export const VISITORS = {
  beast: {
    name: 'The Beastmaster', shop: 'Hounds & falcons',
    hello: '“Hear that growl? Don’t worry, it’s my stomach.”',
    return: (deal: string) => '“I remember ' + deal + '! What a fine trade.”',
    thanks: '“The foxes will be sorry to see us coming.”',
    wants: '“My last tracker found three pies and lost the trail.”',
    next: '“My birds need a good lookout. Too many foxes.”',
  },
  gear: {
    name: 'Kit Brass', shop: 'Trail supplies',
    hello: '“Knots tied by hand. I’ll pay you if one comes undone.”',
    return: (deal: string) => '“About that deal for ' + deal + '. Still smiling?”',
    thanks: '“A good deal. I’ll tie a knot to remember it.”',
    wants: '“I send bills by bird. It helps if the bird comes back.”',
    next: '“A hound that can sit through a fitting, please.”',
  },
  horse: {
    name: 'Aunt May', shop: 'Saddle horses',
    hello: '“I taught three dukes to ride. Two of them stayed on.”',
    return: (deal: string) => '“Ah, the house I traded ' + deal + ' with. Come in.”',
    thanks: '“Come back in spring. I’ll give you a race.”',
    wants: '“Show me a horse you raised. What did you teach it?”',
    next: '“I need a mount that takes a corner like a swallow.”',
  },
} as const;

export const TRADE = {
  over: 'That wagon has gone.', sold: 'Sold out', room: 'No room at home.',
  empty: 'No match at home. Only grown, rested animals can go.',
  declined: 'Request declined', done: 'Request filled',
} as const;
