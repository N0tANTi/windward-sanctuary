if(location.hash!=='#export'){
 const sound=get('audio'),play=get('play'),bar=get('seek')
 const voiced=sound.hasAttribute('src')
 get('mute').hidden=!voiced
 bar.max=N-1
 const rate=document.createElement('button')
 rate.textContent='1×';rate.title='播放速度';get('counter').after(rate)
 let speed=1,start,offset,running=false
 function show(i){
   paint(i);bar.value=f
   get('counter').textContent=String(f+1).padStart(3,'0')+' / '+N
 }
 function seek(i){
   show(i);start=performance.now();offset=f/FPS
   if(voiced)sound.currentTime=offset
 }
 function toggle(active){
   running=active;play.textContent=active?'暂停':'播放'
   if(active){
     seek(f===N-1?0:f)
     if(voiced)sound.play().catch(()=>toggle(false))
   }else sound.pause()
 }
 rate.onclick=()=>{
   speed=speed===.25?1:speed/2
   rate.textContent=speed+'×';sound.playbackRate=speed;seek(f)
 }
 bar.oninput=()=>seek(+bar.value)
 play.onclick=screenCanvas.onclick=()=>toggle(!running)
 get('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
 get('mute').onclick=()=>{
   sound.muted=!sound.muted;get('mute').textContent=sound.muted?'开声':'静音'
 }
 onkeydown=e=>{
   switch(e.code){
    case 'Space':play.click();break
    case 'ArrowLeft':case 'ArrowRight':toggle(false);seek(f+(e.code==='ArrowLeft'?-1:1));break
    case 'Home':seek(0);break
    case 'KeyF':get('full').click();break
    case 'KeyM':get('mute').click();break
    default:return
   }
   e.preventDefault()
 }
 onresize=()=>{
   size(Math.min(1920,Math.max(640,4*Math.ceil(screenCanvas.clientWidth*devicePixelRatio/4))))
   show(f)
 }
 function tick(){
   if(running){
     const sec=voiced?sound.currentTime:offset+(performance.now()-start)*speed*.001
     const i=Math.min(N-1,Math.floor(sec*FPS+1e-5))
     if(f!==i)show(i)
     if(voiced?sound.ended:sec>=N/FPS){show(N-1);toggle(false)}
   }
   requestAnimationFrame(tick)
 }
 onresize();tick()
}
