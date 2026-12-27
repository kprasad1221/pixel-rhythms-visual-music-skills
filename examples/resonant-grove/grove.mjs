import {atmosphere,procession} from './atmosphere.mjs'
import * as T from './vendor/three.module.js'
import {createLuminousTree,createMarbleColonnade,createCelestialHarp,createGalacticDust,createArchitecturalLights} from '../../assets/three/index.mjs'
import {tint,randomStream} from '../../assets/three/workshop.mjs'
import {sap} from '../../skills/grow-luminous-trees/scripts/sap.mjs'
import {lighting} from '../../skills/choreograph-architectural-light/scripts/lighting.mjs'
import {chasing} from '../../skills/render-ornamental-detail-efficiently/scripts/chasing.mjs'
import {Counterpoint} from '../../skills/orchestrate-spatial-counterpoint/scripts/counterpoint.mjs'
import {Palette} from '../../skills/compose-color-through-harmony/scripts/wheel.mjs'
import {projectTargets,hitTarget,sweep} from '../../skills/build-playable-architecture/scripts/targets.mjs'
import {evening,lagoon,lilies,mistLights} from './lagoon.mjs'
import {createSound,tuning} from './bronze.mjs'

const el=id=>document.getElementById(id),canvas=el('garden'),dialog=document.querySelector('dialog')
const score=new Counterpoint(),wheel=new Palette(),audio=createSound()
const V=(...p)=>new T.Vector3(...p)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(44,1,.06,160)
scene.background=new T.Color(0x171732)
const renderer=init()
function init(){
  try{
    const r=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'})
    r.info.autoReset=false
    return r
  }catch(error){
    el('load').textContent='The Grove needs WebGL 2. Enable hardware acceleration or open it in another browser.'
    throw error
  }
}
const keys='ASDFG',pitches=['A3','C4','E4','G4','A4']
const buttons=[...keys].map((k,i)=>{
  const b=document.createElement('button')
  b.textContent=k;b.ariaLabel='Play '+pitches[i]+' chime ('+k+')'
  b.setAttribute('aria-keyshortcuts',k)
  b.addEventListener('click',()=>strike(i))
  el('controls').appendChild(b)
  return b
})
const rng=randomStream(73)
const sky=evening(T,scene)
const dust=createGalacticDust(T,{count:10800,width:56,thickness:.85,inclination:.285})
dust.group.position.set(0,10.6,-21);scene.add(dust.group)
const pond=lagoon(T,scene,renderer),air=atmosphere(T,renderer)
const positions=[[-8.1,0,-2.6],[-4.43,0,-5.9],[0,0,-7.2],[4.65,0,-6.35],[8.3,0,-2.67]]
const leaf=[0xeb7866,0xac75ee,0xffae57,0xe46591,0xf89a47]
const trees=positions.map((p,i)=>{
  const tree=createLuminousTree(T,{height:[5.26,5.98,6.51,5.55,5.49][i],curve:[.46,-.24,.48,.36,-.39][i],
    form:i===2?'observatory':'grove',seed:671+i*785,spread:[.87,.76,1.02,.78,.91][i],branches:7,foliage:1.1,
    leaf:leaf[i],bark:0x3d233a,illumination:.53})
  tree.group.position.set(...p);tree.group.rotation.y=(i-2)*.16
  scene.add(tree.group)
  return tree
})
const col=createMarbleColonnade(T,{
  plan:[[-6.75,2.68],[-9.9,-1],[-10.5,-7],[-8.25,-11.4],[-3.4,-13.8],
    [3.4,-13.8],[8.25,-11.4],[10.5,-7],[9.9,-1],[6.75,2.68]],
  radius:.43,arches:i=>i!==5,ornament:.55,height:7.37,archRise:2.37,marble:0x595584})
scene.add(col.group)
const harp=createCelestialHarp(T,{strings:5,chimes:true,width:6.52,height:2.62,profile:.075,
  frame:0x503652,metal:0xe89a44,wire:0xffd58d,tile:chasing({braids:5})})
harp.group.position.z=4;scene.add(harp.group)
const route=procession(T,scene,harp,trees)
const limbs=trees.flatMap(({group,routes},index)=>routes.flatMap(path=>
  Array.from({length:6},(_,i)=>{
    const lo=.37+i*.105
    return {object:group,index,tip:path.getPointAt(lo),top:path.getPointAt(lo+.105),point:path.getPointAt(lo+.0525)}
  })))
