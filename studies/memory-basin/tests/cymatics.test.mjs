import { test } from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {WaterField,FixedClock} from '../dist/src/field.mjs';
import {Ink} from '../dist/src/ink.mjs';
import {Threads} from '../dist/src/threads.mjs';
import {Score, QUIET, WIDTH, sampleCycle} from '../dist/src/score.mjs';

const bytes=readFileSync(new URL('../dist/assets/bell-iii.bin',import.meta.url));
const wave=Float32Array.from({length:WIDTH},(_,i)=>Math.sin(i*Math.PI/16));
const held={...QUIET,melody:.72,pitch:.58,wave};
const energy=(ink,channel)=>ink.map.reduce((a,v,i)=>i%4===channel?a+Math.abs(v):a,0);
function steps(ink,count,input,life=2.8){
  for(let i=0;i<count;i++)ink.advance(input,life);
}

test('recorded kick impulses only fire once, including high refresh and skipped frames',()=>{
  function count(from,to,hz){
    const s=new Score(bytes);
    let n=0;
    for(let i=0;i<(to-from)*hz;i++)if(s.at(from+i/hz).kick>0)n++;
    return n;
  }
  assert.deepEqual([30,60,120].map(hz=>count(36,44,hz)),[18,18,18]);
  assert.equal(count(55,60,60),0);
  assert.ok(new Score(bytes).at(56).melody>.1);
  assert.throws(()=>new Score(bytes.subarray(40)),/Incomplete/);
});

test('the signed cycle follows the audio and stays aligned under phase change',()=>{
  const capture=phase=>sampleCycle(Float32Array.from({length:2048},(_,i)=>
    Math.sin(i*Math.PI/48+phase)),96,new Float32Array(WIDTH));
  const a=capture(0),b=capture(1.27);
  assert.ok(a.every((v,i)=>Math.abs(v-b[i])<.001));
  assert.ok(Math.min(...a)<-.95 && Math.max(...a)>.95);
});

test('equal levels with different wave shapes or pitches give different relief',()=>{
  const a=new Ink(64),b=new Ink(64),c=new Ink(64);
  steps(a,90,held);
  steps(b,90,{...held,wave:wave.map((x,i)=>x+.43*Math.sin(2*Math.PI*i/16))});
  steps(c,90,{...held,pitch:.15});
  const diff=other=>a.map.reduce((sum,x,i)=>sum+Math.abs(x-other.map[i]),0);
  assert.ok(diff(b)>50 && diff(c)>500);
  const before=a.map.slice();
  steps(a,60,held);
  assert.ok(before.every((v,j)=>j%4!==0 || Math.abs(v-a.map[j])<.002),'constant tone settles');
});

test('release and water memory extend the old texture independently of fresh light',()=>{
  const a=new Ink(64),b=new Ink(64),c=new Ink(64);
  for(const i of [a,b,c])steps(i,90,held);
  steps(a,150,QUIET,.4);steps(b,150,QUIET,3);steps(c,150,{...QUIET,tail:1},3);
  assert.ok(energy(b,1)<.1 && energy(b,2)>30);
  assert.ok(energy(b,3)>energy(a,3)*3);
  assert.ok(energy(c,3)>energy(b,3));
});

test('no music generates no ink or independent particles, clear removes all history',()=>{
  const ink=new Ink(),water=new WaterField(),threads=new Threads();
  steps(ink,90,QUIET);threads.advance(water,ink);
  assert.equal(energy(ink,0)+energy(ink,3),0);
  assert.equal(threads.running,false);
  const src=new Score(bytes);
  for(let j=0;j<120;j++){
    const s=src.at(38+j/60);
    if(s.kick)water.deposit(0,0,s.kick*.50,.102);
    water.advance();ink.advance(s);threads.advance(water,ink);
  }
  let dots=0,reflections=0;
  threads.visit(0,1,(x,y,z,e,size,tint,layer)=>{
    assert.ok([x,y,z,e,size,...tint].every(Number.isFinite));
    assert.ok(Math.hypot(x,z)<1);
    if(layer===1)reflections++;else dots++;
  });
  assert.ok(dots>=reflections && reflections>10);
  ink.reset();threads.reset();water.clear();
  assert.equal(energy(ink,0)+energy(ink,3),0);
  threads.visit(0,1,()=>assert.fail('old spark'));
});

test('with no signal changes the fixed clock yields the same result at three display rates',()=>{
  const run=rate=>{
    const ink=new Ink(48), clock=new FixedClock();
    for(let f=0;f<rate;f++)clock.update(1/rate,()=>ink.advance(held));
    return ink.map;
  };
  const a=run(60);
  assert.deepEqual(a,run(30));assert.deepEqual(a,run(120));
});

test('a visual mute stops new deposits without touching the score or replaying the past',()=>{
  const s=new Score(bytes),ink=new Ink(64);
  ink.enabled.melody=false;
  for(let j=0;j<60;j++)ink.advance(s.at(38+j/60));
  assert.equal(energy(ink,1),0);
  assert.ok(energy(ink,0)>0);
  ink.enabled.melody=true;
  for(let j=0;j<60;j++)ink.advance(s.at(39+j/60));
  assert.ok(energy(ink,1)>0);
  const copy=ink.map.slice();
  ink.reset();s.reset();
  ink.enabled.melody=false;
  for(let j=0;j<60;j++)ink.advance(s.at(38+j/60));
  ink.enabled.melody=true;
  for(let j=0;j<60;j++)ink.advance(s.at(39+j/60));
  assert.deepEqual(copy,ink.map);
});
