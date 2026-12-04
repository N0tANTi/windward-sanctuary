out vec2 q;
flat out vec3 rgb;
flat out float light,spike;
void main(){
 float i=float(gl_InstanceID);
 vec3 rnd=vec3(hash(vec2(i,.68)),hash(vec2(i,29.)),hash(vec2(i,18.)));
 float a=rnd.x*TAU,T=f*.04;
 vec2 dir=cis(a),point=vec2(0);
 float w=.016,h=0.;
 spike=0.;light=.76;
 rgb=rnd.x>.78?acid:rnd.y>.5?ice:paper;
 if(f>=390.&&f<480.){
   float t=f-390.;
   float z=fract(rnd.y+.62*(1.-tail(390.,13.))+.01*t);
   float dist=.55+z*z*2.3;
   dir=cis(a+T*.108);
   point=dir*dist;
   w=.002+sq(z)*.003;
   h=(.011+.31*tail(390.,9.)+.042*hit.x)*dist*rnd.z;
   if(i<58.){
     w*=4.;
     spike=1.;
     h=.104*pow(max(0.,sin(T*2.+a)),4.);
     dir=cis(a+T);
   }
   rgb=rnd.z>.6?paper:mix(violet,ice,rnd.y);
   light=(.34+.59*rnd.y)*sat(2.*(dist-.48));
 }else if(f>=576.&&f<624.){
   float t=f-576.;
   float z=fract(rnd.y+.023*t);
   float dist=.094+.31*z/(1.03-z);
   point=dist*dir;
   h=.052*sq(dist)*rnd.z*(.8+hit.x);
   w=.0016+.0018*dist;
   light=.79;
 }else{
   float x=fract(rnd.y+.012*f);
   if(f>=288.&&f<366.)x=fract(rnd.y+.005*f+pow(at(288.,366.),2.2));
   float v=pow(x,2.);
   point=vec2(v*sign(cos(a))*1.5,sin(a)*sqrt(x)*rnd.z);
   dir=normalize(point*vec2(1.,.3)+.0001);
   point=rot(axisTilt())*point;
   dir=rot(axisTilt())*dir;
   w=.002+.003*v;
   h=rnd.z*x*.025*hit.x;
   light=rnd.z*.68;
   if(i<21.){spike=1.;w*=5.;h=.043*hit.z;light=.84;}
 }
 q=vec2(gl_VertexID%2==0?-1.:1.,gl_VertexID<2?-1.:1.);
 vec2 s=point+q.x*(w+h)*dir+q.y*w*vec2(-dir.y,dir.x);
 gl_Position=vec4(s*2./size2,0,1);
}
