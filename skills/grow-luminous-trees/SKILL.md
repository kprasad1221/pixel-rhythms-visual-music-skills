---
name: grow-luminous-trees
description: Build sculpted, responsive trees, coral, roots or branching veins in Three.js. Use when a traveling pulse must follow modeled wood, reach the correct buds and leave a softer canopy glow.
---

# Grow luminous trees

Choose one root and one far bud. Trace a continuous route between them before placing any particles. A branch that turns behind the trunk should carry its light behind the trunk too.

## Grow a route

1. Lay out root, waist, fork and terminal knots. Gather several roots into a common waist. Offset neighboring forks in depth. Vary radius as well as curvature. Inspect the silhouette from the front and a quarter turn.
2. Sweep a tapered section along each curve using a transported frame. Sample by distance. Save normalized distance from 0 to 1 in a vertex attribute. Keep the grain and the illumination in that frame. Make short grafts inherit the parent distance where they start.
3. Reuse the paths for buds and motion. Have separate random streams for foliage and wood. A cheaper crown should keep the composition and musical destinations intact. Under nonuniform scaling, resample in world space when travel speed must be constant in metres.
4. Send the attack from the root. Keep the crest bright until it arrives. Let light gather at the tips, then release the crown on a longer clock.

## Change the plant

Try a two-pronged coral with [sap.mjs](scripts/sap.mjs). Supply the age of a note in seconds and a normalized location on the path.

```js
import {sap,atDistance} from './scripts/sap.mjs'
const wave = sap(.81, {delay:.15, travel:1.32, tail:2.7})
const fork = atDistance(wave,.5)
const polyp = atDistance(wave,1)
```

Use `gain` and `front` for the moving band and `after` for buds. The [Three.js tree](../../assets/three/tree.mjs) accepts this object directly through `tree.update(wave)`. Use `still:true` to suppress travel. Supply `Infinity` as the age at rest. No event history is stored.

**Compare.** At .81 seconds the fork should be bright and the tip quiet. At 1.47 the crest has reached the tip. Stop the attack and inspect the crown at 2.1 and 5 seconds. Then halve the leaf density with the same seed. A drifting bud or a slash across empty air reveals a placement error.

## Source and transfer

Pixel Rhythms Labs, *Harmonic Observatory* (studio revision `3b1c107`), the shared paths in `tree.mjs` and `canopy.mjs`. The Grove gives five separate trees their own delayed low voices. The [public Grove study](../../examples/resonant-grove/) uses the bundled helper. [Run the checks](../../tests/resonant-grove.test.mjs) with `node --test tests/resonant-grove.test.mjs` from the collection root.
