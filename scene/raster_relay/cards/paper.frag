#version 330
in vec2 uv;
out vec4 frag;
uniform sampler2D picture;
uniform vec4 crop;
uniform vec3 ink, stock;
uniform vec2 size;
uniform float time, tilt, alpha, intensity;
uniform int kind;
const vec2 aspect=vec2(1.7777778,1.);
const float pi=3.14159265;

float hash(vec2 p){
    vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
}
float inside(float dist){float aa=max(.0001,fwidth(dist));return 1.-smoothstep(-aa,aa,dist);}
float box(vec2 p,vec2 halfSize,float r){
    vec2 d=abs(p)-halfSize+r;
    return length(max(d,0.))+min(max(d.x,d.y),0.)-r;
}
float luma(vec3 c){return dot(c,vec3(.26,.59,.15));}
vec3 foil(float v){return .56+.44*cos(6.283*(v+vec3(0.,.64,.30)));}

void main(){
    vec2 p=uv-.5;
    if(kind==0){
        vec3 c=stock;
        float grain=hash(floor(gl_FragCoord.xy*.74))-.5;
        c+=.020*grain;
        // Offset short segments like marks left by a printing registration jig.
        vec2 pos=uv*aspect;
        for(int j=0;j<10;j++){
            float k=float(j);
            vec2 a=vec2(hash(vec2(k,7.)),hash(vec2(k,9.)))*aspect;
            float len=.07+.32*hash(vec2(k,11.));
            float d=box(pos-a,vec2(len,.00038),0.);
            float stem=box(pos-(a+vec2(len,-.034)),vec2(.00038,.034),0.);
            c=mix(c,ink,inside(min(d,stem))*.25);
        }
        float radius=length((uv-vec2(.76,.50))*aspect);
        float arc=inside(abs(radius-.52)-.0011)*step(-.82,sin(atan(p.y,p.x)*2.+.6));
        c=mix(c,ink,arc*.19);
        vec2 dotGrid=mod(pos*183.,1.)-.5;
        float dots=inside(length(dotGrid)-.12)*smoothstep(.20,1.,uv.x)*smoothstep(.50,.9,uv.y);
        c=mix(c,ink,dots*.20);
        frag=vec4(c,1.);return;
    }
    if(kind==4){frag=texture(picture,uv);frag.a*=alpha;return;}
    if(kind==5){
        vec2 q=p*size*aspect;
        float a=mod(atan(q.y,q.x)-tilt+6.283,6.283);
        float mask=inside(abs(length(q)-size.y*.41)-size.y*.064)*step(.92,a);
        frag=vec4(ink,mask*alpha);return;
    }
    if(kind==6){
        vec2 q=uv*vec2(4.,1.);
        float x=q.x-abs(q.y-.5)*.78;
        float mask=inside(abs(fract(x)-.50)-.265)*step(.0,x)*step(x,3.99);
        frag=vec4(ink,mask*alpha);return;
    }
    if(kind==7){
        vec2 q=p*aspect;
        float radius=length(q),a=atan(q.y,q.x)+tilt;
        float spikes=pow(max(.0,cos(a*9.+sin(a*3.)*1.8)),9.);
        float reach=.068+spikes*(.22+.30*(.5+.5*cos(a*4.)));
        frag=vec4(ink,inside(radius-reach)*alpha);return;
    }
    vec2 local=p*vec2(size.x*aspect.x/size.y,1.);
    vec2 halfSize=vec2(size.x*aspect.x/size.y,1.)*.5;
    if(kind==3){
        float d=box(local,halfSize*.89,.025);
        frag=vec4(.025,.018,.030,(1.-smoothstep(-.028,.052,d))*.42*alpha);return;
    }
    // A narrow dark mat and a separate foil edge keep the faces uncoated.
    bool card=kind==1;
    float mat=card?.0105:0.;
    vec2 imgUV=(uv-.5)/(1.-2.*mat)+.5;
    vec3 c=texture(picture,crop.xy+clamp(imgUV,0.,1.)*crop.zw).rgb;
    if(kind==8){
        float val=luma(c);
        float halftone=sin(gl_FragCoord.x*1.2+gl_FragCoord.y*.65);
        c=mix(ink,stock,smoothstep(.1,.9,val+halftone*.065));
    }
    float d=box(local,halfSize,card?.015:.0001);
    float m=inside(d+.00085);
    if(card){
        float stripe=uv.x*.78+uv.y*.37-fract(time*.42+tilt*.46)*1.55+.19;
        float light=exp(-stripe*stripe/.0038);
        float iridescence=.5+.5*sin(4.*uv.y+3.*uv.x+tilt*2.+time);
        vec3 spectrum=foil(iridescence);
        float lum=luma(c);
        float borderField=smoothstep(.22,.48,max(abs(p.x),abs(p.y)));
        float facets=.5+.5*sin(uv.x*84.+floor(uv.y*34.)*2.31);
        float coat=light*(.035+.095*lum+borderField*facets*.28);
        c+=intensity*coat*mix(vec3(1.),spectrum,.61);
        float edgeTone=smoothstep(-.013,-.008,d);
        vec3 bevel=mix(ink,spectrum,.30+.53*light);
        c=mix(c,vec3(.085,.076,.099),edgeTone);
        c=mix(c,bevel,inside(abs(d+.0052)-.0021));
        c+=.24*light*inside(d+.001)*smoothstep(-.018,-.006,d);
    }
    frag=vec4(c,m*alpha);
}