const beams=[]
for(const left of [true,false])for(let i=0;i<3;i++){
  const lamp=col.lamps[left?i+1:8-i]
  beams.push({from:lamp.toArray(),to:[(left?1:-1)*(5-i*2.2),.05,-4-i*.75],width:.59+.15*i})
}
for(let i=0;i<3;i++)beams.push({from:[(i-1)*4.65,.023,-6],to:[(i-1)*6,5.6,-7.2],width:.88})
const rig=createArchitecturalLights(T,{beams,level:0});scene.add(rig.group)
const glowData=positions.map(([x,y,z])=>[x,1.06,z+.33,4.7,0xf6975a,.24])
glowData.push(...col.lamps.map(p=>[p.x,p.y,p.z+.16,2.23,0xffac60,1.16]))
glowData.push(...lilies(T,scene))
for(let i=0;i<180;i++){
  const x=(rng()-.5)*26,y=rng()**2*4+.073,z=rng()*10-7.5
  glowData.push([x,y,z,rng()*.52+.067,rng()<.5?0xffcd68:0xffb373,.42+rng()*.52])
}
const glows=mistLights(T,scene,glowData)
const bellGlow=mistLights(T,harp.group,harp.targets.map(t=>{
  const v=t.object.getWorldPosition(V()).sub(harp.group.position)
  return [v.x,v.y-.15,.11,1.12,0xffbc51,.64]
}))
const crownGlow=mistLights(T,scene,trees.flatMap((tree,i)=>tree.buds.filter((_,j)=>j%9===0).map(({point})=>{
  const p=tree.group.localToWorld(point.clone())
  return [p.x,p.y,p.z+.01,.58+1.07*rng(),leaf[i],.52+.29*rng()]
})))

