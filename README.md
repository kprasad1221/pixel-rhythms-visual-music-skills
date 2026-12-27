# Pixel Rhythms · Visual Music Skills

How do you make one part of a world answer another in time with music? These are free, forkable studies from **Keshav Prasad / Pixel Rhythms Labs**, drawn from experiments in Unity, TouchDesigner, and Three.js. Each skill opens with a musical or design problem, shows how a finished study handled it, and gives you something to try in your own scene.

## Play The Resonant Grove

[![Five hanging bronze chimes, flowering trees and luminous arches reflected in water](examples/resonant-grove/grove.jpg)](examples/resonant-grove/)

[**Download Resonant-Grove.html**](https://github.com/kprasad1221/pixel-rhythms-visual-music-skills/raw/refs/heads/main/examples/resonant-grove/Resonant-Grove.html) · [**Download Grove-Workshop.html**](https://github.com/kprasad1221/pixel-rhythms-visual-music-skills/raw/refs/heads/main/examples/resonant-grove/Grove-Workshop.html) · [Six studies and source](examples/resonant-grove/) · [Three.js asset library](assets/three/)

Open the saved Grove file in a browser with WebGL 2. Play **A D G F S** and let go. Each chime sends a lower note through the roots. The canopy returns **S F G D A** an octave above your hand. Try the same five in a different order.

The Grove brings six techniques from *Harmonic Observatory* into a new instrument. Open the workshop to turn a luminous tree, marble colonnade, celestial harp, light rig or band of galactic dust. Each comes with a live example you can copy into your own Three.js scene. Both downloads run offline.

## Compare Audio Geology

[![Three renders of Audio Geology at 5.75 seconds showing the original material, a palette change, and two traveling crests](https://raw.githubusercontent.com/kprasad1221/audio-geology-3js/299344d0280ceaf665dc98fa11e67f24786225d1/docs/currents-counterpoint/bell-vault-5.75s.jpg)](https://github.com/kprasad1221/audio-geology-3js/blob/299344d0280ceaf665dc98fa11e67f24786225d1/docs/currents-counterpoint/bell-vault-5.75s.jpg)

*Audio Geology, Currents. Same track, playhead, and camera in all three panels. On the right, a silver crest travels into older terrain while a gold reply travels back toward the present.* [See the study and its A/B notes.](https://github.com/kprasad1221/audio-geology-3js/blob/299344d0280ceaf665dc98fa11e67f24786225d1/README.md#currents-comparison)

## Start with a piece

[**Play Audio Geology**](https://audio-geology.shudoof.chatgpt.site) · [**Enter Jellyfish Palace**](https://pixel-rhythms-jellyfish-palace.shudoof.chatgpt.site) · [**Explore Living Particles and its motion studies**](https://github.com/kprasad1221/Living-Particles-3js/blob/c654ae403c5bece4822dd38024228c1fc468acd4/README.md#what-v03-changes)

| If you’re trying to… | Start here |
| --- | --- |
| Give a gesture a recognizable answer, overlap, and rest | [Compose visual call-and-response](skills/compose-visual-call-and-response/SKILL.md) |
| Make quick sound feel like light, weight, or drifting water | [Tune audio-reactive motion](skills/tune-audio-reactive-motion/SKILL.md) |
| Show where sound has been through terrain, ripples, or trails | [Draw sound history](skills/draw-sound-history/SKILL.md) |
| Give a water tap a pitched sound and a lingering wet trace | [Play water memory](skills/play-water-memory/SKILL.md) |
| Make a complex visual instrument inviting to play | [Design visual instrument controls](skills/design-visual-instrument-controls/SKILL.md) |
| Send sparks down an arch or braid light between two anchors | [Choreograph particle routes](skills/choreograph-particle-routes/SKILL.md) |
| Let each earned color keep answering when the music changes | [Orchestrate earned light](skills/orchestrate-earned-light/SKILL.md) |
| Unlock another piece by playing and bring it in on a bar line | [Cue music by touch](skills/cue-music-by-touch/SKILL.md) |
| Tune a bell, reed or water drop to the chord under the hand | [Voice musical touches](skills/voice-musical-touches/SKILL.md) |
| Keep controls, labels and touch targets attached to moving objects | [Anchor playable controls](skills/anchor-playable-controls/SKILL.md) |
| Turn a row of pillars or suspended chimes into a keyboard | [Build playable architecture](skills/build-playable-architecture/SKILL.md) |
| Let crossing beams give way to a reply from below | [Choreograph architectural light](skills/choreograph-architectural-light/SKILL.md) |
| Carry a pulse along branching wood into a flowering crown | [Grow luminous trees](skills/grow-luminous-trees/SKILL.md) |
| Use played intervals to separate and reunite a palette | [Compose color through harmony](skills/compose-color-through-harmony/SKILL.md) |
| Hear a phrase return from another part of the room | [Orchestrate spatial counterpoint](skills/orchestrate-spatial-counterpoint/SKILL.md) |
| Keep a carved silhouette while reducing the cost of fine inlay | [Render ornamental detail efficiently](skills/render-ornamental-detail-efficiently/SKILL.md) |

## Play Star Loom

[![A brass sun threaded with four colored orbits in the last movement of Star Loom](examples/star-loom/orbit.jpg)](examples/star-loom/)

[**Download Star-Loom.html**](https://github.com/kprasad1221/pixel-rhythms-visual-music-skills/raw/refs/heads/main/examples/star-loom/Star-Loom.html) · [Workshop and source](examples/star-loom/) · [Checks](tests/star-loom.test.mjs)

Open the saved HTML file in a browser. Touch **Glass** first, or press **F**. Let go. Listen for the high note, then follow the violet light onto the outer orbit. Play the other three stars. At the next bar the small rings clear and the colored dial stays lit. Switch **Keep light** off and on to compare the same music with and without those traces.

Star Loom brings five techniques from *Memory Basin XII* into a different instrument. Its three passages and four touch sounds are synthesized locally. It needs no server, recordings, account or installation. The [earlier public Memory Basin rehearsal](https://github.com/kprasad1221/memory-basin-3js/tree/6f6a51def0bdca30c3afbaf0b184b6580af1efde/memory-basin) documents the court that led to this study.

## Try the eight-second duet

Download or clone this repository. From its root, run:

```sh
python -m http.server 8000
```

Open [Reed Duet on localhost](http://localhost:8000/skills/compose-visual-call-and-response/examples/reed-duet/). Press **Play**. A bank of reeds bends from left to right. Gold seeds lift in the opposite direction one beat later. Switch between **Every reply** and **Leave a rest** during bar two. The soundtrack keeps playing so you can judge what the missing visual answer does to the next entrance. Drag the playhead to compare a single instant. The demo synthesizes its own music and runs locally with no downloads after cloning.

## Bring a skill into your project

**Working by hand?** Read any skill as a short workshop. Follow its listening or viewing exercise in your own tool. Each identifies a source study and gives you a public example to try.

**Building in Three.js?** Copy the modules in [assets/three](assets/three/) together and pass your own Three.js namespace to a factory. Each object has a group you can place, a method to update it from your own clock and a way to release its resources.

**Working with a coding agent?** Copy the entire folder of the skill you want into your project and point the agent at its `SKILL.md`. For example: *“Read the call-and-response skill. In my existing scene, let a bank of windows answer a passing train. Keep the camera and soundtrack fixed, and give me a way to compare the answer on and off.”* The first skill includes the score module used in both Living Particles and Currents.

## Share a variation

If you take a study somewhere new, [open an issue](https://github.com/kprasad1221/pixel-rhythms-visual-music-skills/issues) with a clip or playable link. What did you keep, what did you change, and where in the passage can someone see or hear the difference? A pull request with a reusable technique and a small example is welcome. See [how to contribute a study](CONTRIBUTING.md).

## Credits and reuse

Living Particles grew from a Unity study using SineVFX’s Living Particles pack and an interest in *Tetris Effect*. Audio Geology began as a TouchDesigner terrain system. Jellyfish Palace translates a Krea / H3 film and Daydream soundtrack into a playable Three.js hall. The public studies linked above credit their source material.

The guides and code in this collection are free to use and adapt under the [MIT license](LICENSE). The score module preserves its [upstream notice](skills/compose-visual-call-and-response/scripts/LICENSE). The Grove and its workshop include [Three.js r186 and its MIT notice](examples/resonant-grove/vendor/LICENSE-three.txt). Linked music, films, artwork, and third-party assets retain their respective owners’ terms.
