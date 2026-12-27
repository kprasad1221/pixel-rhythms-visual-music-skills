// Extracted from the carved case, socket and bridge builders of Harmonic
// Observatory (3b1c107). Both levels share exactly the same playable anchors.
import {instrument,combine,relief,finish,setLight} from './workshop.mjs'

export function observatoryHarp(T,{strings:count=7,width=5.55,height=5.92,metal=0xfac468,
    frame=0x343a69,wire=0xffedbc,ornament=1,yaw=0,tile=null,modeled=false}={}){
  if(!Number.isInteger(count)||count<1||count>24||!(width>0&&height>0))throw RangeError('harp')
  const host=instrument(T,'Observatory harp')
  const batches=new Map(),materials=new Map()
  const colors={gold:metal,bronze:0x884b2c,brass:0xf19842,lapis:frame,opal:0xffb454,
    sapphire:0x485aff,wire,ivory:0xffeac4,basalt:0x39314d,lamp:0xffbd42,
    lunar:0x8660eb,solar:0xff9539}
  const rim=[[-1,0],[-.996,.46],[-.91,.78],[-.78,.93],[-.68,.98],[-.59,.9],[-.48,.93],[-.08,.99],[.075,.96],[.14,.895],[.24,.855],[.744,.83],[.9,.768],[.975,.46],[1,0],[.97,-.46],[.72,-.824],[.34,-.976],[-.35,-.99],[-.77,-.847],[-.96,-.57]]
  const arc=[0]
  for(let k=1;k<=14;k++){
    const [x,y]=rim[k],[a,b]=rim[k-1]
    arc.push(arc[k-1]+Math.hypot(x-a,.81*(y-b)))
  }
  const span=arc[14]
  for(let k=0;k<arc.length;k++)arc[k]/=span

  const map=modeled?null:host.own(relief(T,tile??caseTile(rim,arc,span)))
  const V=(...p)=>new T.Vector3(...p), Y=V(0,1,0),Z=V(0,0,1),PI=Math.PI,TAU=PI*2
  const {sin,cos}=Math
  // Yaw the entire case around its foot. The front edge of the tall arm
  // projects toward the water. Every endpoint stays in the same local frame.
  const mount=new T.Matrix4().makeRotationY(yaw)
  const seat=p=>p.clone().applyMatrix4(mount)
  const sockets=[[-1.68,3.105,.14,.653],[.857,4.918,-.03,.718]]
  const basin=V(.025,1.255,.225)
  const lower=Math.max(1,Math.round(count*3/7))
  const strings=Array.from({length:count},(_,i)=>{
    const left=i<lower, [x,y,z,r]=sockets[+!left]
    const u=left?i/Math.max(1,lower-1):(i-lower)/Math.max(1,count-lower-1)
    const a=count===7?[.095,.57,1.07,-.85,-.45,-.055,.348][i]:left?.095+.975*u:-.85+1.198*u
    return [V(x+sin(a)*r,y-cos(a)*r,z+.095),V(-.381+i*.81/Math.max(1,count-1),1.235+.074*sin(i/Math.max(1,count-1)*PI),.28+.108*sin(i/Math.max(1,count-1)*PI))]
  })
  const spine=new T.CatmullRomCurve3([
    [-2.185,3.703,.035],[-2.62,3.47,.088],[-2.878,2.843,.145],[-2.71,2.16,.151],[-2.243,1.512,.092],[-1.347,.968,.03],[-.345,.648,0],
    [.526,.66,-.052],[1.448,1.032,-.128],[2.173,1.819,-.196],[2.306,2.921,-.229],[2.316,4.173,-.201],[2.109,5.101,-.166],[1.758,5.688,-.101],[1.296,5.844,-.069]
  ].map(k=>V(...k)))
  spine.arcLengthDivisions=800
  const dim=t=>.139+.362*Math.pow(sin(PI*t),.74)+.028*sin(11*t)
  const side=t=>new T.Vector3().crossVectors(Z,spine.getTangentAt(t)).normalize()
  function at(t,h=0,d=0){
    return spine.getPointAt(t).addScaledVector(side(t),h*dim(t)).addScaledVector(Z,d*(.165+.247*Math.pow(sin(PI*t),.61)))
  }
  const gems=[.106,.219,.319,.421,.534,.676,.819].map(t=>at(t,-.31,1.026))
  function section(width,depth,live){
    // Recessed face, chamfer, fluted sides and a round spine at the back.
    const pos=[],ind=[],uv=[],N=live?168:228,M=rim.length+Number(live)
    for(let j=0;j<=N;j++)for(let k=0;k<M;k++){
      // The split seam keeps the front map off the back of the spine.
      const [h,d]=rim[k%rim.length]
      if(live)uv.push(1+j/N,k<=14?arc[k]:1+(k-14)/7)
      pos.push(...at(j/N,h*width,d*depth).toArray())
      if(j&&(!live||k<M-1)){const a=(j-1)*M+k,b=(j-1)*M+(k+1)%M;ind.push(a,b,a+M,b,b+M,a+M)}
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ind);g.computeVertexNormals()
    if(live){
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      const n=g.attributes.normal
      for(let j=0;j<=N;j++){
        const first=j*M,last=first+M-1
        const normal=V().fromBufferAttribute(n,first).add(V().fromBufferAttribute(n,last)).normalize()
        for(const k of [first,last])n.setXYZ(k,normal.x,normal.y,normal.z)
      }
    }
    return g
  }
  const lenses=sockets.map(([x,y,z,r])=>[...seat(V(x,y,z)).toArray(),r])
  const jewels=gems.map(seat),ends=strings.map(pair=>pair.map(seat)),bridge=seat(basin)
  function harp(emit,live=false){
    const add=(g,material,m=new T.Matrix4())=>emit(g,material,new T.Matrix4().multiplyMatrices(mount,m))
    const place=(g,p,m,q=new T.Quaternion(),s=V(1,1,1))=>add(g,m,new T.Matrix4().compose(p,q,s))
    function dot(p,r,m,w=1,d=1,n=12){
      if(live)n=r<.024?5:r<.06?7:Math.min(32,Math.ceil(n*.63))
      place(new T.SphereGeometry(1,n,Math.max(live?3:5,n*.63|0)),p,m,undefined,V(r*w,r,r*d))
    }
    const ring=(p,r,w,m,v=Z,n=56)=>place(new T.TorusGeometry(r,w,live?5:8,live?Math.ceil(n*.53):n),p,m,new T.Quaternion().setFromUnitVectors(Z,v))
    function rod(a,b,r,m,r2=r){
      const dv=b.clone().sub(a),len=dv.length()
      place(new T.CylinderGeometry(r2,r,len,live?(r<.02?4:8):10),a.clone().lerp(b,.5),m,new T.Quaternion().setFromUnitVectors(Y,dv.normalize()))
    }
    function thread(fn,w,m,N=120,sides=6){
      if(live){N=Math.ceil(N*.69);sides=Math.max(3,Math.ceil(sides*.63))}
      const p=Array.from({length:N+1},(_,i)=>fn(i/N))
      add(new T.TubeGeometry(new T.CatmullRomCurve3(p),N,w,sides),m)
    }
    add(section(1,1,live),'lapis')
    if(live){
      // Only the silhouette and the outer brass lip need to project away
      // from the face. The chased ridges and knotwork share a normal map.
      thread(t=>at(t,-1,0),.041,'bronze',192,8)
      thread(t=>at(t,.94,.732),.033,'brass',192,8)
      thread(t=>at(t,1,.32),.027,'gold',192,8)
    }else{
      // Rounded reeds on the deep outer edge catch a second reflection when
      // the player looks along the instrument from the water.
      for(const d of [-.54,-.15,.15,.54]){
        thread(t=>at(t,-1+.123*d*d,d),.018,'brass',148,6)
      }
      for(const [h,d,w,m] of [[-1,0,.041,'bronze'],[-.967,.51,.025,'gold'],[-.81,.904,.019,'brass'],[-.686,.986,.035,'gold'],[-.59,.935,.009,'ivory'],[.082,.964,.036,'bronze'],[.134,.956,.013,'gold'],[.201,.898,.008,'brass'],[.835,.817,.017,'gold'],[.94,.732,.033,'brass'],[1,.32,.027,'gold'],[.961,-.46,.035,'brass'],[-.84,-.8,.027,'gold']])
        thread(t=>at(t,h,d),w,m,192,8)
      // Gold wire inlaid into a deep blue mineral channel. The braided band
      // crosses above and below itself rather than occupying a single surface.
      for(const j of [-1,1]){
        const weave=t=>PI*19*t+.45*sin(t*PI*10)
        thread(t=>at(t,.53+(.243+.042*sin(t*21))*sin(weave(t))*j,.892+j*.023*cos(weave(t))),.012,'gold',480)
        thread(t=>at(t,.53+.212*sin(weave(t)+.19)*j,.877+j*.024*cos(weave(t))),.0045,'brass',420,4)
      }
      for(let i=1;i<19;i++){
        const t=i/19
        dot(at(t,.525,.916),.018,'ivory',1,.85,8)
      }
      // Paired gold volutes and chased leaves in the outer gallery.
      for(let k=0;k<24;k++){
        const u=(k+.5)/24,r=dim(u),flip=k%2?1:-1
        for(const j of [-1,1]){
          thread(t=>{
            const a=t*PI*1.8,f=1-.76*t
            return at(u+j*(.010-.010*f*cos(a)),-.29+j*.265*f*sin(a)*flip,1.005)
          },.009,'brass',22,5)
        }
        const b=at(u,-.29,1.01)
        dot(b,.019+r*.028,'gold',1,.78,8)
      }
    }
    for(let k=0;k<7;k++){
      const p=gems[k],v=.082+sin((k+.2)*PI/7)*.049
      dot(p,v*1.23,'bronze',1,.62,20)
      ring(p.clone().addScaledVector(Z,v*.48),v,.019,'gold')
      dot(p.clone().addScaledVector(Z,v*.49),v*.865,k<3?'sapphire':'opal',1,.71,24)
      if(ornament)for(let j=0;j<12;j++){
        const a=j*TAU/12
        dot(p.clone().add(V(cos(a)*v*1.22,sin(a)*v*1.22,.035)),.012,'brass',1,1,6)
      }
    }
    // A working armillary. Suspended glass, bearing, movable brass scales,
    // individual machine-cut ticks and a collar connecting each pin.
    for(let k=0;k<2;k++){
      const [x,y,z,r]=sockets[k],o=V(x,y,z),boss=spine.getPointAt(k)
      dot(o,r*.952,k?'solar':'lunar',1,.94,72)
      ring(o,r*.96,.049,'bronze',Z,120)
      ring(o.clone().addScaledVector(Z,.107),r*.956,.016,'gold',Z,120)
      ring(o.clone().addScaledVector(Z,.153),r*.913,.008,'gold',Z,112)
      ring(o,r*1.037,.014,'brass',Z,112)
      const polar=V(-.25,k?.35:-.32,1).normalize()
      ring(o,r*1.055,.016,'gold',polar,112)
      if(ornament)for(let i=0;i<72;i++){
        const a=i*TAU/72,dir=V(cos(a),sin(a),0),A=o.clone().addScaledVector(Z,.067)
        rod(A.clone().addScaledVector(dir,r*.969),A.clone().addScaledVector(dir,r*(i%6?1.011:1.051)),i%6?.0045:.010,'gold')
        if(i%9===0) dot(A.clone().addScaledVector(dir,r*1.038),.029,'ivory')
      }
      rod(boss,o.clone().lerp(boss,.64),.135,'bronze',.065)
      dot(boss,.31,'bronze',1,1,32)
      for(let i=0;i<3;i++)ring(boss.clone().addScaledVector(Z,.106+.046*i),.255-i*.042,.016,'gold')
      if(ornament)for(let i=0;i<12;i++){
        const a=i*TAU/12
        thread(t=>boss.clone().add(V(.314*cos(a+1.4*t)*sin(t*PI),.314*sin(a+1.4*t)*sin(t*PI),.317*cos(t*PI))),.01,'gold',22)
        thread(t=>boss.clone().add(V(.31*cos(a-1.4*t)*sin(t*PI),.31*sin(a-1.4*t)*sin(t*PI),.311*cos(t*PI))),.006,'brass',22)
      }
      dot(boss.clone().addScaledVector(Z,.302),.053,'gold',1,.64,16)
    }
    // The bridge is a spun shell with a gold lip, scalloped vanes and seven
    // tuned guides. String endpoints are shared by the simulation and picking.
    const prof=[[.02,.72],[.32,.94],[.28,1.01],[.415,1.058],[.58,1.237],[.56,1.26],[.414,1.213],[.02,1.194]]
    function lathe(points,m,z=.175,s=.65){
      place(new T.LatheGeometry(points.map(([x,y])=>new T.Vector2(x,y)),live?48:80),V(0,0,z),m,undefined,V(1,1,s))
    }
    lathe(prof,'bronze')
    for(let i=0;i<27;i++){
      thread(t=>{
        const a=(i+.14+t*.8)*TAU/27,r=.208+.381*t
        return V(r*cos(a),.868+.26*t+.118*t*t,.175+r*sin(a)*.65)
      },.014,'gold',14)
    }
    lathe([[.59,1.23],[.61,1.26],[.59,1.292],[.54,1.29],[.51,1.25]],'gold')
    dot(basin,.085,'lamp',6.19,3.9,42)
    for(const [index,[a,b]] of strings.entries()){
      for(const p of [a,b]){
        dot(p,.047,'gold',1,1,12)
        dot(p.clone().addScaledVector(Z,.035),.022,'ivory')
      }
      // static cores sit behind the vibrating light filaments
      rod(a,b,.006,'string'+index)
      if(ornament)for(const dir of [-1,1]){
        const [x,y,z,r]=sockets[+(a.x>0)],v=V(a.x-x,a.y-y,0)
        const beside=v.applyAxisAngle(Z,.085*dir).add(V(x,y,a.z))
        const foot=b.clone().add(V(.035*dir,.004,.026))
        rod(beside,foot,.0018,'wire')
        dot(beside,.017,'gold',1,1,8)
      }
    }
    lathe([[.01,.002],[1.38,.002],[1.42,.045],[1.44,.102],[1.39,.16],[1.32,.175],[1.28,.24],[1.02,.32],[.88,.4],[.03,.4]],'basalt',0,.51)
    for(const [y,r] of [[.084,1.448],[.177,1.346],[.26,1.225],[.394,.89]])
      lathe([[r-.025,y-.021],[r,y],[r-.02,y+.021]],'gold',0,.51)
    for(const d of [-1,1]){
      dot(V(d*.89,.347,-.092),.26,'bronze',1.61,1.03,24)
      for(let i=0;i<4;i++)ring(V(d*.89,.342,.136+i*.02),.193-i*.039,.015,'brass')
    }
  }
  harp((geometry,name,matrix)=>{
    geometry.applyMatrix4(matrix)
    if(!batches.has(name))batches.set(name,[])
    batches.get(name).push(geometry)
  },!modeled)
  for(const [key,parts] of batches){
    const gem=['lunar','solar','opal','sapphire','lamp'].includes(key)
    const mat=finish(T,{color:colors[key]??wire,metal:key==='basalt'?.21:gem?.51:.94,
      lit:gem?.49:key.startsWith('string')?.72:0,map:key==='lapis'&&!modeled?map:null})
    materials.set(key,mat)
    host.add(combine(T,parts),mat)
  }
  const group=host.group
  group.scale.set(width/5.55,height/5.92,width/5.55)
  const targets=ends.map(([top,tip],index)=>({
    top,tip,point:top.clone().lerp(tip,.5),object:group,index
  }))
  function update(index,{color=wire,gain=0}={}){
    if(!targets[index])throw RangeError('string')
    setLight(materials.get('string'+index),color,gain,.5,gain)
  }
  function detail(on=true){materials.get('lapis').uniforms.detail.value=Number(on)}
  return {group,targets,jewels,lenses,bridge,update,detail,dispose:host.dispose}
}

