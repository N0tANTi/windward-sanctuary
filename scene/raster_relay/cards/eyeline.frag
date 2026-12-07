#version 330
in vec2 uv;
out vec4 frag;
uniform sampler2D firstArt,secondArt,discPrint;
uniform vec2 artAspect,matchPoint;
uniform float local;
uniform int scene;
const float wide=1.7777778, tau=6.2831853;
const vec3 cream=vec3(.96,.925,.834), plum=vec3(.088,.047,.124);

float randomAt(vec2 p){
    vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
}
float rag(float x){
    return .0055*sin(39.*x)+.0029*sin(96.*x+1.8)+.0017*sin(358.*x)+.0011*sin(855.*x);
}
float inside(float d){return 1.-smoothstep(-.001,.001,d);}
vec3 portrait(sampler2D image,float ar,vec2 iris,vec2 anchor,vec2 p,float width){
    vec2 st=iris+(p-anchor)*vec2(1.,ar/wide)*width;
    return texture(image,clamp(st,0.,1.)).rgb;
}
vec3 ink(vec3 c,vec2 p,float weight){
    vec2 cell=fract(mat2(.91,.414,-.414,.91)*p*vec2(305.,172.))-.5;
    float l=dot(c,vec3(.24,.62,.14));
    return c*(1.-weight*inside(length(cell)-.52*sqrt(clamp(1.-l,0.,1.))));
}
vec3 macro(sampler2D image,float ar,vec2 focus,vec2 p,float width){
    return portrait(image,ar,focus,matchPoint,p,width);
}
vec3 opening(vec2 p){
    float settle=smoothstep(-.35,2.70,local);
    float through=smoothstep(3.75,6.8,local);
    vec2 centre=matchPoint+vec2(1.10*(1.-settle),-.19*(1.-settle));
    float radius=mix(.47,.63,settle)*exp(3.05*through);
    vec2 q=(p-centre)*vec2(wide,1.)/radius;
    q.x/=mix(.62,1.,settle);
    float r=length(q),angle=atan(q.y,q.x);
    vec3 denji=ink(macro(firstArt,artAspect.x,vec2(.448,.248),p,.56-.13*settle),p,.16);
    float sweep=exp(-abs(p.x-(.96-.61*settle)+.18*(p.y-.45))*27.);
    denji+=vec3(.60,.42,.17)*sweep*(1.-through);
    vec3 reze=ink(macro(secondArt,artAspect.y,vec2(.441,.285),p,.38+.055*through),p,.13);
    vec3 c=denji*(1.-.32*exp(-abs(r-1.)*20.));
    float spin=1.35*settle+1.70*through+.105*local;
    vec2 sp=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*q;
    vec4 label=texture(discPrint,.5+.5*sp);
    float blade=pow(.5+.5*cos(3.*angle-spin+.7*r),7.);
    vec3 spectrum=.51+.49*cos(2.4*angle+.49*spin+2.2*r+vec3(.0,2.0,4.2));
    vec3 steel=mix(vec3(.27,.29,.34),vec3(.80,.79,.72),.48+.42*cos(angle*2.+.7));
    steel+=spectrum*(.11+.74*blade)+.035*sin(r*848.)+.013*sin(r*1287.);
    steel=mix(steel,label.rgb,label.a);
    steel=mix(steel,vec3(.74,.74,.74),inside(r-.255));
    steel=mix(steel,plum,inside(abs(r-.191)-.012));
    steel=mix(steel,cream,inside(abs(r-.995)-.006));
    c=mix(c,steel,inside(r-1.));
    c=mix(c,reze,inside(r-.164));
    return c;
}

vec3 purplePage(vec2 p,float b){
    vec3 a=macro(firstArt,artAspect.x,vec2(.695,.258),p,.95-.12*smoothstep(-2.,0.,b));
    float l=dot(a,vec3(.28,.54,.18));
    return ink(mix(a,mix(vec3(.071,.026,.122),vec3(.82,.58,.91),smoothstep(.065,.68,l)),.48),p,.20);
}
float seam(float x){return matchPoint.y+.055*(x-matchPoint.x)+rag(x);}
vec3 slit(vec2 p){
    float b=local-2.;  // One uncut violet portrait runs through the first tear.
    if(b<=0.)return purplePage(p,b);
    float cut=smoothstep(-.01,.42,b),fly=smoothstep(.50,2.55,b);
    float tip=mix(-.13,1.16,cut);
    float reach=1.-smoothstep(tip-.034,tip+.025,p.x);
    float gap=reach*.073*smoothstep(0.,.40,b);
    vec3 under=macro(secondArt,artAspect.y,vec2(.696,.200),p,.43+.25*fly+.025*max(0.,b-2.55));
    under=ink(under,p,.22);
    vec3 c=under;
    for(int i=0;i<2;i++){
        float side=i==0?-1.:1.;
        vec2 motion=vec2(side*(1.15+(i==0?.09:0.))*fly,side*(gap+.21*fly));
        vec2 q=p-motion;
        float angle=side*.105*fly;
        q=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*(q-matchPoint)+matchPoint;
        float d=side*(q.y-seam(q.x));
        float bounds=min(min(q.x,1.-q.x),min(q.y,1.-q.y));
        float mask=smoothstep(-.001,.001,min(d,bounds));
        vec3 page=purplePage(q,b);
        float exposed=reach*smoothstep(-.02,.15,b);
        float fibre=.007+.004*sin(q.x*920.)+.002*sin(q.x*1820.);
        page=mix(page,cream,(1.-smoothstep(fibre,fibre+.003,d))*exposed);
        float shadow=exp(-max(0.,-d)*57.)*(1.-mask)*smoothstep(0.,.03,b)*inside(-bounds);
        c=mix(c,plum,.37*shadow);
        c=mix(c,page,mask);
    }
    if(b<.50)c=mix(purplePage(p,b),c,reach);
    c+=vec3(.24,.21,.18)*exp(-abs(p.x-tip)*89.-abs(p.y-seam(p.x))*235.);
    return c;
}
void main(){
    vec3 c;
    if(scene==0)c=opening(uv);
    else if(scene==1)c=slit(uv);
    else{
        c=ink(macro(secondArt,artAspect.y,vec2(.441,.285),uv,.64),uv,.18);
        c=mix(c,plum,.72*(1.-smoothstep(.02,.49,uv.x)));
    }
    c+=(randomAt(floor(uv*vec2(1920.,1080.)))-.5)*.024;
    frag=vec4(clamp(c,0.,1.),1.);
}
