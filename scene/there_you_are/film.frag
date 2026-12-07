#version 330
in vec2 uv;
out vec4 frag;
uniform int family, mode, frame, start;
uniform float age, t;
uniform sampler2D photo, zmap, lettering, digits;
const float PI=3.14159265;
float hash(vec2 p){
    vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
    vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float fbm(vec2 p){
    float sum=0.,a=.52;
    for(int j=0;j<5;j++){sum+=a*noise(p);p=mat2(1.79,.91,-.91,1.79)*p+13.;a*=.5;}
    return sum;
}
float glyph(float id,vec2 p){
    if(max(abs(p.x-.5),abs(p.y-.5))>.498)return 0.;
    return texture(digits,vec2((mod(floor(id),10.)+p.x)/10.,p.y)).r;
}
vec3 indicators(vec2 v){
    bool bank=mode==2;
    float count=bank?19.:((start==82||start==973)?17.:((start==7||start==914)?13.:21.));
    vec2 loc=(v-.5)*vec2(1.,.75)*count;
    if(bank)loc.x+=sign(loc.x)*-.95;
    vec2 ix=floor(loc), p=fract(loc)-.5;
    float radius=length(p);
    float mask=1.-smoothstep(.377,.418,radius);
    float on=step(.78,hash(ix+floor(t*9.)));
    float rnd=hash(ix+13.);
    if(bank){
        float num=mod(15.-ix.y,10.);
        vec3 ivory=vec3(.53,.52,.51)*(.65+.65*on);
        ivory*=.90+max(0.,-p.y)*.60;
        ivory*=1.-.89*glyph(num,p*1.68+.5);
        vec3 face=mix(vec3(.026,.027,.032),ivory,mask);
        face+=vec3(.078)*exp(-abs(radius-.45)*63.);
        if(abs(v.x-.5)<.056)face=vec3(.018);
        return face;
    }
    vec3 bulb=vec3(.51,.045,.23);
    if(start==7||start==1075)bulb=vec3(.16,.47,.33);
    if(start==66||start==1017)bulb=vec3(.65,.48,.27);
    vec3 ink=mix(bulb*(.69+.33*rnd),vec3(.95,.94,.84),on);
    if(start==82||start==973)mask*=step(.99,abs(sin((loc.y+.35)*.91))*5.);
    return vec3(.016,.009,.018)+ink*mask*(1.-radius*.37)
         +ink*.075*exp(-10.*abs(radius-.38));
}
vec3 counter(vec2 v){
    vec2 p=(v-.5)*vec2(6.,4.5)+vec2(2.5,.5);
    float k=floor(p.x),num=floor(mod(floor(t*7.)*(k+1.)+39.*k,10.));
    float letter=k>=0.&&k<5.?glyph(num,vec2(fract(p.x),p.y)):0.;
    float halo=exp(-dot(v-.5,v-.5)*7.);
    return vec3(.018,.107,.075)+vec3(.12,.38,.20)*halo+vec3(.46,.83,.60)*letter;
}
vec3 tubes(vec2 v){
    vec2 grid=v*vec2(9.3,5.65);
    vec2 cell=floor(grid),p=fract(grid);
    float num=floor(hash(cell+floor(t*11.))*10.);
    vec2 glass=(p-.5)*vec2(1.13,.89);
    float edge=length(glass);
    vec2 g=p*vec2(1.23,1.04)-vec2(.115,.02);
    float wire=glyph(num,g);
    float orange=wire+.21*(glyph(num,g+vec2(.029,.014))+glyph(num,g-vec2(.028,.015)));
    float ghost=glyph(num+2.,g+vec2(.045,-.034))+glyph(num+5.,g-vec2(.042,-.017));
    float gauze=step(.93,abs(cos((p.x+p.y*.5)*65.)))*.055;
    float rim=exp(-abs(edge-.46)*72.);
    vec3 col=vec3(.036,.011,.015)+vec3(.18,.049,.012)*exp(-12.*dot(glass,glass));
    col+=vec3(1.,.42,.085)*orange+vec3(.2,.055,.014)*(ghost+rim+gauze);
    col+=vec3(.43,.16,.068)*exp(-14.*dot((p-vec2(.32,.17))*vec2(2.5,4.),(p-vec2(.32,.17))*vec2(2.5,4.)));
    return col;
}
vec3 hole(vec2 v){
    bool red=(start==598||start==1115);
    vec2 p=(v-vec2(red?.52:.67,red?.50:.455))*vec2(1.333,1.);
    float theta=red?.025:.274;
    p=mat2(cos(theta),sin(theta),-sin(theta),cos(theta))*p;
    float r=length(p),a=atan(p.y,p.x), ell=length(p*vec2(1.,5.7));
    float radius=red?.213:.305;
    if(!red){
        // The upper image of the disk bends around the shadow. Its near side
        // crosses the image again at a grazing angle and fills the foreground.
        float d=r-radius;
        float f=fbm(vec2(r*45.,a*3.+t*.14));
        float bands=.83+.093*sin(d*251.+f*4.)+.044*sin(d*490.+f*6.);
        float upper=exp(-pow((d-.073)/.085,2.))*smoothstep(-.014,.020,d);
        upper+=.18*exp(-abs(d-.015)*106.);
        upper*=bands*(1.-smoothstep(-.068,.014,p.y));
        float rho=length(vec2(p.x,p.y*4.7));
        float front=smoothstep(-.015,.026,p.y+.024+.021*p.x*p.x);
        float turbulence=fbm(vec2(rho*27.,atan(p.y*4.7,p.x)*3.-.32*t));
        float lanes=.86+.064*sin(107.*rho+4.*turbulence)+.038*sin(198.*rho+3.*turbulence);
        float disk=front*lanes*exp(-max(0.,rho-.53)*.95)*(.88+.23*p.x);
        float mist=exp(-abs(p.y+.025)*65.)*(.4+.15*p.x);
        float light=max(upper,disk)+min(upper,disk)*.26+mist;
        return vec3(.20,.48,.96)*light+vec3(.30,.16,.03)*pow(max(light,0.),2.8);
    }
    float fil=fbm(vec2(a*13.+t*.68,r*184.));
    float rw=r-radius;
    float corona=exp(-abs(rw)*135.)+.68*exp(-abs(rw-.025)*45.);
    float limb=exp(-pow((rw-.045)/.061,2.))*(.51+.49*sin(r*690.+fil*4.4));
    float arc=(corona+limb)*(1.-smoothstep(-.07,.13,p.y));
    arc+=.33*(corona+limb)*smoothstep(.0,.15,p.y);
    float shear=fbm(vec2(ell*43.,atan(p.y*5.7,p.x)*6.+t*.13));
    float stripes=.7+.3*sin(ell*182.+8.*shear);
    float radial=smoothstep(radius*.85,radius*1.18,ell)*exp(-max(0.,ell-radius)*2.35);
    float disk=radial*stripes*(.44+shear)*(.64+1.05*smoothstep(-.28,.69,p.x));
    if(p.y<0. && r<radius)disk*=smoothstep(radius*.93,radius,r);
    float flare=exp(-abs(p.y)*78.)*exp(-abs(p.x)*1.65);
    float energy=arc*(.67+fil*.57)+disk+flare*.38;
    vec3 base=red?vec3(.98,.19,.023):vec3(.16,.42,1.0);
    return base*energy+pow(max(energy-.46,0.),1.75)*(red?vec3(.49,.37,.075):vec3(.34,.35,.13));
}
vec3 solar(vec2 v){
    vec2 p=(v-.5)*vec2(1.333,1.);
    p=p*(1.+.08*age)+vec2(.10*t,-.08*t);
    float n=fbm(p*5.2+vec2(fbm(p*6.+age),fbm(p*4.2-age)));
    float cell=fbm(p*18.+n*10.);
    float heat=smoothstep(.31,.64,n+cell*.17);
    float fissure=smoothstep(.34,.69,cell+.16*n);
    return vec3(.098,.009,.011)+vec3(.91,.18,.004)*heat+vec3(.40,.69,.16)*heat*fissure;
}
vec3 dawn(vec2 v){
    vec2 p=(v-vec2(.458,.513))*vec2(1.333,1.);
    float limb=p.y-.070*p.x*p.x;
    float rim=exp(-abs(limb)*390.);
    float air=exp(-abs(limb+.006)*134.)*(1.-smoothstep(-.03,.018,limb));
    float sun=exp(-length(p*vec2(1.1,.85))*20.);
    float flare=exp(-abs(p.y-1.48*p.x)*120.)*exp(-length(p)*12.);
    float warm=exp(-abs(p.x)*8.);
    vec3 col=vec3(.007,.009,.017);
    col+=vec3(.046,.132,.33)*air+mix(vec3(.22,.46,1.02),vec3(1.,.64,.27),warm)*rim;
    col+=vec3(1.,.79,.42)*(sun*.91+pow(sun,4.)*.93+flare*.34);
    col+=vec3(.18,.125,.065)*exp(-length(p)*4.);
    col+=vec3(1.,.89,.71)*.82*exp(-age*1.8);
    return col*(1.-smoothstep(3.72,4.73,age));
}
vec3 stock(vec2 v){
    vec2 distortion=v-.5;
    float bloom=floor(float(frame)*.59);
    v+=vec2(hash(vec2(bloom,4.))-.5,hash(vec2(bloom,33.))-.5)*.0013;
    v+=distortion*dot(distortion,distortion)*.009;
    if(family==1){
        vec2 q=vec2(v.x,1.-v.y);
        vec3 col=texture(photo,q).rgb;
        float z=texture(zmap,q).r,occ=0.;
        for(int j=0;j<8;j++){
            float angle=float(j)*2.39996;
            float dz=z-texture(zmap,q+.008*vec2(cos(angle),sin(angle))).r;
            occ+=smoothstep(.0006,.004,dz)*(1.-smoothstep(.023,.072,dz));
        }
        col*=(1.-occ*.037);
        float grey=dot(col,vec3(.27,.58,.15));
        col=mix(col,vec3(grey)*vec3(.90,1.03,1.10),.38);
        col=clamp((col-.047)*1.19,0.,1.15);
        if(start==365)col*=vec3(.59,.72,.83);
        return col;
    }
    if(family==2){
        vec3 c=texture(photo,v).rgb;
        return c+vec3(.046,.031,.055)+(mode==0?vec3(.045,.086,.066):vec3(.025,.005,.026))*exp(-3.*dot(distortion,distortion));
    }
    if(family==3){
        vec2 q=.5+(v-.5)*(.975-min(.035,age*.012))+age*vec2(.002,-.001);
        vec3 c=texture(photo,q).rgb;
        return c*vec3(1.,.98,1.05);
    }
    if(mode==1||mode==2)return indicators(v);
    if(mode==3)return counter(v);
    if(mode==4)return tubes(v);
    if(mode==5)return hole(v);
    if(mode==6)return solar(v);
    if(mode==7)return dawn(v);
    if(mode==8){
        vec2 g=(v+vec2(.015*t,.0))*vec2(84.,36.);
        float bit=step(.66,hash(floor(g)));
        float punch=bit*step(abs(fract(g.x)-.5),.27)*step(abs(fract(g.y)-.5),.35);
        return mix(vec3(.61,.54,.39)*(.91+.09*noise(g*4.)),vec3(.04,.045,.044),punch);
    }
    if(mode==9){
        vec2 p=(v-.5)*vec2(1.333,1.);
        float r1=length(p-vec2(-.20,.01)),r2=length(p-vec2(.20,0.));
        return vec3(.013,.007,.021)+vec3(.47,.016,.072)*(1.-smoothstep(.174,.178,r1))
          +vec3(.60,.22,.12)*(1.-smoothstep(.17,.176,r2))*(.63+.27*p.x)
          +vec3(.36,.18,.10)*exp(-abs(r2-.172)*270.);
    }
    return vec3(.014,.009,.021);
}
void main(){
    vec2 v=uv;
    vec3 col=stock(v);
    bool black=family==0 && mode==0;
    float lum=dot(col,vec3(.299,.587,.114));
    float scan=sin(v.y*540.*PI*2.);
    float grain=hash(floor(v*vec2(1440,1080))+fract(t)*923.)-.5;
    float coarse=hash(floor(v*vec2(670,500))+floor(t*24.)*13.)-.5;
    float vignette=1.-.32*pow(length((v-.5)*1.36),2.);
    col*=vignette*(1.+scan*(family==0&&mode==3?.085:.017));
    col+=vec3(.012,.006,.014)*(.40+noise(v*4.1+floor(t*3.))*.60);
    col+=(grain*.060+coarse*.044)*(.11+sqrt(clamp(lum,0.,1.)));
    if(!black){
        float row=floor(t*12.);
        float x=hash(vec2(row,45.));
        float scratch=(1.-smoothstep(.0002,.00082,abs(v.x-x)))*step(.976,hash(vec2(row,17.)));
        col+=scratch*.10;
    }
    // Red dye spreads furthest; the compact, warm core retains fine Song strokes.
    vec3 type=texture(lettering,v).rgb;
    col*=1.-type.b*.68;
    vec3 amber=mix(vec3(.92,.534,.237),vec3(1.,.903,.61),float(frame>=859 && frame<895));
    col+=amber*type.r+vec3(.75,.27,.075)*type.g*.57;
    frag=vec4(clamp(col,0.,1.),1.);
}
