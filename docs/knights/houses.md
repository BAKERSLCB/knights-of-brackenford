# The seven rival houses

**Draft.** Piece 10 of Release 1 ([#145](https://github.com/ch-leon/knights-of-brackenford/issues/145), [spec](release-1/seven-houses.md)).
Seven houses with a purse, a plan and a lord or lady who wants something. They buy, sell, sign and let go, so they rise and fall
without you. Every number is a first guess that the bots have corrected.

- Rules: `src/knights/houses/`. The week is in `week.ts`, every number in `tuning.ts`, every line in `words.ts`.
- In the house game: `src/knights/game/houses.ts`.
- On screen: "Comings and goings" in the [Crier](crier.md), and each house's page under Your rivals.
- Tests: `tests/knights/valley.test.ts`, with the bots in `valleyBots.ts`.

## What a house has

| | |
|---|---|
| **Riders** | Four to eight, and six is usual. It was two to five before [the tour](season.md), which needs a joust, a team and an archer from every house on one day |
| **A purse** | 235 crowns a week, unless it has 2,000 already, and 55% of any prize its riders win. Out of it come wages, fees and [gear](armoury.md#the-rivals-things). It was 112 with three riders to pay, and 84 before there were horses and gear. It never goes below nothing: a house that can't pay everybody pays what it has |
| **Contracts** | Each rider's last season, in `houses.until`. New ones are for one to three seasons, or one for anybody of 40 or more |
| **Horses and gear** | Its own, bought, mended and made better from the purse. See [the rivals' things](armoury.md#the-rivals-things) |
| **A plan** | Picked on the first morning of each season |

| Plan | When | What it does |
|---|---|---|
| Sell | Under three weeks of wages in the purse | Sells for a fifth less, buys nobody, wants one rider fewer |
| Glory | Among the best three, with six weeks of wages | Pays a fifth more, and looks at how good somebody is today |
| Start again | The riders are 38 or older on average | Sells anybody past learning, and wants the young |
| Build | Anything else | Wants one more rider, and looks mostly at how good somebody could be |

## What it is called

**Draft, for Leon:** the seven names are a first go, and so is naming houses this way.

- **A rival is named after whoever runs it:** House Marrowfat, House Grubb, House Catchpole, House Lull, House Strake, House Oddwick and House Blunt.
  The name is the lord's own surname (`src/knights/neighbours/content.ts`), so changing the lord changes the house.
- **When one [changes hands](land.md#houses-that-fall)** the new lord's own name for it takes over, such as Plumb Keep or Crumb Hall.
- **Yours is called what you typed,** on the scoreboard, in the draws, in every table and by the caller.
- **The names of the colours,** such as Lastlight Azure, are only for choosing your colours by.
- **A stage goes by its host:** "Lady Marrowfat's stage". A Sir or a Dame goes by their first name, as knights do: "Sir Percival's stage".
- **Faces:** each rival's lord or lady is beside their house in the tables, and beside the title of their stage. Your row has your crest.
- **Where it is tight,** "House" goes: in the draws, on a chariot, and in a table under 340 pixels wide, which also drops "points". A screen reader still hears both
  in the tables. Your name can be 24 characters: it wraps in a table, and ends in dots on the scoreboard and in a draw.

`houseName(game, house)` is the name, and `houseNamed(house)` the same on a page.

## Its trophy

There is one silly trophy between you and each house, such as the Hedge with House Grubb. It belongs to the seat, so a new lord gets it too ([trophies.md](trophies.md)). **Draft.**

## Who runs it

A house in trouble for long enough [changes hands](land.md#houses-that-fall). The manners below stay with the seat.

The lord or lady who writes the letters, so knowing them pays. The numbers are `MANNERS`.

| | How it shows |
|---|---|
| Lady Marrowfat | Never sells her best, unless she is broke. Signs everybody again |
| Lord Grubb | Wants more riders than anybody, and won't pay full price |
| Lady Catchpole | Pays well for the strongest, whatever their age |
| Lord Lull | Only deals in the last week of a fair. Sells cheap, and pays a third over the odds |
| Lady Strake | Buys nobody over 27, and sells whoever gets there |
| Lord Oddwick | Buys on a whim, and likes odd traits |
| Lady Blunt | Asks exactly what somebody is worth |

## Their week

It comes near the end of yours, in the `season` steps. Each house is paid, pays its riders, and does **at most one thing**, in an order the dice pick:

1. With fewer than four riders, it takes a volunteer from the village, who costs nothing.
2. If its money would run out within seven weeks and there is a fair, it sells its dearest rider for what it can get.
3. From week 8, it signs somebody again whose contract is ending.
4. At a fair (weeks 1 to 3 and 7 to 10) it sells or buys.
5. Otherwise it may sign a stranger.

- **Nothing happens before week 7 of the first season,** when the first letters come. `HOUSES_TUNING.starts` is that week.
- **Strangers on your hiring board** are only taken on the night they would have left anyway. The paper says so.
- **At a season's end** anybody without a contract goes to a house that wants them. If none does, they leave for good.
- **Nobody moves** in their last season, or while they are under the Masked Stranger's mask.
- **A price** is the hiring fee times 1.2, and half that with one season left on the contract (`worthOf()`).
  The one with [the gold plume](season.md#the-gold-plume) costs 1.2 times as much, and anybody with two [morning cups](season.md#the-morning-cup) this season 1.1 times. Letters offering for yours go up the same way for the cups.
- **The safety rail:** if all the riders average more than three points from 55, the strangers these houses send for are the better or the worse of
  four. It never touches your board, or a rider who already exists. It is a nudge: after ten seasons they average about 65, up to 8 of it from [what the tour teaches everybody](season.md#rival-houses).
- **They never look at you,** except at what your riders wore when theirs were there. Your results change nothing here. You can buy, sell and tempt at [the deal tent](deals.md), and in the weeks of a fair they [come to you](deals.md#bids-at-court).

## Comings and goings

Two lines a week at most, never two of a kind or two about one person. A knight who used to be yours comes first, then a new strongest
house, one that is broke, and a sale. Somebody you have ridden against moves up. A house's page has its last three moves this season,
who runs it, how its riders compare with the others', what it is after and how full its purse looks.

## Knights who leave you

`joinRivals(game, knight, to?, crowns?)` puts somebody who has just left your house into a rival's. They keep their id, name, face, traits,
stats, byname and move, and `yours` on the rider holds what they did for you. Without `to`, the house that wants them most has them. If
all seven are full, a house lets its least wanted go for somebody better. A knight you sell by [letter](letters.md) goes to whoever wrote.
A knight you send away looks for a house too, as somebody whose contract has run out does. What happens when you meet them is in
[Knights who used to be yours](competitions.md#knights-who-used-to-be-yours). If their house falls, they find another and don't come to your gate as a stranger.

## What the bots found

The table is from before [the tour](season.md), with three riders to a house.

`VALLEY_GAMES=128 npx vite-node tests/knights/valleyBots.ts`, ten seasons each:

| | Target | Came to |
|---|---|---|
| Houses with the best squad at some point | At least 5 | 6.6 on average, and 5 or more in all 128 games |
| Seasons that any one house ends as the best | At most 5 | 3.7 on average, and 5 or fewer in 120 games of 128 |
| Fewest riders in a house, and the poorest purse | 2, and 0 | 2, and 0 |
| A week for all seven, on a mid-range phone | Under 50 ms | About 2 ms on a computer. Not measured on a phone |
| Riders' average, seasons one to ten | 54 to 64 | 52 rising to 58. It was 53 rising to 59 when they never changed |

In a season about 10 riders are sold, 6 sign again, 2 strangers are signed, 4 leave for good, and the best squad changes hands twice. Six weeks in ten have
something to print. Before this, 1.8 houses had the best squad at some point in ten seasons.

What it does to your own house is in [balance.md](balance.md#after-the-seven-houses): almost nothing yet.

## Open for Leon

- Should the column start sooner than week 7?
- Should a house that has bought somebody you feud with say so to your face, in a letter?
