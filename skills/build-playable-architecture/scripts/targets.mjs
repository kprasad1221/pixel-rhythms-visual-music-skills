// Project a physical control's two ends with the current camera. Units are CSS pixels.
export function projectTargets(targets,camera,width,height){
  if(!(width>0&&height>0))throw RangeError('viewport')
  camera.updateMatrixWorld()
  const project=(obj,v)=>{
    const p=obj.localToWorld(v.clone()).project(camera)
    return {x:(p.x+1)*width/2,y:(1-p.y)*height/2,z:p.z}
  }
  return targets.map(({object,top,tip,point,index})=>{
    const a=project(object,top),b=project(object,tip),c=project(object,point)
    return {...c,a,b,index,visible:[a,b,c].every(p=>p.z>=-1&&p.z<=1)&&
      c.x>=0&&c.x<=width&&c.y>=0&&c.y<=height}
  })
}
export function hitTarget(zones,x,y,radius=24){
  let best=Infinity,depth=Infinity,index=-1
  for(const zone of zones){
    if(!zone.visible)continue
    const {a,b}=zone,dx=b.x-a.x,dy=b.y-a.y
    const u=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)))
    const d=Math.hypot(x-a.x-u*dx,y-a.y-u*dy)
    if(d<=radius&&(d<best||d===best&&zone.z<depth)){
      best=d;depth=zone.z;index=zone.index
    }
  }
  return index
}

// Sample the segment to catch thin strings skipped between pointer events.
export function sweep(zones,from,to,radius=24){
  const steps=Math.max(1,Math.ceil(Math.hypot(to.x-from.x,to.y-from.y)/Math.max(1,radius*.4)))
  const keys=[]
  for(let j=0;j<=steps;j++){
    const x=from.x+(to.x-from.x)*j/steps,y=from.y+(to.y-from.y)*j/steps
    const key=hitTarget(zones,x,y,radius)
    if(key>=0&&!keys.includes(key))keys.push(key)
  }
  return keys
}
