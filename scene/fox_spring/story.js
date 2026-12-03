// What the story adds after the question: the offered flame, the answering petal, the awakening.
let blossoms=null
function story(t,s,center,turn){
 const top=add(center,[0,1.28,0])
 // Petals drift down through the clearing.
 kind=PLANT
 for(let i=0;i<28;i++){
   const k=(t*.085+i*.137)%1,a=i*2.399+.3*sin(t*.7+i)
   const p=polar(2.6+(i*5.31)%6.5,a,.25+4.2*(1.-k))
   leaf(p,add(p,polar(.11,a+t*1.7,.04*sin(t*2.+i))),.05,i%3?0xffc4d8:0xfff0f4,.03,i*1.3)
 }
 // The fox's own fire leaves the tail tip and winds up into the crown.
 if(s>STORY.offer-.1&&s<STORY.give+1.2)for(let i=0;i<30;i++){
   const k=(s-STORY.offer-i*.035)/1.45
   if(k<=0||k>=1)continue
   const e=k*k*(3-2*k)
   const p=add(lerp(tailTip,top,e),polar(.42*sin(PI*k),i*2.4+s*2.1,1.25*sin(PI*k)))
   const w=.016+.05*sin(PI*k)
   kind=FLAME
   ball(p,w,w,w*1.7,i%3?0xffe99a:0xff9a4d,0,5,3)
 }
 // One petal drifts down from the crown and settles on the tail tip.
 if(s>STORY.petal&&s<STORY.gift+.6){
   const path=k=>{const e=ease(STORY.petal,STORY.gift,k);return add(lerp(top,add(tailTip,[0,.06,0]),e),polar(.85*sin(PI*e),k*1.9,.55*sin(PI*e)))}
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
 if(s>STORY.bloom){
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
     const k=ease(STORY.bloom+.5+d*.5,STORY.bloom+1.3+d*.5,s)
     if(k<=0)continue
     const sz=b.s*k
     kind=GLOW
     for(let j=0;j<5;j++)leaf(b.p,add(b.p,polar(sz*1.55,j*TAU/5+b.a,sz*.45)),sz*.66,b.c,.1)
     ball(add(b.p,[0,sz*.22,0]),sz*.32,sz*.22,sz*.32,0xffd86b,0,5,3)
   }
   // Fireflies thicken as the forest wakes.
   const wake=ease(STORY.bloom,STORY.bloom+3,s)
   kind=FLAME
   for(let i=0;i<80;i++){
     const k=(i*.173+t*.13)%1,a=i*2.399+t*.11,w=.03*sin(k*PI)*wake
     ball(polar(2.7+(i*7.13)%5.6,a,.45+(i*3.7)%2.3+.25*sin(t*1.3+i)),w,w,w*1.6,i%3?0xffe99a:0xc1fff2,0,4,2)
   }
 }
 // The guardian's eyes soften from a stern slit to a gentle arch.
 const warm=ease(STORY.give,STORY.bloom+1.2,s)
 kind=GLOW
 for(const s of [-1,1]){
   const q=(x,y,z)=>add(center,rot([x*s,y,z],turn))
   sweep([q(.22,.04+.05*warm,.989),q(.39,.101+.075*warm,1.013),q(.6,.14+.03*warm,.94),q(.726,.213-.07*warm,.844)],
    [.006,.077,.062,.001],warm>.5?0xfff3c4:0xe5ffff,8)
 }
}
