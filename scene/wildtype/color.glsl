#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform sampler2D foliage,atlas,rags,corolla;
uniform float beat;
uniform vec4 music;
#define kick music.x
#define snare music.y
#define note music.z
#define tick music.w
const vec3 ink=vec3(.091,.086,.08),red=vec3(.857,.084,.044),
  cream=vec3(.958,.945,.878),blue=vec3(.077,.214,.501),gold=vec3(.98,.741,.261),
  pink=vec3(.934,.34,.428),darkgreen=vec3(.06,.23,.17);
const vec2 shape=vec2(1.,1.25);
float sat(float x){return clamp(x,0.,1.);}
float smooth01(float x){return smoothstep(0.,1.,x);}
float fast(float x){return 1.-pow(1.-sat(x),4.);}
float crank(float x){return floor(x)+fast(fract(x)*1.4);}
mat2 rot(float x){return mat2(cos(x),sin(x),-sin(x),cos(x));}
vec3 tex(vec2 p){return texture(rags,(p+.5)/512.).rgb;}
float h(vec2 p){return tex(floor(p)).r;}
float yval(vec3 c){return dot(c,vec3(.42,.43,.15));}
vec2 stain(vec2 p){
  vec2 w=p+vec2(.31,.83);
  return tex(w*38.).rg*.5+tex(w*107.).gb*.31+tex(w*411.).gb*.19-.5;
}
vec3 vine(vec2 p){
  vec2 q=p*.83+.5+stain(p)*.016;
  q+=.015*vec2(cos(q.y*8.+beat*.67),sin(q.x*6.-beat*.48));
  vec3 c=texture(foliage,1.-abs(mod(q,2.)-1.)).rgb;
  return c*(.86+tex(p*49.).g*.37);
}
vec3 roseAt(vec3 paper,vec2 p, int tint){
  if(max(abs(p.x),abs(p.y))>1.08)return paper;
  vec2 n=stain(p*.41);
  vec2 pt=p+n*.043;
  vec2 q=pt*vec2(.455,-.455)+.5;
  vec4 result=texture(corolla,q);
  if(result.a<.1)return paper;
  // Sample each fleck along the curvature of a petal.
  float tooth=tex(result.gb*vec2(137.,29.)).g-.5;
  float l=sat(result.r+.13*tooth+.22*n.y);
  l=mix(l,floor(l*12.)/12.,.43);
  vec3 low=vec3(.078,.019,.019),mid=vec3(.65,.018,.046),hot=vec3(.974,.121,.037),hi=vec3(1.,.76,.43);
  if(tint==1){low=vec3(.3,.108,.10);mid=vec3(.86,.53,.41);hot=cream;hi=vec3(1.);}
  if(tint==2){low=vec3(.35,.09,.009);mid=vec3(1.,.56,.07);hot=vec3(1.,.91,.32);hi=cream;}
  vec3 c=mix(low,mid,smoothstep(.04,.425,l));
  c=mix(c,hot,smoothstep(.372,.795,l));
  c=mix(c,hi,smoothstep(.79,1.04,l));
  return mix(paper,c,result.a);
}
vec3 garden(vec2 p){
  p=mod(p+1.,2.)-1.;
  vec3 c=vine(p);
  c=roseAt(c,rot(.4)*(p-vec2(-.66,-.48))/.31,1);
  c=roseAt(c,rot(2.9)*(p-vec2(-.56,-.02))/.17,2);
  c=roseAt(c,rot(1.2)*(p-vec2(.43,-.61))/.35,0);
  c=roseAt(c,rot(-.42)*(p-vec2(.63,-.18))/.22,2);
  c=roseAt(c,rot(-1.2)*(p-vec2(-.5,.56))/.407,0);
  c=roseAt(c,rot(.8)*(p-vec2(.58,.46))/.388,1);
  return roseAt(c,p/.546,0);
}
vec2 turn(vec2 p,vec2 center,float force,float falloff){
  vec2 q=p-center;
  return rot(force*exp(-dot(q,q)*falloff))*q+center;
}
// Backtrace through counter-rotating vortices in several layers of wet pigment.
vec2 drag(vec2 p,float amount){
  p+=stain(p)*.006;
  float t=beat*.21;
  for(int i=0;i<6;i++){
    float d=float(i);
    p=turn(p,.34*vec2(sin(t*.48+d*1.62),cos(t*.37+d*1.77)),
      amount*mix(3.8,-3.9,mod(d,2.)),5.+d*4.);
    p+=amount*(.033*sin(13.2*p.yx+t+d)+.0052*cos(51.7*p.yx-d));
  }
  return p;
}
vec3 oil(vec2 p){
  vec2 a=drag(p,1.28);
  float vein=tex(a*8.).r+.19*tex(a*22.).g;
  vec3 c=mix(ink,vec3(.14,.54,.63),smoothstep(.32,.53,vein));
  c=mix(c,cream,smoothstep(.52,.644,vein));
  c=mix(c,gold,smoothstep(.64,.708,vein));
  c=mix(c,red,smoothstep(.676,.86,vein));
  c=mix(c,ink,smoothstep(.834,.994,vein));
  c=mix(c,gold,smoothstep(.9,1.,sin(vein*87.))*.47);
  return c*(.74+.43*tex(p*88.).g);
}
vec3 finish(vec3 c,vec2 p){
  float n=(tex(p*913.).g-.5)*.122+(tex(p*247.).b-.5)*.053;
  n+=(h(p*1940.+floor(beat*3.)*127.)-.5)*.048;
  c+=n*(.48+.7*yval(c))+(tex(p*24.).g-.5)*.031;
  float wear=h(p*1575.);
  c=mix(c,cream,step(.998,wear)*.27);
  return c;
}
