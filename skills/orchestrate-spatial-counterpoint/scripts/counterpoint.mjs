// A hand strike, a low reply and a high reply live on the same seconds clock.
// Complete a set to answer in reverse order. Only the hand can advance a set.
export class Counterpoint{
  constructor({count=5,beat=.46}={}){
    if(!Number.isInteger(count)||count<2||count>32||!(beat>0&&Number.isFinite(beat)))throw RangeError('score')
    this.count=count;this.beat=beat;this.reset()
  }
  reset(){
    this.order=[];this.events=[];this.until=-Infinity;this.last=-Infinity;this.round=0
  }
  play(key,time,velocity=1){
    if(!Number.isInteger(key)||key<0||key>=this.count||!Number.isFinite(time)||time<this.last||
      !(velocity>=0&&velocity<=1))throw RangeError('ordered strike')
    if(!velocity)return []
    this.last=time
    const out=[]
    const add=(kind,k,at,v)=>out.push({kind,key:k,time:at,velocity:v})
    add('hand',key,time,velocity)
    add('root',key,time+this.beat*1.5,.62*velocity)
    if(time>=this.until){
      if(this.order.length===this.count)this.order=[]
      if(!this.order.includes(key))this.order.push(key)
      if(this.order.length===this.count){
        const answer=this.order.slice().reverse()
        answer.forEach((k,i)=>add('echo',k,time+(3+i)*this.beat,.64))
        this.until=time+(4+answer.length)*this.beat
        this.round++
      }
    }
    this.events=this.events.filter(e=>e.time>time-6).concat(out).sort((a,b)=>a.time-b.time)
    return out
  }
  read(now){
    const events=this.events.filter(e=>e.time<=now&&e.time>now-6)
    const age=(key,kind)=>now-(events.findLast(e=>e.key===key&&e.kind===kind)?.time??-Infinity)
    return {events,order:this.order.slice(),answering:now<this.until,
      parts:Array.from({length:this.count},(_,key)=>({
        hand:age(key,'hand'),root:age(key,'root'),echo:age(key,'echo')
      }))}
  }
}
