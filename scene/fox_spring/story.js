// What the story adds after the question: the offered flame, the water rings, the awakening, the gift.
let blossoms=null
function story(t,s,center,turn,state,act){
 const top=add(center,[0,1.28,0]),season=seasonAt(s)
 // Falling leaves turn to petals once the wave has passed them.
 kind=PLANT
 for(let i=0;i<64;i++){
   const k=(t*.075+i*.137)%1,a=i*2.399+.3*sin(t*.7+i),r=2.6+(i*5.31)%7.5
   const p=polar(r,a,.25+4.4*(1.-k))
   leaf(p,add(p,polar(.1+.06*(i%3),a+t*1.7,.04*sin(t*2.+i))),.045+.02*(i%3),lerp(color(litter[i%6]),color(i%3?0xffc4d8:0xfff0f4),clamp((season*26-r)/3.2)),.03,i*1.3)
 }
 // The fox's own fire leaves the tail tip and winds up into the crown, which closes around it.
 if(s>S.offer-.1&&s<S.give+1.2)for(let i=0;i<30;i++){
   const k=(s-S.offer-i*.035)/1.3
   if(k<=0||k>=1)continue
   const e=k*k*(3-2*k)
   const p=add(lerp(tailTip,top,e),polar(.42*sin(PI*k),i*2.4+s*2.1,1.25*sin(PI*k)))
   const w=.016+.05*sin(PI*k)
   kind=FLAME
   ball(p,w,w,w*1.7,i%3?0xffe99a:0xff9a4d,0,5,3)
 }
 if(s>S.give-.2&&s<S.bloom+1.2){
   // The wager burns on top of the closed bud until the trial is won.
   const pulse=1-.7*ease(S.bloom,S.bloom+1.2,s)
   kind=FLAME
   flame(shift(center,0,1.78,0),.5*pulse,t,[0xffa135,0xfff29d,0xffcf59,0xff6b45])
 }
 // Three rings of water rise out of the terrace; each bursts as the fox leaps through.
 for(let k=0;k<3;k++){
   const born=S.go-.9+k*.35,hit=STORY.hits[k],a=pathAngle+TAU*STORY.rings[k]
   const grow=ease(born,born+.6,s)
   if(grow<=0||s>hit+1.5)continue
   // Each hoop is turned a little off the path so it still reads as a ring when the fox crosses the screen.
   const fwd=polar(1,a+PI/2),side=add(mul(polar(1,a),cos(.62)),mul(fwd,sin(.62)))
   const burst=clamp((s-hit)/.92),R=.84*grow
   const c=polar(3.85,a,1.46-1.15*(1-grow))
   const at=(th,rad)=>add(c,add(mul(side,cos(th)*rad),[0,sin(th)*rad,0]))
   kind=GLOW
   if(burst<=0){
     // A swelling outer band, a bright core, and two spiral arms of water turning inside the hoop.
     for(let j=0;j<2;j++){
       const pts=seq(37,(_,u)=>{const th=TAU*u,wob=.045*sin(th*5+t*5+j*2.4)+.03*sin(th*9-t*7+j);return at(th,R*(1+wob))})
       sweep(pts,seq(37,(_,u)=>(.055+.05*abs(sin(u*TAU*3+t*4+j*1.7)))*grow),j?0x3fb4ee:0x86e2ff,7)
     }
     sweep(seq(37,(_,u)=>at(TAU*u,R*.97)),seq(37,(_,u)=>.024*grow),0xf4ffff,5)
     const crest=seq(13,(_,u)=>at(t*2.4+u*PI*.8,R*(.94+.025*sin(7*u+t))))
     sweep(crest,seq(13,(_,u)=>.032*grow*sin(PI*u)+.002),0xf1ffff,5)
     // Water climbs into the hoop from the ground.
     for(let j=0;j<7;j++){
       const b=at(PI*(1.5+(j-3)*.085),R*1.04),h=.22+.16*sin(t*6+j*1.9)
       sweep([shift(b,0,-h*1.5,0),shift(b,0,-h*.5,0),b],[.05*grow,.035*grow,.012],0,5,null,[0x7fd4ff,0xbff2ff,0xf4ffff])
     }
   }else{
     // The hoop opens into a flash of light, then scatters as water that turns to petals.
     const e=1-Math.pow(1-burst,2),fade=1-burst
     for(let arc=0;arc<3;arc++){
       const rim=seq(14,(_,u)=>at(TAU*(arc/3+u*(.31-.20*e)),R*(1+.78*e)))
       sweep(rim,seq(14,(_,u)=>.047*fade*sin(PI*u)+.002),0xb9e8e3,5)
     }
     for(let i=0;i<24;i++){
       const th=i*2.399,sp=.52+(i%7)*.15,petal=burst>.4&&i%2
       // Break from the former rim and fan sideways, leaving the landing
       // lane open long enough to see the toes meet the stone.
       const lateral=cos(th)*R*(.92+sp*e)
       const drift=(.24+.17*(i%5))*e
       const p=add(c,add(mul(fwd,drift),add(mul(side,lateral),[0,sin(th)*R*(.94+.34*e)-.86*e*e,0])))
       const w=(.031+.009*(i%3))*fade+.005
       if(petal)leaf(p,add(p,polar(.12,i+t*3,.04)),.041,i%4?0xffb3d1:0xffe3ec,.04)
       else ball(p,w,w*1.5,w*.80,i%3?0xbfefff:0xfff0a8,0,6,4)
     }
     // A crown of spray jumps from the terrace under the hoop.
     for(let i=0;i<18;i++){
       const th=i*TAU/18,h=(.5+.5*sin(i*2.4))*e*(1.2-e)*1.6
       ball(add(polar(3.85,a,.52+h),polar(.25+.6*e,i*TAU/18)),.05*fade+.008,.09*fade+.01,.05*fade+.008,i%2?0xbfefff:0xffffff,0,4,2)
     }
   }
 }
 // Sparks trail behind the running fox.
 // A couple of leaves lift off the stone under the leading paw and settle again.
 for(let j=0;j<S.hits.length;j++){
   const landing=ringFlight(S.hits[j],0)[1]
   const age=s-landing
   if(age<0 || age>.57)continue
   const foxAtLanding=script(landing+storyOffset)
   const contact=toeAnchor(foxAtLanding,0)
   for(let i=0;i<6;i++){
     const u=clamp((age-i*.009)/(.36+i*.032))
     const dir=foxAtLanding.dir+PI+.77*sin(i*3.81)
     const pos=add(contact,polar((.09+.08*i)*u,dir,(.14+i*.04)*4*u*(1-u)))
     const size=.086*sin(PI*u)
     if(size<.003)continue
     kind=PLANT
     leaf(pos,add(pos,polar(size,dir+u*2.7,.034*u)),.39*size,j?0xcaaa83:0xcd783a,.17)
   }
 }
 if(act.run>.1)for(let i=1;i<12;i++){
   const p=add(add(tailTip,polar(-i*.14,state.dir)),[.05*sin(i*3+t*9),.04*sin(i*1.7+t*7),.05*cos(i*2+t*8)])
   const w=.04*(1-i/12)*act.run
   kind=FLAME
   ball(p,w,w,w*1.6,i%2?0xffd27a:0xff8a4d,0,4,2)
 }
 // The crown opens and throws a burst of petals.
 if(s>S.bloom&&s<S.bloom+4){
   kind=GLOW
   for(let i=0;i<56;i++){
     const k=(s-S.bloom-i*.018)/3.2
     if(k<=0||k>=1)continue
     const a=i*2.399,p=add(top,polar((.6+2.6*k)*(1+.4*sin(i)),a,1.5*sin(PI*k)-1.9*k*k))
     leaf(p,add(p,polar(.16,a+t*2+i,.05*sin(t*3+i))),.07,i%3?0xffb3d1:0xffe3ec,.04)
   }
 }
 // One petal drifts down from the crown and settles on the tail tip.
 if(s>S.petal&&s<S.gift+.6){
   const path=k=>{const e=ease(S.petal,S.gift,k);return add(lerp(top,add(tailTip,[0,.06,0]),e),polar(.85*sin(PI*e),k*1.9,.55*sin(PI*e)))}
   kind=GLOW
   for(let j=0;j<7;j++){
     const p=path(s-j*.045),w=.034*(1-j/7)
     ball(p,w,w,w*1.5,j%2?0xffe99a:0xffb3d6,0,4,2)
   }
   const p=path(s)
   for(let j=0;j<5;j++)leaf(p,add(p,polar(.3,s*3+j*TAU/5,.1)),.11,j%2?0xff9ac8:0xffd0e2,.05)
   ball(p,.08,.05,.08,0xfff3b0,0,6,3)
 }
 // Blossoms open in the cracks of the stone ring, spreading round from the fox's side.
 if(s>S.bloom){
   if(!blossoms){
    const keep=seed;seed=7719
    blossoms=[]
    while(blossoms.length<56){
     const inner=rand()<.45,p=polar(inner?rr(2.8,3.33):rr(3.5,4.12),rr(0,TAU),inner?.785:.485)
     if(abs(atan2(sin(atan2(p[0],p[2])-pathAngle),cos(atan2(p[0],p[2])-pathAngle)))<.34)continue
     if([...posts,...lamps].some(q=>hypot(p[0]-q[0],p[2]-q[2])<.56))continue
     blossoms.push({p,a:atan2(p[0],p[2]),c:pick([0xfff4f0,0xffa6c9,0xffd86b,0xc9a6ff,0xff8fb4]),s:rr(.075,.135)})
    }
    seed=keep
   }
   for(const b of blossoms){
     const d=abs(atan2(sin(b.a-pathAngle),cos(b.a-pathAngle)))
     const k=ease(S.bloom+.5+d*.5,S.bloom+1.3+d*.5,s)
     if(k<=0)continue
     const sz=b.s*k
     kind=GLOW
     for(let j=0;j<5;j++)leaf(b.p,add(b.p,polar(sz*1.55,j*TAU/5+b.a,sz*.45)),sz*.66,b.c,.1)
     ball(add(b.p,[0,sz*.22,0]),sz*.32,sz*.22,sz*.32,0xffd86b,0,5,3)
   }
   // Fireflies thicken as the forest wakes.
   const wake=ease(S.bloom,S.bloom+3,s)
   kind=FLAME
   for(let i=0;i<80;i++){
     const k=(i*.173+t*.13)%1,a=i*2.399+t*.11,w=.03*sin(k*PI)*wake
     ball(polar(2.7+(i*7.13)%5.6,a,.45+(i*3.7)%2.3+.25*sin(t*1.3+i)),w,w,w*1.6,i%3?0xffe99a:0xc1fff2,0,4,2)
   }
 }
 // The guardian crumbles into motes of light that drift up and away.
 if(s>S.vanish&&s<S.vanish+4.4)for(let i=0;i<120;i++){
   const h=-1.1+(i*.618%1)*3,born=S.vanish+(h+1.1)/7.5*2,k=(s-born)/1.8
   if(k<=0||k>=1)continue
   const a=i*2.399,rad=.25+1.1*(i*.371%1)
   const p=add(add(center,polar(rad,a,h)),polar(.7*k,a+.5*sin(i),1.7*k+.25*sin(k*3+i)))
   const w=.055*sin(PI*k)+.008
   kind=FLAME
   ball(p,w,w,w*1.5,i%3?0xbffff0:0xfff0a8,0,4,2)
 }
 // The fox dives in: a jet of water, a crown of spray, then petals and motes rising from the ripples.
 if(s>S.dive&&s<S.dive+4){
   const e=polar(.5,pathAngle,waterY),u=s-S.dive,rise=sin(PI*clamp(u/.86))
   kind=SPRAY
   // Curved sheets of spray share the water's blue-green palette.
   if(rise>.025){
     kind=WATER_SHEET
     const sections=84
     const sheet=(a,v)=>{
       const crest=.66+.16*sin(5*a+.4)+.12*sin(8*a-.6)+.10*sin(11*a)
       const curl=rise*(.81+.13*sin(5*a))*(v*v+.26*v)
       return add(e,polar(.18+.56*u+curl,a,.012+rise*(crest*v+.26*sin(v*PI))))
     }
     for(let j=0;j<sections;j++){
       const a=TAU*j/sections,b=TAU*(j+1)/sections
       for(let row=0;row<4;row++){
         const v=row/4,w=(row+1)/4
         const P=sheet(a,v),Q=sheet(b,v),R=sheet(b,w),T=sheet(a,w)
         // Carry rim height and time to the refraction shader.
         const base=[v,u,0],lip=[w,u,0]
         tri(P,Q,R,base,base,lip);tri(P,R,T,base,lip,lip)
       }
     }
   }
   // A crown of spray, thrown up and outward.
   kind=SPRAY
   for(let i=0;i<39;i++){
     const a=i*2.399,v=1.5+(i%7)*.32,up=2.9+(i%5)*.57,p=add(e,polar(v*u,a,up*u-3.8*u*u))
     if(p[1]<waterY-.02||u>2.1)continue
     const w=(.032+.017*(i%3))*(1-u/2.1)+.008
     ball(p,w,w*1.50,w,i%3?0xb9e7dc:0xe5f8e7,0,7,4)
   }
   // Petals and motes rise from the ripples.
   for(let i=0;i<48;i++){
     const k=(u-.35-i*.02)/2.4
     if(k<=0||k>=1)continue
     const a=i*2.399,p=add(e,polar((.3+1.9*k)*(1+.4*sin(i)),a,2.1*sin(PI*k*.9)-.5*k))
     if(i%2)leaf(p,add(p,polar(.19,a+u*2+i,.05*sin(u*3+i))),.085,i%3?0xffb3d1:0xffe3ec,.04)
     else{const w=.05*sin(PI*k)+.006;ball(p,w,w,w*1.5,i%3?0xffe99a:0xc1fff2,0,4,2)}
   }
 }
 // The fox's fire stays on the spring, gliding round the water like a lantern.
 if(s>S.dive+.5){
   const u=s-S.dive,ang=pathAngle+u*.9,f=polar(1.25,ang,waterY+.05),g=ease(S.dive+.5,S.dive+1.4,s)
   flame(f,.5*g,t,[0x7ff0dc,0xeafff6,0xfff0a8,0x4fcfc0])
   kind=FLAME
   for(let i=1;i<10;i++){
     const q=polar(1.25,ang-i*.07,waterY+.08+.05*sin(i+t*5)),w=.04*(1-i/10)*g
     ball(q,w,w,w*1.5,i%2?0xeafff6:0xfff0a8,0,4,2)
   }
 }
 // The guardian's eyes soften from a stern slit to a gentle arch.
 const warm=ease(S.bloom,S.bloom+1.2,s)
 kind=GLOW
 for(const s of [-1,1]){
   const q=(x,y,z)=>add(center,rot([x*s,y,z],turn))
   sweep([q(.22,.04+.05*warm,.989),q(.39,.101+.075*warm,1.013),q(.6,.14+.03*warm,.94),q(.726,.213-.07*warm,.844)],
    [.006,.077,.062,.001],warm>.5?0xfff3c4:0xe5ffff,8)
 }
}