let width,height,time=0,tilt=0,target=0,orbit=0,dirty=true,layout=[],canopies=[],lastPlate=-Infinity
let samples=0,late=0,quality=1,lastFrame,muted=false,hover=-1,hidden=false,wasPlaying=false,gesture=null
const intro=el('prompt').textContent
const preference=matchMedia('(prefers-reduced-motion: reduce)')
el('still').checked=preference.matches
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
function resize(){
  width=canvas.clientWidth;height=canvas.clientHeight
  const scale=quality*Math.min(devicePixelRatio,2,Math.sqrt(2320000/(width*height)))
  renderer.setPixelRatio(scale);renderer.setSize(width,height,false)
  pond.resize(canvas.width,canvas.height)
  air.resize(canvas.width,canvas.height)
  for(const cloud of [glows,bellGlow,crownGlow])cloud.px.value=canvas.height
  const aspect=width/height
  camera.aspect=aspect
  camera.fov=2*Math.atan(.404*Math.max(1,1.39/aspect)**.69)*180/Math.PI
  camera.updateProjectionMatrix()
  const portrait=clamp((1.34-aspect)/.87,0,1)
  orbit=12+portrait*5.4
  const sx=Math.min(1.06,aspect/.44)
  sky.moon.value.y=17.36+portrait*12.65
  sky.radius.value=1+portrait*.68
  dust.group.position.y=10.6+portrait*13.
  dust.group.scale.setScalar(1+portrait*.62)
  trees.forEach((tree,i)=>{
    tree.group.scale.set(1-.16*portrait,1+portrait*(i===2?.51:.43),1)
    tree.group.position.x=positions[i][0]*(1-portrait*.27)
    glows.pts.geometry.attributes.position.setX(i,tree.group.position.x)
  })
  col.group.scale.y=1+.36*portrait
  rig.group.scale.y=col.group.scale.y
  for(let i=0;i<col.lamps.length;i++){
    glows.pts.geometry.attributes.position.setY(i+5,col.lamps[i].y*col.group.scale.y)
  }
  glows.pts.geometry.attributes.position.needsUpdate=true
  for(let i=0;i<crownGlow.pts.geometry.attributes.position.count;i++){
    const p=crownGlow.pts.geometry.attributes.position
    const j=Math.floor(i*5/p.count)
    const v=trees[j].group.localToWorld(trees[j].buds[(i%(p.count/5))*9].point.clone())
    p.setXYZ(i,v.x,v.y,v.z+.01)
    p.needsUpdate=true
  }
  harp.group.scale.set(sx,1+portrait*.36,1)
  harp.group.position.z=4+portrait*3.1
  tilt=.083+.104*portrait
  camera.position.set(0,1.47+portrait*1.35,orbit)
  dirty=true
}
function view(yaw){
  camera.position.x=Math.sin(yaw)*orbit
  camera.position.z=Math.cos(yaw)*orbit
  camera.lookAt(0,camera.position.y+tilt*orbit,0)
  camera.updateMatrixWorld()
  scene.updateMatrixWorld()
}
function controls(){
  layout=projectTargets(harp.targets,camera,width,height)
  for(const {index:i,x,b} of layout){
    const button=buttons[i],y=Math.min(height*.865,b.y+clamp(height*.055,15,47))
    button.style.left=x+'px';button.style.top=y+'px'
    layout[i].label=y
  }
  if(dirty||!canopies.length)canopies=projectTargets(limbs,camera,width,height)
}
function strike(key){
  if(key<0||dialog.open||hidden)return
  const now=audio.wake()
  const events=score.play(key,now)
  wheel.touch(tuning[key],now)
  audio.play(events)
  dirty=true
}
function reset(){
  audio.reset();score.reset();wheel.reset();target=0;dirty=true;hover=-1
  el('prompt').textContent=intro
}
function mute(){
  muted=!muted;audio.mute(muted)
  el('sound').setAttribute('d',muted?'M16 9l6 6m0-6l-6 6':'M16 8q4 4 0 8m3-11q7 7 0 14')
  el('mute').setAttribute('aria-pressed',String(muted))
  el('mute').title=muted?'Unmute (M)':'Mute (M)'
  el('mute').ariaLabel=muted?'Unmute':'Mute'
}
function keyAt(x,y,includeTrees=true){
  const r=clamp(Math.min(width*.036,height*.068),23,49)
  const key=hitTarget(layout,x,y,r)
  if(key>=0)return key
  for(const q of layout)if(Math.hypot(x-q.x,y-q.label)<23)return q.index
  return includeTrees?hitTarget(canopies,x,y,clamp(width*.022,16,36)):-1
}
canvas.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||dialog.open)return
  e.preventDefault()
  canvas.setPointerCapture(e.pointerId)
  const key=keyAt(e.clientX,e.clientY)
  gesture={id:e.pointerId,x:e.clientX,y:e.clientY,key,played:new Set([key]),start:e.clientX,from:target}
  if(key!==-1)strike(key)
})
canvas.addEventListener('pointermove',e=>{
  if(!e.isPrimary)return
  const x=e.clientX,y=e.clientY
  hover=keyAt(x,y)
  if(gesture?.id===e.pointerId){
    if(gesture.key<0)target=clamp(gesture.from+(gesture.start-x)/width*.62,-.14,.14)
    else {
      for(const k of [...sweep(layout,gesture,{x,y},23),hover]){
        if(k>=0&&!gesture.played.has(k)){strike(k);gesture.played.add(k)}
      }
      gesture.x=x;gesture.y=y
    }
  }
  canvas.style.cursor=hover>=0?'pointer':gesture?'grabbing':'grab'
})
for(const name of ['pointercancel','pointerup','lostpointercapture','pointerleave'])
  canvas.addEventListener(name,e=>{if(gesture?.id===e.pointerId&&name!=='pointerleave')gesture=null;hover=-1})
