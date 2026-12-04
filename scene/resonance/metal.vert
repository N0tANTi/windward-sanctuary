uniform int shape;
uniform vec4 placement;
uniform vec3 angles;
uniform float phase;
out vec3 n,pt;
out vec2 st;
out float ao;

vec3 trefoil(float t){
 return vec3((.585+.222*cos(3.*t))*e(2.*t),.285*sin(3.*t));
}
vec3 surface(float a,float b){
 float c=cos(b),s=sin(b),clock=phase;
 vec2 d=e(a);
 if(shape==0)return vec3(c*d,s);
 if(shape==2){
   vec3 pos=trefoil(a);
   vec3 tangent=normalize(trefoil(a+.018)-trefoil(a-.018));
   vec3 x=normalize(cross(tangent,vec3(0,0,1)));
   vec3 y=normalize(cross(tangent,x));
   float r=.174+.018*sin(6.*a+phase);
   return pos+r*(c*x+s*y);
 }
 if(shape==3){
   vec3 v=vec3(c*d,s);
   vec3 k=pow(abs(v),vec3(12.));
   float r=.46+.81*dot(k,vec3(1.));
   return v*r;
 }
 float major=.62,z=0.;
 vec2 ring=vec2(0);
 if(shape==1){
   // Twisted, inflated strip with fine longitudinal fluting.
   vec2 section=vec2(.364*c,.178*s);
   section*=1.+.009*cos(10.*b);
   ring=spin(2.*a+clock)*section;
   major+=.064*cos(4.*a+clock);
   z=.106*sin(4.*a+clock);
 }
 if(shape==4){
   // Deep creases in the radial direction catch alternating studio reflections.
   float lobes=cos(17.*a+b+clock);
   float radius=.31+.056*lobes;
   ring=radius*vec2(c,s*.94);
   z=.115*sin(3.*a+phase);
 }
 if(shape==5){
   // A single closed coiled tube.
   float t=13.*a;
   vec3 X=vec3(d,0),Y=vec3(0,0,1),U=vec3(-d.y,d.x,0);
   vec3 radial=cos(t)*X+sin(t)*Y;
   vec3 tangent=normalize((.67+.22*cos(t))*U+.22*13.*(cos(t)*Y-sin(t)*X));
   return .67*X+.22*radial+.081*(c*radial+s*cross(tangent,radial));
 }
 if(shape==6){
   float fold=cos(5.*a-2.*b+clock);
   ring=spin(.44*sin(3.*a+phase))*vec2(.335*c,.311*s)*(1.+.29*fold);
   z=.14*sin(5.*a+clock);
   major-=.04;
 }
 if(shape==7){
   major=.705;
   ring=vec2(.256*c,.28*s);
 }
 return vec3((major+ring.x)*d,z+ring.y);
}
vec3 rotate(vec3 v){
 v.yz=spin(angles.x)*v.yz;
 v.xz=spin(angles.y)*v.xz;
 v.xy=spin(angles.z)*v.xy;
 return v;
}
void main(){
 st=vec2(float(gl_VertexID/97)/512.,float(gl_VertexID%97)/96.);
 float a=TAU*st.x,b=TAU*st.y;
 if(shape==0||shape==3)b=(st.y-.5)*3.1413;
 vec3 v=surface(a,b);
 vec3 dx=surface(a+.0011,b)-surface(a-.0011,b);
 vec3 dy=surface(a,b+.0011)-surface(a,b-.0011);
 n=rotate(normalize(cross(dx,dy)));
 ao=shape==0||shape==3?1.:.36+.64*smoothstep(.23,.88,length(v.xy));
 pt=rotate(v)*placement.w*(.972+.103*level.x)+placement.xyz;
 const float eye=1490.;
 float persp=(eye-pt.z)/eye;
 gl_Position=vec4(2.*pt.xy/dim,-pt.z/1600.,persp);
}
