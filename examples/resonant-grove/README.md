# The Resonant Grove

Five bronze chimes hang above a flooded colonnade. A strike sends a low note into the roots of one tree. Visit all five and the canopy plays your path home in reverse.

[![The five chimes, mirrored colonnade and flowering trees under a luminous moon during the first returning note](grove.jpg)](grove.jpg)

[**Download Resonant-Grove.html**](https://github.com/kprasad1221/pixel-rhythms-visual-music-skills/raw/refs/heads/main/examples/resonant-grove/Resonant-Grove.html) · [**Download Grove-Workshop.html**](https://github.com/kprasad1221/pixel-rhythms-visual-music-skills/raw/refs/heads/main/examples/resonant-grove/Grove-Workshop.html) · [Three.js assets and imports](../../assets/three/)

Save either HTML file and open it in a current browser with WebGL 2. Each works offline. The instrument uses Web Audio and starts on your first note. The workshop lets you turn each asset in isolation and copy its settings.

## Play a phrase

1. Press **A**. Listen for the lower answer 0.69 seconds later. Watch light climb out of the water and follow the left tree into its crown.
2. Continue with **D G F S** at your own pace. Leave space after the last note. The high answer starts 1.38 seconds later and plays **S F G D A** at 0.46-second intervals. You can keep playing over it.
3. Wait for **Begin again on any chime**. Try a different order or repeat one note several times. Only the first visit to each tree sets its place in the returning phrase. A long rest preserves the visits.
4. Press **R** and alternate **A D A D A** about a third of a second apart. Reset and try **A G A G A** at the same pace. Look for the fifth opening into four colors and the octave settling into two.

Tap the chimes, their letter marks or a branch. Start on a chime and sweep across its neighbors to play several. Drag the open sky or use **← →** to turn. **M** mutes and **R** clears the phrase and centers the view. You can also tab to a letter and press **Enter** or **Space**.

**Field guide** pauses the music. Try the same passage with one switch changed. **Reduced motion** starts with the system preference and quiets the moving beams, chimes, water and traveling light. Close the guide with **Escape** or the close button.

## Six studies from Harmonic Observatory

| Study | Where to look in the Grove |
| --- | --- |
| [Build playable architecture](../../skills/build-playable-architecture/SKILL.md) | Follow the five letter marks while turning. The same chime sockets drive picking and the layout. |
| [Choreograph architectural light](../../skills/choreograph-architectural-light/SKILL.md) | Turn **Crossing light** off to isolate the column pulses. Turn it back on to see a bank of beams give way to the answer from below. |
| [Grow luminous trees](../../skills/grow-luminous-trees/SKILL.md) | Play **D** and trace the light through the seven branches of the center tree. Its four neighbors use different seeds and silhouettes. |
| [Compose color through harmony](../../skills/compose-color-through-harmony/SKILL.md) | Switch **Interval colors** off for a fixed palette. Compare the same fifth and octave again. |
| [Orchestrate spatial counterpoint](../../skills/orchestrate-spatial-counterpoint/SKILL.md) | The chime, root and canopy have independent attacks. Change the order of the first two visits and listen to the last two echoes. |
| [Render ornamental detail efficiently](../../skills/render-ornamental-detail-efficiently/SKILL.md) | **Engraved metal** changes the surface of the bronze. The workshop also lets you compare actual geometry on the Observatory harp. |

## How the score reaches the scene

[grove.mjs](grove.mjs) connects the six portable helpers to the [five assets](../../assets/three/). The pitches are 220, 264, 330, 396 and 440 Hz. [bronze.mjs](bronze.mjs) generates the chime, lower body, high echo and room response locally. Touches and their scheduled replies run on the same audio clock. Pitch intervals set the palette and the relative speeds of two waves in the sky. These relationships come from the notes played in the instrument. There is no backing track or microphone analysis.

[lagoon.mjs](lagoon.mjs) renders the reflected view and adds slow water motion between notes. [atmosphere.mjs](atmosphere.mjs) draws the paths from chimes to trees and the glow. The camera, glow and water belong to this example. You can take the tree or any other asset into a different scene on its own.

## Run and check the source

From the repository root, start a local server.

```sh
python3 -m http.server 8000
```

Open [the instrument](http://localhost:8000/examples/resonant-grove/) or [the workshop](http://localhost:8000/examples/resonant-grove/workshop.html). Edit the module sources and reload. Run [the tests](../../tests/resonant-grove.test.mjs) with a current Node.js release.

```sh
node --test tests/*.test.mjs
```

To rebuild the two standalone files after editing, run these commands from the repository root. The only build dependency is esbuild.

```sh
npm install --prefix examples/resonant-grove --no-save --no-package-lock esbuild@0.25.10
node examples/resonant-grove/pack.mjs
```

The automated checks cover the score, pitch relationships, geometry, light timing, projected targets, generated tones and offline files. Browser checks included taps, a sweep, keyboard play, pause and resume, resetting during a reply, narrow screens and both local files. The pictured reply at 1540 × 924 submitted 473,038 triangles, including the reflection pass. That is a frame sample. Counts vary with the view and whether the mirror refreshes. The renderer lowers its resolution after sustained slow frames.

A Pixel Rhythms Labs study by Keshav Prasad, adapted from *Harmonic Observatory* (studio revision `3b1c107`). [Collection license](../../LICENSE) · [Three.js r186 license](vendor/LICENSE-three.txt)
