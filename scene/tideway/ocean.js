import * as T from 'three';
import {seaGL} from './course.js';
import {clock,noiseGL} from './material.js';
import {sunlight,shadowGL} from './sun.js';

export function ocean(scene){
  const sky=new T.Mesh(new T.SphereGeometry(400,48,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{uTime:clock},
    vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 ray;uniform float uTime;`+noiseGL+`
    void main(){vec3 d=normalize(ray);float h=max(0.,d.y);
    vec3 c=mix(vec3(1.,.906,.72),vec3(.337,.73,.835),smoothstep(-.02,.42,h));
    c=mix(c,vec3(.28,.61,.78),smoothstep(.34,.9,h));
    vec3 sun=normalize(vec3(.79,.36,-.42));float gleam=max(dot(d,sun),0.);
    c+=vec3(.32,.20,.09)*pow(gleam,17.);
    vec2 p=d.xz/(h+.11)*1.05+vec2(uTime*.005,0.);
    vec2 puff=p*vec2(1.8,2.8)+vec2(.17*fb(p*5.),.21*noise2(p*4.));
    float mass=fb(puff)+.13*noise2(puff*4.5)+.055*noise2(puff*9.2);
    float cum=smoothstep(.49,.535,mass-.56*h)*smoothstep(-.02,.075,h);
    vec3 cloud=mix(vec3(.83,.84,.81),vec3(1.,.974,.868),smoothstep(.48,.70,mass));
    c=mix(c,cloud,.94*cum);
    float silk=fb(vec2(p.x*.73+p.y*.48,p.y*9.3));
    c=mix(c,vec3(.96,.953,.849),.47*smoothstep(.58,.76,silk)*smoothstep(.13,.46,h));
    c+=vec3(1.,.86,.51)*smoothstep(.9987,.9993,gleam)*.7;
    gl_FragColor=vec4(c,1.);}`}));
  sky.renderOrder=-10;scene.add(sky);
  const geo=new T.PlaneGeometry(310,230,365,238);geo.rotateX(-Math.PI/2);
  const water=new T.Mesh(geo,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{uTime:clock,...sunlight},
    vertexShader:`varying vec3 W;varying float D;uniform float uTime;`+seaGL+`
    void main(){vec3 p=(modelMatrix*vec4(position,1.)).xyz;p.y=heightAt(p.xz,uTime);W=p;
    vec4 v=viewMatrix*vec4(p,1.);D=-v.z;gl_Position=projectionMatrix*v;}`,
    fragmentShader:`varying vec3 W;varying float D;uniform float uTime;`+seaGL+noiseGL+shadowGL+`
    float crestlines(vec2 p){
      vec2 a=p+vec2(.77*sin(p.y*1.24+uTime*.21),.47*sin(p.x*1.32-uTime*.28));
      float t=sin(a.x*2.73+a.y*.64)+sin(a.y*3.24+a.x*.55)+.48*sin(a.x*4.9-a.y*3.6);
      return 1.-smoothstep(.022,.15,abs(t));
    }
    void main(){vec2 p=W.xz;float t=uTime;
    float dx=(heightAt(p+vec2(.08,0),t)-heightAt(p-vec2(.08,0),t))/.16;
    float dz=(heightAt(p+vec2(0,.08),t)-heightAt(p-vec2(0,.08),t))/.16;
    vec3 eye=normalize(cameraPosition-W);
    float detail=1.-smoothstep(18.,56.,D);
    vec2 rip=p+vec2(t*.34,-t*.12);
    float tiny=sin(rip.x*4.15+rip.y*3.55+2.*sin(rip.y*1.4))*.026+sin(rip.x*6.7-rip.y*4.1)*.014;
    vec3 n=normalize(vec3(-dx+tiny*detail,1.,-dz+tiny*.7*detail));
    float angle=clamp(dot(n,eye),0.,1.);
    float fres=pow(1.-angle,2.5);
    float sand=fb(p*.13+22.);
    float shallow=exp(-pow((p.x-74.)/12.,2.)-pow((p.y+.7)/5.1,2.));
    float ridge=smoothstep(-1.3,1.7,W.y)*.56+smoothstep(-.16,.31,-dx+dz*.28)*.44;
    vec3 deep=mix(vec3(.012,.48,.383),vec3(.02,.846,.570),ridge);
    float castShade=solidShadow(W+vec3(0,.08,0));
    float pools=max(shadeWater(p)*.94,castShade*.99);
    vec3 dark=mix(vec3(.009,.175,.192),vec3(.018,.329,.293),ridge);
    vec3 c=mix(deep,dark,pools*.99);
    c=mix(c,vec3(.24,.78,.584),shallow*(.32+.36*sand)*(1.-pools));
    vec2 refr=p+vec2(dx,dz)*1.4+vec2(t*.065,0.);
    vec2 shoal=refr*1.38;vec2 cell=floor(shoal),local=fract(shoal)-.5;
    float pebble=1.-smoothstep(.23,.46,length(local*vec2(.93,1.3)+.16*vec2(hash(cell)-.5,hash(cell+83.)-.5)));
    vec3 gravel=mix(vec3(.40,.42,.28),vec3(.78,.44,.26),hash(cell+3.));
    c=mix(c,gravel,.72*smoothstep(.38,.85,shallow)*pebble*(1.-fres));
    c+=vec3(.065,.12,.067)*crestlines(refr*.63)*(.12+shallow*.86+.18*pow(angle,2.))*detail;
    float reflected=fb(vec2((p.x+p.y*.6)*.29,p.y*1.32)+vec2(dx*1.6,t*.09));
    vec3 sky=mix(vec3(.27,.84,.687),vec3(.62,.904,.749),reflected);
    c=mix(c,sky,fres*(.31+.48*ridge)*(1.-pools*.68));
    float curling=smoothstep(.68,.89,ridge)*smoothstep(.56,.77,fb(p*vec2(.38,1.04)+vec2(-t*.32,0.)));
    float str=sin((p.x*.23+p.y*.85+dx*1.9+dz)*13.+2.*sin(p.x*.83-t*.44));
    c=mix(c,vec3(.73,.971,.819),curling*smoothstep(.67,.99,str)*.75);
    float scatter=fb(refr*vec2(.49,2.83)+vec2(-t*.21,0.));
    float stroke=smoothstep(.63,.75,scatter)*smoothstep(.44,.81,ridge);
    c+=vec3(.12,.20,.13)*stroke*(1.-pools*.72);
    float shelfEdge=smoothstep(.39,.79,shallow)*(.3+.7*smoothstep(-1.,.0,-W.y));
    float breaking=crestlines(refr*1.18)*smoothstep(.48,.66,fb(refr*1.4+vec2(.22*t,0.)));
    c=mix(c,vec3(.85,.963,.82),shelfEdge*breaking*.72);
    float light=pow(max(dot(reflect(-normalize(vec3(.70,.45,-.30)),n),eye),0.),95.);
    c+=vec3(.84,.61,.28)*light*(.055+.40*smoothstep(.59,.76,scatter))*(1.-pools);
    c=mix(c,vec3(.58,.886,.736),1.-exp(-.011*D));
    gl_FragColor=vec4(c,1.);}`}));
  water.position.x=51;scene.add(water);
  return cam=>sky.position.copy(cam.position);
}
