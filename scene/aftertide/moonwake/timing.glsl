#version 300 es
precision highp float;
precision highp sampler3D;
in vec2 uv;
out vec4 paint;
uniform float t;
uniform vec2 cue;
uniform sampler2D grain;
const float PI=3.14159265;
const float aspect=1.5;
const vec3 soot=vec3(.012,.020,.022),lake=vec3(.016,.308,.347),
  cyan=vec3(.277,.723,.773),ochre=vec3(.888,.48,.173),paper=vec3(.965,.904,.761);
float b(){return t*7./3.;}
float move(float l,float r){return smoothstep(l,r,b());}
float pct(float v){return clamp(v,0.,1.);}
float grainAt(vec2 p){return textureLod(grain,(p+.5)/256.,0.).r;}
float noise(vec2 p){vec2 f=fract(p);return grainAt(floor(p)+f*f*(3.-2.*f));}
mat2 rotate(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float fbm(vec2 p){
  float v=0.;
  for(int i=0;i<5;i++){v+=noise(p)*exp2(-float(i)-1.);p=rotate(.47)*p*2.06+11.7;}
  return v;
}
float lift(){return move(9.8,14.3);}
float dusk(){return move(27.45,31.1);}
float pullback(){return move(37.2,46.4);}
float horizon(){
  return .477-.315*lift()+.112*dusk()+.077*pullback()+.006*sin(.62*t);
}
vec2 moonCenter(){
  vec2 p=mix(vec2(.195,.548),vec2(.423,.754),lift());
  p+=vec2(.028*sin(.31*t),.012*cos(t*.38));
  return mix(mix(p,vec2(.789,.584),dusk()),vec2(1.16,.734),pullback());
}
float moonSize(){return mix(mix(mix(.024,.228,lift()),.095,dusk()),.083,pullback());}
float recoil(float start,float freq,float drag){
  float age=b()-start;
  return age<0.?0.:sin(freq*age)*exp(-drag*age);
}
float impulse(float start,float decay){
  float age=b()-start;
  return age<0.?0.:exp(-decay*age);
}
