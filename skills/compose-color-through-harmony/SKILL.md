---
name: compose-color-through-harmony
description: Translate played pitch intervals into a rotating color palette. Use when visual music needs complementary and four-color harmonies, a stable return after a rest, or different material responses to the same chord.
---

# Compose color through harmony

Choose a home pair that already belongs to the scene. In the Observatory the two poles are violet and gold. Keep the hue relationships legible when sound gets louder.

## Give the interval an angle

1. Take two positive frequencies in Hz from the instrument or a reliable score. When the faster pitch completes a cycle, the slower one has a fraction of a turn left. Multiply that fraction by 360 degrees. Treat a diameter rotated by 180 degrees as the same pair.
2. Use the shortest rotation to place a second diameter. A 3∶2 fifth gives 120 degrees, equivalent here to −60. A 4∶3 fourth gives 90. An octave gives a coincident axis. Use the result to space four paints around an authored wheel. This is a visual convention.
3. Open the second axis through changing notes. Return to one pair on a repeated pitch or a rest. Sample transitions at sound timestamps so a fast rake between display frames still counts.
4. Assign the warm side to the body of the instrument and one cool return to a different surface. Reserve the other two paints for fine detail. Modulate energy separately from hue.

## Try two stained-glass windows

Use [wheel.mjs](scripts/wheel.mjs) to choose two panes and their reflected colors. Supply monotonically ordered seconds and positive frequencies.

```js
import {Palette} from './scripts/wheel.mjs'
const pane = new Palette()
for (let i=0;i<6;i++) pane.touch(i%2?330:220,i*.32)
const {turn,split,colors} = pane.sample(2.38)
```

Read the four hex colors as two opposed pairs. `turn` and `split` are degrees. The twelve painted stops and the amount of overall rotation are studio choices. Substitute your own paints in the helper. Call `reset()` before replaying a log from the beginning.

**Compare.** At the same timestamps replace 330 with 440. The four distinct paints should collapse to two. Try 330 and 440 for a square. Wait seven seconds and check the home pair. In the Grove, compare **A D A D A** with **A G A G A**. Switch **Interval colors** off to hear the same pitches over a fixed palette.

## Source and transfer

Pixel Rhythms Labs, *Harmonic Observatory* (studio revision `3b1c107`), the diameters and transitions in `wheel.mjs`. The helper isolates played pitches from recording-specific analysis. The [public Grove study](../../examples/resonant-grove/) uses the bundled helper. [Run the checks](../../tests/resonant-grove.test.mjs) with `node --test tests/resonant-grove.test.mjs` from the collection root.
