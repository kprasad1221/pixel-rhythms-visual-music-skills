import {randomStream,combine,finish,tint} from '../../assets/three/workshop.mjs'

const noise=`
  float h(vec2 p){
    vec3 b=fract(p.xyx*vec3(.1031,.1030,.0973));
    b+=dot(b,b.yzx+33.33);
    return fract((b.x+b.y)*b.z);
  }
  float value(vec2 p){
    vec2 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);
  }
  float fbm(vec2 p){
    float a=.53,v=0.;
    mat2 R=mat2(1.72,-1.04,1.04,1.72);
    for(int i=0;i<5;i++){v+=a*value(p);a*=.5;p=R*p+13.87;}
    return v;
  }`

// A distant painted sky evaluated on a fixed plane. The lunar disc and mountains
// have the same parallax in the water as in the direct view.
export function evening(T,scene,seed=171){
  const rng=randomStream(seed)
  const g=new T.PlaneGeometry(280,320)
  const u={moon:{value:new T.Vector2(0,17.36)},radius:{value:1},power:{value:0},hue:{value:tint(T,0xf6a870)}}
  const m=new T.ShaderMaterial({
    uniforms:u,
    vertexShader:`varying vec2 p;
      void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:noise+`
      varying vec2 p;uniform vec2 moon;uniform float radius,power;uniform vec3 hue;
      void main(){
        vec2 q=(p-moon)/radius;
        float r=length(q);
        float air=fbm(p*.118+vec2(.9,5.));
        float cloud=fbm(p*vec2(.09,.35)+air*1.7);
        float mist=fbm(p*vec2(.071,.83)+cloud*.45);
        vec3 base=mix(vec3(.42,.21,.356),vec3(.017,.052,.143),smoothstep(-4.,22.,p.y/radius+cloud*6.));
        base+=vec3(.07,.128,.17)*smoothstep(.45,.85,air);
        base+=vec3(.21,.185,.29)*smoothstep(.38,.76,cloud)*smoothstep(-2.,14.,p.y);
        base+=vec3(.115,.076,.142)*smoothstep(.57,.8,mist);
        float lane=abs(p.y/radius-13.-p.x*.33+3.*air+cloud*1.4);
        base+=vec3(.236,.17,.49)*pow(cloud,.8)*exp(-.21*lane);
        base*=1.-.66*smoothstep(20.,39.,p.y/radius);
        base+=vec3(.044,.023,.066);
        base*=1.-.3*smoothstep(12.,31.,abs(p.x));
        base+=vec3(.87,.42,.148)*exp(-r*.159)+vec3(.16,.107,.036)*exp(-r*.064);
        base+=power*hue*exp(-r*.135)*.65;
        float m=fbm(q*.9+fbm(q*.6));
        vec3 disc=mix(vec3(1.,.73,.43),vec3(1.,.967,.795),.49+.38*m+.15*q.y);
        base=mix(base,disc*1.09,1.-smoothstep(2.01,2.07,r));
        float aa=max(fwidth(r),.012);
        float a=atan(q.x,q.y);
        float ring=(1.-smoothstep(.0,aa*1.1,abs(r-2.39)))*.68+
          (1.-smoothstep(.0,aa,abs(r-2.59)))*.39;
        ring+=(1.-smoothstep(.0,aa,abs(r-3.16)))*.32;
        float ticks=pow(max(.0,cos(64.*a)),12.)*smoothstep(2.52,2.59,r)*(1.-smoothstep(2.64,2.78,r));
        base+=vec3(1.,.78,.38)*(ring+ticks*.8);
        for(int i=0;i<4;i++){
          float k=float(i);
          float z=fbm(vec2(p.x*.143+k*13.,k*87.2));
          float ridge=2.3+z*9.5+.147*abs(p.x)-k*2.24;
          vec3 rock=mix(vec3(.41,.318,.509),vec3(.043,.055,.147),k/3.);
          float haze=clamp((ridge-p.y)*.23,0.,1.);
          rock+=vec3(.107,.122,.207)*haze;
          base=mix(base,rock,smoothstep(-.068,.083,ridge-p.y));
        }
        base+=vec3(.115,.086,.215)*exp(-abs(p.y-1.6)*.48);
        gl_FragColor=vec4(pow(max(vec3(0.),base),vec3(2.2)),1.);
        #include <colorspace_fragment>
      }`})
  const sky=new T.Mesh(g,m);sky.position.z=-30;scene.add(sky)
  const field=[]
  for(let i=0;i<9000;i++){
    const x=(rng()-.5)*75,y=7+rng()*71
    if(Math.hypot(x,y-17.36)>2.5)field.push(x,y,-29.84)
  }
  const stars=new T.BufferGeometry()
  stars.setAttribute('position',new T.Float32BufferAttribute(field,3))
  scene.add(new T.Points(stars,new T.PointsMaterial({size:.061,color:0xffedda,
    transparent:true,opacity:.64,depthWrite:false,blending:T.AdditiveBlending})))
  return u
}

export function mistLights(T,scene,points){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points.flatMap(p=>p.slice(0,3)),3))
  g.setAttribute('radius',new T.Float32BufferAttribute(points.map(p=>p[3]),1))
  const colors=new T.Float32BufferAttribute(points.flatMap(p=>tint(T,p[4]).toArray()),3)
  g.setAttribute('ink',colors)
  const lips=new T.Float32BufferAttribute(points.map(p=>p[5]),1)
  g.setAttribute('a',lips)
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{px:{value:720}},
    vertexShader:`attribute float radius,a;attribute vec3 ink;
      varying vec4 dye; uniform float px;
      void main(){
        vec4 pos=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*pos;
        gl_PointSize=clamp(radius*px*projectionMatrix[1][1]*.5/max(-pos.z,.1),1.,380.);
        dye=vec4(ink,a);
      }`,
    fragmentShader:`varying vec4 dye;
      void main(){
        vec2 v=(gl_PointCoord-.5)*2.;float r=length(v);
        float glow=exp(-4.8*r*r)*.26+.6*exp(-18.*r)+.71*exp(-1200.*r*r);
        gl_FragColor=vec4(dye.rgb,dye.a*glow*(1.-smoothstep(.74,1.,r)));
      }`})
  const pts=new T.Points(g,m)
  pts.renderOrder=3
  scene.add(pts)
  return {pts,px:m.uniforms.px,set(i,color,a){colors.setXYZ(i,...tint(T,color).toArray());lips.setX(i,a)
    colors.needsUpdate=true;lips.needsUpdate=true}}
}

// Render the reflected camera once per change of view, or on a slower cadence
// during performance. Distortion, ripples and glints still run every display frame.
export function lagoon(T,scene,renderer){
  const mirror=new T.PerspectiveCamera()
  const buffer=new T.WebGLRenderTarget(800,450,{depthBuffer:true})
  buffer.texture.colorSpace=T.SRGBColorSpace
  const u={plate:{value:buffer.texture},tick:{value:0},size:{value:new T.Vector2()},
    ripples:{value:Array.from({length:5},()=>new T.Vector4(0,0,-2,0))},
    ink:{value:Array.from({length:5},()=>new T.Color())}}
  const g=new T.PlaneGeometry(170,120).rotateX(-Math.PI/2)
  const mat=new T.ShaderMaterial({
    uniforms:u,
    vertexShader:`varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:noise+`
      uniform sampler2D plate;uniform float tick;
      uniform vec2 size;uniform vec4 ripples[5];uniform vec3 ink[5];
      varying vec3 p;
      void main(){
        vec2 uv=gl_FragCoord.xy/size;
        float d=distance(cameraPosition,p);
        vec2 q=p.xz*vec2(2.9,6.8);
        float a=value(q+vec2(.21*tick,tick*.83));
        float b=value(q*.55-vec2(.53*tick,tick*.83));
        float c=value(q*2.4+vec2(.4*tick,-.34*tick));
        float slope=(a+b*.74+c*.39-1.065);
        vec3 light=vec3(0.);
        for(int i=0;i<5;i++){
          vec4 ripple=ripples[i];
          vec2 delta=p.xz-ripple.xy;
          float radius=length(delta);
          float f=radius-2.06*ripple.z;
          float wave=exp(-f*f*1.79)*ripple.w;
          slope+=sin(15.*f)*wave*.48;
          light+=ink[i]*wave*(.13+.72*pow(max(0.,cos(15.*f+a)),6.));
          light+=ink[i]*ripple.w*exp(-.65*radius)*.58;
        }
        vec2 shift=vec2(.014*(c-.5)+.007*(b-.5),.026*slope)*clamp(9./d,.4,1.5);
        vec2 ref=vec2(uv.x,1.-uv.y)+shift;
        vec3 lake=sqrt(max(texture2D(plate,ref).rgb,vec3(0.)));
        vec3 tint=vec3(.027,.045,.119)+vec3(.076,.049,.076)*b*a;
        vec3 outColor=tint+lake*vec3(.63,.69,.71)*(.95+.16*a);
        outColor+=vec3(.67,.65,.88)*pow(clamp(a*.59+b*.29+.18*c,0.,1.),13.);
        outColor+=light;
        gl_FragColor=vec4(pow(outColor,vec3(2.2)),1.);
        #include <colorspace_fragment>
      }`})
  const water=new T.Mesh(g,mat)
  scene.add(water)
  function reflect(camera){
    const v=camera.getWorldDirection(new T.Vector3())
    mirror.copy(camera)
    mirror.position.y*=-1
    v.y*=-1
    mirror.lookAt(mirror.position.clone().add(v));mirror.updateMatrixWorld()
    water.visible=false
    renderer.setRenderTarget(buffer)
    renderer.render(scene,mirror)
    renderer.setRenderTarget(null)
    water.visible=true
  }
  function resize(width,height){
    u.size.value.set(width,height)
    buffer.setSize(Math.max(1,Math.round(width*.46)),Math.max(1,Math.round(height*.46)))
  }
  return {u,resize,reflect}
}

