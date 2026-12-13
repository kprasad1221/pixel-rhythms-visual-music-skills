import { outline } from './materials.mjs';

const PAD = 1.055;
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const smooth=t=>t*t*(3-2*t);
function blend4(source,k,n,x,y){
  const a=source[k]+(source[k+1]-source[k])*x;
  const b=source[k+n]+(source[k+n+1]-source[k+n])*x;
  return a+(b-a)*y;
}

// Precompute the projection from the carved rim back to the circular water grid.
// Optical updates can then interpolate the field across pixels instead of exposing grid cells.
export function makeOptics(map, material, field, size) {
  const source=document.createElement('canvas');source.width=source.height=map.naturalWidth;
  const s=source.width, g=field.size, count=size*size;
  const reader=source.getContext('2d',{willReadFrequently:true});
  reader.drawImage(map,0,0,s,s);
  const rgb=reader.getImageData(0,0,s,s).data;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d'), frame=ctx.createImageData(size,size),out=frame.data;
  const ix=new Float32Array(count),iy=new Float32Array(count),cell=new Int16Array(count);
  const wx=new Float32Array(count),wy=new Float32Array(count);
  const sx=new Float32Array(g*g),sy=new Float32Array(g*g);
  cell.fill(-1);
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const k=j*size+i,x=((i+.5)/size*2-1)*PAD,y=((j+.5)/size*2-1)*PAD;
    const r=Math.hypot(x,y),a=Math.atan2(y,x),shape=outline(a,material);
    const deform=1+(shape-1)*smooth(clamp((r-.36)/.64,0,1));
    const nx=x/deform,ny=y/deform,rr=Math.hypot(nx,ny);
    if(rr>1.004)continue;
    const texX=clamp(nx*.5+.5,0,1),texY=clamp(ny*.5+.5,0,1);
    const gx=clamp(texX*(g-1),1,g-2.001),gy=clamp(texY*(g-1),1,g-2.001);
    const gx0=Math.floor(gx),gy0=Math.floor(gy);
    cell[k]=gy0*g+gx0;wx[k]=gx-gx0;wy[k]=gy-gy0;
    ix[k]=texX*(s-1);iy[k]=texY*(s-1);
    out[4*k+3]=clamp((1.004-rr)*size,0,1)*255;
  }
  const ink=field.ink, n=ink.n;
  const glaze=new Float32Array(g*g),light=new Float32Array(g*g),offset=new Float32Array(g*g);
  function tint(x,y,colors){
    const a=4*(Math.floor((y*.5+.5)*s)*s+Math.floor((x*.5+.5)*s));
    return colors.map((c,k)=>c*.68+.32*rgb[a+k]/255);
  }
  function update(memory) {
    const h=field.height,wet=field.wet,old=field.residue,acc=material.accent,gold=material.glint;
    const p=ink.map;
    for(let j=1;j<g-1;j++)for(let i=1;i<g-1;i++){
      const a=4*(Math.round(j*(n-1)/(g-1))*n+Math.round(i*(n-1)/(g-1))),k=j*g+i;
      const gx=p[a+4]-p[a-4]+.64*(p[a+6]-p[a-2])*memory+.24*(p[a+7]-p[a-1])*memory;
      const gy=p[a+n*4]-p[a-n*4]+.64*(p[a+n*4+2]-p[a-n*4+2])*memory+.24*(p[a+n*4+3]-p[a-n*4+3])*memory;
      sx[k]=(h[k+1]-h[k-1])*.88+(old[k+1]-old[k-1])*.72*memory+(wet[k+1]-wet[k-1])*.13+gx*.41-gy*.51*ink.arp;
      sy[k]=(h[k+g]-h[k-g])*.88+(old[k+g]-old[k-g])*.72*memory+(wet[k+g]-wet[k-g])*.13+gy*.41+gx*.51*ink.arp;
      offset[k]=p[a]*.084+p[a+2]*.043*memory;
      glaze[k]=p[a+3]*memory;
      light[k]=p[a+1];
    }
    for(let k=0;k<count;k++){
      const c=cell[k];if(c<0)continue;
      const dx=wx[k],dy=wy[k];
      const gx=blend4(sx,c,g,dx,dy),gy=blend4(sy,c,g,dx,dy);
      const history=blend4(old,c,g,dx,dy)*memory,w=blend4(wet,c,g,dx,dy);
      const film=1-1/(1+history*2.8);
      const oldInk=blend4(glaze,c,g,dx,dy);
      const front=blend4(light,c,g,dx,dy);
      const bend=blend4(offset,c,g,dx,dy)+film*.045;
      const len=.25/Math.sqrt(1+42*(gx*gx+gy*gy));
      const px=clamp(ix[k]+s*(gx*len+(ix[k]/s-.5)*bend),0,s-1.001);
      const py=clamp(iy[k]+s*(gy*len+(iy[k]/s-.5)*bend),0,s-1.001);
      const x0=px|0,y0=py|0,fx=px-x0,fy=py-y0;
      const a=4*(y0*s+x0),b=a+4*s;
      const highlight=Math.min(.93,Math.max(0,-gx*.85-gy*.55)*3.3);
      const shade=1-Math.min(.54,Math.max(0,gx*.7+gy*.7)*2.68);
      const gloss=clamp(oldInk+ink.pad*.6,0,1);
      const facet=Math.min(1,Math.abs(rgb[a+1]-rgb[a+5])/64);
      const shine=(w*.24+film*.28+oldInk*.095+front*front*.31)*255;
      const crest=highlight*(124+75*gloss)+70*ink.hats*gloss*facet*facet;
      for(let channel=0;channel<3;channel++){
        const c0=rgb[a+channel]+(rgb[a+4+channel]-rgb[a+channel])*fx;
        const c1=rgb[b+channel]+(rgb[b+4+channel]-rgb[b+channel])*fx;
        out[4*k+channel]=(c0+(c1-c0)*fy)*shade*(1-film*.41)+acc[channel]*shine+gold[channel]*crest;
      }
    }
    ctx.putImageData(frame,0,0);
  }
  update(0);
  return {canvas,padding:PAD,update,tint};
}
