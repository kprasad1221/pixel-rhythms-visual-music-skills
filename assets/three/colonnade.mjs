import {carvedCapital} from './carving.mjs'
import {instrument,finish,setLight,spun,filament,combine} from './workshop.mjs'

// Place the aisle along a straight line or supply its ground plan in x,z.
export function createMarbleColonnade(T,{count=6,spacing=3,plan,height=6,radius=.36,
  marble=0x94849e,gold=0xf6bd65,ornament=1,form='grove',archRise=1.58,arches=true}={}){
  if(plan)count=plan.length
  if(!Number.isInteger(count)||count<1||!(height>4*radius&&radius>0&&spacing>0))throw RangeError('colonnade')
  const {group,add,dispose}=instrument(T,'Marble colonnade')
  const V=(...p)=>new T.Vector3(...p)
  const feet=Array.from({length:count},(_,i)=>plan?V(plan[i][0],0,plan[i][1]):V((i-(count-1)/2)*spacing,0,0))
  const metal=finish(T,{color:gold,metal:1}),faces=[],trim=[],lamps=[]
  const head=height-1.21*radius,base=1.04*radius,r=radius
  const lathe=(p,n=28)=>spun(T,p,n)
  const shaft=lathe([[1.05*r,base-.14*r],[.99*r,base],[.95*r,base+.07*r],
    ...Array.from({length:11},(_,i)=>[r*(.94-.14*i/10+.034*Math.sin(Math.PI*i/10)),base+(head-base)*(.01+.097*i)]),
    [.82*r,head],[.9*r,head+.094*r]],80)
  const pos=shaft.attributes.position
  for(let i=0;i<pos.count;i++){
    const a=Math.atan2(pos.getX(i),pos.getZ(i)),f=1-.036*(.5+.5*Math.cos(20*a))
    pos.setX(i,pos.getX(i)*f);pos.setZ(i,pos.getZ(i)*f)
  }
  shaft.computeVertexNormals()
  const stone=finish(T,{color:marble,stone:1}),mouldings=[]
  const ring=(h,a,b)=>lathe([[a*r,h-.067*r],[b*r,h-.022*r],[b*r,h+.025*r],[a*r,h+.067*r]])
  const shafts=feet.map((p,i)=>{
    const mat=finish(T,{color:marble,stone:1})
    const o=add(shaft,mat);o.position.copy(p);o.userData.course=i
    const shift=g=>g.translate(p.x,0,p.z)
    for(const h of [0,height]){
      const s=h? -1:1
      const profile=[[1.58,0],[1.58,.16],[1.38,.18],[1.36,.31],[1.25,.4],[1.28,.54],[1.14,.68],[1.06,.88],[.89,1.16]]
      mouldings.push(shift(lathe(profile.map(([x,y])=>[x*r,h+s*y*r]))))
      for(const [x,y] of [[1.57,.16],[1.28,.48],[1.09,.8],[.93,1.12]])trim.push(shift(ring(h+s*y*r,x-.06,x+.04)))
    }
    if(form==='observatory')mouldings.push(...carvedCapital(T,p,r,height))
    if(ornament && (ornament>=1||i<2||i>=count-2)){
      for(let j=0;j<12;j++){
        const a=j*Math.PI/6
        const blade=new T.SphereGeometry(1,6,4).scale(.168*r,.52*r,.18*r)
        blade.rotateX(.52).rotateY(a).translate(1.09*r*Math.sin(a),height-r*.68,1.09*r*Math.cos(a))
        trim.push(shift(blade))
      }
      for(let j=0;j<4;j++){
        const a=(j+.5)*Math.PI*.5
        trim.push(shift(new T.CylinderGeometry(.019*r,.019*r,head-base,5).translate(
          .88*r*Math.sin(a),(head+base)*.5,.88*r*Math.cos(a))))
      }
    }
    const lamp=p.clone().add(V(0,height-.46*r,1.51*r))
    lamps.push(lamp)
    trim.push(new T.SphereGeometry(.24*r,12,8).translate(...lamp.toArray()))
    if(i&&(typeof arches==='function'?arches(i):arches)){
      const a=feet[i-1],d=p.clone().sub(a).normalize(),normal=V(-d.z,0,d.x)
      for(const [offset,z,width] of [[0,0,.64],[.51,.23,.14],[-.51,.23,.12],[.92,0,.08]]){
        const path=Array.from({length:25},(_,k)=>{
          const q=k*Math.PI/24
          return a.clone().lerp(p,.5-.5*Math.cos(q)).addScaledVector(normal,z*r)
            .add(V(0,height+(archRise+offset*r)*Math.sin(q),0)).addScaledVector(d,-Math.cos(q)*offset*r)
        })
        ;(width>.5?mouldings:trim).push(filament(T,path,width*r,30,width>.5?9:5))
      }
    }
    faces.push(mat)
    return o
  })
  add(combine(T,mouldings),stone)
  add(combine(T,trim),metal)
  const light=finish(T,{color:0xffce79,lit:.96})
  add(combine(T,lamps.map(p=>new T.SphereGeometry(r*.137,8,6).translate(p.x,p.y,p.z+.18*r))),light)
  function update(i,{color=gold,gain=0,front=-1,after=0}={}){
    if(!faces[i])throw RangeError('column')
    setLight(faces[i],color,gain,front,after)
  }
  return {group,feet,lamps,shafts,update,dispose}
}
