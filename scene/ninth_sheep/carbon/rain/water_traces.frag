#version 330
in vec2 uv;
out vec4 frag;
uniform sampler2D street;
uniform float seconds;
uniform int closeUp;

// One macro exposure. The water and the space beyond it have separate focal planes.
const vec2 gate=vec2(4./3.,1.);
const vec3 silver=vec3(.63,.77,.79), sodium=vec3(.90,.58,.30);
float hash(vec2 p){
    vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
    vec2 i=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
               mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float bell(float d,float width){float z=d/width;return exp(-min(70.,z*z));}
float oval(vec2 q){return exp(-min(70.,dot(q,q)));}
float join(float a,float b,float k){
    float h=max(k-abs(a-b),0.)/k;
    return min(a,b)-.25*k*h*h;
}

// The narrow channels follow different defects in the pane. Each drop sticks
// to a defect for a moment before its weight overcomes the contact line.
float channelX(float y,int id){
    if(id==0){
        float u=clamp((y-.168)/.392,0.,1.);
        return .433+.263*u-.021*sin(6.2*u)+.007*sin(16.*u)*sin(3.14159*u);
    }
    if(id==1){
        float u=clamp((y-.307)/.253,0.,1.);
        return .840-.128*u+.015*sin(4.9*u)+.006*sin(13.*u)*sin(3.14159*u);
    }
    float u=clamp((y-.56)/.70,0.,1.);
    return .705+.084*u+.022*sin(9.*u)*smoothstep(0.,.35,u);
}
float travelledA(float t){
    return .13*smoothstep(.15,1.7,t)+.51*smoothstep(1.88,4.38,t)+.36*smoothstep(4.68,6.63,t);
}
float travelledB(float t){
    return .53*smoothstep(.80,2.93,t)+.11*smoothstep(3.80,4.74,t)+.36*smoothstep(5.08,6.50,t);
}
struct Water {
    vec2 a,b,together;
    vec2 extension;
    float merged,fall;
};
Water movement(float t){
    Water w;
    float ay=mix(.168,.560,travelledA(t));
    float by=mix(.307,.560,travelledB(t));
    w.a=vec2(channelX(ay,0),ay);w.b=vec2(channelX(by,1),by);
    w.extension=vec2(travelledA(t)-travelledA(t-.28),
                     travelledB(t)-travelledB(t-.28))*2.8;
    w.merged=smoothstep(5.12,6.66,t);
    // A brief recoil after contact, a pause, then a progressively faster run.
    float after=max(0.,t-6.18);
    float recoil=.009*exp(-3.8*after)*sin(13.*after);
    w.fall=.032*smoothstep(6.72,8.02,t)+.675*pow(smoothstep(8.03,11.30,t),1.65);
    float y=.56+w.fall+w.merged*recoil;
    w.together=vec2(channelX(y,2),y);
    return w;
}
float beadDistance(vec2 p,vec2 c,float radius,float stretch,float tilt,float seed){
    vec2 q=p-c;
    q.x-=tilt*q.y;
    q.y/=stretch;
    // A moving contact line narrows uphill and sags slightly on the downhill side.
    q.x*=1.+.33*clamp(-q.y/radius,0.,1.);
    float angle=atan(q.y,q.x);
    float irregularity=.027*sin(3.*angle+seed)+.018*sin(5.*angle-.7*seed)+.008*sin(11.*angle+seed);
    return length(q)-radius*(1.+irregularity);
}
float surfaceDistance(vec2 p,Water w){
    float a=beadDistance(p,w.a,.056/sqrt(1.+w.extension.x),1.18+w.extension.x,.15+w.extension.x*.60,1.2);
    float b=beadDistance(p,w.b,.073/sqrt(1.+w.extension.y),1.09+w.extension.y,-.08-w.extension.y*.37,3.);
    float split=join(a,b,.027);
    float speed=smoothstep(8.08,9.90,seconds);
    float after=max(0.,seconds-5.9);
    float relax=.15*exp(-2.4*after)*sin(11.*after);
    float single=beadDistance(p,w.together,.083/sqrt(1.+.3*speed+relax),1.19+.55*speed+relax,.09,1.85);
    return mix(split,single,w.merged);
}
float cap(float d){
    // Height and slope of the shallow spherical cap at a point on the pane.
    float u=max(0.,-d/.084);
    float rim=clamp(1.-u,0.,1.);
    return .048*sqrt(max(0.,1.-rim*rim))*smoothstep(0.,.095,u);
}
float track(vec2 p,int id,float start,float tip,float width){
    float x=channelX(p.y,id);
    float bankNoise=noise(vec2(p.y*49.,float(id)*7.))-.5;
    float cross=(p.x-x)/(width*(.84+.29*bankNoise));
    float lengthMask=smoothstep(start-.013,start+.018,p.y)*(1.-smoothstep(tip-.012,tip+.016,p.y));
    float fingers=.7+.3*noise(vec2(p.y*42.,p.x*371.));
    return bell(cross,1.)*lengthMask*fingers;
}

vec3 farStreet(vec2 p,float blur){
    vec2 sampleAt=vec2(.610,.552)+(p-vec2(.67,.49))*vec2(.58,.45);
    vec3 c=textureLod(street,clamp(sampleAt,vec2(.002),vec2(.998)),blur).rgb;
    return c*vec3(.90,.98,1.05)+vec3(.004,.008,.015);
}
vec3 streetLight(vec2 p){
    // A single lit room, partly hidden by a sash; its reflection breaks up on
    // the wet road below. The broad shapes also appear inverted in the water.
    vec2 room=p-vec2(1.045,.327);
    room.x+=.095*room.y;
    float opening=(1.-smoothstep(.060,.187,abs(room.x)))*(1.-smoothstep(.054,.153,abs(room.y)));
    float frame=1.-.54*bell(room.x+.015,.020);
    vec3 warm=vec3(.58,.235,.092)*(opening*frame+.27*oval(room/vec2(.31,.19)));
    float road=bell(room.x+.15*room.y,.070+.115*max(room.y,0.))*bell(room.y-.45,.17);
    warm+=vec3(.30,.134,.060)*road*(.4+.6*noise(p*vec2(8.,63.)));
    float blue=oval((p-vec2(.29,.29))/vec2(.32,.12));
    blue*=.42+.58*smoothstep(-.01,.08,abs(p.x-.26));
    return warm+vec3(.095,.175,.240)*blue;
}
// Specular images of a window, its mullion and a tungsten lamp. These live
// in the environment, so their images bend and reverse inside both drops.
vec3 reflection(vec3 ray){
    vec2 s=ray.xy;
    vec2 w=s-vec2(-.54,-.44);
    float strip=oval(w/vec2(.23,.34));
    float panes=(1.-.86*bell(w.x+.24*w.y,.024))*(1.-.73*bell(w.y-.05,.029));
    float filament=oval((s-vec2(.58,.18))/vec2(.105,.195));
    return silver*strip*panes*1.35+sodium*filament*.98;
}
// Sub-resolution beads give the fog a scale. Refraction and highlights are
// suppressed inside the two tracks where the passing water has swept them away.
vec3 dew(vec2 p,float cells,float seed){
    vec2 grid=p*cells, id=floor(grid), f=fract(grid);
    float rnd=hash(id+seed);
    vec2 at=.19+.62*vec2(hash(id+seed+5.7),hash(id+seed+28.));
    vec2 q=(f-at)/(.035+.19*rnd*rnd);
    q.y*=.89;
    float r=length(q);
    float cover=1.-smoothstep(.70,1.05,r);
    float catchLight=oval((q-vec2(-.34,-.39))/vec2(.38,.25));
    return vec3(cover,catchLight*cover,bell(r-1.,.20))*smoothstep(.44,.92,rnd);
}
void main(){
    float t=seconds;
    Water w=movement(t);
    float push=smoothstep(0.,9.8,t);
    vec2 camera=vec2(.622+.076*push,.460+.117*push);
    float scale=.91-.23*push;
    if(closeUp==1){
        // Cut closer on the same pane. The water's clock runs across the cutaway.
        camera=mix(camera,vec2(.694,.545),.78);
        scale*=.73;
    }
    vec2 p=camera+(uv-.5)*gate*scale;
    float passage=.18+.74*smoothstep(1.,8.9,t);
    float window=bell(p.x+.42*p.y-passage,.48);
    float wakeA=track(p,0,.165,w.a.y,.029);
    float wakeB=track(p,1,.298,w.b.y,.033);
    float wakeC=track(p,2,.54,w.together.y,.043)*w.merged;
    float wake=max(wakeC,max(wakeA,wakeB));
    float rough=.45*noise(p*vec2(18.,16.))+.35*noise(p*82.)+.20*noise(p*251.);
    float mist=(.28+.34*rough)*(.70+.30*window)*(1.-.90*wake);
    vec2 behind=p+vec2(.035*sin(.47*t)-.010*t,.009*cos(.26*t));
    vec3 exterior=farStreet(behind,4.45)+streetLight(behind);
    vec3 fogColor=mix(vec3(.125,.172,.190),vec3(.30,.345,.34),window);
    vec3 c=mix(exterior,fogColor,mist*.74);
    vec3 spray=dew(p,45.,5.)+.44*dew(p+vec2(.113,.079),93.,28.);
    c+=((silver*.24)*spray.y-.039*spray.x+silver*.057*spray.z)*(1.-wake)*(.55+.65*window);
    float fibres=noise(p*vec2(250.,28.));
    c+=silver*max(0.,wake*(1.-wake)-.075)*(.13+.24*fibres)*window;

    float d=surfaceDistance(p,w);
    float blend=1.-smoothstep(-.0011,.0015,d);
    // A wet cap throws a short shadow and a displaced caustic onto the glass.
    float outer=surfaceDistance(p-vec2(.007,.012),w);
    c*=1.-.34*(1.-smoothstep(.0,.016,outer))*(1.-blend);
    c+=silver*.17*bell(outer-.005,.005)*(1.-blend)*(.44+.47*window);
    if(blend>0.){
        float e=.00145;
        vec2 slope=vec2(cap(surfaceDistance(p+vec2(e,0.),w))-cap(surfaceDistance(p-vec2(e,0.),w)),
                        cap(surfaceDistance(p+vec2(0.,e),w))-cap(surfaceDistance(p-vec2(0.,e),w)))/(2.*e);
        vec3 normal=normalize(vec3(-slope,1.));
        vec3 mirror=reflect(vec3(.0,.0,-1.),normal);
        float nearB=smoothstep(-.013,.013,length(p-w.a)-length(p-w.b));
        vec2 center=mix(mix(w.a,w.b,nearB),w.together,w.merged);
        vec2 lens=vec2(.67,.51)-(p-center)*4.8+slope*.081;
        vec3 view=farStreet(lens,2.5)+streetLight(lens)*.93;
        float fresnel=.044+.73*pow(1.-normal.z,3.);
        float edge=bell(d+.004,.0052);
        vec3 wet=view*(.73+.22*normal.z)+reflection(mirror)*(.48+.64*fresnel);
        wet+=silver*edge*(.12+.52*max(0.,-.61*normal.x-.74*normal.y));
        wet+=sodium*.21*edge*max(0.,normal.x)*window;
        c=mix(c,wet,blend);
    }
    c+=vec3(.016,.013,.008)*window;
    frag=vec4(clamp(c,0.,1.),1.);
}