function caseTile(rim,arc,span){
  const length=2048,width=256,{min,max,abs,sin,cos,PI}=Math
  function across(h){
    let k=1
    while(k<14&&rim[k][0]<h)k++
    const t=(h-rim[k-1][0])/(rim[k][0]-rim[k-1][0])
    return arc[k-1]+(arc[k]-arc[k-1])*t
  }
  function chasing(){
    const profile=new Float32Array(length*width)
    const undercut=new Float32Array(profile.length)
    const bytes=new Uint8Array(profile.length*4)
    function line(x,h,r,b=1){
      const y=across(h)*width-.5
      r*=2/span
      const edge=r+2.1
      for(let j=max(0,Math.ceil(y-edge));j<=min(width-1,Math.floor(y+edge));j++){
        const i=j*length+x,d=abs(j-y)
        if(d<r+1){
          const height=b*Math.sqrt(max(0,1-(d/(r+1))**2))
          profile[i]=max(profile[i],height*r)
          bytes[4*i+2]=max(bytes[4*i+2],Math.round(max(0,min(1,r+.76-d))*b*255))
        }
        undercut[i]=max(undercut[i],max(0,1-abs(d-r-.76)*.72))
      }
    }
    for(let x=0;x<length;x++){
      const t=(x+.5)/length
      for(const [h,w] of [[-.9987,3.3],[-.983,4.2],[-.81,3.9],[-.686,6.3],[-.59,1.4],[.082,4.8],
        [.134,2.1],[.201,1.3],[.835,2.6],[.95,4.5]])line(x,h,w)
      const turn=PI*19*t+.45*sin(t*PI*10)
      for(const side of [-1,1]){
        line(x,.53+side*(.243+.042*sin(21*t))*sin(turn),2.34)
        line(x,.53+side*.212*sin(turn+.19),.96,.87)
      }
      const d=(t*19-Math.round(t*19))*length/19
      if(abs(d)<3)line(x,.525,Math.sqrt(9-d*d))
      const pin=(t*24%1-.5)*length/24
      if(abs(pin)<4)line(x,-.29,1.52*Math.sqrt(16-pin*pin))
    }
    // The two curls of each engraving turn back across the same texels.
    for(let j=0;j<24;j++)for(const sign of [-1,1])for(let n=0;n<188;n++){
      const t=n/187,a=PI*1.8*t,f=1-.76*t
      const x=Math.floor(length*((j+.5)/24+sign*.01*(1-f*cos(a))))
      line(x,-.29+sign*.265*f*sin(a)*(j%2?1:-1),1.84)
    }
    for(let y=0;y<width;y++)for(let x=0;x<length;x++){
      const i=x+y*length
      const dx=profile[x?i-1:i]-profile[x+1<length?i+1:i]
      const dy=profile[y?i-length:i]-profile[y+1<width?i+length:i]
      const r=119/Math.sqrt(6+dx*dx+dy*dy)
      bytes[i*4]=128+Math.round(dx*r)
      bytes[i*4+1]=128+Math.round(dy*r)
      bytes[i*4+3]=Math.round(255*undercut[i])
    }
    return {data:bytes,width:length,height:width}
  }
  return chasing()
}
