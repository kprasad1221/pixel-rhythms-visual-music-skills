// Studio pigments, in clockwise order. The mapping is a choice for this instrument.
const inks=['ad83ec','8e9fee','64bbeb','54dada','57cbd6','ebc994',
  'ffb958','ffb655','f9a363','dd8f9b','ce81bc','c389e1']
const clamp=x=>Math.min(1,Math.max(0,x))
const smooth=x=>(x=clamp(x),x*x*(3-2*x))
export function pigment(angle){
  const t=((angle%360)+360)%360/30,i=Math.floor(t),u=t-i
  const rgb=idx=>inks[idx%12].match(/../g).map(x=>parseInt(x,16))
  const b=rgb(i+1)
  return '#'+rgb(i).map((x,j)=>Math.round(x+(b[j]-x)*u).toString(16).padStart(2,'0')).join('')
}
export function axes(a,b){
  if(![a,b].every(x=>x>0&&Number.isFinite(x)))throw RangeError('pitch')
  const lag=(360*Math.abs(a-b)/Math.max(a,b))%180
  if(lag<.001||lag>179.999)return {turn:0,split:0}
  return {turn:Math.max(-84,Math.min(82,(lag-94)*(lag>94?1.83:2.33))),split:lag>90?lag-180:lag}
}
export class Palette{
  constructor(){this.reset()}
  reset(){this.last=-Infinity;this.depth=0;this.previous=null;this.start=this.end={turn:0,split:0}}
  touch(hz,now){
    if(!Number.isFinite(now)||now<this.last||!Number.isFinite(hz)||hz<=0)throw RangeError('pitch event')
    const from=this.sample(now)
    const changed=now-this.last<1.85&&this.previous!==hz
    this.depth=changed?Math.min(6,this.depth+1):1
    const axis=axes(changed?this.previous:hz,hz)
    this.start=from
    this.end={turn:axis.turn,split:axis.split*smooth((this.depth-2)/3)}
    this.previous=hz
    this.last=now
  }
  sample(now){
    const dt=now-this.last
    const move=smooth(dt/.69)
    const mix=k=>this.start[k]+(this.end[k]-this.start[k])*move
    const turn=mix('turn')*(1-smooth((dt-3.2)/3.35))
    const split=mix('split')*(1-smooth((dt-2.3)/2.12))
    return {turn,split,colors:[turn,turn+180,turn+split,turn+180+split].map(pigment)}
  }
}
