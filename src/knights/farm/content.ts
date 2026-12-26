import type { Produce } from './types';

export const FOOD = {
  apples: { name:'Apples', food:'Apple tart', stored:'Dried apples', note:'Plant an orchard for next year. Later, pick apples for a tart, dried fruit or the pork pie stall.' },
  pigs: { name:'Pigs', food:'Pork pies', stored:'Salt pork', note:'Keep a piglet, store pork for winter or pair the pork with apples to supply one knockout joust.' },
  hay: { name:'Meadow hay', food:'Winter hay', stored:'Hayloft', note:'Feed a calf or lamb without giving up the harvest, or rest a tired horse. No food for people.' },
  sheep: { name:'Sheep', food:'First fleece', stored:'Salt mutton', note:'Fit a foal with a wool pad, keep a lamb or store mutton. The Sallows’ wool wagon carries on.' },
  wheat: { name:'Wheat', food:'Ford loaves', stored:'Flour', note:'Mill loaves for a letter from the road, or sell the batch to the horse dealer.' },
  barley: { name:'Barley', food:'Yard porridge', stored:'Pearl barley', note:'Put a knight’s next two ordinary lessons towards Melee.' },
  oats: { name:'Oats', food:'Oatcakes', stored:'Oatmeal', note:'Supply a horse between jousts or save the oats for a foal’s first saddle.' },
  turnips: { name:'Turnips', food:'Nan’s great pie', stored:'Cellared roots', note:'Choose who gets the Hobbs’ one pie after duties.' },
  peas: { name:'Peas & beans', food:'Pease pudding', stored:'Dried peas', note:'Give a returning knight a meal at the mess to help with fatigue.' },
  ducks: { name:'Ducks', food:'Bet’s egg pie', stored:'Pickled eggs', note:'Bring a favourite to the feast, or keep a duckling for next year.' },
  cattle: { name:'Dairy cattle', food:'Road cheese', stored:'Hard cheese', note:'Send cheese to a search party, or keep a calf for next year.' },
  hens: { name:'Hens', food:'Egg pie', stored:'Salted eggs', note:'Bring a favourite to the feast, or hatch a clutch for next year.' },
  bees: { name:'Beehives', food:'Honey cakes', stored:'Honey pots', note:'Sweeten a guest’s feast, or keep a new colony for next year.' },
} satisfies Record<Produce, { name: string; food: string; stored: string; note: string }>;
