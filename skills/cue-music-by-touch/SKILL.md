---
name: cue-music-by-touch
description: Build gesture-driven song selection, progression and bar-aligned Web Audio transitions. Use when pads, repeated taps or completed zones should unlock the next piece without cutting off the current phrase or losing the player's progress.
---

# Cue music by touch

Choose a short, audible promise for the first touch. Let each subsequent selection change the music itself. In Memory Basin the reed, bronze and glass movements have different density, attack and register. A shared meter keeps the passage playable.

1. Map the score. Record tempo, first real downbeat, bars, entry bar, loop seam, tonal center, level and audible role for each recording. Verify the decoded sound. Cut silence and encoder padding at the source. For different meters, rubato or a pickup, use explicit cue points and a separate incoming grid.
2. Map the hand. For direct selection, send the requested ID straight to the deck. For a build, count only eligible physical attacks. Keep a held pointer, generated notes, a recorded loop and a drum analyzer out of the counter. Give each attack an immediate accent. Change the target hint immediately, then the song name and lighting on the audible boundary.
3. Keep progress in the foreground while decoding. Preload one likely successor. Keep playing the current piece while a slower request loads. Choose the next safe bar **after** decoding. Keep one pending destination. On failure expose a retry with that same ID, keeping earlier completions.
4. Share the transport. Schedule buffer starts and fades on Web Audio time. Read the source position for harmony or analysis and the elapsed beat for the current choreography. Check both before processing input and painting a frame.

## Wire it

Use [cues.mjs](scripts/cues.mjs) with a dedicated, gesture-unlocked AudioContext and an output node connected to the mix. Provide `load(id)` returning `{buffer,bars,entryBar,level}` after decoding. Supply whole bars on a common tempo grid starting at zero. The deck loops the whole clip after the first entry. Pass your own clip metadata, such as a chord chart, alongside these fields.

```js
import {CueGate,BarDeck} from './scripts/cues.mjs'
const game = new CueGate({pads:4, needs:[1,2], run:4, gap:1.2})
const deck = new BarDeck(context, master, 108)
async function open() { await context.resume(); await deck.cue(0,load) }
function sync() {
  const id=deck.sync()
  if (id!==null) game.arrive(id)
  return deck.at()
}
async function strike(index) {
  const song=sync()
  playAccent(index,song)
  if (!song) return
  const event=game.hit(index,context.currentTime)
  showProgress(event)
  if (event.request!==null) await deck.cue(event.request,load)
}
```

Call `open` on the first gesture and `sync` each frame. The initial buffer starts 14 ms ahead. During that interval `deck.at()` returns null. To count the first gesture, prepare clip zero, call `open()`, then process that hit exactly once with the prepared entry chord and `game.hit`. Do not wait for a render frame to sound it. Catch load errors at the UI boundary. Retry with `deck.cue(game.pending,load)` if pending is non-null and the prior load failed. Duplicate requests return false. Stage zero is a valid ID. Use `game.expire(context.currentTime)` to clear a lapsed closing run between touches. Set `run:0` to advance as soon as all targets fill. The last stage supports free play. Call `context.suspend()` and `resume()` for a dedicated transport. For a restart use both resets and clear outstanding accent voices.

**Rehearse it.** Hold a target through a bar. Hit at the last moment before a bar, delay a decoder by two bars and restart during a pending load. Check that one eligible strike adds one mark, a retry never charges it twice, and the old load cannot start after reset. Listen through a complete loop. If the grid drifts, repair the clip or grid before tuning fades.

## Source

Adapted from Pixel Rhythms Labs’ *Memory Basin XII, The Court Remembers*, the progression and audio transport in `ritual-steps.mjs` and `vault-player.mjs`. [Explore the earlier public rehearsal](https://github.com/kprasad1221/memory-basin-3js/tree/6f6a51def0bdca30c3afbaf0b184b6580af1efde/memory-basin). The bundled module is a portable adaptation.
