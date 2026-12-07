#version 330
in vec2 uv;
out vec4 frag;
uniform sampler2D grains,dyes;
uniform int kind,passNo;
uniform float exposure,impulse,freeTime;
const float PI=3.14159265;
float hash(vec2 p){
    vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float fractal(vec2 p){
    float total=0.,amp=.53;
    for(int j=0;j<5;j++){total+=amp*noise(p);p=mat2(1.81,.82,-.82,1.81)*p+9.7;amp*=.5;}
    return total;
}
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
vec3 bank(vec2 p,float t,float k){
    p=rot(.064*(k-1.))*p*(k==2.?8.6:13.2);
    p.x+=(.18+.08*k)*p.y;
    p.x+=floor(t*8.)*.16;
    vec2 cell=floor(p),v=fract(p)-.5;
    float r=length(v*vec2(.95,1.12)),grain=hash(cell);
    float e=floor(t*7.5);
    float phase=sin(cell.x*.66+e*.63+sin(cell.y*.81-e*.2)*2.9);
    float active=step(.73,phase+.16*sin(cell.y*1.3));
    float gap=step(.12,abs(sin((cell.y+cell.x*.054)*.75)));
    active*=gap;
    vec3 idle=k==2.?vec3(.023,.20,.132):vec3(.34,.010,.101);
    vec3 on=k==2.?vec3(.69,.92,.77):vec3(1.,.83,.65);
    vec3 dye=mix(idle,on,active);
    float dome=1.-smoothstep(.315,.422,r);
    float rim=exp(-abs(r-.388)*71.);
    float reflection=exp(-dot(v-vec2(-.12,-.16),v-vec2(-.12,-.16))*95.);
    return vec3(.035,.013,.025)+dome*dye*(.70+.22*grain-.33*v.y)+rim*dye*.12+
           dye*.074*exp(-r*r*7.)+reflection*dome*(.04+.10*active);
}
vec3 salt(vec2 p,float t,float k){
    p=rot(-.20+.32*k)*p;
    vec2 q=p*(.34+.06*k)+vec2(.42+.022*t,.63-.014*t);
    vec4 bath=texture(dyes,q*.64);
    q+=vec2(.068*bath.b,.046*bath.g);
    vec4 stain=texture(dyes,q);
    float film=fractal(p*2.7+vec2(.13*t,-.09*t));
    float cut=stain.b*.56+film*.81+.15*p.y+.13*stain.g;
    float shift=.64+.025*sin(t*.76);
    float edge=cut-shift;
    vec3 base=mix(vec3(.024,.037,.057),vec3(.11,.22,.22),smoothstep(-.25,.08,edge));
    vec3 blue=mix(vec3(.09,.36,.47),vec3(.50,.72,.70),stain.r);
    vec3 warm=mix(vec3(.69,.15,.130),vec3(.96,.65,.31),smoothstep(.20,.73,stain.g));
    vec3 field=mix(blue,warm,smoothstep(.065,.16,edge+.061*stain.r));
    field=mix(field,vec3(.93,.88,.70),smoothstep(.15,.25,edge+.105*stain.g));
    vec3 col=mix(base,field,smoothstep(-.012,.026,edge));
    float contour=exp(-abs(edge+.008)*96.)+.48*exp(-abs(edge-.070)*149.);
    col+=contour*vec3(.49,.26,.115);
    col*=.73+.22*stain.a+.15*stain.r;
    return col;
}
vec3 fringe(vec2 p,float t,float k){
    p=rot(-.38+.32*k)*p; p.x+=.11*sin(t*.54);
    vec2 q=p+vec2(.16,-.06);
    float bent=q.y+.36*sin(q.x*2.25+.37*t)+.15*sin(q.y*3.3-q.x*1.5);
    float first=51.*bent+5.*q.x*q.y;
    float second=48.*bent+4.5*sin(q.x*2.3-.32*t)+5.1*q.y*q.y;
    float layer=.5+.5*cos(first*2.);
    float shifted=.5+.5*cos(second*2.);
    float crossing=pow(layer,.72)*(.25+.75*shifted);
    float edge=.27-abs(bent-.07*sin(q.x*4.));
    float field=smoothstep(-.16,.14,edge+.09*q.x);
    float drift=.52+.48*cos(q.x*4.-q.y+t*.2);
    vec3 silver=mix(vec3(.36,.40,.47),vec3(.91,.86,.74),drift);
    return vec3(.033,.026,.048)+field*(silver*crossing+vec3(.22,.065,.096)*shifted*.54)+
           exp(-abs(edge+.018)*29.)*.10*silver;
}
vec3 ember(vec2 p,float t){
    vec2 q=p*.94+vec2(.075*t,-.053*t);
    vec2 bend=vec2(fractal(q*2.2+3.),fractal(q*2.65-17.));
    float field=fractal(q*3.6+3.4*bend);
    vec4 stock=texture(dyes,q*.29+.06*bend);
    float hot=field+.30*stock.r+.27*p.x-.10*p.y;
    vec3 c=mix(vec3(.039,.006,.027),vec3(.67,.039,.065),smoothstep(.35,.56,hot));
    c=mix(c,vec3(1.,.44,.065),smoothstep(.53,.71,hot));
    c=mix(c,vec3(1.,.89,.48),smoothstep(.73,.90,hot));
    return c*(.84+.16*stock.a);
}
vec3 slit(vec2 p,float t,bool ending){
    float ease=ending?smoothstep(.0,6.4,t):.18+.13*sin(t);
    float separation=mix(.013,.102,ease);
    vec2 q=rot(ending?.035:-.41)*p;
    float a=.024*sin(q.x*3.9+.16*t)+.090*q.x*q.x;
    float b=a+separation*(.64+.43*sin(q.x*3.1-.27*t))+.006*sin(q.x*15.);
    float gain=ending?1.-smoothstep(4.98,6.6,t):1.;
    float focus=exp(-abs(q.x+.26-.076*t)*2.6);
    float ridge=exp(-abs(q.y-a)*350.)+.30*exp(-abs(q.y-a)*72.);
    float ghost=exp(-abs(q.y-b)*220.)+.31*exp(-abs(q.y-b)*56.);
    float wear=.72+.28*noise(vec2(q.x*46.+.5*t,14.));
    vec3 c=vec3(.006,.008,.018);
    if(ending){
        float x=-.36+.20*min(t,2.5);
        float returnX=x-.38*smoothstep(.83,2.70,freeTime);
        float frozenA=.024*sin(q.x*3.9+.16*min(t,2.5))+.090*q.x*q.x;
        float bend=-.068*smoothstep(.83,2.70,freeTime)*exp(-pow((q.x-returnX)/.21,2.));
        float lineB=frozenA+.042+.019*sin(q.x*3.7)+bend;
        float first=exp(-abs(q.y-frozenA)*366.)+.31*exp(-abs(q.y-frozenA)*85.);
        float second=exp(-abs(q.y-lineB)*338.)+.23*exp(-abs(q.y-lineB)*74.);
        float driver=1.-smoothstep(.0,.48,freeTime);
        float survive=1.-smoothstep(3.13,4.16,freeTime);
        float slip=smoothstep(.81,1.42,freeTime)*(1.-smoothstep(2.7,3.75,freeTime));
        float blue=exp(-abs(q.x-x)*5.);
        float gold=exp(-abs(q.x-returnX)*5.);
        c+=driver*vec3(.14,.38,.99)*first*(.28+.63*blue+impulse*blue);
        c+=survive*vec3(.96,.65,.37)*second*(.19+gold*(.74+impulse+.55*slip));
        c+=driver*(.31+impulse)*exp(-length(vec2((q.x-x)*.67,q.y-frozenA))*28.)*vec3(.39,.62,.98);
        c+=survive*(.27+impulse+.5*slip)*exp(-length(vec2((q.x-returnX)*.76,q.y-lineB))*33.)*vec3(.99,.83,.60);
        return c+exp(-t*4.6)*vec3(.39,.32,.24);
    }
    c+=gain*wear*(vec3(.20,.36,.91)*ridge*(.22+.94*focus)+
       vec3(.88,.72,.46)*ghost*(.22+.60*focus)*(1.-ease*.77));
    float trace=exp(-length(vec2((q.x+.26-.076*t)*.60,q.y-a))*28.);
    c+=gain*trace*vec3(.84,.74,.58);
    c+=gain*exp(-abs(q.y-a+.014)*27.)*focus*vec3(.066,.099,.187);
    return c;
}
vec3 phosphor(vec2 v){
    vec2 r=vec2(1./480.,1./360.);
    vec3 raw=texture(grains,v).rgb;
    vec3 haze=vec3(0);
    for(int j=0;j<12;j++){
        float a=float(j)*2.39996;
        vec2 delta=vec2(cos(a),sin(a))*sqrt(float(j)+.5)*1.04*r;
        haze+=texture(grains,v+delta).rgb/12.;
    }
    float light=kind==2?1.52:(kind==6?2.19:1.83);
    vec3 c=1.-exp(-(raw+(.45*haze))*light);
    if(kind==4)c+=vec3(.059,.079,.056)*(.55+.45*exp(-3.*length(v-.5)));
    if(kind==6)c+=vec3(.029,.021,.032);
    if(kind==2)c+=vec3(.012,.014,.038);
    return c;
}
void main(){
    vec2 p=(uv-.5)*vec2(1.3333,1.);
    float t=exposure,k=float(passNo);
    vec3 c=vec3(.006,.003,.010);
    if(kind==1)c=bank(p,t,k);
    else if(kind==2||kind==4||kind==6)c=phosphor(uv);
    else if(kind==3)c=salt(p,t,k);
    else if(kind==5)c=fringe(p,t,k);
    else if(kind==7)c=slit(p,t,passNo==0);
    else if(kind==8)c=ember(p,t);
    frag=vec4(c,1.);
}
