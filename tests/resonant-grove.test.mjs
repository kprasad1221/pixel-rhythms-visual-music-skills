import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from '../examples/resonant-grove/vendor/three.module.js'
import {samples,tuning} from '../examples/resonant-grove/bronze.mjs'
import * as L from '../assets/three/index.mjs'
import {lighting} from '../skills/choreograph-architectural-light/scripts/lighting.mjs'
import {sap,atDistance} from '../skills/grow-luminous-trees/scripts/sap.mjs'
import {projectTargets,hitTarget,sweep} from '../skills/build-playable-architecture/scripts/targets.mjs'
import {axes,Palette} from '../skills/compose-color-through-harmony/scripts/wheel.mjs'
import {Counterpoint} from '../skills/orchestrate-spatial-counterpoint/scripts/counterpoint.mjs'
import {chasing} from '../skills/render-ornamental-detail-efficiently/scripts/chasing.mjs'

const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,x+' ≠ '+y)
const V=(...p)=>new T.Vector3(...p)

test('a rapid strum remembers first visits, echoes backwards and cannot retrigger itself',()=>{
  const score=new Counterpoint()
  const order=[3,2,1,4,0]
  for(const key of [3,2,3,2,1,4,0])score.play(key,.01)
  const echo=score.events.filter(e=>e.kind==='echo')
  assert.deepEqual(score.order,order)
  assert.deepEqual(echo.map(e=>e.key),order.slice().reverse())
  close(echo[0].time,.01+3*.46)
  assert.equal(score.play(0,.24).length,2)
  assert.equal(score.round,1)
  assert.equal(score.read(.4).events.length,8)
  assert.equal(score.read(.4).parts[0].root,Infinity)
  close(score.read(.4).parts[0].hand,.16)
  assert.equal(score.read(13).events.length,0)
  score.play(1,13)
  assert.deepEqual(score.order,[1])
  score.reset()
  assert.equal(score.read(2).events.length,0)
  assert.equal(score.round,0)
})
test('change the number of controls and tempo, seek back on the same phrase',()=>{
  const score=new Counterpoint({count:3,beat:.75})
  assert.deepEqual(score.play(1,.1,0),[])
  for(let i=0;i<3;i++)score.play(i,1+i)
  const a=score.read(5.5)
  close(a.parts[2].echo,.25)
  assert.equal(a.parts[0].echo,Infinity)
  score.read(10)
  assert.deepEqual(score.read(5.5),a)
  assert.throws(()=>score.play(3,11),RangeError)
  assert.throws(()=>score.play(0,.05),RangeError)
})
test('one lead bank and one lower answer retain a dark rest',()=>{
  const events=[{kind:'hand',key:1,time:0},{kind:'root',key:0,time:.6}]
  const a=lighting(events,.22)
  assert.ok(a[3].gain>.8&&a[0].gain===0)
  assert.ok(lighting(events,.76)[4].gain>.4)
  assert.ok(lighting(events,.76)[3].gain<lighting(events.slice(0,1),.76)[3].gain)
  assert.ok(lighting(events,2.3).every(x=>!x.gain))
  assert.ok(lighting(events,.76,{still:true}).every(x=>!x.gain))
  const two=lighting([{kind:'echo',time:0,key:1}],.18,{banks:3})
  assert.ok(two.slice(0,6).every(x=>x.gain>0))
})
test('match a beam and its landing to the same point, even after moving the rig',()=>{
  const rig=L.createArchitecturalLights(T,{beams:[{from:[-2,4,0],to:[1,0,.3]}]})
  rig.group.position.set(1,2,3)
  rig.group.rotation.y=.4
  const {mesh,start,end}=rig.lights[0]
  const len=start.distanceTo(end)
  close(mesh.localToWorld(V(0,len*.5,0)).distanceTo(rig.group.localToWorld(start.clone())),0)
  close(mesh.localToWorld(V(0,-len*.5,0)).distanceTo(rig.group.localToWorld(end.clone())),0)
  let pool
  rig.update([{gain:.93}],(i,p,g)=>pool=[i,p,g])
  assert.deepEqual(pool,[0,end,.93])
  rig.update()
  assert.ok(!mesh.visible)
  rig.dispose()
})
test('foliage and crown light can change without changing the woody paths or buds',()=>{
  const opts={seed:31,branches:4,height:3}
  const a=L.createLuminousTree(T,{...opts,foliage:0})
  const b=L.createLuminousTree(T,{...opts,foliage:1.2})
  assert.deepEqual(a.buds,b.buds)
  assert.equal(b.routes.length,4)
  for(let i=0;i<4;i++){
    const points=a.routes[i].getSpacedPoints(16)
    assert.deepEqual(points,b.routes[i].getSpacedPoints(16))
    assert.ok(points[0].y<0&&points.at(-1).y>1.7)
  }
  b.update({...sap(.75),color:'#ffa345'})
  assert.equal(b.group.children[0].material.uniforms.front.value,sap(.75).front)
  a.dispose();b.dispose()
})
test('crest and afterglow separate and both release',()=>{
  const a=sap(.81),b=sap(1.47)
  assert.ok(atDistance(a,.5)>.95&&atDistance(a,1)<.01)
  assert.ok(b.after>.95&&atDistance(b,1)>.8)
  assert.equal(sap(7).after,0)
  assert.equal(sap(Infinity).gain,0)
  const still=sap(.81,{still:true})
  assert.equal(atDistance(still,.2),atDistance(still,.9))
})
test('projection, picking and a coarse sweep follow a moved instrument',()=>{
  const camera=new T.PerspectiveCamera(42,16/9,.05,70)
  camera.position.set(0,2,10)
  for(const chimes of [true,false]){
    const harp=L.createCelestialHarp(T,{strings:4,chimes})
    harp.group.rotation.y=.31
    harp.update(0,{swing:.075})
    const zones=projectTargets(harp.targets,camera,960,540)
    for(const z of zones)assert.equal(hitTarget(zones,z.x,z.y),z.index)
    assert.equal(hitTarget(zones,0,0),-1)
    assert.deepEqual(sweep(zones,zones[3],zones[0]),[3,2,1,0])
    harp.group.position.z=15
    assert.equal(projectTargets(harp.targets,camera,960,540).some(z=>z.visible),false)
    harp.dispose()
  }
})
test('a new plan shares shaft, lamp, and independent material indices',()=>{
  const col=L.createMarbleColonnade(T,{plan:[[-2,0],[0,-.6],[2,0]],ornament:0})
  col.update(1,{gain:.5,front:.65})
  assert.equal(col.lamps.length,3)
  col.shafts.forEach((s,i)=>{
    assert.equal(s.position.x,col.lamps[i].x)
    assert.equal(s.material.uniforms.level.value,i===1?.5:0)
  })
  col.dispose()
})
test('a fifth opens a rectangle, a fourth a square and an octave a single diameter',()=>{
  close(axes(2,3).split,-60)
  close(axes(4,3).split,90)
  close(axes(1,2).split,0)
  const p=new Palette()
  const home=p.sample(0)
  for(let k=0;k<6;k++)p.touch(k%2?330:220,k*.32)
  const full=p.sample(2.38)
  assert.equal(new Set(full.colors).size,4)
  close(full.split,-60)
  assert.deepEqual(p.sample(9).colors,home.colors)
  p.reset()
  for(let k=0;k<6;k++)p.touch(k%2?440:220,k*.32)
  assert.equal(new Set(p.sample(2.38).colors).size,2)
  assert.throws(()=>p.touch(0,3))
})
test('dust reads phase without moving points or making new seeds',()=>{
  const dust=L.createGalacticDust(T,{count:160,inclination:.67})
  const attr=dust.stars.geometry.attributes.position
  const before=attr.data.array.slice()
  dust.update({cycle:.29,pair:[5,4],gain:.88})
  assert.deepEqual(attr.data.array,before)
  assert.deepEqual(dust.stars.material.uniforms.counts.value.toArray(),[5,4])
  dust.update({cycle:10,still:true})
  assert.equal(dust.stars.material.uniforms.time.value,0)
  dust.dispose()
})
test('relief contains signed slopes, bright metal and a separately shaded incision',()=>{
  const opts={width:512,height:128,braids:6}
  const tile=chasing(opts)
  assert.deepEqual(tile.data,chasing(opts).data)
  for(const j of [0,1]){
    const channel=tile.data.filter((_,i)=>i%4===j)
    assert.ok(channel.some(x=>x<92)&&channel.some(x=>x>164))
  }
  assert.ok(tile.data.some((v,i)=>i%4===2&&v===255))
  assert.ok(tile.data.some((v,i)=>i%4===3&&v>120&&tile.data[i-1]===0))
  const harp=L.createCelestialHarp(T,{tile})
  const mat=harp.group.children[0].material
  assert.equal(mat.uniforms.etch.value.generateMipmaps,true)
  harp.detail(false)
  assert.equal(mat.uniforms.detail.value,0)
  harp.dispose()
})
test('geometry is finite, the five-tree scene stays below 500k even with a second camera',()=>{
  let tris=0
  const assets=[...Array.from({length:5},(_,i)=>L.createLuminousTree(T,{seed:i,branches:7,form:i===2?'observatory':'grove',foliage:1.1})),
    L.createMarbleColonnade(T,{count:10,arches:i=>i!==5,ornament:.55}),
    L.createArchitecturalLights(T,{beams:Array(9).fill({from:[2,1,0],to:[-1,0,1]})}),
    L.createCelestialHarp(T,{strings:5,chimes:true})]
  const parent=new T.Group()
  for(const asset of assets){
    parent.add(asset.group)
    const unique=new Set(),released=new Set()
    asset.group.traverse(o=>{
      if(!o.geometry)return
      const g=o.geometry
      if(o.isMesh)tris+=(g.index?.count??g.attributes.position.count)/3
      const p=g.attributes.position
      assert.ok(p.array.every(Number.isFinite))
      if(g.index)assert.ok(g.index.array.every(x=>x<p.count))
      if(!unique.has(g))g.addEventListener('dispose',()=>released.add(g))
      unique.add(g)
    })
    asset.dispose()
    assert.deepEqual(released,unique)
    assert.equal(parent.children.length,0)
  }
  // Additional reserve per pass for the lilies, sky, lake and postprocessing.
  assert.ok((tris+23000)*2<500000,String(tris))
})
test('all fifteen hand, root and echo impulses have a quiet start and end',()=>{
  for(const voice of ['hand','root','echo'])for(const i of tuning.keys()){
    const v=samples(voice,i)
    assert.equal(v[0],0)
    assert.ok(Math.abs(v.at(-1))<1e-5)
    let peak=0
    for(const a of v)peak=Math.max(peak,Math.abs(a))
    assert.ok(peak>.32&&peak<1.25,String(peak))
  }
})
test('both offline editions contain Three.js and their notices without an external runtime',async()=>{
  for(const name of ['Resonant-Grove','Grove-Workshop']){
    const src=await readFile(new URL('../examples/resonant-grove/'+name+'.html',import.meta.url),'utf8')
    assert.ok(src.includes('three.js authors')&&src.includes('2026 kprasad1221'))
    assert.ok(src.includes('WebGLRenderer'))
    assert.doesNotMatch(src,/<script[^>]*src=|<link[^>]*href="http|src="https?:/i)
  }
})

