# Step 4, first half: the chariot race

You build a chariot, choose who's on it, and watch it race three others for three laps, with the whole track in view.

**Decided** by Leon: chariots are the first new event of the tour, drawn from above at an angle with the entire track visible, for a few laps. What you bring is chosen before
it starts, and you can't interfere once it has. Hits look brutal. **Draft:** the rest. There is a [prototype to run](../match-prototype/README.md), and its rules are the ones below.

## Before the race

You see the rivals in your heat first: their cart, horses, weapon and habit. Then you choose seven things.

| Choice | Options | What each costs you |
|---|---|---|
| Driver | Any knight. Speed and Piety | They can't also stand behind |
| Behind them | Any knight. Strength and Melee, and Defense to stay on | They're the one who gets knocked out |
| Cart | Light, racer, war cart | Light breaks early. The war cart is slow and won't turn |
| Horses | Two, fast, steady or heavy | Fast ones tire. Steady ones have no burst. Heavy ones are slow |
| Bolted on | Ram, spiked hubs, high sides or wide axle | You only get one, and the wide axle is easier to ram |
| Weapon | Pole, axe, net or tower shield | The net is one throw. The shield never hits back |
| Orders | Take the inside, hunt them, save the horses | Your crew follow these most of the time, not always |

Six bars say what it adds up to: speed, staying power, cornering, toughness, ramming and fighting. Marks on each show where the rivals are. The chariot on the page changes as you choose.

The prototype has its own words for some of these. The armoury's are the ones to use: `beak` is `ram`, `spikes` is `hubs`; `sprint`, `stay` and `heavy` are `fast`, `steady` and `heavy`.

## The race

About 35 seconds at usual speed, and no buttons but the speed (1, 2 and 6 times).

- **On the straights** the horses decide who gains, and whoever is behind uses their weapon on whoever is close. A pole can knock a rival out of their cart, an axe breaks the cart, a net costs them ground.
- **At each end** every crew cuts inside, goes wide or rams, by their orders, how tired the horses are and what is in the way.
- **A cart with nothing left** breaks up. Its crew are thrown, the horses usually run on, and the wreck stays in that lane.
- **Losing the knight behind** means nobody fights for you, and the driver starts taking the hits.
- **In about one race in three** a cow stands in a lane on lap two. Never in a final.
- **The ground** ([the state of the ground](hosting.md#2-the-state-of-the-ground)): soft suits heavy horses, fast suits fast ones, and mud makes every corner wider.

**The player has to see why.** The name of a choice appears where it happened, green if it helped and red if it cost you: "Spikes", "Too light", "Horses spent". A list beside the race keeps them all, and the end sorts them into what helped and what didn't.

## On the tour

- **Eight houses, one chariot each.** Two heats of four, then a final for the first two from each. You see your heat and the final. The other heat is told in two lines.
- **Points are the ranked ones:** 10, 7, 5 and 3 from the final. Third in a heat gets 2 or 1 and last gets 1 or 0, the better of the two by how far they got.
- **Between the heat and the final** a cart that isn't wrecked is patched to half its strength, or to all of it with the smith on the wagon. Horses get back half of what they lost. The crew, cart and gear stay the same, and you may change the orders.
- **Two knights** do one event each out of the two a day they are allowed.
- **On the wagon** the chariot takes 3 of the 8 spaces, and without it nobody can enter.
- **Hosts:** Lady Strake has chariots and archery. Lady Blunt has chariots and the melee until [pairs](pairs.md) arrive. You can, with a track.

## What you own

Carts and weapons are in the armoury already, with names and prices, and go on sale with this event. A cart is 90 crowns, a part 30, a pole 25, a net 60 and an axe 45. Everything has the three steps.
Nobody lends a cart, so a house without one can't race.

| What happens | What it costs |
|---|---|
| The cart is damaged | About 14 crowns, and a place at the smith's |
| The cart is wrecked | It and its part each drop a step, or are lost if they're Plain |
| The cart is wrecked | One in 7 that one of the two horses dies, and the entry page says what it is for the two you have picked. Tired or old horses are warned about there too, as for a joust |

Two horses go, so nobody can ride either of them that day. Rival houses buy, break and mend carts from their own purse, and one that lost its war cart turns up with something worse.

## What it leaves behind

- **Hurt:** whoever is thrown out of a cart may miss one to three weeks. Nobody dies.
- **Tired legs:** the same as a joust, for both.
- **Bonds:** Friends drive better, Rivals hit harder, and two who aren't speaking are bad at both.
- **Memory:** wrecking somebody, or knocking them out, is remembered by both crews and can start a feud.
- **Letters:** wrecking a house's cart can bring a letter from its lord or lady.

## The houses

The rules as built, with every measured number, are in [the chariot race](../chariots.md). Two houses changed there so that each one wins often enough: Lord Lull has the hubs, and Lady Strake the wide axle.

| House | Usually brings, changing one part each time |
|---|---|
| Lady Marrowfat | War cart, heavies, high sides, shield. Takes the inside |
| Lord Grubb | Whatever you brought last time |
| Lady Catchpole | Racer, steady horses, wide axle, shield. Starts slow |
| Lord Lull | Light cart, fast horses, spiked hubs, net. Starts slow, then goes hard |
| Lady Strake | Racer, fast horses, wide axle, pole. Takes the inside |
| Lord Oddwick | Something different every time, and you can't find out what |
| Lady Blunt | War cart, heavies, ram, axe. Hunts |

## What the prototype measured

All 432 builds, 700 races each, with equal knights in every cart. A fair share is 25%.

| Question | Answer |
|---|---|
| How often does the best build win, and the worst? | 34% and 15% |
| Does any one part win on its own? | No. Each averages between 22% and 25% |
| Does building for the rivals in front of you help? | Yes, 38% |
| How often is somebody wrecked? | 69% of races |
| How often is somebody knocked out of a cart? | About one every two races |
| Who should drive, and who should stand behind? | A Squire driving with a Berserker behind wins 40%. Swap them and it is 12% |

## Done when

1. No build wins more than 36% with equal knights and equal steps, and no single part averages outside 21% to 28%.
2. Building for the rivals wins at least 4 points more than the best all-round build.
3. The best ten builds include two that share neither cart nor orders.
4. No house wins more than twice as often as another.
5. The bots pick a different pair for it than they would for a joust and one more, in most weeks.
6. Every race shows at least three moments that came from your choices.
7. Closing the game in the middle and coming back gives the same race.
8. It runs smoothly on a mid-range phone and in Safari.

**Not in the first version:** lapping, betting, a second track, and changing driver halfway.
