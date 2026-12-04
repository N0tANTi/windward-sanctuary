uniform sampler2D frameTex;
out vec4 outColor;
vec3 plate(vec2 p){
 return texture(frameTex,clamp(p/dim+.5,.0001,.9999)).rgb;
}
vec3 registerMarks(vec2 p,vec3 c){
 vec2 q=abs(abs(p)-vec2(444,323));
 float plus=max(q.x,q.y)<8.?sat(1.-min(q.x,q.y)):0.;
 float ring=sat(1.-abs(length(q)-4.8));
 float m=max(plus,ring);
 // Tiny oscillogram and marks in opposite corners, like two printing plates.
 if(abs(p.x)>344.&&abs(p.x)<426.&&abs(p.y)>302.){
    vec2 u=vec2(abs(p.x)-385.,abs(p.y)-323.);
    if(sign(p.x)!=sign(p.y)){
     float wave=exp(-u.x*u.x/271.)*sin(u.x*.5+f*.39)*(3.+11.*level.y);
     m=max(m,sat(1.3-abs(u.y-wave)));
    }else{
     float id=floor((u.x+41.)/7.);
     float height=mod(floor(f/2.),12.)==id?6.:1.9;
     m=max(m,sat(1.35-abs(mod(u.x+41.,7.)-3.5))*step(abs(u.y),height));
    }
 }
 return mix(c,dot(c,vec3(.3,.55,.15))>.52?ink:bone,m*.78);
}
void main(){
 vec2 p=(gl_FragCoord.xy/res-.5)*dim;
 vec2 q=p;
 float intensity=0.;
 if(f<14.)intensity=.91;
 if(f>=14.&&f<36.)intensity=.62*beat(12.,12.);
 if(f>=264.&&f<288.){
    float start=f>=283.?283.:f>=279.?279.:f>=275.?275.:f>=268.?268.:264.;
    intensity=.11+.98*decay(f-start,1.18);
 }
 if(f>=506.&&f<514.)intensity=.52*decay(f-506.,2.);
 if(f>=581.)intensity=.87*(f<588.?go(581.,588.):go(593.,600.));
 float row=floor((p.y+360.)/(29.+25.*hash(vec2(f,7.))));
 float tear=hash(vec2(row,f));
 if(tear>.42)q.x+=sin(tear*36.)*129.*intensity;
 q.x+=intensity*(noise(vec2(p.y*1.75,f))-.5)*11.;
 float n=hash(floor(p*2.55)+vec2(f*28.,f*13.));
 q+=vec2(n-.5,noise(p*.76)-.5)*.63;
 vec2 ab=vec2(.47,-.11)+q*.0012+vec2(15.,.3)*intensity*tear;
 vec3 c=vec3(plate(q+ab).r,plate(q).g,plate(q-ab).b);
 if(intensity>.47&&tear>.83)c=mix(c,1.-c,sat(intensity*.91));
 // Soft shoulder around highlights, using the rendered image's mip pyramid.
 vec3 soft=textureLod(frameTex,q/dim+.5,log2(res.x/115.)).rgb;
 c+=max(soft-c,0.)*vec3(.13,.092,.077);
 if(f>=144.&&f<288.)c+=max(soft-.71,0.)*.23;
 float lum=dot(c,vec3(.3,.55,.15));
 if(f>=24.&&f<588.&&!(f>=370.&&f<404.))c=registerMarks(p,c);
 float grain=(n-.5)*.77+(noise(p*.76+f*17.)-.5)*.66;
 float paper=(noise(p*.013)-.5)+.4*(noise(p*.049)-.5);
 c+=vec3(.017,.018,.023)*paper*lum+grain*(.047+.067*sat(lum*2.));
 c*=1.-.125*smoothstep(.24,.74,length(p/dim));
 outColor=vec4(clamp(c,0.,1.),1);
}
