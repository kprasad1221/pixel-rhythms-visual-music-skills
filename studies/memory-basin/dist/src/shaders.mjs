export const shapeGLSL = `
uniform vec2 uShape;
float outline(float a) {
  return 1.0 + uShape.x*cos(uShape.y*a+.25) + .0028*sin(a*5.0-.6);
}
`;
export const waterVertex = shapeGLSL + `
uniform sampler2D uField, uInk;
uniform float uMemory;
varying vec2 vDisk;
varying vec3 vLocal;
void main() {
  vDisk = position.xz/.956;
  float r = length(vDisk);
  float a = atan(vDisk.y,vDisk.x+.000001);
  vec4 f = texture2D(uField, vDisk*.5+.5);
  vec3 p = position;
  p.xz *= mix(1.0,outline(a),smoothstep(.36,1.0,r));
  p.y += .0055*sin(r*30.0+.7*sin(a*6.0)*r)*smoothstep(.05,.4,r);
  p.y += (f.r-.50196)*.22 + .012*f.g + .027*f.b*uMemory;
  vec4 ink=texture2D(uInk,vDisk*.5+.5);
  p.y += .054*ink.r + .027*ink.b*uMemory;
  vLocal=p;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);
}
`;
export const waterFragment = `
uniform sampler2D uField, uInlay, uInk;
uniform vec3 uAccent, uGold;
uniform vec2 uCursor;
uniform vec4 uLights[4];
uniform vec4 uMusic; // pad, arpeggio, bright percussion, low swell
uniform float uMemory, uTexel, uInkDx, uLook, uHover;
varying vec2 vDisk;
varying vec3 vLocal;
float water(vec3 f){return (f.r-.50196)*1.45+f.g*.16+f.b*.72*uMemory;}
float relief(vec4 p){return p.r+.64*p.b*uMemory+.24*p.a*uMemory;}
vec3 paint(vec2 p){return texture2D(uInlay,clamp(vec2(p.x,1.-p.y),.001,.999)).rgb;}
float luma(vec3 p){return dot(p,vec3(.2126,.7152,.0722));}
void main(){
  vec2 uv=vDisk*.5+.5;
  vec3 f=texture2D(uField,uv).rgb;
  vec4 ink=texture2D(uInk,uv);
  vec2 d=vec2(uTexel,0.);
  vec2 slope=vec2(
    water(texture2D(uField,uv+d).rgb)-water(texture2D(uField,uv-d).rgb),
    water(texture2D(uField,uv+d.yx).rgb)-water(texture2D(uField,uv-d.yx).rgb));
  d.x=uInkDx;
  vec2 g=vec2(
    relief(texture2D(uInk,uv+d))-relief(texture2D(uInk,uv-d)),
    relief(texture2D(uInk,uv+d.yx))-relief(texture2D(uInk,uv-d.yx)));
  float r=length(vDisk);
  vec2 dir=vDisk/max(.005,r);
  // Bend across the front and carry veins along the tangent. A soft limit
  // protects the fine engraving when two fronts meet near the middle.
  vec2 bend=slope*.23 + g*.114 + vec2(-g.y,g.x)*(.145*uMusic.y);
  bend*=inversesqrt(1.+dot(bend,bend)*705.);
  float dilation=(f.r-.50196)*.067+.020*f.b*uMemory+.030*ink.r+.017*ink.b*uMemory;
  vec2 refracted=uv+(bend+dir*dilation*smoothstep(.02,.17,r))*(1.-smoothstep(.89,1.,r));
  vec3 inlay=paint(refracted);
  float lum=luma(inlay);
  vec3 base=mix(vec3(lum),inlay,1.08)*.94;
  float old=ink.a*uMemory;
  float film=(1.-1./(1.+f.b*2.8))*uMemory;
  float glaze=smoothstep(.17,.88,old*.85+film*.47+uMusic.x*.62);
  float roughness=mix(.56,.105,glaze);
  // Lighting follows both large folds and fine detail already in the inlay.
  vec2 pixel=vec2(.00165,0.);
  vec2 detail=vec2(luma(paint(refracted+pixel))-lum,luma(paint(refracted+pixel.yx))-lum);
  vec2 grad=slope*1.34+g*.77;
  vec3 normal=normalize(vec3(-3.2*grad-detail*(uMusic.z*.86+glaze*.17),1.));
  vec3 halfLight=normalize(vec3(.42,.34,1.));
  float reflection=pow(max(0.,dot(normal,halfLight)),mix(79.,10.,roughness));
  float sheen=reflection*(.10+glaze*.27)*smoothstep(.005,.24,glaze+ink.g+f.g);
  float flash=clamp(dot(grad,vec2(-.83,-.56))*2.8,0.,1.);
  float shadow=clamp(dot(grad,vec2(.68,.74))*1.9,0.,.46);
  float facet=clamp(length(detail)*2.4,0.,1.);
  float thread=smoothstep(.15,.88,ink.g);
  float lace=smoothstep(.24,.82,lum+.34*facet);
  float memoryEdge=smoothstep(.33,.72,old)*(1.-smoothstep(.72,.98,old));
  vec3 metal=mix(uGold,uAccent,.13+.48*lum);
  vec3 result=base*(1.-shadow);
  result=mix(result,uAccent*(.42+.46*lum),clamp(.12*f.g+.45*film,0.,.76));
  result+=uAccent*(f.g*.24+film*.16)+mix(uAccent,uGold,.62)*pow(flash,.87)*.69;
  result+=uGold*min(.42,length(slope)*smoothstep(.025,.19,film+f.g*.5));
  vec3 dye=uLook>1.5 ? mix(uAccent,vec3(.78,.48,1.),old*.76) : uAccent;
  result+=dye*(.086*memoryEdge+.06*old+.29*thread)*(1.18-.71*lum);
  result+=metal*(sheen+lace*thread*.36);
  result+=mix(uGold,vec3(1.),.45)*pow(facet,3.)*uMusic.z*(.13+.49*glaze+.46*thread);
  for(int i=0;i<4;i++){
    vec2 off=vLocal.xz-uLights[i].xy;
    result+=mix(uAccent,uGold,.35)*exp(-dot(off,off)*112.)*uLights[i].z*(.16+.55*lum);
  }
  float brush=abs(length(vDisk-uCursor)-.037);
  result+=uAccent*.34*uHover*(1.-smoothstep(.0008,.0048,brush));
  vec3 excess=max(result-.84,vec3(0.));
  result=min(result,vec3(.84))+excess/(1.+4.6*excess);
  gl_FragColor=vec4(result,1.);
}
`;
export const rimVertex = shapeGLSL + `
attribute float section;
varying float vSection;
varying vec3 vPt;
void main(){
  vec3 p=position;
  p.xz*=outline(atan(p.z,p.x+.000001));
  vPt=p;
  vSection=section;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}
`;
export const rimFragment = `
varying vec3 vPt;
varying float vSection;
uniform float uLook;
uniform sampler2D uShell;
uniform vec3 uAccent;
uniform vec4 uLights[4];
float hash(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.54); }
float noise(vec2 p) {
  vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);
}
void main(){
  float a=atan(vPt.z,vPt.x+.000001);
  float h=vSection;
  vec2 p=vec2((a+3.142)*12.,h*2.);
  float grain=noise(p*vec2(2.2,2.8))*.5+noise(p*vec2(9.,6.))*.26+noise(p*vec2(28.,16.))*.16;
  float marble=.5+.5*sin(a*136.+23.*grain+4.*sin(h*9.+a*8.));
  float veins=smoothstep(.69,.99,marble)*(.42+.55*grain);
  float lower=smoothstep(.04,.32,h);
  vec3 cold=mix(vec3(.034,.090,.093),vec3(.10,.33,.34),grain+veins*.31);
  vec3 bronze=mix(vec3(.165,.093,.059),vec3(.56,.36,.18),grain);
  vec3 patina=mix(cold,bronze,uLook>.5 && uLook<1.5 ? .85 : smoothstep(.36,.85,grain));
  patina=mix(patina,vec3(.77,.56,.31),veins*(uLook>.5 && uLook<1.5?.39:.58));
  float edge=exp(-pow((h-.715)/.06,2.))+exp(-pow((h-.285)/.021,2.))*.5;
  vec3 n=normalize(cross(dFdx(vPt),dFdy(vPt)));
  if(n.y<-.15) n=-n;
  float diffuse=.57+.48*max(0.,dot(n,normalize(vec3(-.6,.78,-.26))));
  float ribbon=pow(max(0.,cos(a+2.40)),9.)+.50*pow(max(0.,cos(a-.9)),18.);
  vec3 col=patina*diffuse*(.46+.56*lower);
  col+=edge*vec3(.59,.45,.28)*(.3+1.1*ribbon)*(.58+.55*grain);
  col+=vec3(.44,.55,.5)*smoothstep(.59,.70,h)*(1.-smoothstep(.76,.91,h))*(.19+ribbon*.93);
  float cut=pow(.5+.5*cos(a*240.+2.*sin(a*21.)),13.);
  col*=1.-.21*cut*(1.-smoothstep(.57,.76,h));
  vec2 plaque=vec2((560.+vPt.x*500.)/1120.,1.-(370.+322.5*vPt.z-(vPt.y-.065)*384.)/800.);
  vec4 engraving=texture2D(uShell,plaque);
  col=mix(col,engraving.rgb,engraving.a*.83);
  for(int i=0;i<4;i++){vec2 off=vPt.xz-uLights[i].xy;col+=uAccent*uLights[i].z*exp(-dot(off,off)*94.)*.58;}
  gl_FragColor=vec4(col,1.);
}
`;
export const pointVertex = `
attribute vec3 sparkColor;
attribute float strength, diameter, layer;
uniform float uPixels;
uniform sampler2D uInlay;
varying vec3 tint;
varying float energy, reflectLight;
void main(){
  vec3 local=texture2D(uInlay,.5+position.xz*vec2(.522,-.522)).rgb;
  tint=layer>0.?mix(sparkColor,local,.32):sparkColor;
  energy=strength;
  reflectLight=layer==1.?1.:0.;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  gl_PointSize=clamp(diameter*uPixels,1.2,62.);
}
`;
export const pointFragment = `
varying vec3 tint;
varying float energy, reflectLight;
void main(){
  vec2 p=(gl_PointCoord-.5)*2.;
  p.y*=1.+.92*reflectLight;
  float rr=dot(p,p);
  if(rr>1.)discard;
  float glow=exp(-rr*5.5),core=exp(-rr*48.);
  float crosslight=exp(-abs(p.x)*33.-abs(p.y)*4.)+exp(-abs(p.y)*33.-abs(p.x)*4.);
  vec3 color=tint*(glow*.77+crosslight*.14)+mix(tint,vec3(1.),.8)*core*.95;
  gl_FragColor=vec4(mix(color,tint*glow,reflectLight)*energy,1.);
}
`;
