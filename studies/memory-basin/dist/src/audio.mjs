import {Score, WIDTH, fromMix} from './score.mjs';
const TRACKS = {bell:'./assets/bell-iii.mp3',score:'./assets/basin-nocturne.mp3'};
const BANDS = [[40, 220], [240, 1700], [1850, 8500]];
// Measured from the packaged recording with a Blackman-windowed 2048-sample FFT.
const SCORE_RANGES = [[-59, -25], [-59, -36], [-85, -56]];
const LIVE_RANGES = [[-69, -33], [-75, -42], [-84, -55]];
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const ease = (old, target, dt, seconds) => old + (target - old) * (1 - Math.exp(-dt / seconds));

export class BandMeter {
  constructor() { this.reset(false); }
  reset(adaptive) {
    this.adaptive = adaptive;
    this.ranges = (adaptive ? LIVE_RANGES : SCORE_RANGES).map(x => [...x]);
    this.level = [0, 0, 0];
    this.slow = [0, 0, 0];
    this.nextHit = [0, 0, 0];
  }
  read(db, time, dt) {
    const hit = [0, 0, 0];
    for (let b = 0; b < 3; b++) {
      const range = this.ranges[b];
      if (this.adaptive && db[b] > -91) {
        const floorTarget = clamp(db[b] - 7, -83, -43);
        range[0] = ease(range[0], floorTarget, dt, floorTarget < range[0] ? 1.1 : 12);
        const ceiling = clamp(db[b], range[0] + 22, -14);
        range[1] = ease(range[1], ceiling, dt, ceiling > range[1] ? 0.10 : 18);
      }
      const raw = clamp((db[b] - range[0]) / Math.max(20, range[1] - range[0]));
      const drive = raw * raw * (3 - 2 * raw);
      const rise = drive - this.slow[b];
      if (drive > 0.21 && rise > [0.215, 0.17, 0.17][b] && time >= this.nextHit[b]) {
        hit[b] = clamp(0.30 + rise * 0.8 + drive * 0.22);
        this.nextHit[b] = time + [0.32, 0.27, 0.20][b];
      }
      this.slow[b] = ease(this.slow[b], drive, dt, drive > this.slow[b] ? 0.095 : 0.24);
      this.level[b] = ease(this.level[b], drive, dt, drive > this.level[b] ? 0.052 : 0.19);
    }
    return {level: this.level, hit};
  }
}

