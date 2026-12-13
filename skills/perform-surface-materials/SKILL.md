---
name: perform-surface-materials
description: Use to animate PBR surfaces or displace color with depth, slopes and music in TouchDesigner or Three.js. Apply to experiments where an artist needs to distinguish changing pigment, reflected light, emissive light and geometric movement.
---

# Perform surface materials

Choose a landmark that can stay legible through a musical phrase. Try a mineral vein below a bright snow lip. Decide what the audience should see first and which silhouette must stay fixed.

## Separate four answers to a sound

| Intent | Intervention | Discriminating check |
| --- | --- | --- |
| Wet stone | Threshold a filtered map and lower local roughness before computing specular light | Orbit a fixed mask. Inspect the roughness map and look for a moving highlight. |
| Embossed edge | Perturb the shading normal using signed neighboring mask differences | Check grazing light and a fixed skyline. |
| Moving pigment | Offset color texture coordinates after classifying materials | Follow two nearby flecks on opposite slopes and check a stationary waterline. |
| Luminous vein | Add radiance through a soft gate in linear space | Compare shadow and sunlight at fixed exposure with emission disabled. |

Start with zero displacement, zero emission and all previous musical layers bypassed. Match camera, light and tone mapping on the dry reference. Verify one row at a time. Wet darkening and an artistic sky reflection are separate choices. Expose or document them when judging a wet look. Roughness alone does not store history.

## Build a controllable brush

1. Keep data maps linear. Decode satellite or painted color appropriately. Record the axis convention and coordinate space of any normal map. For image or EXR fields, remap finite values, inspect discontinuities, and preserve the valid-data mask.
2. Try blur → soft threshold → directional emboss. A sweep can make different regions become reflective at different moments. Inspect flat areas and protect edges using a feather wide enough to avoid flicker. Use material cues, lighting and color separately.
3. Sample the height gradient from the immutable field. Derive downhill as −g / max(epsilon, length(g)). Turn it a quarter turn for contour motion. With backtraced sampling use donor = uv − direction × pixels / resolution. Verify the sign on a ramp. Keep flat ground quiet. Clamp image edges and reject donors across protected water or depth discontinuities. State when a control changes only the satellite contribution.
4. Normalize perturbed normals, keep roughness above a small positive floor and check bright highlights for clipping. Preserve the base material assignments. Watch for crawling grain at distance and compare a close and a wide framing.
5. Choose endpoints by hand. Map sustained energy to threshold, a shorter articulation to emboss, or a bipolar phrase to pigment travel. Introduce one at a time and listen for a rest. Disable unavailable destinations when an imported map lacks color.

## Capture the finding

Hold a phrase. Make a dry / processed pair under identical light, then orbit while the audio stays paused. Include one mask, one close material detail and one silhouette. Describe where the cue survives and what remains ambiguous.

For transfer, use Pixel Rhythms Labs’ **Wet stone** and **Pigment tide** in [Audio Geology Study 04](https://github.com/kprasad1221/audio-geology-3js/tree/study-04-performing-the-heightfield). Carry the same comparison back into Animating Materials and TOP Displacement RGB Image.
