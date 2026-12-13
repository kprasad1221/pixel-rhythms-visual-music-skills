---
name: shape-heightfield-operators
description: Use for Pixel Rhythms terrain studies, TouchDesigner TOP networks and WebGL heightfields when translating spatial kernels, isolating depth windows or testing how operator order changes ridges and valleys.
---

# Shape heightfield operators

**Listen for a boundary.** Pick two neighboring spurs with a dark saddle between them. Choose whether their tips should join, separate or respond in succession. Name one part of the image that must stay still. Work manually first.

## Build a reversible patch

1. Preserve the raw linear field and its legend. Check north, UV origin, sample spacing, height units, signed range and water. Normalize a camera depth EXR with documented near and far bounds. Confirm whether larger depth means farther or higher. Keep a copy in floating point. A camera view has occlusions and perspective.
2. Make a control mask with a soft moving window in undisturbed height. Use `1 − smoothstep(w, w + feather, abs(h − center))`. Keep feather positive. For a first gesture sweep center while holding width, camera and relief still.
3. Isolate local change with central differences at a declared texel step. For a physical slope divide by twice the world-space step. For a stylized edge intensity use a bounded gain such as `1 − exp(−gain × length(difference))`. State which you used. Try raw minus blurred height for signed detail. Keep cuts negative.
4. Distinguish spatial processing from value remapping. Choose a normalized nine-tap kernel. With bias b in [−1,1], weight the center 4, each horizontal 2(1+b), each vertical 2(1−b), and each diagonal 1. Divide by 16. Radius changes tap distance. This sparse stencil does not widen into a dense blur at large radii. Inspect for bands.
5. Shape energy with `pow(clamp((x − floor) × contrast / (1 − floor), 0, 1), 1/gamma)`. Keep floor below one and gamma positive. Use a second difference after the middle stages to locate sharp turns. Shape surviving peaks, apply the elevation window and protect water. Feed the result to a single visible destination.

## Perform an order study

Revisit Pixel Rhythms Labs’ Rocky Mountain Node and Kernels Journal. Hold input, kernel, level settings, camera and exposure identical. Disable temporal feedback and audio. Compare **Edge → Level → Kernel → second difference → peak floor** against **Edge → Kernel → Level → second difference → peak floor**. A constant field should yield no edges. Try an isolated impulse and a smooth ramp, then a real ridge. Check border handling and half-float precision before calling a thin line a feature.

Inspect the intermediate masks at the same UV. Record which side of the saddle crosses the floor, whether its quiet neighbor survives, and a difference image or fraction over a declared tolerance. A changed fraction measures sensitivity. Judge the preferred contour by eye.

## Give the gesture to music

Set a playable low and high endpoint by hand. Assign one bounded envelope or log-frequency centroid to the parameter, gate silence and expose the modulation depth. Retain the base slider and show the actual value. Preserve an off switch. Keep audio and visual history separate.

For handoff include the order, source, units, audition gesture, held controls, visible landmark, measured result and next question. Try **Rocky Mountain** and **Snowline** in [Audio Geology Study 04](https://github.com/kprasad1221/audio-geology-3js/tree/study-04-performing-the-heightfield).
