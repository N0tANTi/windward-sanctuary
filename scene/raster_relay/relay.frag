#version 330
in vec2 uv;
out vec4 frag;
uniform sampler2DArray plates;
uniform sampler2D typeAtlas;
uniform vec4 windowRect;
uniform vec3 ink, shadowInk, secondInk, accent;
uniform float seed, phase, clockTime, px;
uniform int layoutId, plate, darkStock, labelRow;

const float TAU=6.283185307;
const vec2 aspect=vec2(1.777778,1.);
const vec3 stock=vec3(.813,.827,.819);
const vec3 soot=vec3(.061,.067,.069);

float hash(float n){return fract(sin(n*91.317+17.27)*4375.813);}
float roll(float n){return hash(seed+n);}
float edge(float d){return 1.-smoothstep(-px,px,d);}
float box(vec2 p,vec2 center,vec2 size){
    vec2 d=(abs(p-center)-size*.5)*aspect;
    return edge(max(d.x,d.y));
}
float disk(vec2 p,vec2 center,float radius){return edge(length((p-center)*aspect)-radius);}
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float segment(vec2 p,vec2 a,vec2 b,float w){
    vec2 pa=(p-a)*aspect,ba=(b-a)*aspect;
    return edge(length(pa-ba*clamp(dot(pa,ba)/max(.000001,dot(ba,ba)),0.,1.))-w);
}
vec2 mirrorTile(vec2 p){return 1.-abs(mod(p,2.)-1.);}

vec3 construction(vec3 col,vec2 p){
    vec3 pen=mix(shadowInk,ink,.37);
    for(int j=0;j<12;j++){
        float id=float(j)*5.;
        vec2 a=vec2(roll(id+6.),roll(id+7.));
        vec2 b=a+vec2((roll(id+8.)-.46)*1.25,0.);
        vec2 c=b+vec2(0.,(roll(id+9.)-.48)*.73);
        float line=segment(p,a,b,.00064);
        if(j%3!=0)line=max(line,segment(p,b,c,.00064));
        if(j%3==1){
            line=max(line,box(p,c,vec2(.0028,.005)));
            line=max(line,segment(p,c,c+vec2((b.x-a.x)*.27,0.),.00048));
        }
        if(layoutId==11){
            float signX=sign(b.x-a.x);
            line=max(line,segment(p,a,a+vec2(.004*signX,.005),.00084));
            line=max(line,segment(p,a,a+vec2(.004*signX,-.005),.00084));
            vec3 pathColour=j%3==0?accent:(j%3==1?secondInk:ink);
            col=mix(col,pathColour,line*.72);
        }else col=mix(col,pen,line*(.24+.43*roll(id+10.)));
    }
    return col;
}

float photograph(vec2 p){
    vec2 drift=vec2(.16*(roll(41.)-.5),.10*(roll(42.)-.5))*(phase-.5);
    p=(p-.5)*(.98-.14*phase)+.5+drift;
    return texture(plates,vec3(mirrorTile(p),float(plate))).r;
}
vec3 printTone(float a){
    a=smoothstep(.018,.98,a);
    vec3 middle=mix(shadowInk,ink,.74);
    vec3 light=mix(ink,vec3(.99),.27+.46*roll(92.));
    return mix(mix(shadowInk*.73,middle,smoothstep(.0,.65,a)),light,smoothstep(.36,1.,a));
}
float slug(vec2 p,vec2 center,vec2 size,bool big){
    vec2 st=(p-center)/size+.5;
    if(any(lessThan(st,vec2(0)))||any(greaterThanEqual(st,vec2(1))))return 0.;
    int row=labelRow+(big?8:0);
    // Each text line has a four-pixel gutter in its atlas row.
    return texture(typeAtlas,vec2(st.x,(float(row)+st.y)/16.)).r;
}

vec3 arrows(vec3 col,vec2 p,vec2 center,float scale,vec3 colour,float direction){
    vec2 q=(p-center)*aspect/scale;
    q.x*=direction;
    // The half-chevron is sheared about its centre, so tails and tips line up.
    float x=q.x+.74*abs(q.y);
    float cell=floor(x/.58);
    float m=edge((abs(q.y)-.5)*scale);
    m*=edge((abs(fract(x/.58)-.5)-.29)*.58*scale);
    m*=step(-3.,cell)*step(cell,2.);
    return mix(col,colour,m*smoothstep(-2.,1.,q.x+2.8));
}

