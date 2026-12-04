#version 300 es
precision highp float;
uniform sampler2D art;
uniform vec4 lens;
uniform float phase;
out vec4 color;
vec2 size=vec2(1280.,720.);
const vec3 ivory=vec3(1.,.99,.93);
float hash(vec2 p){
  vec3 a=fract(vec3(p.xyx)*.1031);
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
vec3 readAt(vec2 p){return texture(art,.5+p/size).rgb;}
vec3 crystal(vec2 x,vec3 base){
  float r=lens.z;
  vec2 q=(x-lens.xy)/r;
  float d=length(q), aa=fwidth(d);
  if(d>1.+aa)return base;
  float z=sqrt(max(0.,1.-d*d)), rim=1.-z;
  // Two refraction boundaries invert the scene at the perimeter.
  vec2 v=lens.xy+q*r*(1.-1.52/(z+.19));
  vec3 c=readAt(v);
  c.r=readAt(v+q*r*.023*rim).r;
  c.b=readAt(v-q*r*.018*rim).b;
  vec3 coral=vec3(1.,.34,.5), lime=vec3(.98,1.,.32);
  float t=dot(q,vec2(.67,.74));
  vec3 tint=mix(coral,lime,smoothstep(-.75,.51,t));
  c=mix(c,tint,lens.w*.53);
  c=mix(c,ivory,.09+pow(rim,1.55)*.77);
  // Strips of studio light wrap around both sides of the glass.
  vec3 R=reflect(vec3(0,0,-1),vec3(q,z));
  float spec=dot(R,normalize(vec3(-.64,-.83,.28)));
  c+=ivory*pow(max(spec,0.),12.)*.25;
  c=mix(c,ivory,smoothstep(.957,.969,spec)*.86);
  float band=R.y+.28*R.x+.13*sin(phase*.45);
  c+= (.35*ivory+.1*tint)*smoothstep(.7,.74,-band)*z;
  c+= (ivory*.67+tint*.3)*smoothstep(.73,1.,t);
  return mix(base,min(c,ivory+.04),1.-smoothstep(1.-aa*.5,1.+aa*.5,d));
}
void main(){
  vec2 uv=gl_FragCoord.xy/vec2(textureSize(art,0));
  uv.y=1.-uv.y;
  vec2 p=size*(uv-.5);
  vec3 c=readAt(p);
  if(lens.z>0.)c=crystal(p,c);
  // Static dither keeps the broad color washes continuous after video encoding.
  float d=hash(floor(gl_FragCoord.xy))-.5;
  float m=hash(floor(p*1.42))-.5;
  c+=(.032*d+.033*m)*(.26+.74*smoothstep(.01,.49,length(c)));
  color=vec4(c,1.);
}
