import {QUIET, VOICES, WIDTH} from './score.mjs';
import {STEP} from './field.mjs';

const limit = x => Math.max(0,Math.min(1,x));
const smooth = x => {x=limit(x);return x*x*(3-2*x);};
const tau = Math.PI*2;
const HALF = Math.LN2*STEP;

// J_m(kr) cos(m theta) on a unit disk, clamped at a radial zero.
// Only evaluated during setup. This is a modal analogy, not a calibrated fluid solver.
function bessel(m,x){
  let term=1;
  for(let i=1;i<=m;i++)term*=x/(2*i);
  let sum=term;
  for(let i=1;i<=28;i++){
    term*=(-.25*x*x)/(i*(i+m));sum+=term;
    if(Math.abs(term)<1e-12)break;
  }
  return sum;
}

function modes(n){
  const a=Array.from({length:9},()=>new Float32Array(n*n));
  const roots=[[3,9.761023],[5,12.338604],[7,14.821269]];
  for(let j=1;j<n-1;j++)for(let i=1;i<n-1;i++){
    const x=i*2/(n-1)-1, y=j*2/(n-1)-1, k=j*n+i;
    const r=Math.hypot(x,y), angle=Math.atan2(y,x);
    if(r>=1)continue;
    a[0][k]=r;
    a[1][k]=smooth((1-r)/.13);
    a[2][k]=smooth(r/.21);
    roots.forEach(([m,z],l)=>{
      const mag=bessel(m,r*z)*(2.2+.18*l);
      a[3+l*2][k]=mag*Math.cos(angle*m);
      a[4+l*2][k]=mag*Math.sin(angle*m);
    });
  }
  return a;
}

// Per pixel RGBA = signed present height, fresh contour, signed old relief, wet glaze.
// Both render paths and the drifting lights read the same four values.
export class Ink {
  constructor(n=144){
    this.n=n;
    this.basis=modes(n);
    this.map=new Float32Array(n*n*4);
    this.next=new Float32Array(n*n*4);
    this.wave=new Float32Array(WIDTH);
    this.enabled=Object.fromEntries(VOICES.map(v=>[v,true]));
    this.reset();
  }
  reset(){
    this.map.fill(0);this.next.fill(0);this.wave.fill(0);
    this.direction=0;this.pitch=.5;this.running=false;this.revision=0;
    this.bass=this.pad=this.melody=this.arp=this.hats=this.tail=this.kick=0;
  }
  advance(s=QUIET,halfLife=2.8){
    if(!this.running && s===QUIET)return;
    const enabled=this.enabled;
    this.revision++;
    // Attack and release filters in seconds. No free-running oscillators.
    for(const [key,rise,fall] of [['bass',.21,.48],['pad',.34,.6],['melody',.067,.23],['arp',.085,.22],['tail',.12,.58]]){
      const v=enabled[key]?s[key]:0;
      this[key]+=(v-this[key])*(1-Math.exp(-STEP/(v>this[key]?rise:fall)));
    }
    this.hats=Math.max(this.hats*.826,enabled.hats?s.hats:0);
    this.kick=Math.max(this.kick*.90,enabled.kick?s.kick:0);
    if(s.melody>.045 && enabled.melody)this.pitch+=(s.pitch-this.pitch)*.083;
    const {pitch,bass,pad,melody,arp,hats,tail,kick}=this;
    this.direction+=arp*STEP*.73;
    // Circular 1:2:1 filter on the signed waveform before temporal integration.
    for(let i=0;i<WIDTH;i++){
      const f=(s.wave[(i+31)&31]+2*s.wave[i]+s.wave[(i+1)&31])*.25;
      this.wave[i]+=(f*melody-this.wave[i])*.13;
    }
    const n=this.n, p=this.map, out=this.next, w=this.wave, b=this.basis;
    const d=this.direction, mix=smooth((pitch-.15)/.64);
    const low=Math.max(0,1-2*mix), high=Math.max(0,2*mix-1), mid=1-low-high;
    const c3=low*Math.cos(d),s3=low*Math.sin(d);
    const c5=mid*Math.cos(d*1.21),s5=mid*Math.sin(d*1.21);
    const c7=high*Math.cos(d*1.44),s7=high*Math.sin(d*1.44);
    const retain=Math.exp(-HALF/(halfLife*(1+tail*1.8)));
    const flow=arp*.38+tail*.036;
    const across=4*n;
    let maximum=Math.max(bass,melody,pad,arp,hats,kick,tail);
    for(let j=1;j<n-1;j++){
      const vx=(j*2/(n-1)-1)*flow;
      for(let i=1;i<n-1;i++){
        const k=j*n+i, edge=b[1][k];
        if(!edge)continue;
        const r=b[0][k], q=k*4;
        const mode=b[3][k]*c3+b[4][k]*s3+b[5][k]*c5+b[6][k]*s5+b[7][k]*c7+b[8][k]*s7;
        // Fold the measured cycle into the contour of the resonating disk.
        const u=32*(1+r*(2.1+.68*pitch)-.16*mode-.22*pitch);
        const j0=u|0,t=u-j0;
        const sample=(w[j0&31]*(1-t)+w[(j0+1)&31]*t)*b[2][k];
        const shape=mode*melody;
        const height=(.41*shape+.37*sample+.30*bass*(1-r*r))*edge;
        const elevation=r-.136*shape-.058*sample;
        const delta=(elevation-(.18+.64*pitch))/.067;
        const line=1/(1+delta*delta);
        const crest=limit((.44*melody+Math.abs(shape)*.8)*line+Math.max(0,sample)*.39)*edge;
        const stain=(crest*.021+.003*Math.abs(shape)+.003*Math.abs(sample))*edge;
        // Backtrace tangential transport. Blend a small 3x3 Gaussian into the feedback.
        const vy=(1-i*2/(n-1))*flow;
        const ax=Math.abs(vx),ay=Math.abs(vy);
        const x=vx>0?4:-4, y=vy>0?across:-across;
        out[q]=height;out[q+1]=crest;
        for(let ch=2;ch<4;ch++){
          const m=q+ch, v=p[m];
          const adv=(p[m+x]-v)*ax+(p[m+y]-v)*ay+(p[m+x+y]-p[m+x]-p[m+y]+v)*ax*ay;
          const sides=p[m-4]+p[m+4]+p[m-across]+p[m+across];
          const corners=p[m-across-4]+p[m-across+4]+p[m+across-4]+p[m+across+4];
          const gauss=(4*v+2*sides+corners)*.0625;
          const history=(v+.91*adv+.09*(gauss-v))*retain;
          out[m]=ch===2 ? history+.031*(height-history)*melody : history+stain*(1-history);
          maximum=Math.max(maximum,Math.abs(out[m]));
        }
      }
    }
    this.map=out;this.next=p;
    this.running=true;
    if(maximum<.001)this.reset();
  }
}
