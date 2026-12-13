# Pixel Rhythms Memory Basin

An interactive New Atlantis sound sculpture. Start *Basin Nocturne*, open a local recording from **Sound source**, or strike the water in silence. Dragging paints a wet path and plays glass notes across a small scale. **N** plays a single note and **Space** controls the recording when the page itself has keyboard focus.

## Play and inspect

Serve `dist/` with a static HTTP server. The site includes its fonts, three material studies, original 36-second stereo score and Three.js dependency. It works offline after downloading the source. The WebGL 2 renderer and Canvas 2D projection read the same live field, gesture list and transport.

```sh
python -m http.server 8000 --directory dist
node --test tests/basin.test.mjs
```

## What the new sketch takes from the guides

The starting point was the [Visual Music Skills collection at its tested revision](https://github.com/kprasad1221/pixel-rhythms-visual-music-skills/tree/6e885c535bffda288d8725192208dbc6fa250f09).

- **Draw sound history.** A fresh 112 × 112 circular field advances at 60 steps per second. Pressure propagates through neighboring cells. The passing front deposits wetness and a second, slower field. The slow field drifts tangentially, spreads slightly, and decays with the selected half-life.
- **Tune audio-reactive motion.** A 2048-sample FFT reads three bands from the playing recording. The original score has calibrated ranges. Local tracks use adapting ranges with a minimum span. Low attacks launch wide crests, sustained mids draw a narrower wet brush, and high attacks touch the outer water. The manual glass note has a known position and excites the water once.
- **Compose visual call-and-response.** Each measured or played attack stores its time, direction and strength. Its rim reply begins 0.46 simulation seconds later. Individual particles travel along an arc and lift away from the plane. The light they cast on the vessel fades with them.
- **Design visual instrument controls.** Surface selection and the two visibility switches retain the playing passage and its history. Seeking or selecting a recording clears the field. Pausing stops new soundtrack deposits while the existing water settles. Muting the output keeps the visual performance running.

## Material lineage

The TouchDesigner brush experiment retains 0.975 of the previous frame, blurs it with a size-3 Gaussian filter, and adds an edge pass. In this vessel, the stored trace takes its own time and feeds the liquid's surface slope and refraction. A finite circular boundary replaces the tiled patch. The UI control sets the decay half-life in seconds. The redistribution of a mark across neighboring cells also affects its local brightness. [Brush study](https://app.notion.com/p/2821f16ba96280dc9d8acd6df4e173b4) · [Painting with Feedback](https://app.notion.com/p/26e1f16ba96280649356cb3a05399e59) · [PBR and feedback](https://app.notion.com/p/2781f16ba9628063948dc9309e72f2a9) · [Audio Geology · Going Deeper](https://app.notion.com/p/4111f16ba962811a9f0bea37fcfab3d3)

The Krea films supplied the resting surface detail. A quiet frame from each was projected onto a circular material map. The live water refracts that inlay and the sparks illuminate the surrounding lip. The bowl, water solver, instrument controls and original audio were built for this study. [Memory Basin 1](https://app-uploads.krea.ai/public/29404954-f518-49e8-bae1-fd2d737d02d8-video.mp4) · [Memory Basin 2](https://app-uploads.krea.ai/public/dcd47bc6-ed29-43c9-ac9b-c5b63b1e47d4-video.mp4) · [Bell Vault](https://app-uploads.krea.ai/public/282e1007-f795-4f9b-992d-720d3dcf8d50-video.mp4)

## Repeat the comparison

1. Pause the recording. Use Tidal Glass, 2.8 seconds of water memory, and both switches on. Strike a note. Listen for the attack, watch the crest move out, then follow the short answering arc around the rim.
2. Switch **Afterimage** off and back on during the tail to see the contribution from stored material. Repeat with **Rim sparks** switched off to isolate the water. The comparison controls affect what is drawn and preserve the underlying performance.
3. Play the original score from its start. Compare the opening low D with the higher glass answer near 1.28 seconds. Change material in place, or listen across the quieter passage around 17 seconds.
4. Run the tests above. A centered test impulse reaches about 0.28 basin radii at half a second and 0.55 at one second. Rendering at 30, 60 and 120 frames per second produces identical encoded fields in this controlled test. Three uneven hits give three differently spaced crests. The old field remains measurable eight seconds after one strike. The three fixed-gain diagrams in **Field notes** show samples from this solver.

The next reusable instruction is to provide a comparison that hides just the stored trace while its decay continues. That makes it possible to ask what the material remembers during the *same* note. The playhead, framing, present wave and particle timing stay available as controls for the comparison.