export function lilies(T,scene){
  const rng=randomStream(955)
  const pads=[],petals=[],centres=[],sparks=[]
  for(let i=0;i<68;i++){
    const z=rng()*13-5.72
    const x=(i%2?1:-1)*(1.25+rng()*6.5)*(12-z)/9
    const r=.074+.176*rng()
    pads.push(new T.CylinderGeometry(r,r*.82,.021,19,1,false,rng()*6,5.91).translate(x,.018,z))
    if(i%3)continue
    for(let j=0;j<11;j++){
      const a=2.4*j,amount=.24+.14*j
      const petal=new T.SphereGeometry(1,7,4).scale(r*.164,r*.512,r*.086)
        .rotateX(amount).translate(0,Math.cos(amount)*.38*r,Math.sin(amount)*.38*r)
        .rotateY(a).translate(x,.06,z)
      petals.push(petal)
    }
    centres.push(new T.IcosahedronGeometry(r*.232,1).translate(x,.11,z))
    sparks.push([x,.224,z,r*5,0xff9878,.8])
  }
  function put(data,c){scene.add(new T.Mesh(combine(T,data),finish(T,c)))}
  put(pads,{color:0x334157,metal:.61})
  put(petals,{color:0xffa7a0,metal:.36,lit:.45})
  put(centres,{color:0xffcf6e,lit:1})
  return sparks
}
