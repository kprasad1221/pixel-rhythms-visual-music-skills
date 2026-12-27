// A pulse travels from exposed root to bud. A quieter canopy persists after arrival.
export function sap(age,{travel=1.32,delay=.15,tail=2.7,strength=1,still=false}={}){
  if(!(travel>0&&tail>0&&delay>=0))throw RangeError('sap timing')
  const t=age-delay,u=t/travel
  const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
  const pulse=smooth(t/.16)*(1-smooth((u-1)/.2))
  const after=smooth((u-.65)/.39)*(1-smooth((t-travel)/tail))
  return {gain:pulse*strength*(still?.34:1),front:still||u<0||u>1.2?-1:u,after:after*strength}
}
export function atDistance({gain,front},fraction,spread=.088){
  return front<0?gain:gain*Math.exp(-(((front-fraction)/spread)**2))
}
