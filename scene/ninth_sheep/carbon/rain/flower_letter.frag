#version 330
in vec2 uv;
out vec4 frag;
uniform sampler2D flower, imprint;
uniform float seconds;
uniform int take;

// A flat rostrum photograph. Both exposures use the same registration marks:
// the second exposure is the paper after the pressed specimen was lifted.
float hash(vec2 p){
    vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
    vec2 i=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
               mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float bell(float x,float width){
    float q=x/width;
    return exp(-min(70.,q*q));
}
vec3 timber(vec2 p){
    float grain=noise(p*vec2(7.,95.)+noise(p*3.2));
    return vec3(.026,.044,.054)+vec3(.066,.092,.101)*grain;
}

void main(){
    vec2 center=vec2(.625,.494);
    float span=.92, roll=-.08, focus=.38;
    if(take==0){
        float settle=smoothstep(1.40,2.76,seconds);
        center+=vec2(-.016,.010)*settle;
        focus=mix(3.85,.38,settle);
    }else if(take==1){
        float drift=smoothstep(3.88,4.92,seconds);
        center=vec2(.586-.015*drift,.381);
        span=.303; roll=.16; focus=.21;
    }else{
        center=vec2(.551,.681); span=1.33; roll=-.08;
    }
    vec2 field=(uv-.5)*vec2(1.333333,1.)*span;
    vec2 p=center+mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*field;
    vec2 at=p/vec2(1.,1.4);
    vec2 texel=1./vec2(textureSize(flower,0));
    float footprint=max(length(dFdx(at)/texel),length(dFdy(at)/texel));
    float baseLod=max(0.,log2(max(1.,footprint)));
    float lod=max(baseLod,focus+.73*abs(p.y-.45));

    // Laid stock: long translucent fibres, occasional chain lines, deckled edge.
    float broad=noise(p*6.9)+.42*noise(p*22.);
    float longFibre=noise(p*vec2(61.,440.)+.93*noise(p*41.));
    float crossFibre=noise(p*vec2(414.,113.));
    float fibre=.65*longFibre+.35*crossFibre;
    float laid=bell(sin(527.*p.y+1.4*noise(p*26.)),.30);
    float chain=bell(sin(16.*p.x+.73),.049);
    float fieldSharp=1.-.58*smoothstep(1.2,4.,focus);
    float tooth=.93+.12*(broad-.72)+fieldSharp*(.23*(fibre-.5)-.022*laid-.018*chain);
    float edge=1.214-p.x+.0034*(noise(vec2(57.*p.y,1.))-.5)
               +.0015*(noise(vec2(409.*p.y,4.))-.5);
    vec3 stock=mix(vec3(.60,.566,.474),vec3(.47,.384,.291),.38*bell(edge,.036))*tooth;

    vec4 specimen=textureLod(flower,at,lod);
    float contact=textureLod(imprint,at,max(baseLod,.62)).r;
    float reveal=take==2?smoothstep(7.57,8.93,seconds):0.;
    // A registered lap dissolve takes the opaque pigment away. The imprint
    // has its own pressure map, with gaps where the paper missed a vein.
    float deposit=clamp((1.48*contact+.095*specimen.a)*(.76+.42*fibre),0.,.88);
    vec3 ochre=mix(vec3(.32,.204,.184),vec3(.44,.31,.16),
                   smoothstep(.026,.12,specimen.g-specimen.b));
    vec3 worn=mix(stock,ochre,deposit);
    float relief=textureLod(imprint,at+texel*vec2(1.4,-2.),max(baseLod,.6)).r-contact;
    worn+=vec3(.10,.085,.067)*relief;

    vec2 shadowOffset=vec2(.0038,.0052);
    float contactShadow=textureLod(flower,at-shadowOffset,max(lod,2.35)).a;
    float softShadow=textureLod(flower,at-2.*shadowOffset,max(lod,3.6)).a;
    vec3 mount=stock*(1.-.29*contactShadow-.13*softShadow);
    float petalEdge=specimen.a-textureLod(flower,at+shadowOffset*.38,lod).a;
    vec3 carmine=specimen.rgb*vec3(.93,.91,.92);
    carmine+=vec3(.18,.148,.108)*max(0.,petalEdge);
    vec3 material=mix(mount,carmine,specimen.a);
    material=mix(material,worn,reveal);

    // Soft side light from the window passes over the fibres while the sheet
    // stays still. Retain a cool ambient exposure beneath the warm aperture.
    float raking=p.x+.40*p.y;
    float beamCenter=take==2?mix(.62,.82,smoothstep(7.3,9.5,seconds)):
                              mix(.29,.79,smoothstep(1.3,4.8,seconds));
    float window=bell(raking-beamCenter,.49);
    float sash=1.-.29*bell(raking-beamCenter+.40,.068);
    vec3 lamp=vec3(.255,.327,.37)+vec3(.72,.616,.475)*window*sash;
    vec3 paper=material*lamp;
    paper+=vec3(.15,.14,.105)*bell(edge-.0013,.0023)*window;
    vec3 table=timber(p)*(.65+.35*window)*(1.-.47*bell(edge+.005,.013));
    frag=vec4(clamp(mix(table,paper,smoothstep(-.0012,.0012,edge)),0.,1.),1.);
}
