import * as T from '../vendor/three.module.js';
import { MATERIALS, WATER_RADIUS, WATER_HEIGHT, visitSparks } from './materials.mjs';
import { waterVertex, waterFragment, rimVertex, rimFragment, pointVertex, pointFragment } from './shaders.mjs';

function radialMesh(rings, slices, withSection) {
  const pos=[], sections=[], indices=[];
  for (let k=0; k<rings.length; k++) {
    const [radius,height,section] = rings[k];
    for (let j=0; j<=slices; j++) {
      const a=j/slices*Math.PI*2;
      pos.push(radius*Math.cos(a),height,radius*Math.sin(a));
      sections.push(section || 0);
      if (k===rings.length-1 || j===slices) continue;
      const i=k*(slices+1)+j, next=i+slices+1;
      indices.push(i,i+1,next, i+1,next+1,next);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  if(withSection)geo.setAttribute('section',new T.Float32BufferAttribute(sections,1));
  geo.setIndex(indices);
  return geo;
}

function loadTexture(loader, key) {
  return new Promise((resolve, reject) => loader.load('./assets/'+key+'.webp', texture => {
    texture.colorSpace=T.NoColorSpace;
    texture.anisotropy=4;
    resolve(texture);
  },undefined,reject));
}

export async function createScene(mount, field, voices, canvas, context, invalidate, onContextLost) {
  const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true,powerPreference:'low-power',preserveDrawingBuffer:false});
  renderer.setClearColor(0,0);
  const world=new T.Scene();
  const camera=new T.OrthographicCamera(-1,1,1,-1,.01,20);
  camera.position.set(0,3.18,3.90); camera.lookAt(0,-.017,0);
  camera.updateMatrixWorld();
  const {ink}=field;
  // Half floats preserve faint slopes without stepping in a moving highlight.
  const relief=new T.DataTexture(new Uint16Array(ink.map.length), ink.n, ink.n, T.RGBAFormat,T.HalfFloatType);
  relief.minFilter=relief.magFilter=T.LinearFilter;
  const texture=new T.DataTexture(new Uint16Array(field.bytes.length), field.size, field.size, T.RGBAFormat,T.HalfFloatType);
  function upload(){
    const a=texture.image.data,b=relief.image.data,half=T.DataUtils.toHalfFloat;
    for(let k=0;k<a.length;k+=4){
      a[k]=half(.50196+.647*field.height[k/4]);
      a[k+1]=half(Math.min(1,field.wet[k/4]*1.216));
      a[k+2]=half(Math.min(1,field.residue[k/4]*1.118));
    }
    for(let i=0;i<b.length;i++)b[i]=half(ink.map[i]);
    texture.needsUpdate=relief.needsUpdate=true;
  }
  texture.minFilter=texture.magFilter=T.LinearFilter;
  texture.needsUpdate=true;
  const loader=new T.TextureLoader();
  let maps,shells;
  try { [maps,shells]=await Promise.all([Promise.all(MATERIALS.map(m=>loadTexture(loader,m.map))),Promise.all(['glass-shell','pearl-shell','bell-shell'].map(key=>loadTexture(loader,key)))]); }
  catch(error) { renderer.dispose(); throw error; }
  const lampArray=Array.from({length:4},()=>new T.Vector4());
  const shared={
    uShape:{value:new T.Vector2()},uAccent:{value:new T.Vector3()},uGold:{value:new T.Vector3()},
    uLook:{value:0},uLights:{value:lampArray},uMemory:{value:1},uShell:{value:shells[0]}
  };
  const waterUniforms={...shared,uInk:{value:relief},uInkDx:{value:1/ink.n},uMusic:{value:new T.Vector4()},uField:{value:texture},uInlay:{value:maps[0]},uTexel:{value:1/field.size},uCursor:{value:new T.Vector2(9,9)},uHover:{value:0}};
  const waterGeometry=radialMesh(Array.from({length:113},(_,k)=>[WATER_RADIUS*k/112,WATER_HEIGHT]),320,false);
  world.add(new T.Mesh(waterGeometry,new T.ShaderMaterial({vertexShader:waterVertex,fragmentShader:waterFragment,uniforms:waterUniforms,side:T.DoubleSide})));
  const profile=[
    [.784,-.132,.00],[.836,-.140,.09],[.858,-.138,.18],[.872,-.125,.23],[.892,-.124,.28],
    [.929,-.110,.32],[.965,-.073,.39],[.984,-.009,.49],[.992,.050,.59],[1,.081,.65],
    [.996,.092,.71],[.987,.096,.75],[.980,.092,.80],[.973,.084,.87],[.968,.078,.91],
    [.956,.057,.975],[.947,.029,1]
  ];
  world.add(new T.Mesh(radialMesh(profile,384,true),new T.ShaderMaterial({vertexShader:rimVertex,fragmentShader:rimFragment,uniforms:shared,side:T.DoubleSide})));
  const shadow=new T.Mesh(new T.PlaneGeometry(3.9,3.6),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 vUv;void main(){vec2 p=(vUv-.5)*2.;float d=length(p*vec2(1.05,1.22));float a=(1.-smoothstep(.29,.78,d))*.70;gl_FragColor=vec4(.002,.008,.012,a);}`
  }));
  shadow.rotation.x=-Math.PI/2;shadow.position.set(.025,-.155,.01);shadow.renderOrder=-1;world.add(shadow);

  const capacity=6500, particles=new T.BufferGeometry(),pos=new Float32Array(capacity*3),color=new Float32Array(capacity*3);
  const layer=new Float32Array(capacity),strength=new Float32Array(capacity),diameter=new Float32Array(capacity);
  for (const [key,array,dim] of [['layer',layer,1],['position',pos,3],['sparkColor',color,3],['strength',strength,1],['diameter',diameter,1]]) {
    particles.setAttribute(key,new T.BufferAttribute(array,dim).setUsage(T.DynamicDrawUsage));
  }
  particles.setDrawRange(0,0);
  const pixels={value:1};
  const points=new T.Points(particles,new T.ShaderMaterial({
    vertexShader:pointVertex,fragmentShader:pointFragment,uniforms:{uPixels:pixels,uInlay:waterUniforms.uInlay},
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:true
  }));
  points.frustumCulled=false;points.renderOrder=3;world.add(points);
  let current=0, lastCount=0;
  function setMaterial(i) {
    const m=MATERIALS[i];current=i;
    shared.uLook.value=i; shared.uShape.value.set(m.scallop,m.petals);
    shared.uAccent.value.fromArray(m.accent);shared.uGold.value.fromArray(m.glint);waterUniforms.uInlay.value=maps[i];shared.uShell.value=shells[i];
  }
  function resize() {
    const {width,height}=mount.getBoundingClientRect();
    if (!width || !height) return;
    const dpr=Math.min(window.devicePixelRatio||1,1.65);
    renderer.setPixelRatio(dpr);renderer.setSize(width,height,false);
    const aspect=width/height, half=Math.max(.75,1.13/aspect);
    camera.top=half;camera.bottom=-half;camera.right=half*aspect;camera.left=-camera.right;
    camera.updateProjectionMatrix();
    pixels.value=dpr*Math.max(.74,Math.min(1.35,height/445));
    invalidate();
  }
  const ray=new T.Raycaster(),intersect=new T.Vector3(), plane=new T.Plane(new T.Vector3(0,1,0),-WATER_HEIGHT), ndc=new T.Vector2();
  function pick(clientX,clientY) {
    const b=canvas.getBoundingClientRect(); if (!b.width||!b.height)return null;
    ndc.set((clientX-b.left)/b.width*2-1,1-2*(clientY-b.top)/b.height);
    ray.setFromCamera(ndc,camera);
    if (!ray.ray.intersectPlane(plane,intersect)) return null;
    const x=intersect.x/WATER_RADIUS, z=intersect.z/WATER_RADIUS;
    return x*x+z*z<.965 ? {x,z} : null;
  }
  setMaterial(0);
  const observer=new ResizeObserver(resize);
  observer.observe(mount);
  mount.append(canvas);
  resize();
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();onContextLost();},{once:true});
  return {
    canvas, setMaterial, pick,
    render({dirty,memory,reply,hover}) {
      if(dirty)upload();
      waterUniforms.uMusic.value.set(ink.pad,ink.arp,ink.hats,ink.bass);
      shared.uMemory.value=+memory;
      waterUniforms.uHover.value=hover?1:0;
      if(hover)waterUniforms.uCursor.value.set(hover.x,hover.z);
      for (const light of lampArray)light.set(10,10,0,0);
      let num=0,lights=0;
      if(reply) {
        for(let i=voices.replies.length-1;i>=0 && lights<4;i--) {
          const e=voices.replies[i],t=voices.time-e.start;
          if(t<=0||t>=.98)continue;
          const a=e.angle+(e.id%2?1:-1)*(.21+t*.74);
          lampArray[lights++].set(.90*Math.cos(a),.90*Math.sin(a),Math.sin(t/.98*Math.PI)*e.strength,0);
        }
        const emit=(x,y,z,level,size,tint,kind=0)=>{
          if(num>=capacity)return;
          pos[num*3]=x;pos[num*3+1]=y;pos[num*3+2]=z;
          layer[num]=kind;color.set(tint,num*3);strength[num]=level;diameter[num]=size;num++;
        };
        field.threads.visit(current,+memory,emit);
        visitSparks(voices,current,emit);
      }
      if(num || lastCount) {
        for(const attr of Object.values(particles.attributes))attr.needsUpdate=true;
        particles.setDrawRange(0,num);
      }
      lastCount=num;
      renderer.render(world,camera);
    },
    dispose() { observer.disconnect();world.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});[...maps,...shells].forEach(t=>t.dispose());texture.dispose();relief.dispose();renderer.dispose();canvas.remove(); }
  };
}
