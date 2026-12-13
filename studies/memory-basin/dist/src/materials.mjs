export const MATERIALS = [
  {name:'Tidal Glass', map:'glass-inlay', swatch:'tidal-glass', accent:[0.34,0.95,0.86], glint:[1,0.77,0.43], scallop:0.004, petals:7},
  {name:'Nacre Bloom', map:'pearl-inlay', swatch:'pearl-bloom', accent:[0.99,0.72,0.52], glint:[1,0.91,0.72], scallop:0.037, petals:10},
  {name:'Bell Vault', map:'bell-inlay', swatch:'bell-metal', accent:[0.46,0.80,1], glint:[1,0.75,0.43], scallop:0.012, petals:32},
];
export const WATER_RADIUS = 0.956;
export const WATER_HEIGHT = 0.051;
const fract = x => x - Math.floor(x);
const noise = n => fract(Math.sin(n * 127.13 + 31.7) * 43758.5453);

export function outline(angle, material) {
  return 1 + material.scallop * Math.cos(material.petals * angle + 0.25) + 0.0028 * Math.sin(angle * 5 - 0.6);
}

export function visitSparks(voices, look, visit) {
  const material = MATERIALS[look];
  for (const event of voices.replies) {
    const age = voices.time - event.start;
    if (age <= 0 || age > 1.36) continue;
    const count = Math.round(27 + 36 * event.strength);
    const sign = event.id % 2 ? 1 : -1;
    for (let i = 0; i < count; i++) {
      const seed = event.id * 41.7 + i, spread = noise(seed);
      const t = (age - 0.32 * i / count) / (0.46 + 0.48 * spread);
      if (t <= 0 || t > 1) continue;
      const arc = event.angle + sign * (0.46 * i / count + t * (0.55 + 0.35 * spread));
      const lift = Math.sin(Math.PI * t);
      const radius = (0.81 + 0.16 * noise(seed + 61)) * outline(arc, material);
      const high = i % 5 === 0;
      const height = WATER_HEIGHT + 0.005 + lift * (high ? 0.13 : 0.045) * (0.25 + spread) * event.strength;
      const energy = Math.min(1, t * 12) * Math.pow(1 - t, 1.6) * (0.48 + event.strength * 0.52);
      const size = (high ? 12 : 5.5) * (0.72 + spread * 0.58);
      visit(radius * Math.cos(arc), height, radius * Math.sin(arc), energy, size, high || look === 2 ? material.glint : material.accent);
    }
  }
}
