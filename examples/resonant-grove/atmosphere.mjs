// Keep needle-bright details at full size. Only the light scattered in the
// air is downsampled. All three targets stay private to this instrument.
export function atmosphere(T,renderer){
  const camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const full=new T.WebGLRenderTarget(1,1,{samples:4})
  full.texture.colorSpace=T.SRGBColorSpace
  const small=()=>new T.WebGLRenderTarget(1,1,{depthBuffer:false})
  const a=small(),b=small()
  const u={source:{value:full.texture},mist:{value:null},stepUV:{value:new T.Vector2()}}
  const quad=new T.PlaneGeometry(2,2)
  const shader=(body)=>new T.Mesh(quad,new T.ShaderMaterial({
    uniforms:u,depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 st;uniform sampler2D source,mist;uniform vec2 stepUV;
      void main(){${body}}`
  }))
  const down=shader(`
    vec3 c=vec3(0.);
    for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
      vec3 v=texture2D(source,st+vec2(float(i),float(j))*stepUV).rgb;
      c+=v*smoothstep(.17,.94,max(v.r,max(v.g,v.b)));
    }
    gl_FragColor=vec4(c/9.,1.);`)
  const blur=shader(`
    vec3 c=texture2D(mist,st).rgb*.19648;
    for(int i=1;i<=4;i++){
      float f=float(i);
      vec2 pos=(f*2.-.65)*stepUV;
      c+=(texture2D(mist,st-pos).rgb+texture2D(mist,st+pos).rgb)*exp(-f*f*.124)*.166;
    }
    gl_FragColor=vec4(c,1.);`)
  const merge=shader(`
    vec3 c=texture2D(source,st).rgb;
    vec3 glow=texture2D(mist,st).rgb;
    vec3 soft=glow*.58;
    vec3 result=1.-(1.-c)*(1.-soft);
    vec3 color=pow(result,vec3(.491,.494,.474));
    color*=vec3(.983,.992,1.01);
    gl_FragColor=vec4(color,1.);`)
  function resize(w,h){
    full.setSize(w,h)
    for(const target of [a,b])target.setSize(Math.ceil(w*.25),Math.ceil(h*.25))
  }
  function paint(scene,eye){
    renderer.setRenderTarget(full);renderer.render(scene,eye)
    u.stepUV.value.set(1.25/full.width,1.25/full.height)
    renderer.setRenderTarget(a);renderer.render(down,camera)
    u.mist.value=a.texture
    u.stepUV.value.set(1/a.width,0)
    renderer.setRenderTarget(b);renderer.render(blur,camera)
    u.mist.value=b.texture
    u.stepUV.value.set(0,1/a.height)
    renderer.setRenderTarget(a);renderer.render(blur,camera)
    u.mist.value=a.texture
    renderer.setRenderTarget(null);renderer.render(merge,camera)
  }
  return {paint,resize}
}

// Follow the actual vibrating pendant to the tree, then its sculpted
// root-to-bud paths. A few distant pin lights turn into the fifth reply.
export function procession(T,scene,harp,trees){
  const n=5*240,geometry=new T.BufferGeometry()
  const pos=new T.BufferAttribute(new Float32Array(n*3),3)
  const ink=new T.BufferAttribute(new Float32Array(n*4),4)
  geometry.setAttribute('position',pos);geometry.setAttribute('ink',ink)
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`attribute vec4 ink;varying vec4 light;
      void main(){
        light=ink;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_PointSize=2.+7.*ink.a;
      }`,
    fragmentShader:`varying vec4 light;void main(){
      float r=length(gl_PointCoord-.5);
      gl_FragColor=vec4(light.rgb,light.a*exp(-26.*r*r));}`})
  const cloud=new T.Points(geometry,m)
  cloud.frustumCulled=false;cloud.renderOrder=4
  scene.add(cloud)
  const s=new T.Vector3(),p=new T.Vector3(),t=new T.Vector3(),color=new T.Color()
  return function route(parts,colors,still){
    let written=0
    cloud.visible=!still
    if(still)return
    for(const [i,{hand,root,echo}] of parts.entries()){
      const tree=trees[i]
      const bell=harp.targets[i]
      bell.object.localToWorld(s.copy(bell.tip))
      tree.group.localToWorld(t.set(0,.04,.26))
      color.set(colors[[1,0,3,2,1][i]]).convertLinearToSRGB()
      for(let j=0;j<240;j++){
        const lag=j%80/80,arm=j%tree.routes.length,theta=j*2.4
        const age=hand-.42*lag
        const bright=1-lag
        if(age<0)continue
        if(age<.69){
          const f=age/.69
          p.copy(s).lerp(t,f)
          p.y+=Math.sin(f*Math.PI)*(.33+.18*Math.cos(theta))
          p.x+=Math.sin(f*Math.PI)*(.43*Math.sin(i+1)+.17*Math.cos(theta)*lag)
        }else if(root-.42*lag<1.22){
          const f=Math.max(0,(root-.42*lag)/1.22)
          tree.routes[arm].getPointAt(f,p)
          tree.group.localToWorld(p)
          p.z+=.18
        }else if(echo<1.53&&echo>.42*lag){
          const f=(echo-.42*lag)/1.53
          tree.routes[arm].getPointAt(.93,p)
          tree.group.localToWorld(p)
          p.x+=Math.cos(theta)*f*1.61
          p.y+=3.7*f
        }else continue
        pos.setXYZ(written,p.x,p.y,p.z)
        const power=bright*bright*(.64+.29*Math.cos(theta))*(age>1.91?1-echo/1.53:1)
        ink.setXYZW(written,color.r,color.g,color.b,Math.max(0,power))
        written++
      }
    }
    pos.needsUpdate=true;ink.needsUpdate=true
    geometry.setDrawRange(0,written)
  }
}
