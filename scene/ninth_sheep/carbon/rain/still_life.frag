#version 330
in vec2 uv;
out vec4 frag;
uniform int detail, take;
uniform float time, age, level, settle;

// A thick-bottomed drinking glass and a willow cutting on a wet sill.
// All distances, including the plant behind the curved wall, are in object space.
const float H=1.42, BASE=.46, TAPER=.093, FILL=.77;
const vec3 ink=vec3(.024,.034,.046), pewter=vec3(.57,.69,.68);
const vec3 amber=vec3(.86,.59,.29);

float hash(vec2 p){
    vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
    vec2 i=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float line(float d,float w){return exp(-min(60.,(d/w)*(d/w)));}
vec3 wall(vec2 p){
    float light=exp(-dot((p-vec2(-2.,2.))*vec2(.53,.65),(p-vec2(-2.,2.))*vec2(.53,.65)));
    float slab=p.x-.17*p.y;
    float window=smoothstep(-4.,-3.62,slab)*(1.-smoothstep(-1.1,-.84,slab));
    window*=.45+.55*smoothstep(.03,.18,abs(slab+2.55));
    vec3 c=ink+vec3(.075,.122,.139)*light+window*vec3(.040,.077,.093);
    float crossbar=1.-.62*line(p.y-.71-.04*p.x,.104);
    c+=vec3(.096,.102,.084)*noise(p*1.5)*light*crossbar;
    return c;
}
vec3 sill(vec2 p){
    float slant=p.x+.54*p.y;
    float sky=line(slant+.76,1.18);
    float shade=1.-.53*line(slant+.34,.105)-.38*line(slant+1.94,.12);
    float wood=noise(p*vec2(3.,62.)+noise(p*3.)*.8);
    float grain=noise(p*vec2(16.,245.));
    vec3 c=ink*.76+vec3(.072,.095,.093)*(.3+.7*wood);
    c+=vec3(.12,.176,.187)*sky*shade*(.5+.44*wood+.20*grain);
    // A shadow runs away from the window, across two thin crescents of caustic.
    vec2 sh=p-vec2(.38,.14);
    float shadow=exp(-dot(sh*vec2(1.38,2.95),sh*vec2(1.38,2.95)));
    c*=1.-.70*shadow;
    vec2 k=(p-vec2(.27,.08))*vec2(.96,1.62);
    float ring=length(k)+.020*sin(p.y*11.)+.012*wood;
    float ends=smoothstep(-.18,.59,k.x+.40*k.y);
    float broken=.27+.70*smoothstep(.30,.71,noise(p*vec2(5.,9.)));
    c+=vec3(.43,.50,.37)*line(ring-.72,.042)*ends*(.4+.47*wood)*broken;
    c+=amber*.14*line(ring-.80,.021)*ends*broken;
    c*=.52+.48*smoothstep(.25,.52,length(p));
    return c;
}

// One narrow lanceolate blade. The fine veins and torn edges break up under
// the 480 x 360 photographic transfer, as marks in an old botanical print.
vec4 leaf(vec2 p,vec2 base,vec2 tip,float breadth,float bow,float warmth){
    vec2 d=tip-base, n=normalize(vec2(-d.y,d.x));
    float u=dot(p-base,d)/dot(d,d);
    if(u<=0.||u>=1.) return vec4(0.);
    float arch=sin(3.14159*u);
    float mid=bow*arch*(1.25-.60*u)+.007*sin(10.*u)*arch;
    float side=dot(p-base,n)-mid;
    float width=breadth*pow(max(arch,.0001),.85)*(1.16-.30*u);
    width*=1.+.046*sin(145.*u)-.13*line(u-.77,.032)*max(0.,sign(side));
    float mask=1.-smoothstep(width-.001,width+.002,abs(side));
    float across=side/max(width,.001);
    float fill=.49+.37*max(0.,-across)+.21*noise(p*91.);
    vec3 color=mix(vec3(.24,.34,.30),vec3(.53,.42,.245),warmth)*fill;
    color+=mix(pewter,amber,warmth)*(.30*line(side,.0035)+.40*line(side+width,.0038));
    float vein=.5+.5*cos(102.*u-abs(across)*3.2);
    color+=pewter*.084*pow(vein,8.)*arch;
    return vec4(color,mask);
}
float stalkX(float y){
    return .226-.118*y-.053*y*y+.015*sin(6.9*y);
}
float twigDistance(vec2 p,vec2 a,vec2 b){
    vec2 v=b-a;
    return length(p-a-v*clamp(dot(p-a,v)/dot(v,v),0.,1.));
}
vec3 cutting(vec3 bg, vec2 p){
    if(p.y<.12||p.y>2.35||p.x<-.99||p.x>.37) return bg;
    float y=p.y;
    float x=stalkX(y);
    float d=p.x-x;
    float width=mix(.013,.005,smoothstep(.12,2.34,y));
    float mask=1.-smoothstep(width-.001,width+.003,abs(d));
    vec3 bark=vec3(.14,.128,.086)+vec3(.33,.29,.167)*line(d+width*.60,width*.48);
    bark+=.05*noise(p*vec2(126.,47.));
    bg=mix(bg,bark,mask*(1.-smoothstep(2.33,2.35,y)));
    vec2 node=vec2(stalkX(1.69),1.69);
    float spur=twigDistance(p,node,node+vec2(.064,.036));
    bg=mix(bg,vec3(.31,.27,.16),1.-smoothstep(.005,.009,spur));
    vec4 blade=leaf(p,vec2(stalkX(1.85),1.85),vec2(-.80,1.70),.069,.105,.19);
    bg=mix(bg,blade.rgb,blade.a);
    blade=leaf(p,vec2(stalkX(2.06),2.06),vec2(.253,2.04),.056,.099,.60);
    bg=mix(bg,blade.rgb,blade.a);
    blade=leaf(p,vec2(stalkX(2.23),2.23),vec2(-.60,2.34),.030,.045,.38);
    bg=mix(bg,blade.rgb,blade.a);
    return bg;
}
vec3 world(vec3 eye,vec3 ray){
    float floorT=-eye.y/min(ray.y,-.00001);
    float wallT=(-2.3-eye.z)/min(ray.z,-.00001);
    float last=min(floorT,wallT);
    vec3 hit=eye+ray*last;
    vec3 color=floorT<wallT?sill(hit.xz):wall(hit.xy);
    float branchT=-eye.z/min(ray.z,-.00001);
    if(branchT>0. && branchT<last) color=cutting(color,(eye+ray*branchT).xy);
    return color;
}
float tremor(){
    return (.25+.75*level)*exp(-settle*2.65);
}
float wave(vec2 p){
    float r=length(p-vec2(-.23,.10));
    float beat=sin(26.*r-time*7.2+.35*sin(time*2.7));
    return tremor()*(.010*beat+.004*sin(p.x*16.+p.y*4.+time*4.4));
}
vec2 sides(vec3 o,vec3 d){
    float r=BASE+TAPER*o.y, s=TAPER*d.y;
    float a=dot(d.xz,d.xz)-s*s;
    float b=dot(o.xz,d.xz)-r*s;
    float c=dot(o.xz,o.xz)-r*r;
    float delta=b*b-a*c;
    if(delta<=0.) return vec2(1e4);
    return (-b+vec2(-1.,1.)*sqrt(delta))/a;
}
// Broad window reflection, the dark sash, and a second, warm room reflection.
vec3 glints(float a,float y){
    float slit=.91+.052*sin(4.*y)+.019*sin(y*17.);
    float bright=line(sin((a-slit)*.5),.026)+.27*line(sin((a-slit)*.5),.102);
    float blackBar=1.-.66*line(y-.98+.12*sin(a),.022);
    float warm=line(sin((a-2.38-.014*sin(y*8.))*.5),.026);
    return pewter*bright*blackBar+amber*warm*.44;
}
vec3 sideLight(vec3 p){
    float a=atan(p.z,p.x);
    float flute=smoothstep(.019,.16,p.y)*(1.-smoothstep(.86,1.34,p.y));
    return glints(a+flute*.090*sin(12.*a),p.y);
}
vec3 photograph(vec3 o,vec3 d){
    vec3 color=world(o,d);
    vec2 roots=sides(o,d);
    float top=(H-o.y)/d.y, bottom=(.012-o.y)/d.y;
    float enter=max(roots.x,top), leave=min(roots.y,bottom);
    if(leave<enter) return color;
    vec3 front=o+enter*d, back=o+leave*d;
    float a=atan(front.z,front.x);
    float graze=1.-clamp(-dot(normalize(vec3(front.x,-.055,front.z)),d),0.,1.);
    float lipR=BASE+TAPER*H;
    float lip=length((o+d*top).xz);
    bool throughLip=top>roots.x;
    float reach=smoothstep(.0,.13,leave-enter);
    float fillT=(FILL-o.y)/d.y;
    fillT+=(wave((o+d*fillT).xz))/d.y;
    vec3 surface=o+fillT*d;
    float surfaceR=length(surface.xz);
    float waterR=BASE+TAPER*FILL-.020;
    float wet=1.-smoothstep(FILL-.008,FILL+.008,front.y-wave(front.xz));
    float angle=a+.085*sin(12.*a)*(1.-smoothstep(.65,1.26,front.y));
    vec2 normal=normalize(vec2(cos(angle),sin(angle)));
    float ripple=wave(front.xz);
    vec3 bent=d;
    // The branch jumps sideways at the waterline. A glancing view through
    // two glass walls doubles a small part of its outline.
    bent.xz=mix(d.xz,-normal,(throughLip?0.:.035)+.51*wet);
    bent.y+=wet*(.064+ripple*1.3);
    vec3 inside=world(front+bent*.002,bent);
    bool crossesWater=fillT>enter && fillT<leave && surfaceR<waterR;
    if(crossesWater && wet<.5){
        vec3 submerged=vec3(bent.x*.75,bent.y-.23+ripple*1.3,bent.z*.75);
        inside=world(surface+submerged*.001,submerged);
        float before=-front.z/min(bent.z,-.0001);
        if(before>0. && before<(FILL-front.y)/bent.y)
            inside=cutting(inside,(front+bent*before).xy);
    }
    float tint=max(wet,crossesWater?.62:0.);
    inside=mix(inside,inside*vec3(.66,.89,.88)+vec3(.003,.032,.039),tint);
    color=mix(color,inside,reach);
    if(back.y>.02&&back.y<H){
        color+=sideLight(back)*(.13+.10*wet);
        color+=pewter*.28*line(back.y-H,.011);
    }
    if(surfaceR<waterR+.014 && fillT>=enter-.030 && fillT<leave+.030){
        float r=length(surface.xz-vec2(-.23,.10));
        float rippled=r + .012*sin(surface.x*9.+time)*tremor();
        float reflected=.5+.5*sin(rippled*35.-time*7.2);
        float patch=exp(-dot(surface.xz-vec2(-.13,.05),surface.xz-vec2(-.13,.05))*7.);
        color=mix(color,vec3(.096,.19,.21),.31);
        float ghost=surface.x+.55*surface.z+ripple*3.7+.022*sin(surface.z*23.)*tremor();
        float window=line(ghost+.20,.082)+.42*line(ghost+.35,.032);
        window*=smoothstep(-.13,.38,surface.z+.04);
        color+=vec3(.41,.51,.49)*window*.46;
        color+=pewter*(.07+.26*tremor())*pow(reflected,6.)*patch*tremor();
        color+=pewter*line(surfaceR-waterR+.009,.012)*(.34+.42*smoothstep(-.37,.39,-surface.x));
    }
    if(!throughLip){
        color+=sideLight(front)*(.44+.35*graze);
        color+=pewter*(.32+.23*graze)*line(front.y-FILL-wave(front.xz),.008);
        color+=pewter*(.20+.56*sideLight(front).g)*line(front.y-H+.008,.012);
        float foot=(.17+.038*cos(a*3.));
        color+=vec3(.18,.30,.31)*line(front.y-foot,.045);
        color+=pewter*(.10+.48*sideLight(front).g)*line(front.y-.029,.017);
        color+=vec3(.14,.21,.23)*pow(graze,4.);
        // Short imperfections are pressed into the foot. Pin bubbles cling
        // under the meniscus and share the motion of the glass, not the water.
        float facets=pow(.5+.5*cos(18.*a+.04*sin(29.*front.y)),7.);
        color+=vec3(.15,.22,.20)*facets*line(front.y-.19,.13)*(.30+sideLight(front).g);
        vec2 bubbleGrid=vec2(a*16.,front.y*39.);
        vec2 seed=floor(bubbleGrid), delta=fract(bubbleGrid)-.5;
        float bubble=length(delta*vec2(1.61,1.));
        if(hash(seed+14.)>.96 && front.y<FILL-.02 && front.y>.16)
            color+=pewter*line(bubble-.16,.078)*(.13+.15*step(0.,delta.y));
    }
    if(throughLip){
        vec3 rimPt=o+d*top;
        float rimA=atan(rimPt.z,rimPt.x);
        float reflection=cos(rimA-.8);
        color+=pewter*(.34+.37*reflection*reflection)*line(lip-lipR+.011,.011);
        color+=pewter*.28*line(lip-lipR+.029,.006);
    }
    float beforeGlass=-o.z/d.z;
    if(beforeGlass<enter) color=cutting(color,(o+d*beforeGlass).xy);
    return color;
}
void main(){
    bool close=detail==1;
    float pull=1.-exp(-age*.43);
    vec3 target=vec3(-.35,1.12,0.);
    float scale=.260-.011*pull;
    if(close){
        target=take==0?vec3(-.15,.94,0.):vec3(.13,.70,.02);
        scale=take==0?.119:.085;
        target.x+=.033*pull;
    }else if(take==1){
        target=vec3(-.24,1.53,0.);
        scale=.160;
    }
    vec3 offset=vec3(1.08,1.97,5.00);
    vec3 eye=target+offset;
    vec3 look=-normalize(offset);
    vec3 right=normalize(cross(look,vec3(0,1,0))), up=cross(right,look);
    vec2 q=(uv-.5)*vec2(2.66667,-2.);
    vec3 ray=normalize(look+scale*(q.x*right+q.y*up));
    vec3 c=photograph(eye,ray);
    // Ink gathers in the half-tones and leaves the brightest glass edges bare.
    vec2 px=floor(uv*vec2(480,360));
    float grain=hash(px+.29)-.5;
    float l=dot(c,vec3(.26,.61,.13));
    c+=vec3(.82,.94,.98)*grain*(.018+.068*sqrt(clamp(l,0.,1.)));
    c*=.90+.16*noise(px*vec2(.43,.57)+noise(px*.047));
    c*=.93+.075*noise(uv*vec2(18,13));
    frag=vec4(clamp(c,0.,1.),1.);
}
