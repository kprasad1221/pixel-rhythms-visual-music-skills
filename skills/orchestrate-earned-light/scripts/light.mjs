// Pixel Rhythms Labs • motion is a sample of transport time, never a frame counter.
const unit = x => Math.max(0, Math.min(1,x))
const ease = x => (x=unit(x), x*x*(3-2*x))

export class LightScore {
  constructor({routes, cycle=12, tiers=[0,.34,.51,.66,.82]}) {
    if (!(Number.isFinite(cycle) && cycle>0) || !routes.length || !routes.every(([start,span]) =>
        Number.isFinite(start) && start>=0 && Number.isFinite(span) && span>0 && start+span<=cycle) ||
        tiers.length<2 || tiers[0]!==0 || !tiers.every((x,i)=>Number.isFinite(x) && x<=1 && (!i || x>tiers[i-1])))
      throw RangeError('light score')
    this.routes = routes.map(r=>r.slice())
    this.tiers = tiers.slice()
    this.cycle = cycle
    this.reset()
  }
  reset() {
    this.lanes = this.routes.map(()=>({tier:0, previous:0, since:-Infinity, tap:-Infinity}))
  }
  // For a recorded performance, rebuild at a seek from time-ordered touches.
  // Call this on seeks only. Live listening seeks can leave current earns intact.
  restore(events, seconds) {
    if (!Number.isFinite(seconds)) throw RangeError('seek')
    this.reset()
    for (const event of events) {
      if (event.seconds>seconds) break
      this.touch(event.pad,event.seconds,event.tier)
    }
  }
  // Supply an absolute tier. Re-reading a completed target cannot double credit.
  touch(i, seconds, tier=this.lanes[i]?.tier) {
    const v=this.lanes[i]
    if (!v || !Number.isFinite(seconds) || !Number.isInteger(tier) || tier<0) throw RangeError('touch')
    v.tap=seconds
    if (tier<=v.tier) return
    v.previous=this.memory(v,seconds)
    v.tier=Math.min(tier,this.tiers.length-1)
    v.since=seconds
  }
  memory(v, seconds) {
    return v.previous + (this.tiers[v.tier]-v.previous)*ease((seconds-v.since)/.68)
  }
  // 'seconds' keeps moving across songs. 'beat' may restart on a new downbeat.
  // parts[] are current normalized levels. The travel schedule is authored.
  sample({seconds,beat,parts=[],lead=-1,arrival=0,drawback=0,still=false}) {
    if (![seconds, beat, arrival, drawback].every(Number.isFinite)) throw RangeError('time or mix')
    const phase=((beat%this.cycle)+this.cycle)%this.cycle
    const full=unit(arrival)
    return this.lanes.map((v,i)=>{
      const memory=still ? this.tiers[v.tier] : this.memory(v,seconds)
      const [start,span]=this.routes[i], u=(phase-start)/span
      const front=still || u<0 || u>1 ? -1 : u
      const weight=Math.max(memory,full,i===lead ? .76 : 0)
      const energy=Number.isFinite(parts[i]) ? unit(parts[i]) : 0
      const age=seconds-v.tap
      const attack=still || age<0 || age>1.12 ? -1 : age/1.12
      const wave=front<0 ? 0 : Math.sin(Math.PI*front)**2
      const body=still ? .62*weight : .18*memory+weight*(.105+.46*energy+.36*energy*wave)
      const tap=attack<0 ? 0 : .73*(1-attack)**2
      const gain=unit((body+tap)*(still ? 1 : 1-.55*unit(drawback)))
      return {memory,tier:v.tier,front,attack,gain,energy}
    })
  }
}
