import { WATER_RADIUS, WATER_HEIGHT, MATERIALS, outline } from './materials.mjs';
import { STEP } from './field.mjs';

const clamp=x=>Math.max(0,Math.min(1,x));
const blend=(a,b,x)=>a+(b-a)*x;
const fraction=x=>x-Math.floor(x);
const nLights=1250;
function sample(a,k,stride,row,u,v){
  const top=blend(a[k],a[k+stride],u);
  return blend(top,blend(a[k+row],a[k+row+stride],u),v);
}

// Stable sites suspended in the water. Only sites touched by a front can shine.
// Gradients steepen the current, then drag and a tether let it come to rest.
export class Threads {
  constructor(){
    this.points=Array.from({length:nLights},(_,j)=>{
      const a=j*2.39996323+.18*Math.sin(5*j);
      const r=.918*Math.sqrt((j+.5)/nLights);
      return {x0:r*Math.cos(a),y0:r*Math.sin(a),weight:fraction(j*.75487766+.2)**3};
    });
    this.reset();
  }
  reset(){
    for(const pt of this.points)Object.assign(pt,{x:pt.x0,y:pt.y0,vx:0,vy:0,hot:0,life:0,level:0,old:0});
    this.running=false;
  }
  advance(field,ink){
    if(!ink.running && !field.running && !this.running)return;
    const h=field.height, n=field.size, g=ink.n, f=ink.map, d=4*g;
    let max=0;
    for(const p of this.points){
      const x=p.x*.5+.5,y=p.y*.5+.5;
      const ax=x*(n-1),ay=y*(n-1),bx=x*(g-1),by=y*(g-1);
      const a=(ax|0)+n*(ay|0),b=4*((bx|0)+g*(by|0));
      const u=ax%1,w=ay%1,r=bx%1,s=by%1;
      // Continuous gradients prevent points snapping at cell boundaries.
      const dx=sample(f,b+4,4,d,r,s)-sample(f,b-4,4,d,r,s)
        +.42*(sample(f,b+5,4,d,r,s)-sample(f,b-3,4,d,r,s))
        +2.5*(sample(h,a+1,1,n,u,w)-sample(h,a-1,1,n,u,w));
      const dy=sample(f,b+d,4,d,r,s)-sample(f,b-d,4,d,r,s)
        +.42*(sample(f,b+d+1,4,d,r,s)-sample(f,b-d+1,4,d,r,s))
        +2.5*(sample(h,a+n,1,n,u,w)-sample(h,a-n,1,n,u,w));
      const curl=.45+ink.arp*2.2;
      const tx=(dy*curl-dx*.44)+ink.arp*p.y*.12+(p.x0-p.x)*1.62;
      const ty=(-dx*curl-dy*.44)-ink.arp*p.x*.12+(p.y0-p.y)*1.62;
      p.vx+=.132*(tx-p.vx);p.vy+=.132*(ty-p.vy);
      p.x+=STEP*p.vx;p.y+=STEP*p.vy;
      const r2=p.x*p.x+p.y*p.y;
      if(r2>.91){const cut=Math.sqrt(.91/r2);p.x*=cut;p.y*=cut;}
      const speed=clamp(Math.hypot(p.vx,p.vy)*3.2);
      const water=sample(h,a,1,n,u,w),wet=sample(field.wet,a,1,n,u,w);
      const excitation=sample(f,b+1,4,d,r,s)*1.38+wet*2.2+.8*Math.abs(water);
      const intensity=clamp((excitation+p.weight*.56-.69)*2)*(1+.55*ink.hats);
      p.hot+=(speed-p.hot)*.15;
      p.life+=(intensity-p.life)*(intensity>p.life?.31:.061);
      p.level=.142*water+.014*wet+.054*sample(f,b,4,d,r,s);
      p.old=.030*sample(field.residue,a,1,n,u,w)+.027*sample(f,b+2,4,d,r,s);
      max=Math.max(max,p.life);
    }
    this.running=max>.003;
  }
  visit(look,memory,visit){
    const mat=MATERIALS[look];
    for(const p of this.points){
      if(p.life<.022)continue;
      const shape=outline(Math.atan2(p.y,p.x),mat);
      const r=WATER_RADIUS*(1+(shape-1)*clamp((Math.hypot(p.x,p.y)-.36)/.64));
      const x=p.x*r, z=p.y*r, y=WATER_HEIGHT+p.level+p.old*memory;
      const gain=p.life*(.54+.47*p.weight);
      const tint=mat.accent.map((v,i)=>blend(v,mat.glint[i],p.hot));
      const width=4+10*p.weight;
      // The reflection is short, broad and anchored below the same particle.
      visit(x,y+.009,z,gain*.29,width*2.65,tint,1);
      visit(x,y+.012+.024*p.hot*p.weight,z,gain,width,tint,2);
      if(p.hot>.2)visit(x-.064*p.vx,y+.01,z-.064*p.vy,gain*.41,width*.79,tint,2);
    }
  }
}