float openRing(vec2 p,vec2 center,float r,float weight,float ang,float gap){
    vec2 q=(p-center)*aspect;
    float a=mod(atan(q.y,q.x)-ang,TAU);
    float border=px/max(r,.01);
    return edge(abs(length(q)-r)-weight*.5)*smoothstep(gap-border,gap+border,a);
}

float tab(vec2 p){
    // A stepped piece of masking film with two offset lobes and clipped corners.
    float left=max(abs(p.y+.10)-.39,max(-p.x-.91,p.x-.39));
    float right=max(abs(p.y-.03)-.22,max(.20-p.x,p.x-.94));
    left=max(left,(-p.x-p.y-1.10)*.707);
    left=max(left,(p.x-p.y-.68)*.707);
    right=max(right,(p.x+p.y-1.03)*.707);
    return edge(min(left,right)*.16);
}
vec3 travellingTab(vec3 col,vec2 p,vec2 center,vec2 size,float angle,vec2 velocity,vec3 colour){
    // Successive shutter positions merge into a feathered leading edge.
    for(int i=9;i>=0;i--){
        float t=float(i)/9.;
        vec2 q=rot(angle-(.22+.45*roll(66.))*t)*((p-center-velocity*t)*aspect)/size;
        q.y+=.14*sin(q.x*3.+seed)*smoothstep(.0,.8,abs(q.x));
        float m=tab(q);
        col=mix(col,colour,m*(i==0?.97:.095+.12*(1.-t)));
    }
    return col;
}

vec3 checker(vec3 col,vec2 p,vec2 center,float sz,float angle,vec2 vel){
    for(int j=6;j>=0;j--){
        float t=float(j)/6.;
        vec2 q=rot(angle+t*.16)*((p-center-vel*t)*aspect)/sz;
        q.x+=.14*sin(q.y*3.9+phase*2.+t*1.8);
        q.y+=.14*sin(q.x*3.1-t);
        float m=edge((max(abs(q.x),abs(q.y))-.5)*sz);
        float bend=roll(76.);
        if (bend>.48){
            m*=edge((dot(q,q)-.27)*sz);
            q*=1.+1.75*dot(q,q);
            q.x+=.14*q.y*q.y;
        }
        vec2 cells=q*mix(9.,15.,roll(71.));
        vec2 s=sin(3.14159*cells);
        float tiles=smoothstep(-.22,.22,s.x*s.y);
        vec3 c=mix(mix(shadowInk,soot,.72),vec3(.92,.94,.90),tiles);
        col=mix(col,c,m*(j==0?.73:.15));
    }
    return col;
}

vec3 explosion(vec3 col,vec2 p,vec2 center,float s){
    vec2 d=(p-center)*aspect;
    float len=length(d), angle=atan(d.y,d.x);
    float spin=roll(51.)*TAU+.49*phase;
    float strength=1.-exp(-8.*(phase+.09));
    for(int i=0;i<15;i++){
        float k=float(i), ray=k*TAU/15.+(roll(k+57.)-.5)*.64+spin;
        vec2 q=rot(ray)*d;
        float reach=s*(.14+.68*pow(roll(k+19.),1.2))*(.36+strength*.78+.18*sin(phase*5.+k));
        float width=s*(.013+.048*roll(k+23.));
        float side=abs(q.y)-width*(1.-q.x/reach);
        float blur=px+max(q.x,0.)*(.009+.048*roll(k+48.));
        float m=(1.-smoothstep(-px,blur,side))*edge(max(-q.x,q.x-reach));
        // Detached wedges punch out short, irregular lengths of the rays.
        if(i%4==0)m*=step(.045+.035*roll(k+11.),q.x);
        vec3 c=i%4==0?soot:(i%3==0?secondInk:(i%5==0?accent:ink));
        col=mix(col,c,m);
    }
    vec2 q=rot(spin*.33)*d/(s*.103);
    float corner=max(abs(q.x)+.22*(1.-min(q.y*q.y,1.)),abs(q.y)+.20*(1.-min(q.x*q.x,1.)));
    float core=edge((corner-1.)*s*.103);
    core*=1.-box(q,vec2(-.74,.12),vec2(.43,.23));
    return mix(col,ink,core);
}

