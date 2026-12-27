---
name: render-ornamental-detail-efficiently
description: Preserve fine ornament within a real-time triangle budget. Use for engraved frames, braided metal, mouldings or thin wires that shimmer, alias or cost more geometry than their visible size warrants.
---

# Render ornamental detail efficiently

Study the object in silhouette, then turn it across a light. Keep the features that alter the outline, reveal a gap or move independently. Put shallow chasing inside the face into a filtered texture. On the Grove harp, the rims, strings, pendants and projecting beads remain geometry.

## Separate relief from construction

1. Establish a camera range. Compare the outline at the nearest and farthest views. Keep deep undercuts and playable parts in the mesh. Record triangle submissions for the whole frame, including the mirror and effect passes.
2. Unwrap a curved band by distance along the spine. Run the second coordinate across the section. Check the inside seam and both end caps. Use whole repeat counts around a closed band.
3. Raise narrow wires into a height field. Pack two signed slopes into red and green, coverage into blue and the neighboring dark cut into alpha. Filter as data, generate mipmaps and keep the material opaque. Reconstruct the tangent frame or use mesh tangents.
4. Move a light across the surface. Metal coverage changes reflection. The dark cut shapes local contrast. Limit the slope so the weave stays readable at grazing angles.

## Try a chased cuff

Use [chasing.mjs](scripts/chasing.mjs) on a lathed cuff or arched rail. Width and height are in texels.

```js
import {chasing} from './scripts/chasing.mjs'
const tile = chasing({width:1024,height:256,braids:5})
const map = new THREE.DataTexture(tile.data,tile.width,tile.height)
map.wrapS = THREE.RepeatWrapping
map.generateMipmaps = true
map.minFilter = THREE.LinearMipmapLinearFilter
map.magFilter = THREE.LinearFilter
map.needsUpdate = true
```

Use `(rg - .5) * 1.6` for slopes. See the [surface shader](../../assets/three/workshop.mjs) for their application. Passing `tile` directly to the [harp factory](../../assets/three/harp.mjs) handles texture creation and disposal. Dispose your own texture when replacing it.

**Compare.** Hold the camera still and switch **Engraved metal** off in the Grove. The fine highlights should flatten without moving the silhouette or changing the triangle count. Watch the same edge while turning. Restore actual geometry if a missing gap or parallax becomes apparent. The switch compares shading only.

For a geometry comparison, open the [asset workshop](../../assets/three/), choose **Celestial harp**, leave **Observatory** on and keep seven strings. Toggle **Model the inlay**. The mapped version uses 49,754 triangles and the modeled version uses 191,892. Check the silhouette and all seven anchors before switching viewing distances.

## Source and transfer

Pixel Rhythms Labs, *Harmonic Observatory* (studio revision `3b1c107`), the packed map in `inlay.mjs` and the raised silhouette in `harp.mjs`. The new tile wraps across both a curved frame and spun bronze tubes. The [public Grove study](../../examples/resonant-grove/) uses the bundled helper. [Run the checks](../../tests/resonant-grove.test.mjs) with `node --test tests/resonant-grove.test.mjs` from the collection root.
