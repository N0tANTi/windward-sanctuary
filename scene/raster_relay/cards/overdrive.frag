#version 330
in vec2 uv;
out vec4 frag;
uniform sampler2D firstArt, secondArt;
// The first two values locate the subject in the source, the third sets
// its displayed width, and the fourth is the source width / height.
uniform vec4 cameraA,cameraB;
uniform vec3 spot,other;
uniform int mode;
uniform float beat,local,hit,progress;

const float aspect=1.7777778;
const float tau=6.2831853;
const vec3 black=vec3(.066,.056,.083);
const vec3 ivory=vec3(.96,.93,.83);
float hash(float n){return fract(sin(n*64.193+36.17)*4197.631);}
float luma(vec3 c){return dot(c,vec3(.26,.59,.15));}
float inked(float d){float aa=max(.0001,fwidth(d));return 1.-smoothstep(-aa,aa,d);}
float paper(vec2 p){
    vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
}
vec3 art(sampler2D image,vec4 cam,vec2 anchor,vec2 p){
    vec2 st=cam.xy+(p-anchor)*vec2(1.,cam.w/aspect)/cam.z;
    return texture(image,clamp(st,vec2(.001),vec2(.999))).rgb;
}
float screenDot(vec2 pixel,float shade){
    vec2 q=mat2(.918,.397,-.397,.918)*pixel*.155;
    float rad=.66*sqrt(clamp(shade,0.,1.));
    return 1.-smoothstep(rad-.10,rad+.10,length(fract(q)-.5));
}
vec3 printed(vec3 source,vec3 lo,vec3 hi,float amount){
    float v=luma(source), dots=screenDot(gl_FragCoord.xy,1.-v);
    return mix(mix(lo,hi,smoothstep(.05,.96,v)),mix(hi,lo,dots),amount);
}
float speedInk(vec2 p,vec2 anchor,float t){
    vec2 q=(p-anchor)*vec2(aspect,1.);
    float r=length(q), a=atan(q.y,q.x)/tau+.5;
    float lane=floor(a*211.);
    float brush=abs(fract(a*211.)-.5);
    float start=.22+.75*hash(lane+19.)-.08*t;
    float end=start+.04+.54*hash(lane+61.);
    float width=.06+.36*smoothstep(start,end,r);
    return inked(brush-width)*smoothstep(start,start+.09,r)*(1.-smoothstep(end,end+.07,r));
}
float rag(float y){
    return .009*sin(y*62.)+.005*sin(y*199.)+.003*(hash(floor(y*763.))-.5);
}
void main(){
    vec2 p=uv;
    vec3 c=black;
    float row=floor(p.y*29.);
    float kick=hit*(hash(row+3.)-.46)*.075;
    if(mode==0){
        // Two eye strips open at different speeds, then overlap like film leaders.
        float top=1.-smoothstep(.47,.49,p.y);
        float height=mix(.014,.187,smoothstep(.0,.60,progress));
        float mid=mix(.67,.345,top);
        p.x+=kick+(.5-top)*.12*(1.-progress);
        vec3 a=art(firstArt,cameraA,vec2(.50,.345),p);
        vec3 b=art(secondArt,cameraB,vec2(.49,.67),p);
        vec3 src=mix(b,a,top);
        vec3 plate=mix(printed(src,black,mix(other,spot,top),.37),src,.38+.53*progress);
        float shutter=inked(abs(p.y-mid)-height);
        c=mix(black+other*.025,plate,shutter);
        float border=inked(abs(abs(p.y-mid)-height)-.0014);
        c=mix(c,mix(other,spot,top),border);
    }else if(mode==1){
        // Character plates and drawings register along an angled paper edge.
        float seam=.43+.15*(p.y-.5)+.23*exp(-local*3.)-.025*progress;
        float edge=p.x-seam+rag(p.y)*.28;
        vec2 q=p+vec2(kick,.0);
        vec3 a=art(firstArt,cameraA,vec2(.225,.39),q);
        vec3 b=art(secondArt,cameraB,vec2(.723,.41),q);
        vec3 litho=printed(a,black,spot,.38);
        c=mix(mix(litho,a,.23),b,smoothstep(-.001,.001,edge));
        if(edge<0.){
            float floorInk=smoothstep(.51,.89,p.y);
            c=mix(c,black,floorInk*.87);
        }
        c=mix(c,ivory,inked(abs(edge)-.0036));
        c=mix(c,other,inked(abs(edge+.018)-.005));
        float edgeTicks=step(.56,fract(p.y*68.));
        c=mix(c,black,inked(abs(edge-.011)-.004)*edgeTicks);
    }else if(mode==2){
        // The light at the hand contracts to a single thin violet registration line.
        vec3 a=art(firstArt,cameraA,vec2(.55,.455),p+vec2(kick,0));
        vec3 b=art(secondArt,cameraB,vec2(.52,.46),p);
        float slats=.5+.5*sin(p.y*82.+p.x*7.+progress*7.);
        float sw=smoothstep(.24,.75,progress)*smoothstep(.25,.74,slats);
        c=mix(a,printed(b,black,other,.25),sw*.82);
        c=mix(c,printed(c,black,spot,.21),.18);
        float h=mix(.59,.0028,smoothstep(.66,.92,progress));
        float dist=abs(p.y-.465);
        c=mix(black*.53,c,inked(dist-h));
        c+=other*.52*exp(-abs(dist-h)*241.)*smoothstep(.50,.83,progress);
    }else if(mode==3||mode==6){
        vec2 q=p;
        float slide=sin(progress*tau)*.029+.083*hit;
        float seam=.475+.225*(.5-p.y)+slide;
        float edge=p.x-seam+rag(p.y);
        float fringe=exp(-abs(edge)*16.);
        q.x+=kick*(.25+fringe)+sign(edge)*fringe*hit*.058;
        vec3 a=art(firstArt,cameraA,vec2(.267,.41),q);
        vec3 b=art(secondArt,cameraB,vec2(.757,.41),q);
        if(mode==6){
            a=art(firstArt,cameraA,vec2(.51,.435),q);
            c=a;
        }else{
            c=mix(a,b,smoothstep(-.001,.001,edge));
            float torn=inked(abs(edge)-.006);
            c=mix(c,ivory,torn);
            c=mix(c,spot,inked(abs(edge+.012)-.0022));
            c=mix(c,other,inked(abs(edge-.012)-.0014));
        }
        float lines=speedInk(p,vec2(.50,.47),hit);
        c=mix(c,black,lines*(.31+.48*hit));
        float dots=screenDot(gl_FragCoord.xy,1.-luma(c));
        float vignette=smoothstep(.36,.88,length((p-.5)*vec2(1.35,1.)));
        c=mix(c,black,.27*dots*vignette);
        // Curved ink waves run across only the first few exposures of a hit.
        float r=length((p-vec2(.50,.47))*vec2(aspect,1.));
        float ripple=inked(abs(r-(1.-hit)*1.14)-.0045);
        c=mix(c,ivory,ripple*hit*.64);
    }else{
        vec2 q=(p-vec2(.5,.47))*vec2(aspect,1.);
        float r=max(.003,length(q)), a=atan(q.y,q.x);
        float band=fract(-log(r)*1.52+beat*.19);
        float ring=inked(abs(band-.47)-.018);
        float segment=.5+.5*sin(a*9.+beat*.17);
        c=mix(black*.45,other,.09+.09*segment);
        c+=spot*ring*mix(.22,.68,segment)*smoothstep(.06,.5,r);
        c=mix(c,ivory,speedInk(p,vec2(.5,.47),hit)*(.13+.25*hit));
    }
    c+=(paper(gl_FragCoord.xy+floor(beat*2.))-.5)*.023;
    frag=vec4(c,1.);
}
