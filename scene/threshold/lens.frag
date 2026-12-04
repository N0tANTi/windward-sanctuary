uniform sampler2D plate;
out vec4 color;
vec3 pixel(vec2 p,float lod){
 return textureLod(plate,clamp(p/size2+.5,.0001,.9999),lod).rgb;
}
void main(){
 vec2 p=(gl_FragCoord.xy/res-.5)*size2,q=p;
 float r=length(p);
 float vel=0.,fringe=0.;
 if(f>=216.&&f<240.||f>=264.&&f<288.){
   // Refraction through vertical fluted glass changes into a slit scan.
   float saw=fract(p.x*9.7+.013*f)-.5;
   float t=sin(f*.11);
   q.y+=.064*sign(saw)*pow(abs(saw)*2.,.68)*t;
   q.x+=.08*saw*(1.+hit.y);
   fringe=.77*hit.y;
 }
 if(f>=390.&&f<480.)vel=.26*tail(390.,5.)+.052*hit.y+.036*hit.x;
 if(f>=576.&&f<624.)vel=.064+hit.x*.045;
 if(f>=288.&&f<366.)fringe=.22*hit.y+.4*go(355.,366.);
 if(f>=672.&&f<720.)vel=.12*tail(672.,2.7);
 if(f>=480.&&f<576.){
   // A refracted strip whips across the fins on the clap, then clears.
   float d=p.y+.27*p.x-1.5*(1.-hit.y);
   q.x+=hit.y*.47*(step(abs(d),.11)-.39*step(abs(d+.148),.026));
 }
 vec2 split=q*(.0013+.013*vel+.009*fringe)+vec2(-.00046,.00028);
 float scale=log2(res.y/900.);
 float fleck=hash(floor(p*855.)+f*3.);
 q+=.00069*vec2(fleck-.5,grain(p*344.)-.5);
 float lod=max(0.,scale+.19*hit.z-.5);
 vec3 c=vec3(pixel(q+split,lod).r,pixel(q,lod).g,pixel(q-split,lod).b);
 if(vel>.006){
  vec3 echo=vec3(0);
  for(int i=1;i<=14;i++){
   float s=(float(i)-fleck)/14.;
   echo+=pixel(q*(1.-s*vel),lod+1.27);
  }
  c=mix(c,echo/14.,min(.51,vel*8.));
 }
 // Multiscale highlight diffusion restricted to specular regions.
 vec3 detail=pixel(q,2.4+scale),blur=pixel(q,4.8+scale);
 c+=max(vec3(0),detail-c)*.087;
 float hi=dot(blur,vec3(.3,.57,.13));
 c+=max(vec3(0),blur-c)*(.1+.22*hi)+max(detail-.62,0.)*.106;
 if(f<48.||f>=720.||f>=288.&&f<366.){
   vec2 st=rot(-axisTilt())*p;
   float v=.021+.24*hit.z+.06*hit.x;
   c+=acid*exp(-abs(st.x)*11.-sq(st.y/v)*.89);
   c+=paper*.85*exp(-abs(st.x)*330.-abs(st.y)/v);
 }
 // The two scales show the current separation; they disappear in the break.
 if((f<366.||f>=432.)&&abs(p.x)>1.55&&abs(p.y)<.58){
   float y=abs(p.y);
   float k=floor(y*42.+.5);
   float a=mod(k,6.)==0.?.036:.014;
   float s=1.-smoothstep(.0012,.003,abs(y-k/42.));
   float m=step(abs(p.x),1.676)*step(1.676-a,abs(p.x))*s;
   float index=.16+.24*hit.x+(f>=288.&&f<366.?.18*go(288.,366.):0.);
   float v=abs(p.x)-1.59;
   float tip=step(abs(y-index),(.036-v)*.43)*step(0.,v)*step(v,.036);
   vec3 flip=hi>.45?black:acid;
   c=mix(c,flip,max(m*.82,tip));
 }
 float lum=dot(c,vec3(.24,.68,.08));
 c*=1.-.17*smoothstep(.27,.78,length(p/size2));
 c+=((fleck-.5)*.63+(grain(p*285.+f*19.)-.5)*.71)*(.03+.049*sat(lum));
 color=vec4(c,1.);
}