window.addEventListener('blur',()=>{gesture=null;hover=-1})
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||dialog.open)return
  const key=e.key.toUpperCase(),i=key.length===1?keys.indexOf(key):-1
  if(key==='ARROWRIGHT'||key==='ARROWLEFT'){
    target=clamp(target+(key==='ARROWRIGHT'?.035:-.035),-.14,.14);e.preventDefault()
  }
  if(e.repeat)return
  if(i>=0){strike(i);e.preventDefault()}
  if(key==='M')mute()
  if(key==='R')reset()
})
el('mute').onclick=mute;el('reset').onclick=reset
el('guide').onclick=()=>{dialog.showModal();audio.pause()}
el('close').onclick=()=>dialog.close()
dialog.onclose=()=>{if(!hidden)audio.resume();dirty=true}
for(const input of dialog.querySelectorAll('input'))input.onchange=()=>{dirty=true}
document.addEventListener('visibilitychange',()=>{
  hidden=document.hidden
  if(hidden)audio.pause()
  else if(!dialog.open){audio.resume();lastFrame=undefined;dirty=true}
})
window.addEventListener('resize',resize)
function pairOf(events){
  const seen=events.filter(e=>e.kind==='hand').slice(-2)
  if(seen.length<2)return [3,2]
  const [x,y]=seen.map(e=>Math.round(tuning[e.key]/22))
  let a=x,b=y
  while(b)[a,b]=[b,a%b]
  return [Math.max(x,y)/a,Math.min(x,y)/a]
}
const defaults=['#ad83ec','#ffb958','#6ed2d3','#ff8f7f']
let yaw=0
function frame(ms){
  const still=el('still').checked
  const dt=lastFrame===undefined?0:Math.min(.1,(ms-lastFrame)/1000)
  lastFrame=ms
  if(!dialog.open&&dt>0){
    samples++;if(dt>.043)late++
    if(samples>=60){
      // Lower render resolution only after sustained stalls. Keep picking in CSS pixels.
      if(late>33&&quality>.71){quality=Math.max(.7,quality*.86);resize()}
      samples=late=0
    }
  }
  if(!still&&!dialog.open)time+=dt
  if(Math.abs(yaw-target)>1e-5){
    yaw=still?target:yaw+(target-yaw)*(1-Math.exp(-dt*8.5));dirty=true
  }
  view(yaw)
  const t=audio.time
  const {events,parts,order,answering}=score.read(t)
  const active=events.length>0
  const colors=el('palette').checked?wheel.sample(t).colors:defaults
  let peak=0
  for(let i=0;i<5;i++){
    const {hand,root,echo}=parts[i]
    const call=Math.exp(-hand*1.42),reply=Math.exp(-echo*1.17)
    const color=active?colors[[1,0,3,2,1][i]]:leaf[i]
    const response=sap(root,{delay:0,travel:1.22,still})
    response.after=Math.min(.87,.58*response.after+.83*reply)
    peak=Math.max(peak,reply)
    const selected=order.includes(i)
    const strength=call+.67*reply+(hover===i?.33:0)+(selected?.087:0)
    const swing=still||!Number.isFinite(hand)?0:.084*Math.sin(hand*8.43)*Math.exp(-hand*1.49)
    harp.update(i,{color,gain:strength,swing})
    trees[i].update({...response,color})
    const ripple=pond.u.ripples.value[i],p=positions[i]
    ripple.set(trees[i].group.position.x,p[2],Math.min(6,root),Math.exp(-root*.8)*(still?0:1))
    pond.u.ink.value[i].set(color).convertLinearToSRGB()
    glows.set(i,color,.39+response.gain*1.19+reply)
    bellGlow.set(i,color,.61+strength*1.57)
    const flash=String(Number(selected))
    if(buttons[i].dataset.hit!==flash){
      buttons[i].dataset.hit=flash
      buttons[i].setAttribute('aria-pressed',String(selected))
    }
  }
  const cues=lighting(events.map(e=>({...e,color:colors[e.kind==='root'?0:1],answer:colors[2]})),t,
    {banks:3,still:still||!el('rays').checked})
  rig.update(cues)
  for(let i=0;i<10;i++){
    const key=Math.floor(i/2),{hand,echo}=parts[key]
    const pulse=sap(Math.min(hand,echo),{delay:i%2?.073:.18,travel:.87,tail:1.9,still})
    const q=i>0&&i<4?cues[i-1]:i>=6&&i<9?cues[11-i]:null
    col.update(i,{...pulse,color:colors[(key+1)%4],after:pulse.after*.53+(q?.gain??0)*.36})
  }
  harp.detail(el('detail').checked)
  dust.update({cycle:t/6.4,pair:pairOf(events),gain:.23*Number(active)+peak*.81,
    colors:active?[colors[2],colors[3]]:['#deb1ff','#ffd28f'],still})
  sky.power.value=peak*.51
  sky.hue.value.set(colors[3]).convertLinearToSRGB()
  route(parts,colors,still)
  controls()
  const status=answering?'The grove answers in reverse':order.length===5?'Begin again on any chime':
    order.length===0?intro:order.length===4?'One chime remains':'Let each tree answer once'
  if(el('prompt').textContent!==status)el('prompt').textContent=status
  pond.u.tick.value=time
  renderer.info.reset()
  if(dirty||wasPlaying!==active||active&&t-lastPlate>.1){
    pond.reflect(camera);lastPlate=t;dirty=false
  }
  wasPlaying=active
  air.paint(scene,camera)
  canvas.dataset.triangles=renderer.info.render.triangles
  canvas.dataset.order=order.join('')
  canvas.dataset.round=score.round
  canvas.dataset.strikes=score.events.filter(e=>e.kind==='hand').length
  canvas.dataset.yaw=yaw.toFixed(3)
  requestAnimationFrame(frame)
}
resize()
frame(performance.now())
el('load').hidden=true
