#version 330
in vec2 uv;
out vec4 outColor;
uniform sampler2D field, artwork;
uniform vec2 center;
uniform float zoom, theta, t;
uniform int style;
uniform bool printed, blueCover;
const vec3 bookBlue=vec3(.112,.295,.65);
const vec3 paper=vec3(.953,.899,.804);
const vec3 ink=vec3(.16,.139,.111);
const vec3 indigo=vec3(.095,.227,.41);
float hash(vec2 p) {
    vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
}
float noise(vec2 p){
    vec2 i=floor(p),u=fract(p);
    u=u*u*(3.-2.*u);
    return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),
               mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y)-.5;
}
float fb(vec2 p){
    float s=0.,a=1.;
    for(int i=0;i<6;i++){
        s+=a*noise(p);
        a*=.52; p=mat2(1.6,1.2,-1.2,1.6)*p+19.4;
    }
    return s;
}
float edge(float f){return clamp(.5-f/max(fwidth(f),.0001),0.,1.);}
float stroke(float sdf,float w){return edge(abs(sdf)-w);}
float repeatLine(float x,float stepSize,float width){
    return stroke(mod(x+stepSize*.5,stepSize)-stepSize*.5,width);
}
float grid(vec2 p,float s,float w){return max(repeatLine(p.x,s,w),repeatLine(p.y,s,w));}
vec3 atlas(vec2 p,float d,float f){
    float z=d-62.+57.*fb(p/45.)+17.*fb(p/10.)+4.*noise(p);
    float country=fb(p/88.);
    vec3 ground=paper-.085*abs(f);
    ground-=vec3(.08,.025,.18)*edge(country);
    ground-=vec3(.015,.128,.04)*edge(-country);
    vec3 sea=vec3(.877,.889,.813)-vec3(.52,.23,.2)*exp(-abs(z)*.084);
    sea-=.29*repeatLine(z,4.,.48)*exp(-abs(z)*.052);
    vec3 col=mix(sea,ground,edge(z));
    col=mix(col,ink,stroke(z,1.46)*.98+edge(z)*(.65*stroke(country,.007)+
            .4*stroke(fb(p/32.),.011)));
    col-=grid(p,94.,.32)*.32;
    return col;
}
vec3 circuit(vec2 p,float d){
    vec2 id=floor(p/13.),q=mod(p,13.)-6.5;
    float r=hash(id);
    q.x*=r>.42?-1.:1.;
    float wire=min(abs(q.x-q.y+6.5),abs(q.x-q.y-6.5));
    float pad=stroke(length(q-vec2(3.25,-3.25))-2.,.59)*step(.77,r);
    float live=.5+.5*cos(t*13.-p.y*.023+p.x*.008);
    vec3 b=vec3(.031,.095,.131)+.03*grid(p,13.,.4);
    return b+mix(vec3(.31,.71,.62),vec3(1,.79,.44),step(.57,r))*
        (stroke(wire,1.1)*(.6+live*.5)+pad*1.6)*edge(d-69.);
}
vec3 lens(vec2 p,float d,float f,bool dish){
    float rad=length(p-500.);
    vec3 base=dish?vec3(.021,.21,.192):vec3(.043,.022,.135);
    if(dish){
        base*=.68+rad*.001;
        float a=atan(p.y-500.,p.x-500.);
        float spec=pow(.55+.44*cos(a*2.+.8),8.);
        base=mix(base,vec3(.024,.078,.095),edge(474.-rad));
        base+=(stroke(rad-473.,2.)*.42+stroke(rad-466.,1.4)*.33+
            stroke(rad-480.,.9)*.36+exp(-abs(rad-469.)/7.)*(.55+spec))*
            vec3(.79,.96,.89);
    }
    // Convex droplets with a rim, a tiny reflected softbox and a caustic.
    for(int layer=0;layer<2;layer++){
        float scale=layer==0?18.:71.;
        vec2 id=floor(p/scale);
        for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
            vec2 cell=id+vec2(i,j);
            float h=hash(cell);
            vec2 c=scale*(cell+.5+vec2(h-.5,hash(cell+68.)-.5)*.48);
            float dist=texture(field,c*.001).r;
            if(dist>(layer==0?80.:54.) || (layer==0&&h>.38))continue;
            float size=scale*(.24+.32*h+.038*sin(4.*t+h*11.));
            vec2 q=(p-c)/size;
            float r=length(q)+.055*f;
            vec3 pigment=dish?mix(vec3(.37,.9,.58),vec3(.94,1,.49),h)
                            :mix(vec3(.94,.106,.34),vec3(1.,.714,.05),h);
            vec3 drop=pigment*(.78+.3*q.y+.36*sqrt(max(0.,1.-r)))+.14*f;
            drop+=.42*exp(-42.*abs(r-.95))+.6*exp(-32.*length(q+vec2(.29,.51)));
            base=mix(base,drop,edge(r-1.))+pigment*.15*exp(-3.*abs(r-1.));
        }
    }
    return base+.036*f;
}
vec3 page(vec2 p){
    float f=fb(p/87.);
    vec2 du=texture(field,p*.001).rg;
    float d=du.x;
    if(style==19)return (blueCover ? bookBlue : vec3(.806,.409,.31))+.036*f;
    if(style==1)return atlas(p,d,f);
    if(style==2)return vec3(.083,.28,.52)+.11*f+.04*noise(p/4.);
    if(style==3)return bookBlue+.024*f; // cloth cover
    if(style==4)return vec3(.968,.966,.932)-grid(p-500.,71.,.8)*.058;
    if(style==5)return vec3(.99,.755,.294);
    if(style==6)return circuit(p,d);
    if(style==7){
        float ridge=d+27.*fb(p/71.+.13*t);
        return mix(paper,ink,repeatLine(ridge,4.7,.91)*(1.-smoothstep(51.,93.,ridge)));
    }
    if(style==8){
        // Ruled wave engraving.
        float line=p.y-43.*exp(-d*d*.00046)*cos(.085*p.x+t*8.);
        return mix(vec3(.968,.886,.714),ink,repeatLine(line,5.,.77+1.*exp(-d*d*.00027)));
    }
    if(style==9){
        float dist=d+59.*fb(p/57.+.18*t);
        float l=exp(-dist*dist*.00027);
        float star=hash(floor(p*1.6));
        float hot=pow(star,290.);
        vec3 col=vec3(.036,.034,.089)+vec3(.37,.48,.79)*l*(.47+fb(p/32.));
        col+=vec3(.99,.49,.17)*l*max(.0,.33+fb(p/24.));
        return col+hot*(.6+l*4.)+.42*l*exp(-dist*dist*.005);
    }
    if(style==10||style==11)return lens(p,d,f,style==10);
    if(style==12){
        float z=d+14.*fb(p/51.+t*.26);
        vec3 irid=.55+.43*cos(vec3(1.7,3.7,4.1)+z*.13+5.*f-t*7.);
        return mix(vec3(.057,.044,.115),irid-.18*repeatLine(z,1.49,.4),edge(z-69.));
    }
    if(style==13){
        float a=grid(p,10.,.3)*.11+grid(p,100.,.54)*.34;
        a+=stroke(d-68.,1.6)+stroke(d-63.,.6)+stroke(d,.95);
        a+=repeatLine(p.y+p.x,7.,.8)*edge(d-63.)*.48;
        a+=stroke(length(p-vec2(507,644))-235.,.66);
        a+=stroke(length(p-vec2(507,644))-318.,.66)+stroke(p.y-644.,.63);
        return indigo+.07*f+a*vec3(.74,.78,.79);
    }
    if(style==14){
        // Dye in a paper fibre network.
        float z=d-54.+64.*fb(p/50.+t*.2)+24.*fb(p/7.);
        return mix(vec3(.958,.959,.93),indigo*.42+.21*f,edge(z))-.14*exp(-abs(z)*.08);
    }
    if(style==15)return vec3(.08,.142,.137);
    if(style==16){
        vec2 q=floor(p/26.);
        float h=hash(q);
        vec3 pigment=mix(vec3(.13,.304,.53),vec3(.899,.266,.119),h);
        if(h>.73)pigment=vec3(.909,.672,.183);
        return mix(paper,pigment,edge(texture(field,(q+.5)*.026).r-69.)*(1.-grid(p,26.,1.)));
    }
    if(style==17)return vec3(.032,.13,.18);
    if(style==18){
        float r=d+11.*fb(p/57.);
        return vec3(.097,.084,.064)+vec3(1.,.76,.32)*repeatLine(r,6.,1.72)*edge(r-72.);
    }
    return paper;
}
void main(){
    vec2 p=center+mat2(cos(theta),-sin(theta),sin(theta),cos(theta))*(uv-.5)*1000./zoom;
    vec3 col=page(p);
    if(printed){
        vec4 art=texture(artwork,p*.001);
        col=col*(1.-art.a)+art.rgb;
    }
    outColor=vec4(col,1.);
}
