const overlay=document.querySelector('#dialogue'),g=overlay.getContext("2d")
const hud=document.querySelector('footer'),pauseButton=document.querySelector('#pause')
const talk=document.querySelector('#call'),keyset=new Set()
let time,omen,free,state,yaw,pitch,zoom,paused,hidden,focus,span,angle,tilt,started
const S=STORY,RING=3.85
// [start, end, speaker (0 guardian, 1 fox), text] in seconds after the awakening.
const LINES=[
 [S.ask,7.2,0,'小狐狸，你愿以什么作赌注？'],
 [S.trial+.3,15.0,0,'穿过三道水环，泉火就是你的。'],
 [S.gift+.5,S.vanish+1.4,0,'灵泉收下了。'],
]
// The fox's whole route: up the steps, one lap of the stone ring through the water rings, then away.
function script(t){
 const s=t-4.21
 const u=.23*ease(-.3,1,t)+.45*ease(1.38,2.92,t)+.32*ease(2.85,4.15,t)
 let r=mix(5.8,endR,u),a=pathAngle,dir=PI+pathAngle,dist=(5.8-endR)*u
 let walk=clamp(1-ease(.73,1,t)+ease(1.31,1.65,t)-ease(3.81,4.18,t))
 if(s>=S.go){
   const k=lapU(s),inside=ease(0,.07,k)*ease(1,.93,k)
   r=mix(endR,RING,inside);a=pathAngle+TAU*k
   dist+=(TAU*RING)*k
   dir=k<.5?mix(PI+pathAngle,pathAngle+PI/2+TAU*k,ease(0,.05,k)):mix(pathAngle+PI/2+TAU*(k-1),PI+pathAngle,ease(.95,1,k))
   walk=clamp(ease(0,.04,k)*ease(1,.96,k)*1.5)
   if(s>=S.crouch){
     // A short run-up to the rim, then the leap into the spring.
     const runup=ease(S.crouch+.35,S.jump,s),k=clamp((s-S.jump)/(S.dive-S.jump))
     r=mix(mix(endR,2.95,runup),.5,k)
     dist+=(endR-2.95)*runup+2.45*k
     walk=runup<1?sin(PI*runup):0
   }
 }
 const [x,,z]=polar(r,a)
 return {x,z,dir,distance:dist,walk}
}
function reset(){
 time=0;omen=-1;started=false;free=false;state=script(0);yaw=0;pitch=.599;zoom=1;paused=false;hidden=false
 angle=0;tilt=.599;focus=null;span=null
 keyset.clear()
}
const keys={KeyW:[0,-1],KeyA:[-1,0],KeyS:[0,1],KeyD:[1,0],
 ArrowUp:[0,-1],ArrowLeft:[-1,0],ArrowDown:[0,1],ArrowRight:[1,0]}
