// One strip row is 1/60 s. Keep the transport as the only clock for reading it.
export const VOICES = ['bass','kick','pad','melody','arp','hats','tail'];
export const WIDTH = 32, STRIDE = WIDTH + 8, FPS = 60;
const clamp = v => Math.min(1,Math.max(0,v));
export const QUIET = Object.freeze({bass:0,kick:0,pad:0,melody:0,pitch:.5,arp:0,hats:0,tail:0,wave:new Float32Array(WIDTH)});

export class Score {
  constructor(bytes) {
    if(bytes.length !== 120*FPS*STRIDE) throw new Error('Incomplete Bell Vault III analysis');
    this.bytes=bytes;
    this.wave=new Float32Array(WIDTH);
    this.reset();
  }
  reset(){this.last=-1;}
  at(seconds){
    const x=Math.min(this.bytes.length/STRIDE-1, Math.max(0, seconds*FPS));
    const i=Math.floor(x), mix=x-i;
    const a=i*STRIDE,b=Math.min(a+STRIDE,this.bytes.length-STRIDE), data=this.bytes;
    const val=k=>(data[a+k]+(data[b+k]-data[a+k])*mix)/255;
    // An impulse is consumed exactly once even when rendering more or less often.
    let kick=0,hats=0;
    const from=this.last<0 || i<this.last-8 ? i : Math.max(i-8,this.last+1);
    for(let j=from;j<=i;j++){
      kick=Math.max(kick,data[j*STRIDE+1]/255);
      hats=Math.max(hats,data[j*STRIDE+6]/255);
    }
    this.last=from>i?this.last:i;
    for(let j=0;j<WIDTH;j++)this.wave[j]=val(8+j)*2-1;
    return {bass:val(0),kick,pad:val(2),melody:val(3),pitch:val(4),
      arp:val(5),hats,tail:val(7),wave:this.wave};
  }
}

// Align one signed cycle to a rising crossing. In a mix the strongest partial is a proxy.
export function sampleCycle(pcm, period, out){
  const center=pcm.length>>1;
  let best=0,start=center;
  for(let k=center-Math.ceil(period);k<center+period;k++){
    if(pcm[k]>0 || pcm[k+1]<=0)continue;
    const slope=pcm[k+1]-pcm[k];
    const weight=slope/(1+((k-center)/period)**2);
    if(weight>best){best=weight;start=k-pcm[k]/slope;}
  }
  let mean=0,peak=.008;
  for(let i=0;i<WIDTH;i++){
    const f=start+period*i/WIDTH,k=f|0;
    out[i]=pcm[k]+(pcm[k+1]-pcm[k])*(f-k);
    mean+=out[i]/WIDTH;
  }
  for(let i=0;i<WIDTH;i++)peak=Math.max(peak,Math.abs(out[i]-mean));
  for(let i=0;i<WIDTH;i++)out[i]=(out[i]-mean)/peak;
  return out;
}

export function fromMix(signal, spectrum, pcm, hzPerBin, wave){
  const [low,mid,high]=signal.level, [kick,attack,hat]=signal.hit;
  let peak=Math.ceil(175/hzPerBin);
  for(let i=peak+1;i<1450/hzPerBin;i++)if(spectrum[i]>spectrum[peak])peak=i;
  const pitch=clamp(Math.log2(peak*hzPerBin/185)/3);
  sampleCycle(pcm,pcm.length/peak,wave);
  return {bass:low,kick,pad:.75*mid+.25*low,melody:mid,pitch,arp:Math.min(1,attack+.32*high*mid),
    hats:Math.max(hat,high*.24),tail:signal.midActive?0:mid,wave};
}
