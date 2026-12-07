const base=`#version 300 es
precision highp float;
precision highp sampler2D;
uniform vec3 eye,up,right,focus,offset;
uniform vec2 scale,px;
uniform float clock,omen,shade,turn,season,vanish,splash;
const vec3 light=vec3(-.366,.904,-.222);
vec3 sun(vec3 p){
 vec3 x=normalize(cross(vec3(0,0,1),light));
 return vec3(dot(p,x)/15.,dot(p,cross(x,light))/15.,dot(p,-light)/25.);
}
`
const vs=base+`
layout(location=0)in vec3 pos;
layout(location=1)in vec3 norm;
layout(location=2)in vec3 rgb;
layout(location=3)in float mat;
layout(location=4)in vec2 root;
uniform vec2 cutAxis;
uniform float shadow,reflected;
out vec3 P,N,C,L;
out vec2 coat;
flat out int id;
void main(){
 mat2 R=mat2(cos(turn),-sin(turn),sin(turn),cos(turn));
 P=pos;P.xz=R*P.xz;P+=offset; N=norm; N.xz=R*N.xz;
 id=int(mat);C=rgb;L=pos;coat=root;
 if(id==1||id==2){
   float f=sin(clock*2.3+P.z*2.+P.x*.37)*.046+sin(clock+P.x)*.035;
   P.x+=f*min(P.y,1.);P.z+=f*.34*min(P.y,1.);
 }
 // Move foreground walls and trees as whole objects, never slice across the view.
 if(shadow<.5 && id!=5 && length(root)>.1){
   float hide=smoothstep(.50,.66,dot(normalize(root),cutAxis));
   P.y-=hide*(length(root)>9.?17.:7.);
 }
 vec3 d=P-focus;
 if(reflected>.5)d.y=1.44-P.y-focus.y;
 gl_Position=vec4(shadow>.5?sun(P):vec3(vec2(dot(d,right),dot(d,up))*scale,dot(d,-eye)/30.),1);
}
`
const header=base+`
in vec3 P,N,C,L;
in vec2 coat;
flat in int id;

out vec4 frag;
`
const noiseGL=`
uniform sampler2D noiseTex;
float n(vec2 p){return texture(noiseTex,p/256.).r;}
float bands(float x,float k){return floor(x*k)/k;}
float brush(vec2 p){
 p+=.34*vec2(n(p*2.),n(7.-p*3.));
 return n(p)*.55+n(p*2.71)*.28+n(p*7.9)*.12+n(p*18.)*.05;
}
`
const guardianDissolve=`
float remainingStone(){
 if(vanish<=0. || length(P.xz)>=1.9 || (id!=6 && id!=7 && id!=8 && id!=15))return 2.;
 return brush(P.xy*1.1+P.z*.7)*.5+(P.y-1.)/6.-(vanish*1.25-.1);
}
`
const depthFS=header+noiseGL+guardianDissolve+`
void main(){
 if(id==9 || id==4 || id==14 || (id==6 && P.y<.72) || (id==11 && season*26.-length(P.xz)<1.5) || remainingStone()<0.)discard;
 frag=vec4(1);
}
`
const fs=header+noiseGL+guardianDissolve+`
uniform sampler2D trees,actors,reflections;
uniform vec3 foxRoot;
uniform vec3 paw0,paw1,paw2,paw3;
uniform float foxHeading;
uniform float toeSplash;
uniform float wake;
const float PI=3.14159265,TAU=6.2831853;
float pawShade(vec3 foot){
 vec3 delta=foot-P;
 return exp(-dot(delta.xz,delta.xz)*32.)*(1.-smoothstep(.09,.39,delta.y))*smoothstep(-.06,.0,delta.y);
}
float shadowAt(vec3 p){
 vec3 uv=sun(p)*.5+.5;
 if(max(abs(uv.x-.5),abs(uv.y-.5))>=.49)return 1.;
 float lightSum=0.;
 for(int i=0;i<4;i++){
   vec2 at=uv.xy+(vec2(i%2,i/2)-.5)*.00052;
   lightSum+=float(min(texture(trees,at).r,texture(actors,at).r) > uv.z-.00029);
 }
 return lightSum*.25;
}
vec3 koi(vec3 w,vec2 p,float ang,float rad,float dir,float t){
 vec2 c=rad*vec2(sin(ang),cos(ang)),tg=dir*vec2(cos(ang),-sin(ang)),d=p-c;
 float f=dot(d,tg),s=dot(d,vec2(-tg.y,tg.x));
 s-=.083*sin(t*4.8+f*6.)*(1.-smoothstep(-.6,.25,f));
 float body=1.-smoothstep(.8,1.,length(vec2((f-.08)/.36,s/.115)));
 float tail=(1.-smoothstep(.75,1.,abs(s)/max(.001,(-f-.2)*.3)))*step(-.56,f)*step(f,-.2);
 vec3 col=mix(vec3(1.,.95,.88),vec3(1.,.42,.16),step(.5,brush(vec2(f*4.+ang*3.,s*9.)+7.)));
 float fin=1.-smoothstep(.68,1.,length(vec2((f+.015+abs(s)*.6)/.11,(abs(s)-.107)/.076)));
 float eyeDot=1.-smoothstep(.009,.022,length(vec2(f-.27,abs(s)-.067)));
 col=mix(col,vec3(.14,.23,.29),eyeDot*.88);
 return mix(w,col*(.52+.46*w),max(max(body,tail),fin*.46)*.83);
}
vec3 pool(vec2 p){
 float r=length(p),a=atan(p.y,p.x)+r*.85-clock*.44;
 vec2 q=r*vec2(cos(a),sin(a));
 float f=brush(q*1.37+clock*.136+vec2(73.,.91)),k=brush(q*2.2);
 vec3 w=mix(vec3(.24,.377,.598),vec3(.29,.656,.746),bands(f,8.));
 w+=vec3(.035,.095,.028)*smoothstep(.48,.56,brush(q*vec2(2.47,1.46)+.33*k));
 w+=vec3(.198,.20,.077)*smoothstep(.51,.58,f);
 w+=vec3(.063,.085,.036)*smoothstep(.61,.655,f);
 float line=abs(r-2.441-.08*(k-.5));
 w=mix(w,vec3(.87,.99,.91),1.-smoothstep(.035,.076,line));
 float ring=fract(r*1.33-clock*.7+k*.084);
 w+=vec3(.38,.42,.37)*step(1.-.065,ring)*step(.51,k)*smoothstep(1.74,2.2,r);
 float surge=smoothstep(1.,1.9,omen)*(1.-smoothstep(3.08,4.33,omen));
 w+=vec3(.41,.71,.68)*surge*smoothstep(.72,.9,fract(r*.92-omen*1.27+.16*k));
 w+=.28*smoothstep(.70,.78,k)*smoothstep(.48,.69,f);
 // Two koi circle under the surface; the crown's glow lies on the water.
 w=koi(w,p,clock*.21+.6,1.62,1.,clock);
 w=koi(w,p,-clock*.17+2.9,1.2,-1.,clock+2.);
 w+=vec3(.30,.10,.22)*smoothstep(2.4,3.5,omen)*exp(-r*r*1.1)*(.55+.45*k);
 // The awakening: luminous water and golden rings spreading from the heart of the spring.
 w=mix(w,w*vec3(1.08,1.22,1.18)+vec3(.03,.09,.08),wake);
 w+=vec3(.95,.82,.45)*wake*(1.-wake*.55)*step(.9,fract(r*.55-wake*1.6+k*.07))*smoothstep(.2,.9,r)*.5;
 if(toeSplash>0. && toeSplash<.64){
   float r1=length(p-vec2(-.027,.313)),r2=length(p-vec2(.276,.282));
   float wave=abs(r1-toeSplash*1.65);
   if(toeSplash>.019)wave=min(wave,abs(r2-(toeSplash-.019)*1.62));
   w+=vec3(.28,.36,.34)*(1.-smoothstep(.012,.045,wave))*smoothstep(0.,.032,toeSplash)*(1.-smoothstep(.25,.64,toeSplash));
 }
 // The fox dives in: foam, rings spreading from the entry point, and its spirit light circling under the surface.
 if(splash>0.){
  vec2 e=p-vec2(.213,.452);
  float sd=length(e),fade=exp(-splash*.8);
  w=mix(w,vec3(.92,1.,1.),exp(-dot(e,e)*4.)*exp(-splash*2.2));
  w+=vec3(.75,.95,1.)*(1.-smoothstep(.0,.08,abs(fract(sd*1.05-splash*1.5)-.5)))*exp(-sd*.75)*fade*smoothstep(0.,.12,splash);
  vec2 l=1.25*vec2(sin(splash*.9+.44),cos(splash*.9+.44));
  w+=vec3(.45,1.,.88)*exp(-dot(p-l,p-l)*2.2)*smoothstep(.5,1.4,splash)*.6;
 }
 return w;
}
void main(){
 float r=length(P.xz);
 // The forest turns from autumn to spring as the wave from the spring passes.
 float sp=smoothstep(0.,3.2,season*26.-r+2.4*(n(P.xz*2.3)-.5));
 // The guardian and its crown crumble away from the top down, with a bright edge where they are dissolving.
 float remaining=remainingStone();
 if(remaining<0.)discard;
 float vedge=1.-smoothstep(0.,.075,remaining);
 if(id==6||id==9){
   frag=vec4((id==6?C*vec3(.93,.79,.91)+vec3(.00,.08,.02)*sin(clock*4.+2.*P.x):C)+vec3(.6,1.,.9)*vedge*1.5,id==6?.59:1.);return;
 }
 vec3 norm=dot(N,eye)>0.?N:-N;
 float d=dot(norm,light);
 float direct=shadowAt(P+norm*.015);
 if(id==15){
   float silk=.80+.16*max(0.,d)+.07*pow(1.-abs(dot(norm,eye)),2.);
   frag=vec4(C*silk+vec3(.035,.018,.016)+vec3(.25,.55,.47)*vedge,.505);return;
 }
 if(id==4){
   vec3 water=pool(P.xz)*mix(.69,1.,direct);
   vec2 uv=gl_FragCoord.xy*px;
   vec2 wave=vec2(sin(P.z*14.+clock*2.1)+.55*sin(P.x*7.-clock),
                  sin(P.z*9.+P.x*2.+clock)+.39*sin(P.x*12.+clock*1.8));
   vec4 reflection=texture(reflections,uv+wave*vec2(.0018,.0023));
   float fresnel=.21+.24*pow(1.-eye.y,2.);
   water=mix(water,reflection.rgb*vec3(.72,.87,.91),fresnel*reflection.a);
   frag=vec4(water,.04);return;
 }
 if(id==14){
   float tear=brush(P.xz*4.4+vec2(0.,splash));
   if(C.r>.52 && tear>.65-.12*smoothstep(.25,.8,splash))discard;
   vec2 below=P.xz-eye.xz*(P.y-.72)/max(.2,eye.y);
   vec3 through=pool(below+.17*norm.xz);
   float rim=smoothstep(.92,.99,C.r);
   float reflectance=.16+.51*pow(1.-abs(dot(norm,eye)),2.);
   vec3 surface=mix(through,vec3(.58,.88,.85),reflectance);
   frag=vec4(mix(surface,vec3(.89,.98,.91),rim*.88),.18);return;
 }
 if(id==13){
   float side=.68+.28*max(0.,dot(norm,light));
   frag=vec4(C*side+vec3(.015,.042,.05),.16);return;
 }
 vec2 plane=P.xz-P.y*light.xz/light.y;
 float dap=brush(plane*1.63+vec2(.19*sin(clock*.87),.15*cos(clock*.94)));
 float gap=brush(plane*.38+.054*sin(clock*.64));
 float edge=smoothstep(3.,9.,length(plane+vec2(.4,1.7)));
 float canopy=dap*.58+gap*.42+.074-edge*.165;
 float beam=smoothstep(.435,.482,canopy)*.73+smoothstep(.52,.59,canopy)*.27;
 float scatter=smoothstep(.532,.625,.56*dap+.44*gap)*smoothstep(4.6,6.,r)*(1.-smoothstep(7.7,9.6,r));
 float illum=beam*direct*(1.-shade*.96);
 vec3 baseColor=C;
 float grit=0.;
 vec3 extra=vec3(0);
 if(id==1||id==12){
   // Foliage greens up in spring; fallen leaves sink into the new grass.
   float h=fract(sin(dot(floor(L*.45),vec3(12.9898,78.233,37.719)))*43758.5453);
   vec3 fresh=mix(vec3(.30,.60,.24),vec3(.52,.76,.30),fract(h*7.3))+.12*(brush(L.xz*2.+L.y)-.5);
   baseColor=mix(baseColor,id==12?vec3(.36,.58,.26):fresh,sp);
 }else if(id==2){
   baseColor=mix(baseColor,vec3(.40,.69,.27)+.14*(brush(L.xz*3.)-.5),sp);
 }else if(id==10){
   baseColor=mix(baseColor,vec3(.37,.56,.27),sp);
 }
 // Flowers open one by one as the wave reaches them.
 if(id==11&&sp<.12+.7*n(P.xz*7.+P.y*5.))discard;
 if(id==0||id==8||id==10||id==3){
   vec3 p=L;
   vec2 uv=abs(norm.y)>.65?p.xz:abs(norm.x)>.69?p.zy:p.xy;
   if(id==3)uv*=vec2(2.41,.25);
   float v=brush(uv*vec2(4.3,7.5)),w=brush(uv*1.85+.78*(v-.5));
   grit=(bands(v,7.)-.427)*.203+(bands(w,6.)-.413)*.235;
   if(id!=3){
     float moss=v*.45+w*.55+.053*norm.y+.044*edge+.07*sp;
     baseColor=mix(C,vec3(.49,.56,.24),smoothstep(.618,.643,moss)*.72);
     baseColor=mix(baseColor,vec3(.71,.72,.39),smoothstep(.706,.739,moss)*.61);
     // Sparse branched fissures following the rock face.
     grit-=.21*float(abs(n(uv*1.61+.128*v)-.52)<.014 && w<.44);
     grit+=.24*smoothstep(.69,.778,v);
   }
   // Carved glyphs on the inner ring wake one by one, spreading round from the stairs.
   if(id==0 && norm.y>.7 && r>2.74 && r<3.4){
     float ra=atan(P.x,P.z)-.44,cell=TAU/18.;
     float ci=floor(ra/cell),cf=fract(ra/cell)-.5;
     vec2 gu=vec2(cf*3.,(r-3.05)*4.2);
     // Recessed laurel sprigs, with a central stem and pointed paired leaves.
     float stem=abs(gu.y-.11*sin(gu.x*3.));
     float mark=(1.-smoothstep(.024,.058,stem))*(1.-smoothstep(.67,.78,abs(gu.x)));
     for(int j=0;j<3;j++){
       vec2 v=gu-vec2(float(j)*.37-.52,.11*sin((float(j)*.37-.52)*3.));
       v.y=abs(v.y);
       vec2 leaf=vec2((v.x+v.y*.68-.16)/.26,(v.y-v.x*.72-.07)/.078);
       mark=max(mark,1.-smoothstep(.69,1.,dot(leaf,leaf)));
     }
     float dist=abs(atan(sin(ra),cos(ra)))/PI,lit=smoothstep(dist*.75,dist*.75+.22,wake);
     grit-=.18*mark;
     extra+=vec3(.24,.59,.48)*(mark+(1.-smoothstep(.0,.027,abs(r-3.375)))*.59)*lit*(.78+.22*sin(clock*2.+ci*1.7));
   }
 }else if(id==1||id==2||id==11||id==12){
   grit=(bands(brush(L.xz*6.1+L.y),6.)-.42)*.197;
   d=.31+abs(d)*.61;
 }
 vec3 ambient=mix(mix(vec3(.57,.50,.50),vec3(.34,.33,.40),edge),mix(vec3(.55,.60,.58),vec3(.33,.42,.42),edge),season);
 ambient+=.099*norm.y;
 // Petals keep their own warm light so the pinks and whites stay clean in the shade.
 if(id==11)ambient=mix(ambient,vec3(.90,.82,.86),.8);
 vec3 sunColor=mix(vec3(1.,.76,.44),vec3(.94,.82,.51),season);
 float diffuse=.19+.81*max(0.,bands(d+.06,5.));
 vec3 result=(baseColor+grit)*(ambient+illum*sunColor*diffuse);
 result+=vec3(.012,.046,.086)*(1.-illum*.86);
 result*=1.-.20*shade;
 if(id==5){
   // Fur: soft two-tone light, warm core shadow, sun rim and dry-brush strokes.
   norm=normalize(norm);
   d=dot(norm,light);
   float rim=pow(1.-max(0.,dot(norm,eye)),2.4);
   vec3 local=P-foxRoot;
   float along=dot(local.xz,vec2(sin(foxHeading),cos(foxHeading)));
   float across=dot(local.xz,vec2(cos(foxHeading),-sin(foxHeading)));
   float stroke=brush(vec2(along*6.5,(local.y+.29*along)*35.)+across*2.3);
   float key=smoothstep(-.48,.76,d);
   result=C*mix(vec3(.62,.65,.72),vec3(.97,.94,.87),key)*(.945+.095*stroke);
   if(coat.x>.5){
     // Ring coordinates travel with the coat. Circular noise is seamless even
     // where the tail rolls over; narrower strokes fade below one screen pixel.
     float u=coat.x-1.,a=coat.y*TAU;
     vec2 ring=vec2(sin(a),cos(a));
     vec2 flow=ring*(19.+1.2*sin(u*8.))+vec2(4.*u,6.*u)+.89*vec2(sin(3.*a+7.*u),cos(5.*a-5.*u));
     float broad=n(flow*.45+u*2.0), grain=n(flow*2.8+u*8.0);
     float strands=(grain-.50)*(1.-smoothstep(.12,.74,length(fwidth(flow))));
     result+=C*((broad-.51)*.078+strands*.10);
   }
   result+=C*vec3(.085,.075,.045)*direct*beam;
   result+=C*vec3(1.,.90,.68)*rim*.105*(.35+.65*beam);
   result=mix(result,result*vec3(.50,.56,.68),shade);
 }
 if(id==8)result+=C*vec3(.10,.207,.25)+vec3(.013,.054,.07)*(1.-norm.y);
 if(id==7)result+=.154*C;
 if(id==1 || id==2 || id==0 || id==11)result+=scatter*vec3(.54,.50,.20)*(id==0?.57:1.07)*(.54+.46*max(0.,norm.y))*(1.-shade*.64);
 if(id==2)result+=vec3(.32,.35,.038)*P.y*2.45;
 if(id==1||id==12)result+=vec3(.023,.036,.005);
 result+=extra+vec3(.55,1.,.85)*vedge*1.6;
 if(id==11)result+=vec3(1.,.86,.92)*(sp*(1.-sp)*1.4+.05);
 if(id==0||id==1||id==2||id==10||id==12)result+=vec3(.50,.72,.26)*sp*(1.-sp)*1.5;
 // Warm light from the awakened spring, and distance haze that separates the forest layers.
 result+=vec3(.17,.15,.07)*wake*exp(-r*r*.045)*(.5+.5*norm.y);
 result=mix(result,vec3(.60,.73,.66),smoothstep(7.5,20.,r)*.4*(1.-.45*shade));
 float fl=distance(P,vec3(-2.54,1.73,1.56));
 fl=min(fl,distance(P,vec3(2.54,1.73,-1.56)));
 result+=vec3(.53,.188,.03)*exp(-fl*fl*2.)*(1.-shade)*(.94+.065*sin(clock*16.));
 if(id==0 && norm.y>.47 && distance(P.xz,foxRoot.xz)<2.1){
   result*=1.-.25*max(max(pawShade(paw0),pawShade(paw1)),max(pawShade(paw2),pawShade(paw3)));
 }
 frag=vec4(result,id==5?.31:id==11?.2:(id==1||id==2||id==12)?.13:0.);
}
`
const quadVS=base+`
out vec2 uv;void main(){
 uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 gl_Position=vec4(2.*uv-1.,0,1);
}
`
const finish=base+noiseGL+`
in vec2 uv;
out vec4 frag;
uniform sampler2D raw,zbuf;
float z(vec2 p){return texture(zbuf,p).r*60.;}
void main(){
 float size=max(1.,1./px.y/730.);
 vec2 v=uv+px*size*vec2(n(gl_FragCoord.xy*.234)-.5,n(gl_FragCoord.yx*.27)-.5)*1.05;
 vec4 c=texture(raw,v);
 float mid=z(v),line=0.,ao=0.,grain=n(gl_FragCoord.xy*.62);
 vec2 stepUV=px*size*(.72+.64*grain);
 float threshold=px.y*size*2./scale.y;
 for(int i=0;i<4;i++){
   vec2 h=normalize(i==0?vec2(0,1):vec2(1,i-2))*stepUV;
   float x=z(v+h),y=z(v-h);
   float jump=abs(2.*mid-x-y)/threshold;
   line=max(line,smoothstep(2.05,5.3,jump));
   for(int j=0;j<2;j++){
     vec2 ofs=h*(j==0?3.51:8.76);
     float a=mid-z(v+ofs),b=mid-z(v-ofs);
     ao+=clamp((a+b)*6.,0.,1.)*(1.-smoothstep(.22,.78,max(a,b)));
   }
 }
 vec3 col=c.rgb*(1.-(c.a>.10?.032:.06)*ao);
 float ink=c.a>.5?.05:c.a>.22?.29:c.a>.085?.153:.637;
 col=mix(col,vec3(.084,.092,.116),line*ink*(.82+.21*grain));
 vec3 halo=vec3(0);
 for(int i=0;i<18;i++){
   float a=float(i)*2.4+4.*grain;
   vec4 l=texture(raw,v+vec2(cos(a),sin(a))*px*size*(2.+float(i)*1.45));
   halo+=l.rgb*max(0.,l.a-.38)*.073;
 }
 col+=halo;
 col+=vec3(.054,.05,.038)*smoothstep(.61,.91,col.r);
 col*=1.-.23*smoothstep(.38,.74,length(uv-.5));
 col+=.016*(grain-.5)+.016*(n(gl_FragCoord.xy*.155)-.5);
 frag=vec4(col,1);
}
`
const reflectionFS=header+noiseGL+guardianDissolve+`
void main(){
 if(P.y<.721 || remainingStone()<0. || id==13 || id==14)discard;
 vec3 tint=C*(.79+.17*abs(normalize(N).y));
 frag=vec4(tint,1.);
}
`