function valid(x,z){
 const r=hypot(x,z),[side,,forward]=rot([x,0,z],-pathAngle)
 if(r<3.02|| (r>4.96&& !(abs(side)<.60&&forward>4.5&&forward<6.64)))return false
 if(abs(abs(side)-.9)<.26 && min(abs(forward-3.35),abs(forward-4.68))<.27)return false
 return [...posts,...lamps].every(p=>hypot(x-p[0],z-p[2])>.62)
}
function track(dt,angle){
 let dx=0,dz=0
 for(const k of keyset){dx+=keys[k][0];dz+=keys[k][1]}
 let speed=0
 if(dx||dz){
   const d=angle+atan2(dx,dz)
   const delta=atan2(sin(d-state.dir),cos(d-state.dir))
   state.dir+=delta*(1-exp(-dt*18))
   const v=dt*2.31*clamp(1.26-.47*abs(delta))
   const {x,z}=state,nx=x+v*sin(d),nz=z+v*cos(d)
   if(valid(nx,nz)){state.x=nx;state.z=nz}
   else if(valid(nx,z))state.x=nx
   else if(valid(x,nz))state.z=nz
   const walked=hypot(x-state.x,z-state.z)
   state.distance+=walked;speed=clamp(walked/max(.0001,dt)*1.7)
 }
 state.walk=mix(state.walk,speed,1-exp(-dt*18))
}
function invoke(){
 if(omen>=0){
   if(omen<S.ask)return
   hidden=!hidden
 }else if(hypot(state.x,state.z)<3.87){
   omen=0;started=true;free=true
   state.dir=atan2(-state.x,-state.z)
 }
}
const key=(s,k)=>{
 if(s<=k[0][0])return k[0][1]
 for(let i=1;i<k.length;i++)if(s<k[i][0])return mix(k[i-1][1],k[i][1],ease(k[i-1][0],k[i][0],s))
 return k.at(-1)[1]
}
// Poses the fox performs while the story runs; walking by hand blends them out.
function acting(s){
 const e=(a,b)=>ease(a,b,s)
 const calm=free?1-clamp(state.walk*1.4):1
 const bow=e(S.bow,S.bow+.8)*(1-e(S.offer+.5,S.offer+1.3))
 const back=e(S.look,S.look+.8)*(1-e(9.0,9.7,s))*calm
 const run=free?0:e(S.go,S.go+.3,s)*(1-e(S.go+S.lap-.3,S.go+S.lap+.2,s))+e(S.crouch+.35,S.crouch+.6,s)*(1-e(S.jump,S.jump+.1,s))
 // Before the last leap the fox gathers itself, then leaves the ground in an arc that ends under the water.
 const dive=clamp((s-S.jump)/(S.dive-S.jump)),crouch=e(S.crouch,S.crouch+.5)*(1-e(S.jump-.15,S.jump+.1))
 let lk=.5,on=0,squash=0
 for(const h of STORY.hits){
   const k=clamp((s-h+.3)/.6)
   if(k>0&&k<1){lk=k;on=1}
   squash=max(squash,sin(PI*clamp((s-h-.3)/.3)))
 }
 if(dive>0&&dive<1){on=1;lk=dive}
 return {
  calm,back,run,leapOn:on,leapK:lk,squash:squash*run,dive,
  bow:max(bow,crouch)*calm,
  look:e(.98,3.67,s)*(1-.75*clamp(back))*(1-.6*max(bow,crouch))*(1-.6*run),
  ember:e(S.ember,S.ember+.9)*(1-e(S.offer,S.offer+.5)),
  tailUp:(e(S.bow-.3,S.bow+.8)*(1-e(S.offer+.8,S.offer+1.8))+crouch)*calm+.3*run,
  gift:e(S.gift,S.gift+1),
  happy:e(S.gift+.3,S.gift+1.2),
  hop:(.62*on*sin(PI*lk)*run+.1*sin(PI*clamp((s-S.gift-.3)/.45)))*calm,
  lift:dive>0?5.8*dive*(1-dive)-1.7*dive*dive:0,
  hidden:s>=S.dive+.05,
 }
}
// Automatic camera: wide for the awakening, close for the decision, a raised three-quarter view for the
// trial, close again for the gift, then back to the opening wide shot as the fox leaves.
function camera(s,dt){
 if(window.FIX){angle=FIX.angle;tilt=FIX.tilt;span=FIX.span;focus=FIX.focus;return}
 const pull=ease(-.64,1.49,s)
 const mid=key(s,[[S.offer+1,0],[S.go+.2,1],[S.bloom+.6,1],[S.gift+.3,0]])
 const base=lerp(lerp([state.x,.87,max(0,state.z-1.8)],[0,1.88,0],pull),[0,1.15,0],mid)
 if(!free){
   const near=key(s,[[S.look-.2,0],[9.2,1],[S.offer+1,.85],[S.go+.2,0],[S.bloom+.3,0],[S.gift+.3,1],[S.vanish,1],[S.vanish+1.2,.35],[S.crouch+.6,.35],[S.jump,1],[S.dive+.2,1],[S.end,0]])
   angle=.21*pull+key(s,[[S.look-.2,0],[9.2,-1.0],[S.offer+1,-1.0],[S.go+.2,-1.1],[S.go+S.lap,-.55],[S.bloom+.6,-.3],[S.gift+.3,-.95],[S.vanish,-.95],[S.vanish+1.2,-.45],[S.crouch+.6,-.45],[S.jump,-1.0],[S.dive+.2,-1.0],[S.end,0]])
   tilt=key(s,[[S.look-.2,.599],[9.2,.36],[S.offer+1,.42],[S.go+.2,.68],[S.go+S.lap,.68],[S.bloom+.6,.5],[S.gift+.3,.36],[S.vanish,.36],[S.vanish+1.2,.52],[S.crouch+.6,.52],[S.jump,.4],[S.dive+.2,.4],[S.end,.6]])
   span=key(s,[[-.64,15.62],[1.49,24.3],[S.look-.2,24.3],[9.2,10.5],[S.offer+1,13],[S.go+.2,13.5],[S.go+S.lap,13.5],[S.bloom+.6,13.5],[S.gift+.3,11.5],[S.vanish,11.5],[S.vanish+1.2,15],[S.crouch+.6,15],[S.jump,11],[S.dive+.2,11],[S.end,24.3]])
   focus=lerp(base,lerp([state.x,1.3,state.z],[0,1.5,0],.3),near)
 }else{
   const k=1-exp(-dt*6),goal=mix(15.62,24.3,pull)*zoom
   focus=lerp(focus??base,lerp([state.x*.51,1.08,state.z*.53],[0,1.88,0],pull),k)
   span=mix(span??goal,goal,k)
   angle=mix(angle,yaw+.21*pull,k);tilt=mix(tilt,pitch,k)
 }
}
function speak(anchors,s){
 if(overlay.width!==canvas.width||overlay.height!==canvas.height){
   overlay.width=canvas.width;overlay.height=canvas.height
 }
 const w=overlay.width,h=overlay.height
 g.clearRect(0,0,w,h)
 if(hidden)return
 const ratio=min(w/534,h/720)
 for(const L of LINES){
   const age=s-L[0],pos=anchors[L[2]?'fox':'guard']
   if(age<0||s>L[1]+.4||pos[1]<.129||pos[1]>.93)continue
   const scale=ratio*(.82+.18*ease(0,.22,age)),foxLine=!!L[2]
   g.save()
   g.font='bold 23px "KaiTi","STKaiti",serif'
   const tw=g.measureText(L[3]).width,hw=max(150,tw/2+52),k=scale*1.16
   g.translate(clamp(pos[0]*w,hw*k+6,w-hw*k-6),max(pos[1]*h,113*scale))
   g.scale(k,scale)
   g.globalAlpha=ease(0,.175,age)*(1-ease(L[1],L[1]+.4,s))
   const b=new Path2D(`M ${-hw} -59 Q ${-hw+45} -110 -22 -103 Q ${hw-95} -105 ${hw-25} -85 L ${hw-9} -76 L ${hw-1} -56 L ${hw-11} -48 L ${hw-23} -33 Q ${hw-95} -22 17 -25 L 1 1 L -13 -24 Q ${-hw+56} -22 ${-hw+11} -40 Z`)
   g.shadowBlur=12*scale;g.shadowColor=foxLine?'#ff9a5c':'#ff96be'
   g.fillStyle=foxLine?'#fff3dc':'#1c1423';g.fill(b);g.shadowBlur=0
   g.strokeStyle=foxLine?'#d9603f':'#ffefd4';g.lineWidth=2.4;g.stroke(b)
   g.fillStyle=foxLine?'#3b2430':'#fff2dd';g.textBaseline='middle'
   g.fillText(L[3].slice(0,Math.floor(age*10)),-tw/2,-62)
   g.restore()
 }
 const k=ease(S.title,S.title+1.3,s)
 if(k>0){
   g.save();g.globalAlpha=k;textBaseline='middle';textAlign='center'
   g.shadowColor='#ffb6d0';g.shadowBlur=18*ratio;g.fillStyle='#fff2dd'
   g.font=`bold ${62*ratio}px "KaiTi","STKaiti",serif`
   ;[...'狐与灵泉'].forEach((ch,i)=>g.fillText(ch,w*.5+(i-1.5)*86*ratio,h*.84+(1-k)*12*ratio))
   g.shadowBlur=0;g.fillStyle='#ffe1a8';g.fillRect(w*.5-118*ratio,h*.84+50*ratio,236*ratio,2*ratio)
   g.restore()
 }
}
function step(dt){
 dt=paused?0:dt;time+=dt
 if(!free){
   state=script(time)
   omen=time-4.21
   started=omen>=0
 }else if(started)omen+=dt
 camera(omen,dt)
 if(free)track(dt,angle)
 speak(render({t:time,s:omen,state,angle,pitch:tilt,span,focus,act:acting(omen)}),omen)
 const label=paused?'继续':'暂停'
 if(pauseButton.textContent!==label)pauseButton.textContent=label
 talk.hidden=!(free&&omen<0||omen>=S.ask)
 const near=hypot(state.x,state.z)<3.87
 talk.disabled=omen<0&&!near
 const hint=omen>=S.ask?(hidden?'听泉灵说话':'收起对话'):(near?'E  唤醒泉灵':'靠近泉水')
 if(talk.textContent!==hint)talk.textContent=hint
}
reset()
const capture=location.hash==="#capture"
document.querySelector('#again').onclick=reset
pauseButton.onclick=()=>paused=!paused
talk.onclick=invoke
let fade
function wake(){
 if(capture)return
 hud.classList.remove('quiet')
 clearTimeout(fade)
 fade=setTimeout(()=>hud.classList.add('quiet'),3600)
}
onkeydown=e=>{
 wake()
 if(keys[e.code]){
   e.preventDefault()
   if(!free&&!started)omen=-1
   free=true;hidden=omen>=S.ask;paused=false;keyset.add(e.code)
 }else if(!e.repeat){
   if(e.code==='KeyR')reset()
   if(e.code==='Space'){paused=!paused;e.preventDefault()}
   if(e.code==='KeyE')invoke()
   if(e.code==='Escape')hidden=true
 }
}
onkeyup=e=>keyset.delete(e.code)
onblur=()=>keyset.clear()
canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId)
window.onpointermove=wake
canvas.onpointermove=e=>{
 if(canvas.hasPointerCapture(e.pointerId)){
   yaw-=e.movementX*.006
   pitch=clamp(pitch+e.movementY*.004,.45,1.12)
 }
}
canvas.onwheel=e=>{zoom=clamp(zoom*exp(e.deltaY*.0008),.51,1.32);wake()}
function seek(t){time=t;step(0)}
let before
function animate(stamp){
 step(before?min(.05,(stamp-before)/1000):0)
 before=stamp
 requestAnimationFrame(animate)
}
if(capture){hud.hidden=true;seek(0)}else{wake();requestAnimationFrame(animate)}
