import {byDistance,particleRoute} from '../../skills/choreograph-particle-routes/scripts/routes.mjs'

const {PI,sin,cos,abs,pow,min,max}=Math, tau=2*PI
const metal='#e8c486', chalk='#fff2d1'
function rng(seed=299) {
  return ()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
}
function ellipse(g,x,y,a,b,tilt,c,opacity,lw=1,lo=0,hi=tau) {
  g.globalAlpha=opacity
  g.strokeStyle=c
  g.lineWidth=lw
  g.beginPath()
  g.ellipse(x,y,a,b,tilt,lo,hi)
  g.stroke()
}
function glow(g,x,y,r,c,k){
  if (k<.001) return
  const fill=g.createRadialGradient(x,y,0,x,y,r)
  fill.addColorStop(0,c)
  fill.addColorStop(.25,c+'64')
  fill.addColorStop(1,c+'00')
  g.globalAlpha=min(1,k)
  g.fillStyle=fill
  g.fillRect(x-r,y-r,2*r,2*r)
}
function ray(g,x,y,rx,ry,c,a) {
  g.fillStyle=c
  g.globalAlpha=min(1,a)
  g.beginPath()
  g.moveTo(x,y-ry)
  g.quadraticCurveTo(x+.042*rx,y-.045*ry,x+rx,y)
  g.quadraticCurveTo(x+.05*rx,y+.045*ry,x,y+ry)
  g.quadraticCurveTo(x-.05*rx,y+.045*ry,x-rx,y)
  g.quadraticCurveTo(x-.045*rx,y-.045*ry,x,y-ry)
  g.fill()
}
function dot(g,x,y,r,c,opacity) {
  g.fillStyle=c
  g.globalAlpha=min(1,opacity)
  g.beginPath()
  g.arc(x,y,r,0,tau)
  g.fill()
}
function thread(g,path,c,k,lw,lo=0,hi=1) {
  g.strokeStyle=c
  g.lineWidth=lw
  g.globalAlpha=k
  g.beginPath()
  const out=[]
  for (let j=0;j<=112;j++) {
    const [x,y]=path(lo+(hi-lo)*j/112,out)
    if (j) g.lineTo(x,y)
    else g.moveTo(x,y)
  }
  g.stroke()
}

