---
name: orchestrate-earned-light
description: Carry completed colors, motifs and environmental changes between songs in a playable visual music scene. Use for cumulative builds, independent musical voices, delayed responses and a finale where earlier gestures remain visible.
---

# Orchestrate earned light

Let the player leave a mark they can find after the music changes. In the court, each jewel adds one inlay on the lip. The small targets clear for a new movement. The inlay stays, and high notes still catch the violet glass.

## Separate what lasts from what moves

- Sketch a row per voice with instrument, color, physical location, motion, time range and a quiet-state mark. Give each a recognizable shape in grayscale. Try low drum → low outward rings, brass → inward spokes, reed → rising forks, high keys → falling points.
- Give the game or instrument sole ownership of earned tiers. Send a transient on each real attack, and pass the new **absolute** tier once when a goal closes. Queue an earned echo until its audible time. Keep replay and idle motion out of the completion counter. Clear the tiers on an explicit new performance.
- Keep an unbroken transport in seconds for the hand and a local beat cursor for the current song. Read measured parts at the recording playhead including its entry offset. If the source is a stereo mix, name bands as estimates. A score or a clock is a separate input.
- Preserve a faint material change through silence. Emphasize the current lead with an independent envelope. For the last few strokes draw the room down gently, then release it from the actual musical entrance. Give each zone its own turn before repeating.

## Score a passage

Use [light.mjs](scripts/light.mjs). Specify each route as `[startBeat, travelBeats]` within the cycle. Supply one level from 0 to 1 per route.

```js
import {LightScore} from './scripts/light.mjs'
const room = new LightScore({cycle:12,routes:[[0,3.6],[4,4.35],[1.55,3.65],[6.86,3.42]]})
room.touch(3, 2.1, 1) // first completed high voice, at 2.1 seconds
const frame = room.sample({seconds:3, beat:8, parts:[.1,.2,.3,.8], lead:1})
```

Send `memory` to a persistent inlay, `gain` to exposure-limited light and the two normalized positions `front` and `attack` to local crests. Use −1 as rest. A route can have a position even while its gain is zero. Supply `arrival` from 0 to 1 to bring the ensemble forward and `drawback` from 0 to 1 for the preceding dip. Keep `still:true` for static legibility. Values saturate at the last tier. Use one instance per performance and call `reset()` to clear it.

For a recorded replay seek, call `room.restore(events, seconds)` with ordered `{pad,seconds,tier}` events on the same unbroken timeline. Rebuild before sampling even in reduced motion. For a live listener moving the song cursor, keep the hand history independent.

**Try it.** Start with a surprising color. Stop touching, switch the lead, then silence just that first channel. Its material should stay while its musical lift vanishes. Hold playback constant and compare with the memory term removed. Check a missed streak, pause, late decode, a second cycle and restart. Test at peak level with all colors together. Reduce competing halos before erasing individual voices.

## Source

Adapted from Pixel Rhythms Labs’ *Memory Basin XII, The Court Remembers*, the separate completion and lighting states in `ritual-steps.mjs` and `ritual/voices.mjs`. [Explore the earlier public rehearsal](https://github.com/kprasad1221/memory-basin-3js/tree/6f6a51def0bdca30c3afbaf0b184b6580af1efde/memory-basin). The bundled module is a portable adaptation.
