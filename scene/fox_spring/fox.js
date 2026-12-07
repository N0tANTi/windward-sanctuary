// The white fox: a parametric rig posed by the story (a = {sit,bow,back,look,tailUp,hop,happy,ember,gift,calm}).
let tailTip=[0,1,0],headTop=[0,1,0]
const pawPositions=Array.from({length:4},()=>[0,-10,0])
function fox(x,z,dir,dist,moving,t,a){
 kind=FUR
 const K=1.25,run=a.run||0,stride=mix(walkStride,gallopStride,run)
 const route=a.scripted?sampleRoute(t):null
 const leap=a.jump.height/.78,arc=a.jump.stretch,gallop=run*moving
 const phase=TAU*(route?route.cycle:dist/stride)
 const divePitch=.34*ease(0,.20,a.dive)-1.12*ease(.24,1.12,a.dive)
 const pitch=.212*arc+.06*gallop*sin(phase+2.2)*(1-leap)-.095*a.squash+divePitch
 const flex=.04*gallop*sin(phase+.4)
 const fur=0xfff6dc,cream=0xfffae9,inky=0x403345
 const P=(s,h,f)=>add([x,h,z],rot([s*K,0,f*K],dir))
 const sw=(pts,r,c,n,ax,col)=>sweep(pts,r.map(q=>Array.isArray(q)?q.map(v=>v*K):q*K),c,n,ax,col)
 const bl=(p,w,h,l,c,an,n,m,tilt)=>ball(p,w*K,h*K,l*K,c,an,n,m,tilt)
 const ground=f=>{const q=P(0,0,f);return floorY(q[0],q[2])+(a.lift||0)}
 const grade=f=>{
   let height=0
   for(let j=-5;j<=5;j++)height+=(6-abs(j))*ground(f+j*.064)
   return height/36
 }
 const sit=a.sit||0,bow=a.bow||0
 const fore=grade(.42)-.19*bow+.03*sit,hind=grade(-.42)-.42*sit+.04*bow
 const bounce=(moving*mix(.027*sin(phase*2),.064*sin(phase+1.1),run)*(1-leap)+.011*sin(t*2.6))*(1-sit)+a.hop
 const lean=-.105*a.bank+.025*moving*sin(phase)
 const Q=(s,h,f)=>{
   const y=h-.70
   const raised=.70+y*cos(pitch)+f*K*sin(pitch)+s*sin(lean)
   return P(s-y*sin(lean),raised+bounce+mix(hind,fore,clamp(.5+f)),f*cos(pitch)-y*sin(pitch)/K)
 }
 const axis=rot(X,dir)
 // Lean ribcage, tucked waist, haunches, mane; the back arches and hollows with the gallop.
 sw([Q(0,.75,-.64),Q(0,.76,-.52),Q(0,.75,-.38),Q(0,.74+flex,-.20),Q(0,.73+flex,-.03),Q(0,.73-flex,.16),Q(0,.78,.34),Q(0,.87,.44),Q(0,.99,.49)],
 [[.052,.077],[.164,.205],[.205,.24],[.167,.198],[.153,.16],[.184,.21],[.216,.277],[.204,.254],[.155,.15]],fur,16,axis)
 for(const s of [-.11,0,.11])sw([Q(s,.93,.48),Q(s*1.4,.8,.6),Q(s*1.6,.67,.58),Q(s*1.6,.57,.52)],[[.09,.08],[.085,.07],[.065,.055],[.03]],fur,7,axis)
 for(const s of [-1,1]){
   sw([Q(.18*s,.7,-.3),Q(.27*s,.6,-.44),Q(.3*s,.47,-.55),Q(.29*s,.38,-.6)],[[.1,.09],[.09,.075],[.06,.05],[.016]],fur,7,axis)
   for(const front of [false,true]){
   const lat=front?.114*s:.142*s,ff=front?.394:-.412
   // Walk: four even beats. Gallop: the fore pair and the hind pair move almost together with a long float.
   const u=(dist/stride+(s<0?mix(.5,.12,run):0)+(front?0:mix(.62,.5,run)))%1,stance=mix(.63,.45,run)
   // During stance df/dd = -1, so a planted paw stays put as the torso advances.
   const swing=clamp((u-stance)/(1-stance))
   const off=moving*stride*(stance*.5-u+ease(0,1,swing))
   // Resting poses: sitting tucks the hind feet under the belly, bowing reaches the forepaws ahead.
   // In the air the legs stretch out on take-off, fold under the body at the top and reach for the ground.
   const dv=a.dive||0
   const pf=ff+off+.045*s*(1-moving)+(front?.14*bow:.32*sit)+(front?(.28+.2*dv)*max(0,arc)+(.2+.25*dv)*max(0,-arc):-(.32+.2*dv)*max(0,arc)+.06*max(0,-arc))
   let foot=P(lat+(front?0:s*.05*sit),0,pf)
   foot[1]=floorY(foot[0],foot[2])+.061+moving*.157*sin(PI*swing)+a.hop*.85+(a.lift||0)+leap*(front?.2:.28)
   if(route){
     const leg=(front?0:2)+(s>0?1:0)
     const planted=scriptedPaw(t,leg,a,route)
     const tucked=Q(lat,front?.15:.20,ff+(front?.19:-.22)*sin(PI*min(1,a.dive))+.14*bow)
     foot=lerp(planted,tucked,ease(0,.17,a.dive))
   }
   pawPositions[(front?0:2)+(s>0?1:0)]=foot
   const hip=Q(lat,.73,ff), hock=add(lerp(foot,hip,.28),polar(front?-.016:-.123,dir))
   const delta=sub(hock,hip), reach=hypot(...delta)
   const segment=front?.334:.402
   const bend=mul(unit(cross(delta,axis)), (front?-1:1)*sqrt(max(.002,segment*segment-reach*reach*.25)))
   const joint=add(lerp(hip,hock,.53),bend)
   sw([hip,lerp(hip,joint,.4),joint,lerp(joint,hock,.63),hock,foot],
   [front?.078:.125,front?.088:.142,.07,.044,.04,.04],fur,7,axis,[fur,fur,fur,fur,0x594752,inky])
   bl(add(foot,polar(.036*K,dir,-.002)),.054,.041,.087,inky,dir,9,5)
   }
 }
 // Neck frame and head frame turn separately so the fox can look back over its shoulder.
 const nb=Q(0,.97,.5)
 const na=dir+.06*sin(t*1.82)+a.back*.55
 const nodN=a.look*.2-.24*bow-.1*sit+.014*cos(t*2.4)-.08*run+.38*pitch
 const N=(s,h,f)=>add(nb,rot([s*K,(h*cos(nodN)+f*sin(nodN))*K,(f*cos(nodN)-h*sin(nodN))*K],na))
 const hc=N(0,.18,.2),HK=1.22
 const nodH=a.look*.12-.16*bow+.03*cos(t*2.4)-.22*a.back
 const ha=na+a.back*1.05+.09*sin(t*.9)
 const H=(s,h,f)=>add(hc,rot([s*K*HK,(h*cos(nodH)+f*sin(nodH))*K*HK,(f*cos(nodH)-h*sin(nodH))*K*HK],ha))
 const hb=(p,w,h,l,c,an,n,m)=>ball(p,w*HK*K,h*HK*K,l*HK*K,c,an,n,m)
 const hax=rot(X,ha)
 sw([nb,N(0,.08,.07),hc],[[.215,.205],[.21,.2],[.22,.21]],fur,10,hax)
 hb(hc,.25,.215,.235,cream,ha,12,7)
 // Muzzle, nose, cheek ruffs.
 sw([H(0,-.03,.1),H(0,-.05,.24),H(0,-.058,.335)],[[.14,.115],[.1,.085],[.052,.046]],cream,10,hax)
 hb(H(0,-.045,.35),.045,.036,.034,inky,ha,8,4)
 const blink=sin(PI*clamp(((t*.37)%1-.93)/.07))
 for(const s of [-1,1]){
   sw([H(.17*s,-.03,.04),H(.29*s,-.08,-.02),H(.35*s,-.13,-.08),H(.36*s,-.17,-.12)],[[.1,.08],[.085,.065],[.055,.04],[.012]],fur,7,hax)
   sw([H(.15*s,-.09,.08),H(.24*s,-.15,.04),H(.28*s,-.21,0),H(.29*s,-.25,-.03)],[[.08,.06],[.065,.05],[.04,.03],[.01]],fur,6,hax)
   // Ears: dark tips, pink inside, a nervous flick.
   const listen=sin(PI*clamp((t-8.35-.09*s)/.63))
   const flick=.012*sin(3.5*t+s)+.026*a.back*sin(t*4.2)+.060*listen-.042*leap
   const ear=H(.255*s,.47-.06*a.back-.05*run+flick,-.1-.05*a.back-.06*run)
   sw([H(.135*s,.12,-.05),H(.215*s,.29,-.07),ear],[[.13,.07],[.1,.045],[.008]],cream,7,hax,[cream,fur,inky])
   tri(H(.1*s,.18,.014),H(.24*s,.185,-.01),shift(ear,0,-.05,0),0xb66465,0xe79388,0x713f56)
   // Eyes: amber iris, dark pupil, highlight, lids.
   const eh=1-blink*.93
   const gaze=.020*a.back+.009*leap
   hb(H(.132*s,.048,.186),.066,.046*eh,.026,0x422f3a,ha,12,6)
   hb(H(.137*s+gaze,.047,.201),.037,.034*eh,.017,0xc3904d,ha,12,6)
   hb(H(.135*s+gaze,.048,.213),.017,.029*eh,.012,0x301f2a,ha,10,6)
   hb(H(.129*s+gaze,.049+.014*eh,.225),.009*eh,.009*eh,.006,0xfff6dd,ha,6,4)
   sw([H(.075*s,.086+.014*a.back,.219),H(.131*s,.107-.013*blink,.212),H(.194*s,.088,.157)],[.005,.010,.002],0x67434b,7,hax)
   for(let j=0;j<2;j++)rod(H(.06*s,-.07-.03*j,.29),H(s*(.26-.02*j),-.05-.07*j,.2),.0055*K,.002,0xffffff,4)
 }
 // A fine warm undercoat follows the guard hairs along the cheeks and bib.
 for(const side of [-1,1]){
   for(let i=0;i<4;i++){
     const h=-.025-.024*i
     sw([H(.177*side,h,.12),H((.226+.012*i)*side,h-.015,.056),H((.29+.007*i)*side,h-.035,-.065)],
       [.013,.010,.0015],i%2?0xf4dfc2:0xebd5b9,6,hax)
   }
   for(let i=0;i<3;i++){
     sw([Q(side*(.09+i*.035),.90-i*.032,.54),Q(side*(.12+i*.034),.77-i*.026,.55),Q(side*(.12+i*.032),.66-i*.022,.49)],
       [.041,.043,.002],i%2?cream:0xf3e4cb,7,axis)
   }
 }
 // Forehead spirit mark.
 tri(H(0,.19,.172),H(.03,.14,.212),H(0,.095,.228),0xe8503f)
 tri(H(0,.19,.172),H(-.03,.14,.212),H(0,.095,.228),0xe8503f)
 headTop=shift(hc,0,.6*K,0)
 // Bushy, curving brush with delayed lateral wave, layered tufts and a cream tip.
 const pts=[Q(0,.82,-.5)],sizes=[.07],colors=[fur]
 for(let j=1;j<=19;j++){
   const u=j/19
   const delayed=t-.22*u
   const heading=route?script(delayed).dir:dir
   const bend=(.64-.36*run)*sin(delayed*2.34-1.9*u+.8)+.14*sin(t*1.15)+.22*a.happy*sin(delayed*4.2-1.7*u)
   const lift=.29*cos(TAU*u-t*1.8)+.19-.60*sin(PI*u)+.77*u*u*u+a.tailUp*(1.05*u-.18)-.15*run+
     .33*ringJumpAt(delayed-storyOffset).height*u-pitch*(1-.65*u)
   const p=add(pts.at(-1),polar(.093*K*cos(lift),heading+PI+bend,.093*K*sin(lift)))
   if(a.dive===0)p[1]=max(floorY(p[0],p[2])+.12,p[1])
   pts.push(p);sizes.push((.012+.215*Math.pow(sin(PI*u),.7))*K)
   colors.push(u<.27?lerp(color(fur),color(0xff786d),ease(.04,.27,u)):
    lerp(color(0xff625d),color(0xffe6ad),ease(.67,.89,u)))
 }
 sweep(pts,sizes,fur,11,null,colors)
 for(let j=3;j<=17;j++){
   const s=j%2?1:-1,along=mul(sub(pts[j+2],pts[j]),1.2)
   const out=mul(unit(cross(Y,sub(pts[j+1],pts[j]))),s*sizes[j]*.5)
   sweep([pts[j],add(add(pts[j],along),out),add(add(pts[j],mul(along,1.6)),mul(out,1.55))],
    [sizes[j]*.55,sizes[j]*.46,sizes[j]*.08],0,6,null,[colors[j],colors[j],colors[j]])
 }
 tailTip=pts.at(-1)
 if(a.ember>.02)flame(tailTip,.42*a.ember,t,[0xffa135,0xfff29d,0xffcf59,0xff6b45])
 if(a.gift>.02)flame(shift(tailTip,0,.03,0),.72*a.gift,t,[0x7ff0dc,0xeafff6,0xfff0a8,0x4fcfc0])
}
function flame(p,scale,t,c){
 kind=FLAME
 for(let j=0;j<4;j++){
   const a=t*5.3+j*1.7,b=add(p,polar(j?.127*scale:0,a))
   const h=(j?.36:.64)*scale*(1+.15*sin(2*a))
   sweep([b,shift(b,0,h*.26,0),add(b,polar(.063*scale,a,h*.62)),add(b,polar(.094*scale,a-1,h))],
   [.07*scale,j?.089*scale:.16*scale,j?.04*scale:.083*scale,.001],0,7,null,c)
 }
}