float ribbons(vec2 st,float id){
    vec2 pole=vec2(.39+.22*roll(42.),.33+.32*roll(43.));
    vec2 q=st-pole;
    q.x*=1.6;
    q+=.061*vec2(sin(st.y*8.+id),sin(st.x*10.+id));
    float r=max(.006,length(q));
    float a=atan(q.y,q.x);
    float pleats=a*mix(5.5,10.,roll(72.))+4.*r+1.25*sin(3.*a+4.*r+id);
    if(plate==6||plate==7){
        float secondary=length(q-vec2(.31,-.18));
        pleats+=2.7*sin(9.*secondary)+1.24*sin(12.*r+3.*st.x);
    }
    if(plate==10)pleats=15.*q.y+3.6*sin(q.x*7.+1.8*sin(q.y*9.+phase*.3));
    float vein=sin(pleats+.22*sin(17.*r-1.2*phase));
    float scratch=hash(floor(st.x*1400.))*sin(st.y*3.);
    float fine=sin(vein*64.+r*96.+scratch*1.4);
    float line=pow(.5+.5*cos(pleats*15.+.15*sin(r*37.)+scratch),13.);
    float v=smoothstep(-.32,.46,vein+.24*scratch)+.18*fine*exp(-abs(vein)*1.8)-.36*line;
    return clamp(v-.31*exp(-r*10.),0.,1.);
}

vec3 chrome(vec2 st){
    vec2 d=(st-vec2(.38+.22*roll(51.)+.04*phase,.33+.27*roll(56.)))*vec2(1.5,1.);
    d=rot(.27*sin(4.*length(d)+seed))*d;
    d+=.075*vec2(sin(st.y*8.+seed),sin(st.x*5.+seed));
    float a=atan(d.y,d.x),r=length(d);
    float theta=a+.15*sin(a*3.+r*7.)+.10*r*sin(st.y*12.);
    float pieces=3.4+5.*roll(61.);
    float sector=floor((theta+3.14159)*pieces);
    float fac=fract((theta+3.14159)*pieces);
    vec2 q=vec2(fac*.31+log(.04+r)*(.4+hash(sector))+.2*phase,sector*.171+r*.56);
    float v=photograph(q);
    float bevel=smoothstep(.12,.97,cos(theta*(8.+6.*roll(54.))+1.5*sin(5.*r)+.44*log(.02+r)));
    float ridge=pow(1.-min(1.,min(fac,1.-fac)*20.),2.);
    v=clamp(v*(.28+bevel*1.36)+ridge*.51,0.,1.);
    return mix(mix(soot,shadowInk,.38),mix(vec3(.96),ink,.23),smoothstep(.05,.89,v))+
           ink*vec3(.12)*pow(v,5.);
}

vec3 imageWindow(vec3 col,vec2 p,vec2 center,vec2 size,int mode){
    vec2 st=(p-center)/size+.5;
    // Folded prints have soft buckled edges. Torn strips move as whole scan bands.
    if(mode==7){
        st.x+=.013*sin(st.y*14.+seed)+.008*cos(st.y*22.-phase);
        st.y+=.017*sin(st.x*14.+seed)+.009*cos(st.x*30.+phase);
    }
    float band=floor(st.y*mix(9.,26.,roll(38.))+.42*phase);
    float torn=hash(band+seed+11.);
    if(mode==2||mode==7||mode==4){
        st.x+=(torn-.43)*(mode==2?.39:.18)*step(mode==2?.37:.76,torn);
        float scan=hash(floor(st.y*590.)+seed);
        st.x+=step(.94,scan)*.043*sin(band);
    }
    if(mode==7)st.y+=(hash(floor(st.x*1050.)+seed)-.44)*.032;
    float m=edge(max((abs(st.x-.5)-.5)*size.x*aspect.x,(abs(st.y-.5)-.5)*size.y));
    if(m<.001)return col;
    float a=photograph(st);
    vec3 c=printTone(a);
    if(mode==7){
        float v=ribbons(st,seed)+.2*(a-.5);
        c=mix(mix(soot,shadowInk,.65),mix(ink,vec3(.96),.38+.38*roll(17.)),smoothstep(.06,.93,v));
        float lines=sin(st.x*1780.+sin(st.y*13.));
        c*=.93+.07*lines*smoothstep(.0,.6,abs(v-.5));
    }else if(mode==5){
        c=chrome(st);
    }else if(mode==2 && torn>.86){
        c=mix(c,ink,.72);
    }
    return mix(col,c,m);
}

