import {groveKnots} from './carving.mjs'
import {instrument,finish,setLight,randomStream,tint} from './workshop.mjs'

// A family of root-to-bud splines gathered through one wind-bent waist.
// Normalized height controls the silhouette. UV.y preserves route distance.
export function createLuminousTree(T,{seed=83,form='grove',branches=form==='observatory'?7:8,height=6,spread=1,curve=.42,
  foliage=1,bark=0x584357,leaf=0xffac80,light=0xffdea0,illumination=.34}={}){
  if(form==='observatory'&&branches!==7)throw RangeError('Observatory uses seven carved branches')
  if(!Number.isInteger(branches)||branches<1||branches>64||!(height>0&&spread>0&&foliage>=0&&foliage<=4))
    throw RangeError('tree dimensions')
  const {group,add,own,dispose}=instrument(T,'Luminous tree')
  const rng=randomStream(seed),tau=Math.PI*2
  const V=(x,y,z)=>new T.Vector3(x,y,z).multiplyScalar(height/6)
  const routes=[],buds=[],leaves=[],petals=[],aura=[]
  const positions=[],indices=[],uv=[]
  const drift=y=>curve*(.72*Math.sin(1.42*y-.23)+.23*Math.sin(3*y))*(1-Math.exp(-y))
  function carve(knots,radii,n,k,bottom=0,top=1,twist=1){
    const path=new T.CatmullRomCurve3(knots)
    const section=path.computeFrenetFrames(n,false),offset=positions.length/3
    for(let j=0;j<=n;j++){
      const u=j/n,center=path.getPointAt(u),a=u*(radii.length-1)
      const b=Math.min(radii.length-2,Math.floor(a))
      const radius=(radii[b]+(radii[b+1]-radii[b])*(a-b))*height/6
      for(let i=0;i<=k;i++){
        const angle=i*tau/k+twist*u
        const r=radius*(1+.17*Math.cos(angle*4-u*9)+.075*Math.sin(angle*7+u*12))
        const p=center.clone().addScaledVector(section.normals[j],r*Math.cos(angle))
          .addScaledVector(section.binormals[j],r*Math.sin(angle))
        positions.push(...p.toArray());uv.push(i/k,bottom+(top-bottom)*u)
        if(j&&i){
          const m=offset+j*(k+1)+i
          indices.push(m-k-2,m-k-1,m,m-k-2,m,m-1)
        }
      }
    }
    return path
  }
  const profile=[0,.22,.72,1.32,1.89,2.4,2.9,3.54]
  carve(profile.map(y=>V(drift(y),y,0)),[.66,.5,.31,.248,.255,.27,.207,.04],34,14)
  for(let i=0;i<12;i++){
    const a=tau*i/12,r=1.02+rng()*.81
    carve([0,.22,.48,.77,1].map((q,j)=>{
      const y=[-.055,.064,.19,.42,1.07][j]
      return V(drift(y)+Math.cos(a+q*.61)*r*(1-q),y,Math.sin(a+q*.61)*r*(1-q))
    }),[.006,.076,.139,.19,.08],10,6,0,.22)
  }
  for(let i=0;i<branches;i++){
    const s=branches===1?0:2*i/(branches-1)-1
    const a=i*2.4+rng()*.45,rx=Math.cos(a),rz=Math.sin(a)
    const rise=5.85-1.48*s*s+rng()*.52
    const endX=(s*(2.54+.42*rng())+curve*.52)*spread
    const dir=i%2?1:-1
    const knots=[
      V(rx*1.74,-.045,rz*1.74),V(rx*.86+drift(.24),.24,rz*.86),
      V(drift(.81)+rx*.23,.81,rz*.195),V(drift(1.58)+rx*.17,1.58,rz*.154),
      V(drift(2.23)+s*.2,2.23,rz*.21),
      V(endX*.31+drift(2.72)*.71,2.75+.23*rng(),rz*.42),
      V(endX*.57+dir*.25,3.42+.36*rng(),rz*.77),V(endX*.86,rise-.81,rz*1.03),
      V(endX+dir*.19,rise-.36,rz*1.17),V(endX,rise,rz*1.39)
    ]
    const original=form==='observatory'?groveKnots(V,i,curve,spread):null
    const route=carve(original?.path??knots,original?.radii??[.014,.156,.16,.144,.177,.151,.12,.082,.041,.009],
      original?54:35,original?12:8,0,1,dir*2)
    routes.push(route)
    // Growth and foliage use separate streams so leaf density never changes the wood.
    const random=randomStream(seed+41159*i+11)
    for(let j=0;j<7;j++){
      const u=.55+j*.066+.016*rng(),root=route.getPointAt(u)
      const sign=j%2?1:-1,dx=sign*(.39+.66*rng())*spread
      const l=V(dx,.22+rng()*.85,rng()*1.35-.675)
      const tip=root.clone().add(l)
      const fork=carve([root,root.clone().addScaledVector(l,.41).add(V(0,-.14,.08)),
        root.clone().addScaledVector(l,.74),tip],[.054,.037,.019,.004],7,5,u,.99)
      for(let b=0;b<3;b++){
        const start=fork.getPointAt(.31+b*.32),q=start.clone().add(V((rng()-.4)*.76,.1+rng()*.56,rng()-.5))
        carve([start,start.clone().lerp(q,.68).add(V(.035,-.07,.09)),q],[.023,.013,.003],4,4,u,.999)
        buds.push({point:q,branch:i})
        aura.push(...q.toArray(),random())
        for(let h=0;h<Math.round(13*foliage);h++){
          const f=random(),theta=random()*tau
          const d=V(Math.cos(theta)*f*.51,.37*random()-.14-f*f*.37,Math.sin(theta)*f*.43)
          const p=q.clone().add(d)
          const side=V(.028*random(),.017,.023)
          const axial=V(.054*Math.cos(theta),.045-random()*.131,.068*Math.sin(theta))
          const mid=p.clone().addScaledVector(axial,.43)
          for(const v of [p,mid.clone().add(side),p.clone().add(axial),mid.clone().sub(side)])
            leaves.push(...v.toArray())
          petals.push(...p.toArray(),random())
        }
        if(b===2&&foliage>0){
          const length=(.34+random()**2*1.27)*Math.min(foliage,1.5)
          for(let k=0;k<Math.ceil(32*length);k++){
            const h=k/32
            const p=q.clone().add(V(.12*Math.sin(h*4)+.065*random(),-h,.08*random()))
            petals.push(...p.toArray(),random())
          }
        }
      }
    }
  }
  function geometry(p,idx,st){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    g.setIndex(idx)
    if(st)g.setAttribute('uv',new T.Float32BufferAttribute(st,2))
    g.computeVertexNormals()
    return g
  }
  const trunk=finish(T,{color:bark,wood:1})
  add(geometry(positions,indices,uv),trunk)
  const crown=finish(T,{color:leaf,metal:.23,lit:illumination*.51})
  if(leaves.length){
    const faces=[]
    for(let i=0;i<leaves.length/3;i+=4)faces.push(i,i+1,i+2,i,i+2,i+3)
    add(geometry(leaves,faces),crown)
  }else own(crown)
  const uniforms={base:{value:tint(T,leaf)},fire:{value:tint(T,light)},level:{value:0},
    idle:{value:illumination},size:{value:height/6}}
  function pollen(arr,halo){
    if(!arr.length)return
    const g=own(new T.BufferGeometry())
    const data=new T.InterleavedBuffer(new Float32Array(arr),4)
    g.setAttribute('position',new T.InterleavedBufferAttribute(data,3,0))
    g.setAttribute('w',new T.InterleavedBufferAttribute(data,1,3))
    const mat=own(new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:`attribute float w; varying float v;
        uniform float size,level;
        void main(){
          vec4 pos=modelViewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*pos;v=w;
          gl_PointSize=clamp(size*projectionMatrix[1][1]*${halo?'158.':'18.'}*(.6+1.3*w+.3*level)/(-pos.z),1.,95.);
        }`,
      fragmentShader:`varying float v; uniform vec3 base,fire;uniform float level,idle;
        void main(){
          float r=length(gl_PointCoord-.5)*2.;
          float a=pow(max(0.,1.-r*r),${halo?'4.':'2.'});
          vec3 c=mix(base,fire,min(1.,v*.4+level));
          gl_FragColor=vec4(c,a*(idle+level)*(.43+v)*${halo?'.16':'1.28'});
        }`}))
    group.add(new T.Points(g,mat))
  }
  pollen(petals,false);pollen(aura,true)
  function update({color=light,gain=0,front=-1,after=0}={}){
    setLight(trunk,color,gain,front,after*.26)
    setLight(crown,color,after*.4,-1,after*.43)
    uniforms.fire.value.set(color).convertLinearToSRGB()
    uniforms.level.value=after
  }
  return {group,routes,buds,update,dispose}
}
