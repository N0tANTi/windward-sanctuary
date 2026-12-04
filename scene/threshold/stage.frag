out vec4 color;
float hair(float x,float w){
 return sat(.5+(w-abs(x))/max(.001,fwidth(x)));
}
float stripes(float x,float thickness){
 float a=max(.0001,fwidth(x));
 return mix(sat(.5+(thickness-abs(fract(x)-.5))/a),thickness*2.,smoothstep(.36,.82,a));
}
float icon(vec2 p,float w){
 vec2 q=sqrt(abs(p)/w);
 return sat((1.-(q.x+q.y+3.*q.x*q.y))*15.);
}
float letter(vec2 p){
 if(abs(p.x)>1.184||abs(p.y)>.58)return -31.875;
 return (texture(sdf,p/vec2(2.4,1.2)+.5).r-.5)*63.75;
}
// Curved longitudinal scratches in a foil stamped letter. Distance to the
// contour sets the bevel normal, while the inner plane bows into a wide wave.
vec3 foil(vec2 p,float m){
 vec2 n=vec2(letter(p-vec2(.004,0))-letter(p+vec2(.004,0)),
             letter(p-vec2(0,.004))-letter(p+vec2(0,.004)))*.125;
 float ripple=sin(p.y*6.4+p.x*.93+.063*f);
 vec2 face=vec2(.14*sin(p.x*3.1+f*.018),.37*ripple);
 vec3 normal=normalize(vec3(n*(1.15*exp(-max(m,0.)*.112))+face,1.));
 vec3 refl=silver(normalize(vec3(-p,4.6)),normal,.78,p.x*6.);
 vec3 inner=.41*paper+.69*refl+vec3(.035,.02,.09)*ripple;
 vec3 edge=.16*paper+.8*refl+.38*ice*exp(-sq(m-3.)*.27);
 return mix(edge,inner,smoothstep(11.,25.,m));
}
vec3 print(vec2 p,vec3 bg,vec3 fg,bool chrome){
 float d=letter(p);
 float aa=max(.6,fwidth(d));
 float k=sat(.5+d/aa);
 if(chrome && d> -5.)fg=foil(p,d);
 return mix(bg,fg,k);
}
vec3 polarized(vec2 p,float clock,float punch){
 float x=p.x+.61*sin(.042*clock);
 float t=.19+1.65*(1.-exp(-x*x*(.9+punch*.8)));
 float l=p.y/t;
 vec3 hue=interference(l*5.+p.x*.73+.037*f);
 float envelope=exp(-2.*l*l);
 float profile=stripes(l*51.+clock*.091,.32);
 return mix(hue,ice,.34)*envelope*(.14+.73*profile+.78*exp(-sq(l*13.)));
}
vec3 strings(vec2 p){
 bool hold=f>=366.&&f<390.;
 float T=f*.06,k=hit.x,s=hit.y;
 vec2 q=rot(-axisTilt())*p;
 float x=abs(q.x);
 vec3 bg=black+.062*violet*exp(-sq(x)-p.y*p.y);
 if(hold){
   float w=exp(-sq(p.x*3.5));
   float stretch=go(366.,385.);
   float y=p.y-.044*sin(p.x*12.+f*.61)*w*tail(366.,2.);
   float lace=sq(sin(p.x*3.+PI*.5))*.018*w*(1.-stretch);
   bg=vec3(.012,.014,.022)+acid*.1*exp(-abs(y)*28.)*w;
   float gap=go(385.,390.)*.26;
   bg+=mix(ice,acid,w)*hair(abs(y)-lace,.0018)*smoothstep(gap-.001,gap+.001,x);
   float v=.014*(1.-stretch)+.093*go(385.,390.);
   return bg+icon(p,v+.003)*paper;
 }
 // Silk threads fail one by one on the snare roll.
 float taut=f<288.?0.:f>=720.?1.-go(720.,758.):go(337.,371.);
 for(int j=0;j<15;j++){
   float id=float(j)-7.;
   float d=abs(q.x-gap()*sign(q.x));
   float r=max(x-gap(),0.);
   float amt=1.28+.53*sin(.33*id+.55*T);
   float y=neck()+amt*r*r+.006*sq(id)+.023*sin(id*2.4+p.x*9.+T)*(1.+s*2.);
   float thin=mix(1.,0.,smoothstep(.2+abs(id)*.08,.45+abs(id)*.08,taut));
   bg+=mix(violet,ice,.5+.46*sin(id))*hair(abs(q.y)-y,.0015)*thin*.49;
 }
 float d=length(q*vec2(.72,1.));
 bg+=mix(ice,acid,.63)*exp(-d*4.)*(.5+.42*k);
 return bg;
}
vec3 echo(vec2 p,bool right){
 float start=right?240.:192.;
 float x=right?.83:-.83;
 bool flip=f>=start+18.;
 vec3 bg=right?(flip?acid:black):(flip?black:acid);
 vec3 fg=right?(flip?black:paper):(flip?acid:black);
 vec2 q=p-vec2(x,0);
 q/=vec2((right?1.49:1.23)+.18*hit.x,1.64+.24*hit.x);
 q.y+=.04*sin(f*.18)+sign(x)*.42*tail(start,2.35);
 float shred=step(.0,q.y)*.19*tail(start,2.)-.13*hit.y;
 q.x+=shred;
 vec2 shift=vec2(right?.6125:-.49,0);
 for(int j=6;j>=1;j--){
   vec2 b=q+vec2(0,.057*float(j)*sign(x)*(1.+hit.z))+shift;
   if((b.x-.1225-.15*b.y)*sign(x)>0.)bg=mix(bg,fg,.67*hair(letter(b),1.2));
 }
 if((q.x+shift.x-.1225-.15*q.y)*sign(x)>0.)bg=print(q+shift,bg,fg,false);
 return bg;
}
vec3 poster(vec2 p){
 float t=f-624.;
 vec2 q=p;
 float band=floor(p.y*(f<648.?4.:9.5));
 float j=hash(vec2(band,1.));
 vec3 bg=black;
 // Approach from sliced parallel planes. Leave no subtitle or credit overlay.
 if(f<648.){
   float flutter=.56*(1.-go(628.,649.))+.31*hit.x;
   q.x+=sin(band*4.2+f*.11)*flutter;
   q=q/(2.1+1.6*tail(624.,4.)-.88*go(642.,649.));
   bg=print(q+vec2(.04,0),black,violet,false);
   bg=print(q,bg,acid,false);
   return bg*(.67+.33*stripes(p.y*173.,.31));
 }
 if(f<672.){
   float s=go(648.,671.);
   float size=1.29+.24*hit.x;
   float cut=q.x-.1225*size-.15*q.y;
   float dir=sign(cut);
   q.x-=dir*(.54*(1.-s)+.18*hit.x);
   vec3 fg=black;
   bg=paper;
   if(f>=660.){bg=acid;fg=black;}
   q.y+=.52*dir*(1.-s);
   q/=size;
   if((q.x-.1225-.15*q.y)*dir>=0.)bg=print(q,bg,fg,false);
   bg=mix(bg,fg,hair(cut,.0022)*(1.-s));
   return bg;
 }
 float pulse=tail(672.,5.8)+.24*hit.z;
 float vanish=go(715.,720.);
 q.y/=(1.-.99*vanish*vanish);
 q.x+=.042*pulse*sin(q.y*13.+f*.52);
 q/=1.32+.38*tail(672.,2.7)+.04*hit.x;
 bg+=.22*polarized(rot(-.31)*p,55.,0.);
 vec2 extrude=vec2(-.019,.036)*(.73+pulse);
 bg=print(q+extrude,bg,acid,false);
 bg=print(q+extrude*.79,bg,black,false);
 bg=print(q,bg,paper,true);
 bg+=acid*icon(q+vec2(.64,-.35),.17*hit.z+.02);
 bg+=ice*icon(q-vec2(.986,-.27),.22*hit.x+.03);
 return bg;
}
vec3 stage(vec2 p){
 float r=length(p),k=hit.x,a=atan(p.y,p.x);
 if(f<48. || (f>=288.&&f<390.) || f>=720.)return strings(p);
 if(f<96.){
   // Graphic negative of the preceding surface.
   float t=f-48.;
   float turn=f<66.?.09:f<84.?1.45:-.25;
   vec2 q=rot(turn-.12*k)*p;
   float w=.058+.171*k+pow(abs(q.x-.36*sin(.089*t)),1.67);
   float h=q.y/w;
   float stroke=stripes(h*46.+3.*sin(t*.08),.30);
   float mask=sat(150.*(1.-abs(h)));
   vec3 bg=f<66.?acid:f<84.?paper:violet;
   return mix(bg,black,mask*(.11+.89*stroke));
 }
 if(f<144.){
   vec3 c=black+polarized(rot(.16-.48*sin(.07*f))*p,f,k);
   c+=.37*polarized(rot(-.15+.35*cos(.06*f))*p,f+15.,k);
   c+=hair(r-.89-.14*k,.0016)*acid;
   return c;
 }
 if(f<192.){
   vec2 q=rot(-.48)*p;
   float v=abs(q.x)-(.42+.54*hit.z);
   float w=.45*stripes(q.x*44.,.13)*step(0.,v)*exp(-v*1.2);
   return mix(paper,mix(black,violet,sat(.5+.5*q.y)),w);
 }
 if((f>=192.&&f<216.)||(f>=240.&&f<264.))return echo(p,f>=240.);
 if(f<288.){
   vec3 bg=(f<240.?black:violet*.83);
   for(int i=0;i<5;i++){
     vec2 q=rot(.12*float(i)+.075*f)*p;
     bg=mix(bg,i==0?acid:paper,hair(length(q*vec2(1.,2.))-1.54+.21*k,.002));
   }
   return bg;
 }
 if(f<480.){
   float t=f-390.;
   float wave=.53+.097*mod(t,18.)+.26*k;
   float spin=.029*f;
   vec3 glow=interference(.058*f+2.*a+2.*sin(.04*f));
   vec3 bg=black+mix(violet,glow,.64)*.35*exp(-sq(.88*r));
   bg+=mix(acid,paper,.37)*tail(390.,1.4)*.91;
   bg+=.74*glow*exp(-sq(23.*(r-wave)))*(.36+hit.x);
   float sector=grain(vec2((a+spin)*138.,r*.8-f*.065));
   bg+=.7*glow*pow(sector,6.)*exp(-r*.74)*(.25+hit.x);
   bg+=hair(r-1.19-.32*k,.0016)*ice*.69;
   return bg;
 }
 if(f<576.){
   bool reversed=f>=528.;
   vec3 bg=reversed?black:acid;
   vec2 q=rot(.31*sin(.057*f))*p;
   float ripple=sin(6.*q.x+f*.065)*.06;
   float h=q.y*(1.-.48*exp(-p.x*p.x));
   float ink=stripes(53.*(h-ripple)+f*.16,.30);
   float w=abs(h-ripple)-.29-.16*hit.z;
   return mix(bg,reversed?violet:black,.88*ink*sat(-w*92.));
 }
 if(f<624.)return black+(.23*ice+.24*violet)*exp(-r*3.)+acid*icon(p,.32+.17*k);
 return poster(p);
}
void main(){color=vec4(stage((gl_FragCoord.xy/res-.5)*size2),1.);}
