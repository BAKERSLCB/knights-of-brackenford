# Character design bible

**Knights of Brackenford · 27 December 2026**

[Printable field guide](character-design.pdf) · [Named knights](#named-knights) · [Recruits](#recruits) · [Movement](#movement) · [Combat](#combat-and-consequences) · [Making a new knight](#making-a-new-knight)

**Cover the name and compare the portrait with the rider. Can you still tell who it is?** Leon approved the [revised faces](https://github.com/ch-leon/knights-of-brackenford/pull/248) after the first miniature heads lost the likeness of the portraits. Use the portrait itself on the moving figure. The original [order sheet](chibi-order-sheet.jpg) remains a reference for bodies, armour and heraldry.

## Named knights

Every strip reads **Ready · Victory · Defeat · On foot · Mounted**. The two figures show the ready face. Tap a strip to inspect the pixels. The notes describe the current art and signature gestures.

### Pip · Squire · Compact

![Pip ready, victorious, defeated, on foot and mounted](characters/pip.png)

Blue cap, cream feather, wide grin and tufts of brown hair. Keep the eyes large and the jaw short. Pip adjusts the brim, jumps with a laugh or wipes away a tear.

### Cael · Archer · Nimble

![Cael ready, victorious, defeated, on foot and mounted](characters/cael.png)

The feather points back over a green hood. A sharp jaw, lowered brows and one raised corner of the mouth give Cael that sideways look. Cael reaches for a feather, winks over an imaginary shot or grits his teeth.

### Osric · Cleric · Balanced

![Osric ready, victorious, defeated, on foot and mounted](characters/osric.png)

Grey side tufts, one curl, heavy lids and a long nose. Leave room between the nose and the chin for the frown. Osric folds his sleeves, smiles through a blessing or rolls his eyes skyward.

### Bram · Berserker · Heavy

![Bram ready, victorious, defeated, on foot and mounted](characters/bram.png)

Curved horns, a dark nose guard and a red-brown beard give Bram a broad outline. Leave a gap in the beard for the mouth. Bram rolls his shoulders, roars with both fists up or throws his arms wide.

### Torra · Crusader · Heavy

![Torra ready, victorious, defeated, on foot and mounted](characters/torra.png)

A teal plume curls over a rounded steel helm. Keep the gold brow bar and projecting visor clear of the raised lance. Torra taps the hinge, punches the air or drops her chin towards the guard.

### Iri · Paladin · Nimble

![Iri ready, victorious, defeated, on foot and mounted](characters/iri.png)

Two silver wings frame a dark opening. Keep the cyan eyes bright against it and the gold ridge between them. Iri fastens the cape, spreads both arms like wings or lets the eyes droop.

### Hesper · Templar · Balanced

![Hesper ready, victorious, defeated, on foot and mounted](characters/hesper.png)

A flat top, straight sides, a broad gold cross and a cream collar distinguish this helm from Torra’s curved visor. Hesper puts a glove to her chest, bows in victory or folds inward in defeat.

### Aldous · Commander · Balanced

![Aldous ready, victorious, defeated, on foot and mounted](characters/aldous.png)

A gold crown sits over a mail coif. The white brows, swept moustache and pointed beard frame a very small mouth. Aldous settles his belt, salutes with a wink or lets his brows sag.

## Recruits

The following are **repeatable examples** from `makeRecruit(seed)`. They demonstrate the five expressions and all four jaw shapes. The seeds reproduce the examples in this edition of the game. New hires still come from the generator.

### Gunnild · Bright · Round jaw · Seed 181

![Gunnild ready, victorious, defeated, on foot and mounted](characters/seed-181.png)

Freckles and a feathered cap. A wide laugh gives way to tears.

### Nicola · Stern · Angular jaw · Seed 179

![Nicola ready, victorious, defeated, on foot and mounted](characters/seed-179.png)

The chin stays pointed through a toothy grin or a glum frown.

### Anselmo · Fierce · Square jaw · Seed 174

![Anselmo ready, victorious, defeated, on foot and mounted](characters/seed-174.png)

Green paint frames the eyes. The jaw opens for a roar or sets in a snarl.

### Zeb · Sleepy · Square jaw · Seed 183

![Zeb ready, victorious, defeated, on foot and mounted](characters/seed-183.png)

Keep the patch in place. The visible eye closes in contentment or looks up in dismay.

### Isolda · Wry · Long jaw · Seed 188

![Isolda ready, victorious, defeated, on foot and mounted](characters/seed-188.png)

The scar stays put under the hood. Look for a wink or a tight grimace.

- **Identity.** Hairstyle and iris colour determine the jaw and nose. Preserve the saved skin, hair, beard, marks and equipment across a hire, reload or change of house. Grey hair leaves the jaw alone.
- **Personality.** The usual expression drives the result. A rivalry can make a knight bruised, smug, nervous or furious while waiting. Keep visible bruises and decorations through the result. Closed visors show emotion through the slit.
- **Equipment.** Attach up to two visible trait items to the body or the edge of the portrait. A trophy hat carries its donor’s colours and metal. A named knight in borrowed headgear uses the generated face defined in [under.ts](../../src/art/knights/people/under.ts). Compare that version with the matching portrait.
- **Direction.** Recruits look more directly towards the viewer than the painted cast. Let the eyes glance towards the opponent. Back views rely on hair, headgear and silhouette. A helmet knocked loose travels on its own.

## Movement

![Pip’s eight victory poses, from standing through the jump and back to the ground](characters/pip-victory.png)

Pip dips, springs off both feet, opens his arms and lands. The eight frames start at **0, 110, 210, 310, 430, 720, 840 and 970 ms**. The longest hold gives the face time to register. Reduced motion holds the fifth pose, at 430 ms.

Keep the ready expression until the result appears. Replay or seek backwards to check that the rider and scoreboard reset together. A blink or shout must leave the held result readable. When two knights overlap, check the first clear frame on either side of contact.

### Bodies and shoulders

**Approved by Leon, 27 December 2026.** [Compare the two studies](https://8306cc76.brackenford-playtest.pages.dev/?shoulders#bram/victory) at half speed. In the revised version the shoulder lifts with the fist and the armour turns with the upper arm. Keep the grip on the handle or string. Let the elbow bend as the hand crosses the chest. The trailing cloth settles last.

| Watch | What should read without a name |
| --- | --- |
| [Pip](https://8306cc76.brackenford-playtest.pages.dev/?shoulders#pip/idle) | Short coat, neckerchief, springy step. He reaches up to catch his slipping cap, then stands a little taller. |
| [Bram](https://8306cc76.brackenford-playtest.pages.dev/?shoulders#bram/attack) | Broad mantle and double axe. The shoulder takes the weight, the front boot plants and the blade follows. |
| [Cael](https://8306cc76.brackenford-playtest.pages.dev/?shoulders#cael/attack) | Lean legs, leather harness and a high quiver. The bow arm steadies as the other shoulder draws back. |

Keep each knight’s own kit and tell. Give recruits the same joint movement and build their stance from their outfit and temperament. On horseback, tuck the shoulders down to the saddle’s sight line. Check both directions for clipped plumes, hidden eyes and floating reins. The study loops demonstrate intent. In the game, time the poses to the existing contest and result clocks.

## Combat and consequences

**Decided by Leon, 27 December 2026.** Keep the chunky boots, enormous eyes and tiny determined faces. Let combat be surprisingly brutal. Use exaggerated pixel-art violence and dark comedy. The joke comes from timing, absurd physics and a knight’s stubborn dignity. Give the audience a moment to see what happened before the next gag.

### Read the exchange

**Decided by Leon, 28 December 2026.** Use the [Bram and Torra study](https://fe381b18.brackenford-playtest.pages.dev/) for named knights and generated recruits. In the [roster viewer](../../clashes/README.md), hold a frame and change fighters to compare their silhouettes.

- **Block.** Let the shoulder follow the grip. Catch the edge on the actual shield rim, hold it briefly, then let the defender yield.
- **Parry.** Meet the point partway along the defending weapon. Measure both weapons from the painted grips. A short blade needs a closer step.
- **Duck.** Widen the stance, sink the hips and tuck the chin under the arc. Keep the swing moving through empty air. The blade and haft pass **in front of the forearm**, with just the knuckles wrapping over the grip. The hips start to recover while the heavy blade is still coming round.
- **Shield bash.** Coil behind the shield, push off the rear boot, then lead with the rim. Reserve this counter for a fighter carrying a shield.
- **Strike.** Read the weapon in silhouette. An axe chops, a short blade thrusts and a long blade can cut up under the helmet. Let the recoil or fall carry the weight.

### A helmet gets the last word

![Bram braces, loses his horned helmet and lands before it settles](characters/loose-helm.png)

*Timing reference drawn from Bram’s game art. In the [house joust](joust-screen.md#the-pass-from-the-stands), the helmet leaves the moving head and lands on a duck. [The melee pass](https://github.com/ch-leon/knights-of-brackenford/issues/255) uses the same pieces.*

1. **Wind up.** Plant the foot or brace in the saddle. Keep the weapon, the target and the helmet visible at phone size.
2. **Hit.** On a real impact in a fight or joust, stop the weapon briefly. Send the helmet spinning from the wearer’s head. Reveal that knight underneath on the same frame. A miss earns no flying kit. Respect fixed hoods and concealed identities.
3. **Land.** Let the body and helmet take different paths. The knight lands first. Give the helmet its own bounce. In profile, give the duck time to take a few steps as the knight sits up. A late little wobble can get the laugh. In calm motion, cut to the readable aftermath.
4. **Remember.** Replay from the original kit. Keep a lost helmet out of the rest of the fall. Only a recorded change to equipment or injury can alter the next event.

### A knight fights on

Use the [approved Bram duel](https://0f43cf94.brackenford-playtest.pages.dev/) as the reference for every named knight and generated recruit. Inspect the [roster viewer](../../damage/README.md) at the same paused frame across builds.

1. **Cut at 850 ms.** Release the arm at its moving shoulder and the actual weapon at the glove. Give the shield its own path if the knight carries one. Keep the face clear of the burst.
2. **Catch at 2150 ms.** Let the knight register the empty shoulder, lower their weight and reach across. Transfer the grip from the ground to the surviving glove on one frame. A dagger and a long sword need different reaches.
3. **Fight on.** Drive the next attack through the remaining shoulder. Keep the empty sleeve visible through the fall, recovery and final pose. The duel scripts two replies. In the [melee](melee.md#fighting-on), the record decides who strikes next.

### The shield hand

**Draft, built for [Barrow Hill](delve.md#the-hand).** It is always the shield hand. After the trade show the white binding until the smith fits a hook, an iron hand or a ladle. That fitting stays for good, even when the knight changes house. The weapon stays in the good hand. The brief injury in the melee still takes that weapon arm, so when a fitted knight catches the weapon, the fitting catches it.

- Pass the grip to `arm` and `gauntlet` in `body.ts`. In profile the shield arm is farthest away. In `iso/rider.ts` the arm nearest us carries the shield when the rider is going away.
- Strap the shield over the socket. Let the end show past the rim. In profile lift it past the horse's crest and move the aiming point with the shield. Coming towards us, pass it over the reins before the shield goes on.
- Paint the raised fitting beside the cheek with `paintFitting` in `src/art/knights/fitting.ts`. Recruits get it on their portrait. Named knights get the same picture over the fixed portrait in `likeness`. A plain string on `look.fitted` keeps the three pictures separate in the cache.

### Visual vocabulary for future injuries

| Moment | Direction |
| --- | --- |
| Equipment gives way | A weapon or shield spins out of the correct hand. Armour buckles or breaks at the strike. Clear the empty grip immediately. |
| A limb is severed | Stage hand, arm or leg loss in a short, bold silhouette. Let the dropped equipment follow its own weight. Keep the eyes and reaction legible. |
| The knight fights on | Shift the stance and guard for one-handed fighting. A wounded knight can limp, crawl or collapse according to the outcome. Never swing a weapon with a missing arm. |
| Home again | Carry permanent scars, missing eyes and limbs into the portrait, village, hiring board and saddle. Fit a wooden leg, hook or elaborate blacksmith-made prosthetic to the same joint. Adapt the gait and grip. |

**Example for a future story.** Bram loses his left arm. At the next fair he fights with a one-handed axe. Back at the forge, he tests a new iron hand, crushes the smith’s tankard by accident and quietly puts it back.

**Still open outside Barrow Hill.** Which events allow lasting injuries, their frequency, medical care, costs, eligibility and the effects of prosthetics on play. This is an art direction for future systems. Existing weeks of recovery do not imply a lost limb.

## Making a new knight

1. **Start with a silhouette.** Choose compact like Pip, nimble like Cael, balanced like Osric or heavy like Bram. Pick two features that survive village scale, such as a crest and a broad collar. Use five tones from shadow to glint for the kit. Change the cloth and trim for the house. Protect skin, metal and the colours of the named head.
2. **Paint three expressions together.** Use the same three-quarter angle, face proportions and upper-left light. Show the result in the brows, lids, mouth and head tilt. A closed helm can speak through its visor and posture. Keep the navy background clear around feathers and horns.
3. **Fit the portrait to the body.** Named portraits are 72 × 72 px palette PNGs. The packer removes the navy background. Register each pose at the neck, especially when a feather or horn shifts the centre. Current named scales range from 0.59 to 0.64. Generated heads use the portrait painter without the bust, background or props, anchored at (36, 32) at scale 0.65.
4. **Check it in play at 844 × 390.** Compare ready, victory and defeat on foot and mounted. Look for a floating chin, cropped crest, background fringe or an eye hidden by a glove, bow or lance. Try a dark complexion, an eye patch, a long beard and a closed helm. Change colours, save, reload and replay. Check reduced motion too.

## Working files

| Task | Reference |
| --- | --- |
| Character, order and build | [Roster](../../src/art/knights/roster.ts) · [Body proportions](../../src/art/knights/body.ts) · [House colours](../../src/art/knights/palette.ts) |
| Paint and attach a named head | [24 portraits](../../src/art/knights/assets/expressions/) · [Neck positions](../../src/art/knights/portraitHead.ts) · [Packing tool](../../src/art/knights/tools/fieldHeads.mjs) |
| Generate a recruit | [Recruit guide](recruits.md) · [Face shapes](../../src/art/knights/people/faceShape.ts) · [Shared head](../../src/art/knights/people/portrait.ts) · [Expressions](../../src/art/knights/people/portraitExpressions.ts) |
| Shoulder, elbow and grip | [Joint movement](../../src/art/knights/shoulders.ts) · [Pose timing](../../src/art/knights/movement/index.ts) |
| Check poses and timing | [Gestures](../../src/art/knights/gesture.ts) · [Result timing](joust-screen.md) · [Reference strip exporter](characters/render.mjs) |

Run `npm run dev` and open [the victory lineup](http://localhost:5173/#knightslab?view=roster&sheet=victory), [the hiring lab](http://localhost:5173/#recruitlab) or [Pip against Cael](http://localhost:5173/#joustlab?left=pip&right=cael&seed=2&view=iso).

After changing a named portrait, run `node src/art/knights/tools/fieldHeads.mjs` to rebuild the pixel data. Run `npx vite-node docs/knights/characters/render.mjs` to refresh the strips from the renderer. Both tools use `sharp`. Review the strips and refresh the dated PDF when the design changes. Run `npx vitest run tests/knights/fieldLikeness.test.ts tests/knights/recruitHeads.test.ts tests/knights/gesture.test.ts` to check the fit.

[Game bible and decisions](bible.md#4-platform-and-presentation) · [Play Knights of Brackenford](https://ch-leon.github.io/knights-of-brackenford/)
