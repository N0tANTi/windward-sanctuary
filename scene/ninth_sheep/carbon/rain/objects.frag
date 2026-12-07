#version 330
in vec2 uv;
out vec4 frag;
uniform sampler2D deckPlate, street, printMap;
uniform int viewId,take;
uniform float time,age,meter,stopAge,press;
const vec2 plateSize=vec2(1200.,900.);
const float PI=3.14159265;
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float hash(vec2 p){
    vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float segment(vec2 p,vec2 a,vec2 b){
    vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));
}
float box(vec2 p,vec2 halfSize,float r){
    vec2 d=abs(p)-halfSize+r;
    return min(max(d.x,d.y),0.)+length(max(d,0.))-r;
}
vec3 spool(vec2 q,float turn,float size){
    float r=length(q),a=atan(q.y,q.x),w=a-turn;
    float wind=.53+.23*cos(r*3.93+1.65*sin(a*2.))+.24*noise(vec2(r*3.,a*.4));
    vec3 tape=mix(vec3(.095,.064,.048),vec3(.39,.225,.115),wind);
    tape+=vec3(.17,.126,.085)*pow(max(0.,cos(a+.85)),9.);
    vec3 col=mix(vec3(.055,.061,.056),tape,1.-smoothstep(size-1.,size+1.,r));
    float edge=1.-smoothstep(48.5,50.,r);
    float dome=.82+.13*cos(a+.95)+.036*sin(w*6.);
    vec3 ivory=vec3(.85,.82,.704)*dome;
    ivory+=vec3(.13)*exp(-abs(r-48.1)*.77);
    float clutch=26.5+6.3*smoothstep(.20,.76,cos(6.*w));
    vec3 spindle=vec3(.13,.137,.120)*(.85+.27*cos(a+.7));
    spindle+=.22*exp(-abs(r-clutch)*.55);
    ivory=mix(spindle,ivory,smoothstep(clutch-.6,clutch+.5,r));
    float aperture=smoothstep(33.5,36.,r)*(1.-smoothstep(42.,44.,r))*smoothstep(.42,.69,cos(3.*w+.75));
    ivory=mix(ivory,vec3(.13,.112,.082),aperture*.92);
    ivory+=vec3(.065)*exp(-abs(r-34.)*1.02);
    col=mix(col,ivory,edge);
    return col;
}
vec3 transport(vec2 v){
    float macro=float(viewId==1);
    float stopped=float(stopAge>=0.);
    vec2 anchor=mix(vec2(.497,.498),vec2(take==1?.626:.366,.436),macro);
    float zoom=mix(.914-.017*min(age,3.5),.343-.007*min(age,2.),macro);
    if(stopped>.5){anchor=vec2(.509,.494);zoom=.922;}
    vec2 p=(v-.5)*vec2(1.33333,1.);
    p=rot(mix(-.078,.138,macro)+.023*float(take))*p;
    p.x+=p.y*mix(.072,-.034,macro);
    p*=zoom/(1.+.102*p.y);
    vec2 tc=anchor+p/vec2(1.33333,1.);
    vec2 at=tc*plateSize;
    float rim=box(at-plateSize*.5,plateSize*.5-vec2(12.,11.),32.);
    float timber=noise(vec2(tc.x*19.+noise(tc*4.)*.92,tc.y*5.));
    vec3 desk=vec3(.20,.118,.066)*(.50+.42*timber+.09*cos(tc.x*951.+timber*43.));
    vec3 col=texture(deckPlate,clamp(tc,0.,1.)).rgb;
    float after=max(stopAge,0.);
    float clock=time-after+.17*(1.-exp(-after/.17));
    float turn=clock*2.68;
    vec2 left=at-vec2(404.,402.),right=at-vec2(787.,402.);
    float glass=box(at-vec2(595.,402.),vec2(266.,44.),12.);
    glass=min(glass,min(length(left)-60.8,length(right)-60.8));
    if(glass<1.2){
        vec3 inside=vec3(.102,.076,.055)*(.77+.24*noise(at*.097));
        float leftWrap=127.-time*.24,rightWrap=92.+time*.28;
        if(length(left)<leftWrap+2.)inside=spool(left,turn*.85,leftWrap);
        if(length(right)<rightWrap+2.)inside=spool(right,turn*1.14+.70,rightWrap);
        float tapeLine=segment(at,vec2(461.,437.),vec2(739.,434.));
        inside+=vec3(.16,.102,.059)*exp(-tapeLine*1.8);
        float reflection=exp(-pow((at.x+.57*at.y-824.)/86.,2.));
        inside+=vec3(.075,.092,.088)*reflection;
        inside*=.70+.30*smoothstep(1.,11.,-glass);
        col=mix(col,inside,1.-smoothstep(-1.,1.,glass));
    }
    // The physical movement stops on the musical drop; the non-diegetic mix continues.
    float on=stopped>.5?exp(-after*18.):1.;
    vec2 lamp=(at-vec2(692,75))/vec2(13,5);
    col+=on*vec3(.88,.253,.047)*(exp(-dot(lamp,lamp)*.88)+.17*exp(-dot(lamp,lamp)*.17));
    if(at.x>787. && at.x<1026. && at.y>38. && at.y<92.){
        float angle=mix(-.97,.85,meter*on);
        vec2 center=vec2(908.,141.);
        vec2 needle=center+vec2(sin(angle),-cos(angle))*100.;
        float d=segment(at,center,needle);
        col=mix(col,vec3(.12,.075,.061),1.-smoothstep(.7,1.9,d));
        col+=vec3(.033,.045,.041)*exp(-pow((at.x-at.y*.8-858.)/52.,2.));
    }
    float lacquer=.037*exp(-pow((tc.x+tc.y*.34-.39)/.32,2.));
    col=(col+lacquer)*(.88+.15*(1.-v.x)+.075*noise(v*1.6));
    col=mix(desk*(1.-.65*exp(-max(0.,rim)*.051)),col,1.-smoothstep(-1.,1.2,rim));
    return col;
}
// Each rain lane travels at its own pace. A bead bends the image behind it,
// leaving a narrow, intermittently clear trail in the condensation.
vec4 drops(vec2 v,vec2 grid,float t,float seed){
    float col=floor(v.x*grid.x);
    float rnd=hash(vec2(col,seed));
    float speed=.018+.36*rnd*rnd;
    vec2 lattice=vec2(v.x*grid.x,v.y*grid.y-t*speed+2.8*rnd);
    vec2 id=floor(lattice),f=fract(lattice);
    float n=hash(id+seed);
    float cx=.25+.51*hash(id+seed+16.);
    float cy=.46+.26*hash(id+seed+39.);
    float wiggle=.041*sin(v.y*32.+seed+col)+.021*sin(v.y*113.+col);
    float sx=(f.x-cx-wiggle)/grid.x*1.3333;
    float sy=(f.y-cy)/grid.y;
    float radius=(.077+.102*n)/grid.x;
    vec2 z=vec2(sx,sy/(1.12+.56*n))/radius;
    z.x*=1.+.40*clamp(-z.y,0.,1.);
    float r=length(z);
    float body=1.-smoothstep(.77,1.05,r);
    float trail=(1.-smoothstep(.0,radius*.62,abs(sx)))*smoothstep(-.28,-.062,sy)*(1.-smoothstep(-.028,0.,sy));
    vec2 normal=z*(sqrt(max(0.,1.-min(1.,r*r)))*.84+.21)*body;
    float gleam=exp(-dot(z-vec2(-.35,-.37),z-vec2(-.35,-.37))*16.)*body;
    return vec4(normal,gleam+.10*body,clamp(trail*.65+body,0.,1.));
}
vec3 pane(vec2 v){
    bool end=viewId==4;
    float closeUp=float(viewId==3||take==1);
    vec2 g=(v-.5)*mix(.95,.64,closeUp)+vec2(.49,.47);
    g+=vec2(.004*sin(time*.28),.002*cos(time*.37));
    if(end)g=(v-.5)*.94+vec2(.475,.52);
    float t=time;
    vec4 large=drops(g,vec2(9.,4.4),t,15.);
    vec4 medium=drops(g+vec2(.055,-.024),vec2(18.,8.),t*.89,61.);
    vec4 fine=drops(g,vec2(36.,24.),t*.27,27.);
    vec2 slope=large.xy+.59*medium.xy+.27*fine.xy;
    float water=clamp(large.a+.80*medium.a+.48*fine.a,0.,1.);
    float shine=large.z+.67*medium.z+.34*fine.z;
    vec2 sheet=(g-.5)*vec2(1.33333,1.);
    vec2 handUV=rot(-.10)*sheet*1.06+vec2(.46,.47);
    vec4 ink=texture(printMap,clamp(handUV,0.,1.));
    float contact=end?smoothstep(ink.b-.11,ink.b+.025,press):0.;
    float relief=mix(ink.r,ink.a,.23)*contact*(.77+.23*ink.g);
    float boundary=contact*max(0.,ink.a-ink.r);
    float grain=noise(g*83.)*.44+.56*noise(g*19.+5.7);
    float mist=(end?.79:.23+.12*closeUp)*(.84+.20*grain);
    mist*=1.-.72*water;
    mist*=1.-.77*relief;
    vec2 city=vec2(.5)+(v-.5)*(.84-.15*closeUp)+vec2(.028*sin(time*.17),.046);
    vec2 refractUV=city+slope*.11;
    vec3 outside=textureLod(street,clamp(refractUV,0.,1.),1.32+mist*3.95+.53*closeUp).rgb;
    float bounce=textureLod(street,clamp(city-slope*.19+vec2(.05,.03),0.,1.),4.).r;
    vec3 cold=mix(vec3(.34,.41,.44),vec3(.61,.66,.63),smoothstep(-.1,1.1,1.-v.y+.14*v.x));
    cold+=vec3(.065,.055,.039)*grain;
    vec3 c=mix(outside,cold,mist*.90);
    c+=shine*(vec3(.25,.32,.34)+bounce*vec3(.47,.34,.17));
    c+=boundary*vec3(.16,.168,.148);
    c+=vec3(.045,.06,.068)*max(0.,-slope.y);
    // Steel sash, a strip of putty and the reflection of the timber sill.
    float edge=abs(v.x-(.040-.065*v.y));
    c=mix(c,vec3(.075,.10,.103)+exp(-edge*190.)*vec3(.13,.15,.15),1.-smoothstep(.008,.023,edge));
    float sill=v.y-(.957+.030*v.x);
    c=mix(c,mix(vec3(.22,.185,.128),vec3(.092,.096,.084),smoothstep(.002,.027,sill)),smoothstep(-.005,.002,sill));
    c*=.91+.09*noise(g*2.6);
    return c;
}
void main(){
    vec3 c=(viewId<=1)?transport(uv):pane(uv);
    frag=vec4(clamp(c,0.,1.),1.);
}
