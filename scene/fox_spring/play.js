const overlay=document.querySelector('#dialogue'),g=overlay.getContext("2d")
const hud=document.querySelector('footer'),pauseButton=document.querySelector('#pause')
const talk=document.querySelector('#call'),keyset=new Set()
let time,omen,free,state,yaw,pitch,zoom,paused,hidden,focus,span,started
function script(t){
 const u=.23*ease(-.3,1,t)+.45*ease(1.38,2.92,t)+.32*ease(2.85,4.15,t)
 const [x,,z]=polar(mix(5.8,endR,u),pathAngle)
 return {x,z,dir:PI+pathAngle,distance:(5.8-endR)*u,walk:clamp(1-ease(.73,1,t)+ease(1.31,1.65,t)-ease(3.81,4.18,t))}
}
function reset(){
 time=0;omen=-1;started=false;free=false;state=script(0);yaw=0;pitch=.599;zoom=1;paused=false;hidden=false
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
   if(omen<4.48)return
   hidden=!hidden
 }else if(hypot(state.x,state.z)<3.87){
   omen=0;started=true;free=true
   state.dir=atan2(-state.x,-state.z)
 }
}
function bubble(pos,age){
 if(overlay.width!==canvas.width||overlay.height!==canvas.height){
   overlay.width=canvas.width;overlay.height=canvas.height
 }
 const w=overlay.width,h=overlay.height
 g.clearRect(0,0,w,h)
 if(age<0||hidden||pos[1]<.129||pos[1]>.93)return
 const ratio=min(w/534,h/720),scale=ratio*(.82+.18*ease(0,.22,age))
 g.save()
 g.translate(clamp(pos[0]*w,218*scale,w-218*scale),max(pos[1]*h,113*scale))
 g.scale(scale*1.16,scale)
 g.globalAlpha=ease(0,.175,age)
 const b=new Path2D('M -205 -59 Q -160 -110 -22 -103 Q 110 -105 180 -85 L 196 -76 L 204 -56 L 193 -48 L 181 -33 Q 110 -22 17 -25 L 1 1 L -13 -24 Q -149 -22 -194 -40 Z')
 g.shadowBlur=12*scale;g.shadowColor='#ff96be'
 g.fillStyle='#1c1423';g.fill(b);g.shadowBlur=0
 g.strokeStyle='#ffefd4';g.lineWidth=2.4;g.stroke(b)
 g.font='bold 23px "KaiTi","STKaiti",serif';g.fillStyle='#fff2dd';g.textBaseline='middle'
 const msg='小狐狸，你愿以什么作赌注？'
 g.fillText(msg.slice(0,Math.floor(age*9)), -g.measureText(msg).width/2,-62)
 g.restore()
}
function step(dt){
 dt=paused?0:dt;time+=dt
 if(!free){
   state=script(time)
   omen=time-4.21
   started=omen>=0
 }else if(started)omen+=dt
 const pull=ease(-.64,1.49,omen)
 const angle=yaw+.21*pull
 if(free)track(dt,angle)
 const target=lerp([state.x,.87,max(0,state.z-1.8)],[0,1.88,0],pull)
 const goal=mix(15.62,24.3,pull)
 if(!free||!focus){focus=target;span=goal}
 else{
   const k=1-exp(-dt*6)
   focus=lerp(focus,lerp([state.x*.51,1.08,state.z*.53],[0,1.88,0],pull),k)
   span=mix(span,goal,k)
 }
 const xy=render(time,omen,state,angle,pitch,span*zoom,focus)
 bubble(xy,omen-4.48)
 const label=paused?'继续':'暂停'
 if(pauseButton.textContent!==label)pauseButton.textContent=label
 talk.hidden=!(free&&omen<0||omen>=4.48)
 const near=hypot(state.x,state.z)<3.87
 talk.disabled=omen<0&&!near
 const hint=omen>=4.48?(hidden?'听泉灵说话':'收起对话'):(near?'E  唤醒泉灵':'靠近泉水')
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
   free=true;hidden=omen>=4.48;paused=false;keyset.add(e.code)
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
