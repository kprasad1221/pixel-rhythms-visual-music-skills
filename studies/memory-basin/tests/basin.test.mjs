import test from 'node:test';
import assert from 'node:assert/strict';
import {WaterField, FixedClock, BasinVoices, STEP, REPLY_DELAY} from '../dist/src/field.mjs';
import {BandMeter} from '../dist/src/audio.mjs';
import {visitSparks} from '../dist/src/materials.mjs';

function run(field, count) { for(let s=0;s<count;s++)field.advance(); }
const peak=values=>values.reduce((max,value)=>Math.max(max,Math.abs(value)),0);
function radialProfile(field,bins=53) {
  const sum=new Float64Array(bins+1), count=new Uint32Array(bins+1);
  const center=(field.size-1)/2;
  for(let i=0;i<field.height.length;i++){
    const r=Math.round(Math.hypot(i%field.size-center,Math.floor(i/field.size)-center)/center*bins);
    if(r>bins)continue;
    sum[r]+=Math.abs(field.height[i]);count[r]++;
  }
  return sum.map((s,i)=>s/Math.max(1,count[i]));
}
function checkFront(field,lo,hi) {
  const profile=radialProfile(field);
  const radius=profile.indexOf(Math.max(...profile))/(profile.length-1);
  assert.ok(radius>=lo && radius<=hi,'strongest wave radius '+radius);
}

test('silence leaves the field at rest',()=>{
  const field=new WaterField(),meter=new BandMeter();
  run(field,180);
  assert.equal(peak(field.height),0);assert.equal(peak(field.residue),0);
  for(let n=0;n<100;n++){const s=meter.read([-140,-140,-140],n*STEP,STEP);assert.deepEqual(s.hit,[0,0,0]);assert.deepEqual(s.level,[0,0,0]);}
});
test('one pressure pulse has the same trajectory at 30, 60 and 120 presentation frames per second',()=>{
  const runs=[30,60,120].map(fps=>{
    const field=new WaterField(),clock=new FixedClock();field.deposit(0,0,.95,.075);
    for(let i=0;i<fps;i++){
      clock.update(1/fps,()=>field.advance());
      if(i===fps/2-1)checkFront(field,.24,.31);
    }
    assert.equal(field.steps,60);checkFront(field,.52,.61);
    return field;
  });
  assert.deepEqual(runs[0].encode(),runs[1].encode());assert.deepEqual(runs[1].encode(),runs[2].encode());
  const clock=new FixedClock();assert.equal(clock.update(3,()=>{}),4);
});
test('three uneven entrances keep their uneven radial spacing',()=>{
  const f=new WaterField();for(let k=0;k<68;k++){if([0,17,51].includes(k))f.deposit(0,0,.82,.038);f.advance();}
  const profile=radialProfile(f);
  const peaks=[];
  for(let i=1;i<profile.length-1;i++)if(profile[i]>profile[i-1] && profile[i]>profile[i+1] && profile[i]>.0135)peaks.push(i/53);
  assert.equal(peaks.length,3);assert.ok(peaks[1]-peaks[0]>1.5*(peaks[2]-peaks[1]));
});
test('wetness and residue have separate lifetimes and only the old layer responds to Water memory',()=>{
  const short=new WaterField(),long=new WaterField();
  short.halfLife=.4;long.halfLife=7;
  for(const field of [short,long]){field.deposit(0,0,.95,.075);run(field,180);}
  assert.deepEqual(short.height,long.height);assert.deepEqual(short.wet,long.wet);
  assert.ok(peak(long.residue)>6*peak(short.residue));
  const standard=new WaterField();standard.deposit(0,0,.95,.075);run(standard,180);
  assert.ok(peak(standard.residue)>8*peak(standard.wet));
  run(standard,300);assert.ok(peak(standard.residue)>.035);assert.ok(peak(standard.height)<.003);
  standard.clear();run(standard,120);assert.equal(peak(standard.residue),0);
});
test('the rim answer stores its parent timing and strength and expires without new input',()=>{
  const f=new WaterField(),v=new BasinVoices(f);v.strike(0,0,.86,-2.3);
  const parent=v.replies[0];assert.equal(parent.strength,.86);assert.equal(parent.start,REPLY_DELAY);
  function count(look){let n=0;visitSparks(v,look,()=>{n++;});return n;}
  v.tick(.44);assert.equal(count(0),0);v.tick(.37);assert.ok(count(0)>30);
  assert.equal(count(0),count(1));assert.equal(count(0),count(2));
  v.tick(2);assert.equal(count(0),0);assert.equal(v.replies.length,0);
});
test('isolated measured bands make distinct attacks and a held level creates a single entrance',()=>{
  for(let b=0;b<3;b++){
    const meter=new BandMeter(),db=[-140,-140,-140];db[b]=[-25,-36,-56][b];
    const events=[0,0,0];
    for(let k=0;k<180;k++){
      const {hit}=meter.read(db,k*STEP,STEP);hit.forEach((v,i)=>{if(v)events[i]++;});
    }
    assert.deepEqual(events,[0,1,2].map(i=>Number(i===b)));
  }
});
