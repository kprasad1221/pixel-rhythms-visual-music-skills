// Shared construction tools. Pass the application's own Three.js namespace.
export function randomStream(seed){
  let s=seed>>>0
  return ()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
}

export function instrument(T,name){
  const group=new T.Group()
  group.name=name
  const owned=new Set()
  function own(x){owned.add(x);return x}
  function add(geometry,material,parent=group){
    const o=new T.Mesh(own(geometry),own(material))
    parent.add(o)
    return o
  }
  function dispose(){
    group.removeFromParent()
    for(const x of owned)x.dispose()
    owned.clear()
  }
  return {group,own,add,dispose}
}

export function tint(T,hex){
  return new T.Color(hex).convertLinearToSRGB()
}

// Softbox reflections in camera space. Each asset has its own light uniforms.
// These are art-directed surfaces. The host need not supply lights or an HDRI.
export function finish(T,{color=0xd69545,metal=0,stone=0,wood=0,lit=0,map=null}={}){
  return new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{base:{value:tint(T,color)},metal:{value:metal},stone:{value:stone},wood:{value:wood},
      lamp:{value:lit},lightColor:{value:tint(T,0xffc674)},level:{value:0},front:{value:-1},
      afterglow:{value:0},etch:{value:map},hasMap:{value:!!map},detail:{value:1}},
    vertexShader:`
      varying vec3 p,n,eye;
      varying vec2 st;
      void main(){
        p=position; st=uv;
        vec4 v=modelViewMatrix*vec4(position,1.);
        n=normalMatrix*normal; eye=-v.xyz;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      varying vec3 p,n,eye;
      varying vec2 st;
      uniform vec3 base,lightColor;
      uniform float metal,stone,wood,lamp,front,level,afterglow,detail;
      uniform bool hasMap;
      uniform sampler2D etch;
      float hash(vec2 q){
        vec3 a=fract(vec3(q.xyx)*vec3(.1031,.103,.0973));
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      float noise2(vec2 q){
        vec2 a=floor(q),u=fract(q);
        u=u*u*(3.-2.*u);
        return mix(mix(hash(a),hash(a+vec2(1.,0.)),u.x),
                   mix(hash(a+vec2(0.,1.)),hash(a+1.),u.x),u.y);
      }
      void main(){
        vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
        vec3 V=normalize(eye);
        vec3 c=base;
        float m=metal;
        float cut=0.;
        if(hasMap){
          vec4 ink=texture2D(etch,st);
          vec3 a=dFdx(-eye), b=dFdy(-eye);
          vec2 dx=dFdx(st),dy=dFdy(st);
          vec3 s=a*dy.y-b*dx.y, t=b*dx.x-a*dy.x;
          float hand=sign(dx.x*dy.y-dx.y*dy.x);
          vec2 slope=(ink.rg-.5)*1.6*detail*hand;
          N=normalize(N+s*inversesqrt(max(dot(s,s),1.e-18))*slope.x+
                       t*inversesqrt(max(dot(t,t),1.e-18))*slope.y);
          cut=ink.a*detail;
          c=mix(c,vec3(1.,.77,.36),ink.b*detail);
          m=mix(m,.94,ink.b*detail);
        }
        vec3 R=reflect(-V,N);
        float rim=pow(1.-max(0.,dot(N,V)),2.6);
        float side=.5+.5*dot(N,normalize(vec3(-.64,.66,.48)));
        float face=.5+.5*dot(N,normalize(vec3(.67,.42,-.62)));
        float window=exp(-abs(R.x+.39+.11*R.y)*15.)+.61*exp(-abs(R.x-.73)*23.);
        float horizon=exp(-abs(R.y-.09)*12.);
        float glint=pow(max(0.,dot(R,normalize(vec3(-.62,.56,.48)))),18.);
        float grain=noise2(p.xy*42.+p.z*3.)-.5;
        float band=exp(-pow(abs(st.y-front)*12.,2.))*step(-.25,front);
        float shade=1.;
        if(stone>.0){
          vec2 q=vec2(p.x+p.z*.72,p.y)*2.8;
          float vein=noise2(q+noise2(q*1.6)*.51+noise2(q*3.)*.24);
          shade=.83+.16*vein+.16*smoothstep(.39,.5,vein)*(1.-smoothstep(.5,.58,vein))+.11*grain;
          shade*=.73+.27*smoothstep(.0,.5,p.y);
          c+=vec3(.24,.14,.04)*pow(1.-abs(vein-.58),62.);
        }
        if(wood>.0){
          float vein=sin(31.*st.x+2.*sin(13.*st.y+st.x*5.)+grain*.38);
          shade=.82+.19*vein+.14*grain;
          c+=vec3(.23,.115,.045)*pow(max(0.,vein),10.);
        }
        vec3 diffuse=c*(.27+.7*side+.12*face)*shade;
        vec3 brass=c*(.18+.75*window+.74*horizon+.19*side+.36*rim+.16*R.y+.038*grain)
                  +vec3(.85,.68,.44)*glint+vec3(.19,.22,.35)*pow(face,6.);
        vec3 result=mix(diffuse,brass,m)*(1.-.72*cut);
        result+=vec3(.29,.31,.54)*rim*(.25+.43*face)+vec3(.8,.49,.24)*pow(face,8.)*.52;
        result+=lightColor*(level*(.19+.89*band+.28*rim)+afterglow*(.22+.48*st.y));
        result+=lamp*(c*.92+.21);
        if(wood>.0){
          result+=vec3(.041,.071,.156)*pow(rim,.61);
          result+=vec3(.41,.2,.039)*pow(face,3.)*st.y;
        }
        if(stone>.0){
          result*=.54+.37*side;
          result+=vec3(.19,.083,.03)*pow(st.y,6.);
        }
        gl_FragColor=vec4(pow(max(result,vec3(0.)),vec3(2.2)),1.);
        #include <colorspace_fragment>
      }`
  })
}

