// Distances in metres. The torso, poll, face and four joint chains share a pose.
float ell(vec3 p,vec3 r){
    float a=length(p/r),b=length(p/(r*r));
    return b<.0001?-min(r.x,min(r.y,r.z)):a*(a-1.)/b;
}
float soft(float a,float b,float k){
    float h=clamp(.5+.5*(b-a)/k,0.,1.);
    return mix(b,a,h)-k*h*(1.-h);
}
float bone(vec3 p,vec3 a,vec3 b,float ra,float rb){
    vec3 d=b-a; float t=clamp(dot(p-a,d)/dot(d,d),0.,1.);
    return length(p-a-t*d)-mix(ra,rb,t);
}
vec2 nearest(vec2 a,vec2 b){return a.x<b.x?a:b;}
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float woolNoise(vec3 p){
    vec4 c=textureLod(volume,p*.19,0.);
    float tufts=textureLod(volume,p*.83+vec3(c.b*.018,c.g*.022,0),0.).a;
    return (c.g-.5)*.053+(c.r-.5)*.014+(c.b-.5)*.071-(tufts-.59)*.015;
}
float staple(vec3 p,vec3 n){
    vec3 w=pow(abs(n),vec3(3));w/=max(.001,w.x+w.y+w.z);
    return dot(w,vec3(textureLod(fiber,p.yz*.92,0.).r,textureLod(fiber,p.zx*.92,0.).r,
                     textureLod(fiber,p.xy*.92,0.).r));
}
struct Pose {float phase;float stepSize;float fold;float turn;float breath;};
vec3 headSpace(vec3 p,Pose pose){
    p-=vec3(.58,1.22,0.);
    p.xz=rot(-pose.turn)*p.xz;
    p.xy=rot(-.035*sin(pose.phase)-.019*pose.breath)*p.xy;
    return p;
}
vec2 animal(vec3 p,Pose pose){
    vec3 body=p-vec3(-.06,.91+.011*pose.breath,0.);
    body.y-=.033*cos(body.x*4.);
    float torso=ell(body,vec3(.76,.439,.351));
    torso=soft(torso,ell(p-vec3(-.49,.91,0),vec3(.32,.393,.313)),.094);
    vec3 h=headSpace(p,pose);
    vec3 neck=h-vec3(.004,-.012,0.);
    neck.xy=rot(-.68)*neck.xy;
    float fleeceBody=soft(torso,ell(neck,vec3(.215,.40,.238)),.13);
    // The poll overhangs the dark, longer face.
    fleeceBody=soft(fleeceBody,ell(h-vec3(.156,.226,0),vec3(.222,.155,.195)),.080);
    vec3 tail=p-vec3(-.76,.90,0.);tail.xy=rot(-.25)*tail.xy;
    fleeceBody=soft(fleeceBody,ell(tail,vec3(.102,.248,.09)),.037);
    float locks=woolNoise(p);
    fleeceBody+=locks;
    vec2 res=vec2(fleeceBody,1);
    vec3 face=h-vec3(.31,.119,0.);face.xy=rot(.58)*face.xy;
    float skin=ell(face,vec3(.283,.158,.148));
    vec3 cheek=vec3(h.xy,abs(h.z))-vec3(.278,.078,.073);
    cheek.xy=rot(.49)*cheek.xy;
    skin=soft(skin,ell(cheek,vec3(.155,.114,.094)),.022);
    vec3 muzzle=h-vec3(.47,.015,0.);muzzle.xy=rot(.48)*muzzle.xy;
    skin=soft(skin,ell(muzzle,vec3(.155,.103,.13)),.046);
    res=nearest(res,vec2(skin,2));
    vec3 sym=vec3(h.xy,abs(h.z));
    vec3 ear=sym-vec3(.11,.20,.257);
    ear.y+=(h.z>0.?.51:.28)*ear.z-.019*cos(ear.x*21.);
    ear.x+=.50*ear.z;
    res=nearest(res,vec2(ell(ear,vec3(.112,.048,.21)),3));
    if(h.z>.24){
        vec3 badge=h-vec3(.068,.088,.394);
        badge.xy=rot(.14)*badge.xy;
        vec2 plate=abs(badge.yz)-vec2(.056,.034);
        float outline=length(max(plate,0.))+min(max(plate.x,plate.y),0.)-.008;
        res=nearest(res,vec2(max(outline,abs(badge.x)-.005),7));
    }
    vec3 eye=sym-vec3(.298,.193,.128);
    res=nearest(res,vec2(ell(eye,vec3(.060,.038,.023)),4));
    vec3 nose=h-vec3(.566,-.005,0);nose.xy=rot(.48)*nose.xy;
    res=nearest(res,vec2(ell(nose,vec3(.047,.045,.089)),5));
    if(p.y<1.15){
        for(int j=0;j<4;j++){
            float rear=j<2?1.:0.,side=j%2==0?-1.:1.;
            float ph=pose.phase+(j==0||j==3?0.:3.14159)+rear*.55;
            float sweep=sin(ph)*pose.stepSize;
            float lift=max(0.,cos(ph))*pose.stepSize;
            float x=mix(.45,-.47,rear),z=side*.184;
            vec3 hip=vec3(x,.91,z*.85);
            vec3 knee=vec3(x+mix(-.042,.131,rear)+sweep*.31,.515,z*1.11);
            vec3 hock=vec3(x+mix(.01,-.125,rear)+sweep*.68,.258+lift*.27,z*1.15);
            vec3 ankle=vec3(x+mix(.006,-.096,rear)+sweep,.118+lift*.58,z*1.16);
            knee.x+=pose.fold*mix(.21,.20,rear);
            hock.x-=pose.fold*mix(.29,.36,rear);hock.y+=pose.fold*.18;
            ankle.x-=pose.fold*.28;ankle.y+=pose.fold*.28;
            float upper=bone(p,hip,mix(knee,hock,.15),.129,.057);
            float cuff=soft(fleeceBody,upper+.48*locks,.067);
            res=nearest(res,vec2(cuff,1));
            float leg=bone(p,knee,hock,.050,.033);
            leg=soft(leg,bone(p,hock,ankle,.033,.027),.014);
            res=nearest(res,vec2(leg,6));
            vec3 foot=p-ankle-vec3(.019,-.049,0.);
            foot.xy=rot(-.19)*foot.xy;
            float hoof=max(ell(foot,vec3(.063,.063,.034)),-foot.y-.038);
            res=nearest(res,vec2(hoof,5));
        }
    }
    return res;
}
vec3 furColor(vec3 p,vec3 n,vec3 rd,Pose pose,float id,vec3 light){
    vec3 h=headSpace(p,pose);
    vec3 eye=vec3(h.xy,abs(h.z))-vec3(.298,.193,.128);
    vec3 base;
    float diffuse=max(0.,dot(n,light)),rim=pow(1.-max(0.,dot(n,-rd)),3.);
    if(id<1.5){
        float a=staple(p,n);
        float b=staple(p+.0035*light,n);
        diffuse=clamp(diffuse+.98*(b-a),0.,1.);
        float soil=mix(.65,1.,smoothstep(.41,1.21,p.y));
        float patch=textureLod(volume,p*.23,0.).b;
        base=mix(vec3(.61,.59,.46),vec3(.99,.94,.77),patch)*soil*(.77+.43*a);
    }else if(id>6.5){
        vec3 b=h-vec3(.068,.088,.394);b.xy=rot(.14)*b.xy;
        vec2 q=b.zy;
        float ring=abs(length((q-vec2(.0,.008))*vec2(1.,.86))-.016);
        float stem=bone(vec3(q,0),vec3(.014,.005,0),vec3(-.004,-.027,0),.003,.003);
        base=mix(vec3(.15,.13,.075),vec3(.77,.56,.21),smoothstep(.001,.004,min(ring,stem+.003)));
        base+=.34*exp(-length(q-vec2(0.,.045))*200.);
    }else if(id<2.5||id>5.5){
        float hairs=textureLod(fiber,h.xy*vec2(.8,2.9)+h.z*.58,0.).r;
        float blaze=exp(-pow((abs(h.z)+.014*sin(h.x*14.))/.066,2.))*smoothstep(-.015,.12,h.y);
        base=mix(vec3(.195,.187,.153),vec3(.455,.405,.322),hairs)+blaze*vec3(.32,.29,.24);
        float eyeShade=exp(-dot(eye.xy*vec2(10.,19.),eye.xy*vec2(10.,19.)))*smoothstep(.055,.13,abs(h.z));
        base*=1.-.53*eyeShade;
        if(id>5.5)base*=1.13;
        float lip=abs(h.y+.071-.19*(h.x-.48));
        if(h.x>.425 && h.y<.055)base*=.65+.35*smoothstep(.002,.014,lip);
    }else if(id<3.5){
        float pinna=exp(-pow((h.x-.11+.50*(abs(h.z)-.257))/.048,2.));
        base=mix(vec3(.45,.40,.301),vec3(.36,.203,.17),pinna*smoothstep(.18,.33,abs(h.z)));
    }else if(id<4.5){
        float amber=1.-smoothstep(.028,.038,length(eye.xy*vec2(.8,1.)));
        base=mix(vec3(.078,.071,.047),vec3(.78,.512,.205),amber);
        base*=.12+.88*smoothstep(.003,.007,abs(eye.y));
        base+=vec3(1.7,1.82,1.66)*exp(-length((eye.xy-vec2(.014,.014))*vec2(1.2,1.))*174.);
        float blink=1.-smoothstep(.01,.105,abs(mod(time-30.36+2.15,4.3)-2.15));
        base=mix(base,vec3(.24,.215,.173),blink);
    }else{
        base=vec3(.185,.174,.157);
        float nostril=length((vec2(h.y,abs(h.z))-vec2(.008,.057))*vec2(1.4,1.));
        base*=.28+.72*smoothstep(.008,.027,nostril);
    }
    vec3 skyFill=vec3(.77,.82,.83)*(.48+.15*n.y);
    vec3 reflectance=base*(skyFill+vec3(.98,.81,.56)*(.13+.78*diffuse))+
           rim*vec3(.30,.22,.14)*(.55+diffuse*.45);
    return pow(max(reflectance,0.),vec3(.87));
}
