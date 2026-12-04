#version 300 es
precision highp float;
uniform sampler2D art;
uniform float phase;
out vec4 finalColor;
float hash(vec2 p){
  vec3 v=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
}
float noise(vec2 p){
  vec2 i=floor(p), w=smoothstep(0.,1.,fract(p));
  return mix(mix(hash(i),hash(i+vec2(1,0)),w.x),
             mix(hash(i+vec2(0,1)),hash(i+1.),w.x),w.y)-.5;
}
const vec2 size=vec2(1280.,720.);
vec3 readAt(vec2 p){return texture(art,p/size).rgb;}
void main(){
  vec2 uv=gl_FragCoord.xy/vec2(textureSize(art,0));
  uv.y=1.-uv.y;
  vec2 q=uv*size;
  float grit=noise(q*1.68);
  float dust=hash(floor(q*2.))-.5;
  float grain=noise(q/5.+phase*11.);
  vec2 p=q+vec2(grit,noise(q.yx))*1.85+vec2(noise(q/25.+phase),noise(q.yx/18.+phase))*1.7;
  vec3 c=readAt(p);
  vec3 upper=readAt(p-vec2(.55,1.1)), lower=readAt(p+vec2(.68,1.2));
  c+=.069*length(upper-c)-.097*length(lower-c);
  // Misregister the warm ink slightly along the cut.
  c.r=mix(c.r,readAt(p-vec2(1.32,.42)).r,.38);
  vec2 screen=mat2(.89,-.46,.46,.89)*p/3.65;
  float dots=1.-smoothstep(.13,.37,length(fract(screen)-.5));
  c+= (.2-dots)*.095*min(1.,length(c-.06)*length(1.-c)*1.2);
  float paper=noise(q*vec2(.29,1.62))*.055+noise(q/17.)*.044+noise(q/94.)*.041;
  c+=grit*.115 + dust*.057 + paper + grain*.021;
  c+=step(.496,dust)*.23-step(dust,-.497)*.16;
  c*=1.032-.095*dot(uv-.38,uv-.38);
  finalColor=vec4(c,1.);
}
