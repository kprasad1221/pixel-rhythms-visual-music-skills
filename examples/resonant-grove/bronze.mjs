// A struck tube, a hollow body and a distant overtone. Frequencies in Hz.
// Each layer is a short deterministic impulse response, with no backing track.
export const tuning=[1,6/5,3/2,9/5,2].map(x=>220*x)

export function samples(kind,key,rate=32000){
  const f=tuning[key]*(kind==='root'?.5:kind==='echo'?2:1)
  const modes={
    hand:[[1,.67,.91],[1.002,.2,.66],[2.003,.27,.65],[2.78,.052,.24],[4.06,.06,.16],[5.46,.033,.097]],
    root:[[1,.76,.63],[2,.29,.5],[3.002,.12,.27],[4.01,.032,.17]],
    echo:[[1,.71,.73],[1.003,.23,.64],[2.002,.23,.33],[3.01,.048,.22]]
  }[kind]
  if(!modes||!f)throw RangeError('voice')
  const data=new Float32Array(4*rate)
  const rise=kind==='hand'?.0032:kind==='echo'?.024:.086
  for(const [ratio,amp,decay] of modes){
    if(ratio*f>=.45*rate)continue
    const w=2*Math.PI*ratio*f/rate,loss=Math.exp(-1/(rate*decay))
    const a=2*loss*Math.cos(w),b=loss*loss
    let v=0,prior=-amp*Math.sin(w)/loss
    for(let i=0;i<data.length;i++){
      data[i]+=v
      const next=a*v-b*prior;prior=v;v=next
    }
  }
  for(let i=0;i<data.length;i++){
    data[i]*=(1-Math.exp(-i/(rate*rise)))*Math.min(1,(data.length-i-1)/(rate*.42))**2
  }
  return data
}

export function createSound(){
  let ctx,master,send,out,verb,mute=false
  const cache=new Map(),live=new Set()
  function wake(){
    if(!ctx){
      ctx=new AudioContext({latencyHint:'interactive'})
      master=ctx.createGain()
      send=ctx.createGain();send.gain.value=.24
      verb=ctx.createConvolver()
      const rate=ctx.sampleRate,ir=ctx.createBuffer(2,Math.floor(rate*3.25),rate)
      for(let c=0;c<2;c++){
        let seed=173+c
        const data=ir.getChannelData(c)
        for(let i=0;i<data.length;i++){
          const t=i/rate
          seed=Math.imul(seed,1664525)+1013904223>>>0
          data[i]=(seed/2147483648-1)*Math.min(1,Math.max(0,(t-.029)*29))*Math.exp(-t*2.01)
        }
      }
      verb.buffer=ir
      send.connect(verb).connect(master)
      const squeeze=ctx.createDynamicsCompressor()
      squeeze.threshold.value=-14;squeeze.knee.value=8;squeeze.ratio.value=7
      squeeze.attack.value=.003;squeeze.release.value=.32
      out=ctx.createGain()
      out.gain.value=mute?0:.85
      master.connect(squeeze).connect(out).connect(ctx.destination)
    }
    if(ctx.state!=='running')ctx.resume().catch(()=>{})
    return ctx.currentTime
  }
  function hush(o){
    const now=ctx.currentTime
    o.gain.gain.cancelScheduledValues(now)
    o.gain.gain.setTargetAtTime(0,now,.009)
    o.src.stop(now+.042)
    live.delete(o)
  }
  function play(events){
    for(const {key,kind,velocity,time} of events){
      const id=kind+'/'+key
      if(!cache.has(id)){
        const data=samples(kind,key)
        const b=ctx.createBuffer(1,data.length,32000)
        b.copyToChannel(data,0)
        cache.set(id,b)
      }
      const src=ctx.createBufferSource(),gain=ctx.createGain(),pan=ctx.createStereoPanner()
      src.buffer=cache.get(id)
      gain.gain.value=velocity*({hand:.246,root:.171,echo:.187}[kind])
      pan.pan.value=(key-2)*.206
      src.connect(gain).connect(pan)
      pan.connect(master);pan.connect(send)
      const o={src,gain,pan}
      while(live.size>=36)hush(live.values().next().value)
      live.add(o)
      src.onended=()=>{src.disconnect();gain.disconnect();pan.disconnect();live.delete(o)}
      src.start(time)
    }
  }
  return {
    wake,play,get time(){return ctx?.currentTime??0},
    mute(on){mute=on;if(ctx)out.gain.setTargetAtTime(on?0:.85,ctx.currentTime,.018)},
    pause(){return ctx?.suspend()},resume(){return ctx?.resume()},
    reset(){
      for(const o of live)hush(o)
      if(ctx){
        const previous=verb
        send.disconnect()
        verb=ctx.createConvolver();verb.buffer=previous.buffer
        previous.disconnect()
        send.connect(verb).connect(master)
      }
    }
  }
}
