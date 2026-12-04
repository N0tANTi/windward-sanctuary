layout(location=0) in vec4 goal;
out vec3 rgb;
out vec2 q;
flat out float radius,stretch,opacity;
void main(){
 float index=float(gl_InstanceID);
 vec2 uv=vec2(mod(index,256.)/256.,floor(index/256.)/128.);
 vec3 rnd=vec3(hash(vec2(index,2.)),hash(vec2(index,4.)),hash(vec2(index,11.)));
 vec2 randomPos=(rnd.xy-.5)*dim*1.3;
 vec2 center=vec2(0),flow=vec2(1,0);
 float width=1.,len=0.;
 rgb=ink;opacity=1.;
 vec3 hue=rnd.z>.5?verm:cobalt;
 if(f<144.){
   float a=TAU*uv.x+.013*f;
   float s=uv.y;
   // Opposing ripples running around an annulus, in and out of phase.
   float phase=a*3.-f*.074;
   float k=sin(2.*TAU*s+phase);
   float r=31.+235.*s+(15.+11.*level.y)*k+26.*sin(phase)*(1.-s);
   vec2 dest=r*e(a+PI*s+.51*k);
   float align=go(58.,86.);
   vec2 drift=spin(.042*f+rnd.z)*randomPos;
   vec2 pos=mix(drift,dest,align);
   width=mix(.82,.85+.39*s,align);
   rgb=mix(ink,hue,step(.86,abs(k)));
   if(f<60.){
     float t=go(36.,58.);
     float shift=sin(goal.y*.045+f)*50.*sin(PI*t);
     pos=mix(goal.xy+vec2(shift,0.),drift,t);
     flow=drift-goal.xy;
     len=12.*sin(t*PI)*rnd.z;
     width=1.55-.49*t;
     if(f<48.)rgb=mix(bone,hue,.63*step(.8,rnd.x));
   }
   center=arcCenter()+arcScale()*pos;
   width*=arcScale();
   opacity=1.-go(132.,143.);
 }
 if(f>=288.&&f<312.){
   float a=TAU*rnd.y,t=at(288.,311.);
   float r=18.+245.*rnd.x+t*t*(320.+1600.*rnd.z);
   center=e(a)*r;
   flow=center;
   len=14.*(.1+t)*rnd.z;
   width=1.06;
   opacity=(1.-go(296.,311.))*(rnd.x<.8?.86:.38);
   rgb=rnd.x<.48?hue:ink;
 }
 if(f>=312.&&f<375.){
   // A pleated surface sweeps through a twisted closed loop in 3D.
   float t=f-312.;
   float U=TAU*uv.x+t*.026;
   float V=TAU*uv.y+U*2.+t*.087;
   float pulse=beat(312.,12.);
   float L=99.+10.*cos(uv.y*TAU*21.)+23.*pulse+25.*level.x;
   float major=179.-29.*sin(U*3.);
   vec2 fold=spin(2.*U-.07*t)*vec2(L*cos(V),L*sin(V)*.44);
   vec3 h=vec3((major+fold.x)*e(U),fold.y+85.*sin(3.*U+t*.03));
   h.yz=spin(-.84+t*.034)*h.yz;
   h.xz=spin(1.47-.056*t)*h.xz;
   h.xy=spin(.063*t)*h.xy;
   float scale=(1.12+.08*pulse+.18*go(351.,363.))*(1.-pow(at(362.,375.),2.));
   float lens=638./(680.-h.z);
   center=h.xy*scale*lens;
   center+=e(uv.x*103.)*4.*pulse+vec2(rnd.x-.5,rnd.y-.5)*2.;
   vec2 dr=spin(.04*t)*randomPos;
   center=mix(dr,center,go(309.,336.));
   flow=spin(.26+1.3*go(313.,333.)+1.48*go(355.,374.))*center;
   len=lens*(3.8*pulse+1.2+10.*sin(PI*go(314.,339.))+10.*go(366.,375.))*rnd.y;
   width=lens*(.89+.33*rnd.z);
   rgb=cos(V)>.32?cobalt:cos(V)<-.46?verm:ink;
   rgb=mix(rgb,ink,.47*(1.-go(323.,337.)));
   opacity=sat(.84+.0011*h.z);
 }
 if(f>=384.){
   bool night=f<408.;
   float t=f-384.;
   float rad=14.+39.*decay(t,4.8);
   float k=fract(rnd.x+.53*(1.-decay(t,4.8))+.002*t);
   vec2 axis=e(TAU*rnd.y+.023*t);
   float rr=rad+655.*pow(k,2.9);
   float speed=decay(t,3.5)*(.3+1.4*go(384.,388.));
   center=axis*rr;
   flow=axis;
   len=(rr-rad)*speed*(.17+.84*rnd.z);
   width=.44+1.46*k*k;
   vec3 flare=sin(TAU*rnd.y*2.+.56)>.0?verm:ice;
   rgb=mix(bone,flare,.93*step(.54,rnd.z));
   if(!night){
     float roll=go(415.,432.);
     vec2 vortex=spin(-roll*1.9*pow(k,.7))*axis;
     center=vortex*rr*mix(vec2(1),vec2(.48,.13),roll);
     float sweep=smoothstep(420.+(goal.z+412.)*.015,432.+(goal.z+412.)*.015,f);
     vec2 delta=goal.zw-center;
     center=mix(center,goal.zw,sweep);
     flow=mix(vortex*280.,delta,sweep);
     len=(1.-sweep)*(.08*length(delta)*sin(PI*sweep)+22.*sin(roll*PI))*rnd.y;
     width=mix(.72+1.04*k*k,1.6,sweep);
     rgb=mix(ink,hue,step(.74,rnd.z));
   }else {
     opacity=(.38+.52*k)*mix(1.,.46,go(394.,405.));
     // Preserve gaps between the fastest streaks after the initial impact.
     float sparse=go(385.,388.)*(1.-go(392.,399.));
     opacity*=1.-sparse*step(.23,hash(vec2(index,87.)));
   }
 }
 // An instanced quad in stroke space with two circular caps.
 radius=width;stretch=len;
 vec2 direction=normalize(flow+vec2(1.e-4,0));
 float margin=width+960./res.x;
 q=vec2(gl_VertexID%2==0?-1.:1.,gl_VertexID<2?-1.:1.)*vec2(margin+len,margin);
 vec2 pos=center+q.x*direction+q.y*vec2(-direction.y,direction.x);
 gl_Position=vec4(pos/dim*2.,0.,1.);
}
