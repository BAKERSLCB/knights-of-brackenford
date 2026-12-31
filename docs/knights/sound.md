# Sound and buzz

**In the house game.** Every joust, fight and contest at `#house` plays with sound, and Settings has an on and off switch for the sound and another for the [buzz](#the-buzz-draft).
`#joustlab` plays the same sound and shares the switch. The levels were set from
measurements, not by ear, so expect to tune them once they are heard on a phone.

Everything is generated in code from tones and noise. There are no audio files to license or download.

## What a pass sounds like

1. **The charge.** Two horses gallop in from left and right, quicker and louder. A spur can put the meeting point further down the lane, giving that horse more ground to cover.
2. **The hush.** The crowd builds, then goes quiet just under half a second before the lances meet.
3. **The hit.** One sound for each outcome: a miss, a glance, a shattered lance, a cracked shield, an unhorsing.
4. **The crowd.** An "ooh" for a miss or a glance, a cheer for better. The first seats respond
   as the crowd builds, 40 ms after the released strike or 60 ms after landing. The film and
   sound use the same offsets even with the volume down.
5. **The fall.** Nobody cheers until the body lands. The armour clatters on slightly too long, and after a
   pause one last piece rolls, quickens and settles. The crowd stays out of its way.
6. **The helmet.** In profile a loose helmet rings against the ground and then the duck, which answers twice. The isometric comparison uses the original three bounces. Fixed hats skip these sounds.

**The people at the rail (draft).** In a [house joust](joust-screen.md#three-people-and-a-dog-draft), two short notes from the home supporters get an answer from the dog when their rider wins. At a loss they sigh. On a fall, wait for the last piece of armour to settle. The chant and yip share the sound switch. Neither adds a buzz.

The village has a smithy, a hen and coins, ready for a screen to use.

## At home (Draft)

Three things at home make a noise, all soft (`src/knights/ui/chimes.ts`): coins when crowns leave the chest, two
taps of a hammer when a building goes up or moves, and a stamp when a knight signs or signs again. The shell listens for the
crowns, so no page has to, and wages on the turn of a week go out in silence. Everything else stays quiet.

## The buzz (Draft)

The phone thumps with the sound, from the same cue, so the two can't drift apart. Which hits are felt, and
how hard, is a first guess until somebody has held it.

| Strength | When |
|---|---|
| Heavy | Somebody lands on the grass, a chariot is wrecked, a knight is knocked out of one |
| Medium | A cracked shield, the blow that knocks somebody off their horse or their feet, a hard hit on foot or from a beast. In a race, being rammed, ramming somebody, hitting a wreck, a cow or an axe. The stamp on a signing |
| Light | A lance in bits. In a race, a wall or a pole. A building going up |
| Tick | Making a call in any contest, and Next week |
| Win | A short happy pattern on the crowd's cheer, when it is yours who won |

A miss and a glance have nothing, so that a hit means something. In a race you feel every wreck and every knight who is
thrown out, but the smaller knocks only when your cart is in them.

- **It is never the only sign of anything.** An iPhone's browser can't do it, and neither can a desk.
- **Buzz** in Settings turns it off, and is kept with the sound and the text size. Muting the sound leaves it alone. The switch
  isn't there on a device with nothing to shake. Turning it on is a taste of it.
- **Reduce Motion** keeps the ticks and the mediums, turns a heavy one into a medium, and drops the rest.
- It stays still while the page is in the background. Cutting a film drops whatever it had booked, and a film that jumps ahead
  skips the buzz as it skips the sound. Within 110 ms of the last one, only a stronger one gets through.

The apps use the phone's own haptics through `@capacitor/haptics` (`src/fx/buzzNative.ts`), which the website's build leaves out.
On Android the plugin adds the `VIBRATE` permission, which nobody is asked about.
A browser uses `navigator.vibrate`.

### Giving a sound a buzz

A preset says how it is felt, in `presets.ts`. A screen that plays it adds nothing:

```ts
ram: { buzz: 'medium', tones: [...], noises: [...] },
```

Four have one: `shatter` is light, `crack` and `unhorse` are medium, and `thud` is heavy. Played at less than 0.7 of
its gain a preset is colour under some other sound, and isn't felt. A cue or a call can say otherwise either way:

```ts
houseAudio().playSfx('cheer', { buzz: 'win' });  // felt this time
houseAudio().playSfx('thud', { buzz: null });    // not this time
houseAudio().feel('tick');                       // no sound of its own
```

The melee, the siege, the popinjay and the odd contests have the tick already, because every call goes through `call()` in
`src/knights/ui/screens/contest.ts`. Their hits will be felt once they have sounds:
heavy for an arm coming off or somebody hitting the grass, medium for a knockdown or the ram on the gate.

## Matching hooves to the picture (#206)

`hoofPlants()` in `src/knights/joust/script.ts` uses the meeting point of the actual pass.
It works backwards from each planted hoof to the time the horse reaches that patch of ground.
Each gallop has four contacts. At a walk the diagonal pairs land together. A horse that loses
its rider keeps going. The soundtrack converts the resulting motion times to film times, so the
same hold and slow fall apply to the picture and to the hooves.

Listen to a fresh charge at 1× in the lab. Pause, seek and replay are silent in film review.
The next new call plays sound again. The house's normal replay still has sound.

## What a fight sounds like

Draft. The melee, the [Wooden Castle](siege.md), the [Popinjay](popinjay-screen.md) and the odd contests each have a `sounds.ts` with one table: what
happens, and which sounds that is. `Score` in `src/knights/sound/score.ts` turns it into a soundtrack before it plays, a beat or an arrow at a
time, so a replay sounds the same. They go quiet when paused or covered and stop when the screen closes.

- **"Sound the horn"** sounds the horn, in the melee and at the castle.
- **The crowd** gets louder as a banner comes loose, the gate goes or the flag comes down. It hushes for an arrow, a poem and an [arm](melee.md#fighting-on).
- **A drum** plays as either banner passes 80%, or the castle's flag is 70% of the way down.
- **[Gerald’s bell](beasts.md#gerald-the-unbeaten)** rings before the gate opens and when the bear bows. The clapper strikes twice.
  The pennants and the bow tell the same story with the sound off. **Draft.**
- **New for these:** `drum`, `ram`, `bowstring`, `splat`, `munch`, `burp`, `turnip`, and `whoop`, which is one person cheering on their own.

## Where it is

| File | What it holds |
|---|---|
| `src/fx/mixer.ts` | The mixer: volume, limiter, waking on the first tap, and passing each sound's buzz on. Imports nothing |
| `src/fx/buzz.ts` | The buzz: what can shake this device, and when it mustn't |
| `src/knights/ui/chimes.ts` | The few noises at home |
| `src/knights/sound/presets.ts` | Every sound, as numbers |
| `src/knights/sound/joust.ts` | When each sound happens in a pass, worked out before it plays |
| `src/knights/chariots/screen/sound.ts` | The same, for a chariot race |
| `src/knights/{melee,siege,contest}/screen/sounds.ts`, `src/knights/popinjay/sounds.ts` | Which sounds each thing in those makes |
| `src/knights/sound/score.ts` | Turns such a table into a soundtrack |
| `src/knights/sound/engine.ts` | Plays them in step with the film, and the crowd's murmur |

## Connecting a screen

```ts
const screen = openJoust(host, { ...options, audio: houseAudio() }); // the screen does the rest
houseAudio().playSfx('smithy');                                      // a one-off, anywhere
houseAudio().follow(raceSoundtrack(film));                           // any other list of sounds with a film of its own
```

`houseAudio()` in `src/knights/ui/settings.ts` is the one lot of sound, and `changeSettings({ muted })` is
the one switch. `changeSettings({ buzz })` is the buzz's. Don't open a second.

A phone speaker plays almost nothing below about 300 Hz, so every sound needs a middle or top of its own.
A test checks it.
