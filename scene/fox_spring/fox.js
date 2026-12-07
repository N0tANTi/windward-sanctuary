let tailTip=[0,1,0],headTop=[0,1,0]
const pawPositions=Array.from({length:4},()=>[0,-10,0])
const bodyProfile=[
 [-.75,.012,.75,.79],[-.69,.127,.62,.91],[-.56,.205,.53,1.02],[-.41,.216,.52,1.04],
 [-.19,.17,.57,.988],[.02,.183,.485,1.005],[.22,.223,.394,1.065],[.36,.224,.4,1.105],
 [.47,.189,.48,1.15],[.59,.152,.66,1.205],[.71,.136,.865,1.22],[.79,.033,1.04,1.13]
]
function fox(x,z,dir,dist,moving,t,a){
 kind=FUR
 const K=1.25,run=a.run||0,s=t-storyOffset
 const route=a.scripted?sampleRoute(t):null,phase=TAU*(route?route.cycle:dist/mix(walkStride,gallopStride,run))
 const speed=route?route.speed/2:moving,walk=clamp(speed)*(1-run),gallop=run*clamp(speed)
 const jump=a.jump,air=clamp(jump.height/.78),dive=a.dive
 const gather=(1-cos(phase+.44))*.5*gallop*(1-air)
 const bob=.026*walk*cos(2*phase-.25)+.048*gallop*sin(phase+.75)*(1-air)
 const lifted=.27*ease(0,.24,dive)-1.17*ease(.24,1.13,dive)
 const pitch=.281*jump.stretch+.091*gallop*sin(phase+1.9)*(1-air)-.147*jump.land+.070*jump.coil+lifted
 const offer=a.bow,back=a.back
 // The near paw lifts as the fox weighs its answer. Its chest moves onto the
 // supporting side first. Eyes, head and shoulder return to the spring in turn.
 const curiosity=ease(S.look-.54,S.look+.13,s)*(1-ease(S.bow-.53,S.bow+.10,s))*a.calm
 const listen=ease(S.ask-.54,S.ask+.13,s)*(1-ease(S.ask+.2,S.ask+.83,s))
 const sniff=ease(1.3,2.1,t)*(1-ease(2.5,3.22,t))+.66*ease(S.gift-.36,S.gift+.18,s)*(1-ease(S.gift+.45,S.gift+1.18,s))
 const breathe=sin(t*2.36+.16*sin(t*.90)),still=1-clamp(speed)
 const root=scriptPoseGround(x,z,dir)
 const feet=route?pawLayout.map((_,j)=>scriptedPaw(t,j,a,route)):null
 const compression=[0,0]
 const girdleArc=leg=>{
   const [off,on]=ringFlight(jump.hit,leg),u=clamp((s-off)/(on-off))
   return .78*4*u*(1-u)
 }
 const frontArc=girdleArc(0),rearArc=girdleArc(2)
 const P=(side,y,f)=>add([x,y,z],rot([side,0,f],dir))
 const Q=(side,y,f)=>{
   const shoulder=ease(-.36,.39,f),loins=1-shoulder,spine=sin(PI*clamp((f+.60)/1.06))
   const undulate=(.058*sin(phase+.28-.92*shoulder)*gallop*(1-air)+.018*walk*sin(phase*2-1.01*shoulder))
   const landing=jump.land,gathered=gather+.62*jump.coil+.43*landing
   const length=f*(1-.115*gathered+.115*air)+.029*cos(phase-.2)*walk*(shoulder-.5)
   const forward=K*(length+.032*offer*shoulder)
   const turn=.29*back*shoulder+.042*walk*sin(phase-.8*shoulder)*(2*shoulder-1)
   const lat=side*K+.033*walk*sin(phase+.2-.72*shoulder)+.014*still*sin(t*1.53)-.075*curiosity*shoulder
   const roll=-.115*a.bank+.042*walk*sin(phase-.2)-.068*curiosity+.16*back*shoulder
   const dy=y-.75,base=.75+dy*cos(pitch)+forward*sin(pitch)+side*sin(roll)
   const spineLift=.58*(mix(rearArc,frontArc,shoulder)-jump.height)*a.calm
   const h=base+root(shoulder)+a.lift+a.hop+bob+undulate+spine*(.121*gathered-.052*air)+spineLift-mix(compression[0],compression[1],shoulder)
     -.19*offer*shoulder+.035*offer*loins-.093*landing*shoulder-.067*jump.coil*loins+.012*breathe*(.3+.7*shoulder)
   const local=rot([lat-dy*sin(roll),0,forward*cos(pitch)-dy*sin(pitch)],turn)
   return P(local[0],h,local[2])
 }
 if(feet && dive<.19){
   const load=[0,0]
   feet.forEach((p,j)=>{
     const front=j<2,end=front?1:0,side=j%2?1:-1
     const hip=Q(side*.11,front?.835:.85,front?.39:-.455)
     const ankle=add(p,polar(front?-.036:-.124,dir,front?.111:.186))
     const reach=front?.78:.84,lateral=hypot(hip[0]-ankle[0],hip[2]-ankle[2])
     const maxHeight=sqrt(max(.07,reach*reach-lateral*lateral))
     load[end]=max(load[end],hip[1]-ankle[1]-maxHeight)
   })
   for(let i=0;i<2;i++)compression[i]=.18*(1-exp(-max(0,load[i])/.18))*(1-ease(0,.19,dive))
 }
 // Weight travels from each shoulder blade into the ribcage and along the waist.
 foxSkin(seq(30,(i)=>{
   const f=mix(-.75,.79,i/29),[w,bottom,top]=foxProfile(bodyProfile,f)
   return seq(24,(_,v)=>{
     const th=TAU*v,side=cos(th),up=sin(th)
     const y=mix(bottom,top,.5+.5*up)
     const blade=ease(.02,.34,f)*(1-ease(.36,.65,f))
     const movingBlade=.051*blade*side*(walk*sin(phase)+gallop*cos(phase+.32))*(1-air)
     const stretch=1+.028*breathe*blade+.03*gather
     // The throat fringe and hip are part of the silhouette, so no hard
     // seam crosses the bib or the top of the hind leg during a head turn.
     const chest=ease(.22,.46,f)*(1-ease(.48,.68,f))
     const fringe=chest*ease(-.25,.93,-up)*(.43+.57*(.5+.5*cos(7*th))**2)
     const rump=exp(-((f+.48)**2)/.023)*exp(-((up+.16)**2)/.45)
     const p=Q((w+.041*rump)*side*stretch,y-.065*fringe,f+movingBlade+.035*fringe)
     const saddle=ease(-.15,.95,up)*(1-.70*ease(.31,.70,f))
     const bib=ease(.20,.55,f-.13*up)*(1-ease(.07,.62,up))
     let c=peltMix(0xf5e8d2,0xc2b09b,.72*saddle)
     c=peltMix(c,0xfff9e6,bib)
     const collar=chest*(1-ease(.04,.41,abs(up+.09+.06*sin(5*th))))
     c=peltMix(c,0xd5bea5,collar*.25)
     c=peltMix(c,0xf6e2c8,.32*ease(.14,.92,-up))
     return {p,c}
   })
 }))
 const bodyAxis=rot(X,dir)
 for(let j=0;j<4;j++){
   const side=j%2?1:-1,front=j<2
   const lat=pawLayout[j][0],f=front?.39:-.455
   const v=route?route.phases[j]:dist/walkStride+[.04,.54,.79,.29][j]
   const paced=route?lapLegPhase(s,j):null
   const contact=paced??v-Math.floor(v),duty=paced===null?mix(.64,.43,run):.43
   const swing=clamp((contact-duty)/(1-duty))
   let foot
   if(route){
     foot=feet[j]
   }else{
     const stride=walkStride*(duty*.5-contact+ease(0,1,swing))*moving
     foot=P(lat,0,f*K+stride)
     foot[1]=floorY(foot[0],foot[2])+.043+.16*moving*sin(PI*swing)+a.hop+a.lift
   }
   const flying=clamp(dive)
   const pawHeight=front?.14+.18*sin(PI*flying)-.11*ease(.51,.92,flying):
     .20+.25*sin(PI*flying)-.085*ease(.75,1,flying)
   const extension=front?.48*ease(.30,.85,flying)-.14*sin(PI*flying):-.44*sin(PI*flying)+.10*ease(.67,1,flying)
   const tucked=Q(lat/K,pawHeight,f+extension+.13*offer)
   if(route)foot=lerp(foot,tucked,ease(0,.18,dive))
   pawPositions[j]=foot
   const flex=sin(PI*swing)*clamp(speed)*(1-air)
   const padRoll=(-.67*sin(PI*clamp((contact-duty+.13)/.19))+.27*sin(PI*swing))*
     clamp(speed)*(1-air)+.39*air*sin(PI*jump.flight)-.40*dive-.27*(j===1?curiosity:0)
   foxLeg(Q,foot,bodyAxis,dir,side,front,f,walk,phase,flex,padRoll)
 }
 const neck=Q(0,1.046,.537)
 const headYaw=dir+1.57*back+.067*still*sin(t*.89+.4)+.081*listen+.11*curiosity
 const neckYaw=dir+.79*back+.045*still*sin(t*.89)
 const headDip=.074*a.look-.27*offer-.16*sniff-.13*back+.029*still*breathe+
   (.40+.58*ease(.25,.92,dive))*pitch-.041*gallop+.038*walk*sin(2*phase-1.4)
 const base=add(neck,rot([0,.105+.055*a.look-.032*sniff,.202+.042*sniff],neckYaw))
 const chinTilt=-.12*curiosity-.048*listen+.032*still*sin(t*1.41+.5)
 const H=(side,h,f)=>{
   const lr=side*cos(chinTilt)-h*sin(chinTilt),ud=h*cos(chinTilt)+side*sin(chinTilt)
   return add(base,rot([lr*K,(ud*cos(headDip)+f*sin(headDip))*K,(f*cos(headDip)-ud*sin(headDip))*K],headYaw))
 }
 const blinkAt=start=>{const u=t-start;return ease(0,.069,u)*(1-ease(.084,.19,u))}
 const blink=[2.88,6.83,9.94,12.08,14.03,17.14,24.28,27.90,30.35].reduce((v,k)=>max(v,blinkAt(k)),0)
 foxFace(H,t,listen,back,gallop,air,blink,curiosity+sniff*.25)
 headTop=H(0,.485,0)
 const points=[Q(0,.835,-.62)],radii=[]
 for(let j=1;j<=25;j++){
   const u=j/25,delay=.30*u+.12*u*u
   const history=t-delay,heading=route?script(history).dir:dir
   const turn=.17*sin(history*2.3-2.1*u)*clamp(speed)+(.25+.23*u)*sin(history*1.91-2.25*u+.5)
     +.28*back+.17*a.happy*sin(history*3.45-2*u)
   const lag=a.scripted?ringJumpAt(history-storyOffset):jump
   const tilt=-.26-.33*sin(PI*u*1.45)+.59*ease(.55,1,u)+.45*a.tailUp*ease(.02,.81,u)
     +.21*sin(history*1.67-2.8*u)+.43*lag.stretch*u+.085*gallop-pitch*(1-.69*u)
   const step=.069*K,tip=add(points[j-1],polar(step*cos(tilt),heading+PI+turn,step*sin(tilt)))
   if(!dive)tip[1]=max(tip[1],floorY(tip[0],tip[2])+.105)
   points.push(tip)
 }
 // Fur lies in broad overlapping bands down a single tapered brush.
 // Irregular tips are part of the silhouette and stay attached as the brush bends.
 for(let j=0;j<points.length;j++){
   const u=j/25
   radii.push(foxProfile([[0,.078],[.10,.106],[.30,.181],[.52,.216],[.66,.207],[.82,.148],[.93,.072],[1,.002]],u)[0]*K)
 }
 foxSkin(points.map((p,j)=>{
   const u=j/25,tangent=unit(sub(points[min(25,j+1)],points[max(0,j-1)]))
   const lateral=unit(cross(Y,tangent)),up=unit(cross(tangent,lateral))
   return seq(22,(_,v)=>{
     const th=TAU*v,ridge=.014*sin(7*th+2.7*u)+.012*sin(4*th-3.4*u)
     const ragged=sin(PI*u)**.8*ridge
     const tuft=(.5+.5*cos(9*th+u*3.7))**3*ease(.18,.48,u)*(1-ease(.89,1,u))
     const fringe=tuft*(.023+.023*sin(u*27.+2.*th))
     const pos=add(add(p,mul(tangent,fringe*1.7)),add(mul(lateral,(radii[j]*(1+ragged)+fringe)*cos(th)),mul(up,(radii[j]*(1+ragged)*1.06+fringe)*sin(th))))
     const strand=u+.030*sin(5*th+u*3)+.022*sin(9*th-2*u)
     let c=peltMix(0xe5c5a5,0xd8866c,ease(.045,.36,strand))
     c=peltMix(c,0xb86857,.35*ease(.2,.60,u)*ease(-.05,1,-sin(th)))
     c=peltMix(c,0xf5d4ac,ease(.60,.81,strand))
     c=peltMix(c,0xfff0ce,ease(.75,.94,strand))
     return {p:pos,c}
   })
 }))
 tailTip=points.at(-1)
 if(a.ember>.02)flame(tailTip,.42*a.ember,t,[0xffa135,0xfff29d,0xffcf59,0xff6b45])
 if(a.gift>.02)flame(shift(tailTip,0,.03,0),.72*a.gift,t,[0x7ff0dc,0xeafff6,0xfff0a8,0x4fcfc0])
}
function foxLeg(Q,foot,axis,dir,side,front,f,walk,phase,flex,padRoll){
 const timing=phase+(side>0?PI:0)
 const reachForward=dotFox(sub(foot,Q(side*.12,.75,f)),polar(1,dir))
 const blade=.026*walk*sin(timing)+clamp(reachForward*.22,-.103,.103)*(front?1:.72)
 const hip=Q(side*(front?.100:.108),front?.835:.85,f+blade)
 const ankle=add(foot,polar(front?-.036:-.124-flex*.072,dir,front?.111+.029*flex:.186+.049*flex))
 const delta=sub(ankle,hip),reach=hypot(...delta),unitLeg=unit(delta)
 const upper=front?.391:.425,lower=front?.387:.414
 const part=clamp((upper*upper-lower*lower+reach*reach)/(2*max(.001,reach)),.04,upper)
 const bend=sqrt(max(.0001,upper*upper-part*part))
 const joint=add(add(hip,mul(unitLeg,part)),mul(unit(cross(unitLeg,axis)),(front?-1:1)*bend))
 const pad=add(foot,polar(-.018,dir,.013))
 const crown=add(hip,mul(axis,-side*.055))
 const spine=[crown,lerp(hip,joint,.30),lerp(hip,joint,.70),joint,lerp(joint,ankle,.22),
   lerp(joint,ankle,.59),ankle,lerp(ankle,pad,.35),pad]
 const widths=front?[.043,.095,.081,.066,.058,.047,.035,.033,.033]:[.059,.132,.125,.095,.078,.053,.043,.036,.036]
 const depths=front?[.063,.115,.087,.075,.065,.05,.043,.036,.033]:[.082,.161,.143,.103,.084,.06,.052,.043,.035]
 const tones=[0xecddc8,0xf0e2cf,0xf5e8d2,0xf7ead4,0xf0dfc9,0xd1b79f,0xab9283,0x8c756b,0x79675f]
 // Round each stifle, elbow and hock while preserving the planted pad.
 const flesh=[],radii=[],coat=[]
 function section(i,j,u){
   flesh.push(lerp(spine[i],spine[j],u))
   radii.push([mix(widths[i],widths[j],u),mix(depths[i],depths[j],u)])
   coat.push(peltMix(tones[i],tones[j],u))
 }
 section(0,0,0)
 for(let i=0;i<spine.length-1;i++){section(i,i+1,.20);section(i,i+1,.8)}
 section(spine.length-1,spine.length-1,0)
 sweep(flesh,radii,0,14,axis,coat)
 const sole=(u)=>add(foot,polar(u*cos(padRoll),dir,.005+u*sin(padRoll)+.052*max(0,-sin(padRoll))))
 foxSkin(seq(8,(i)=>{
   const u=i/7,[w,h]=foxProfile([[0,.01,.012],[.19,.043,.035],[.48,.057,.045],[.78,.051,.032],[1,.006,.005]],u)
   const p=sole(mix(-.055,.104,u))
   return seq(12,(_,v)=>({p:add(add(p,mul(axis,w*cos(v*TAU))),[0,h*sin(v*TAU),0]),
     c:peltMix(0x806e64,0xc3a792,.58*max(0,sin(v*TAU)))}))
 }))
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
