function fox(x,z,dir,dist,moving,t,look){
 kind=FUR
 const fur=0xfff6dc,cream=0xfffae9,inky=0x403345, stride=.83
 const P=(s,h,f)=>add([x,h,z],rot([s,0,f],dir))
 const ground=f=>{const q=P(0,0,f);return floorY(q[0],q[2])}
 const grade=f=>(ground(f-.17)+ground(f)+ground(f+.17))/3
 const fore=grade(.42),hind=grade(-.42)
 const phase=TAU*dist/stride
 const bounce=.03*moving*sin(phase*2)+.009*sin(t*3)
 const Q=(s,h,f)=>P(s,h+bounce+mix(hind,fore,clamp(.50+f)),f)
 const axis=rot(X,dir)
 // Lean ribcage, tucked waist, haunches, mane.
 sweep([Q(0,.68,-.64),Q(0,.67,-.4),Q(0,.66,-.17),Q(0,.64,.2),Q(0,.71,.41),Q(0,.92,.52)],
 [[.08,.12],[.205,.253],[.152,.174],[.195,.23],[.21,.29],[.179,.18]],fur,12,axis)
 for(const s of [-1,1])for(const front of [false,true]){
   const lateral=s*(front?.114:.142),f=front?.394:-.412
   const u=(dist/stride+(s<0?.5:0)+(front?0:.62))%1,stance=.63
   // During stance df/dd = -1, so a planted paw stays put as the torso advances.
   const swing=clamp((u-stance)/(1-stance))
   const off=moving*stride*(stance*.5-u+ease(0,1,swing))
   const pf=f+off+.045*s*(1-moving)
   const foot=P(lateral,0,pf)
   foot[1]=floorY(foot[0],foot[2])+.061+moving*.157*sin(PI*swing)
   const hip=Q(lateral,.66,f), hock=add(lerp(foot,hip,.28),polar(front?-.016:-.123,dir))
   const delta=sub(hock,hip), reach=hypot(...delta)
   const bend=mul(unit(cross(delta,axis)), (front?-1:1)*sqrt(max(.003,(front?.057:.089)-reach*reach*.25)))
   const joint=add(lerp(hip,hock,.53),bend)
   sweep([hip,lerp(hip,joint,.4),joint,lerp(joint,hock,.63),hock,foot],
   [front?.071:.118,front?.08:.134,.066,.041,.038,.035],fur,7,axis,[fur,fur,fur,fur,0x594752,inky])
   ball(add(foot,polar(.033,dir,-.012)),.051,.045,.081,inky,dir,7,4)
 }
 const nod=.047*cos(phase)*moving+.015*cos(t*2.4)+look*.29
 const ha=dir+.095*sin(t*1.82)
 const H=(s,h,f)=>add(Q(0,1,.54),rot([s,h*cos(nod)+f*sin(nod),f*cos(nod)-h*sin(nod)],ha))
 sweep([H(0,0,-.18),H(0,.01,-.06),H(0,0,.09),H(0,-.045,.225),H(0,-.059,.379)],
 [[.128,.103],[.252,.209],[.203,.169],[.102,.081],[.038,.036]],cream,12,rot(X,ha))
 ball(H(0,-.049,.378),.048,.032,.031,inky,ha,8,4)
 for(const s of [-1,1]){
   const ear=H(.229*s,.393+.019*sin(4*t+s),-.082-.012*s)
   sweep([H(.131*s,.102,-.053),H(.165*s,.203,-.062),ear],[[.103,.07],[.089,.045],.008],cream,7,axis)
   tri(H(.096*s,.19,.003),H(.229*s,.181,-.02),shift(ear,0,-.035,0),0xb66465,0xe79388,0x713f56)
   ball(H(.169*s,.013,.138),.034,.032,.044,0x321e2e,ha,8,4)
   ball(H(.182*s,.026,.165),.011,.011,.012,0xffffff,ha,5,3)
   for(let j=0;j<2;j++)rod(H(.157*s,-.068*j,.02),H(s*(.29-.02*j),-.053-.089*j,-.14),.089,0,cream,6)
   rod(Q(.147*s,.83,.37),Q(.24*s,.58,.28),.108,.001,cream)
 }
 // Bushy, curving brush with delayed lateral wave and a cream tip.
 const pts=[Q(0,.755,-.493)],sizes=[.065],colors=[fur]
 for(let j=1;j<=17;j++){
   const u=j/17,bend=1.03*sin(t*3.94-u*2.95+2.57)+.27*sin(t*1.75)
   const lift=.55*cos(TAU*u-t*2.63)+.25-.78*sin(PI*u)+.84*u*u*u
   const d=polar(.093*cos(lift),dir+PI+bend,.093*sin(lift))
   const p=add(pts.at(-1),d)
   p[1]=max(floorY(p[0],p[2])+.216,p[1])
   pts.push(p);sizes.push(.012+.202*Math.pow(sin(PI*u),.7))
   colors.push(u<.27?lerp(color(fur),color(0xff786d),ease(.04,.27,u)):
    lerp(color(0xff625d),color(0xffe6ad),ease(.67,.89,u)))
 }
 sweep(pts,sizes,fur,11,null,colors)
}
function guardian(){
 // Geometry in a local frame; translated, turned and clipped at the water by the renderer.
 kind=JADE
 const teal=0x457065,light=0x7b956f,gold=0xd1b861,dark=0x203e42
 ball([0,.08,0],1.21,.871,.945,teal,0,18,9)
 for(const s of [-1,1]){
   const q=(x,y,z)=>[x*s,y,z]
   ball(q(.44,.047,.796),.416,.284,.159,dark,s*.3,10,5,.14*s)
   kind=GLOW
   sweep([q(.22,.04,.989),q(.39,.101,1.013),q(.6,.14,.94),q(.726,.213,.844)],[.006,.077,.062,.001],0xe5ffff,8)
   kind=JADE
   // Chiselled brow, cheek plates and curling stone whiskers.
   sweep([q(.032,.134,1.04),q(.365,.332,.957),q(.83,.366,.69),q(1.09,.59,.43)],
     [.113,.171,.155,.019],light)
   for(let j=0;j<4;j++)
    sweep([q(.81,.34-j*.22,.28),q(1.13,.29-j*.202,.35),q(1.44-j*.081,.53-j*.316,.17)],
    [.25,.16,.004],j%2?teal:light)
   const curl=[q(.18,-.155,1),q(.415,-.328,1),q(.734,-.303,.884),q(.864,-.13,.788),q(.775,-.049,.847),q(.667,-.102,.906)]
   sweep(curl,[.076,.134,.138,.101,.071,.024],0x759880)
   sweep([q(.23,-.24,.87),q(.43,-.55,.77),q(.275,-.872,.535)],[.17,.195,.009],teal)
   sweep([q(.72,.48,0),q(1.11,.7,.06),q(1.20,1.09,.06),q(1.096,1.38,.064)],[.214,.187,.149,0],light)
   kind=BRASS;ball(q(1.116,-.38,.311),.081,.151,.083,gold)
   kind=JADE
 }
 sweep([[0,.23,.938],[0,-.094,1.123],[0,-.539,1.109]],[[.135,.142],[.224,.172],.011],light,8,X)
 sweep([[0,-.393,.45],[0,-.7,.557],[0,-1.014,.51]],[.381,.287,.007],light)
 kind=BRASS;ball([0,.427,.961],.102,.182,.087,gold,0,6,4)
 kind=JADE
 for(let j=0;j<10;j++){
   const a=j*TAU/10
   sweep([polar(.75,a,.53),polar(.926,a,.8),polar(.99,a,1.036)],[.23,.175,.003],j%2?light:teal,6)
 }
}
function lotus(origin,t,u){
 kind=GLOW
 for(let k=0;k<3;k++)for(let j=0;j<8;j++){
   const a=TAU*j/8+k*.42+.049*sin(t)
   const reach=(.93-k*.225)*(.34+.65*u),p=add(origin,polar(.07,a,.78))
   const q=add(origin,polar(.62*reach,a,1.016+k*.11))
   const tip=add(origin,polar(reach,a,1.25+k*.178+.29*(1-u)+.057*sin(a*4+t)))
   sweep([p,q,tip],[[.06,.018],[.22-.041*k,.09],.004],0,6,polar(1,a+PI/2),
    [0xffe593,k===1?0xff91c9:k===2?0xffda8a:0xc684ea,j%3?0xffdbe5:0x8bfff0])
 }
}
function effects(t,s,center){
 kind=BRASS
 for(let i=0;i<7;i++){
   const a=i*2.1+.29*sin(i*7)+t*.075,p=polar(2.18-.199*sin(i*71),a,waterY+.015+.007*sin(i+t))
   rod(p,shift(p,0,.026,0),.14,.14,i%2?0xb4a143:0xdbb940,14)
 }
 for(const [k,p] of lamps.entries()){
   kind=FLAME
   const base=shift(p,0,.79,0)
   for(let j=0;j<4;j++){
     const a=t*5+k+TAU*j/3,b=add(base,polar(j?.127:0,a))
     const h=(j?.36:.64)*(1+.15*sin(2*a))*(1-.86*dim(s))
     sweep([b,shift(b,0,h*.26,0),add(b,polar(.063,a,h*.62)),add(b,polar(.094,a-1,h))],
     [.07,j?.089:.16,j?.04:.083,.001],0,7,null,[0xffa135,0xfff29d,0xffcf59,0xff6b45])
   }
 }
 if(s>1.5){
   const open=ease(2.42,3.53,s)
   // Thin curling filaments grow out of the glowing crown.
   kind=GLOW
   if(open>.02)for(let j=0;j<9;j++){
     const a=j*TAU/9+t*.59,h=open*(.71+.32*sin(t*3.71+j))
     const pts=seq(8,(_,u)=>add(center,polar(.41+.17*sin(a+u*7.1),a+u*.87,1.12+u*h)))
     sweep(pts,seq(8,(_,u)=>(1-u)*.042*open),j%3===0?0x88febd:j%3===1?0xff71bc:0xffdb82,4)
   }
   lotus(shift(center,0,-1.02*(1-open),0),t,open)
 }
 kind=FLAME
 for(let i=0;i<105;i++){
   const a=i*17.36+t*.2,k=(i*.137+t*.41)%1
   const p=i<30?add(lamps[i%2],polar(.171,a+k,1+k*1.03)):
    i<61?add(center,polar(.57+.49*k,a,1.07+1.53*k)):polar(3+i%6+.31*sin(a),a*.19,2+1.36*sin(a*3.1))
   if(i>=30 && i<61 && s<2.68)continue
   const w=(i<30?.016:.024)*sin(k*PI)
   ball(p,w,w*(i<61?1.94:1),w,i%3?0xffe99a:0xc1fff2,0,4,2)
 }
}
