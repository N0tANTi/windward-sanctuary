#version 330
in vec2 uv;
out vec4 frag;
uniform sampler2D flower,imprint;
uniform float seconds;
uniform int take;
const float halfHeight=.70;
const vec3 hinge=vec3(0.,0.,.038);
const vec3 keyLight=vec3(.48,-.42,.77);

float hash(vec2 p){
    vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float bell(float x,float width){float q=x/width;return exp(-min(70.,q*q));}
float angle(){
    return 3.00-.25*smoothstep(.7,3.32,seconds)-1.95*smoothstep(3.05,6.60,seconds)
               -.65*smoothstep(6.80,9.55,seconds);
}
struct Leaf {vec3 axis,normal; float side;};
Leaf sheet(bool left,float a){
    Leaf l;l.axis=left?vec3(-cos(a),0.,sin(a)):vec3(1,0,0);
    l.normal=left?vec3(sin(a),0.,cos(a)):vec3(0,0,1);l.side=float(left);
    return l;
}
float bend(vec2 p,float side){
    float x=clamp(p.x,0.,1.1), y=p.y;
    float turn=sin(3.05*x);
    return x*x*(.013+.028*sin(y*4.2+side*1.8))+.035*turn*exp(-9.*x)
        +.014*turn*sin(5.6*y+side)+.012*x*bell(y-.51,.19);
}
float distanceToSheet(vec3 eye,vec3 ray,Leaf l,out vec2 pos){
    float den=dot(ray,l.normal);
    pos=vec2(-1.);
    if(abs(den)<.025)return 100.;
    float t=dot(hinge-eye,l.normal)/den;
    for(int i=0;i<3;i++){
        vec3 d=eye+t*ray-hinge;
        pos=vec2(dot(d,l.axis),d.y);
        t+=(bend(pos,l.side)-dot(d,l.normal))/den;
    }
    vec3 d=eye+t*ray-hinge;
    pos=vec2(dot(d,l.axis),d.y);
    float edge=.0009*sin(281.*pos.y)+.0006*sin(519.*pos.y);
    return (t>.0002 && pos.x>=0. && pos.x<=1.+edge && abs(pos.y)<halfHeight+edge)?t:100.;
}
vec3 desk(vec2 p){
    float wood=noise(p*vec2(5.,90.)+.68*noise(p*3.))*.60+.40*noise(p*vec2(19.,310.));
    float patch=bell(p.x+.44*p.y+.45,1.12);
    return vec3(.026,.047,.061)+vec3(.080,.118,.132)*patch*(.35+.78*wood);
}
float fibre(vec2 p){
    float fine=noise(p*vec2(88.,480.)+1.6*noise(p*27.));
    float cross=noise(p*vec2(541.,153.)+noise(p*37.));
    return .60*fine+.40*cross;
}
vec3 emulsion(vec2 p,vec3 n,vec3 hit,Leaf l,bool inside,float shadow){
    float grain=fibre(p);
    float broad=noise(p*8.3)+.45*noise(p*24.);
    float edge=min(min(p.x,1.-p.x),halfHeight-abs(p.y));
    float crease=bell(p.x,.031);
    float laid=bell(sin(495.*p.y+1.6*noise(p*27.)),.31);
    float chain=bell(sin(p.x*19.+.6),.062);
    float surface=.94+.16*(broad-.72)+.29*(grain-.5)-.029*laid-.030*chain;
    vec3 stock=mix(vec3(.645,.605,.506),vec3(.49,.43,.33),float(!inside)*.74);
    stock=mix(stock,vec3(.45,.34,.24),.26*bell(edge,.035));
    vec2 at=vec2(p.x,.5+p.y/(2.*halfHeight));
    vec4 petal=texture(flower,at);
    float shadowPetal=textureLod(flower,at-vec2(.0038,.003),2.4).a;
    if(l.side<.5){
        stock*=1.-.44*shadowPetal;
        vec3 pigment=petal.rgb*(.95+.12*grain);
        stock=mix(stock,pigment,petal.a);
    }else{
        // Only the high-pressure ridges and the disk transfer much pigment.
        // Raised fibres break the impression where the opposite petal was thin.
        float contact=texture(imprint,at).r;
        float stain=(1.30*contact+.10*petal.a)*(.71+.36*grain);
        vec3 dye=mix(vec3(.37,.218,.224),vec3(.48,.328,.177),smoothstep(.024,.115,petal.g-petal.b));
        stock=mix(stock,dye,clamp(stain*(inside?1.14:.16),0.,.81));
    }
    stock*=surface;
    float diffuse=max(0.,dot(n,keyLight));
    float stripe=hit.x-.45*hit.y+.14*sin(seconds*.36);
    float sky=.45+.54*bell(stripe+.02,1.04);
    sky*=1.-.28*bell(stripe+.57,.069);
    float reveal=smoothstep(7.20,9.42,seconds);
    sky*=.78+.23*bell(stripe-.53+1.02*reveal,.42);
    vec3 light=vec3(.27,.34,.395)+vec3(.77,.695,.57)*diffuse*sky*shadow;
    light+=vec3(.10,.078,.049)*reveal*bell(stripe+.49,.48);
    vec3 color=stock*light;
    color*=1.-(.39+.18*l.side)*crease;
    color+=vec3(.22,.21,.16)*bell(edge-.0015,.0028)*shadow;
    return color;
}
vec3 expose(vec3 o,vec3 ray,float a){
    Leaf left=sheet(true,a),right=sheet(false,a);
    vec2 pL,pR;
    float tL=distanceToSheet(o,ray,left,pL),tR=distanceToSheet(o,ray,right,pR);
    float t=min(tL,tR);
    vec3 hit;
    if(t>=99.){
        hit=o-ray*(o.z/ray.z);
        vec3 col=desk(hit.xy);
        vec2 shadowAt;
        float cast=min(distanceToSheet(hit+vec3(0,0,.001),keyLight,left,shadowAt),
                       distanceToSheet(hit+vec3(0,0,.001),keyLight,right,shadowAt));
        return col*mix(.51,1.,smoothstep(0.,1.2,cast));
    }
    bool chooseLeft=tL<tR;
    Leaf l=chooseLeft?left:right;
    vec2 p=chooseLeft?pL:pR;
    hit=o+ray*t;
    float h=bend(p,l.side);
    float du=(bend(p+vec2(.003,0),l.side)-h)/.003;
    float dv=(bend(p+vec2(0,.003),l.side)-h)/.003;
    vec3 n=normalize(l.normal-du*l.axis-dv*vec3(0,1,0));
    bool inside=dot(n,ray)<0.;
    if(!inside)n=-n;
    vec2 shadowAt;
    float block=distanceToSheet(hit+.002*n,keyLight,chooseLeft?right:left,shadowAt);
    float shadow=block<99.?.31:1.;
    return emulsion(p,n,hit,l,inside,shadow);
}
void main(){
    float a=angle();
    vec3 target,offset;
    float extent,roll;
    if(take==0){
        target=vec3(.66,-.11,.078);
        offset=vec3(1.65,.76,.48);extent=.83;roll=.86;
    }else if(take==1){
        float drift=smoothstep(3.80,5.10,seconds);
        target=vec3(.592-.031*drift,-.335+.013*drift,.040);
        offset=vec3(.76,.43,2.44);extent=.323-.015*drift;roll=.27;
    }else{
        target=vec3(.048,-.060,.068);
        offset=vec3(.32,.66,2.68);extent=1.71;roll=-.135;
    }
    vec3 forward=-normalize(offset);
    vec3 right=normalize(cross(vec3(0,1,0),-forward)),down=cross(right,forward);
    vec2 q=(uv-.5)*vec2(1.33333,1.);
    q=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*q;
    vec3 o=target+offset,ray=normalize(-offset+extent*(q.x*right+q.y*down));
    vec3 color=expose(o,ray,a);
    frag=vec4(clamp(color,0.,1.),1.);
}