vec3 contactPrint(vec3 col,vec2 p){
    int nx=roll(18.)>.64?4:3;
    vec2 extent=vec2(.84+.15*roll(32.),.56+.36*roll(33.));
    vec2 origin=vec2((1.-extent.x)*.5,(1.-extent.y)*(.14+.72*roll(35.)));
    vec2 st=(p-origin)/extent;
    float slide=.23*exp(-phase*5.)-.12*smoothstep(.5,1.,phase);
    st.x+=st.y>.5?slide:-slide;
    vec2 grid=vec2(float(nx),2.);
    vec2 id=floor(st*grid),local=fract(st*grid);
    float cell=id.x+id.y*float(nx);
    if(any(lessThan(st,vec2(0)))||any(greaterThanEqual(st,vec2(1))))return col;
    vec2 gap=min(local,1.-local)*extent/grid*aspect;
    if(min(gap.x,gap.y)<.0021)return col;
    if(cell==floor(roll(43.)*grid.x*2.)){
        return mix(col,soot,box(local,vec2(.5),vec2(.53,.69)));
    }
    if(cell==floor(roll(44.)*grid.x*2.)&&roll(78.)>.48)return col;
    if(roll(31.)>.5 && mod(cell,2.)>.5)local.x=1.-local.x;
    return printTone(photograph(local*.97+vec2(.018*cell,.0)));
}

vec3 smear(vec3 col,vec2 p,bool heavy){
    float signX=roll(16.)>.5?1.:-1.;
    for(int i=0;i<9;i++){
        float id=float(i);
        float y=roll(id+26.);
        float h=(i<2?.21+.17*roll(id+32.):.008+.05*roll(id+37.));
        float leading=roll(id+61.)+.24*signX*(phase-.38);
        float tail=(leading-p.x)*signX;
        float len=.32+.57*roll(id+65.);
        float opacity=smoothstep(-.025,.012,tail)*(1.-smoothstep(.0,len,tail));
        float m=edge(abs(p.y-y)-h*.5)*opacity;
        vec3 c=i%3==0?secondInk:(i%4==0?soot:ink);
        float comb=1.-.11*smoothstep(.78,.99,hash(floor(p.y*290.)+id))*tail;
        col=mix(col,c,m*(heavy?.93:.64)*comb);
    }
    if(!heavy&&roll(3.)>.39){
        vec2 mid=vec2(.22+.52*roll(59.)+.19*signX*phase,.21+.58*roll(52.));
        for(int i=9;i>=0;i--){
            float t=float(i)/9.;
            vec2 lead=mid+vec2(-signX*.25*t,.067*t*t);
            vec3 trail=arrows(col,p,lead,.095+.077*roll(8.),mix(ink,secondInk,t),signX);
            col=mix(col,trail,.18+.24*(1.-t));
        }
    }
    if(heavy){
        vec2 c=vec2(.30+.43*roll(25.)+.39*(phase-.5)*signX,.43+.15*roll(28.));
        col=travellingTab(col,p,c,vec2(.56,.94),.4+roll(57.)*1.8,vec2(-.44*signX,.15),ink);
        col=travellingTab(col,p,vec2(1.-c.x,c.y-.05),vec2(.35,.68),-.45+roll(54.)*2.,
                          vec2(.29*signX,-.18),soot);
    }
    return col;
}

