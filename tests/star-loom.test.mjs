import test from 'node:test'
import assert from 'node:assert/strict'
import {byDistance,particleRoute} from '../skills/choreograph-particle-routes/scripts/routes.mjs'
import {LightScore} from '../skills/orchestrate-earned-light/scripts/light.mjs'
import {BarDeck,CueGate,nextBarAt} from '../skills/cue-music-by-touch/scripts/cues.mjs'
import {voiceAt,strikeSamples,touchBank} from '../skills/voice-musical-touches/scripts/accents.mjs'
import {bindPads,padLayout} from '../skills/anchor-playable-controls/scripts/controls.mjs'
import {bpm,compose} from '../examples/star-loom/score.mjs'

function mock() {
  const starts=[], stops=[]
  const node={connect(dest){return dest},disconnect(){}}
  return {currentTime:0,sampleRate:44100,starts,stops,
    createBuffer(ch,n,rate){
      const data=Array.from({length:ch},()=>new Float32Array(n))
      return {duration:n/rate,getChannelData(i){return data[i]},copyToChannel(a,i){data[i].set(a)}}
    },
    createBufferSource(){return {...node,start(...x){starts.push(x)},stop(...x){stops.push(x)}}},
    createGain(){return {...node,gain:{value:0,cancelScheduledValues(){},linearRampToValueAtTime(){},setValueAtTime(){}}}}
  }
}
const clip=id=>({buffer:{duration:8},bars:4,entryBar:id===1?1:0})
const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,x+' vs '+y)
const line=byDistance(t=>[t**3,2*t**3,3*t**3])
const draw=particleRoute(line,{count:60,seed:3,tails:2})
function capture(params){
  const r=[]
  const count=draw({beat:3,...params},(...p)=>r.push(p))
  assert.equal(count,r.length)
  return r
}
test('distance follows geometry and degenerate curves fail early',()=>{
  close(line(.7)[0],.7)
  close(line(.7)[2],2.1)
  assert.throws(()=>byDistance(()=>[0,0]))
  assert.throws(()=>capture({stride:0}))
})
test('reduced budget is an exact subset and seeking has no frame history',()=>{
  const a=capture({})
  capture({beat:7})
  assert.deepEqual(capture({}),a)
  assert.deepEqual(capture({stride:3}),a.filter(p=>p[7]%3===0))
  assert.ok(a.length<=180 && a.length>120)
  assert.equal(capture({gain:0}).length,0)
})
test('reversal keeps a head paired with its own tail and still mode holds',()=>{
  const a=capture({}), b=capture({reverse:true})
  a.forEach((p,i)=>close(p[0]+b[i][0],1))
  assert.deepEqual(capture({still:true}),capture({beat:88,attack:.6,still:true}))
  assert.ok(capture({still:true}).every(p=>p[6]===0))
})
const score=()=>new LightScore({cycle:8,routes:[[0,4],[4,4]]})
test('quiet trace persists through a lead change, with a separate signal response',()=>{
  const light=score()
  light.touch(0,1)
  light.touch(1,1.2,1)
  const scene={seconds:3,beat:6,lead:0}
  const idle=light.sample(scene)
  assert.equal(idle[0].tier,0)
  assert.equal(idle[1].memory,.34)
  assert.equal(idle[1].front,.5)
  assert.ok(light.sample({...scene,parts:[0,1]})[1].gain>idle[1].gain)
  assert.ok(light.sample({...scene,drawback:1})[1].gain<idle[1].gain)
  assert.equal(light.sample({...scene,beat:14})[1].front,.5)
  assert.ok(light.sample({...scene,still:true}).every(v=>v.front===-1))
  light.reset()
  assert.equal(light.sample(scene)[1].gain,0)
})
test('seek rebuild excludes future input under reduced motion',()=>{
  const light=score(), events=[{pad:0,seconds:1,tier:1},{pad:1,seconds:3,tier:1}]
  light.restore(events,4)
  light.restore(events,2)
  assert.deepEqual(light.sample({seconds:2,beat:2,still:true}).map(v=>v.memory),[.34,0])
  assert.throws(()=>new LightScore({routes:[[10,5]]}))
})
test('partial rings, repeated notes, late arrivals and an expired streak retain the right state',()=>{
  const g=new CueGate({pads:2,needs:[1,2],run:2,gap:1})
  g.hit(0,0)
  assert.equal(g.hit(0,.2).sealed,false)
  assert.equal(g.hit(1,1).request,1)
  assert.equal(g.hit(1,2).request,null)
  assert.equal(g.arrive(2),false)
  assert.equal(g.arrive(1),true)
  assert.deepEqual(g.counts,[0,0])
  assert.deepEqual(g.earned,[1,1])
  g.hit(0,3)
  assert.deepEqual(g.earned,[1,1])
  g.hit(0,5);g.hit(1,6);g.hit(1,7);g.hit(0,8)
  assert.equal(g.expire(10),0)
  assert.deepEqual(g.earned,[2,2])
  assert.equal(g.hit(0,11).request,null)
  assert.equal(g.hit(1,11.2).request,2)
  assert.equal(g.expire(16),2)
  g.arrive(2)
  assert.equal(g.hit(1,17).sealed,false)
  g.reset()
  assert.deepEqual(g.earned,[0,0])
})
test('slow decoder uses the next safe downbeat, keeps source and phrase clocks distinct',async()=>{
  const ctx=mock(), deck=new BarDeck(ctx,{},120)
  await deck.cue(0,clip)
  assert.equal(deck.at(),null)
  ctx.currentTime=.02
  assert.equal(deck.sync(),0)
  await deck.cue(1,id=>{ctx.currentTime=3.99;return clip(id)})
  assert.equal(await deck.cue(2,clip),false)
  close(ctx.starts[1][0],6.014)
  assert.equal(deck.at(6).id,0)
  close(deck.at(6.014).seconds,2)
  close(deck.at(6.014).beat,0)
  ctx.currentTime=7.014
  assert.equal(deck.sync(),1)
  assert.equal(deck.sync(),null)
  close(deck.at(14.014).seconds,2)
  close(nextBarAt(1.96,0,2),4)
})
test('reset during decode cannot revive a canceled song or clear a new request',async()=>{
  const ctx=mock(), deck=new BarDeck(ctx,{},120)
  let release
  const p=deck.cue(1,()=>new Promise(r=>{release=r}))
  deck.reset()
  await deck.cue(0,clip)
  release(clip(1))
  assert.equal(await p,false)
  assert.equal(ctx.starts.length,1)
  deck.reset()
  assert.equal(deck.next,null)
  assert.equal(ctx.stops.length,1)
})
test('retry accepts the same id after a load error or a bad entry',async()=>{
  const deck=new BarDeck(mock(),{},120)
  await assert.rejects(deck.cue(1,()=>{throw Error('offline')}))
  await assert.rejects(deck.cue(1,()=>({...clip(1),entryBar:4})))
  assert.equal(await deck.cue(1,clip),true)
})
test('a reply across a cut uses its landing chord and a smaller gain',async()=>{
  const ctx=mock(), deck=new BarDeck(ctx,{},120)
  const load=id=>({...clip(id),chart:[id?[65,69,74]:[65,69,72]]})
  await deck.cue(0,load)
  ctx.currentTime=1.864
  deck.sync()
  await deck.cue(1,load)
  const a=deck.at(), b=deck.at(2.114)
  const dry=voiceAt(a.clip.chart,a.seconds,2,2), wet=voiceAt(b.clip.chart,b.seconds,2,2,{echo:true})
  assert.equal(dry.midi,72)
  assert.equal(wet.midi,74)
  assert.ok(wet.gain<dry.gain)
  assert.equal(voiceAt([[62],[60]],1.99,2,0).midi,60)
  const bank=touchBank(ctx,{},1)
  bank.play(dry,2)
  bank.play(wet,2,2.114)
  bank.reset()
  assert.equal(ctx.stops.length,3)
})
test('four bounded, repeatable dry attacks decay to zero',()=>{
  for(let i=0;i<4;i++){
    const s=strikeSamples(330,i)
    assert.deepEqual(s,strikeSamples(330,i))
    assert.equal(Math.abs(s.at(-1)),0)
    assert.ok(s.every(x=>Math.abs(x)<.87))
    assert.ok(s.some(x=>Math.abs(x)>.8))
  }
})
test('layout survives a crop, wrap and a movable camera',()=>{
  const row=padLayout([{}, {}, {}],180,260)
  assert.ok(row.rail)
  assert.deepEqual(row.items.map(p=>p.y),[162,162,226])
  assert.equal(padLayout([{x:80,y:120},{x:180,y:120}],250,220).rail,false)
  assert.equal(padLayout([{x:80,y:120},{x:81,y:120}],250,220).rail,true)
  assert.throws(()=>padLayout([{},{}],80,80))
})
test('pointer and click have one owner, shortcut respects focus and disposal',()=>{
  const root=new EventTarget(), b=new EventTarget(), hits=[]
  b.setAttribute=()=>{}
  const dispose=bindPads([b],['a'],i=>hits.push(i),root)
  function fire(t,tag,data){t.dispatchEvent(Object.assign(new Event(tag,{cancelable:true}),data))}
  fire(b,'pointerdown',{button:0})
  fire(b,'click',{detail:1})
  fire(b,'click',{detail:0})
  fire(root,'keydown',{key:'a',repeat:true})
  root.isContentEditable=true
  fire(root,'keydown',{key:'a'})
  root.isContentEditable=false
  fire(root,'keydown',{key:'A'})
  dispose()
  fire(root,'keydown',{key:'a'})
  assert.deepEqual(hits,[0,0,0])
})
test('the three studies have four real, independent, looping analysis tracks',()=>{
  for (let i=0;i<3;i++) {
    const {buffer,levels,chart}=compose(mock(),i)
    close(buffer.duration,16*60/bpm)
    assert.equal(chart.length,4)
    const a=levels(0),b=levels(1.17)
    assert.deepEqual(a,levels(buffer.duration))
    assert.ok(a.every((x,k)=>x!==b[k] && x>=0 && x<=1))
    assert.ok(buffer.getChannelData(0).every(x=>Math.abs(x)<.92))
  }
})

test('offline edition includes every module with no external imports', async()=>{
  const {readFile,mkdtemp,rm}=await import('node:fs/promises')
  const {execFileSync}=await import('node:child_process')
  const {join}=await import('node:path')
  const {tmpdir}=await import('node:os')
  const {fileURLToPath}=await import('node:url')
  const dir=await mkdtemp(join(tmpdir(),'loom-'))
  try{
    const output=join(dir,'Star-Loom.html')
    const source=new URL('../examples/star-loom/',import.meta.url)
    execFileSync(process.execPath,[fileURLToPath(new URL('pack.mjs',source)),output])
    const page=await readFile(output,'utf8')
    assert.equal(page,await readFile(new URL('Star-Loom.html',source),'utf8'))
    assert.doesNotMatch(page,/^import |^export |\bfetch\(|<[a-z][^>]*\s(?:src|href)\s*=/m)
    for(const name of ['particleRoute','LightScore','CueGate','voiceAt','padLayout','createSky','compose'])
      assert.ok(page.includes('function '+name+'(')||page.includes('class '+name+' {'))
  }finally{await rm(dir,{recursive:true,force:true})}
})
