---
name: orchestrate-spatial-counterpoint
description: Compose spatial counterpoint from live notes, delayed voices and an ordered response. Use when players should recognize their own phrase returning across water, branches, lights or other parts of a scene.
---

# Orchestrate spatial counterpoint

Let the player recognize a phrase by where it returns. In the Grove the hand sounds at the bronze tube, a lower voice reaches a root and a higher voice retraces the first visits in reverse.

## Assign each sound a place

1. Give each voice a region, direction and release. First separate them without color. Try a low ripple traveling outward, a short vertical strike and a high trail rising into the distance.
2. Get the time of a touch from the audio clock. Write the attack and any scheduled answers into one log. Schedule the audible parts as soon as they are known. Draw only events whose time has arrived.
3. Record first visits independently from repeated attacks. Complete a set once. Let the hand keep playing during its reply without earning the same ending twice. Decide which mark will remain in silence.
4. Use the age of a voice for the crest, not a count of rendered frames. If using measured stems, keep their gain separate from the authored delays. Check the voice in isolation before opening the ensemble.

## Try three resonators

Use [counterpoint.mjs](scripts/counterpoint.mjs) with three instruments arranged around a pool. Times and beat lengths are in seconds.

```js
import {Counterpoint} from './scripts/counterpoint.mjs'
const stage = new Counterpoint({count:3,beat:.5})
const events = [2,0,2,1].flatMap((key,i)=>stage.play(key,i*.6))
const state = stage.read(3.35)
```

Schedule the returned events once. Each has `key`, `time`, `kind` and `velocity` from 0 to 1. The first echo arrives at 3.3 seconds on key 1. The next keys are 0 and 2. Read `state.parts[key]` for the age of the most recent hand, root and echo. Missing voices have age `Infinity`. The helper retains six seconds of recent events plus pending answers. For a long seek, replay the ordered inputs into a new instance. Cancel pending audio in your host when calling `reset()`.

**Compare.** Swap the first two visits, leave every timestamp fixed, and follow the last two replies. Omit a key entirely. The closing answer should disappear while the lower replies remain. Pause halfway through a return and listen for duplicate attacks on resume.

## Source and transfer

Pixel Rhythms Labs, *Harmonic Observatory* (studio revision `3b1c107`), the touch order in `tides.mjs` and independent voices in `concert.mjs`. The Grove schedules synthesized replies directly from the hand. The [public Grove study](../../examples/resonant-grove/) uses the bundled helper. [Run the checks](../../tests/resonant-grove.test.mjs) with `node --test tests/resonant-grove.test.mjs` from the collection root.