void main(){
    vec2 p=uv;
    int k=layoutId;
    vec3 col=darkStock==1?vec3(.044,.046,.050):stock;
    vec2 c=windowRect.xy, sz=windowRect.zw;
    float slide=exp(-phase*5.4)-.65*smoothstep(.5,1.,phase);
    float hand=roll(12.)>.5?1.:-1.;
    c.x+=hand*slide*(.13+.10*roll(48.));
    c.y+=.075*(roll(63.)-.5)*slide;
    sz*=vec2(1.+slide*.18,1.-slide*.10);
    if(k!=0&&k!=1&&k!=3&&k!=12)col=construction(col,p);
    if(k==0||k==1||k==3){
        col=smear(col,p,k==1);
        if(k==3){
            vec2 hub=vec2(.38+.28*roll(45.),.37+.12*roll(46.));
            col=mix(col,soot,openRing(p,hub,.083,.022,-1.56+phase*.6,1.27));
            col=mix(col,ink,slug(p,vec2(.5,.72),vec2(.41,.145),true));
        }
    }else if(k==10){
        col=contactPrint(col,p);
    }else if(k==11){
        bool left=clockTime>8.&&clockTime<20.||clockTime>26.;
        c=vec2((left?.67:.33)+slide*.094*hand,.49);
        bool crossed=clockTime<4. || clockTime>14.&&clockTime<14.4;
        col=imageWindow(col,p,c,vec2(.406,.56),crossed?4:11);
        if(crossed){
            vec2 bar=c+vec2(-.15+.35*(phase-.45),-.115);
            for(int j=5;j>=0;j--){
                float t=float(j)/5.;
                vec3 arrow=mix(accent,ink,clamp((p.x-bar.x)*5.+.45,0.,1.));
                vec3 pass=arrows(col,p,bar-vec2(.13*t,0.),.14,arrow,-1.);
                col=mix(col,pass,j==0?.93:.17);
            }
        }
        vec2 hub=vec2((left?.29:.73)-slide*.11*hand,.50+(.5-roll(23.))*.22);
        float spin=-1.63+hand*(slide*.83+phase*.29);
        col=mix(col,soot,openRing(p,hub,.306+slide*.052,.102,spin,.88+.57*roll(81.)));
    }else if(k==9){
        vec2 mid=vec2(.29+.33*roll(23.),.49+.42*roll(25.));
        mid.x+=.14*hand*slide;
        float r=.27+.12*roll(21.)+.04*slide;
        vec2 st=(p-mid)*aspect/(r*2.)+.5;
        vec3 photo=printTone(photograph(st));
        col=mix(col,photo,disk(p,mid,r));
        vec2 rc=vec2(1.-mid.x,.25+.28*roll(78.)+.09*slide);
        vec3 gradient=mix(secondInk,ink,clamp((p.y-rc.y)*2.55+.52,0.,1.));
        col=mix(col,gradient,openRing(p,rc,.224,.105,.1,.01));
    }else if(k==8){
        if(darkStock==1){
            vec3 plateCol=imageWindow(col,p,c,vec2(.86,.44),5);
            col=mix(col,plateCol,.23);
        }
        vec2 hub=vec2(.43+.16*roll(45.),.41+.23*roll(47.));
        col=explosion(col,p,hub+vec2(.15*hand*slide,.06*slide),.80+.34*roll(82.)+.12*phase);
    }else if(k==12){
        if(clockTime<30.50){
            vec2 q=mirrorTile(p*2.);
            q.x+=.011*sin(p.y*37.+phase);
            vec3 feed=chrome(q);
            float a=atan((q.y-.5),(q.x-.5));
            float line=sin((length((q-.5)*aspect)+.08*cos(6.*a))*85.-phase*4.);
            col=feed*.72+.13*line;
            if(clockTime>30.44)col=vec3(1.)-col*.64;
        }else if(clockTime<30.79){
            col=vec3(.12,.13,.13);
            if(clockTime<30.64)col=imageWindow(col,p,vec2(.48,.43),vec2(.61,.57),2);
            else col=contactPrint(col,p);
            col=mix(col,clockTime<30.64?vec3(.56,.66,.96):stock,
                    disk(p,vec2(clockTime<30.64?.36:.21,-.015),.29));
        }else{
            col=vec3(.12,.13,.13);
            vec2 mid=vec2(.35+.07*phase,.56);
            vec2 st=(p-mid)*aspect/.84+.5;
            float pinkFilm=photograph(st+vec2(.09*sin(p.y*16.),0.));
            vec3 printed=mix(vec3(.20,.068,.12),vec3(.96,.57,.72),pinkFilm);
            col=mix(col,printed,disk(p,mid,.414));
            col=mix(col,printed*.81,disk(p,mid-vec2(.24,.14),.28));
            col=mix(col,stock,slug(p,vec2(.71,.19),vec2(.35,.105),true));
        }
    }else{
        if(k==6){
            vec2 off=vec2(.019*hand,.027);
            col=mix(col,ink,box(p,c+off,sz+vec2(.034,.047)));
        }
        if(k==2 && (roll(24.)>.62||clockTime<.5)){
            c.y=roll(27.)>.5?.13:.71; sz=vec2(.77,.43);
        }
        col=imageWindow(col,p,c,sz,k);
        if(k==2){
            for(int i=0;i<7;i++){
                float id=float(i);
                vec2 b=vec2(roll(id+57.),roll(id+66.));
                vec2 s=vec2(.04+.22*roll(id+73.),.025+.16*roll(id+40.));
                if(i%3==0)s=vec2(.018,s.y*1.8);
                col=mix(col,i%3==0?secondInk:ink,box(p,b,s));
            }
        }
        if(k==4||k==6&&roll(91.)>.63){
            vec2 ac=c+vec2(-.18*hand+hand*(phase-.3)*.42,.27*(roll(72.)-.5));
            vec3 arrowInk=mix(secondInk,ink,clamp((p.x-ac.x)*hand*4.+.5,0.,1.));
            col=arrows(col,p,ac,.125+.081*roll(63.),arrowInk,hand);
        }
        if(k==6){
            for(int j=0;j<2;j++){
                float side=j==0?hand:-hand;
                vec2 tip=c+vec2(side*(sz.x*.58+.22*slide),side*(sz.y*.35+.13*slide));
                col=travellingTab(col,p,tip,vec2(.18+.10*roll(62.),.22+.14*roll(69.)),
                                  side*(.12+.58*roll(57.)),vec2(side*.07,side*.04),j==0?secondInk:ink);
            }
        }
    }

    if((k==0||k==1||k==6||k==8||k==9||k==10)&&roll(13.)>(k==9?.13:.52)){
        vec2 mid=vec2(roll(7.)>.5?.78:.22,.28+.48*roll(11.));
        mid.x+=hand*(.22*phase-.10)+slide*.13;
        col=checker(col,p,mid,.17+.14*roll(15.),.36*(roll(19.)-.5)+.21*phase,
                    vec2(hand*(k<2?.28:.09),-.05));
    }
    if(clockTime>.6&&(k==2||k==6||k==8||k==11||k==7||k==4||k==0)&&roll(30.)>.59){
        vec2 center=vec2(.13+.73*roll(21.),roll(22.)>.52?-.03:1.03);
        col=mix(col,roll(49.)>.5?secondInk:soot,disk(p,center,.16+.14*roll(27.)));
    }
    if(k==2&&roll(70.)>.36||k==5&&roll(88.)>.62){
        vec2 num=c+vec2(.06,.14);
        vec2 t=p;
        if(abs(t.y-num.y)<.015)t.x+=.024;
        col=mix(col,darkStock==1?ink:soot,slug(t,num,vec2(.54,.16),true));
    }
    if(k!=12&&k!=1&&roll(87.)>.41){
        vec2 center=vec2(.020+.14,roll(83.)>.54?.135:.84);
        col=mix(col,darkStock==1?stock:soot,slug(p,center,vec2(.28,.085),false)*.93);
    }
    // Small two-colour printer's swatches remain sharply registered on smear cuts.
    int marks=(k==0||k==1||k==3||k==8||k==12)?3:1;
    for(int j=0;j<3;j++){
        if(j>=marks)break;
        float id=float(j)*7.;
        vec2 mid=vec2(.09+.82*roll(117.+id),.08+.83*roll(119.+id));
        mid.x+=.014*hand*phase;
        vec2 size=vec2(.025+.089*roll(124.+id),.022+.071*roll(123.+id));
        float x=clamp((p.x-mid.x)/size.x+.5,0.,1.);
        vec3 bar=roll(9.)>.53?mix(vec3(.26,.88,.67),vec3(.95,.49,.68),x):
                               mix(vec3(.96,.49,.65),vec3(.94,.94,.36),x);
        col=mix(col,bar,box(p,mid,size)*.96);
    }
    frag=vec4(col,1.);
}
