#version 300 es
precision highp float;
precision highp sampler3D;
in vec2 uv;
out vec4 paint;
uniform float t;
uniform sampler2D grain;
const float PI=3.14159265;
float ease(float a,float b,float x){return smoothstep(a,b,x);}
float n2(vec2 p){return texture(grain,(p+.5)/256.).r;}
float cell(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return n2(i+f);
}
float terrain(vec2 p){
  float v=0.;
  mat2 turn=mat2(.83,.56,-.56,.83);
  for(int j=0;j<5;j++){v+=cell(p)*exp2(-float(j)-1.);p=2.08*turn*p+5.2;}
  return v;
}
float phase(){return ease(3.,10.,t);}
float night(){return ease(9.1,16.3,t);}
float horiz(){return .445-.20*ease(4.2,9.4,t)+.143*ease(12.,17.9,t);}
vec2 luminary(){
  return mix(mix(vec2(.123,.616),vec2(.34,.718),phase()),vec2(1.176,.69),ease(10.1,16.5,t));
}
float discRadius(){
  return mix(mix(.027,.158,phase()),.068,ease(10.6,16.,t));
}
