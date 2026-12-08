const filmSeconds=25;
const showcaseFilm=location.hash==='#showcase';
const showcaseEdit=showcaseFilm?makeShowcaseEdit():null;
const capture=showcaseFilm || location.hash==='#capture',keys=new Set(),pressed=new Set();
const ui={help:document.querySelector('#help'),demo:document.querySelector('#demo'),
  sound:document.querySelector('#sound'),reset:document.querySelector('#reset')};
const gameKeys=new Set(['KeyA','KeyD','ArrowLeft','ArrowRight','Space','ArrowUp','KeyW','KeyS','KeyE']);
let state=freshLevel(),automatic=false,lastStamp=0,carry=0,liveContext,liveStage,barNumber=-1;
let soundOn=false,fallNotice=-10,liveBuffers;
function replaceLiveStage(){
  if(liveStage){
    const old=liveStage;
    old.mix.gain.setTargetAtTime(0,liveContext.currentTime,.015);
    setTimeout(()=>{old.stop?.();old.mix.disconnect();},100);
  }
  liveStage=soundstage(liveContext,liveBuffers);
  liveStage.startBed?.(liveContext.currentTime+.018,state.time);
  barNumber=-1;
}
function start(overlook=false){
  state=freshLevel();automatic=overlook;carry=0;fallNotice=-10;barNumber=-1;
  document.querySelector('#touch').hidden=automatic;
  if(soundOn) replaceLiveStage();
  keys.clear();pressed.clear();ui.demo.textContent=automatic?'开始试玩':'看演示';feedback();drawLive();
}
function feedback() {
  let msg='';
  if(automatic) msg=state.finish>=0?'已抵达日塔　·　开始试玩可自己走一遍':'';
  else if(state.finish>=0) msg='已抵达日塔　·　巡日桥全线接通';
  else if(state.time-fallNotice<2.2) msg=state.gateOn?'已回到存档手轮':'已回到出发点';
  else if(station(state)==='gate') msg='E　转动手轮，升起日扇';
  else if(station(state)==='lens') msg='E　转动镜环，让光束照中对岸的金色圆盘';
  else if(state.gateOn && state.lift<1) msg='日扇正在升起';
  else if(state.aligned && state.x>lens.wheel-70 && state.x<2170) msg='空格　跳过石阶之间的缺口';
  else if(state.time<6 || (state.x<355 && state.falls===0)) msg='A / D 或 ← → 移动　·　空格跳跃　·　E 操作机关';
  if(matchMedia('(pointer:coarse)').matches && !automatic) {
    msg=msg.replace('A / D 或 ← → 移动　·　空格跳跃　·　E 操作机关','按 ◀ ▶ 移动，到手轮旁点「操作」')
      .replace(/^E　/,'操作　').replace(/^空格　/,'跳跃　');
  }
  if(ui.help.textContent!==msg) ui.help.textContent=msg;
  ui.help.hidden=!msg;
}
function keyboardIntent(){
  const left=keys.has('KeyA')||keys.has('ArrowLeft'),right=keys.has('KeyD')||keys.has('ArrowRight');
  return {axis:Number(right)-Number(left),left,right,
    jump:pressed.has('Space')||pressed.has('KeyW')||pressed.has('ArrowUp'),use:pressed.has('KeyE'),
    up:keys.has('KeyW')||keys.has('ArrowUp')||pressed.has('KeyW')||pressed.has('ArrowUp'),
    down:keys.has('KeyS')||pressed.has('KeyS'),space:keys.has('Space')||pressed.has('Space'),useHeld:keys.has('KeyE')};
}
function press(code) {if(!keys.has(code)) pressed.add(code);keys.add(code);}
window.addEventListener('keydown',e=>{
  if(e.code==='KeyR' && !e.repeat){start();return;}
  if(!gameKeys.has(e.code) || (e.code==='Space' && e.target instanceof HTMLButtonElement))return;
  e.preventDefault();if(!e.repeat)press(e.code);
});
window.addEventListener('keyup',e=>keys.delete(e.code));
function releaseAll(){keys.clear();pressed.clear();lastStamp=0;carry=0;}
window.addEventListener('blur',releaseAll);
document.addEventListener('visibilitychange',releaseAll);
for(const b of document.querySelectorAll('[data-key]')){
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);press(b.dataset.key);};
  b.onlostpointercapture=()=>keys.delete(b.dataset.key);
}
ui.demo.onclick=()=>{start(!automatic);ui.demo.blur();};
ui.reset.onclick=()=>{start();ui.reset.blur();};
ui.sound.onclick=async()=>{
  ui.sound.disabled=true;
  try{
    if(!liveContext) liveContext=new AudioContext();
    if(!soundOn){
      await liveContext.resume();liveBuffers=await decodeReference(liveContext);
      replaceLiveStage();soundOn=true;
    } else {soundOn=false;await liveContext.suspend();}
    ui.sound.setAttribute('aria-pressed',String(soundOn));ui.sound.textContent=soundOn?'静音':'开启声音';
  } finally {ui.sound.disabled=false;ui.sound.blur();}
};
function advanceLive() {
  const oldFalls=state.falls;
  tickLevel(state,automatic?showcaseInput(state):keyboardIntent());
  pressed.clear();
  if(soundOn){
    const clock=liveContext.currentTime+.018;
    for(const event of state.events)liveStage.effect(event.kind,clock);
    const bar=Math.floor(state.time/3.08);
    if(liveStage.bar && bar!==barNumber){liveStage.bar(bar,clock);barNumber=bar;}
  }
  state.events.length=0;
  if(state.falls>oldFalls)fallNotice=state.time;
}
const coarsePointer=matchMedia('(pointer:coarse)');
function drawLive(){
  render(state,automatic,automatic,automatic || !coarsePointer.matches);
}
function frame(stamp){
  if(lastStamp) carry+=Math.min(.1,(stamp-lastStamp)/1000);
  lastStamp=stamp;
  while(carry>=1/tickRate){advanceLive();carry-=1/tickRate;}
  drawLive();feedback();requestAnimationFrame(frame);
}
if(capture) {
  for(const el of document.querySelectorAll('.bar,#help,#touch'))el.hidden=true;
  window.sunspanFilm={
    duration:showcaseEdit?.duration??filmSeconds,
    draw(frame,fps=30){
      const time=frame/fps;
      const target=Math.round((showcaseEdit?showcaseEdit.gameTime(time):time)*tickRate);
      if(target<state.tick) state=freshLevel();
      while(state.tick<target) tickLevel(state,showcaseFilm?showcaseInput(state):replayInput(state));
      const speed=showcaseEdit?.cuts.find(c=>state.time>=c.from && state.time<c.to)?.label;
      render(state,true,showcaseFilm,showcaseFilm,speed);
    },
    state:()=>({x:state.x,y:state.y,finish:state.finish,falls:state.falls,events:state.events}),
    audio:()=>showcaseEdit?filmSound(state.events.map(e=>({...e,t:showcaseEdit.filmTime(e.t)})),showcaseEdit.duration):
      filmSound(state.events,filmSeconds)
  };
  render(state,true,showcaseFilm,showcaseFilm);
} else {
  function resize() {
    const bounds=screenCanvas.getBoundingClientRect(),dpr=window.devicePixelRatio||1;
    screenCanvas.width=limit(Math.round(bounds.width*dpr),320,1920);
    screenCanvas.height=Math.round(screenCanvas.width*9/16);
  }
  resize();window.addEventListener('resize',resize);start();requestAnimationFrame(frame);
}
