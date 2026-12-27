import {instrument,tint,randomStream} from './workshop.mjs'

// A light is a stationary source and a receiver, both in rig-local space.
// The material models a feathered shaft. Call onLand for the lit surface.
export function createArchitecturalLights(T,{beams,spread=.74,color=0xffd68d,level=1}={}){
  const {group,add,dispose}=instrument(T,'Architectural lights')
  const V=(...p)=>new T.Vector3(...p)
  const inputs=beams??[{from:[-2,5,0],to:[2,0,0]},{from:[2,5,0],to:[-2,0,0]}]
  const lights=inputs.map(({from,to,width=spread,tint:ink=color})=>{
    const start=V(...from),end=V(...to),axis=end.clone().sub(start),length=axis.length()
    if(!(length>0&&width>0))throw RangeError('light beam')
    const uniforms={ink:{value:tint(T,ink)},strength:{value:level}}
    const mat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      side:T.FrontSide,
      vertexShader:`varying float fall,facing;
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*p;
          fall=uv.y;facing=abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz)));
        }`,
      fragmentShader:`uniform vec3 ink;uniform float strength; varying float fall,facing;
        void main(){
          float shaft=pow(facing,4.)*(.41+.55*pow(facing,14.));
          float fade=(.46+.56*fall*fall)*smoothstep(0.,.063,1.-fall);
          gl_FragColor=vec4(ink,shaft*fade*strength);
        }`})
    const g=new T.CylinderGeometry(width*.068,width,length,40,12,true)
    const mesh=add(g,mat)
    mesh.position.copy(start).lerp(end,.5)
    mesh.quaternion.setFromUnitVectors(V(0,1,0),axis.normalize().negate())
    mesh.visible=level>0
    return {mesh,start,end,ink,uniforms}
  })
  function update(cues=[],onLand){
    lights.forEach(({mesh,uniforms,end,ink},i)=>{
      const q=cues[i],gain=Math.min(2,Math.max(0,q?.gain??0))
      uniforms.ink.value.set(q?.color??ink).convertLinearToSRGB()
      uniforms.strength.value=gain
      mesh.visible=gain>.001
      onLand?.(i,end,gain,q?.color??ink)
    })
  }
  return {group,lights,update,dispose}
}

export function createGalacticDust(T,{seed=77,count=5600,width=42,inclination=.26,
  thickness=1,color=0xc4bcff,accent=0xffd299}={}){
  if(!Number.isInteger(count)||count<1||!(width>0&&thickness>0))throw RangeError('dust')
  const {group,own,dispose}=instrument(T,'Galactic dust')
  const rng=randomStream(seed),data=[]
  for(let i=0;i<count;i++){
    const x=rng()-.5,lane=i%7
    const bend=.037*Math.sin(x*11+lane*.58)+.024*(lane-3)
    const w=.025+.04*Math.cos(x*3)**4
    const dy=(rng()+rng()+rng()-1.5)*w
    data.push(x*width,(bend+dy)*width*thickness,(rng()-.5)*width*.16,rng(),x+.5)
  }
  const g=own(new T.BufferGeometry())
  const points=new T.InterleavedBuffer(new Float32Array(data),5)
  g.setAttribute('position',new T.InterleavedBufferAttribute(points,3,0))
  g.setAttribute('spark',new T.InterleavedBufferAttribute(points,2,3))
  const uniforms={a:{value:tint(T,color)},b:{value:tint(T,accent)},counts:{value:new T.Vector2(3,2)},
    time:{value:0},power:{value:0},rest:{value:.37}}
  const material=own(new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms,
    vertexShader:`attribute vec2 spark;uniform vec2 counts;uniform float time,power,rest;
      varying vec2 pass;
      void main(){
        vec2 turns=fract(counts*time+vec2(-spark.y,spark.y));
        vec2 wave=pow(.5+.5*cos(turns*6.2831853),vec2(7.));
        pass=wave*power+rest*vec2(spark.x,.22*pow(spark.x,11.));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_PointSize=1.+pow(spark.x,18.)*3.8+dot(wave,vec2(power))*1.43;
      }`,
    fragmentShader:`uniform vec3 a,b;varying vec2 pass;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        gl_FragColor=vec4(a*pass.x+b*pass.y,pow(max(0.,1.-dot(p,p)),2.));
      }`}))
  const stars=new T.Points(g,material)
  stars.rotation.z=inclination
  group.add(stars)
  function update({cycle=0,pair=[3,2],gain=0,still=false,base=.37,colors=[color,accent]}={}){
    uniforms.time.value=still?0:cycle
    uniforms.counts.value.set(...pair)
    uniforms.power.value=still?.18*gain:gain;uniforms.rest.value=base
    uniforms.a.value.set(colors[0]).convertLinearToSRGB()
    uniforms.b.value.set(colors[1]).convertLinearToSRGB()
  }
  return {group,stars,update,dispose}
}
