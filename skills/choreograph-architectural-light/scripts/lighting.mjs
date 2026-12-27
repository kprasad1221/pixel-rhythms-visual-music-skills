// Slots are opposing banks followed by uplights. The caller owns their physical anchors.
export function lighting(events,now,{banks=2,still=false}={}){
  if(!Number.isInteger(banks)||banks<1)throw RangeError('banks')
  const slots=Array.from({length:3*banks},()=>({gain:0}))
  if(still)return slots
  const voices=[null,null]
  function offer(lane,e,age,span,scale){
    if(age<0||age>=span)return
    const gain=scale*(e.velocity??1)*Math.min(1,age/.13)*Math.cos(Math.PI*.5*age/span)**2
    if(gain>(voices[lane]?.gain??0))voices[lane]={...e,gain}
  }
  for(const e of events){
    const age=now-e.time
    if(e.kind==='hand')offer(0,e,age,1.78,1)
    if(e.kind==='root')offer(1,e,age,.99,.81)
    if(e.kind==='echo')offer(0,e,age,1.45,1.38)
  }
  const [call,reply]=voices
  for(let i=0;i<banks;i++){
    if(call){
      const k=(call.key%2)*banks+i
      const strength=(1-.65*(reply?.gain??0))*call.gain*(i===call.key%banks?1:.54)
      slots[k]={gain:strength,color:call.color}
      if(call.kind==='echo')slots[(k+banks)%(2*banks)]={gain:strength*.7,color:call.answer}
    }
    if(reply)slots[2*banks+i]={gain:reply.gain*(i===reply.key%banks?1:.46),color:reply.color}
  }
  return slots
}
