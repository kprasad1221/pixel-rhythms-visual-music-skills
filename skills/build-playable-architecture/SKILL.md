---
name: build-playable-architecture
description: Turn Three.js architecture and instruments into playable controls. Use for columns, gates, strings or suspended chimes that must keep pitch order, precise touch response and keyboard access as the camera moves.
---

# Build playable architecture

Make a physical feature do the work of a control. A string can be plucked along its length. A pendant can still be hit when it swings. Decide where the player should be able to touch before detailing the model.

## Give the scene a scale

1. Arrange three to seven features along a sightline. Give each a stable index and pitch. Test the opening view and both ends of the allowable orbit. Preserve gaps where the player will reach.
2. Store the actual moving object and three local vectors for each target. Use `top` and `tip` for the hit segment and `point` for its label. Project after transforms change. Use CSS pixels relative to the display area. Keep keyboard order stable when the camera turns.
3. Compare pointer distance to the nearest part of each projected segment. Filter occluded controls with a ray or depth test in scenes with obstructions. Supply a separate accessible rail if projected targets collide or leave the screen.
4. Capture the pointer during a brush. Sample the segment between events, skip keys already played in this stroke, and clear the set on release, cancel or blur. Use one sound trigger per contact. Provide focusable buttons and shortcuts for the same pitches.

## Turn a gate into a keyboard

Use [targets.mjs](scripts/targets.mjs) with a perspective camera and an array of gateposts.

```js
import {projectTargets,hitTarget,sweep} from './scripts/targets.mjs'
const targets = posts.map((object,index)=>({
  object,index,top:new THREE.Vector3(0,3,0),
  point:new THREE.Vector3(0,1.5,0),tip:new THREE.Vector3(0,0,0)
}))
const zones = projectTargets(targets,camera,960,540)
const key = hitTarget(zones,480,270,24)
const order = sweep(zones,{x:910,y:270},{x:40,y:270},24)
```

The returned key is −1 on a miss. The last argument is a radius in CSS pixels. The helper checks the depth range and the center of the target. Your renderer owns occlusion. The [harp](../../assets/three/harp.mjs) exposes the same target shape.

**Compare.** Brush from high to low in a single pointer move. Repeat after rotation and at phone width. Each post should sound once. Press a focused button with Enter and verify one strike. A key that works only at the center of the opening view usually indicates a stale transform or mixed pixel units.

## Source and transfer

Pixel Rhythms Labs, *Harmonic Observatory* (studio revision `3b1c107`), the string sockets in `harp.mjs` and playable shafts in `colonnade.mjs`. The Grove moves the pick points with the bells. The [public Grove study](../../examples/resonant-grove/) uses the bundled helper. [Run the checks](../../tests/resonant-grove.test.mjs) with `node --test tests/resonant-grove.test.mjs` from the collection root.
