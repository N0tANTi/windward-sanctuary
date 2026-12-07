#version 330
in vec2 uv;
out vec4 frag;
uniform float time,age;
uniform int kind;
uniform sampler2D sky, fiber, lab, grass;
uniform sampler3D volume;
const float PI=3.14159265, TAU=6.2831853;
float hash(vec2 p){
    vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
}
// EWE
vec3 atmosphere(vec3 rd){
    vec2 u=vec2(.5+atan(rd.x,rd.z)/TAU,.708-asin(clamp(rd.y,-1.,1.))*1.06);
    vec3 c=textureLod(sky,vec2(fract(u.x),clamp(u.y,.002,.997)),kind==8?1.85:.43).rgb;
    vec3 sunDir=normalize(vec3(-.30,.105,-1.));
    float radius=length(rd-sunDir);
    c+=vec3(.74,.46,.19)*(exp(-radius*12.)*.55+1.-smoothstep(.013,.018,radius));
    return c;
}
float meadow(vec2 p){
    return textureLod(volume,vec3(p*.015,.37),0.).b;
}
vec3 pasture(vec3 p,vec3 rd,float d){
    vec2 xz=p.xz;
    vec4 geo=textureLod(volume,vec3(xz*.012,.17),0.);
    vec4 g=textureLod(volume,vec3(xz*.15,.32),min(3.,d*.025));
    float slope=smoothstep(.26,.75,geo.b+.15*g.b);
    vec3 c=mix(vec3(.12,.177,.145),vec3(.43,.40,.252),slope);
    float blade=textureLod(fiber,xz*vec2(1.1,2.),min(5.,d*.058)).r;
    float sod=textureLod(fiber,xz*vec2(.28,1.31),min(4.,d*.04)).r;
    c*=.54+.34*g.r+.33*blade+.30*sod;
    c=mix(c,c*vec3(.76,.92,.71),.6*geo.b);
    float track=exp(-pow((xz.x-.44*sin(xz.y*.25)-.4)/.60,2.));
    c=mix(c,vec3(.27,.245,.189)*(.72+.39*g.r),track*.47);
    if(kind==9){
        // The reverse sees discrete rings in the wet ground, then the empty wire.
        vec2 cell=floor(xz*3.);
        vec2 f=fract(xz*3.)-vec2(hash(cell),hash(cell+9.));
        float a=fract(time*.66+hash(cell+61.));
        float ring=exp(-abs(length(f)-a*.44)*62.)*(1.-a);
        c+=vec3(.12,.16,.15)*ring*track;
    }
    return mix(c,vec3(.35,.40,.355),1.-exp(-d*.031));
}
float segmentDistance(vec3 ro,vec3 rd,vec3 a,vec3 b,out float along){
    vec3 w=b-a,v=ro-a;float n=dot(rd,w);
    float s=clamp((dot(v,w)-n*dot(rd,v))/max(.001,dot(w,w)-n*n),0.,1.);
    vec3 diff=a+w*s-ro;along=dot(diff,rd);
    return length(diff-rd*along);
}
void wire(vec3 ro,vec3 rd,vec3 a,vec3 b,float thick,vec3 paint,inout vec3 c,inout float depth){
    float t;float d=segmentDistance(ro,rd,a,b,t);
    if(t>0.&&t<depth && d<thick+.0015*t){
        float alpha=1.-smoothstep(thick,thick+.0015*t,d);
        c=mix(c,paint*(1.1-.44*d/thick),alpha);
        if(alpha>.50)depth=t;
    }
}
void fence(vec3 ro,vec3 rd,inout vec3 c,inout float depth){
    for(int j=-2;j<=4;j++){
        vec3 a=vec3(1.65,0.,float(j)*1.65);
        vec3 skew=vec3(.04*sin(float(j)*9.),1.01+.04*cos(float(j)),.018);
        wire(ro,rd,a,a+skew,.036,vec3(.225,.215,.165),c,depth);
        for(int k=0;k<3;k++){
            vec3 start=a+vec3(.007,.30+float(k)*.265,0);
            vec3 mid=start+vec3(0,-.02,.825),end=start+vec3(0,0,1.65);
            wire(ro,rd,start,mid,.004,vec3(.36,.35,.28),c,depth);
            wire(ro,rd,mid,end,.004,vec3(.36,.35,.28),c,depth);
        }
    }
}
void ewe(vec3 ro,vec3 rd,vec3 origin,float scale,float yaw,Pose pose,inout vec3 c,inout float depth,inout float covered){
    vec3 o=(ro-origin)/scale,d=rd;
    o.xz=rot(-yaw)*o.xz;d.xz=rot(-yaw)*d.xz;
    vec3 center=vec3(.08,.85,0.);
    vec3 halfBox=vec3(1.20,.87,.61);
    vec3 dir=sign(d+1.e-8)*max(abs(d),vec3(1.e-5));
    vec3 a=(center-halfBox-o)/dir,b=(center+halfBox-o)/dir;
    vec3 near=min(a,b),far=max(a,b);
    float t=max(0.,max(near.x,max(near.y,near.z)));
    float stop=min(depth/scale,min(far.x,min(far.y,far.z)));
    if(t>=stop)return;
    vec2 hit=vec2(1.,0);
    vec3 p;
    for(int j=0;j<74;j++){
        p=o+t*d;hit=animal(p,pose);
        if(hit.x<.0019 || t>=stop)break;
        t+=max(.0011,hit.x*.82);
    }
    if(t>=stop||hit.x>.0034)return;
    vec2 e=vec2(.0034,0.);
    vec3 n=normalize(vec3(animal(p+e.xyy,pose).x-animal(p-e.xyy,pose).x,
                          animal(p+e.yxy,pose).x-animal(p-e.yxy,pose).x,
                          animal(p+e.yyx,pose).x-animal(p-e.yyx,pose).x));
    vec3 light=normalize(vec3(-.46,.79,-.45));light.xz=rot(-yaw)*light.xz;
    c=furColor(p,n,d,pose,hit.y,light);
    if(kind==1||kind==5){
        float silver=dot(c,vec3(.26,.58,.16));
        c=vec3(silver);
    }else{
        c=mix(c,vec3(.37,.39,.33),1.-exp(-t*scale*.023));
    }
    depth=t*scale;covered=1.;
}
vec3 lens(vec2 v){
    vec2 p=(v-vec2(.50,.51))*vec2(1.333,1.);
    p*=1.+.028*sin(time*.87);
    float r=length(p*vec2(1.,1.22)),a=atan(p.y*1.22,p.x);
    vec4 n=texture(volume,vec3(cos(a)*.36,sin(a)*.36,r*.13));
    float fil=.5+.5*sin(a*260.+n.g*21.+4.*sin(r*47.+a*9.));
    float iris=1.-smoothstep(.35,.43,r);
    vec3 c=mix(vec3(.065,.052,.038),vec3(.39,.28,.125)*(.56+.36*fil+.66*n.b),iris);
    float pupil=length(p/vec2(.237,.047));
    c*=.055+.945*smoothstep(.84,1.13,pupil);
    float lid=.28*(1.-pow(min(1.,abs(p.x)/.61),1.6));
    float fold=abs(abs(p.y+.012)-lid);
    c=mix(vec3(.087,.080,.063)*(.75+.7*n.r),c,smoothstep(-.018,.012,lid-abs(p.y+.012)));
    c+=vec3(.29,.23,.147)*exp(-fold*82.);
    float glass=exp(-length((p-vec2(-.15,-.092))*vec2(1.0,3.4))*18.);
    c+=vec3(.71,.84,.78)*glass;
    float reflectLine=abs(p.y+.12+.07*sin(p.x*4.));
    c+=vec3(.17,.24,.19)*exp(-reflectLine*176.)*exp(-abs(p.x+.11)*8.);
    return c;
}
vec3 telemetry(vec2 v){
    vec2 p=(v-.5)*vec2(1.333,1.);
    float value=.052*sin(p.x*14.+time*2.)+.015*sin(p.x*52.+time);
    float beat=fract(p.x*2.5-time*1.3);
    value+=.22*exp(-abs(beat-.55)*65.)-.09*exp(-abs(beat-.61)*53.);
    float trace=exp(-abs(p.y-value)*180.);
    float grid=exp(-min(abs(fract(v.x*12.)-.5),abs(fract(v.y*9.)-.5))*44.);
    return vec3(.011,.059,.047)+vec3(.15,.25,.14)*grid*.42+vec3(.54,1.,.67)*trace;
}
vec3 paperTape(vec2 v){
    vec2 p=(v-.5)*vec2(1.34,1.);
    p=rot(-.22)*p;
    p.y+=.063*sin(p.x*4.6+time*.7);
    vec2 sheet=vec2(p.x*21.+time*9.,p.y*16.+4.);
    vec2 f=fract(sheet)-.5,cell=floor(sheet);
    float row=cell.y;
    float valid=step(0.,row)*(1.-step(8.,row));
    float bit=row==3.?1.:step(.48,hash(cell+9.));
    float hole=(1.-smoothstep(.23,.34,length(f)))*bit;
    vec3 base=vec3(.031,.045,.039);
    float pat=texture(fiber,p*2.).r;
    vec3 kraft=vec3(.77,.57,.31)*(.75+.23*cos(p.x*5.)+.15*pat);
    return mix(base,kraft,valid*(1.-hole));
}
void stalks(vec3 ro,vec3 rd,float depth,inout vec3 c){
    if(rd.y>=-.012)return;
    // Intersect the actual grass cells along the ray. Seed position, size and
    // direction vary inside each cell, including on the reverse-angle shot.
    float t=max(.05,(.49-ro.y)/rd.y);
    float stop=min(min(depth,16.),-ro.y/rd.y);
    if(t>=stop)return;
    const float pitch=.22;
    vec2 dir=rd.xz;
    vec2 cell=floor((ro.xz+(t+.0001)*dir)/pitch);
    vec2 signDir=sign(dir);
    vec2 delta=pitch/max(abs(dir),vec2(.00001));
    vec2 boundary=(cell+step(vec2(0.),dir))*pitch;
    vec2 next=t+(boundary-(ro.xz+t*dir))/(signDir*max(abs(dir),vec2(.00001))+vec2(.00000001));
    float through=1.;
    vec3 exposed=vec3(0);
    for(int j=0;j<80;j++){
        if(t>=stop || through<.025)break;
        vec2 seed=vec2(hash(cell+19.),hash(cell+73.));
        vec2 root=(cell+.09+.82*seed)*pitch;
        float tHit=dot(root-ro.xz,dir)/max(.00001,dot(dir,dir));
        vec3 hit=ro+tHit*rd;
        float side=dot(hit.xz-root,normalize(vec2(-dir.y,dir.x)));
        float clump=meadow(root);
        float trail=smoothstep(.07,.79,abs(root.x-.47*sin(root.y*.43)-.38));
        float h=(.059+.25*pow(hash(cell+11.),3.)+.07*clump)*(.54+.50*trail);
        float v=hit.y/h;
        float u=.50+side/(pitch*(.82+.43*seed.x))-.071*v*v*sin(time*.84+root.x*2.+root.y);
        if(tHit>0. && tHit<stop+.002 && v>0. && v<1. && u>.015 && u<.985){
            vec2 coord=vec2((floor(hash(cell+59.)*8.)+u)/8.,1.-v);
            vec4 blade=textureLod(grass,coord,clamp(log2(1.+tHit*.34),.5,3.6));
            float alpha=blade.a*.92*smoothstep(.015,.31,v);
            vec3 pigment=blade.rgb/max(blade.a,.16);
            pigment*=mix(vec3(.49,.55,.47),vec3(.98,.90,.68),v)*(.67+.44*clump);
            exposed+=through*alpha*pigment;
            through*=1.-alpha;
        }
        if(next.x<next.y){t=next.x;next.x+=delta.x;cell.x+=signDir.x;}
        else{t=next.y;next.y+=delta.y;cell.y+=signDir.y;}
    }
    c=exposed+through*c;
}
void main(){
    vec2 v=uv;
    if(kind==0){frag=vec4(lens(v),1.);return;}
    if(kind==2){vec2 q=.5+(v-.5)*.79+vec2(age*.025,.007*sin(time));frag=vec4(texture(lab,vec2(q.x,1.-q.y)).rgb,1.);return;}
    if(kind==3){frag=vec4(telemetry(v),1.);return;}
    if(kind==4){frag=vec4(.010,.005,.015,1.);return;}
    if(kind==10){frag=vec4(paperTape(v),1.);return;}
    vec3 ro,look,origin=vec3(0);float lensMM=1.8,yaw=0.,unitScale=1.;
    Pose pose=Pose(time*3.7,.0,.0,0.,sin(time*2.7));
    bool grid=kind==1,scope=kind==5;
    if(grid||scope){
        float phase=scope?fract(age*(24./21.)):fract((floor(v.x*3.)+3.*floor(v.y*2.))*.155+floor(age*9.)*.048);
        if(grid)v=fract(v*vec2(3,2));
        float jump=sin(PI*clamp((phase-.06)/.77,0.,1.));
        pose=Pose(phase*TAU+.5,.23,jump,0.,sin(time*2.1));
        ro=vec3(.2,1.05,4.05);look=vec3(.1,.94,0.);lensMM=scope?1.89:2.07;
        origin.x=scope?mix(-1.55,1.44,phase):-.15;
        origin.y=.44*jump;
    }else if(kind==6){
        ro=vec3(.65+age*.09,1.24,4.16);look=vec3(-.1,1.07,0.);lensMM=1.60;
        pose.stepSize=.205;origin.x=-.75+age*.37;origin.y=.019*abs(sin(pose.phase));
    }else if(kind==7){
        ro=vec3(.26-age*.06,.94,3.83);look=vec3(.35,.89,0.);lensMM=1.60;
        origin.x=.11;pose.turn=.13+.10*sin(age*.75);
    }else if(kind==8){
        float turn=smoothstep(.12,3.2,age);
        ro=vec3(2.10-age*.019,1.45,1.43-age*.017);look=vec3(.68,1.37,.03);lensMM=3.15;
        pose.turn=mix(-.67,.51,turn)+.02*sin(time*1.3);pose.phase=.3;
    }else{
        ro=vec3(.36+.013*sin(time),1.38,.42);
        look=vec3(4.6,.73,.59-age*.023);lensMM=1.72;
    }
    vec3 fwd=normalize(look-ro),right=normalize(cross(fwd,vec3(0,1,0))),up=cross(right,fwd);
    vec2 ndc=(v-.5)*vec2(1.333,-1.)*2.;
    vec3 rd=normalize(lensMM*fwd+right*ndc.x+up*ndc.y);
    float depth=1000.,covered=0.;
    vec3 c=atmosphere(rd);
    if(rd.y<-.0001){
        depth=-ro.y/rd.y;
        vec3 p=ro+rd*depth;
        vec3 turf=pasture(p,rd,depth);
        float shadow=exp(-dot((p.xz-origin.xz)*vec2(1.32,2.1),(p.xz-origin.xz)*vec2(1.32,2.1))*1.5);
        if(kind!=9)turf*=1.-.54*shadow;
        c=mix(turf,c,smoothstep(34.,118.,depth));
    }
    if(scope||grid){c=grid?vec3(.66,.64,.53):vec3(.033,.071,.056);depth=1000.;}
    if(kind==6){
        for(int j=0;j<6;j++){
            float i=float(j);vec3 farPos=vec3(-4.1+1.57*i+age*.22,0,-2.5-mod(i,3.)*.93);
            Pose other=Pose(pose.phase*.8+i*1.52,.18,0.,.13*sin(i),pose.breath);
            ewe(ro,rd,farPos,.81+i*.016,.09*sin(i),other,c,depth,covered);
        }
    }
    if(kind!=9)ewe(ro,rd,origin,unitScale,yaw,pose,c,depth,covered);
    if(kind==7||kind==9)fence(ro,rd,c,depth);
    if(kind>=6 && kind<=9)stalks(ro,rd,depth,c);
    if(scope){
        float dotgrid=1.-smoothstep(.28,.53,length(fract(v*vec2(157.,116.))-.5));
        float glow=covered*(.15+dot(c,vec3(.29,.57,.14))*1.1);
        c=vec3(.009,.038,.026)+glow*vec3(.35,1.,.62)*(.26+.84*dotgrid);
        float barrier=abs(v.x-.505);
        c+=vec3(.14,.40,.23)*(1.-smoothstep(.002,.006,barrier))*smoothstep(.56,.59,v.y)*(1.-smoothstep(.77,.78,v.y));
        float i=floor((v.x-.215)/.074);
        vec2 lamp=vec2((fract((v.x-.215)/.074)-.5)*.074*1.333,v.y-.873);
        if(i>=0.&&i<8.)c+=vec3(.45,.82,.39)*exp(-dot(lamp,lamp)*8800.)*(.13+.87*step(i+17./21.,age*24./21.));
    }else if(grid){
        float gray=dot(c,vec3(.27,.6,.13));
        float border=step(.014,v.x)*step(.018,v.y);
        c=mix(vec3(.13,.114,.093),vec3(.93,.865,.706)*gray,border);
    }
    frag=vec4(c,1.);
}
