#version 300 es
precision highp float;
uniform sampler2D tex;
uniform float frame, focus, edge, rough;
out vec4 outColor;
const vec2 dim=vec2(640.,480.);

float hash(vec2 p) {
 vec3 k=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 k+=dot(k,k.yzx+33.33);
 return fract((k.x+k.y)*k.z);
}
float noise(vec2 p) {
 vec2 i=floor(p),s=fract(p);
 s=s*s*(3.-2.*s);
 return mix(mix(hash(i),hash(i+vec2(1,0)),s.x),
            mix(hash(i+vec2(0,1)),hash(i+1.),s.x),s.y)-.5;
}
vec3 sampleAt(vec2 p,float radius){
 return textureLod(tex,p/dim,max(0.,log2(radius*float(textureSize(tex,0).x)/640.))).rgb;
}
void main(){
 vec2 uv=gl_FragCoord.xy/vec2(textureSize(tex,0));
 uv.y=1.-uv.y;
 vec2 p=uv*dim;
 vec2 off=vec2(mod(frame,37.)*67.,mod(frame,43.)*12.);
 float fibre=noise(p*vec2(1.3,2.6)+off);
 float cloud=noise(p*.012)+.38*noise(p*.032)+.19*noise(p*.14);
 float grain=(hash(floor(p*4.5)+off)-.5)*.84+fibre*.81;
 p+=vec2(fibre,noise(p*.71+off))*rough*2.;
#ifdef LIGHT
 bool face=(frame>=93.&&frame<152.&&p.x>288.)||(frame>=410.&&frame<463.&&p.x<355.);
 bool wrist=frame>=339.&&frame<396.&&p.y>206.;
#else
 bool face=frame>=93.&&frame<152.&&p.x>293.;
 bool wrist=frame>=332.&&frame<382.&&p.x>223.&&p.x<417.;
#endif
 if(face||wrist){
   vec2 q=p*.07+vec2(frame*.13,0.);
   float hair=face ? 1.-smoothstep(131.,205.,p.y) : 0.;
   p+=vec2(noise(q),noise(q+5.))*(2.4+hair*4.)+fibre*hair*3.;
 }
 vec2 d=vec2(.28,.07);
 vec3 c=vec3(sampleAt(p-d,focus).r,sampleAt(p,focus).g,sampleAt(p+d,focus).b);
 vec3 bleed=sampleAt(p,focus+2.4),halo=sampleAt(p,focus+9.);
 c=mix(c,bleed,.085)+max(bleed-c,0.)*vec3(.28,.11,.055)+max(halo-c,0.)*vec3(.095,.05,.022);
 float hot=smoothstep(.04,.36,c.r-c.b);
 if(face||wrist){
   vec2 q=p*.032+vec2(frame*.047,0.);
   c+=hot*(noise(q)+noise(q*2.3)*.34)*vec3(.036,.054,.034);
 }
 // Violet-to-yellow false colour as the wrist turns into the light.
#ifndef LIGHT
 if(frame>=332.&&frame<382.){
    float heat=smoothstep(332.,342.,frame),cold=smoothstep(370.,382.,frame);
    vec3 dawn=vec3(c.g*.9,c.b*.18,.31-c.g*.19);
    c=mix(c,dawn,hot*(1.-heat));
    c=mix(c,vec3(.59,.49,.44)+c.g*.15,hot*cold*.82);
 }
#endif
 float l=dot(c,vec3(.3,.6,.1));
 float v=smoothstep(.21,.8,length(uv-vec2(.53,.42)));
 c*=1.-edge*v;
 c+=vec3(.013,.012,.012)*cloud*(1.+l);
 c+=vec3(.013,.009,.008)*noise(p*.25)+vec3(.009,.007,.009)*noise(p*.51+off);
 c+=grain*(.027+.064*sqrt(max(l*(1.-l),0.))+.032*hot);
 // Tiny specks trapped in the paper and soft pinholes on dark negatives.
 float dust=hash(floor(p*1.82+off));
 c+=smoothstep(.9987,1.,dust)*(.06-.115*l);
 if(frame==13.) c=mix(c,sampleAt(floor(p/7.)*7.,.3),.96);
 outColor=vec4(c,1);
}
