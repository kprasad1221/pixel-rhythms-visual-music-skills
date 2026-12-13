---
name: compose-field-memory
description: Use for Pixel Rhythms visual feedback, musical afterimages, TouchDesigner Feedback TOP systems and Three.js ping-pong textures. Build or diagnose a spatial trace that travels, decays and can be held independently of sound history.
---

# Compose field memory

Listen for the rest after a gesture. Choose a source location, a direction and the position where a trace should be visible one second later. Name the state that persists. A buffer of audio samples can recreate a phrase. A buffer of previous spatial output can carry a mark into a place the phrase has never touched.

## Give one impulse a life

1. Begin in silence with two equally sized linear float targets cleared to **zero**, independent of the background color. Protect excluded donors and receivers. Set continuous excitation to zero. Supply a single visual strike at a known fixed tick.
2. Read the previous target and write only to the other. Backtrace the donor at `uv − direction × speedPxPerSecond × dt / resolution`. Confirm UV orientation with an off-center impulse and a ramp. Reverse a signed speed once. Use explicit edge behavior. Backtracing can accumulate or lose area. Do not infer mass conservation.
3. Blend the donor with its four-neighbor mean using a bounded diffusion fraction per fixed tick. Apply retention `2^(−dt / halfLifeSeconds)` with positive half-life. Replace weaker marks using `max(decayed, input)`, or document a different bounded injection rule. A continuously open input can keep the field bright indefinitely.
4. Swap once per tick. Use a fixed simulation rate with a bounded catch-up count and a dropped-time policy. Avoid stepping on incidental renders or orbit events. Reset the clock on resume. Clear both targets on source and terrain changes. Separate Freeze, Step, Strike, Clear and the output mix. Declare what Hold stops.
5. Route a short attack into writing, a slow envelope into travel or color, and a separate control into the displayed mix. Keep a way to inspect memory directly, even at zero contribution. In a series of comparisons hold the same starting field or clear and replay the same pre-roll.

## Prove the timing

With a uniform field, zero further input, no flow or diffusion, and a one-second half-life, check values near 1, 0.5 and 0.25 at ticks 0, 60 and 120 for 60 Hz. Allow for half-float rounding. Compare equal tick counts across different render cadences. Inspect blank areas for unintended writes, water for leakage, frozen frames for drift and a cleared frame for ghosts. With transport on, measure peak and coverage separately. Diffusion, clipping and boundaries alter the peak.

For the musical test, replay a sparse hit, a pair and a long rest. Describe which trace survives before the next attack. Log start state, elapsed ticks, direction, half-life, input, what was visible and what remains uncertain. A patch file alone rarely captures a full state.

Try **Afterimage** in [Audio Geology Study 04](https://github.com/kprasad1221/audio-geology-3js/tree/study-04-performing-the-heightfield). For a contrasting Pixel Rhythms exercise, compare a broad diffusing mark with a write gate that admits only a second edge pass.
