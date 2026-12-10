import * as T from 'three';
import {seaGL} from './course.js';
import {clock,noiseGL} from './material.js';
import {opticalUniforms} from './optics.js';
import {sunlight,shadowGL} from './sun.js';

const skyPaint=`
void main(){
  vec3 ray=normalize(direction);float h=max(.0,ray.y);
  vec3 sun=normalize(vec3(.64,.68,.32));float glare=max(dot(sun,ray),0.);
  vec3 col=mix(vec3(.99,.921,.774),vec3(.512,.773,.895),smoothstep(-.04,.35,h));
  col=mix(col,vec3(.32,.63,.836),smoothstep(.24,.92,h));
  vec2 high=ray.xz/(h+.20);
  float wisps=fb(vec2(high.x*2.+high.y*.9,high.y*12.-high.x*1.8)+.66*fb(high*2.4));
  col=mix(col,vec3(.99,.972,.927),smoothstep(.51,.74,wisps)*.54*smoothstep(.1,.55,h));
  vec2 p=ray.xz/(h+.15)*1.15+vec2(.007*uTime,0.);
  // Two sunlit cloud banks with broken lower shelves and small scalloped tops.
  for(int k=0;k<2;k++){
    vec2 uv=p*(1.+float(k)*.74)+float(k)*17.;
    float warp=fb(uv*2.45);
    float density=fb(uv*vec2(1.53,2.64)+vec2(warp,-warp)*.81);
    density+=.16*noise2(uv*8.6)+.057*noise2(uv*18.);
    float threshold=.42+h*(.82+.27*float(k));
    float shape=smoothstep(threshold,threshold+.040,density)*smoothstep(-.025,.09,h);
    float crown=smoothstep(threshold+.012,threshold+.14,density+.05*warp);
    vec3 clouds=mix(vec3(.814,.813,.822),vec3(1.,.979,.91),crown);
    col=mix(col,clouds,shape*(k==0?.92:.74));
  }
  col+=vec3(.25,.163,.071)*pow(glare,12.)+vec3(.7,.52,.25)*pow(glare,260.);
  gl_FragColor=vec4(col,1.);
}`;

