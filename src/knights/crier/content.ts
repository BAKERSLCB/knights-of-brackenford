// src/knights/crier/content.ts — every headline and small ad in the Brackenford Crier.
//
// Writing one: `head` is the headline and `under` is the line below it. The words in {braces} that each
// kind may use are listed in TOKENS. Say only what the kind promises: a `loss` might not have been a joust,
// and a `fall` might have hurt them (the Crier adds that itself). Any knight can be dropped in, so call
// them "they". Nobody dies at sport, on a quest or in a raid, only by being left under Barrow Hill (`lostBelow`),
// and that and a horse who dies (`horse`) are told plainly. Tone: docs/hub/tone.md, in armour.
import type { CompetitionId } from '../tourney';
import type { QuestKind } from '../quests';
import type { StoryKind } from './types';

/** How a trip down the hole under Barrow Hill ended, when it is worth printing: deeper than anybody had been, past the Black Door, or on somebody's shoulder. */
export type Delved = 'record' | 'below' | 'carried';
export interface CrierLine {
  head: string;
  under: string;
  /** Only for these competitions, these kinds of quest, these ways home from Barrow Hill, or somebody the skeletons brought up. They are used before the general ones. */
  on?: readonly (CompetitionId | QuestKind | Delved | 'broughtUp' | 'gooseHunt' | 'ladle')[];
}

const RIDER = ['name', 'event', 'house'], RIDERS = [...RIDER, 'rival'], QUEST = ['lead', 'quest', 'house'], NOTE = ['house', 'note'];
export const TOKENS: Readonly<Record<StoryKind, readonly string[]>> = {
  win: RIDER, runnerUp: RIDER, loss: RIDER, held: [...RIDER, 'count'], fall: RIDERS, unhorsing: RIDERS, ownSide: RIDERS, smash: RIDERS, crash: RIDERS, flattens: RIDERS, flattened: RIDERS, mauled: RIDER,
  houseWin: ['event', 'house'], houseLoss: ['event', 'house'], questWon: QUEST, questLost: QUEST,
  unpaid: ['house', 'owed'], horse: NOTE, fell: NOTE, feud: NOTE, feast: NOTE, scandal: NOTE, joined: NOTE, left: NOTE, retired: NOTE, retiring: ['name', 'house', 'note'], raise: ['name', 'house', 'note'], fit: ['name', 'house'],
  champions: ['house', 'points'], season: ['house', 'champion', 'points', 'place'], stageWon: ['house', 'place'], stage: ['house', 'best', 'place'], plumeWon: ['name', 'house', 'points'], plume: ['name', 'house', 'best', 'points'],
  knighted: ['name', 'house'], land: ['house', 'plot'], friends: NOTE, hand: ['name', 'treasure'], delved: ['house', 'name', 'floor'], leftBelow: ['name', 'house'], fetched: ['name', 'house'], lostBelow: ['name', 'house'], quiet: ['house'],
};

