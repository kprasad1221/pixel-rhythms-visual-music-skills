---
name: choreograph-particle-routes
description: Direct audio-reactive particle paths on 3D objects, architecture and projected drawings. Use when a spark should travel, branch, curl or fall in time with music, especially for particle streams that look random, skate off the geometry or flicker at lower quality.
---

# Choreograph particle routes

Start with a visible journey. In the Stellar Tide Court a touch sends spray away from the basin, gold runs back along the walks and pairs of violet drops fall from the glass. Mute the track and trace the origin, destination and handoff with one finger. Give each family a different silhouette and a quiet interval.

1. Borrow positions from the rendered object. Use local coordinates under the same world transform. For a moving joint or displaced surface, update that transform or resample its deformation. Bake distance after nonuniform scaling. Rebuild on a shape change. Reserve space in front of text and the performer.
2. Give a single transport clock to every pass. Derive a slow drift from elapsed beats, a short front from the age of a touch, and a brighter answering crest from the phrase. Use measured energy for strength. Label a timed route as choreography. A silent input test should reveal exactly which movement is still authored.
3. Alternate outward and inward travel. For a fork, share a root and match both children’s starting positions to the split. Add a small curl proportional to `sin(πu)` so the ends meet. For a falling bead, ease height with squared distance and shorten the tail at the release point.
4. Keep a distinct core, a few halo sprites and a narrow highlight. Cap additive light with a fixed exposure test. Leave contact shadows and the silhouette readable at the loudest bar.

## Transfer the path

Use [routes.mjs](scripts/routes.mjs) with a drawing callback or preallocated Three.js point buffers. Sample the local curve by approximate arc length. Use one compiled route per filament.

```js
import {byDistance, particleRoute} from './scripts/routes.mjs'
const arch = byDistance(u => [4*u-2, 2*Math.sin(Math.PI*u), -.4*Math.sin(Math.PI*u)])
const draw = particleRoute(arch,{count:140,seed:8,tails:3,drift:.08})
function frame(beat, level, positions, alpha) {
  let n=0
  draw({beat, gain:level, front:(beat%8)/3}, (x,y,z,a)=>{
    positions[3*n]=x
    positions[3*n+1]=y
    positions[3*n+2]=z
    alpha[n++]=a
  })
  return n
}
```

Allocate up to `count × (tails + 1)` vertices. Reset the write cursor every frame. Set the draw range to the emitted count and flag the changed attributes. The callback also receives stable seed, path fraction, tail index and head index after alpha. Treat alpha as light intensity, which may exceed one. Advance `front` and `attack` from 0 to 1 and set each to −1 during rest. Reverse the route with `reverse:true`. Use `stride:3` to retain every third head with its identity intact. For reduced motion, use `still:true` and a stable gain.

**Try it.** Hold camera, passage and seed steady. Reverse just the second arch. Compare the meeting point at one beat, seek away and return, then drop two thirds of the heads. Inspect the endpoints, travel direction, skipped-frame recovery and rest. If the shape disappears, strengthen a thin continuous line under it before adding particles.

## Source

Adapted from Pixel Rhythms Labs’ *Memory Basin XII, The Court Remembers*, the particle paths in `ritual/voices.mjs`. [Explore the earlier public rehearsal](https://github.com/kprasad1221/memory-basin-3js/tree/6f6a51def0bdca30c3afbaf0b184b6580af1efde/memory-basin). The bundled module is a portable adaptation.
