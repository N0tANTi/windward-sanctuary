#version 330
in vec2 uv;
out vec4 frag;
uniform sampler2DArray people;
uniform sampler2D alley,city;
uniform int scene,take;
uniform float moment,shotTime,clock;
const vec2 gate=vec2(640,480);
float hash(vec2 p){
    vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
vec2 turn(vec2 p,vec2 pivot,float angle){
    float c=cos(angle),s=sin(angle);
    p-=pivot;
    return pivot+vec2(c*p.x+s*p.y,-s*p.x+c*p.y);
}
vec4 plate(int id,vec2 p){
    if(any(lessThan(p,vec2(0)))||any(greaterThan(p,gate)))return vec4(0);
    return texture(people,vec3(p/gate,float(id)));
}
vec3 over(vec3 bg,vec4 fg){return mix(bg,fg.rgb,fg.a);}
float bell(float x,float w){float v=x/w;return exp(-v*v);}
float rain(vec2 p,float scale,float t){
    vec2 g=vec2((p.x*.998+p.y*.138)/scale,p.y/(scale*4.4)-t*2.6);
    g.y+=hash(vec2(floor(g.x),8.2))*28.;
    vec2 i=floor(g),f=fract(g);
    float x=hash(i+11.)*.78+.11;
    return bell(f.x-x,.027)*bell(f.y-.48,.20)*step(.64,hash(i));
}
vec3 outside(vec2 p){
    float stepper=sin(moment*10.9);
    vec2 shift=vec2(moment*9.,stepper*.75);
    vec2 person=p-shift;
    vec2 shade=vec2(person.x+2.9*sin(p.y*.37+clock*1.1),417.-(person.y-417.)*1.6);
    vec3 c=texture(alley,p/gate).rgb;
    if(person.y>417.) c*=1.-.42*plate(0,shade).a*exp(-(person.y-417.)*.015);
    c+=vec3(.21,.23,.22)*rain(p,11.,clock)*.58;
    vec4 walkers=plate(0,person);
    float exposure=take==0?smoothstep(-.04,.16,shotTime):1.;
    walkers.a*=exposure;
    vec4 hood=plate(1,person+vec2(-3.,-28.));
    walkers.rgb*=1.-.43*hood.a;
    c=over(c,walkers);
    vec2 umbrella=turn(person,vec2(298,253),mix(-.035,.087,smoothstep(.12,.81,moment)));
    vec4 hoodTop=plate(1,umbrella);
    hoodTop.a*=exposure;
    c=over(c,hoodTop);
    c+=vec3(.35,.34,.28)*rain(p+37.,20.,clock*.77);
    float flare=bell(p.x-363.,77.)*bell(p.y-210.,45.);
    return c+vec3(.038,.033,.020)*flare;
}
vec3 nightBus(vec2 p){
    vec2 v=p/gate;
    vec2 bg=vec2(fract(.08+v.x*.65+moment*.34),.16+v.y*.68);
    vec3 c=textureLod(city,bg,3.75).rgb*vec3(1.,1.08,1.11)*1.06;
    c+=vec3(.039,.070,.080)*(.65+.48*noise(v*3.));
    for(int i=0;i<9;i++){
        float k=float(i),x=fract(k*.331+moment*.44);
        float y=.31+.12*sin(17.*k+.7);
        float spot=bell(v.x-x,.008+.008*hash(vec2(k,1.)))*bell(v.y-y,.008+.008*hash(vec2(k,2.)));
        c+=mix(vec3(.50,.34,.16),vec3(.26,.38,.40),hash(vec2(k,4.)))*spot;
    }
    float joint=abs(p.x-(82.+p.y*.014));
    float ceiling=p.y-(22.+.025*p.x);
    c=mix(vec3(.060,.071,.067)+vec3(.19,.17,.12)*bell(ceiling+4.,2.3),c,smoothstep(-3.,3.,ceiling));
    float swing=sin(clock*1.6)*1.8;
    vec2 strap=p-vec2(145.+swing,20.);
    c=mix(c,vec3(.13,.14,.12),bell(strap.x,.95)*(1.-smoothstep(21.,25.,strap.y))*step(0.,strap.y));
    float loop=length((strap-vec2(0,37.))/vec2(8.,15.));
    c=mix(c,vec3(.25,.23,.18),bell(loop-1.,.18));
    c=mix(c,vec3(.084,.108,.110)+vec3(.16,.17,.15)*bell(joint-6.3,1.6),1.-smoothstep(5.,9.,joint));
    float sill=p.y-(293.-.074*p.x);
    c=mix(c,vec3(.14,.145,.124)*(.64+.24*noise(p*.009))+
          vec3(.11,.12,.108)*bell(sill-4.,2.8),smoothstep(-2.,2.,sill));
    return c;
}
float seatTop(float x){return 368.+.10*x-.00019*x*x;}
vec3 shoulder(vec2 p){
    vec3 c=nightBus(p);
    float rocking=sin(clock*2.3)*.88;
    vec2 tall=p-vec2(rocking, .52*sin(clock*1.77));
    float lean=smoothstep(.06,.90,moment);
    vec2 head=turn(p-vec2(rocking+lean*19.,.67*sin(clock*1.79)),vec2(248,365),mix(-.08,.30,lean));
    vec4 jacket=plate(4,tall),scarf=plate(5,head);
    jacket.rgb*=1.-.46*plate(5,head-vec2(4.,4.)).a;
    // Passing lights cross wool and hair, leaving part of each body in shadow.
    float lamp=bell(p.x-242.+.43*p.y-119.*moment,65.);
    jacket.rgb*=.74+.38*lamp;
    scarf.rgb*=.83+.26*lamp;
    c=over(over(c,jacket),scarf);
    // The upper backs of two adjacent seats mask the bottom of the coats.
    float x=p.x<305.?p.x-174.:p.x-437.;
    float top=seatTop(p.x)+.00160*x*x;
    float edge=p.y-top;
    vec3 cloth=vec3(.11,.158,.165)*(.88+.20*noise(p*vec2(.08,.40)));
    cloth+=vec3(.114,.120,.10)*bell(edge-4.,2.2);
    cloth+=vec3(.042,.042,.032)*bell(edge-12.,1.);
    float back=(1.-smoothstep(125.,132.,abs(x)))*smoothstep(-2.,3.,edge);
    c=mix(c,cloth,back);
    return c;
}
vec3 cuff(vec2 p){
    vec3 c=nightBus(p*.70+vec2(84.,54.))*.64;
    vec2 coat=turn(p,vec2(616.,171.),-.016*moment);
    vec4 wool=plate(2,coat);
    wool.rgb*=.66+.36*bell(p.x+.59*p.y-543.,95.);
    c=over(c,wool);
    float catch=smoothstep(.10,.86,moment);
    vec2 hand=turn(p-vec2(mix(-22.,2.,catch),mix(7.,-2.,catch)),vec2(186.,272.),mix(.036,-.015,catch));
    vec4 contact=plate(3,hand-vec2(4.,5.));
    c*=1.-contact.a*.30;
    vec4 skin=plate(3,hand);
    skin.rgb*=.73+.39*bell(p.x+.62*p.y-467.,79.);
    return over(c,skin);
}
void main(){
    vec2 center;
    float scale;
    if(scene==0){
        center=take==0?vec2(326,245):vec2(310,213);
        scale=take==0?.98:.71;
    }else if(scene==1){
        center=take==0?vec2(325,239):vec2(332,244);
        scale=take==0?.83:.70;
    }else{
        center=take==0?vec2(309,229):vec2(319,211);
        scale=take==0?.93:.79;
    }
    vec2 p=center+(uv-.5)*gate*(scale-.022*shotTime);
    p+=vec2((shotTime-.5)*3.4,1.2*sin(clock*.83));
    vec3 col=scene==0?outside(p):(scene==1?cuff(p):shoulder(p));
    if(scene==2){
        // A second, faint exposure of the wet bus window passes across the coats.
        vec2 reflection=vec2(.21+.52*uv.x+.16*moment,.28+.43*uv.y);
        float lamps=textureLod(city,reflection,3.2).r;
        col+=vec3(.124,.146,.148)*smoothstep(.19,.49,lamps);
        col+=vec3(.049,.065,.071)*bell(uv.x+.21*uv.y-.11-.76*moment,.022);
    }
    // A little light from the passing street lamps survives in the print.
    float wash=scene==0?.2:bell(fract(moment*.8+.09)-uv.x,.20);
    col+=vec3(.104,.066,.032)*wash*(.51+.49*(1.-uv.y));
    float lum=dot(col,vec3(.28,.59,.13));
    col=mix(col,lum*vec3(1.02,1.03,.97),.12);
    col*=.86+.14*noise(p*.005);
    col=max(col-vec3(.013,.014,.011),vec3(0.)) * vec3(1.07,1.08,1.09)+vec3(.012,.016,.021);
    frag=vec4(clamp(col,0.,1.),1.);
}
