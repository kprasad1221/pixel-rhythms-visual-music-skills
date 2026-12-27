# Three.js assets from Harmonic Observatory

[**Download Grove-Workshop.html**](https://github.com/kprasad1221/pixel-rhythms-visual-music-skills/raw/refs/heads/main/examples/resonant-grove/Grove-Workshop.html) · [Play The Resonant Grove](../../examples/resonant-grove/) · [Public exports](index.mjs)

Open the saved workshop in a WebGL 2 browser. Choose one of the five objects, drag to turn it and press **Play light**. Change the slider to see how the form, triangle count and import example change together. **Observatory** selects the original family of forms for the tree, colonnade and harp.

[![An asymmetrical gilt harp with seven strings, blue stones and a chased band in the asset workshop](harp.jpg)](harp.jpg)

## Use a tree in another scene

Copy the `.mjs` files in this directory together. Keep the [MIT notice](../../LICENSE). The factories use the Three.js namespace you pass in. This example assumes an existing scene, render loop and a project that resolves `three`. The [workshop source](../../examples/resonant-grove/workshop.mjs) shows the equivalent with local ES modules.

```js
import * as THREE from 'three'
import {createLuminousTree} from './assets/three/index.mjs'

const tree = createLuminousTree(THREE, {
  form: 'observatory', height: 6, seed: 31, leaf: '#df8bc5'
})
scene.add(tree.group)

// Call on each frame with seconds since the last note.
function lightTree(age) {
  const u = Math.max(0, age / 1.2)
  tree.update({
    color: '#ffbc70',
    front: u <= 1 ? u : -1,
    gain: u <= 1 ? Math.sin(Math.PI * u) : 0,
    after: Math.min(u * u, 1) * Math.exp(-Math.max(0, age - 1.2))
  })
}

// When removing the tree, call tree.dispose().
```

The host owns the clock, camera, audio, canvas and renderer. Each factory returns a Y-up `group`, an `update` method and a `dispose()` method that detaches the group and releases its geometry, materials and generated textures. Positions are local scene units, angles are radians and indices start at zero. Pass hex colors or CSS color strings. Start with gains between 0 and 1. The custom shaders provide their own soft reflections and visible light. You can use the objects without a lighting setup or environment map.

## Choose a form

| Factory | Construction options | Live input and anchors |
| --- | --- | --- |
| [createLuminousTree](tree.mjs) | Set `branches`, `height`, `spread`, `curve`, `foliage` and `seed`. The Observatory form uses seven fixed branch paths. | `update({front, gain, after, color})` moves light from root (0) to tip (1). Use `routes[i].getPointAt(u)` or `buds` to attach another effect. |
| [createMarbleColonnade](colonnade.mjs) | Supply `count` and `spacing` or a ground `plan` of [x, z] pairs. Choose `height`, `radius` and `arches`. The Observatory form adds carved capitals. | `update(i, {front, gain, after, color})` lights one shaft. Use `feet` and `lamps` for paired light sources and receivers. |
| [createCelestialHarp](harp.mjs) | Set `strings`, `width` and `height`. Try `chimes: true` for hanging tubes, or `form: 'observatory'` for the [carved case](case.mjs). | `update(i, {gain, color, swing})` lights a course. Swing applies to chimes. Each entry in `targets` carries an object and local top, tip and center points. |
| [createArchitecturalLights](light.mjs) | Supply `beams` with `from` and `to` triples, optional `width` and `tint`. Set `level: 0` to start dark. | `update(cues, onLand)` takes one {gain, color} per shaft. Use the optional callback `(index, end, gain, color)` to light the receiving surface. |
| [createGalacticDust](light.mjs) | Set `count`, `seed`, `width`, `thickness` and `inclination`. | `update({cycle, pair: [3, 2], gain, colors, still})` sweeps two waves over fixed points. One cycle advances the waves by three and two turns. |

For instance, use two pillars as light sources. Add the arch and rig to the same parent so the local coordinates match.

```js
import {createMarbleColonnade, createArchitecturalLights} from './assets/three/index.mjs'

const arch = createMarbleColonnade(THREE, {count: 2, spacing: 5})
const rig = createArchitecturalLights(THREE, {
  beams: arch.lamps.map((p, i) => ({
    from: p.toArray(), to: arch.feet[1 - i].toArray(), width: 0.6
  }))
})
scene.add(arch.group, rig.group)
rig.update([{gain: 1, color: '#ffbe61'}, {gain: 0.4, color: '#b599ff'}],
  (i, end, gain, color) => arch.update(1 - i, {gain, color}))
```

The beams draw luminous shafts. They affect other materials through the callback. To move the light in time, feed the rig [events from the light study](../../skills/choreograph-architectural-light/SKILL.md). The other skill folders are optional too.

## Compare the two seven-string harps

In **Celestial harp**, leave **Observatory** on and set **strings** to 7. Turn the instrument a little and switch **Model the inlay** on and off. The mapped case submits 49,754 triangles. The modeled case submits 191,892. Compare the inside edge of the blue band and the silhouette along the tall arm. The seven strings keep the same endpoints.

Those counts describe the isolated harp in one pass. A second camera or a reflection can draw the mesh again. Use [the detail study](../../skills/render-ornamental-detail-efficiently/SKILL.md) to make the choice for your own viewing distance.

Adapted from Pixel Rhythms Labs’ *Harmonic Observatory*, studio revision `3b1c107`. Tested with the WebGL renderer in [Three.js r186](../../examples/resonant-grove/vendor/LICENSE-three.txt). The library is procedural and has no runtime file requests beyond the modules you import.
