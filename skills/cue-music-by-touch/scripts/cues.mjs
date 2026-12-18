// Pixel Rhythms Labs • choose a destination with a gesture, then let audio time own the cut.
export function nextBarAt(now, origin, bar, lead=.1) {
  if (![now,origin,bar,lead].every(Number.isFinite) || bar<=0 || lead<0) throw RangeError('bar grid')
  return origin + Math.ceil((now + lead - origin)/bar)*bar
}

// One stage per target count, followed by free play. Only live input calls hit().
export class CueGate {
  constructor({pads=4, needs=[1,2], run=0, gap=1.2}={}) {
    if (!Number.isInteger(pads) || pads<1 || !needs.length || !needs.every(n=>Number.isInteger(n)&&n>0) ||
        !Number.isInteger(run) || run<0 || !Number.isFinite(gap) || gap<=0) throw RangeError('score')
    this.pads=pads
    this.needs=needs.slice()
    this.run=run
    this.gap=gap
    this.reset()
  }
  reset() {
    this.earned=Array(this.pads).fill(0)
    this.enter(0)
  }
  enter(stage) {
    if (!Number.isInteger(stage) || stage<0 || stage>this.needs.length) throw RangeError('stage')
    this.stage=stage
    this.counts=Array(this.pads).fill(0)
    this.pending=null
    this.streak=0
    this.last=-Infinity
  }
  get need(){ return this.needs[this.stage] || 0 }
  get closing(){ return this.run>0 && this.stage===this.needs.length-1 && this.counts.every(n=>n===this.need) }
  expire(t){
    if (this.pending===null && t-this.last>this.gap) this.streak=0
    return this.streak
  }
  hit(i,t) {
    if (!Number.isInteger(i) || i<0 || i>=this.pads || !Number.isFinite(t) || t<this.last) throw RangeError('hit')
    this.expire(t)
    this.last=t
    let sealed=false, request=null
    if (this.pending===null && this.need) {
      if (this.closing) this.streak++
      else if (this.counts[i]<this.need && ++this.counts[i]===this.need) {
        this.earned[i]++
        sealed=true
      }
      if (this.counts.every(n=>n===this.need) && (!this.closing || this.streak>=this.run)) {
        request=this.pending=this.stage+1
      }
    }
    return {pad:i, sealed, tier:this.earned[i], request}
  }
  // Commit only at the audible boundary. A rejected load can be retried while pending.
  arrive(stage){
    if (this.pending===null || stage!==this.pending) return false
    this.enter(stage)
    return true
  }
}

// A clip is {buffer, bars, entryBar?, level?, ...}. Run at one shared BPM.
// Suspend/resume a dedicated audio context to freeze both sound and transport.
export class BarDeck {
  constructor(context, output, bpm, beatsPerBar=4) {
    if (!(Number.isFinite(bpm) && bpm>0 && Number.isInteger(beatsPerBar) && beatsPerBar>0)) throw RangeError('meter')
    this.context=context
    this.output=output
    this.beat=60/bpm
    this.bar=this.beat*beatsPerBar
    this.live=this.next=this.loading=null
    this.version=0
    this.nodes=new Set()
  }
  async cue(id,load) {
    if (id==null || this.next || this.loading!==null) return false
    const ticket=++this.version
    this.loading=id
    try {
      const clip=await load(id)
      if (ticket!==this.version) return false
      const {buffer,bars,entryBar=0,level=.7}=clip
      const duration=bars*this.bar
      if (!Number.isInteger(bars) || bars<1 || !Number.isInteger(entryBar) || entryBar<0 || entryBar>=bars ||
          !(Number.isFinite(level) && level>=0) || !buffer || !(buffer.duration+1e-6>=duration))
        throw RangeError('check clip, duration and entry bar')
      const ctx=this.context, now=ctx.currentTime, old=this.live
      const when=old ? nextBarAt(now,old.zero,this.bar) : now+.014
      const src=ctx.createBufferSource(), amp=ctx.createGain(), offset=entryBar*this.bar
      src.buffer=buffer
      src.loop=true
      src.loopStart=0
      src.loopEnd=duration
      src.connect(amp).connect(this.output)
      amp.gain.setValueAtTime(0,when)
      amp.gain.linearRampToValueAtTime(level,when+.016)
      const node={id,clip,src,amp,when,zero:when-offset,duration,level}
      src.onended=()=>{this.nodes.delete(node); src.disconnect(); amp.disconnect()}
      src.start(when,offset)
      this.nodes.add(node)
      this.next=node
      if (old) {
        const g=old.amp.gain
        g.setValueAtTime(old.level,when-.078)
        g.linearRampToValueAtTime(.32*old.level,when)
        g.linearRampToValueAtTime(0,when+.098)
        old.src.stop(when+.105)
      }
      return true
    } catch (error) {
      if (ticket===this.version) throw error
      return false
    } finally {
      if (ticket===this.version) this.loading=null
    }
  }
  // Call sync before processing input as well as before presentation.
  sync(){
    if (!this.next || this.context.currentTime<this.next.when) return null
    this.live=this.next
    this.next=null
    return this.live.id
  }
  at(t=this.context.currentTime) {
    const item=this.next && t>=this.next.when ? this.next : this.live
    if (!item || t<item.when) return null
    return {id:item.id, clip:item.clip, elapsed:t-item.when, beat:(t-item.when)/this.beat,
            seconds:(t-item.zero)%item.duration}
  }
  reset(){
    this.version++
    this.loading=this.next=this.live=null
    const now=this.context.currentTime
    for (const {src,amp,when} of this.nodes) {
      const g=amp.gain
      const level=now<when ? 0 : g.value
      g.cancelScheduledValues(now)
      g.setValueAtTime(level,now)
      g.linearRampToValueAtTime(0,now+.018)
      src.stop(now+.024)
    }
    this.nodes.clear()
  }
}
