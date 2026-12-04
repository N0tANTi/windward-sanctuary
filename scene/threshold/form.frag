in vec3 pos,norm,model;
in vec2 uv;
flat in float copy;
uniform int shape,style;
out vec4 color;
void main(){
 vec3 n=normalize(norm),v=normalize(vec3(0.,0.,5.4)-pos);
 if(dot(n,v)<0.)n=-n;
 float rim=1.-sat(dot(n,v));
 float tint=f<390.?.98:.22;
 vec3 c=silver(v,n,tint,model.y*5.);
 if(shape==0){
    float axial=abs(model.x);
    float spine=pow(max(0.,dot(n,v)),3.1);
    c*=.66+.38*spine;
    float rail=abs(fract(uv.x*14.+model.x*.208)-.5);
    float width=fwidth(rail);
    c+=ice*(1.-smoothstep(.003,.003+width,rail))*.33;
    float hot=exp(-max(0.,axial-.67*gap())*6.);
    c+=acid*hot*(.76+hit.x*.47);
    c*=1.-.52*smoothstep(.7,1.95,axial);
 }else if(shape==2){
   c*=.62+.55*smoothstep(.43,.91,length(model));
   c+=interference(9.*rim+4.*model.y+f*.023)*sq(rim)*.45;
 }else if(shape==3){
   c*=.47+.61*smoothstep(.17,.87,length(model.xy));
   c+=acid*exp(-abs(sin(uv.y*TAU))*39.);
 }else if(shape==4){
   c*=.45+.59*smoothstep(.35,.91,length(model.xz));
   float i=abs(mod(copy+f*.29,14.)-7.);
   c+=acid*exp(-sq(i)*2.4)*(.18+.68*rim);
 }else if(shape==7){
   c*=.34+.75*smoothstep(.39,.65,uv.y);
   c+=.36*acid*exp(-abs(uv.y-.51)*36.);
 }else if(shape==5){
   c=mix(c,acid,step(.8,fract(copy/6.))* .86);
   c=mix(c,black+.035*violet,1.-exp(min(0.,pos.z*.071)));
 }
 if(style==1)c=mix(black,acid,dot(min(c,1.),vec3(.26,.63,.11)));
 if(style==2)c=vec3(.069,.063,.16)+c*vec3(.63,.48,1.13)+.23*ice*sq(rim);
 color=vec4(c,1.);
}
