#version 300 es
precision highp float;
precision highp int;
uniform float f;
uniform vec2 level;
uniform sampler2D atlas;
uniform vec2 res;
const float PI=3.14159265359, TAU=6.28318530718;
const vec2 dim=vec2(960.,720.);
const vec3 ink=vec3(.049,.046,.07), bone=vec3(.936,.921,.863),
  verm=vec3(.992,.183,.069), cobalt=vec3(.105,.215,.965), ice=vec3(.38,.83,1.);
float sat(float x){return clamp(x,0.,1.);}
float at(float a,float b){return sat((f-a)/(b-a));}
float go(float a,float b){return smoothstep(a,b,f);}
float decay(float x,float s){return exp(-x/s);}
float beat(float start,float dur){return exp(-mod(f-start,dur)*.46);}
mat2 spin(float x){float c=cos(x),s=sin(x);return mat2(c,s,-s,c);}
vec2 e(float a){return vec2(cos(a),sin(a));}
float hash(vec2 p){
 vec3 h=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 h+=dot(h,h.yzx+33.33);
 return fract((h.x+h.y)*h.z);
}
float noise(vec2 p){
 vec2 i=floor(p),s=fract(p);s=s*s*(3.-2.*s);
 return mix(mix(hash(i),hash(i+vec2(1,0)),s.x),
 mix(hash(i+vec2(0,1)),hash(i+1.),s.x),s.y);
}
vec3 letter(vec2 p){return texture(atlas,p/dim+.5).rgb;}
// Shared particle and lens centres.
vec2 arcCenter(){
 return mix(vec2(0),vec2(-248.,-373.),go(100.,124.))
       +vec2(-628.,405.)*pow(at(124.,144.),2.1);
}
float arcScale(){
 return 1.+.78*go(98.,125.)+1.34*pow(at(125.,144.),2.);
}
