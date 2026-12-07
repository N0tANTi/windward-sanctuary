#version 330
in vec2 uv;
out vec4 frag;
uniform sampler2D picture,phoneShell;
uniform vec4 crop;
uniform vec2 size;
uniform vec3 ink;
uniform float time,seed,grade,softness,opacity;
uniform int material;
const vec3 cream=vec3(.955,.918,.817);
const vec3 coal=vec3(.055,.045,.071);
const float tau=6.2831853;
float hash(vec2 p){vec3 v=fract(vec3(p.xyx)*.1031);v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float edge(float d){float a=max(.0002,fwidth(d));return 1.-smoothstep(-a,a,d);}
float lumin(vec3 a){return dot(a,vec3(.26,.59,.15));}
float tear(float x){return .012*noise(vec2(x*13.,seed))+.009*noise(vec2(x*70.,seed))+.005*noise(vec2(x*480.,seed));}
vec3 printArt(vec3 a,vec2 st){
    float lum=lumin(a);
    float dotMask=length(fract(mat2(.91,.41,-.41,.91)*st*vec2(310.,390.))-.5);
    float dots=edge(dotMask-.57*sqrt(max(0.,1.-lum)));
    vec3 mono=mix(coal,mix(cream,ink,.63),smoothstep(.065,.94,lum));
    vec3 c=mix(a,mono,clamp(grade,0.,1.));
    c*=1.-(.075+.17*max(grade,0.))*dots;
    if(grade<0.)c=mix(c,mix(ink,coal,smoothstep(.10,.86,lum)),min(1.,-grade));
    return c;
}
void main(){
    vec2 p=uv, st=crop.xy+p*crop.zw;
    vec4 a=texture(picture,st,softness);
    float grain=hash(floor(p*vec2(1460.,1230.))+seed)-.5;
    vec3 c=printArt(a.rgb,st);
    float alpha=1.;
    if(material==0||material==4){
        vec2 d=min(p,1.-p);
        float dx=d.x*size.x*1.77778/size.y;
        float rugged=min(dx-tear(p.y),d.y-tear(p.x))*size.y;
        alpha=edge(.001-rugged);
        vec3 paper=mix(cream,vec3(.70,.63,.52),noise(p*210.));
        c=mix(paper,c,smoothstep(.002,.0065,rugged));
        if(material==4){
            float rails=step(d.x,.054);
            c=mix(c,coal,rails);
            vec2 hole=abs(vec2(d.x-.026,fract(p.y*9.)-.5));
            alpha*=1.-edge(hole.x-.012)*edge(hole.y-.24);
            c+=ink*.34*edge(abs(d.x-.057)-.0012);
        }
    }else if(material==1){
        alpha=a.a;
        c=mix(a.rgb,c,.65);
    }else if(material==2){
        c=mix(coal,a.rgb,.61)+grain*.035;
    }else if(material==3){
        vec2 q=(p-.5)*2.;
        float r=length(q),ang=atan(q.y,q.x);
        alpha=edge(r-.988)*(1.-edge(r-.102));
        vec3 spectrum=.52+.48*cos(ang*2.+r*4.-time*.37+vec3(0.,2.1,4.35));
        float reflection=pow(max(0.,cos(ang*3.-time*.41)),6.);
        c=mix(vec3(.32,.32,.36),vec3(.74,.72,.71),.5+.5*sin(ang*2.+.6));
        c+=spectrum*(.12+.67*reflection)+.042*sin(r*1140.);
        float label=edge(r-.64);
        c=mix(c,printArt(a.rgb,st),label);
        c=mix(c,cream,edge(abs(r-.635)-.009));
        c=mix(c,vec3(.64,.59,.60),edge(r-.216));
        c=mix(c,coal,edge(abs(r-.159)-.018));
        c=mix(c,cream,edge(abs(r-.981)-.004));
    }else if(material==5){
        float rip=tear(p.y*3.)*1.9;
        alpha=edge(rip-min(p.x,1.-p.x))*(.59+.13*noise(p*16.));
        c=mix(cream,ink,.33)+.08*sin(p.y*600.)+.06*grain;
        c+=.24*edge(abs(p.y-.067)-.014);
    }else if(material==6){
        vec4 shell=texture(phoneShell,p,softness);
        vec2 s=(p-vec2(.105,.144))/vec2(.79,.348);
        vec3 display=texture(picture,crop.xy+clamp(s,0.,1.)*crop.zw,softness).rgb;
        display=printArt(display,s)*(.96+.04*sin(s.y*640.));
        display+=.11*exp(-abs(s.x+s.y*.45-.45-.15*sin(time))*8.);
        float screen=edge(max(abs(s.x-.5),abs(s.y-.5))-.498);
        c=mix(shell.rgb,display,screen);alpha=max(shell.a,screen);
    }else if(material==7){
        c=coal;alpha=a.a*.44;
    }else if(material==8){
        // Long hand-painted speed marks. The centre stays clear around the eyes.
        vec2 q=(p-.5)*vec2(1.7778,1.);float r=length(q);
        float lane=fract(atan(q.y,q.x)/tau+.5)*157.;
        float k=floor(lane),v=hash(vec2(k,seed));
        float tip=.18+.78*v-.08*sin(time*3.+k);
        float m=edge(abs(fract(lane)-.5)-clamp((r-tip)*1.7,0.,.39));
        c=ink;alpha=m*smoothstep(tip,tip+.09,r);
    }
    frag=vec4(clamp(c+.018*grain,0.,1.),alpha*opacity);
}
