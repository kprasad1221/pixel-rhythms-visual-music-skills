---
name: choreograph-architectural-light
description: Stage musical lighting across real architecture. Use for crossing beams, low replies, raking light, overbright ensemble hits or scenes where every musical event flashes the whole room.
---

# Choreograph architectural light

Play one chime. Follow the light from an elevated lamp to the water. Hold your eye at the landing point until the low note answers from below. Leave enough darkness to recognize the return.

## Block the room

1. Choose two opposed banks and a third bank of uplights. Give every shaft a source, receiver and width in the same local space. Recompute endpoints when moving the architecture. Use the receiver to light a contact patch or ripple. Turn the camera to catch beams that stop in empty space.
2. Give each attack a timestamp in seconds. For live play, take it from the sound scheduler. For recordings, use actual onsets and their strengths. Decide which attacks qualify. In the Grove, the hand picks a bank, a root reply rises and a high echo crosses the aisle.
3. Compare the strongest main attack with the strongest answer. Let the reply temporarily reduce the lead. Keep weaker hits audible. Clear the rig on rest and replace motion with a local surface change when reduced motion is requested.

## Try a different stage

Use [lighting.mjs](scripts/lighting.mjs) to light the two ends of a footbridge. Order the fixtures left, right, under the bridge.

```js
import {lighting} from './scripts/lighting.mjs'
const cues = [
  {kind:'hand', key:0, time:0, color:'#ffc25d'},
  {kind:'root', key:0, time:.7, velocity:.8, color:'#85dcff'},
  {kind:'echo', key:1, time:2, color:'#fff0b9', answer:'#b792ea'}
]
const lamps = lighting(cues, .89, {banks:1})
```

Set `banks` to the number of lamps **per bank**. Pass elapsed seconds on each draw. Map the three groups of slots to light gains and colors, or pass them to the [light rig](../../assets/three/) with matching beam order. Slot gain defaults to zero. The helper only reads cue age. Clear the input list to reset.

**Compare.** At .89 seconds remove only the root event. The gold beam should brighten as the blue answer disappears. At 2.25 seconds both sides should cross. By 4 seconds all slots should be dark. In the Grove, switch **Crossing light** off in the field guide. Listen for the same chime and watch the rising column remain.

## Source and transfer

Pixel Rhythms Labs, *Harmonic Observatory* (studio revision `3b1c107`), the lamp placements and competing attacks in `crosslight.mjs` and the arrivals in `swell.mjs`. This version takes a caller-supplied event list. The [public Grove study](../../examples/resonant-grove/) uses the bundled helper. [Run the checks](../../tests/resonant-grove.test.mjs) with `node --test tests/resonant-grove.test.mjs` from the collection root.
