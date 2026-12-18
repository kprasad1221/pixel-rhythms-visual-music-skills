// Original, sample-free arrangements. The same dry voice buffers make the
// soundtrack and the level traces; the trace follows sound, even across a loop.
import {strikeSamples} from '../../skills/voice-musical-touches/scripts/accents.mjs'
export const bpm=108
export const titles=['First light','Glass garden','The convergence']
const rows = [
  [62,65,69,74], [58,62,65,74], [60,65,69,72], [60,64,67,72], [57,60,64,72], [62,65,70,77]
]
const chords=[[0,1,2,0],[1,2,3,0],[0,5,2,4]]
const bass=[[38,34,41,38],[34,41,36,38],[38,34,41,33]]
const hz=m=>440*2**((m-69)/12)
const T=Math.PI*2

export function compose(ctx,id) {
  const chart=chords[id].map(r=>rows[r]), beat=60/bpm, bars=4, duration=bars*4*beat
  const rate=21600, n=Math.round(duration*rate)
  const tracks=Array.from({length:4},()=>new Float32Array(n))
  const timbres=new Map()
  function add(part,at,amp,data) {
    const start=Math.round(at*beat*rate)
    for (let k=0;k<data.length;k++) tracks[part][(start+k)%n]+=amp*data[k]
  }
  function note(part,at,midi,amp,voice=part) {
    const key=midi*4+voice
    if (!timbres.has(key)) timbres.set(key,strikeSamples(hz(midi),voice,rate))
    add(part,at,amp,timbres.get(key))
  }
  function swell(part,at,midi,len,amp) {
    const w=T*hz(midi), a=new Float32Array(Math.round(len*beat*rate))
    for(let i=0;i<a.length;i++){
      const t=i/rate
      a[i]=Math.sin(Math.PI*i/a.length)**1.5*(Math.sin(w*t)+.32*Math.sin(w*t*1.004)+.14*Math.sin(2*w*t+.3))
    }
    add(part,at,amp,a)
  }
  for(let b=0;b<bars;b++) {
    const t=b*4, c=chart[b], low=bass[id][b]
    swell(0,t,low,id===2 ? 2.6 : 4.2,.135)
    swell(1,t,c[1]-12,3.85,.057)
    swell(1,t+.23,c[2]-12,4.15,.051)
    note(0,t,low+12,.26)
    if (id===0) {
      note(3,t+.5,c[2],.18)
      note(2,t+2,c[1],.115)
      if (b!==1) note(3,t+2.75,c[3],.13)
    } else if (id===1) {
      for (const [k,lane] of [0,1,2,3,1,2].entries()) {
        const at=[0,.75,1.5,2,2.75,3.5][k]
        note(1,t+at,c[lane],.23-.016*k)
        if (k<3) note(3,t+at+.375,c[lane],.053)
      }
      note(2,t+1.5,c[0],.14)
      note(2,t+3,c[1],.14)
      note(3,t+2,c[b%2+2]+12,.102)
    } else {
      for (const dt of [1.5,2,3.5]) note(0,t+dt,low+12,.23)
      for (const dt of [0,.75,1.5,2,2.75,3.5]) note(2,t+dt,c[0]+(dt%1?12:0),dt%1?.084:.19)
      for(let j=0;j<8;j++) note(1,t+j*.5,c[[0,1,2,1,3,2,1,2][j]],j%2?.116:.164)
      for(let j=0;j<4;j++) {
        const pitch=c[[2,3,2,1][(j+b)%4]]+12
        note(3,t+j+.25,pitch,.116)
        note(3,t+j+.625,pitch,.041)
      }
      swell(3,t,c[3],3.25,.042)
    }
  }
  const buffer=ctx.createBuffer(2,n,rate), frames=640
  const envelopes=tracks.map((data,i)=>{
    for (let ch=0;ch<2;ch++) {
      const audio=buffer.getChannelData(ch), pan=[0,-.36,.33,.08][i]
      const g=.82*(1+(ch?pan:-pan))
      for(let j=0;j<n;j++) audio[j]+=data[j]*g
    }
    // Look backwards 90 ms from the center of each slice, wrapping into the tail.
    const rms=new Float32Array(frames)
    for(let j=0;j<frames;j++) {
      const end=Math.floor((j+.5)*n/frames)
      let sum=0
      for(let k=0;k<1944;k++) sum+=data[(end-k+n)%n]**2
      rms[j]=Math.sqrt(sum/1944)
    }
    const max=Math.max(.0001,...rms)
    return rms.map(v=>v/max)
  })
  return {buffer,bars,chart,level:.8,entryBar:0,levels(seconds){
    const f=seconds/duration*frames, j=Math.floor(f), k=f-j
    return envelopes.map(e=>e[j%frames]*(1-k)+e[(j+1)%frames]*k)
  }}
}
