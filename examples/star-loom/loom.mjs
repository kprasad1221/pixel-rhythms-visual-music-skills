import {CueGate,BarDeck} from '../../skills/cue-music-by-touch/scripts/cues.mjs'
import {touchBank,voiceAt} from '../../skills/voice-musical-touches/scripts/accents.mjs'
import {LightScore} from '../../skills/orchestrate-earned-light/scripts/light.mjs'
import {padLayout,bindPads} from '../../skills/anchor-playable-controls/scripts/controls.mjs'
import {compose,bpm,titles} from './score.mjs'
import {createSky} from './sky.mjs'

const el=s=>document.querySelector(s)
const tones=['#70d8ff','#6ef2be','#ffc073','#d3a1ff']
const names=['Rain','Reed','Brass','Glass'], keys=['A','S','D','F']
const symbols=[
  '<path d="M4 13 Q8 8 14 13 T24 13 T34 13 M4 20 Q8 15 14 20 T24 20 T34 20 M8 27 Q12 23 17 27 T29 27"/>',
  '<path d="M19 34V13M19 4C36 14 30 26 19 29C8 26 2 14 19 4ZM19 24L12 16M19 20L25 13"/>',
  '<circle cx="19" cy="19" r="7"/><path d="M19 2V9M19 29V36M2 19H9M29 19H36M8 8L12 12M26 26L30 30M8 30L12 26M26 12L30 8"/>',
  '<path d="M19 2Q16 17 4 19Q16 21 19 36Q22 21 34 19Q22 17 19 2Z"/><circle cx="29" cy="8" r="1.5"/><circle cx="9" cy="30" r="1.5"/>'
]
const pads=names.map((name,i)=>{
  const b=document.createElement('button')
  b.className='pad'
  b.style.setProperty('--ink',tones[i])
  b.innerHTML='<span class="glass"><svg viewBox="0 0 38 38" aria-hidden="true">'+symbols[i]+'</svg></span><span class="name"><b>'+keys[i]+'</b>'+name+'</span>'
  el('#instrument').append(b)
  return b
})
const songs=titles.map((title,i)=>{
  const b=document.createElement('button')
  b.className='song'
  b.innerHTML='<span>'+['I','II','III'][i]+'</span> '+title
  b.addEventListener('click',()=>{if (!paused && deck && gate.stage>=i) book(i)})
  el('#movements').append(b)
  return b
})
const dots=[...document.querySelectorAll('#pulse i')]
const hold=el('#hold'), memory=el('#memory'), prompt=el('#prompt')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const sky=createSky(el('canvas'),tones)
const gate=new CueGate({needs:[1,2],run:4,gap:1.45})
const lights=new LightScore({tiers:[0,.49,.86],cycle:12,routes:[[0,4.4],[3.5,4.5],[1.6,4.1],[6.3,4.5]]})
const clips=[],factory={createBuffer:(numberOfChannels,length,sampleRate)=>new AudioBuffer({numberOfChannels,length,sampleRate})}
let ctx,deck,bank,paused=false,showMemory=true,last=-Infinity,error='',ready=false,booked=null
let recent=-1, visible=-1, layout, size
const prepare=i=>clips[i]??=compose(factory,i)
function start() {
  if (!ctx) {
    ctx=new AudioContext()
    const mix=ctx.createGain(), safety=ctx.createDynamicsCompressor()
    mix.gain.value=.85
    safety.threshold.value=-6
    safety.ratio.value=5
    mix.connect(safety).connect(ctx.destination)
    bank=touchBank(ctx,mix,10)
    deck=new BarDeck(ctx,mix,bpm)
  }
  if (ctx.state!=='running') ctx.resume().catch(fail)
  paused=false
  hold.disabled=false
  if (!ready) {ready=true;book(0)}
}
function fail() {
  error='Sound unavailable · Restart to try again'
}
function book(id) {
  if (booked!==null) return
  booked=id
  deck.cue(id,prepare).catch(fail)
}
function sync() {
  if (!ready) return
  const id=deck.sync()
  if (id===null) return
  visible=id
  booked=null
  gate.arrive(id)
  if (gate.pending!==null) book(gate.pending)
}
function strike(i) {
  try {
    start()
    sync()
    const now=ctx.currentTime
    const song=deck.at()
    const hit=(visible<0 || visible===gate.stage) ? gate.hit(i,now) : {tier:gate.earned[i], request:null}
    const note=voiceAt(song?.clip.chart || prepare(0).chart,song?.seconds || 0,deck.bar,i,
      {gap:now-last,strength:hit.sealed?1.14:1})
    bank.play(note,i)
    lights.touch(i,now,hit.tier)
    recent=i
    last=now
    if (hit.request!==null) book(hit.request)
    buttonState()
  } catch {fail()}
}
bindPads(pads,keys,strike)
hold.onclick=()=>{
  if (paused) start()
  else {paused=true;ctx.suspend().catch(fail)}
  buttonState()
}
el('#reset').onclick=()=>{
  bank?.reset()
  deck?.reset()
  gate.reset()
  lights.reset()
  ready=paused=false
  if (!showMemory) memory.click()
  hold.disabled=true
  booked=null
  visible=recent=-1
  last=-Infinity
  error=''
  buttonState()
}
memory.onclick=()=>{
  showMemory=!showMemory
  memory.setAttribute('aria-pressed',showMemory)
  memory.querySelector('span').textContent=showMemory?'Keep light on':'Keep light off'
}
function hint() {
  if(error) return error
  if(paused) return 'Touch a star to resume'
  if(!ready) return 'Play all four stars in any order'
  if(booked!==null && visible!==-1) return titles[booked]+' on the next bar'
  if(visible>=0 && visible<gate.stage) return 'Replay · Return to '+titles[gate.stage]
  if(!gate.need) return 'All voices open · Play freely'
  if(gate.closing) return ['Play four quick notes','Three more in a row','Two more in a row','One last note'][gate.streak] || 'The stars are gathering'
  const left=gate.counts.reduce((n,x)=>n+gate.need-x,0)
  if (gate.need===2 && left===8) return 'Play each star twice'
  if (left===1) return names[gate.counts.indexOf(gate.need-1)]+' · One more touch'
  if (gate.need===1) return 'Light '+left+' more stars'
  return 'Fill the twin rings · '+left+' notes left'
}
let oldState=''
function buttonState() {
  const msg=hint()
  if (prompt.textContent!==msg) prompt.textContent=msg
  const state=[visible,booked,gate.stage,...gate.counts,paused,ready].join(',')
  if (oldState===state) return
  oldState=state
  hold.querySelector('path').setAttribute('d',paused?'M8 5L18 12L8 19Z':'M7 5V19M17 5V19')
  hold.querySelector('span').textContent=paused?'Resume':'Pause'
  const play=Math.max(0,visible)
  songs.forEach((b,i)=>{
    b.disabled=i>gate.stage || i===play || booked!==null || paused
    b.title=i>gate.stage?'Complete the current movement':i===play?'Current movement':'Return to '+titles[i]
    b.setAttribute('aria-current',i===play?'true':'false')
  })
  pads.forEach((b,i)=>{
    const free=play<gate.stage || !gate.need
    b.dataset.done=free || gate.counts[i]===gate.need
    b.setAttribute('aria-label',names[i]+', '+keys[i]+(free?', free play':', '+gate.counts[i]+' of '+gate.need))
  })
}
function resize(){
  const box=el('main').getBoundingClientRect()
  const w=box.width,h=box.height,small=w<=730
  size=Math.min(94,Math.max(50,Math.min(w*.175,h*.107)))
  const spread=Math.min(w*(small?.367:.31),h*.64)
  const y=prompt.offsetTop-size*.5-
    (small ? h<=640 ? 38 : 68 : 58)
  const points=tones.map((_,i)=>({x:w/2+spread*(i-1.5)/1.5,y:y-(i===0||i===3?Math.min(44,h*.044):0)}))
  layout=padLayout(points,w,h,{size,gap:4})
  layout.items.forEach(({x,y},i)=>Object.assign(pads[i].style,{left:x+'px',top:y+'px',width:size+'px',height:size+'px'}))
  sky.resize(w,h,layout.items,size)
}
let prev=-Infinity
function frame(t){
  requestAnimationFrame(frame)
  const still=reduced.matches
  if (t-prev<(still?65:14)) return
  prev=t
  sync()
  const song=ready ? deck.at() : null
  const now=ready ? ctx.currentTime : 0
  gate.expire(now)
  buttonState()
  const beat=song?.beat??0
  const section=song?.id??0, final=section===2
  const lead=ready ? [0,1,-1][section] : -1
  const parts=song?.clip.levels(song.seconds)
  const opening=final?Math.min(1,song.elapsed/.55):0
  const drawback=gate.closing ? gate.streak/4 : 0
  const lanes=lights.sample({seconds:now,beat,lead,parts,arrival:opening,drawback,still})
  if (!showMemory) lanes.forEach((v,i)=>{
    v.memory=0
    if (i!==lead && v.attack===-1) v.gain=final?.12:0
  })
  const free=section<gate.stage || !gate.need
  sky.paint({lanes,beat:still?0:beat,time:still?0:ready?now:t*.00018,
    counts:free?[1,1,1,1]:gate.counts,need:free?1:gate.need,
    recent,age:now-last,still,final,drawback,active:ready})
  dots.forEach((p,i)=>p.classList.toggle('on',ready && !still && i===Math.floor(beat)%4))
}
buttonState()
new ResizeObserver(resize).observe(el('main'))
resize()
requestAnimationFrame(frame)
// Prepare the opening chord before input without starting an audio context.
setTimeout(()=>prepare(0),0)
setTimeout(()=>prepare(1),380)
setTimeout(()=>prepare(2),780)
