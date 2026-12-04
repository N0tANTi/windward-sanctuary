#version 300 es
precision highp float;
precision highp int;
uniform highp sampler2D sdf;
uniform vec2 res;
uniform float f;
uniform vec4 hit;
const float PI=3.141592654,TAU=6.28318531;
const vec2 size2=vec2(32./9.,2.);
const vec3 black=vec3(.021,.025,.037), paper=vec3(.93,.939,.955),
    acid=vec3(.845,.996,.083), violet=vec3(.47,.262,1.),
    ice=vec3(.509,.922,1.), pink=vec3(1.,.188,.42);
float sq(float x){return x*x;}
float sat(float a){return clamp(a,0.,1.);}
float go(float a,float b){return smoothstep(a,b,f);}
float at(float a,float b){return sat((f-a)/(b-a));}
float tail(float start,float s){return exp(-max(f-start,0.)/s);}
mat2 rot(float angle){float c=cos(angle),s=sin(angle);return mat2(c,s,-s,c);}
vec2 cis(float a){return vec2(cos(a),sin(a));}
float hash(vec2 p){
 vec3 h=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
 h+=dot(h,h.yzx+33.33);
 return fract((h.x+h.y)*h.z);
}
float grain(vec2 p){
 vec2 a=floor(p),b=fract(p);
 b=b*b*(3.-2.*b);
 return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),
            mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
}
vec3 interference(float d){
 return .53+.47*cos(d+vec3(.3,2.5,4.4));
}
float axisTilt(){
 if(f<48.)return -.08+.17*sin(f*.045)+.13*hit.z*sign(f-24.);
 if(f>=720.)return mix(.41,-.08,go(720.,765.));
 return .54*(1.-go(288.,364.))-.17*sin((f-288.)*.13)*(1.-go(337.,363.));
}
float neck(){
 if(f<48.)return .018+.038*hit.z;
 if(f>=720.)return mix(.008,.02,go(749.,768.));
 return (.26+.12*hit.x)*(1.-go(284.,365.))+.009;
}
float gap(){
 if(f>=288.&&f<390.)return .94*go(288.,365.);
 if(f>=720.)return .87*(1.-go(720.,761.));
 return .10+.14*cos(f*.108);
}
vec2 phaseUV(float k){return cis(2.39996*k+f*.014);}
// Analytic reflection of strip lights in a nearly black studio.
vec3 silver(vec3 v,vec3 n,float tint,float fold){
 vec3 r=reflect(-v,n);
 r.yz=rot(.30+.23*sin(f*.031))*r.yz;
 r.xz=rot(.009*f)*r.xz;
 float y=r.y+.19*r.x;
 float z=dot(r,vec3(.37,.20,-.89));
 float rim=1.-sat(dot(v,n));
 vec3 base=vec3(.071,.073,.11)+.105*interference(14.*rim+r.x+fold);
 base+=.094*vec3(.27,.33,.56)*sin(10.*r.x-3.*z);
 float main=smoothstep(.31,.397,y)*(1.-smoothstep(.48,1.03,y));
 float stripe=exp(-abs(.302-y)*163.)*.57;
 float blue=.212+.81*smoothstep(-.43,.35,z);
 vec3 pearlescent=mix(vec3(.6,.81,1.),vec3(.7,.42,.99),.5+.5*cos(y*8.+f*.014));
 base+=vec3(1.02,1.15,1.22)*(main+stripe);
 base+=pearlescent*.59*exp(-abs(.234-y)*12.)*blue;
 base+=vec3(.36,.37,.57)*pow(max(0.,-r.y),2.);
 base+=ice*exp(-abs(r.y+.58)*73.)*.76;
 base+=mix(pink,acid,tint)*exp(-abs(y+.24+.117*r.z)*19.)*blue;
 base+=.58*exp(-sq(r.x*5.5+z*.5))*smoothstep(.64,.94,z);
 base+=.29*interference(11.*rim+2.*r.z+.008*f)*rim;
 return base+pow(rim,4.)*vec3(.49,.55,.71);
}