export function setLight(m,color,level,front=-1,after=0){
  const u=m.uniforms
  u.lightColor.value.set(color).convertLinearToSRGB()
  u.level.value=level
  u.front.value=front
  u.afterglow.value=after
}

export function relief(T,tile){
  if(!tile)return null
  const {data,width,height}=tile
  if(!(data instanceof Uint8Array)||data.length!==4*width*height)throw RangeError('RGBA relief')
  const texture=new T.DataTexture(data,width,height,T.RGBAFormat)
  texture.generateMipmaps=true
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.magFilter=T.LinearFilter
  texture.wrapS=T.RepeatWrapping
  texture.needsUpdate=true
  return texture
}

export function spun(T,profile,segments=36){
  const geometry=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),segments)
  const attr=geometry.attributes.uv,p=geometry.attributes.position
  const heights=profile.map(v=>v[1]),y=Math.min(...heights),h=Math.max(...heights)-y
  for(let i=0;i<p.count;i++)attr.setY(i,(p.getY(i)-y)/Math.max(.001,h))
  return geometry
}

export function filament(T,points,radius,steps=32,sides=6){
  return new T.TubeGeometry(new T.CatmullRomCurve3(points),steps,radius,sides,false)
}

// Flatten decorative pieces sharing a finish into a single draw.
export function combine(T,parts){
  const positions=[],normals=[],uv=[],indices=[]
  for(const g of parts){
    const {position:p,normal:n,uv:q}=g.attributes
    const offset=positions.length/3
    for(let i=0;i<p.count;i++){
      positions.push(p.getX(i),p.getY(i),p.getZ(i))
      normals.push(n.getX(i),n.getY(i),n.getZ(i))
      uv.push(q?.getX(i)??0,q?.getY(i)??0)
    }
    for(let i=0;i<(g.index?.count??p.count);i++)indices.push(offset+(g.index?.getX(i)??i))
    g.dispose()
  }
  const g=new T.BufferGeometry()
  for(const [name,data,k] of [['position',positions,3],['normal',normals,3],['uv',uv,2]])
    g.setAttribute(name,new T.Float32BufferAttribute(data,k))
  g.setIndex(indices)
  return g
}