export class BasinAudio {
  constructor(player) {
    this.player = player;
    this.meter = new BandMeter();
    this.upload = null;
    this.usingFile = false;
    this.muted = false;
    this.volume = 0.73;
    this.generation = 0;
    this.source='bell';
    player.src=TRACKS.bell;
    this.resetMeter();
    this.loading=fetch('./assets/bell-iii.bin').then(r=>{
      if(!r.ok)throw new Error('No score');
      return r.arrayBuffer();
    }).then(b=>{this.score=new Score(new Uint8Array(b));}).catch(()=>{this.liveFallback=true;});
  }
  async unlock() {
    if (!this.context) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) throw new Error('This browser cannot open a live audio output.');
      this.context = new Context();
      this.track = this.context.createMediaElementSource(this.player);
      this.analyser = this.context.createAnalyser();
      this.analyser.fftSize = 2048;
      this.analyser.smoothingTimeConstant = 0.12;
      this.spectrum = new Float32Array(this.analyser.frequencyBinCount);
      this.pcm=new Float32Array(this.analyser.fftSize);
      this.cycle=new Float32Array(WIDTH);
      this.master = this.context.createGain();
      this.master.gain.value = this.muted ? 0 : this.volume;
      this.track.connect(this.analyser).connect(this.master);
      this.master.connect(this.context.destination);
      const binWidth = this.context.sampleRate / this.analyser.fftSize;
      this.bins = BANDS.map(([lo, hi]) => [Math.max(1, Math.round(lo / binWidth)), Math.min(this.spectrum.length - 1, Math.round(hi / binWidth))]);
    }
    if (this.context.state !== 'running') await this.context.resume();
  }
  async toggle() {
    await this.unlock();
    if (this.player.paused) await this.player.play();
    else this.player.pause();
  }
  mute(value) {
    this.muted = value;
    if (this.master) this.master.gain.setTargetAtTime(value ? 0 : this.volume, this.context.currentTime, 0.023);
  }
  sample(dt,lag=0) {
    if (!this.analyser || this.player.paused || this.player.seeking || this.context.state !== 'running') return null;
    if(this.player.readyState<3)return null;
    if(this.source==='bell' && this.score)return this.score.at(this.player.currentTime-lag);
    this.analyser.getFloatTimeDomainData(this.pcm);
    this.analyser.getFloatFrequencyData(this.spectrum);
    const db = this.bins.map(([lo, hi]) => {
      let sum = 0;
      for (let k = lo; k <= hi; k++) sum += Math.pow(10, this.spectrum[k] / 10);
      return 10 * Math.log10(1e-14 + sum / (hi - lo + 1));
    });
    const signal = this.meter.read(db, this.context.currentTime, dt);
    signal.midActive = db[1] > this.meter.ranges[1][0] + 3;
    return fromMix(signal,this.spectrum,this.pcm,this.context.sampleRate/this.analyser.fftSize,this.cycle);
  }
  resetMeter() { this.meter.reset(this.source!=='score');this.score?.reset(); }

  async pluck(x, z, velocity = 0.7) {
    await this.unlock();
    const ctx = this.context, now = ctx.currentTime;
    const scale = [146.832, 174.614, 220.000, 261.626, 293.665, 349.228, 440.000];
    const pitch = scale[Math.round(clamp((x + 1) * 0.5) * (scale.length - 1))] * (z < -0.43 ? 2 : 1);
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
    if (pan.pan) pan.pan.value = x * 0.70;
    pan.connect(this.master);
    const partials = [[1, 0.23, 0.85], [2.012, 0.087, 0.57], [3.82, 0.045, 0.34], [5.43, 0.018, 0.19]];
    let remaining = partials.length;
    for (const [ratio, amplitude, duration] of partials) {
      const oscillator = ctx.createOscillator(), gain = ctx.createGain();
      oscillator.frequency.setValueAtTime(pitch * ratio, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.001, amplitude * velocity), now + 0.009);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      oscillator.connect(gain).connect(pan);
      oscillator.start(now); oscillator.stop(now + duration + 0.02);
      oscillator.onended = () => {
        oscillator.disconnect(); gain.disconnect();
        if (--remaining === 0) pan.disconnect();
      };
    }
  }

  async prepareFile(file) {
    const generation = ++this.generation;
    const url = URL.createObjectURL(file);
    const probe = new Audio();
    probe.preload = 'auto';
    try {
      await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => finish(false), 15000);
        const finish = ok => {
          clearTimeout(timeout); probe.oncanplay = probe.onerror = null;
          if (ok && Number.isFinite(probe.duration) && probe.duration > 0) resolve();
          else reject(new Error('That file could not be played. Try an MP3, WAV, M4A or Ogg recording.'));
        };
        probe.oncanplay = () => finish(true);
        probe.onerror = () => finish(false);
        probe.src = url;
      });
      if (generation !== this.generation) { URL.revokeObjectURL(url); return null; }
      const previous = this.upload;
      this.upload = {url, name: file.name.replace(/\.[^.]+$/, '') || file.name};
      this.select('file');
      if (previous) URL.revokeObjectURL(previous.url);
      return this.upload;
    } catch (error) {
      URL.revokeObjectURL(url);
      if (generation !== this.generation) return null;
      throw error;
    } finally {
      probe.removeAttribute('src'); probe.load();
    }
  }
  select(source) {
    this.generation++;
    this.player.pause();
    this.usingFile = !!(source==='file' && this.upload);
    this.source=this.usingFile?'file':(source==='bell'?'bell':'score');
    this.player.src = this.usingFile ? this.upload.url : TRACKS[this.source];
    this.resetMeter();
    this.player.load();
  }
}
