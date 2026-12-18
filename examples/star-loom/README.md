# Star Loom

[**Download Star-Loom.html**](https://github.com/kprasad1221/pixel-rhythms-visual-music-skills/raw/refs/heads/main/examples/star-loom/Star-Loom.html) · [Back to the collection](../../README.md)

A musical instrument for four fingers. Open the saved file in a current browser with Web Audio. If GitHub displays code, use **Download raw file**, then open the saved HTML locally. No packages or sound files are required.

![The colored dial and answering outer filaments during The convergence](orbit.jpg)

*Detail of the final movement, sampled from the drawing code 4½ beats after the entrance. The colored arcs around the dial are a record of what you played.*

## Play a phrase

1. **First light.** Tap Rain, Reed, Brass and Glass in any order, or use **A S D F**. Let a note ring. A completed color travels out to the corresponding wing. Repeating the same note changes the sound without completing a different star.
2. **Glass garden.** The music changes at a bar line. Play each star twice. Once all eight marks are filled, play four quick notes with less than 1.45 seconds between them. If you rest, you keep the filled rings. Only the quick run starts over.
3. **The convergence.** Play freely. Choose a previously unlocked title to hear that passage again. Return to the furthest unlocked title to resume the build. Pause freezes both clocks. Restart clears the whole performance.

Switch **Keep light** off and back on. The comparison suppresses the collected arcs and quiets the supporting voices in the drawing. The score, hand sounds and progress are unchanged. Try a keyboard, a narrow screen and your system’s reduced motion setting.

## Take one part with you

| What to change | Start here | Try this |
| --- | --- | --- |
| Particle route | [Guide](../../skills/choreograph-particle-routes/SKILL.md) · [Code](../../skills/choreograph-particle-routes/scripts/routes.mjs) | Replace an orbit with an arch. Reverse the second answer at the same beat. |
| Color memory | [Guide](../../skills/orchestrate-earned-light/SKILL.md) · [Code](../../skills/orchestrate-earned-light/scripts/light.mjs) | Give the glass a lasting highlight and remove its transient. Compare the two. |
| Progression | [Guide](../../skills/cue-music-by-touch/SKILL.md) · [Code](../../skills/cue-music-by-touch/scripts/cues.mjs) | Set the closing run to zero. Delay the next load by two bars. |
| Hand sounds | [Guide](../../skills/voice-musical-touches/SKILL.md) · [Code](../../skills/voice-musical-touches/scripts/accents.mjs) | Keep the melody, change the final chord and play into its downbeat. |
| Physical controls | [Guide](../../skills/anchor-playable-controls/SKILL.md) · [Code](../../skills/anchor-playable-controls/scripts/controls.mjs) | Bring two anchors together until the pads need a rail. |

## What drives the light

[score.mjs](score.mjs) synthesizes three four-bar arrangements at 108 BPM. The music starts on a user gesture. Each part has its own amplitude trace, measured over the previous 90 ms of its looping samples before the final mix. These values weight the four families of particles. The hand accents follow a separate path. The chart supplies the pitch of each touch at the source playhead.

[loom.mjs](loom.mjs) owns the performance. Completed rings persist as tiers of material light. Each new section starts a twelve-beat traveling phrase while the music loops every sixteen beats. Listen for the same sweep landing on a new chord. The path timings are composed. The amount of light follows the parts. [sky.mjs](sky.mjs) projects the paths onto Canvas and renders shorter particle lists on narrow screens.

## Work from the modules

From the repository root, run `python -m http.server 8000` and open [the source example](http://localhost:8000/examples/star-loom/). Edit the modules. The single-file edition contains the same source bundled for local use. With Node 20 or newer, rebuild it and run the checks from the root.

```sh
node examples/star-loom/pack.mjs examples/star-loom/Star-Loom.html
node --test tests/star-loom.test.mjs
```

The packer understands this example’s named imports and exports. The tests cover the score, scheduling, geometry, light, layout and input logic. Listen through the transitions in a browser before judging the mix.

Music, drawing and code by Pixel Rhythms Labs. The [MIT license](../../LICENSE) travels with the single-file edition.
