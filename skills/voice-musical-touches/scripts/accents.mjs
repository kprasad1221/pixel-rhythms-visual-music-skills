// Pixel Rhythms Labs • supply a chart in the incoming clip's own timeline.
// One MIDI row per bar, one column per pad. Repeat short charts explicitly.
export function voiceAt(chart,seconds,bar,pad,{lookAhead=.045, gap=Infinity, strength=1, echo=false}={}) {
  if (!Array.isArray(chart) || !chart.length || ![seconds,bar,lookAhead,strength].every(Number.isFinite) ||
      bar<=0 || seconds<0 || lookAhead<0 || strength<0 || !Number.isInteger(pad) || pad<0) throw RangeError('voicing')
  const row=Math.floor((seconds+lookAhead)/bar)%chart.length
  const midi=chart[row]?.[pad]
  if (!Number.isFinite(midi) || midi<0 || midi>127) throw RangeError('missing MIDI pitch')
  const gain=.15*Math.min(1.2,strength)*(gap<.14 ? .64 : gap<.26 ? .82 : 1)*(echo ? .29 : 1)
  return {row,midi,hz:440*2**((midi-69)/12),gain}
}

// Four distinct exciters over a stable note. The third harmonic dies first.
// Bake into an AudioBuffer once per timbre and note, or mix into a loop.
export function strikeSamples(hz,voice=0,rate=32000) {
  if (!Number.isFinite(hz) || hz<=0 || !Number.isInteger(rate) || rate<8000 ||
      hz>=rate*.45 || !Number.isInteger(voice) || voice<0 || voice>3) throw RangeError('voice')
  const [attack,body,second,third,air,bend] = [
    [420,10,.54,.13,.06,-2.1], // droplet
    [610,15,.09,.49,.33,0],   // hollow reed
    [910,22,.32,.42,.66,0],   // brushed rim
    [150,5.9,.59,.04,.02,0]   // glass
  ][voice]
  const samples=new Float32Array(Math.ceil(rate*6/body))
  let seed=314+voice, prev=0, peak=0
  for (let k=0;k<samples.length;k++) {
    const t=k/rate, a=t*hz*2*Math.PI+bend*Math.exp(-78*t)
    const noise=(seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1
    const v=Math.sin(a)*Math.exp(-body*t)
      + (hz*2<rate*.46 ? second*Math.sin(2*a)*Math.exp(-1.6*body*t) : 0)
      + (hz*3<rate*.46 ? third*Math.sin(3*a)*Math.exp(-3.1*body*t) : 0)
      + air*(noise-prev)*Math.exp(-75*t)
    prev=noise
    const end=Math.min(1,(samples.length-1-k)/(.028*rate))
    samples[k]=(1-Math.exp(-t*attack))*v*end**2
    peak=Math.max(peak,Math.abs(samples[k]))
  }
  for (let k=0;k<samples.length;k++) samples[k]*=.86/Math.max(peak,1e-6)
  return samples
}

export function touchBank(ctx,output,limit=10) {
  if (!Number.isInteger(limit) || limit<1) throw RangeError('polyphony')
  const cache=new Map(), live=new Set()
  function stop(src,t) {
    const g=src.level.gain
    g.cancelScheduledValues(t)
    g.setValueAtTime(src.startAt>t ? 0 : g.value,t)
    g.linearRampToValueAtTime(0,t+.012)
    src.stop(t+.015)
    live.delete(src)
  }
  function play(note,voice,at=ctx.currentTime) {
    const key=voice+'/'+note.hz
    if (!cache.has(key)) {
      const data=strikeSamples(note.hz,voice,ctx.sampleRate)
      const b=ctx.createBuffer(1,data.length,ctx.sampleRate)
      b.copyToChannel(data,0)
      if (cache.size>=64) cache.delete(cache.keys().next().value)
      cache.set(key,b)
    }
    const src=ctx.createBufferSource(), level=ctx.createGain()
    src.buffer=cache.get(key)
    src.level=level
    src.startAt=at
    level.gain.value=note.gain
    src.connect(level).connect(output)
    src.onended=()=>{ live.delete(src); src.disconnect(); level.disconnect() }
    if (live.size>=limit) stop(live.values().next().value,ctx.currentTime)
    live.add(src)
    src.start(at)
  }
  return {play,reset(){ for(const src of live) stop(src,ctx.currentTime) }}
}
