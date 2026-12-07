#version 300 es
precision highp float;
precision highp int;
const float PI=3.14159265,TAU=6.28318531;
const vec3 coal=vec3(.019,.044,.059),petrol=vec3(.028,.20,.242),
  aqua=vec3(.18,.84,.77),ivory=vec3(.966,.890,.724),orange=vec3(1.,.279,.053);
uniform float beat,aspect,fov,roll,mirrorPass;
uniform vec3 eye,aim;
uniform sampler2D noiseTex,cloudTex,refTex;
float hash(float v){return fract(sin(v*121.57+1.13)*4375.38);}
float noise2(vec2 p){vec2 i=floor(p),f=fract(p);return textureLod(noiseTex,(i+f*f*(3.-2.*f)+.5)/256.,0.).r;}
float fbm(vec2 p){
  mat2 r=mat2(.81,.59,-.59,.81);
  float v=.53*noise2(p);
  p=r*p*2.22+7.2;v+=.265*noise2(p);
  p=r*p*2.15-3.3;v+=.132*noise2(p);
  return v+.071*noise2(r*p*2.26);
}
mat2 spin(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
mat3 basis(){
  vec3 front=normalize(aim-eye);
  vec3 side=normalize(cross(front,vec3(0,1,0))),up=cross(side,front);
  return mat3(side*cos(roll)+up*sin(roll),up*cos(roll)-side*sin(roll),front);
}
vec4 projectPoint(vec3 world){
  if(mirrorPass>.5)world.y=-world.y;
  vec3 p=transpose(basis())*(world-eye);
  return vec4(p.x/(fov*aspect),p.y/fov,p.z*1.00045-.088,p.z);
}
vec3 daylight(vec3 ray){
  float lift=smoothstep(-.035,.53,ray.y);
  float hue=smoothstep(8.,14.,beat)*(1.-.79*smoothstep(26.,34.,beat));
  vec3 atmosphere=mix(mix(vec3(.325,.392,.365),vec3(.18,.377,.429),hue),
                      mix(vec3(.025,.105,.146),vec3(.016,.051,.085),hue),lift);
  vec2 p=vec2(atan(ray.x,-ray.z)/TAU,ray.y);
  vec4 cloud=textureLod(cloudTex,vec2(fract(p.x*2.+.47+.0027*beat),clamp((p.y+.012)/.385,0.,1.)),0.);
  vec3 lit=mix(vec3(.93,.45,.172),vec3(.76,.862,.84),hue)*cloud.r;
  lit+=mix(vec3(.093,.124,.151),vec3(.07,.165,.201),hue)*(cloud.a-cloud.r);
  return atmosphere*(1.-cloud.a*.86)+lit*.86;
}
vec3 studio(vec3 v){
  float amber=pow(max(0.,dot(v,normalize(vec3(-.8,.36,.73)))),5.);
  float line=exp(-abs(v.y+.26*v.x-.35)*18.);
  return coal+vec3(.05,.22,.26)*(.5+.5*v.y)+ivory*.87*line+orange*.86*amber;
}
vec2 contact(int i){
  if(i==0)return vec2(-1.56,1.17);
  if(i==1)return vec2(-.12,-.22);
  if(i==2)return vec2(1.46,-1.55);
  return vec2(2.75,-2.49);
}
float waterLevel(vec2 x){
  float t=beat*.5;
  return .043*sin(dot(x,vec2(.72,1.64))-t*1.7)+.023*cos(dot(x,vec2(2.25,-.49))+t*1.81)
       +.027*sin(.83*x.y-.57*x.x-t*.91);
}
float waveHeight(vec2 x){
  float value=waterLevel(x);
  for(int i=0;i<4;i++){
    float age=(beat-(22.+2.*float(i)))*.5;
    if(age<0.||age>3.)continue;
    float s=length(x-contact(i))-2.37*age;
    value+=.27*cos(s*9.7)*exp(-s*s*7.-age*1.26);
  }
  float surge=smoothstep(28.,30.,beat)*(1.-smoothstep(34.,36.,beat));
  return value+.22*surge*sin(3.9*length(x)+atan(x.y,x.x)*2.-beat*2.5)*exp(-.24*length(x));
}
