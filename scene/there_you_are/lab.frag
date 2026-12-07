#version 330
in vec3 wp,wn;
in vec2 uv;
flat in int material;
uniform vec3 eye;
uniform sampler2D legends;
uniform sampler2D shadowMap;
uniform mat4 lightProj;
uniform vec3 lamp;
uniform float time;
out vec4 frag;
const vec3 paint[13]=vec3[13](
 vec3(.80,.76,.62),vec3(.48,.65,.58),vec3(.105,.149,.15),vec3(.60,.65,.64),
 vec3(.36,.132,.058),vec3(.047,.054,.052),vec3(.81,.48,.14),vec3(.65,.16,.081),
 vec3(.85,.98,.89),vec3(.19,.32,.31),vec3(.13,.28,.51),vec3(.21,.26,.25),vec3(.38,.23,.13));
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*4375.5453);}
void main(){
    if(uv.x>=0. && texture(legends,uv).r<.37)discard;
    vec3 N=normalize(wn),V=normalize(eye-wp);
    N=dot(N,V)<0.?-N:N;
    vec3 R=reflect(-V,N);
    vec3 L=normalize(lamp-wp);
    vec4 shadowClip=lightProj*vec4(wp,1.);
    vec3 shadowUV=shadowClip.xyz/shadowClip.w*.5+.5;
    float shade=0.;
    if(shadowClip.w>0. && all(greaterThan(shadowUV,vec3(0))) && all(lessThan(shadowUV,vec3(1)))){
        for(int j=0;j<12;j++){
            float angle=float(j)*2.39996;
            vec2 off=vec2(cos(angle),sin(angle))*.0022*sqrt(float(j)+.2);
            shade+=step(texture(shadowMap,shadowUV.xy+off).r+.00016,shadowUV.z)/12.;
        }
    }
    vec3 base=paint[material];
    float diffuse=.35+.62*max(dot(N,L),0.)+.20*max(dot(N,normalize(vec3(1,-.3,.1))),0.);
    vec3 col=base*diffuse*vec3(.97,1.01,1.02);
    float grit=hash(floor((wp.xz+wp.y*.67)*480.));
    col*=.976+.048*grit;
    if(material==3){
        float stripe=pow(max(0.,cos(R.x*6.+R.y*4.+R.z*3.)),9.);
        float panel=.62*pow(max(0.,dot(reflect(-L,N),V)),8.);
        col=base*(.42+.24*R.z+.63*stripe+panel+.18*pow(1.-max(0.,dot(N,V)),3.));
        col+=.011*vec3(.8,1.,1.12)*sin(wp.z*540.+wp.x*164.);
    }
    if(material==4){
        float rings=sin(length(dFdx(wp))*510.+wp.z*842.+wp.x*360.);
        col*=.94+.07*rings;
    }
    if(material==6||material==7||material==10){
        float lens=pow(max(0.,dot(reflect(-L,N),V)),13.);
        col+=vec3(1,.86,.6)*lens*.42;
    }
    if(material==8){
        col=base*(wp.z>3.?1.20:.85+.10*sin(wp.x*45.+time*4.));
    }
    if(wp.z<.018 && wn.z>.8){
        float refl=exp(-abs(sin(wp.x*1.84+wp.y*.17))*9.);
        col+=vec3(.115,.14,.145)*refl;
    }
    if(material!=8)col*=1.-shade*.45;
    col=mix(col,vec3(.30,.39,.39),min(.25,length(eye-wp)*.015));
    frag=vec4(col,1.);
}
