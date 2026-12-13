export const shapeGLSL = `
uniform vec2 uShape;
float outline(float a) {
  return 1.0 + uShape.x*cos(uShape.y*a+.25) + .0028*sin(a*5.0-.6);
}
`;
export const waterVertex = shapeGLSL + `
uniform sampler2D uField;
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
  vLocal=p;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);
}
`;
export const waterFragment = `
uniform sampler2D uField, uInlay;
uniform vec3 uAccent, uGold;
uniform vec2 uCursor;
uniform vec4 uLights[4];
uniform float uMemory, uTexel, uLook, uHover;
varying vec2 vDisk;
varying vec3 vLocal;
float fieldHeight(vec3 f) { return (f.r-.50196)*1.45 + f.g*.16 + f.b*.85*uMemory; }
void main() {
  vec2 uv = vDisk*.5+.5;
  vec3 f=texture2D(uField,uv).rgb;
  vec2 delta=vec2(uTexel,0.);
  vec2 slope=vec2(
    fieldHeight(texture2D(uField,uv+delta).rgb)-fieldHeight(texture2D(uField,uv-delta).rgb),
    fieldHeight(texture2D(uField,uv+delta.yx).rgb)-fieldHeight(texture2D(uField,uv-delta.yx).rgb));
  float r=length(vDisk), a=atan(vDisk.y,vDisk.x+.000001);
  vec2 direction=vDisk/max(r,.001);
  vec2 refracted=uv+slope*.29+direction*((f.r-.50196)*.074+f.b*uMemory*.027);
  vec3 inlay=texture2D(uInlay,clamp(vec2(refracted.x,1.-refracted.y),.002,.998)).rgb;
  float lum=dot(inlay,vec3(.2126,.7152,.0722));
  vec3 base=mix(vec3(lum),inlay,1.08)*.94;
  // Crest, wet skin and older traces alter different parts of the reflected light.
  float flash=clamp(dot(slope,vec2(-.83,-.56))*3.9,0.,1.);
  float shadow=clamp(dot(slope,vec2(.68,.74))*2.7,0.,.55);
  float film=(1.-1./(1.+f.b*2.8))*uMemory;
  vec3 result=base*(1.-shadow);
  result=mix(result,uAccent*(.42+.46*lum),clamp(.12*f.g+.63*film,0.,.76));
  result+=uAccent*(f.g*.25+film*.21) + mix(uAccent,uGold,.62)*pow(flash,.77)*.81;
  // Thin, broken veins catch side light where fresh water meets the older film.
  float edge=length(slope)*smoothstep(.025,.19,film+f.g*.5);
  result+=uGold*min(.59,edge*1.17);
  for(int i=0;i<4;i++) {
    vec2 off=vLocal.xz-uLights[i].xy;
    float spot=exp(-dot(off,off)*112.)*uLights[i].z;
    result+=mix(uAccent,uGold,.35)*spot*(.16+.55*lum);
  }
  float brush=abs(length(vDisk-uCursor)-.037);
  result+=uAccent*.34*uHover*(1.-smoothstep(.0008,.0048,brush));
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
attribute float strength, diameter;
uniform float uPixels;
varying vec3 tint;
varying float energy;
void main(){
 tint=sparkColor; energy=strength;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 gl_PointSize=clamp(diameter*uPixels,1.2,50.);
}
`;
export const pointFragment = `
varying vec3 tint;
varying float energy;
void main(){
 vec2 p=(gl_PointCoord-.5)*2.;
 float rr=dot(p,p);
 if(rr>1.)discard;
 float glow=exp(-rr*5.5), core=exp(-rr*48.);
 float crosslight=exp(-abs(p.x)*33.-abs(p.y)*4.)+exp(-abs(p.y)*33.-abs(p.x)*4.);
 vec3 color=tint*(glow*.77+crosslight*.14)+mix(tint,vec3(1.),.8)*core*.95;
 gl_FragColor=vec4(color*energy,1.);
}
`;