export const HEADLINES: Readonly<Record<StoryKind, Readonly<Record<string, CrierLine>>>> = {
  win: {
    ladle: { on: ['ladle'], head: '{name} serves up a win', under: 'A ladle at {event}. The queue for soup is still there.' },
    grand: { on: ['grand'], head: '{name} wins the Grand Tourney', under: 'Three goats renamed by teatime. More expected.' },
    grandAgain: { on: ['grand'], head: 'Best in the land, and from here', under: '{name} won the Grand Tourney. The Crier always said so, and has burnt the back issues.' },
    quarterday: { on: ['quarterday'], head: '{name} takes Quarter-Day cup', under: 'It holds four pints. This was checked at once.' },
    lists: { on: ['lists'], head: '{name} wins the joust', under: 'Eight champions went in. Seven came out with excuses.' },
    novices: { on: ['novices'], head: 'Beginner wins thing', under: '{name} lifted the Squeaky Boots Cup. Parents asked to come down off the rope.' },
    heavies: { on: ['heavies'], head: 'Large knight remains on horse', under: '{name} won the Immovable Cup. The horse has asked not to be named.' },
    pigfair: { on: ['pigfair'], head: '{name} triumphs in pig field', under: 'Winner praised from a distance.' },
    grudge: { on: ['grudge'], head: 'Hat defended', under: '{name} has settled the matter. The Crier has no further comment on the hat.' },
    stranger: { on: ['stranger'], head: '{name} beats Masked Stranger', under: 'In other news, the bakery opened late.' },
    goose: { on: ['goose'], head: 'Goose verdict reached', under: 'Justice was done by {name}, on a horse, in time for lunch. The goose declined to comment.' },
    cheese: { on: ['cheese'], head: '{name} wins enormous cheese', under: 'Doorway at {house} to be widened.' },
    garden: { on: ['garden'], head: '{name} wins, politely', under: 'Roses intact. Duke said to be "moved", then said to be asleep.' },
    bridge: { on: ['bridge'], head: 'Bridge held', under: 'All five challengers sent home by {name}. People who wished to cross the bridge are livid.' },
    ogre: { on: ['ogre'], head: 'Ogre returns to tidy bridge', under: '{name} saw off all six. The ogre has left a kind note and some of a sheep.' },
    pies: { on: ['pies'], head: 'Pies lose', under: '{name} ate the lot, and has asked for the word "pie" not to be used until Thursday.' },
    dragons: { on: ['dragons'], head: 'Dragon and {name} come first', under: 'The dragon steered. {name} did the screaming, which the judges thought was excellent.' },
    poetry: { on: ['poetry'], head: 'Poem finishes, crowd weeps', under: '{name} rhymed "sword" with "sword" and brought the tent down. The tent is being put back up.' },
    hats: { on: ['hats'], head: 'Hats fear {name}', under: 'Most of them are now on a fence with an arrow in. Owners may collect them after lunch.' },
    beasts: { on: ['beasts'], head: '{name} tidies pen', under: 'Best of eight. The handlers have asked for a week off, and for a different animal.' },
    foot: { on: ['foot'], head: '{name} still standing', under: 'Nobody else is. Seven knights are being looked at by a man with a bucket.' },
    plain: { head: '{name} wins {event}', under: 'Witnesses confirm it was on purpose.' },
    speech: { head: 'Victory for {name}', under: 'The speech after {event} went on longer than {event}.' },
    smug: { head: '{name} wins, mentions it', under: 'Anyone who missed {event} may have it described to them at any hour.' },
    pie: { head: 'Winner!', under: '{event} goes to {name}. The pie stall has named a pie after them. It is not the best pie.' },
  },
  // Out of a chariot at full speed, whether they were knocked over the side or the whole cart went. {name} is yours in both.
  smash: {
    door: { head: '{rival} leaves chariot early', under: 'There is no door. {name} was holding something heavy at the time.' },
    lap: { head: '{name} clears a lane', under: '{rival} had been using it. The crowd asked for it again, and was told that would be up to {rival}.' },
    sorry: { head: '"I barely touched them"', under: 'So says {name}, of {rival}, who was found by the pie stall. The race went on around it.' },
    wood: { head: 'Free firewood at chariot race', under: '{name} supplied it. {rival} was sitting in it at the time.' },
  },
  crash: {
    wall: { head: '{name} finishes race on foot', under: '{rival} saw to that. Judges had to be asked whether feet count.' },
    air: { head: '{name} seen above crowd', under: 'Several people waved. {rival} is thought to be responsible.' },
    teeth: { head: '{name} meets track', under: '{rival} introduced them, at some speed. Three teeth handed in at the gate. Two were {name}\'s.' },
    bucket: { head: 'Chariot returns without {name}', under: '{rival} was the last to see them, and says they looked surprised.' },
  },
  // On foot, and then not. {name} is yours in both.
  flattens: {
    down: { head: '{rival} lies down', under: 'It was {name}\'s idea. The judges waited a while, to be polite.' },
    teeth: { head: '{name} wins argument', under: '{rival} had several good points. Two of them were found in the grass by a child.' },
    nap: { head: '{rival} asleep by lunch', under: '{name} would like it known that they did ask first.' },
  },
  // In the pen with something that won.
  mauled: {
    gate: { head: '{name} pulled through gate', under: 'By the ankles, and by three handlers. The beast kept a sleeve.' },
    teeth: { head: '{name} bitten in several places', under: 'One of them was the pen. The others will need stitches.' },
    ropes: { head: 'Beast wins at {event}', under: 'It took four people and a rope to change its mind about {name}.' },
  },
  flattened: {
    sky: { head: '{name} studies clouds', under: '{rival} had arranged the view. {name} says one of them looked like a mace.' },
    helmet: { head: 'Helmet found, owner nearby', under: '{name} is being told the story in stages. {rival} is in all of them.' },
    grass: { head: 'Grass wins at {event}', under: '{rival} introduced {name} to it. They were together for some time.' },
    carried: { head: '{name} carried home on door', under: '{rival} has offered to pay for the door.' },
  },
  houseWin: {
    chariots: { on: ['chariots'], head: '{house} first past the post', under: 'The post has been put back up. The horses are signing nothing.' },
    neighbours: { on: ['neighbours'], head: 'Hedge is ours', under: '{house} won the argument three a side. The hedge looks smug.' },
    banners: { on: ['banners'], head: '{house} wins Clash of Banners', under: 'Important people clapped. One stood up, though he may have been leaving.' },
    upright: { on: ['melee'], head: '{house} last ones upright', under: 'The field lost too, but nobody gives a field a cup.' },
    question: { on: ['melee'], head: 'Big row settled', under: '{house} won the Great Muddy Melee. Nobody can remember the question.' },
    mud: { on: ['melee'], head: 'Mud has a favourite', under: 'It is {house}. It let go of everybody else at about supper time.' },
    wash: { on: ['melee'], head: 'Winners wash, river complains', under: '{house} won the melee, and most of it came home on them.' },
    splinters: { on: ['castle'], head: '{house} takes castle', under: 'It is mostly splinters now, and one very proud cabbage.' },
    storm: { on: ['castle'], head: 'Castle stormed before lunch', under: 'It was made of wood, and {house} had asked nicely first.' },
    turnips: { on: ['castle'], head: 'Turnips no match for {house}', under: 'They were thrown from the top of the Wooden Castle, with feeling.' },
    kings: { on: ['castle'], head: 'King of the castle found', under: 'It is {house}, who are sharing.' },
    pairs: { on: ['pairs'], head: '{house} pair beat everybody', under: 'Asked how, they pointed at each other. Fourteen others are in the shade with their boots off.' },
    plain: { head: 'Honours go to {house}', under: '{event} was won as a team, and will be retold as individuals.' },
    hug: { head: '{house} hugs, briefly', under: '{event} was theirs. Everybody has agreed not to bring the hug up again.' },
    list: { head: 'Cup to be shared, somehow', under: '{house} won {event}. There is a list on the wall of whose week it is, and it has been altered.' },
  },
  fall: {
    pigfair: { on: ['pigfair'], head: 'Local knight falls in pigs', under: 'Pigs unhurt.' },
    pigfairAgain: { on: ['pigfair'], head: 'Mud claims {name}', under: '{rival} did the pushing. The field did the rest.' },
    garden: { on: ['garden'], head: 'Duke\'s roses flattened', under: '{name} landed on the good ones. A letter is on its way, and it is beautifully written.' },
    bridge: { on: ['bridge', 'ogre'], head: 'Knight tests river', under: '{name} came off the bridge thanks to {rival}. River reported to be cold.' },
    cheese: { on: ['cheese'], head: '{name} falls near cheese', under: 'The cheese was moved to safety.' },
    grand: { on: ['grand'], head: 'Whole land watches {name} fall off', under: 'The best view was from the front row, which {name} briefly joined.' },
    stranger: { on: ['stranger'], head: 'Stranger floors {name}', under: 'No clue to who it was, beyond the smell of fresh bread.' },
    ground: { head: '{name} finds ground', under: 'It was where they left it. {rival} was a great help.' },
    horse: { head: 'Horse finishes without knight', under: '{name} parted from the horse during {event}. The horse is thought to have the better case.' },
    clatter: { head: 'Loud noise explained', under: 'It was {name}, meeting {rival} and then the grass.' },
    gravity: { head: 'Gravity still working', under: '{name} checked it at {event}, with help from {rival}.' },
    hat: { head: '{name} dismounts early', under: '"I meant to do that," said nobody, after {event}.' },
  },
  runnerUp: {
    grand: { on: ['grand'], head: 'Second best in all the land', under: 'So close for {name}. One goat has been renamed, but only a small one.' },
    plain: { head: 'So close for {name}', under: 'They came second in {event}, and would like everyone to stop saying "so close".' },
    winner: { head: '{name} wins at being second', under: '{event} ended one place too early.' },
    polish: { head: 'Second place for {name}', under: 'Room had been cleared on the shelf for {event}. It now has a plant on it.' },
  },
  ownSide: {
    supper: { head: 'Awkward supper at {house}', under: '{name} beat {rival} at {event}. They live in the same house. Someone pass the salt.' },
    both: { head: '{house} beats {house}', under: '{name} beat {rival}, who shares a wall with them. The wall has heard about it.' },
  },
  held: {
    plain: { head: 'Bridge held, then not', under: '{name} saw off {count} challengers. Then came the next one.' },
    toll: { head: '{count} down, one too many', under: 'A fine stand by {name}, until it stopped being one.' },
  },
  unhorsing: {
    plain: { head: '{rival} removed from horse', under: 'The removal was carried out by {name}. No charge was made.' },
    sky: { head: '{rival} takes to the air', under: 'Launched by {name} at {event}. The landing needs work.' },
    seat: { head: 'Saddle empty after {name} calls', under: '{rival} had been using it.' },
  },
  houseLoss: {
    chariots: { on: ['chariots'], head: 'Chariot home, mostly', under: '{house} would like it known that the rest of it is on its way.' },
    neighbours: { on: ['neighbours'], head: 'Hedge lost', under: '{house} is said to have never liked it anyway.' },
    banners: { on: ['banners'], head: 'Banner looked lovely', under: 'That is the kindest thing the Crier can say about {house} at the Clash of Banners.' },
    nil: { on: ['melee'], head: 'Mud one, {house} nil', under: 'The melee went to somebody else. Boots are still being handed in.' },
    brown: { on: ['melee'], head: '{house} comes home brown', under: 'It was the melee. They were asked to wait outside.' },
    argument: { on: ['melee'], head: '{house} loses large argument', under: 'It was held in a field, with clubs. Both sides say they were about to win.' },
    dents: { on: ['melee'], head: 'Field remembers {house}', under: 'There are dents. The melee carried on round them.' },
    ladders: { on: ['castle'], head: 'Castle says no', under: '{house} had asked at the Wooden Castle, with ladders.' },
    cabbage: { on: ['castle'], head: '{house} sent home by cabbage', under: 'It came from the top of the Wooden Castle, and it was a good shot.' },
    splinters: { on: ['castle'], head: 'Splinters for {house}', under: 'It is all they got out of the Wooden Castle, and it had to be got out of them.' },
    rascals: { on: ['castle'], head: '{house} not king of the castle', under: 'They have been called the other thing all week.' },
    plain: { head: 'Bad day for {house}', under: '{event} went to the other lot, who were very nice about it, which was worse.' },
    blame: { head: 'Nobody at {house} to blame', under: 'They have each said so, about {event}, and then about each other.' },
    spirit: { head: 'Team spirit still missing', under: '{house} was seen looking for it after {event}.' },
    walk: { head: '{house} wins walk home', under: 'It was the only thing left to win. {event} had gone by then.' },
  },
  loss: {
    bridge: { on: ['bridge', 'ogre'], head: 'Bridge changes hands', under: '{name} was asked to hold it, and put it down for a moment.' },
    plain: { head: '{name} home in time for tea', under: 'Earlier than planned, after {event}.' },
    part: { head: 'Taking part is what counts', under: 'So says {name}, who took part in {event}.' },
    weather: { head: '{name} blames sun', under: 'It was cloudy at {event}. The Crier checked.' },
    shelf: { head: 'No cup for {name}', under: 'The shelf cleared before {event} will be used for jam.' },
  },
  questWon: {
    gooseHunt: { on: ['gooseHunt'], head: 'Goose appoints itself constable', under: 'First arrest, the boot. Second arrest, {lead}.' },
    search: { on: ['search'], head: 'Lost thing found', under: '{lead} led the hunt. It was in the last place they looked. They then stopped looking.' },
    war: { on: ['war'], head: 'War over, washing-up begins', under: '{lead} is back, victorious, and wants to know who moved the good chair.' },
    court: { on: ['court'], head: '{lead} behaves at function', under: 'Not one complaint. The Crier has asked twice.' },
    monster: { on: ['monster'], head: 'Monster dealt with', under: 'Villagers may go back to being frightened of ordinary things. Thanks go to {lead}.' },
    plain: { head: 'Quest succeeds', under: '"{quest}" is over and {house} won. Steward asked to sit down.' },
    back: { head: '{lead} returns in triumph', under: 'The story of "{quest}" can be heard nightly, whether you like it or not.' },
  },
  questLost: {
    gooseHunt: { on: ['gooseHunt'], head: 'Goose still at large', under: '{lead} blames the knot. The knot is unavailable for comment.' },
    search: { on: ['search'], head: 'Thing still lost', under: '{lead} came home without it, and with a limp.' },
    war: { on: ['war'], head: 'War goes to other side', under: 'They had more people, says {lead}. They also had a plan.' },
    court: { on: ['court'], head: 'Incident at function', under: '{lead} has been asked not to describe it, and has described it to everyone.' },
    monster: { on: ['monster'], head: 'Monster wins', under: 'It was said to be gracious about it. {lead} was not.' },
    plain: { head: 'Quest goes badly', under: '"{quest}" is over. {lead} would rather talk about something else.' },
    cart: { head: '{lead} comes home on cart', under: '"{quest}" did not go to plan. The cart did very well.' },
  },
  horse: {
    hats: { head: 'A horse is lost', under: '{note}. The crowd took their hats off, and the lists were quiet.' },
    stone: { head: '{house} loses a horse', under: '{note}. There will be a stone in the field.' },
    walk: { head: 'The long walk home', under: '{note}. The saddle came back on a cart.' },
  },
  unpaid: {
    fence: { head: 'Knights not paid', under: '{house} owes {owed}. The fence is full of people sitting on it.' },
    purse: { head: 'Moth found in purse', under: 'It had the place nearly to itself. {house} owes its knights {owed}.' },
    steward: { head: 'Steward hides behind door', under: 'The knights of {house} are on the other side of it, asking about {owed}.' },
  },
  feud: {
    over: { head: 'Grudge ends, handshake lasts ages', under: '{note} The Crier had a whole page ready.' },
    peace: { head: 'Peace breaks out', under: '{note} {house} is said to be at a loose end.' },
  },
  scandal: {
    hat: { head: 'Hat was not a fair hat', under: '{note}, the herald has found. {house} says the hat acted alone.' },
    judge: { head: 'Judge has lovely new roof', under: '{note}. Nobody at {house} could say who paid the roofer.' },
    puddle: { head: 'Seven houses, one complaint', under: '{note}. All seven have written in, and the Crier has never seen them agree before.' },
  },
  feast: {
    mop: { head: 'Feast held, mop sent for', under: '{note}. The mop has declined to comment.' },
    invite: { head: 'Crier not invited to feast', under: '{note}. The Crier watched through the window, and has views on the ham.' },
    late: { head: 'Noise explained', under: '{house} held a feast. {note}. The rest of the village went home tired.' },
    bones: { head: 'Dogs report excellent week', under: '{house} held a feast. {note}. So did the dogs.' },
  },
  joined: {
    bed: { head: 'New knight at {house}', under: '{note}. They have already asked about breakfast.' },
    boots: { head: 'Strange boots in the hall', under: '{note}. The boots are staying too.' },
    tour: { head: 'One more for supper', under: '{note}. The tour skipped the leaky bit.' },
  },
  left: {
    bag: { head: '{house} one knight lighter', under: '{note}. The spoons are being counted.' },
    chair: { head: 'Good chair now free', under: '{note}. A queue has formed.' },
  },
  retired: {
    lance: { head: 'Lance hung up at {house}', under: '{note}. There was a supper, and a speech, and more speech.' },
    knees: { head: 'Two knees celebrate', under: '{note}. The knees have asked for years.' },
    horse: { head: 'Horse to live by the sea', under: '{note}. The horse chose the house.' },
  },
  fell: {
    keys: { head: 'House falls, keys found in vase', under: '{note} The vase was not included.' },
    seven: { head: 'Still seven houses, says man who counted', under: '{note} The count was checked twice.' },
    chairs: { head: 'Everything must go, and did', under: '{note} The chairs are being bought back by the people who sold them.' },
  },
  retiring: {
    last: { head: '{name}: one more year', under: '{note}. The stairs were mentioned.' },
    goat: { head: '{name} names the day', under: '{note}. There is talk of a goat, and a chair facing it.' },
  },
  raise: {
    plain: { head: '{name} gets more money', under: '{note}. The steward has gone very quiet.' },
    word: { head: '{name} "had a word"', under: '{note}. That was the word.' },
  },
  fit: {
    plain: { head: '{name} back on feet', under: 'The infirmary has asked for its blanket back.' },
    soup: { head: 'Soup supplies recover', under: '{name} is out of the infirmary.' },
  },
  champions: {
    did: { head: 'They only went and did it', under: '{house} won the season, with {points}. The Crier has hugged a man it did not know.' },
    bell: { head: '{house} wins the whole season', under: 'The bell was rung until it came off. It is being treated as a second trophy.' },
    dent: { head: 'The cup comes home', under: '{house} won the season. The cup has a dent already, and nobody will say whose head.' },
    seven: { head: 'Seven houses told to look pleased', under: '{house} won the season. The other seven managed it until about teatime.' },
  },
  season: {
    clapped: { head: '{champion} wins the season', under: 'It took {points}. {house} came {place}, and clapped with one hand.' },
    recount: { head: 'Wrong house wins season', under: 'It was {champion}, with {points}. {house} came {place}, and has asked for a recount.' },
    along: { head: 'It was {champion} all along', under: 'The season is theirs, and the speech was very long. {house} came {place}, and sat through it.' },
    shelf: { head: 'Season over, somebody won', under: 'It was {champion}. A shelf had been put up at {house}, who came {place}. It will do for cheese.' },
  },
  stageWon: {
    ugly: { head: 'Ugly trophy comes to {house}', under: 'They were the best house at {place}. It will be kept facing the wall.' },
    day: { head: '{house} best on the day', under: 'The day was {place}. Every other house has said the ground was damp.' },
    again: { head: 'Everybody else packs early', under: '{house} was the best house at {place}, and would like that read out again.' },
  },
  stage: {
    rules: { head: '{best} takes ugly trophy', under: 'Best house at {place}. It has to go home with them. Those are the rules.' },
    weather: { head: '{best} has a lovely day', under: 'It was {place}. Everybody else had the weather.' },
    behind: { head: 'Trophy leaves with {best}', under: 'Best house at {place}. Somebody checked behind it for a nicer one.' },
  },
  plumeWon: {
    breakfast: { head: 'Gold plume for {name}', under: 'Best jouster of the season, with {points}. It is already hard to talk to them at breakfast.' },
    door: { head: '{name} wears feather, means it', under: 'It is the gold plume, for the best jouster in the land. It does not fit through the door.' },
    geese: { head: 'Hat of the year', under: '{name} has the gold plume. The geese are counting.' },
  },
  plume: {
    behind: { head: 'Gold plume goes to {name}', under: 'Best jouster of the season, and rides for {best}. Somebody has to sit behind that.' },
    hats: { head: 'Large feather awarded', under: '{name} of {best} has the gold plume, and {points}. {house} has some nice hats too.' },
    pleased: { head: 'Best jouster in the land found', under: 'It was {name}, of {best}. People at {house} were asked to look pleased.' },
  },
  knighted: {
    bucket: { head: '{name} puts down bucket', under: 'They are a knight of {house} now. The bucket is looking for somebody.' },
    trousers: { head: 'Small person becomes knight', under: '{name} grew up at {house}, mostly out of their trousers.' },
    helmet: { head: 'Helmet nearly fits {name}', under: 'It is a hand-me-down, from {house}. There is straw in it until spring.' },
  },
  land: {
    nodding: { head: '{house} gets bigger', under: 'It has {plot} now. Somebody has walked round it twice, nodding.' },
    mud: { head: 'Mud changes hands', under: '{plot} belongs to {house}. The mud has not been told.' },
    fence: { head: 'New fence goes up', under: 'It is round {plot}, which is news to the rabbits.' },
  },
  friends: {
    two: { head: 'Two knights get on', under: '{note}.' },
    good: { head: 'Friends, apparently for good', under: '{note}.' },
    cross: { head: 'Nobody cross at {house}', under: '{note} The Crier has checked the other rooms too.' },
  },
  hand: {
    fair: { head: '{name} is a hand down and {treasure} up', under: 'They say it was the bad one.' },
  },
  delved: {
    purpose: { head: 'Three go down a hole on purpose', under: 'Three came up again. The paper checked twice.' },
    mud: { head: 'Mud on the carpet at {house}', under: '{name} says it isn’t mud, and won’t say what it is.' },
    hill: { head: 'Hill found to have an inside', under: 'It was {name} who went and looked. The hill has asked for its door to be shut.' },
    deeper: { on: ['record'], head: '{house} reaches floor {floor}', under: 'Nobody from the house has been that far down. The skeletons are said to have stood.' },
    stairs: { on: ['record'], head: 'Deepest yet, says {name}', under: 'Floor {floor}, and up all the stairs again. {name} would like to talk about the stairs.' },
    supper: { on: ['below'], head: 'Past the Black Door, home for supper', under: '{name} says it was mostly stairs.' },
    quiet: { on: ['below'], head: 'It is very quiet down there', under: '{name} went past the Black Door and has had the candle lit since.' },
    locals: { on: ['carried'], head: 'Carried out by the locals', under: 'The locals are skeletons. They were very kind about it.' },
    returned: { on: ['carried'], head: 'Three knights returned to owner', under: 'They were left at the gate of {house} with a note. The note said “yours, we think”.' },
  },
  leftBelow: {
    date: { head: '{name} is still down there', under: 'The house says it is going back. The paper has written down the date.' },
    two: { head: 'Three went down, and two came up', under: '{name} is still under Barrow Hill. {house} says it is going back.' },
    lantern: { head: 'A lantern is lit on Barrow Hill', under: 'It is for {name}, who is still down there. {house} says it is going back.' },
  },
  fetched: {
    bath: { head: '{name} is back', under: 'They would like a bath, and then a word.' },
    soup: { head: '{house} went back for {name}', under: 'They were told there would be soup. There is soup.' },
    window: { head: '{name} up all the stairs again', under: 'The infirmary has put them by the window. They asked twice.' },
    neighbours: { on: ['broughtUp'], head: 'Skeletons bring {name} home', under: 'Nobody at {house} could stand, so the neighbours saw to it. They wiped their feet.' },
    bed: { on: ['broughtUp'], head: '{name} brought up by the locals', under: 'Everybody at {house} was in bed. The skeletons found {name} the one at the end.' },
  },
  // Plain, both of them, and nothing else goes in that paper.
  lostBelow: {
    plain: { head: '{name} did not come back up', under: 'The paper has nothing clever to say this week.' },
    quiet: { head: '{name}, of {house}', under: 'They did not come back up from Barrow Hill. There are no small ads this week.' },
  },
  quiet: {
    nothing: { head: 'Nothing happens', under: 'Full story on every page.' },
    hen: { head: 'Hen looks at man', under: 'Man looked back. It has been that sort of week at {house}.' },
    cloud: { head: 'Cloud seen', under: 'It was shaped a bit like a different cloud.' },
    gate: { head: 'Gate still squeaks', under: 'Everyone at {house} agrees that somebody should do something.' },
    editor: { head: 'Editor has nice lie down', under: 'Readers with news are asked to make some.' },
    turnip: { head: 'Turnip quite big', under: 'Not the biggest. The Crier will be keeping an eye on it.' },
  },
};

