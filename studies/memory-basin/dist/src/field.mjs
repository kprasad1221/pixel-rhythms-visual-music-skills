// Distances use the water radius as one unit. The field advances independently of rendering.
export const FIELD_HZ = 60;
export const STEP = 1 / FIELD_HZ;
export const GRID = 112;
export const REPLY_DELAY = 0.46;

export class WaterField {
  constructor(size = GRID) {
    this.size = size;
    const count = size * size;
    const channel = () => new Float32Array(count);
    this.height = channel();
    this.previous = channel();
    this.wet = channel();
    this.nextWet = channel();
    this.residue = channel();
    this.nextResidue = channel();
    this.damping = channel();
    this.flowX = channel();
    this.flowY = channel();
    this.halfLife = 2.8;
    this.bytes = new Uint8Array(4 * count);
    this.running = false;
    this.steps = 0;
    for (let j = 1; j < size - 1; j++) {
      for (let i = 1; i < size - 1; i++) {
        const x = 2 * i / (size - 1) - 1;
        const y = 2 * j / (size - 1) - 1;
        const r = Math.hypot(x, y);
        const k = j * size + i;
        if (r > 0.995) continue;
        this.damping[k] = 0.985 - 0.11 * Math.max(0, (r - 0.89) / 0.11);
        // Back-trace a small tangential flow so the deposited skin can migrate at rest.
        this.flowX[k] = 0.055 * y + 0.016 * Math.sin(y * 7 + x * 3);
        this.flowY[k] = -0.055 * x + 0.016 * Math.sin(x * 8 - y * 2);
      }
    }
    this.encode();
  }

  clear() {
    for (const values of [this.height, this.previous, this.wet, this.nextWet, this.residue, this.nextResidue]) values.fill(0);
    this.steps = 0;
    this.running = false;
    this.encode();
  }

  deposit(x, y, strength = 0.8, width = 0.058) {
    if (!(strength > 0) || Math.hypot(x, y) > 1) return;
    const span = (this.size - 1) / 2;
    const cx = (x + 1) * span, cy = (y + 1) * span;
    const radius = Math.max(1.2, width * span);
    for (let j = Math.max(1, Math.floor(cy - radius * 2.8)); j <= Math.min(this.size - 2, cy + radius * 2.8); j++) {
      for (let i = Math.max(1, Math.floor(cx - radius * 2.8)); i <= Math.min(this.size - 2, cx + radius * 2.8); i++) {
        const k = j * this.size + i;
        if (!this.damping[k]) continue;
        const d2 = ((i - cx) ** 2 + (j - cy) ** 2) / (radius * radius);
        // A balanced pressure impulse travels as a ridge instead of raising the whole basin.
        const bell = Math.exp(-d2 * 0.95);
        const pressure = strength * bell * (1 - 0.85 * d2);
        this.height[k] += pressure * 0.44;
        this.previous[k] += pressure * 0.29;
        this.wet[k] = Math.min(1, this.wet[k] + bell * strength * 0.68);
        this.residue[k] = Math.min(1, this.residue[k] + bell * strength * 0.33);
      }
    }
    this.running = true;
  }

  advance() {
    if (!this.running) return;
    const n = this.size, h = this.height, prev = this.previous;
    const wet = this.wet, w2 = this.nextWet, old = this.residue, next = this.nextResidue;
    const retain = Math.pow(0.5, STEP / this.halfLife);
    let maximum = 0;
    for (let k = n + 1; k < h.length - n - 1; k++) {
      if (!this.damping[k]) continue;
      const lap = h[k - 1] + h[k + 1] + h[k - n] + h[k + n] - 4 * h[k];
      const speed = (h[k] - prev[k] + 0.285 * lap) * this.damping[k];
      prev[k] = h[k] + speed;
      const front = Math.min(1, Math.abs(speed) * 4.4 + Math.abs(lap) * 0.55);
      const wetLap = wet[k - 1] + wet[k + 1] + wet[k - n] + wet[k + n] - 4 * wet[k];
      w2[k] = Math.min(1, Math.max(front, (wet[k] + 0.023 * wetLap) * 0.946));
      const fx = this.flowX[k], fy = this.flowY[k];
      const advected = old[k] + Math.abs(fx) * (old[k + (fx > 0 ? 1 : -1)] - old[k])
        + Math.abs(fy) * (old[k + (fy > 0 ? n : -n)] - old[k]);
      const blur = old[k - 1] + old[k + 1] + old[k - n] + old[k + n] - 4 * old[k];
      next[k] = Math.min(1, Math.max(0, (advected + 0.012 * blur) * retain + 0.065 * front * (1 - old[k])));
      maximum = Math.max(maximum, Math.abs(prev[k]), w2[k], next[k]);
    }
    [this.height, this.previous] = [prev, h];
    [this.wet, this.nextWet] = [w2, wet];
    [this.residue, this.nextResidue] = [next, old];
    this.steps++;
    if (maximum < 0.00065) this.clear();
  }

  encode() {
    for (let k = 0; k < this.height.length; k++) {
      const i = k * 4;
      this.bytes[i] = Math.max(0, Math.min(255, 128 + 165 * this.height[k]));
      this.bytes[i + 1] = Math.min(255, 310 * this.wet[k]);
      this.bytes[i + 2] = Math.min(255, 285 * this.residue[k]);
      this.bytes[i + 3] = 255;
    }
    return this.bytes;
  }
}

export class FixedClock {
  constructor() { this.carry = 0; }
  update(seconds, step) {
    // Across a hidden tab or an overloaded frame, bound work and discard missed deposits.
    this.carry = Math.min(4 * STEP, this.carry + Math.max(0, seconds));
    let count = 0;
    while (this.carry >= STEP - 1e-9) {
      step(STEP);
      this.carry -= STEP;
      count++;
    }
    return count;
  }
}

export class BasinVoices {
  constructor(field) { this.field = field; this.reset(); }
  reset() { this.time = 0; this.serial = 0; this.replies = []; }
  strike(x, y, amount, angle = Math.atan2(y, x), width = 0.06) {
    this.field.deposit(x, y, amount, width);
    const id = ++this.serial;
    // Keep the parent's angle and amplitude even if playback stops before its answer.
    this.replies.push({id, angle, strength: Math.min(1, amount), start: this.time + REPLY_DELAY});
    if (this.replies.length > 48) this.replies.shift();
  }
  tick(dt) {
    this.time += dt;
    while (this.replies.length && this.time - this.replies[0].start > 1.38) this.replies.shift();
  }
}
