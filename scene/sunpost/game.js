const screenCanvas=document.querySelector("#scene"), context=screenCanvas.getContext("2d",{alpha:false});
const courier=makeCourier(baked),capture=location.hash==="#capture",held=new Set();
const groundTiles=[[-5,4.8,0],[5.9,10.2,.14],[11.4,16.9,.36],[21.1,26.5,.36],[27.7,32.4,.55],[39.6,49,.61]];
const mirrors=[{x:14.45,y:.36,target:2,receiver:21.80},{x:30.26,y:.55,target:1,receiver:39.92}];
const tau=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=x=>(x=clamp(x,0,1),x*x*(3-2*x));
let g,events=[],pressed=new Set(),muteNotice="";
function reset(){
  held.clear();pressed.clear();events=[];muteNotice="";
  g={x:1.65,y:0,vx:0,vy:0,face:1,support:0,phase:0,time:0,step:0,coyote:.11,buffer:0,
    dial:[0,0],angle:[0,0],turnedAt:[-5,-5],lock:[false,false],bridge:0,
    ferry:32.92,ferryTime:0,cam:-1.57,gesture:0,checkpoint:0,falls:0,done:false,doneAt:0,notice:0};
  document.querySelector("#status").textContent="折光邮路。将星信送往对岸。";
}
function emit(type){events.push({type,t:g.time});if(!capture)postSound.fx(type)}
function report(s){document.querySelector("#status").textContent=s}
function key(k,down){
  k=k.toLowerCase();
  if(down){
    if(held.has(k))return;
    if(!capture)postSound.unlock();
    if(k==="r"||(k==="e"&&g.done&&g.time-g.doneAt>1.5)){reset();return}
    if(k==="m"){muteNotice=postSound.mute()?"声音已关":"声音已开";g.notice=2}
    held.add(k);pressed.add(k);
  }else held.delete(k);
}
const keys=["a","d","arrowleft","arrowright"," ","arrowup","w","e","r","m"];
for(const action of ["keydown","keyup"])window.addEventListener(action,e=>{
  if(keys.includes(e.key.toLowerCase())){e.preventDefault();key(e.key,action==="keydown")}
});
window.addEventListener("blur",()=>{held.clear();pressed.clear()});
const touches=new Map();
for(const b of document.querySelectorAll("[data-key]")){
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);const k=b.dataset.key;touches.set(e.pointerId,k);key(k,true)};
  b.onlostpointercapture=e=>{const k=touches.get(e.pointerId);touches.delete(e.pointerId);if(k&&![...touches.values()].includes(k))key(k,false)};
}
function platforms(){
  const p=groundTiles.slice();
  if(g.bridge>.96)p.push([16.87,21.13,.36,6]);
  p.push([g.ferry-.94,g.ferry+.94,.56,7]);
  return p;
}
function nearby(){return mirrors.findIndex((m,i)=>!g.lock[i]&&Math.abs(g.x-m.x)<1.18&&Math.abs(g.y-m.y)<.55)}
function use(){
  if(g.done)return;
  const i=nearby();
  if(i>=0&&g.time-g.turnedAt[i]>.36){
    g.dial[i]=(g.dial[i]+1)%3;g.turnedAt[i]=g.time;g.gesture=1;emit("turn");return;
  }
  if(g.lock.every(Boolean)&&Math.abs(g.x-44.2)<1.14&&g.support>=0){
    g.done=true;g.doneAt=g.time;g.gesture=1;emit("deliver");report("星信已送达。按 R 可以重走邮路。");
  }
}
function physics(dt){
  g.time+=dt;g.gesture=Math.max(0,g.gesture-dt*1.8);g.notice=Math.max(0,g.notice-dt);
  if(pressed.has("e"))use();
  for(let i=0;i<2;i++){
    g.angle[i]+=(g.dial[i]-g.angle[i])*(1-Math.exp(-12*dt));
    if(!g.lock[i]&&g.dial[i]===mirrors[i].target&&g.time-g.turnedAt[i]>.31){
      g.lock[i]=true;g.checkpoint=i+1;emit("align");
      report(i===0?"第一座日镜已校准，石桥正在升起。":"第二座日镜已校准，渡台开始往返。");
    }
  }
  if(g.lock[0])g.bridge=Math.min(1,g.bridge+dt*.82);
  const oldFerry=g.ferry;
  if(g.lock[1]){
    g.ferryTime+=dt;const period=(Math.max(0,g.ferryTime-1.1)%9)/9;
    const travel=period<.10?0:period<.47?smooth((period-.1)/.37):period<.60?1:1-smooth((period-.60)/.40);
    g.ferry=32.92+6.51*travel;
  }
  if(g.support===7)g.x+=g.ferry-oldFerry;
  const dir=g.done?0:(+(held.has("arrowright")||held.has("d"))-(+(held.has("arrowleft")||held.has("a"))));
  g.vx+=clamp(3.12*dir-g.vx,-dt*(dir?12:16),dt*(dir?12:16));
  if(dir)g.face=dir;
  if([" ","w","arrowup"].some(k=>pressed.has(k)))g.buffer=.15;
  pressed.clear();g.buffer-=dt;
  if(g.support>=0)g.coyote=.105;else g.coyote-=dt;
  if(!g.done&&g.buffer>0&&g.coyote>0){g.vy=5.35;g.support=-1;g.coyote=0;g.buffer=0;emit("jump")}
  const yPrev=g.y,oldSupport=g.support;g.vy-=12.5*dt;
  g.x=clamp(g.x+g.vx*dt,-2,47);g.y+=g.vy*dt;g.support=-1;
  if(g.vy<=0)platforms().forEach(([a,b,h,id],n)=>{
    const tolerance=oldSupport>=0?.085:.012;
    if(g.x>=a-.025&&g.x<=b+.025&&yPrev>=h-tolerance&&g.y<=h+.010){
      g.support=id??n;g.y=h;g.vy=0;
    }
  });
  if(oldSupport<0&&g.support>=0)emit("land");
  if(g.support>=0){
    const old=Math.floor(g.phase/Math.PI);g.phase+=Math.abs(g.vx)*dt*tau/1.49;
    if(Math.floor(g.phase/Math.PI)!==old)emit("step");
  }
  if(g.y< -1.65){
    emit("water");g.falls++;const home=[[1.65,0,0],[14.48,.36,2],[30.32,.55,4]][g.checkpoint];
    [g.x,g.y,g.support]=home;g.vx=g.vy=0;g.face=1;g.buffer=0;g.cam=g.x-3.3;
  }
  const target=g.x-3.60+g.face*.38;
  g.cam+=(target-g.cam)*(1-Math.exp(-dt*3.7));
}
function dimensions(){
  const w=innerWidth,h=innerHeight,r=Math.min(devicePixelRatio||1,1.6,1920/w,1200/h);
  const cw=Math.round(w*r),ch=Math.round(h*r);
  if(screenCanvas.width!==cw||screenCanvas.height!==ch){screenCanvas.width=cw;screenCanvas.height=ch}
  return [cw,ch];
}
const typeface='"Microsoft YaHei","PingFang SC",system-ui,sans-serif';
function textAt(c,s,x,y,size,col,align="left",weight=500){
  c.font=weight+" "+size+"px "+typeface;c.textAlign=align;c.textBaseline="middle";c.fillStyle=col;c.fillText(s,x,y);
}
function machine(c,x,y,u,i){
  const {poly,oval,box,path}=vista;c.save();c.translate(x,y);c.scale(u/80,u/80);
  // Double cheek-plates, toothed rim, central rotating mirror and a stone plinth.
  poly(c,[[-25,0],[-21,-8],[-13,-10],[-10,-59],[10,-59],[13,-10],[22,-8],[25,0]],"#dab895");
  poly(c,[[6,-53],[11,-53],[14,-8],[6,-10]],"#a78078");
  box(c,-20,-12,40,6,"#f5d9a8");box(c,-12,-55,24,5,"#937268");
  c.translate(0,-95);
  oval(c,0,0,43,43,"#b88a68",null);oval(c,0,0,39,39,"#e9c687",null);oval(c,0,0,34,34,"#75979b","#6d626b",1.6);
  oval(c,0,0,30.6,30.6,"#abc5bd","#e5d4ac",1.2);
  for(let j=0;j<20;j++){const a=j*tau/20;poly(c,[[Math.cos(a)*37,Math.sin(a)*37],[Math.cos(a)*(j%5?40:43),Math.sin(a)*(j%5?40:43)]],null,"#87685b",j%5?.8:1.6)}
  c.save();c.rotate(-.80+g.angle[i]*.58);
  poly(c,[[-29,6],[-18,-7],[24,-10],[30,-3],[18,7],[-24,12]],"#fff0af","#735e58",1.6);
  poly(c,[[-22,5],[23,-7],[13,0]],"#f9fbdf",null);c.restore();
  oval(c,0,0,5.5,5.5,"#b58969");oval(c,0,0,2.5,2.5,"#fff2bb",null);
  for(const a of [-2.35,-.78,1.57]){const ax=Math.cos(a)*47,ay=Math.sin(a)*47;oval(c,ax,ay,3,3,"#ce9d66")}
  c.restore();
}
function receiver(c,x,y,u,on){
  const {poly,oval,box}=vista;c.save();c.translate(x,y);c.scale(u/80,u/80);
  poly(c,[[-14,0],[-10,-7],[-6,-8],[-4,-85],[3,-86],[7,-9],[13,-6],[15,0]],"#b68d76");
  box(c,-9,-18,18,5,"#e6c99a");oval(c,0,-90,14,14,"#e3c58e");
  oval(c,0,-90,9,9,on?"#fff0a5":"#64868c");oval(c,0,-90,4,4,on?"#ffffdc":"#b5c2ad");c.restore();
}
function mailbox(c,x,y,u){
  const {poly,oval,box,path}=vista;c.save();c.translate(x,y);c.scale(u/80,u/80);
  poly(c,[[-42,0],[-36,-8],[28,-8],[38,0]],"#d4b598");
  box(c,-21,-107,41,99,"#e1c39c");box(c,11,-104,9,96,"#c39d87");
  poly(c,[[-27,-108],[-24,-119],[0,-133],[24,-119],[27,-108]],"#799a9b");
  box(c,-24,-109,48,5,"#f3d7a1");
  box(c,-14,-84,25,5,"#695d65");box(c,-13,-79,24,3,"#e7b87b");
  poly(c,[[-11,-61],[0,-70],[10,-61],[0,-52]],"#b88c67");
  oval(c,0,-61,3,3,"#f3d694",null);poly(c,[[0,-132],[0,-176]],null,"#726368",2);
  const f=Math.sin(g.time*2)*2;path(c,`M1 -173 Q12 ${-179+f} 27 -171 L20 -164 L28 -159 Q14 ${-162+f} 1 -157Z`,g.done?"#dc8b61":"#668e90");
  c.restore();
}
function draw(){
  const [w,h]=dimensions(),c=context,t=g.time,portrait=w/h<1.05;
  const introZoom=capture?1+.30*(1-smooth((t-1.1)/2.1)):1;
  const u=Math.min(h/(portrait?8.7:6.75),w/7.0)*introZoom;
  const ground=h*(portrait?.64:.71)+(introZoom-1)*h*.24;
  // Camera is a world-space left coordinate. Keep a useful lead on small screens.
  const cam=g.cam+3.22-w/u*(portrait?.34:.355), sx=x=>(x-cam)*u,sy=y=>ground-y*u;
  c.lineCap="round";c.lineJoin="round";c.globalAlpha=1;
  c.fillStyle="#a9b9d3";c.fillRect(0,0,w,h);vista.landscape(c,w,h,cam,ground,u,t);
  const visible=(a,b)=>sx(b)>-130&&sx(a)<w+130;
  // Painter's order keeps receivers and the light beam behind the moving courier.
  const hx=sx(g.x),hy=sy(g.y),air=g.support<0?clamp(.52+g.vy*.08,.18,1):0;
  const waterY=ground+.68*u;
  c.save();c.beginPath();c.rect(0,waterY,w,h-waterY);c.clip();c.translate(0,waterY);c.scale(1,-.45);
  c.globalAlpha=.20;courier(c,hx,hy-waterY,u,g.face,g.phase,g.vx,t,air,g.gesture);c.restore();
  for(let i=0;i<2;i++){
    const m=mirrors[i],ry=i?.61:.36,mx=sx(m.x),my=sy(m.y)-95*u/80,rx=sx(m.receiver),receiverY=sy(ry)-90*u/80;
    if(!visible(m.x-.8,m.receiver+.8))continue;
    const err=(g.angle[i]-m.target)*.23,ey=receiverY+(rx-mx)*Math.sin(err),endX=rx;
    c.save();c.globalAlpha=g.lock[i]?.88:.52;
    vista.poly(c,[[mx-u*6.0,my-u*9.6],[mx,my]],null,"#fff0bb",u*.024);
    vista.poly(c,[[mx,my],[endX,ey]],null,"#f6c677",u*.065);
    vista.poly(c,[[mx,my],[endX,ey]],null,"#fff5c6",u*.018);c.restore();
    receiver(c,rx,sy(ry),u,g.lock[i]);machine(c,mx,sy(m.y),u,i);
  }
  if(visible(42,45))mailbox(c,sx(44.2),sy(.61),u);
  // Broken aqueduct piers, moving lift bridge and the floating mail ferry.
  groundTiles.forEach(([a,b,y],i)=>{if(visible(a,b))vista.platform(c,sx(a),sy(y),(b-a)*u,u,501+i,"stone")});
  if(visible(16,22))vista.platform(c,sx(16.9),sy(.36-1.63*(1-smooth(g.bridge))),4.2*u,u,22,"bridge");
  if(visible(g.ferry-1,g.ferry+1))vista.platform(c,sx(g.ferry-.94),sy(.56),1.88*u,u,15,"ferry");
  if(g.support>=0)vista.oval(c,hx,hy-.01*u,.215*u,.042*u,"#7d646452",null);
  courier(c,hx,hy,u,g.face,g.phase,g.vx,t,air,g.gesture);
  if(g.done){
    const age=t-g.doneAt,a=smooth(age/.7);c.save();c.globalAlpha=a;
    for(let j=0;j<9;j++){
      const tt=(age*.25+j/9)%1,xx=sx(44.2)+(j-4)*u*.13+Math.sin(tt*5+j)*u*.14,yy=sy(.61)-(1.6+tt*1.36)*u;
      vista.oval(c,xx,yy,1.5*u/80,2.5*u/80,"#ffecaa",null);
    }c.restore();
    if(age<.95){
      const p=smooth(age/.95),toX=sx(44.2),toY=sy(.61)-1.02*u;
      c.save();c.translate(hx+.13*u+(toX-hx-.13*u)*p,hy-1.18*u+(toY-hy+1.18*u)*p-Math.sin(Math.PI*p)*.59*u);
      c.rotate(-.32+.32*p);c.scale(u*(1-.71*p),u*(1-.74*p));vista.box(c,-.10,-.064,.21,.13,"#f7dd9c",null);
      vista.poly(c,[[-.10,-.063],[0,.012],[.11,-.063]],null,"#976954",.008);c.restore();
    }
  }
  vista.forebank(c,w,h,cam,u);
  const unit=Math.max(.76,Math.min(w/1100,h/660)),pad=Math.max(20,36*unit);
  function hud(s,x,y,size,align="left",color="#443f50"){c.save();c.shadowColor="rgba(255,240,213,.8)";c.shadowBlur=3*unit;textAt(c,s,x,y,size*unit,color,align,600);c.restore()}
  c.save();c.globalAlpha=g.done?.95:clamp(1-(t-3)*.45,.0,1);
  hud(g.done?"星信已送达":"折 光 邮 路",pad,h*.125,31);
  const touch=matchMedia("(pointer:coarse)").matches;
  hud(g.done?("两座日镜已点亮  ·  "+(touch?"◇":"R")+" 重走"):"阿提的第一封星信",pad,h*.125+32*unit,13);c.restore();
  if(!g.done&&(t<9||g.x<4)&&!capture&&!matchMedia("(pointer:coarse)").matches){
    hud("A D  移动     空格  跳跃     E  调镜 / 投递",pad,h-pad*.72,13,"left","#fff3da");
  }
  const near=nearby(),atPost=Math.abs(g.x-44.2)<1.14&&g.support>=0;
  if(!g.done&&(near>=0||atPost)){
    const k=matchMedia("(pointer:coarse)").matches?"◇":"E";
    const msg=k+(near>=0?"  转动日镜":"  投递星信"),bx=near>=0?sx(mirrors[near].x)+.72*u:sx(44.2)+.35*u,by=near>=0?sy(mirrors[near].y)-1.82*u:sy(.61)-2.68*u;
    const fs=Math.max(11,14*unit);c.font="600 "+fs+"px "+typeface;const ww=c.measureText(msg).width+18*unit;
    c.fillStyle="#ffedcfed";c.fillRect(bx-ww/2,by-11*unit,ww,23*unit);textAt(c,msg,bx,by,fs,"#574957","center",600);
  }
  if(g.notice>0)hud(muteNotice,w-pad,h-pad,13,"right");
}
reset();
if(capture)document.querySelector("#touch").style.display="none";
window.sunpost={physics,draw,key,reset,state:()=>g,events:()=>events.slice(),pcm:(s)=>postSound.pcm(s,events)};
let previous=0,carry=0;
function frame(now){
  if(previous)carry+=Math.min(.10,(now-previous)/1000);previous=now;
  while(carry>=1/60){physics(1/60);carry-=1/60}
  postSound.tick();draw();requestAnimationFrame(frame);
}
draw();if(!capture)requestAnimationFrame(frame);