/** Added under a story when somebody is hurt. {weeks} is "a week" or "2 weeks". */
export const HURT_NOTES = { rider: '{name} is in the infirmary for {weeks}.', party: 'The infirmary has booked them in for {weeks}.' } as const;

export const ADS: Readonly<Record<string, string>> = {
  helmet: 'For sale: helmet, one careful owner, one careless one.',
  goose: 'Lost: goose. Do not approach. Do not make eye contact. Reward.',
  foundGoose: 'Found: goose. Please. Please come and get it.',
  ladder: 'Ladder wanted. Must be longer than my last ladder. Ask for Wat, in the tree.',
  lute: 'Lute lessons. Also, lute lessons stopped, for a small fee. Apply next door.',
  boots: 'Left boots, various. Will swap for right boots.',
  pie: 'Pies. Ask no questions, get a free pie.',
  horse: 'Horse for sale. Goes. Will not say where.',
  wizard: 'Wizard, semi-retired. Warts moved. Not removed, moved.',
  shield: 'Shields mended while you wait. Please do not wait in front of the archery.',
  moat: 'Swimming in the moat is at your own risk. It has been a warm month and something has hatched.',
  bard: 'Bard available for weddings, feasts and sieges. Knows one song.',
  cat: 'Cat free to good home. Cat will decide what counts as good.',
  dragon: 'Will whoever fed the dragon please collect their sleeve.',
  bell: 'The bell ringer is sorry about Tuesday.',
  cheese: 'Cheese, old. Offers. Bring a cart and a brave friend.',
  sword: 'Sword for sale, nearly straight.',
  ghost: 'Room to let. Quiet, except for the obvious. Suit heavy sleeper.',
  tooth: 'Teeth pulled at the smithy, half price if you hold still.',
  hedge: 'Hedge for sale. Cause of much trouble. Buyer must collect.',
  frog: 'If you were turned into a frog on Friday, the queue is on the left.',
  map: 'Treasure map, used. Treasure not included.',
  turnips: 'Turnips. You know where I am.',
  sorry: 'Correction: last week we called the miller "a menace". He is the baker.',
  hat: 'To whoever has my hat: it suits you. Give it back.',
  stairs: 'Wanted: whoever built my stairs. Bring your own stairs.',
  soup: 'Soup. It was a good idea on Monday and it is a better one now.',
  spell: 'Spells undone, no questions. A few questions.',
  armour: 'Armour, second-hand. Smells of the first hand.',
  squire: 'Squire wanted. Must carry things. Must not ask what is in things.',
};