test('the Observatory case preserves seven string anchors through a change of detail',()=>{
  const build=modeled=>L.createCelestialHarp(T,{form:'observatory',modeled})
  const live=build(false),master=build(true)
  function count(x){
    let total=0
    x.group.traverse(o=>{if(o.isMesh)total+=o.geometry.index.count/3})
    return total
  }
  assert.equal(count(live),49754)
  assert.equal(count(master),191892)
  assert.equal(live.targets.length,7)
  for(const [i,t] of live.targets.entries()){
    assert.deepEqual(t.top,master.targets[i].top)
    assert.deepEqual(t.tip,master.targets[i].tip)
    assert.ok(t.top.y>t.tip.y)
    live.update(i,{gain:1})
  }
  live.dispose();master.dispose()
})
test('a carved capital and the seven original routes survive independent assembly',()=>{
  const col=L.createMarbleColonnade(T,{count:3,form:'observatory'})
  const tree=L.createLuminousTree(T,{form:'observatory'})
  assert.equal(col.shafts.length,3)
  assert.equal(tree.routes.length,7)
  for(const path of tree.routes){
    assert.ok(path.getPointAt(0).y<0)
    assert.ok(path.getPointAt(1).y>2.9)
  }
  assert.throws(()=>L.createLuminousTree(T,{branches:3,form:'observatory'}))
  col.dispose();tree.dispose()
})
