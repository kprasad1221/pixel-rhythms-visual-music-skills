---
name: anchor-playable-controls
description: Attach accessible, interactive UI to projected 3D instruments and animated canvas objects. Use for clickable orbs, diegetic labels, moving touch zones, reactive inscriptions or mismatches between a visible control and its hit area.
---

# Anchor playable controls

Make the target a detail of the object. In Memory Basin a jewel carries its own mark, the short ring describes this song's task, and a separate arc on the lip shows what the court remembers. Keep one current instruction near the hand. Give it a place to settle when the hand stops.

## Attach input to the same picture

1. Sample the actual moving anchor after deformation and camera updates. Transform from object to world, project into the camera viewport and convert to local CSS pixels. For a viewport filling its overlay use `x=(ndc.x+1)*width/2` and `y=(1-ndc.y)*height/2`. Account for letterboxing and cropping. Test depth, occlusion and the near plane. Use the same projection as the fallback renderer.
2. Place one native button per pad on a pointer-transparent overlay and enable pointer events on the buttons. Center the painted jewel and hit area on the same point. Keep focus visible. Use unique marks, stable keyboard equivalents, readable names and accessible progress. Keep a persistent live region for important changes. Avoid announcing each frame.
3. Reserve a readable rail for collisions or off-screen anchors. Offer a separate control area when the scene is too small. Use a stable layout through camera transitions. If a target becomes irrelevant, remove it from the active set. In a free-looking mode, keep controls out of the drag path.
4. Give a hit one inscription with a short life. Replace the last inscription when the next arrives. Let a small traveling glint suggest the next target. Under reduced motion show a static mark and readable instruction. Keep sound, timing and earned progress unchanged.

## Bind one performance

Use [controls.mjs](scripts/controls.mjs) with square buttons, each at least 44 CSS pixels across. Use a dedicated container without scaling or use the matching inverse transform. Re-run layout on resize, camera or object motion.

```js
import {padLayout,bindPads} from './scripts/controls.mjs'
const dispose=bindPads(buttons,['a','s','d','f'],strike)
function place(points,width,height) {
  const {items,rail}=padLayout(points,width,height,{size:56})
  buttons.forEach((b,i)=>{
    b.style.left=items[i].x+'px'
    b.style.top=items[i].y+'px'
    b.style.transform='translate(-50%,-50%)'
  })
  overlay.classList.toggle('rail',rail)
}
```

Pass local `{x,y}` or `{visible:false}` for each intended control. Match CSS dimensions exactly. The rail preserves order and can wrap. For held gestures add pointer capture and release on cancel, loss of capture and blur. Use a single owner for hits. The helper handles immediate pointerdown, semantic click and unmodified shortcut keys. Pass a focused container as the optional fourth argument to scope shortcuts. Run `dispose()` before remounting.

**Try it.** Move the camera with one target under your finger. Test a narrow viewport and a high pixel ratio. Complete a round by keyboard alone, try text entry and focus recovery, then repeat at reduced motion. Verify that a press and its browser click count once, a hidden target cannot score and the permanent mark survives the next song.

## Source

Adapted from Pixel Rhythms Labs’ *Memory Basin XII, The Court Remembers*, the moving targets and inscriptions in `jewels.mjs`. [Explore the earlier public rehearsal](https://github.com/kprasad1221/memory-basin-3js/tree/6f6a51def0bdca30c3afbaf0b184b6580af1efde/memory-basin). The bundled module is a portable adaptation.
