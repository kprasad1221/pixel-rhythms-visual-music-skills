---
name: voice-musical-touches
description: Design Web Audio tap sounds that support a changing score. Use for pitched pads, hand percussion, chimes and delayed replies that clash with the recording, crowd the bass or build up during rapid play.
---

# Voice musical touches

Give each control a familiar material and let its pitch move with the music. Play the same touch at the quietest and busiest bars. Listen for masking around the bass, a doubled melody, a metallic tail across the chord change, or a second attack that sounds like an extra player.

## Start with the chord under the hand

1. Read the bass and upper voices from actual audio or the composer's chart. Check the entry bar and the turnaround separately. Keep one column per pad. Move to nearby chord tones when harmony changes. When harmony is uncertain, audition a short unpitched accent until you can verify a stable tone.
2. Match timbre to gesture. Keep a fast dry onset for each pad. In the basin, the droplet bends quickly into tune, wood opens into air, bronze decays to a brushed edge and glass holds a quiet upper tone. Vary the excitation and decay while holding pitch steady for repeated notes.
3. Use the recording's time for pitch. Move a late resonance into the next harmony by a few milliseconds if the listening test calls for it. Keep the attack under the finger. Re-evaluate a scheduled echo at its landing time, including any song switch.
4. Leave headroom for a chord. Shorten overlapping tails and soften fast repeats. Match level by ear against each recording, bound simultaneous voices and inspect the master at maximum play density. Keep effects and music on separate gains.

## Try a voicing

Use [accents.mjs](scripts/accents.mjs) with a Web Audio output bus. This example uses D minor, B-flat and A7. Replace the chart for another piece. Pitch rows repeat after the last row. Supply an explicit row for every bar where a cadence varies.

```js
import {voiceAt,touchBank} from './scripts/accents.mjs'
const chart=[[62,65,69,74],[62,65,69,74],[58,62,65,74],[64,67,69,76]]
const sounds=touchBank(ctx,accentBus,8)
const note=voiceAt(chart,sourceSeconds,4*60/108,pad,{gap:secondsSinceLastHit})
sounds.play(note,pad,ctx.currentTime)
```

Use `voiceAt` with a zero-based pad, elapsed **source** seconds, seconds per bar and optional `lookAhead` (default 45 ms). Pass `echo:true` to soften a reply. For a half-beat reply get the landing time, read the deck at that time, then pass its chart and position. If a transition is still decoding, queue the pad and landing time. Resolve the pitch just before scheduling, after the incoming boundary is known. For the first few milliseconds before the very first buffer starts, use the prepared entry chord. Choose a timbre from 0–3 independently of the chart column. Render a dry buffer with `strikeSamples(hz,timbre,rate)` for offline comparison. Call `sounds.reset()` on restart.

**Compare.** Solo the pad, restore the track, then compare a fixed pitch with the charted version at the same playhead and level. Test a hit just before the turnaround, a rapid four-pad sweep and a quiet rest. A bounded sample peak does not establish comfortable mix balance.

## Source

Adapted from Pixel Rhythms Labs’ *Memory Basin XII, The Court Remembers*, the bar charts and four exciters in `bell-drum.mjs`. [Explore the earlier public rehearsal](https://github.com/kprasad1221/memory-basin-3js/tree/6f6a51def0bdca30c3afbaf0b184b6580af1efde/memory-basin). The bundled module is a portable adaptation.
