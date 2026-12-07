#version 330
in vec2 uv;
out vec4 frag;
uniform sampler2D negative,letters;
uniform int frame,kind;
uniform float age;
const vec2 res=vec2(480,360);
float hash(vec2 p){
    vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
vec3 decode(vec2 p,float electronic){
    // The spot is neither a nearest-neighbour square nor a full-resolution blur.
    vec2 q=p*res-.5;
    vec2 lo=floor(q);
    vec2 w=smoothstep(vec2(.17,.23),vec2(.86,.82),fract(q));
    return texture(negative,(lo+w+.5)/res).rgb;
}
float luminance(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec3 composite(vec2 p,float crt){
    vec2 dx=vec2(1./res.x,0.);
    vec3 a=decode(p,crt),b=decode(p-dx,crt),c=decode(p-2.2*dx,crt),d=decode(p+dx,crt);
    float y=.70*luminance(a)+.16*luminance(b)+.14*luminance(d);
    vec3 low=.31*a+.34*b+.25*c+.10*d;
    // Delayed chroma and a small echo of the luma transition.
    vec3 video=y+(low-luminance(low))*(crt>.5?.94:.86);
    video+=.055*(luminance(a)-luminance(c));
    return video;
}
void main(){
    float f=float(frame),crt=float(kind==3||kind==5);
    float black=float(kind==4);
    vec2 p=uv;
    vec2 center=p-.5;
    float gate=floor(f*.52);
    p+=vec2(noise(vec2(gate*.16,19.))-.5,noise(vec2(gate*.13,31.))-.5)*.0029*(1.-black);
    p.x+=(noise(vec2(floor(p.y*235.)*.33,gate))-.5)*(.00052+.00066*crt);
    p+=center*dot(center,center)*(.003+.024*crt);
    vec3 c=composite(p,crt);
    float y=luminance(c);
    float v=1.-(.65+.23*crt)*pow(length(center*1.29),2.4);
    if(kind==6||kind==7||kind==8||kind==9){
        // Faded outdoor reversal stock: olive shadows, a warm shoulder and
        // cyan loss well before the darks have become completely black.
        c=mix(vec3(y)*vec3(.95,1.03,.96),c,.83);
        c=pow(max(c-vec3(.019,.017,.02),0.)*1.11,vec3(1.09,1.10,1.13));
        if(kind==8)c*=vec3(1.03,.955,.88);
        if(kind==9)c=mix(c,vec3(y)*vec3(.64,.78,.81),.32);
    }else if(kind==2){
        c=mix(c,vec3(y)*vec3(.83,1.03,.92),.40);
        c=pow(c,vec3(.88))*.92;
    }
    float coarse=noise(p*vec2(181,147)+gate*23.)-.5;
    float fine=hash(floor(uv*vec2(912,696))+f*77.)-.5;
    float row=hash(vec2(floor(uv.y*357.),gate))-.5;
    float scan=.5+.5*cos(p.y*360.*6.2831853);
    c*=v*(1.-scan*(.034+.15*crt))*(.987+.026*noise(vec2(gate*.42,5.)));
    c+=(fine*.068+coarse*.052+row*.023)*(.13+sqrt(clamp(y,0.,1.)))*(1.-black);
    c+=vec3(.010,.003,.014)*(.70+.5*noise(p*4.+gate*.026));
    if(kind!=4){
        float column=hash(vec2(floor(f/11.),43.));
        float scratch=(1.-smoothstep(.00028,.00095,abs(p.x-column)))*step(.967,hash(vec2(floor(f/11.),85.)));
        c+=scratch*.105*(.35+noise(vec2(p.y*21.,gate)));
    }
    // Character ROM is 384 × 288. Phosphor cores, red scatter and a faint
    // reflected highlight are sampled independently from camera stock.
    vec2 grid=vec2(384.,288.),unit=1./grid;
    vec2 at=uv+vec2(.00026*sin(f*.37),0);
    float m=texture(letters,at).r;
    float red=.40*m+.28*texture(letters,at-vec2(unit.x*.89,0)).r+
              .20*texture(letters,at-vec2(1.62*unit.x,.34*unit.y)).r+
              .12*texture(letters,at+vec2(.70*unit.x,0)).r;
    float hot=texture(letters,at+vec2(.21*unit.x,.38*unit.y)).r;
    float speck=.80+.25*noise(at*grid*vec2(1.8,3.3)+vec2(0,gate*.015));
    float rowlight=.91+.09*cos(at.y*grid.y*6.2831853);
    float shadow=texture(letters,at-vec2(.55,.74)*unit).r;
    float cap=max(0.,m-texture(letters,at-vec2(.10,.84)*unit).r);
    float phosphor=noise(at*grid*vec2(1.7,.79)+vec2(.05*gate,0));
    c*=1.-.50*max(shadow,m);
    c+=vec3(.66,.17,.043)*red+speck*rowlight*(m*vec3(.39,.44,.168)+hot*vec3(.21,.20,.103));
    c+=cap*vec3(.09,.27,.42)*(.48+.75*phosphor);
    c+=m*vec3(.035,.097,.138)*(phosphor-.42);
    frag=vec4(clamp(c,0.,1.),1.);
}
