out vec4 outColor;
float line(float d,float w){return clamp(.5+(w-abs(d))/max(.3,fwidth(d)),0.,1.);}
float star(vec2 p,float w){
 vec2 q=sqrt(abs(p/w));
 return 1.-smoothstep(.82,.86,q.x+q.y+2.*q.x*q.y);
}
vec3 field(vec2 p){
 float r=length(p),theta=atan(p.y,p.x),d;
 vec3 c=bone;
 if(f<12.||f>=588.){
   float n=hash(floor(p*vec2(.74,1.1))+floor(f*.88)*17.);
   float scratch=hash(vec2(floor(p.y),floor(f*.67)));
   float env=f>=588.?pow(at(587.,600.),3.):1.;
   float v=n*env;
   if(f<12.)v=mix(v,v*v,.54);
   else v=max(v,step(.998,n)*.74);
   if(scratch>.992)v=min(.91,env);
   return vec3(v)+mix(cobalt,verm,step(.45,scratch))*.13*n*env;
 }
 if(f<36.){
   float t=f-12.;
   float sz=1.+1.9*decay(t,2.1);
   vec2 q=p/sz;
   q.y+=120.*sign(q.x)*decay(t,3.);
   if(f>=24.)q.y+=sign(q.x)*84.*decay(f-24.,2.6);
   c=mix(bone,cobalt,letter(q+vec2(32.*exp(-.08*t),-2)).r);
   c=mix(c,verm,letter(q-vec2(39.*exp(-.08*t),2)).r);
   c=mix(c,ink,letter(q).r);
   float y=(f-23.)*52.;
   if(abs(p.y-y)<3.)c=verm;
   return c+(hash(floor(p*1.3)+f)-.58)*(.54*decay(t,7.)+.07);
 }
 if(f<60.)return f<48.?ink:bone;
 if(f<144.){
   vec2 q=(p-arcCenter())/arcScale();
   float R=length(q),t=atan(q.y,q.x);
   float radius=253.+19.*sin(t*2.+f*.06);
   c=mix(bone,ink,line(R-radius-33.,.53)*.7*go(66.,82.));
   float seedRadius=8.+15.*beat(60.,12.)+15.*level.x;
   c=mix(c,verm,1.-smoothstep(seedRadius,seedRadius+1.,R));
   // A vermilion tangent grows into the next field of colour.
   float wave=249.+16.*sin(3.*t-.075*f);
   float head=2.1-(f-93.)*.156;
   float len=mod(t-head+TAU*4.,TAU);
   float trace=(1.-smoothstep(.9,1.,len/4.65))*go(86.,94.);
   trace=max(trace,go(106.,115.));
   c=mix(c,cobalt,.83*line(R-wave-21.,1.5)*trace);
   c=mix(c,verm,line(R-wave,1.+5.*go(92.,121.)+13.*at(132.,144.))*trace);
   if(f>=133.){
     float wipe=(R-wave)-(at(133.,144.)*245.-79.);
     if(wipe<4.*noise(vec2(floor(q.y/5.),f)))c=verm;
   }
   return c;
 }
 if(f<216.){
   bool a=f<192.;
   c=a?verm:bone;
   vec3 fg=a?bone:cobalt;
   float t=f-144.;
   float phase=.55*sin(t*.058)-.61;
   float d=length((spin(phase)*p)*vec2(1.,1.94));
   for(int i=0;i<4;i++)c=mix(c,fg,.68*line(d-395.-float(i)*4.,.75));
   if(f>=156.){
     vec2 q=p;
     q.y+=sign(q.x)*(233.*decay(f-156.,2.8)+25.*cos(f*.088));
     if(!a)q.y-=sign(q.x)*159.*decay(f-192.,3.);
     c=mix(c,fg,letter(q).g);
   }
   c=mix(c,fg,star(p-vec2(388,-156),42.)+star(p+vec2(388,-156),42.));
   return c;
 }
 if(f<240.){
   int i=int((f-216.)/6.);
   c=i==0?cobalt:i==1?bone:i==2?verm:ink;
   vec3 strokes=i==1?verm:bone;
   float s=333.+beat(216.,6.)*100.;
   c=mix(c,strokes,line(r-s,1.)*.65);
   for(float k=0.;k<3.;k++)c=mix(c,strokes,.7*line(p.y+.39*p.x-9.*k,1.));
   return c;
 }
 if(f<264.){
   c=ink+.14*cobalt*exp(-r/330.);
   // Two coherent wave fronts cross. Spacing tightens with the roll.
   float h=abs(p.x);
   float spacing=8.2+7.*decay(f-240.,4.);
   for(float i=-1.;i<=1.;i+=2.){
     float dist=length(p-vec2(i*(300.-160.*go(240.,264.)),0));
     float a=line(mod(dist-4.*f,spacing)-.5*spacing,.8);
     c+=mix(ice,verm,.5+i*.5)*a*(1.-smoothstep(130.,480.,dist));
   }
   return c;
 }
 if(f<288.)return ink+.21*mix(verm,cobalt,step(0.,p.x))*exp(-r/276.);
 if(f<312.){
   float radius=258.+440.*go(288.,307.);
   c=mix(c,verm,.93*line(r-radius,3.));
   for(float i=0.;i<3.;i++)c=mix(c,ink,line(r-radius-6.-i*3.,.5));
   float q=p.x*.052;
   float env=go(292.,306.)*exp(-r/100.);
   c=mix(c,verm,line(p.y-185.*sin(q-.39*f)*env,.92));
   return c;
 }
 if(f<375.){
   float a=go(345.,375.);
   c=mix(bone,verm,go(364.,374.)*.21);
   for(float j=0.;j<3.;j++){
     float D=length(spin(.028*f+j*PI/3.)*p*vec2(.75,2.3));
     c=mix(c,j==1.?cobalt:verm,.69*line(D-394.*(1.-a),.78));
   }
   return c;
 }
 if(f<384.)return vec3(.014,.015,.021)+bone*(1.-smoothstep(3.,4.5,r));
 if(f<408.){
   float t=f-384.;
   float R=14.+39.*decay(t,4.8);
   c=ink*.48 + (verm+vec3(.065,.124,.25))*exp(-abs(r-R)/(124.*decay(t,4.6)+34.));
   c=mix(c,bone,line(r-R,3.));
   c=mix(c,vec3(.009),1.-smoothstep(R-3.,R,r));
   c+=ice*line(r-18.-t*t*5.,4.)*decay(t,4.);
   return c;
 }
 if(f<444.)return bone;
 if(f<507.){
   int i=f<468.?0:f<492.?1:2;
   float t=f-444.-float(i)*24.;
   // Each downbeat prints a new plate. Left and right edges of a
   // single word chase each other; outlines gradually lock together.
   vec3 fg=i==1?bone:ink;
   c=i==0?bone:i==1?cobalt:verm;
   vec2 q=p/(.97+.108*level.x+(i==2?.76:.25)*decay(t,1.75));
   q.x+=sin(q.y*.053-f*.44)*(6.+(35.+16.*float(i))*beat(444.,12.));
   for(int j=7;j>0;j--){
     float dist=float(j)*(12.+18.*decay(t,3.)+6.*cos(t*.42));
     vec2 b=q+vec2(0.,sign(p.x)*dist*(i==1?-1.:1.));
     float edge=abs(letter(b+vec2(.8,1)).b-letter(b-vec2(.8,1)).b);
     c=mix(c,i==0?verm:fg,edge*.78);
   }
   vec2 shift=vec2(17.*sin(f*.24),16.*cos(f*.24));
   c=mix(c,i==1?verm:cobalt,letter(q+shift).b);
   c=mix(c,i==0?verm:ink,letter(q-shift).b);
   return mix(c,fg,letter(q).b);
 }
 // A two-colour recording of the last vibration, visible between strokes.
 float t=f-507.,amount=decay(t,10.);
 vec2 q=p/(1.+.17*decay(t,2.7)+.012*sin(.047*t));
 q.x+=cos(.075*q.y-.92*t)*(15.*amount+89.*pow(at(583.,588.),3.));
 vec2 b=vec2(8.+21.*amount*cos(.5*t),-4.);
 c=mix(c,cobalt,letter(q+b).b);
 c=mix(c,verm,letter(q-b).b);
 c=mix(c,ink,letter(q).b);
 q=spin(-.17)*p;
 float radius=length(q*vec2(1.,2.1));
 float a=atan(2.1*q.y,q.x);
 float phase=mod(a+f*.059,TAU);
 for(float j=0.;j<2.;j++){
   float x=425.+j*8.+(.7+level.y*29.)*sin(a*3.-f*.04);
   vec3 color=j<1.?verm:cobalt;
   float ramp=fract(phase/TAU+.5*j);
   c=mix(c,color,line(radius-x,1.+(j<1.?17.:9.)*pow(ramp,5.))*go(508.,532.));
 }
 return c;
}
void main(){outColor=vec4(field((gl_FragCoord.xy/res-.5)*dim),1);}
