import {MATERIALS, visitSparks, WATER_HEIGHT} from './materials.mjs';
import {makeOptics} from './optics.mjs';

function fetchImage(src) {
  return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=src;});
}
export async function createCanvasScene(mount,field,voices,invalidate) {
  const [maps,shells]=await Promise.all([
    Promise.all(MATERIALS.map(m=>fetchImage('./assets/'+m.map+'.webp'))),
    Promise.all(['glass','pearl','bell'].map(key=>fetchImage('./assets/'+key+'-shell.webp')))
  ]);
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  const optics=[], size=mount.clientWidth>550?550:410;
  let w=1,h=1,cx=0,cy=0,rx=1,ry=1,current=0,version=-1,lastMemory=null;
  function resize(){
    const rect=mount.getBoundingClientRect();
    const dpr=Math.min(window.devicePixelRatio||1,1.6);
    const width=Math.max(1,Math.round(rect.width*dpr)),height=Math.max(1,Math.round(rect.height*dpr));
    // Assigning canvas.width, even to itself, erases a resting exhibit after the first paint.
    if(canvas.width===width && canvas.height===height && w===rect.width && h===rect.height)return;
    w=rect.width;h=rect.height;canvas.width=width;canvas.height=height;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    cx=w*.5;cy=h*.464;rx=Math.min(w*.432,h*.681);ry=rx*.645;
    invalidate();
  }
  function setMaterial(i) {
    current=i;
    if(!optics[i])optics[i]=makeOptics(maps[i],MATERIALS[i],field,size);
    version=-1;
  }
  setMaterial(0);mount.append(canvas);
  const observer=new ResizeObserver(resize);observer.observe(mount);resize();
  return {
    canvas,setMaterial,
    pick(x,y){
      const b=canvas.getBoundingClientRect(),nx=(x-b.left-cx)/(rx*.956),nz=(y-b.top-cy)/(ry*.956);
      return nx*nx+nz*nz<.965?{x:nx,z:nz}:null;
    },
    render({memory,reply,hover}) {
      ctx.clearRect(0,0,w,h);
      ctx.save();ctx.translate(cx,cy+ry*.48);ctx.scale(rx*1.25,ry*1.06);
      const shade=ctx.createRadialGradient(0,0,.25,0,0,1);shade.addColorStop(0,'rgba(0,3,6,.94)');shade.addColorStop(1,'rgba(0,3,6,0)');
      ctx.fillStyle=shade;ctx.fillRect(-1,-1,2,2);ctx.restore();
      const op=optics[current];
      const tick=Math.floor((field.steps+field.ink.revision)/2);
      if(version!==tick || lastMemory!==memory){
        op.update(+memory);version=tick;lastMemory=memory;
      }
      const sizeX=rx*.968*op.padding,sizeY=ry*.968*op.padding;
      ctx.drawImage(op.canvas,cx-sizeX,cy-sizeY,2*sizeX,2*sizeY);
      const scale=rx/500;
      ctx.drawImage(shells[current],cx-560*scale,cy-370*scale,1120*scale,800*scale);
      if(reply) {
        ctx.save();ctx.globalCompositeOperation='lighter';
        for(const event of voices.replies) {
          const t=voices.time-event.start;
          if(t<=0||t>=.98)continue;
          const a=event.angle+(event.id%2?1:-1)*(.21+t*.74);
          const px=cx+.91*Math.cos(a)*rx,py=cy+.91*Math.sin(a)*ry;
          const glow=ctx.createRadialGradient(px,py,0,px,py,rx*.14);
          const e=Math.sin(Math.PI*t/.98)*event.strength*.27;
          glow.addColorStop(0,'rgba(124,224,201,'+e+')');glow.addColorStop(1,'rgba(124,224,201,0)');
          ctx.fillStyle=glow;ctx.fillRect(px-rx*.14,py-rx*.14,rx*.28,rx*.28);
        }
        const emit=(x,y,z,e,size,tint,layer=0)=>{
          const px=cx+x*rx, py=cy+z*ry-(y-WATER_HEIGHT)*rx*.77,rad=Math.max(1,size*rx/460);
          if(layer)tint=op.tint(x,z,tint);
          const rgb=tint.map(k=>Math.round(k*255)).join(',');
          const glow=ctx.createRadialGradient(px,py,0,px,py,rad);
          glow.addColorStop(0,'rgba('+(layer===1?rgb:'255,250,224')+','+e+')');glow.addColorStop(.25,'rgba('+rgb+','+e*.83+')');glow.addColorStop(1,'rgba('+rgb+',0)');
          ctx.fillStyle=glow;ctx.fillRect(px-rad,py-rad,rad*2,rad*2);
        };
        field.threads.visit(current,+memory,emit);
        visitSparks(voices,current,emit);ctx.restore();
      }
      if(hover){ctx.beginPath();ctx.ellipse(cx+hover.x*rx*.952,cy+hover.z*ry*.952,rx*.035,ry*.035,0,0,Math.PI*2);ctx.strokeStyle='#b2e8d999';ctx.lineWidth=1;ctx.stroke();}
    },
    dispose(){observer.disconnect();canvas.remove();}
  };
}