const waterPaint=`
uniform sampler2D reflection,transmission,bottomDepth;
uniform vec2 resolution,clipRange;
uniform mat4 mirrorVP;
uniform float mirrorLevel;
float eyeDepth(vec2 uv){
  float d=texture2D(bottomDepth,uv).r;
  return clipRange.x*clipRange.y/(clipRange.y-d*(clipRange.y-clipRange.x));
}
float thread(vec2 p){
  vec2 q=p+vec2(.54*sin(1.58*p.y),.39*sin(1.73*p.x));
  return sin(q.x*3.16+q.y*.61)+sin(q.y*3.9-q.x*.76)+.44*sin(4.5*q.x+2.2*q.y);
}
void main(){
  vec2 p=W.xz;float t=uTime;
  vec2 slope=vec2(heightAt(p+vec2(.07,0),t)-heightAt(p-vec2(.07,0),t),
                   heightAt(p+vec2(0,.07),t)-heightAt(p-vec2(0,.07),t))/.14;
  vec2 wind=p*vec2(.86,1.68)+vec2(-t*.65,t*.18);
  float close=1.-smoothstep(29.,100.,D);
  float chop=fb(wind*.96);
  vec2 eddy=wind+vec2(1.86*fb(wind*.51),1.4*fb(wind*.39+16.));
  float mask=fb(eddy*vec2(.48,.78));
  vec2 riffle=vec2(noise2(eddy*vec2(2.9,1.13))-noise2(eddy*vec2(1.35,3.5)+12.),
                    noise2(eddy*vec2(.83,4.3))+noise2(eddy*vec2(2.31,1.44)-8.)-1.);
  vec3 n=normalize(vec3(-slope.x+riffle.x*.16*close,1.,-slope.y+riffle.y*.21*close));
  vec3 eye=normalize(cameraPosition-W);
  float facing=clamp(dot(n,eye),0.,1.);
  float shadow=solidShadow(W+vec3(0.,.065,0.));
  float slot=shadeWater(p)*smoothstep(67.,84.,p.x)*.57;
  float sun=1.-max(shadow,slot);
  float crest=smoothstep(-1.15,1.51,W.y)*.54+.46*smoothstep(-.11,.42,-slope.x+.63*slope.y);
  vec3 body=mix(vec3(.038,.249,.481),vec3(.095,.653,.857),crest);
  vec3 blue=mix(vec3(.026,.063,.147),vec3(.045,.205,.345),crest);
  body=mix(blue,body,sun);
  vec2 uv=gl_FragCoord.xy/resolution;
  vec2 screenN=(mat3(viewMatrix)*vec3(n.x,0.,n.z)).xy;
  float undistorted=max(0.,eyeDepth(uv)-D);
  vec2 bend=screenN*(.006+.027*smoothstep(.05,7.,undistorted))*close;
  vec2 lookup=clamp(uv+bend,.002,.998);
  float depth=eyeDepth(lookup)-D;
  if(depth<0.){lookup=uv;depth=undistorted;}
  float thickness=clamp(depth,.0,72.);
  float vertical=thickness*max(.10,eye.y);
  float shelf=1.-smoothstep(.28,3.0,vertical);
  body=mix(body,mix(vec3(.071,.36,.48),vec3(.19,.72,.80),sun),shelf*.80);
  vec3 bed=texture2D(transmission,lookup).rgb;
  // Different attenuation lengths leave red stone visible in a handspan of water.
  vec3 transmissivity=exp(-thickness*vec3(.35,.205,.136));
  vec3 c=mix(body,bed,transmissivity*(.89-.18*(1.-facing)));
  vec4 reflectedPos=mirrorVP*vec4(W.x,mirrorLevel,W.z,1.);
  vec2 mirrorUV=reflectedPos.xy/reflectedPos.w*.5+.5;
  vec2 ripple=screenN*(.026+.028*facing)*close+riffle*vec2(.0056,.0082)*close;
  vec4 reflectionColor=texture2D(reflection,clamp(mirrorUV+ripple,.002,.998));
  float valid=smoothstep(.0,.034,min(min(mirrorUV.x,mirrorUV.y),min(1.-mirrorUV.x,1.-mirrorUV.y)));
  float fres=.045+.44*pow(1.-facing,3.2);
  float figure=(1.-reflectionColor.a)*.67*(.52+.48*smoothstep(.23,.70,chop));
  vec3 echo=reflectionColor.rgb*mix(vec3(.48,.68,.87),vec3(.79,.88,.99),fres);
  echo=mix(echo,echo*vec3(.36,.56,.73),1.-reflectionColor.a);
  c=mix(c,echo,max(fres,figure)*valid);
  vec3 hvec=normalize(eye+keyDir);float cosine=max(0.,dot(n,hvec));
  float flake=fb(wind*vec2(.77,2.6));
  float ribbon=smoothstep(.50,.77,chop)*smoothstep(.27,.82,crest);
  c+=vec3(.078,.136,.16)*ribbon*(.3+.7*sun);
  float shards=smoothstep(.50,.73,fb(wind*vec2(2.35,4.46)+chop*2.1));
  c+=vec3(1.,.87,.63)*pow(cosine,208.)*(.045+.70*shards)*sun;
  c+=vec3(.50,.76,.94)*pow(cosine,17.)*.068*sun;
  vec2 drift=p*vec2(.69,1.08)+vec2(-t*.27,t*.21);
  float cells=abs(thread(drift*1.9+.48*vec2(chop,flake)));
  float lace=1.-smoothstep(.085,.39,cells);
  float shore=1.-smoothstep(.08,1.52,vertical);
  float wash=smoothstep(.37,.68,fb(drift*1.64)+.13*W.y);
  float cap=smoothstep(.72,.96,crest)*smoothstep(.58,.77,flake)*.41;
  float aerated=fb(drift*3.7+vec2(-t*.33,t*.2));
  float foam=clamp(shore*(.22+.92*lace+.53*smoothstep(.44,.66,aerated))*(.43+.84*wash)+cap*lace,.0,.96);
  c=mix(c,mix(vec3(.46,.68,.79),vec3(.96,.984,.96),sun),foam);
  // Pigmented wind strokes separate the bright faces from the deep backs of swells.
  vec2 strokes=p*vec2(.81,2.02)+vec2(-t*.22,t*.19)+vec2(mask,chop)*1.34;
  float brush=noise2(strokes*vec2(.65,2.9))*.69+.31*noise2(strokes*2.8);
  c+=vec3(.05,.12,.155)*(smoothstep(.59,.78,brush)-.21)*(.48+.52*crest)*close*(.45+.55*sun);
  float rays=0.;
  for(int i=0;i<4;i++)rays+=sunSeen(mix(cameraPosition,W,(float(i)+.5)*.25));
  c=mix(c,vec3(.74,.88,.98),rays*.25*(1.-exp(-.012*max(D-18.,0.)))*.32);
  c=mix(c,vec3(.71,.872,.946),1.-exp(-.0094*max(0.,D-14.)));
  gl_FragColor=vec4(c,1.);
}`;

export function ocean(scene){
  const sky=new T.Mesh(new T.SphereGeometry(430,48,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{uTime:clock},
    vertexShader:`varying vec3 direction;void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:'varying vec3 direction;uniform float uTime;'+noiseGL+skyPaint}));
  sky.renderOrder=-10;scene.add(sky);
  const grid=new T.PlaneGeometry(310,230,420,290);grid.rotateX(-Math.PI/2);
  const surface=new T.Mesh(grid,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{uTime:clock,...sunlight,...opticalUniforms},
    vertexShader:'varying vec3 W;varying float D;uniform float uTime;'+seaGL+`
      void main(){W=(modelMatrix*vec4(position,1.)).xyz;W.y=heightAt(W.xz,uTime);
      vec4 v=viewMatrix*vec4(W,1.);D=-v.z;gl_Position=projectionMatrix*v;}`,
    fragmentShader:'varying vec3 W;varying float D;uniform float uTime;'+seaGL+noiseGL+shadowGL+waterPaint}));
  surface.position.x=51;scene.add(surface);return {sky,surface};
}
