// RGBA = signed relief slopes, metal mask and recessed cut. Keep in data space.
export function chasing({width=1024,height=256,braids=9}={}){
  if(![width,height,braids].every(Number.isInteger)||width<32||height<16||braids<1)throw RangeError('tile')
  const field=new Float32Array(width*height),data=new Uint8Array(width*height*4)
  const unit=x=>Math.max(0,Math.min(1,x))
  for(let i=0;i<width;i++){
    const u=(i+.5)/width,turn=2*Math.PI*braids*u
    const wire=(v,r,lift=1)=>{
      const centre=v*height-.5
      for(let j=Math.max(0,Math.floor(centre-r-3));j<=Math.min(height-1,Math.ceil(centre+r+3));j++){
        const k=j*width+i,d=Math.abs(j-centre)
        field[k]=Math.max(field[k],lift*r*Math.sqrt(unit(1-(d/(r+1))**2)))
        data[4*k+2]=Math.max(data[4*k+2],Math.round(255*unit(r+.6-d)))
        data[4*k+3]=Math.max(data[4*k+3],Math.round(196*unit(1-Math.abs(d-r-1.35)*.69)))
      }
    }
    for(const v of [.044,.075,.155,.355,.395,.605,.645,.845,.925,.956])wire(v,.011*height)
    for(const mid of [.255,.745])for(const side of [-1,1]){
      wire(mid+side*.063*Math.sin(turn),.01*height)
      wire(mid+side*.068*Math.sin(turn+.35),.004*height)
    }
    wire(.5,.009*height+.047*height*Math.pow(.5+.5*Math.cos(2*turn),8))
  }
  const slope=x=>Math.round(255*unit(.5+x*.245))
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=y*width+x
    data[4*i]=slope(field[y*width+(x+width-1)%width]-field[y*width+(x+1)%width])
    data[4*i+1]=slope(field[Math.max(0,y-1)*width+x]-field[Math.min(y+1,height-1)*width+x])
  }
  return {data,width,height}
}
