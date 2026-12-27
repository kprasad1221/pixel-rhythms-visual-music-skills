// A second host. Only the public asset entry point and Three.js are required.
import * as T from './vendor/three.module.js'
import * as library from '../../assets/three/index.mjs'
const assets=[
  ['Luminous tree','createLuminousTree','branches',2,14,8,1,{seed:31,leaf:'#df8bc5'},
    'Trace a root to its bud. The same curve carries the wood and the traveling light.'],
  ['Marble colonnade','createMarbleColonnade','count',2,10,5,1,{height:5.3,spacing:3},
    'Add a bay. Each shaft gets an independent pulse and a new lamp position.'],
  ['Celestial harp','createCelestialHarp','strings',2,16,7,1,{profile:.91},
    'Trace each course from its socket to the bridge. Try the chime variant in the Grove.'],
  ['Light rig','createArchitecturalLights','spread',.2,2,1,.05,{color:'#ffd899'},
    'Change the width of the pool. The lamps stay fixed as the beams cross.'],
  ['Galactic dust','createGalacticDust','inclination',-.6,.6,.2,.01,{width:18,seed:39},
    'Tilt the dust lane. Two waves of light pass through stationary grains at different rates.']
]
const el=s=>document.querySelector(s)
const canvas=el('canvas'),slider=el('input'),turn=el('#turn'),run=el('#run')
const form=el('#form'),mesh=el('#mesh')
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.05,300)
const stage=new T.Group()
scene.add(stage)
let token,index=0,asset,size,position=1,playing=false,previous
function paint(){
  stage.rotation.y=+turn.value*Math.PI/180
  const u=position%1
  const pulse=x=>.12+.84*Math.sin(Math.PI*x)**4
  if(index===0)asset.update({gain:.64,front:u,after:.27*pulse(u*.72),color:'#ffb976'})
  if(index===1||index===2){
    for(let i=0;i<+slider.value;i++)asset.update(i,{front:u,color:'#ffb163',gain:pulse(u-i/+slider.value)})
  }
  if(index===3)asset.update([{gain:pulse(u)*1.8},{gain:pulse(u+.44)*1.8,color:'#bfaaff'}])
  if(index===4)asset.update({cycle:u,pair:[3,2],gain:.73,base:.43})
  renderer.render(scene,camera)
  const {triangles,points}=renderer.info.render
  el('output').textContent=triangles.toLocaleString('en-US')+' triangles · '+points.toLocaleString('en-US')+' points'
}
function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,2))
  renderer.setSize(w,h,false)
  camera.aspect=w/h
  camera.position.set(0,.12*size.y,Math.max(size.y,size.x/camera.aspect)*1.92+size.z*.32)
  camera.lookAt(0,0,0);camera.updateProjectionMatrix()
  paint()
}
function construct(){
  const [,name,setting,,,,,base]=assets[index]
  const carved=index<3&&form.checked
  const key=carved&&index===0?'spread':setting
  asset?.dispose()
  const options={...base,[key]:+slider.value}
  if(carved){
    options.form='observatory'
    if(index===2){
      delete options.profile
      options.modeled=mesh.checked
    }
  }
  asset=library[name](T,options)
  const box=new T.Box3().setFromObject(asset.group)
  size=box.getSize(new T.Vector3())
  asset.group.position.sub(box.getCenter(new T.Vector3()))
  stage.add(asset.group)
  el('span').textContent=key+' '+slider.value
  el('pre').textContent="import * as THREE from 'three'\nimport {"+name+"} from './assets/three/index.mjs'\n\nconst asset = "+name+"(THREE, "+JSON.stringify(options)+")\nscene.add(asset.group)"
  resize()
}
const buttons=assets.map(([title],i)=>{
  const b=document.createElement('button')
  b.textContent=title
  b.onclick=()=>{
    index=i
    buttons.forEach((k,j)=>k.setAttribute('aria-pressed',String(i===j)))
    const [,,,min,max,val,step,,help]=assets[i]
    form.parentElement.hidden=i>2
    mesh.parentElement.hidden=i!==2||!form.checked
    Object.assign(slider,i===0&&form.checked?{min:.52,max:1.64,step:.04,value:1}:{min,max,step,value:val})
    turn.value=0
    position=i===3?.43:.56
    el('p').textContent=help
    construct()
  }
  el('nav').append(b)
  return b
})
function animate(ms){
  if(!playing)return
  if(previous!==undefined)position+=(ms-previous)/3900
  previous=ms
  paint()
  token=requestAnimationFrame(animate)
}
run.onclick=()=>{
  playing=!playing
  run.textContent=playing?'Pause light':'Play light'
  previous=undefined
  if(playing)token=requestAnimationFrame(animate)
  else cancelAnimationFrame(token)
}
form.onchange=()=>buttons[index].click()
mesh.onchange=construct
turn.oninput=paint
slider.oninput=construct
let drag
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e.clientX-Number(turn.value)*3}
canvas.onpointermove=e=>{if(drag!==undefined){turn.value=(e.clientX-drag)/3;paint()}}
canvas.onlostpointercapture=()=>{drag=undefined}
window.addEventListener('resize',resize)
buttons[0].click()
