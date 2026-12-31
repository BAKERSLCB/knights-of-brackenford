# The joust screen

Step A5 of the [cut-over plan](cutover-plan.md). `openJoust()` in `src/knights/joust/` shows a joust
between any two riders and asks the player for a call before each pass. The house competition screen opens it after **Ride**. `#joustlab` opens the same screen, with buttons for choosing riders and camera. The named knights bring the traits
they join the house with, and the Riders panel says what each does.

## The pass from the stands

[The approved study](https://github.com/ch-leon/knights-of-brackenford/issues/270) sets the timing and poses for [the roster rollout](https://github.com/ch-leon/knights-of-brackenford/issues/297). In a house joust, read the rival’s tell in the village view. Making a call cuts to the side of the lists. Replay uses the same result and kit. The next call returns to the village view.

Try **Aim high** on either of these lab addresses. Use **Film** to stop at contact or landing, then step through the release. **Riders → Someone new** generates another contestant on either side. A different call, seed or rider can change the outcome.

- `#joustlab?left=bram&right=torra&seed=15&view=side` gives Bram a cracked-shield strike and Torra the unhorsing.
- `#joustlab?left=r4r-prospect-Paladin&right=r4v-prospect-Squire&seed=11&view=side&field=stranger` sends Sigbert and Quillam down the lantern-lit track.

`crossing.ts` measures the riders in their actual saddles. It projects the lanes far enough apart for the two lances and places each hit on the dressed shield or breastplate. Moving a whole lane by a constant keeps the hoof plants timed to the sound. `mounted.ts` carries the shoulder, wrist, pennon and reins through the charge. A missed point lifts clear. A glance keeps the shaft. On a harder hit, three pieces spin away from the shaft and the stump stays in the glove until released.

## Three people and a dog (draft)

At Trial by Joust, look along the near rail for three people in your colours. The dog stands on a box to see over the fence. Compare that with a later Champions’ Joust, first on your own field and then at another house’s stage. The regulars take their packs away with them. The little pennant grows into a banner with the dog's face on it.

- Each joust win counts once. A [trophy](trophies.md) brought home counts for three and a season at the top of the table for six. The three regulars become six, ten and fourteen at four, twelve and twenty-four respectively. A new season keeps the people the last one won.
- The favourite is the current entrant with the most jousts won for the house. An earlier win in this competition counts as soon as it happens. Look for the star and the chant when that rider comes out. A trophy gets its own sign if the starter really competed at the stage that brought it home. A public [memory](memory.md) of winning the Grand Tourney has its own words too.
- Read the greeting once the camera has reached the rival. The words clear on a call. A winning chant waits for the verdict. Try **Replay** after an unhorsing and watch the first three jump up one after another. Lose and they put their hands over their faces. Calm motion holds the pose. Muting leaves the words in place. In [Torra’s practice joust](story-playtest.md) choose **Set shield** three times. Check that the note clears the two stripes and the last word of the chant fits beside the score.
- Private challenges and narrow bridges have no travelling party. The regulars keep quiet during a week of mourning and the next, and when both knights are yours.

`src/knights/crowd/` reads the house, its public results and the riders on the field. It adds nothing to the save and has no say in a match. `src/art/knights/terrace.ts` draws the same villagers for both cameras. `src/knights/joust/following.ts` times their response. The lab has no house record.

## Mounted art

In the isometric view, the rider tucks the lance under the arm as the horse stretches its neck.
The rein runs from the bit to the shield hand. A narrow reflection crosses polished metal during
the eight gallop frames. The tilt of the head and the trailing cloth follow the stride. These
poses live in `src/art/knights/iso/` and leave side-view and on-foot movement alone.

Torra’s gold visor and house plume are shared with her on-foot figure. The loose helm turns
around the same centre on a 76 × 76 canvas so the tip of the plume clears all 16 turns.
Use `#joustlab?left=torra&right=bram&seed=2` and aim high to check Bramble’s eye and
muzzle at 0.6 seconds. Compare the [equipped riders](armoury.md#checking-the-mounted-art).

The scoreboard and the two riders switch expressions when the result pennants appear.
The match may already be settled in the save during the charge. A replay or backward
seek restores ready faces until the verdict is visible again. Reduced motion holds the
main gesture with its expression clear. For a quick comparison, try the Prepare, Victory
and Defeat sheets in the Knights lab with both foot and mounted figures.

## Using it

```ts
const screen = openJoust(document.body, {
  joust: currentJoust(competition)!,              // fresh, or picked up part way
  figures: { left: yours, right: theirs },        // anyone with a look and a horse
  occasion: 'Semi-final',
  onCall: (call, _joust, move) => {
    const next = makeCall(competition, call, move);
    save(competition = next.competition);         // before the pass plays
    return next.joust;
  },
  endings: [{ label: 'Continue', act: () => { screen.close(); showBracket(); } }],
});
```

- **Riders.** The player is always on the left. Names, stats and house colours come from the joust,
  looks from `figures`. A hired knight or a rival can be passed as they are.
- **Calls.** The screen never rides a pass. It hands each call to `onCall`, which rides it, saves it
  and returns the joust. If it could not be saved, return null: the screen stays on the call
  and nothing has happened.
- **Signature moves.** When the player's knight has one to spend (`askable()`), a button offers it. Armed, it
  goes with the next call, as the third thing `onCall` is given. Pass it on: a pass ridden without it is refused.
- **Resuming.** Open it with the saved joust. The pass, score and tell are the same as before. A
  joust that is already decided has nothing to ride, so the screen refuses it: show the result instead.
- **The ground.** Pass `under` with `field` to colour it: `underfoot(offer, final)` says what it is. In the lab, `#joustlab?gear=heavy.plate.tower.oak.low~fast.light.small.long.high&ground=mud`
  (or `fast`, or `soft`) also does to the horses what it does in the game. `&ground=sun` is only the look.
- **Salutes.** The player’s [preparation](recruits.md#how-they-salute) appears below
  the scoreboard for the first 1.1 seconds or until a call is made. The rival gives only
  the existing tell. At the final verdict both riders react below their gear and trait
  messages. The pennants clear for replay and stay out of intermediate passes. They
  take no input and use the film clock, with a single held pose under reduced motion.
  On the first house ride the steward’s tip sits beside the pennant and stays put when it clears.
  Try `#joustlab?left=torra&right=bram&seed=2&words=1`, watch Bram, then aim high.
- **Tells.** The player watches the rival instead of reading a label. The lance comes down level
  (aiming high), the shield creeps up as they hunch (setting the shield), or the horse paws and
  snorts (spurring on). Some riders also have a nervous habit: one who is easy to read sweats, one
  who bluffs a lot whistles innocently. The habit never changes, so it gives away the rider and not
  the pass. Afterwards the report names the sign and says if it was honest.
- **A new house's first joust.** Trial by Joust in week 1 of season 1 (`firstEver()`) opens with a true tell and prints every tell, unless the player has turned
  words off. The dice are chosen, not bent: `plainly()` in `competition.ts` takes the first set whose tell is true. Draft.
- **Tells in words.** `words: true` prints the tell too, and `screen.words(on)` changes it live. Pass
  `tellsInWords(choice, textSize)`: the player's own choice, or on for Large and Larger text. A
  screen reader always hears the words, whatever is printed.
- **A spy.** Pass `scout`, from `scoutOf(competition)`, and the first pass opens with the rival's call in plain words,
  whatever `words` is. From the second pass the player is back to watching.
- **Camera.** Omit `view` for the house sequence. The lab locks to `iso` or `side` for direct comparison.
- **Contact.** At 2.700 s each successful lance meets the other rider's shield or, without one,
  their chest. The two cameras read the actual hands and guards from the dressed contact drawings.
  The score and the existing sound cue arrive together, unless somebody is coming off: see **A fall**. The riders stay seated and the shafts
  stay whole during the hold, while sparks travel on the film clock. On release a glance kicks up,
  a shatter throws shaft fragments, a crack also splits the receiving shield and an unhorsed rider
  leaves the saddle. A miss adds no strike effect. Two hits share one flash and one audio cue.
- **A good call.** Out-call the rival and win the pass for it, and the caller shouts one of four lines for 1.4 seconds before saying what happened
  (`sawIt()` in `tells.ts`). A pass won some other way gets no shout.
- **A fall.** The caller says only "Contact!" until they land. The score, the headline and the gear and trait messages all wait for `revealTime()`, with the crowd.
  The pass holds for a moment, then plays slowly until they land. `script.ts` runs on two
  clocks: film time, which is what the screen counts, and motion time, which is what the riders,
  dust and splinters follow. `motionTime()` and `filmTime()` turn one into the other, so time a
  sound for a landing with `filmTime(film, …)`. Reduced motion has no hold and no slow motion.
  In profile the rider recoils for 80 ms, then leaves the saddle. The shoulders lead, the
  boots clear in sequence and the rider lands at 640 ms, bounces, slides and sits up.
  The loose horse runs on. The isometric comparison uses 24 flight drawings plus the
  bounce and stars. Melee and siege keep their shorter strip.
- **The helmet.** Whatever comes off is drawn by `src/art/knights/helmet.ts`, which also draws its
  owner without it. Hoods, coifs and head wraps stay on, and so does the Masked Stranger's helm
  (`keepsHat` on a look). In profile a removable helmet separates from the actual head
  at 155 ms, bounces at 780 ms and lands on a passing duck at 1040 ms. Fixed headgear
  skips the duck and both clangs. The isometric comparison keeps the original roll.
  All times here are motion milliseconds after the held hit.
- **Traits.** Whatever is in the pass's `fired` pops up under the rider it belongs to, just after the
  hit, or after the landing when somebody falls. A call the player's knight refuses (`allowedCalls()`) is greyed out and names the trait.
- **The field.** Pass `field`, the competition's id, and it is ridden on that competition's ground.
  See below.
- **Sound.** `audio` is told when a pass sets off, where the film has got to, when the riders are
  waiting, and when the screen closes (`JoustAudio`).

## The charge and the camera (#206)

The pass uses the same 2.7 seconds to contact at 1×. The rival's call is still revealed at
0.9 s. The camera follows the player to 1.04 s, cuts to the rival, then eases out from 1.72 to
2.23 s. Both lances are in shot for the last 470 ms. This sequence only starts after a call.
While the player is reading the tell the camera stays on its existing waiting sequence.

Both views give `chargeShot()` each horse's projected position. The frame allows for the
raised lance, then the lowered pose and the hooves. The scene fits it below the scoreboard,
keeping 24 CSS pixels clear above the caller for the ride-out. A change in the scoreboard,
caller or dock size triggers a fresh measurement even when the window stays the same size.
Reduced motion holds one wide shot from the starting marks through the pass. Riders appear
smaller in that view because both ends of the lists stay visible.

The side pose lowers the lance over the approach. The original gallop has two opening holds of 130 ms and 90 ms. Thereafter a gallop advances one drawing per
nine art pixels of travel and a walk one per four. Between drawings, the legs take up the
remaining distance in whole art pixels. The horse follows the same path in either view, even
when the rider has fallen. A planted hind foot is the source of dust. The [soundtrack](sound.md)
uses the same stride lengths and footfall order.

To check framing, sample every 10 ms from 0 through 2700. Between the scoreboard and caller,
look for one full mounted figure including the plume and hooves, then both from 2230. Try both
motion settings and a taller dock. Compare the same hoof with a fixed mark on the lane during
one stance. Allow one art pixel for rounding before projecting into the view.

## Comparing the same pass in development (#204)

Run `npm run dev`, set the browser to 844 × 390 and open one of these hashes on the local server.
Reload after changing the hash. Choose **Aim high** on pass one at 1× in Iso. The named riders use
their current traits and default outfits. These addresses supply no extra kit or signature move.

| Lab hash | Rival call | Score | First pass |
|---|---|---|---|
| `#joustlab?left=torra&right=bram&seed=2` | Spur on | 5–0 | Bram falls, Torra wins |
| `#joustlab?left=iri&right=aldous&seed=2&field=stranger` | Spur on | 5–0 | Aldous falls, Iri wins |
| `#joustlab?left=iri&right=aldous&seed=15&field=bridge` | Set shield | 3–5 | Iri lands in the river, Aldous wins |
| `#joustlab?left=torra&right=bram&seed=1&field=grand` | Spur on | 0–2 | Shatter, still riding |
| `#joustlab?left=torra&right=bram&seed=67&field=pigfair` | Aim high | 0–0 | Miss, still riding |

During or after a pass, tap **Film**. **Hide** folds the controls away without moving the clock.
The keyboard works with the controls hidden.

| Control | Key | What to look for |
|---|---|---|
| Film / Hide | F | Show the clock and controls, or clear them for capture |
| Pause / Resume | P | Hold the current frame with the scoreboard and caller visible |
| −1 / +1 | ← / → | Move by 1/60 of a second of film, independent of playback speed |
| Horse | H | Stride at 0.600 s |
| Exchange | X | Camera between riders at 1.050 s |
| Contact | C | Lance tips and burst at 2.700 s. The score changes too, unless somebody falls |
| Landing | L | First touch down and the score, 4.560 s normally or 3.340 s with reduced motion. Disabled without a fall |
| From start | R | Replay the resolved pass from zero, including the score before contact |

A pause, seek or replay silences the rest of this pass. The next fresh call has sound again.
In the lab, the same scene advances seeded dust and impacts in 10 ms steps, so jumping backwards
and forwards gives the same poses and debris. The [page flash gate](phone-comfort.md) can mute
the light when scrubbing rapidly. The house keeps its usual clock, controls and replay sound.
There is no film save. Advancing to the next call or changing the bout clears the film.

For the five contact outcomes use Torra against Bram on the tiltyard and **Aim high** on
seeds 67, 12, 1, 8 and 2 respectively for miss, glance, shatter, crack and unhorse. Seed 4
lands both blows. On seed 11 try `&gear=heavy.plate2.tower.oak1.low~fast.light.small.long.high&speed=2`,
then reverse those kits on seed 43. Step through contact and the end of the hold with sound off.
Check which shield breaks and that the lance point still meets it when the view changes.

For the fall, follow Bram on seed 2 from the seat through the crest, first contact with the
ground at 4.560 s, the bounce and the stars. Track his horns separately. Repeat with Reduce
motion for the fixed shot and touchdown at 3.340 s. With Iri against Aldous, compare
`&field=bridge` on seeds 15 and 2 for the two sides of the water, then `&field=stranger` on
seed 2 for the flour sacks. Try Torra against Cael on seed 2 for a hood that stays put.

For a repeatable capture, load each revision in a fresh browser context. Record the first ride
and then press **R** for a warm replay. Keep the HUD in frame. Repeat with reduced motion set
**before** loading. Record the revision, hash, input, speed, browser, HUD bounds, frame intervals
and result alongside the clips in the PR or CI artifact. Check the outcome again if the rules
change. The house game is the reference for the shipping HUD.

For exact timestamps a browser test can use the same controls directly after the call.

```js
const film = document.querySelector('.jl').film
film.seek(1050)                // pauses and draws synchronously, in film milliseconds
film.seek(film.script.contact)
if (film.landing !== null) film.seek(film.landing)
film.replay()
```

## Fields

`src/knights/joust/fields/` has one file for each kind of field. Each brings its ground, its crowd and
something to fall into, and reacts when somebody does. `fieldOf()` in `index.ts` says who rides where.

The isometric stands, rail and boats use the village cast. Each group has three cached pictures.
The first few people stand, the rest follow, then they sit again. The section seed sets the delay.
They stay seated on a glance or miss. A fall waits for the landing and [crowd sound](sound.md).
Reduce Motion keeps the seated picture and the lanterns steady.

In daylight the rider and mount cast a short shadow down the slope alongside the contact shadow
under the hooves. It is sampled before glints, turf and speed lines. At midnight the six lamps
share coordinates with their individual warm pools, leaving the road outside the light cool.

| Competition | Where | What you land in |
|---|---|---|
| The Pig Fair Tilt | Mud and hurdles, with farmers and the evicted pigs looking on | A wallow, sometimes occupied |
| The Duke's Garden Party | Gravel, hedges and topiary, with everyone in a hat | The roses. The Duke faints |
| The Grand Tourney | Sand and gold, the King and Queen, every house's banner | The royal buffet |
| Hold the Bridge | A stone bridge, with a crowd that came by boat | The river |
| The Ogre's Toll Bridge | The same, mossier, with his booth and his slippers | The river |
| The Squeaky Boots Cup | A meadow wrapped in quilts, with parents behind the rope | Pillows. A parent crosses the rope |
| Trial by Joust | A field with a magistrate's bench, and the goose on a cushion | A haystack |
| A Neighbourly Disagreement | Between two cottages, along the hedge | Somebody's cabbages |
| The Cheese Round | A barrier made of one long cheese, with cows | The cheese, which has melted |
| The Immovable Cup | Bare rock, a stone barrier and boulders | The crater the last one left |
| A Matter of Honour | A misty meadow at dawn, with two seconds and the hat | Nettles. The hat flies off |
| The Masked Stranger | Midnight, by lantern, beside a shut bakery | Flour |
| The Clash of Banners | Under a castle wall hung with colours, with the band | The drums |
| The Quarter-Day Tourney | The ordinary tiltyard | The grass |

A competition with no field of its own gets the ordinary tiltyard too.

To add one, write a `Field` (`types.ts`) from the parts in `kit.ts` and list it in `index.ts`. Keep
anything in `near` low or well off to the side, so it never hides a rider: a test checks this. A field changes
nothing about the joust itself. The view from the stands uses the same field’s ground, spectators, props and light. It also shows what the day has done to the ground: mud, soft or fast going in the lanes and the dust, and a low sun over everything. To look at one, open `#joustlab?field=pigfair&view=side` or tap Riders in the lab.

## For step A6

The house's "Reading a rival" setting (`src/knights/ui/settings.ts`) is what it passes as `words`. It stays unset
until the player picks, so bigger text turns the words on by itself.

A competition's `Entrant` has no look. Your knights and the rival houses' riders can be found again
by id, but a passing stranger (`wanderer-0` in `src/knights/tourney/field.ts`) loses theirs when the
field is drawn up. A6 needs that kept, or made again from the same seed, before a stranger can ride.
