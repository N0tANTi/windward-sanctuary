#version 300 es
precision highp float;
precision highp int;
layout(location=0) in vec3 anchor;
layout(location=1) in vec3 face;
layout(location=2) in vec2 seed;
uniform float beat;
uniform int pass;
uniform vec2 grid;
uniform vec2 aspectImage;
uniform sampler2D photo;
out vec2 uv;
out vec2 localCell;
out vec3 silver;
out float printed;
out float coverage;
out float emission;
out vec3 original;
const float PI=3.14159265;
const float TAU=6.28318531;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float on(float a,float b){return smoothstep(a,b,beat);}
float windowAt(float a,float b,float c,float d){return on(a,b)*(1.-on(c,d));}
vec3 crystal(vec3 p){
  float phase=beat*TAU/64.;
  p.xy=rot(.32+.29*sin(phase)+.52*windowAt(1.,7.,54.,63.))*p.xy;
  p.yz=rot(-.21+.38*sin(phase+.1))*p.yz;
  p.xz=rot(.16+.28*sin(phase-.62)+1.25*windowAt(2.,9.,52.,63.))*p.xz;
  return p;
}
vec3 camera(vec3 p){
  float phase=beat*TAU/64.;
  float bank=windowAt(17.2,22.3,24.,28.)-.83*windowAt(37.,40.5,42.,46.);
  p.xz=rot(.36*bank-1.08*windowAt(38.,45.,51.,58.))*p.xz;
  p.xy=rot(.16*bank+.050*sin(phase)*sin(phase*2.))*p.xy;
  return p;
}
vec3 iceLight(vec3 n,vec3 p){
  n=normalize(n); if(n.z<0.)n=-n;
  vec3 r=reflect(normalize(p*.17-vec3(0.,0.,1.)),n);
  float stripe=pow(.5+.5*cos(12.*r.x+3.*r.y+.42*sin(beat*TAU/64.)),4.);
  float strip2=exp(-8.*abs(r.y+.25*r.x-.31));
  float edge=pow(1.-abs(n.z),2.);
  vec3 c=mix(vec3(.13,.20,.31),vec3(.60,.76,.84),.48+.39*r.y);
  c+=stripe*vec3(.56,.55,.49)+strip2*vec3(.47,.35,.21)+edge*vec3(.25,.41,.54);
  return c;
}
void main(){
  vec3 flake=crystal(anchor)*(.84+.10*cos(beat*TAU/64.));
  flake.xy+=vec2(.21,.12);
  vec3 normal=crystal(face);
  original=anchor;
  vec3 p=flake;
  printed=0.;coverage=1.;emission=0.;uv=vec2(0);localCell=vec2(0);
  vec2 corner=vec2(0);
  vec2 cellSize=vec2(0);
  float amount=0.;
  if(pass==3){
    float q=float(gl_VertexID/2)/320.,side=float(gl_VertexID%2)*2.-1.;
    float phase=beat*TAU/64.;
    float angle=TAU*(q*1.18+.20*sin(phase)-.063)+.20*sin(TAU*q+phase);
    float radius=.67+.46*q;
    vec3 curl=vec3(cos(angle)*radius+.14,(q-.5)*.79+.22*sin(angle)+.05,sin(angle)*radius);
    curl.xy=rot(.38+.19*sin(phase))*curl.xy;
    float flight=windowAt(3.,9.,52.,60.);
    float winding=q*7.9+beat*.245+1.77;
    vec3 thread=vec3((q-.5)*4.8,sin(winding)*.91+.35*sin((q-.5)*5.+beat*.22),cos(winding)*1.18);
    thread.xy=rot(.40+.40*sin(beat*.18))*thread.xy;
    vec3 center=mix(curl,thread,flight);
    float framed=windowAt(9.,13.,17.1,21.4)+windowAt(40.3,45.,50.7,54.1);
    vec3 baseline=vec3((q-.5)*(aspectImage.x+.22),-.50*aspectImage.y-.083+.022*sin(q*TAU),.04);
    if(beat>39.)baseline.xz=rot(1.08)*baseline.xz;
    center=mix(center,baseline,framed);
    float penumbra=windowAt(23.,28.,35.4,39.8);
    center=mix(center,vec3(-1.60+.18*sin(q*TAU),1.60-3.20*q,.06),penumbra);
    center=camera(center);
    float twist=q*10.9+phase*2.;
    float taper=pow(max(0.,sin(PI*q)),.54);
    float width=mix(.028,.0031,framed);
    center.xy+=side*taper*width*vec2(.46*sin(twist),.19+.81*cos(twist));
    center.z+=side*width*sin(twist);
    silver=mix(vec3(.46,.032,.082),vec3(.95,.18,.16),.47+.44*cos(twist));
    silver+=vec3(.46,.31,.17)*pow(.5+.5*cos(twist*.94-.6),14.)+vec3(.15,.065,.054)*max(side,0.);
    float accent=beat<21.?14.:beat<39.?30.:beat<55.?46.:60.;
    float lit=beat-accent;
    if(lit>=0.&&lit<1.8)silver+=vec3(.94,.76,.54)*exp(-24.*abs(q-lit*.74));
    float w=1.-center.z/4.;
    gl_Position=vec4(center.x/1.52,center.y/1.14,-center.z*.17,w);
    return;
  }else if(pass!=0){
    int id=gl_InstanceID;
    vec2 index=vec2(float(id%int(grid.x)),floor(float(id)/grid.x));
    vec2 texPos=(index+.5)/grid;
    const vec2 corners[6]=vec2[6](vec2(-1,-1),vec2(1,-1),vec2(-1,1),vec2(-1,1),vec2(1,-1),vec2(1,1));
    corner=corners[gl_VertexID];localCell=corner;uv=texPos;
    float a=seed.x, d=seed.y;
    float delayed=.82*a+.52*length(anchor.xy);
    float release=smoothstep(3.1+delayed,8.9+delayed,beat)*(1.-smoothstep(53.1+delayed,60.2+delayed,beat));
    // A folded fan of six streaming ribbons. Each winds through the lens at a different depth.
    float strand=floor(texPos.y*6.);
    float across=fract(texPos.y*6.);
    float s=texPos.x+.006*(d-.5);
    float twist=beat*.245+s*5.1+strand*.88;
    float sweep=windowAt(18.,22.,24.,28.)+windowAt(37.,40.,42.,45.);
    float spread=.57+.62*sweep;
    vec3 ribbon=vec3((s-.5)*(4.35+1.35*sweep),
      sin(twist)*spread,cos(twist)*(.72+1.37*sweep));
    ribbon.y+=.47*sin(ribbon.x*1.38+beat*.22)+(across-.5)*.34+.015*(a-.5);
    ribbon.xy=rot(.40+.40*sin(beat*.18))*ribbon.xy;
    ribbon.yz=rot(.18*sin(beat*.40))*ribbon.yz;
    p=mix(flake,ribbon,release);
    float first=smoothstep(8.8+delayed,12.4+delayed,beat)*(1.-smoothstep(17.3+delayed,21.3+delayed,beat));
    float shade=smoothstep(23.+delayed,28.0+delayed,beat)*(1.-smoothstep(35.7+delayed,40.0+delayed,beat));
    float last=smoothstep(40.1+delayed,44.4+delayed,beat)*(1.-smoothstep(51.+delayed,55.8+delayed,beat));
    vec2 pos=(texPos-.5)*vec2(1.,-1.)*aspectImage;
    // Rays meeting the lens at the same UV can sit at wildly different depths.
    float z=(d-.5)*.38+.50*sin(3.8*texPos.x+5.9*texPos.y)+.14*sin(texPos.y*9.);
    vec3 firstPrint=vec3(pos*(1.-z/4.),z);
    firstPrint.xz=rot(.15*(1.-on(10.,13.))+.003*sin((beat-14.)*.53)+1.32*on(17.2,21.6))*firstPrint.xz;
    vec3 lastPrint=vec3(pos*(1.-z/4.),z);
    lastPrint.xz=rot(1.08+.002*sin(beat*.76)+1.02*on(50.8,54.7))*lastPrint.xz;
    p=mix(p,firstPrint,first);p=mix(p,lastPrint,last);
    const float ground=-.48;
    vec2 lamp=vec2(-1.83,.22);
    float high=.45+.76*a+.38*d;
    vec3 caster=vec3(pos*(1.-ground/4.)+lamp*(high-ground),high);
    p=mix(p,caster,shade);
    if(pass==2){
      float lightPan=(1.-on(28.,30.3))-on(34.7,38.);
      vec2 direction=lamp+vec2(lightPan*.62,lightPan*.23);
      p=vec3(p.xy-direction*(p.z-ground),ground);
    }
    amount=max(first,last);
    printed=pow(amount,2.7);
    float shine=.5+.5*cos(6.*twist+2.*beat);
    float redGrain=step(.61,across)*step(1.5,strand)*step(strand,2.5);
    normal=mix(normal,normalize(vec3(sin(twist*1.71+d*4.),cos(twist+a*7.),.4+d)),release);
    silver=mix(iceLight(camera(normal),p),vec3(.91,.30,.16),redGrain*release*(1.-amount));
    emission=.12*pow(shine,11.)*(1.-amount)*release;
    p=camera(p);
    float perspective=1.-p.z/4.;
    vec2 micro=vec2(.0033+.005*a,.0018+.0035*d)*(1.+.74*sweep);
    cellSize=mix(micro,aspectImage/grid*.506*perspective,amount);
    if(pass==2){
      float lum=dot(textureLod(photo,texPos,1.).rgb,vec3(.2126,.7152,.0722));
      cellSize=aspectImage/grid*.71*perspective*sqrt(clamp(1.-lum,.013,1.));
      coverage=shade*.95;
      corner=rot(.48)*corner;
    }else{
      coverage=smoothstep(.03,.21,release);
      vec2 dir=vec2(cos(twist+.45),sin(twist+.45));
      vec2 foil=rot(atan(dir.y,dir.x))*(corner*cellSize);
      p.xy+=mix(foil,corner*cellSize,amount);
      uv+=vec2(corner.x,-corner.y)*.5/grid*amount;
    }
    if(pass==2)p.xy+=corner*cellSize;
  }else{
    p=camera(p);silver=iceLight(camera(normal),p);
    float glint=beat<12.?beat-3.65:beat-59.65;
    if(glint>=0.&&glint<1.6)silver+=vec3(.62,.61,.50)*exp(-14.*abs(anchor.x+.29*anchor.y+1.-glint*1.68));
    coverage=1.-smoothstep(3.0+length(anchor.xy)*1.4,8.1+length(anchor.xy),beat)
      +smoothstep(54.1+length(anchor.xy)*1.4,60.1+length(anchor.xy),beat);
  }
  float w=1.-p.z/4.;
  gl_Position=vec4(p.x/1.52,p.y/1.14,-p.z*.17,w);
}
