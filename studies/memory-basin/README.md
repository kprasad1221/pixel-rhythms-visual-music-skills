# Memory Basin II · Cymatic Ink

A New Atlantis instrument by Pixel Rhythms Labs. A drum stroke crosses the vessel. A held note folds the same inlay in place. When the music stops, the light retreats before the engraving springs back.

[First playable checkpoint](https://github.com/kprasad1221/pixel-rhythms-visual-music-skills/tree/checkpoint/memory-basin-v1/studies/memory-basin) · [Eight seconds of Tidal Glass](plates/after-sound.mp4) · [Compare the three surfaces](plates/three-surfaces.jpg)

![Tidal Glass just after 0:40 in Bell Vault III](plates/tidal-glass.jpg)

## Play the study

From this directory, serve `dist` with a static HTTP server. There is no build step or external asset dependency.

```sh
python -m http.server 8000 --directory dist
```

Open http://localhost:8000/ and choose **Play from 0:38**. This jumps to the layered passage in Bell Vault III. The other play button uses the current playhead. **Sound source** also offers the original Basin Nocturne and local recordings. Local audio stays in the browser. Drag across the basin or press **N** for the original glass voice. **Space** toggles playback when the page itself has focus.

1. Open **Visual voices**, choose **Clear voices**, enable **Melody**, then restart at 0:38. Watch where the bright fold catches the existing rings.
2. Add **Kick**. A second, circular disturbance moves independently. Listen across 0:55, when the low drums recede but the keys continue.
3. Add **Arpeggio** to turn the flow along the folds. Restore the full ensemble and change surface without rewinding.
4. Pause. Toggle **Afterimage** off and back on. The stored surface decays even while hidden. Change **Water memory** to retime the residue. **Particles** controls both the water lights and the delayed rim reply to a hand-played note.

Switching a visual voice stops new contributions from that part. Existing water is allowed to settle. Seeking and switching sound source clear the two fields. Mute changes the sound output only.

## How the image remembers

The three inlays are projected film stills. The live water moves geometry, bends sampling coordinates, changes the local reflection and transports light. The circular modes are an artistic model of cymatics. They do not predict the measured resonant frequencies of a particular bowl.

| Voice | Measured or estimated input | Material operation |
| --- | --- | --- |
| Sub-bass | Bass stem, 28–120 Hz | Filter with 210 ms attack and 480 ms release to lift a broad dome |
| Kick | Prominent 35–130 Hz peaks in drums | Deposit one balanced impulse at the center of the original pressure solver |
| Pad | Smoothed energy of other instruments and keys | Lower roughness where the wet glaze collects |
| Melody | Dominant partial and signed waveform of keys | Blend order 3, 5 and 7 circular modes and pull a luminous elevation window over the relief |
| Arpeggio | Positive spectral change above 460 Hz in keys | Advect residue and carry image coordinates along the gradient tangent |
| Hi-hats | Bright drum transients above 5.6 kHz | Perturb the normal with fine features already present in the image |
| Release | Difference between a slow peak follower and receding harmonic energy | Extend feedback retention during the release |

The four source parts are bass, drums, keys and other. Several rows are musical interpretations of those signals. There is no isolated reverb bus or note transcription. Nocturne and local files use live Web Audio spectrum and waveform estimates from the mix.

- **Score.** `dist/assets/bell-iii.bin` is 7,200 rows at 60 Hz. Each row has eight unsigned bytes for bass, kick, pad, key energy, pitch, flux, high drum attacks and release, followed by 32 signed-cycle samples stored as offset bytes. The player reads the recording clock, interpolates continuous values and consumes each onset once. No assumed tempo or free-running beat clock drives the sculpture.
- **Pressure.** `field.mjs` preserves the 112 × 112 water solver and manual strikes. Notes still answer at the rim after 460 ms.
- **Paint.** `ink.mjs` aligns cycles, filters them across neighbouring samples and time, and projects them onto a 144 × 144 disk. R stores current height, G the fresh contour, B older signed relief and A wet glaze. Each step backtraces the current and mixes 9% of a three-by-three Gaussian into history before decay and deposit. The half-life control sets the base retention. Diffusion, current and musical release change the local result.
- **Light.** `threads.mjs` places 1,250 stable particle sites in the water. Pressure and ink gradients attract and turn them. Their speed blends the material's accent toward gold. A broad, short reflection and a bright core share the same position. This is a local optical approximation. The Canvas fallback projects the same simulation using a simpler lighting calculation.
- **Film references.** [Memory Basin 1](https://app-uploads.krea.ai/public/29404954-f518-49e8-bae1-fd2d737d02d8-video.mp4) · [Memory Basin 2](https://app-uploads.krea.ai/public/dcd47bc6-ed29-43c9-ac9b-c5b63b1e47d4-video.mp4) · [Bell Vault](https://app-uploads.krea.ai/public/282e1007-f795-4f9b-992d-720d3dcf8d50-video.mp4)

## Verify or rebuild

```sh
node --test tests/*.test.mjs
```

The tests cover pressure propagation, decay, silence, phase alignment, equal-level waveform changes, pitch, replay, switches, particle contact and the presence and absence of recorded attacks. The preview plates are offscreen OpenGL ES captures of the study's geometry and shaders. The clip runs 0:38–0:44 followed by two seconds of settling. The comparison sheet shows rest, three instants from the same phrase, then two seconds after pausing at 0:41.

The precomputed analysis and playback mix are included. To regenerate the analysis, use Python with NumPy, SciPy and FFmpeg and the aligned 120-second exports named `bell-bass.flac`, `bell-drums.flac`, `bell-keys.flac` and `bell-other.flac`. The original stem recordings are kept separately.

```sh
python tools/score.py --stems /path/to/exports
```

Bell Vault III is a Pixel Rhythms Labs study made with Daydream. The source films were made with Krea. Three.js and font notices are included with the respective assets.
