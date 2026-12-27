import {observatoryHarp} from './case.mjs'
import {instrument,finish,setLight,combine,filament,spun,relief} from './workshop.mjs'

// Sweep an oval case around a spine. The front and back meet at the inner lip.
// Strings, pins and chimes all follow the same sockets.
export function createCelestialHarp(T,options={}){
  if(options.form==='observatory')return observatoryHarp(T,options)
  const {strings=7,width=6,height=4,profile=.45,metal=0xe4ac59,
  frame=0x5e455d,wire=0xffde93,chimes=false,tile=null,ornament=1}=options
  if(!Number.isInteger(strings)||strings<1||strings>36||!(width>0&&height>0))throw RangeError('harp')
  const {group,add,own,dispose}=instrument(T,'Celestial harp')
  const V=(...xyz)=>new T.Vector3(...xyz)
  const map=tile?own(relief(T,tile)):null
  const gold=finish(T,{color:metal,metal:1}),brass=finish(T,{color:frame,metal:.62,map})
  const k=Math.min(width/6,height/4),edge=[]
  const roof=u=>height*(.86+.132*Math.sin(Math.PI*u)+profile*(u-.5)*.47)
  const x=u=>(u-.5)*width
  const knots=Array.from({length:33},(_,i)=>V(x(i/32),roof(i/32),0))
  const path=new T.CatmullRomCurve3(knots)
  const shape=[],uv=[],idx=[],N=120,M=20
  for(let i=0;i<=N;i++){
    const u=i/N,p=path.getPointAt(u),d=path.getTangentAt(u)
    const r=k*(.103+.089*Math.pow(2*u-1,4))
    for(let j=0;j<=M;j++){
      const a=j*2*Math.PI/M
      shape.push(p.x-d.y*r*Math.cos(a),p.y+d.x*r*Math.cos(a),1.25*r*Math.sin(a))
      uv.push(u,j/M)
      const b=i*(M+1)+j
      if(i&&j)idx.push(b-M-2,b-M-1,b,b-M-2,b,b-1)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(shape,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
  add(g,brass)
  for(const j of [1,4,8,12,17]){
    edge.push(filament(T,Array.from({length:61},(_,i)=>V(...shape.slice((2*i*(M+1)+j)*3,(2*i*(M+1)+j)*3+3))),
      (j===1||j===8?.027:.014)*k,68))
  }
  const orb=(r,p)=>new T.SphereGeometry(r,12,8).translate(...p.toArray())
  const band=(r,t,p)=>new T.TorusGeometry(r,t,6,36).translate(...p.toArray())
  const mounts=[]
  for(const side of [0,1]){
    const centre=knots[side*32],s=side?1:-1,a=centre.x
    edge.push(orb(.183*k,centre))
    for(const radius of [.18,.235,.324])edge.push(band(radius*k,.018*k,centre))
    if(ornament){
      for(let j=0;j<12;j++){
        const angle=Math.PI*j/6
        edge.push(orb(.032*k,centre.clone().add(V(.325*k*Math.cos(angle),.325*k*Math.sin(angle),0))))
      }
    }
    const leg=[V(a,0,0),V(a+.074*k*s,.32*k,0),V(a+.45*k*s,height*.44,0),
      V(a+.33*k*s,centre.y-.38*k,0),centre]
    mounts.push(filament(T,leg,.13*k,32,12))
    for(const j of [-1,1])edge.push(filament(T,leg.map(p=>p.clone().add(V(.096*j*k,0,.086*k))),.024*k))
    edge.push(spun(T,[[.35,0],[.36,.08],[.3,.13],[.23,.19],[.16,.38]].map(([r,h])=>[r*k,h*k])).translate(a,0,0))
  }
  if(!chimes){
    mounts.push(filament(T,[V(x(0),.22*k,0),V(0,.11*k,0),V(x(1),.22*k,0)],.14*k))
    edge.push(filament(T,[V(x(0),.31*k,.1*k),V(0,.21*k,.1*k),V(x(1),.31*k,.1*k)],.027*k))
  }
  add(combine(T,mounts),brass)
  const targets=[],voices=[],pivot=[]
  for(let i=0;i<strings;i++){
    const f=(i+.5)/strings,top=V(x(f),roof(f),0)
    const bottom=V(x(f),(.19+.1*(f*2-1)**2)*k,0)
    const socket=new T.Group()
    socket.position.copy(top)
    group.add(socket);pivot.push(socket)
    const len=top.y-bottom.y
    const stringMat=finish(T,{color:wire,metal:.7,lit:.34})
    const wireLength=chimes?len*.21:len
    add(new T.CylinderGeometry(.008*k,.008*k,wireLength,6).translate(0,-wireLength*.5,0),stringMat,socket)
    const bead=finish(T,{color:wire,lit:.8})
    add(orb(.051*k,V(0,0,.138*k)),bead,socket)
    edge.push(band(.079*k,.016*k,top.clone().add(V(0,0,.116*k))))
    const face=finish(T,{color:metal,metal:.88,map})
    own(face)
    if(chimes){
      const bell=new T.Group()
      socket.add(bell)
      const h=len*(.69-.17*f),r=Math.min(.266*k,width/strings*.208)
      bell.position.y=-wireLength-h
      const body=[[.89,.008],[1,0],[1.025,.037],[.91,.066],[.73,.121],[.61,.205],
        [.55,.39],[.54,.82],[.51,.888],[.4,.93],[.23,.95],[.18,.986],[0,1]]
      add(spun(T,body.map(([a,b])=>[a*r,b*h]),48),face,bell)
      const fillets=[]
      for(const [radius,y] of [[1,.036],[.83,.088],[.609,.21],[.563,.32],[.547,.763],
          [.55,.808],[.535,.87],[.399,.926],[.217,.974]]){
        fillets.push(new T.TorusGeometry(r*radius,r*.041,6,36).rotateX(Math.PI/2).translate(0,h*y,0))
      }
      if(ornament)for(let j=0;j<10;j++){
        const a=j*2*Math.PI/10
        const rail=Array.from({length:9},(_,m)=>{
          const b=a+.24*Math.sin(m*Math.PI/4)
          return V(.555*r*Math.cos(b),h*(.325+.055*m),.555*r*Math.sin(b))
        })
        fillets.push(filament(T,rail,.021*r,12,4))
      }
      fillets.push(new T.CylinderGeometry(.024*k,.017*k,.37*k,6).translate(0,-.14*k,0))
      add(combine(T,fillets),gold,bell)
      add(new T.OctahedronGeometry(.101*k).scale(.8,1.7,.8).translate(0,-.287*k,0),bead,bell)
      add(orb(r*.19,V(0,h*.579,r*.57)),bead,bell)
      targets.push({object:bell,point:V(0,h*.5,0),tip:V(0,-.29*k,0),top:V(0,h,0),index:i})
    }else{
      edge.push(orb(.053*k,bottom))
      targets.push({object:socket,point:V(0,-.5*len,0),tip:V(0,-len,0),top:V(0,0,0),index:i})
    }
    voices.push({face,bead,stringMat})
  }
  add(combine(T,edge),gold)
  function update(i,{color=wire,gain=0,swing=0}={}){
    const v=voices[i]
    if(!v)throw RangeError('string')
    setLight(v.face,color,gain,.5,gain*.42)
    setLight(v.bead,color,gain,.5,gain)
    setLight(v.stringMat,color,gain,.5,gain)
    if(chimes)pivot[i].rotation.z=swing
    else v.stringMat.uniforms.lamp.value=.34+gain*.7
  }
  function detail(on=true){
    for(const m of [brass,...voices.map(v=>v.face)])m.uniforms.detail.value=Number(on)
  }
  return {group,targets,update,detail,dispose}
}