export function createSky(canvas,tones) {
  const plate=document.createElement('canvas')
  const g=canvas.getContext('2d',{alpha:false}), b=plate.getContext('2d')
  let w,h,cx,cy,r,items,size,compact,routes,orbits,stars,wings
  function resize(width,height,points,pad) {
    w=width;h=height;items=points;size=pad
    compact=w<=730
    const scale=min(2,devicePixelRatio,2300/max(w,h))
    canvas.width=plate.width=Math.round(w*scale)
    canvas.height=plate.height=Math.round(h*scale)
    for(const ctx of [b,g]) ctx.setTransform(scale,0,0,scale,0,0)
    cx=w*.5
    cy=compact ? (96+points[0].y-pad*.57)*.5 : (.055*h+points[0].y)*.5
    r=min(w*(compact?.295:.194),h*.245,(points[0].y-pad*.57-cy)*.86)
    r=max(42,r)
    const rand=rng()
    const fill=b.createLinearGradient(0,0,0,h)
    fill.addColorStop(0,'#040817')
    fill.addColorStop(.48,'#0d1833')
    fill.addColorStop(1,'#040815')
    b.fillStyle=fill
    b.fillRect(0,0,w,h)
    b.globalCompositeOperation='lighter'
    // Dust follows two opposing, inclined streams.
    for(let i=0;i<180;i++) {
      const t=rand(), s=i%2?1:-1
      const x=w*t,y=cy+s*((t-.5)*r*1.28+r*(rand()-.5)*.78)
      glow(b,x,y,(rand()+.15)*r*.75,s>0?'#354bb1':'#317d97',.024+rand()*.056)
    }
    glow(b,cx,cy,r*1.65,'#2077bf',.25)
    stars=[]
    for(let i=0;i<Math.floor(w*h/158);i++) {
      const x=rand()*w,y=rand()*h,z=rand()
      const c=rand()>.72?'#ffdfa9':'#bce4ff'
      const fade=min(1,max(.08,(h*.86-y)/(h*.26))) * (x<w*.29&&y<h*.23?.36:1)
      dot(b,x,y,.21+.87*z**9,c,fade*(.13+.73*rand()))
      if(z>.989) {
        const a=rand()
        glow(b,x,y,11+rand()*13,c,fade*.18)
        stars.push([x,y,fade,1.9+4*a,c])
      }
    }
    // Observatory dial and engraved meridians.
    const ring=(f,alpha=.35,lw=.7,c=metal)=>ellipse(b,cx,cy,r*f,r*f,0,c,alpha,lw)
    for(const f of [.33,.347,.48,.68,.86,.881,1,1.023,1.095])ring(f)
    for(let j=0;j<192;j++){
      const a=j*tau/192, len=j%12===0?.081:j%4===0?.041:.016
      const x=cos(a), y=sin(a)
      b.strokeStyle=metal
      b.globalAlpha=j%12===0?.96:.51
      b.lineWidth=j%12===0?1.4:.74
      b.beginPath();b.moveTo(cx+r*1.02*x,cy+r*1.02*y)
      b.lineTo(cx+r*(1.02-len)*x,cy+r*(1.02-len)*y)
      b.stroke()
      if(j%12===0){
        const px=cx+r*1.095*x,py=cy+r*1.095*y
        dot(b,px,py,1.8,chalk,.92)
        ellipse(b,px,py,4,4,0,metal,.66)
        if(j%48===0) ray(b,px,py,8,9,chalk,.94)
      }
      if(j%2===0) dot(b,cx+r*.915*x,cy+r*.915*y,j%6?.6:1.23,metal,.61)
    }
    for(let i=0;i<12;i++) {
      const angle=tau*i/12
      ellipse(b,cx+r*.38*cos(angle),cy+r*.38*sin(angle),r*.49,r*.151,angle,metal,.26,.7)
      ellipse(b,cx+r*.38*cos(angle),cy+r*.38*sin(angle),r*.49,r*.175,angle,'#c5ebff',.18,.56)
    }
    for(let j=0;j<4;j++) {
      const f=.089+j*.032
      ellipse(b,cx,cy+r*.035,w*.71,r*f,0,metal,.24,.72)
    }
    for(const sign of [-1,1]) {
      const a=sign*.215
      ellipse(b,cx,cy,max(w*.488,r*1.38),r*.523,a,'#ffdea9',.42,.84)
      ellipse(b,cx,cy,max(w*.493,r*1.4),r*.539,a,'#7da7c6',.38,.6)
      for(let k=0;k<135;k++) {
        const u=k/135*tau
        const x=max(w*.488,r*1.38)*cos(u),y=r*.523*sin(u)
        dot(b,cx+x*cos(a)-y*sin(a),cy+x*sin(a)+y*cos(a),k%9?.67:1.64,chalk,.52)
      }
    }
    routes=tones.map((color,i)=>{
      const side=i<2?-1:1, outside=i===0 || i===3
      const p=items[i]
      glow(b,p.x,p.y,pad*1.6,color,.16)
      const list=[]
      // Bend each line in depth. Project once, keeping the mount fixed at z=0.
      for (let k=-4;k<=4;k++) {
        const path=byDistance(u=>{
          const v=1-u, fan=sin(PI*u)
          const end=(outside?.39:.235)*side
          const x=v**3*(p.x-cx)+3*v*v*u*side*r*(outside?1.52:.24)+
            3*v*u*u*r*side*(outside?1.71:1.12)+u**3*r*end+
            .044*k*r*fan*cos(u*tau*1.17+.2*i)
          const y=v**3*(p.y-cy)+3*v*v*u*r*(outside?1.3:1.15)+
            3*v*u*u*r*(outside?-1.17:.75)+u**3*r*(outside?-.24:.08)+
            k*.049*r*fan*sin(u*tau*1.5+i)
          const z=fan*(.12*sin(u*tau*1.5+i)+k*.014)
          return [cx+x/(1+z),cy+y/(1+z),r*z]
        })
        thread(b,path,color,k===0?.5:.17,k===0?1:.6)
        list.push(particleRoute(path,{count:outside?100:73,seed:524+i*13+k,drift:(outside?.108:.138)+.003*k}))
      }
      return list
    })
    // Each completion inks one half of an engraved orbit. The last movement
    // sends all four answering crests down the outer wings on different beats.
    wings=tones.map((_,i)=>{
      const left=i<2
      const angle=(i%2===0 ? 1:-1)*.215
      return [-1,0,1].map(k=>{
        const path=byDistance(u=>{
          const t=(left?PI:0)+(u-.5)*PI
          const x=max(w*.488,r*1.38)*cos(t)
          const y=r*(.523+k*.031*sin(PI*u))*sin(t)
          return [cx+x*cos(angle)-y*sin(angle),cy+x*sin(angle)+y*cos(angle),r*.27*sin(t)]
        })
        return particleRoute(path,{count:k===0?158:94,drift:.086+.012*k,tails:k===0?4:0,seed:33+43*i+k,spacing:.0048})
      })
    })
    orbits=tones.map((color,i)=>{
      const a=PI*(.12+.25*i)
      const group=[]
      for(let k=-2;k<=2;k++){
        const loop=byDistance(u=>{
          const t=u*tau-Math.PI*.5+i
          const x=r*(.86+.033*k)*cos(t)
          const y=r*(.28+.02*k)*sin(t)
          const z=.32*sin(t)
          return [cx+(x*cos(a)-y*sin(a))/(1+z),cy+(x*sin(a)+y*cos(a))/(1+z),z*r]
        })
        thread(b,loop,color,k===0?.39:.18,.82)
        group.push(particleRoute(loop,{count:80,seed:i+48+k*18,drift:.073+.004*k,tails:k===0?3:0,spacing:.006}))
      }
      return group
    })
    b.globalCompositeOperation='source-over'
    b.globalAlpha=1
  }
  function paint({lanes,beat,time,counts,need,recent,age,still,final,drawback,active}){
    g.globalCompositeOperation='source-over'
    g.globalAlpha=1
    g.drawImage(plate,0,0,w,h)
    g.globalCompositeOperation='lighter'
    for(let i=0;i<stars.length;i++){
      const [x,y,a,s,c]=stars[i]
      ray(g,x,y,s,s*1.5,c,a*(.54+.4*sin(i+time*.77)))
    }
    const mix=lanes.reduce((sum,v)=>sum+v.gain,0)/4
    const breath=still?0:drawback
    let color
    function emit(x,y,z,k,seed,u,tail){
      const a=min(.99,k*(1.8-z/r))
      const s=(.53+pow(seed,5)*1.29)*(1.18-z/r)*(tail?.6:1)
      g.globalAlpha=a
      g.fillStyle=seed>.934 ? chalk : color
      g.fillRect(x-s/2,y-s/2,s,s)
      if (!tail && seed>.968 && a>.12) {
        glow(g,x,y,4+10*k,color,.42*a)
        ray(g,x,y,s*1.6,s*2.7,chalk,.92*a)
      }
    }
    lanes.forEach((v,i)=>{
      color=tones[i]
      const energy=(.15+.88*v.gain)*(1-.45*breath)
      const base={beat:active?beat:time*.85,still,stride:compact?2:1,gain:energy,front:v.front,attack:v.attack}
      for(const draw of routes[i]) draw(base,emit)
      const spin={...base,reverse:i%2===0,gain:.14+energy*(final?1:.81)}
      for(const draw of orbits[i]) draw(spin,emit)
      if(v.memory>0) {
        const outer={...base,gain:v.memory*(.42+energy*(final?1.35:.83)),reverse:i===0||i===3}
        for (const draw of wings[i]) draw(outer,emit)
      }
      const a=PI-i*PI*.5
      const theta=a+PI*.25
      if(v.memory>0){
        const q=r*1.064
        ellipse(g,cx,cy,q,q,0,color,.84,1+r*.008,a+.034,a+.034+1.5*v.memory/.86)
        glow(g,cx+cos(theta)*q,cy+sin(theta)*q,r*.52,color,.24*v.memory)
      }
      // Orbiting jewel with a short wake on the same ellipse as its dial.
      const t=(i%2?-1:1)*base.beat*.24+theta
      const rot=PI*(.12+.25*i)
      for(let k=0;k<=(still?0:15);k++) {
        const u=t-(i%2?-1:1)*k*.018
        const z=1+.32*sin(u)
        const x=r*.86*cos(u)/z,y=r*.28*sin(u)/z
        const px=cx+x*cos(rot)-y*sin(rot),py=cy+x*sin(rot)+y*cos(rot)
        if(!k){
          glow(g,px,py,15+42*energy,color,.56+energy)
          ray(g,px,py,5+7*energy,7+13*energy,'#fffbee',.9)
        }
        dot(g,px,py,k?1.2:2.1,color,.84*(1-k/16))
      }
      const p=items[i]
      if(v.gain>.02)glow(g,p.x,p.y,size*1.65,color,.33*v.gain)
      for(let k=0;k<need;k++){
        const rad=size*(.52+.054*k)
        const on=counts[i]>k
        ellipse(g,p.x,p.y,rad,rad,0,on?color:metal,on?.93:.54,on?1.9:.83)
        const x=p.x+(k-(need-1)*.5)*12
        const y=p.y-size*.61
        if(on)ray(g,x,y,5,6,color,.92)
        else ellipse(g,x,y,2.45,2.45,0,metal,.9)
      }
      if(i===recent && age>=0 && age<1.16 && !still){
        ellipse(g,p.x,p.y,size*(.48+.56*(1-(1-age/1.16)**3)),size*(.48+.56*(1-(1-age/1.16)**3)),0,color,.82*(1-age/1.16))
      }
    })
    // Nested brass sun. Opaque centre keeps high-energy paths from whitening it.
    g.globalCompositeOperation='source-over'
    dot(g,cx,cy,.225*r,'#061023',.91)
    g.globalCompositeOperation='lighter'
    for(let j=0;j<48;j++) {
      const a=j*tau/48+beat*.04
      const s=j%6===0?2.1:.72
      dot(g,cx+cos(a)*r*.264,cy+sin(a)*r*.264,s,metal,.77)
    }
    for(const f of [.158,.18,.222,.235]) ellipse(g,cx,cy,r*f,r*f,0,metal,.71,.87)
    glow(g,cx,cy,r*.67,'#ffa94c',.28+.39*mix)
    glow(g,cx,cy,r*.225,chalk,.55+.45*mix)
    const sun=r*(.155+.074*mix)*(1-.49*breath)
    g.save()
    g.translate(cx,cy)
    g.rotate(PI*.25)
    ray(g,0,0,.74*sun,.74*sun,metal,.88)
    g.restore()
    ray(g,cx,cy,sun,sun*1.48,chalk,.99)
    ray(g,cx,cy,sun*3.2,sun*.35,metal,.56)
    g.globalAlpha=1
    g.globalCompositeOperation='source-over'
  }
  return {resize,paint}
}
