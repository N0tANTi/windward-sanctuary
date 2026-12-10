import * as T from 'three';
import {V,clamp,mix} from './ink.js';
import {duration,pose,frameFlight,throttle,shutterTimes,takeAt} from './course.js';
import {landscape} from './canyon.js';
import {kite,wake} from './kite.js';
import {sky} from './sky.js';
import {rainField,setWeather,weather} from './weather.js';
import {contourPass} from './contour.js';
import {makeAudio,filmMix,rate} from './sound.js';
import {effects} from './pulse.js';
import {flightShots,fired} from './encounters.js';
import {joints,bendPoint} from './wingbeat.js';

function start(){
  const canvas=document.querySelector('#view'), film=location.hash==='#film';
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(55,1,.16,1450);
  const contour=contourPass(renderer,cam,film);
  const sun=new T.DirectionalLight(0xffffff,1);
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-91,right:91,top:91,bottom:-91,near:1,far:365});
  sun.shadow.bias=-.00028;sun.shadow.normalBias=.046;
  sun.shadow.camera.updateProjectionMatrix();scene.add(sun,sun.target);
  const land=landscape(), craft=kite(), stream=[wake(),wake()],pulses=effects();
  const shower=rainField();
  scene.add(sky(),land,craft,pulses.group,shower,...stream.map(v=>v.mesh));
  const audio=makeAudio(()=>new Promise((resolve,reject)=>{
    const url=URL.createObjectURL(new Blob([__SCORE_WORKER__],{type:'text/javascript'})),worker=new Worker(url);
    function close(){worker.terminate();URL.revokeObjectURL(url);}
    worker.onmessage=e=>{close();resolve(e.data);};worker.onerror=e=>{close();reject(new Error(e.message));};
  })),keys=new Set(),history=[];
  const demo=flightShots();let shots=demo,manual=false,pressedFire=false,lastFire=-1;
  const btnPlay=document.querySelector('#pause'),btnSound=document.querySelector('#audio');
  let t=0,lateral=0,lift=0,steer=0,climb=0,running=true,old,uiUntil=performance.now()+3100,pointer=null;
  let touchX=0,touchY=0,quality=1,slow=0,busySound=false;
  const trailPoses=new Array(28);
  const lightDir=V(-.66,.91,.42).normalize(),lightX=V(0,1,0).cross(lightDir).normalize(),lightY=lightDir.clone().cross(lightX);
  if(matchMedia('(pointer:coarse)').matches)document.querySelector('#guide').textContent='拖动画面调整航迹';
  function resize(){
    renderer.setPixelRatio(film?1:Math.min(devicePixelRatio,1.5,1920/Math.max(innerWidth,innerHeight))*quality);
    renderer.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;
    cam.fov=cam.aspect<1?76:55;cam.updateProjectionMatrix();
    contour.resize();
  }
  function past(at){
    if(!history.length||at<history[0].t)return pose(at);
    for(let i=history.length-1;i>=0;i--)if(history[i].t<=at){
      const a=history[i],b=history[i+1]||a,w=b===a?0:(at-a.t)/(b.t-a.t);
      return pose(at,mix(a.x,b.x,w),mix(a.y,b.y,w),mix(a.lean,b.lean,w));
    }
  }
  function draw(time,tap=0) {
    setWeather(time);shower.visible=weather.rain.value>.001;
    const a=pose(time,lateral,lift,steer);
    craft.position.set(a.x,a.y,a.z);craft.rotation.set(a.pitch,a.yaw,a.roll,'YXZ');
    craft.userData.animate(time,a.roll);
    const drive=throttle(time);
    frameFlight(cam,time,a,lateral,lift,manual);
    const focus=V(a.x,a.y-1,a.z-36);
    const texel=182/sun.shadow.mapSize.x;
    for(const axis of [lightX,lightY]){const d=focus.dot(axis);focus.addScaledVector(axis,Math.round(d/texel)*texel-d);}
    sun.target.position.copy(focus);sun.position.copy(focus).add(V(-.66,.91,.42).multiplyScalar(155));
    for(let i=0;i<trailPoses.length;i++)trailPoses[i]=past(time-i/(trailPoses.length-1)*1.23);
    stream.forEach((w,i)=>w.update(time,i?1:-1,trailPoses));
    land.userData.animate(time);
    pulses.draw(time,shots,cam,craft);
    contour.draw(scene,manual||takeAt(time).view==='tail'?drive:0,time,tap);
    if(tap!==1){
      renderer.autoClear=false;renderer.render(pulses.titles,cam);renderer.autoClear=true;
    }
    document.body.classList.toggle('cruise',time>2.6&&time<duration);
    document.body.classList.toggle('quiet',running&&performance.now()>uiUntil);
  }
  function ui(){
    btnPlay.textContent=!running&&t>=duration?'再飞一次':running?'暂停':'继续';
    btnSound.textContent=audio.enabled?'关声音':'开声音';btnSound.setAttribute('aria-pressed',String(audio.enabled));
    document.body.classList.remove('quiet');uiUntil=performance.now()+2400;
  }
  function clearInput(){keys.clear();pointer=null;pressedFire=false;touchX=touchY=0;}
  function takeOver(){
    if(manual||!running)return;
    manual=true;shots=demo.filter(s=>s.t<=t);audio.plan(t,shots);
  }
  function fire(){
    if(!running||t-lastFire<.215)return;
    takeOver();lastFire=t;
    shots.push(fired(t,shots.length%2?1:-1,pose(t,lateral,lift,steer),shots));
    audio.plan(t,shots);
  }
  function restart(){
    t=lateral=lift=steer=climb=0;running=true;old=undefined;history.length=0;clearInput();
    shots=demo;manual=false;lastFire=-1;audio.sync(0,true,shots);ui();draw(0);
  }
  function pause(){if(t>=duration){restart();return;}running=!running;old=undefined;clearInput();audio.sync(t,running,shots);ui();}
  async function sound(){
    if(busySound)return;busySound=true;
    try{await audio.toggle();audio.sync(t,running,shots);ui();}finally{busySound=false;}
  }
  btnSound.onclick=sound;btnPlay.onclick=pause;document.querySelector('#reset').onclick=restart;
  const trigger=document.querySelector('#fire');
  trigger.onpointerdown=e=>{e.preventDefault();trigger.setPointerCapture(e.pointerId);pressedFire=true;fire();};
  trigger.onlostpointercapture=()=>{pressedFire=false;};
  trigger.onclick=e=>{if(e.detail===0)fire();};
  const moves=['KeyA','KeyD','KeyW','KeyS','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'];
  addEventListener('keydown',e=>{
    if(moves.includes(e.code)){e.preventDefault();takeOver();keys.add(e.code);}
    else if(e.code==='KeyJ'){e.preventDefault();keys.add(e.code);if(!e.repeat)fire();}
    else if(!e.repeat){
      if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();pause();}
      if(e.code==='KeyR')restart();if(e.code==='KeyM')sound();
    }
  });
  addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',clearInput);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&!film&&running)pause();});
  canvas.onpointerdown=e=>{pointer={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);ui();};
  canvas.onpointermove=e=>{
    if(!pointer){if(e.pointerType==='mouse')ui();return;}
    if(e.pointerId===pointer.id){takeOver();touchX=clamp((e.clientX-pointer.x)/70,-1,1);touchY=clamp((pointer.y-e.clientY)/70,-1,1);}
  };
  canvas.onlostpointercapture=()=>{pointer=null;touchX=touchY=0;};
  const pressed=(a,b)=>Number(keys.has(a)||keys.has(b));
  function tick(now){
    const advanceFrame=running;
    const elapsed=old===undefined?0:Math.max(0,(now-old)/1000),dt=Math.min(elapsed,.1);old=now;
    if(running){
      t=Math.min(t+elapsed,duration);
      if(elapsed>.024)slow++;else slow=Math.max(0,slow-1);
      if(slow>20&&quality>.73){quality=Math.max(.72,quality-.14);resize();slow=0;}
      const dx=touchX+pressed('ArrowRight','KeyD')-pressed('ArrowLeft','KeyA');
      const dy=touchY+pressed('ArrowUp','KeyW')-pressed('ArrowDown','KeyS');
      steer=mix(steer,clamp(dx,-1,1),1-Math.exp(-dt*6));climb=mix(climb,clamp(dy,-1,1),1-Math.exp(-dt*6));
      lateral=clamp(lateral+steer*dt*5.8,-4.4,4.4);lift=clamp(lift+climb*dt*3.7,-1.5,3.6);
      history.push({t,x:lateral,y:lift,lean:steer});while(history.length>2&&history[1].t<t-1.4)history.shift();
      if(pressedFire||keys.has('KeyJ'))fire();
      if(t>=duration){running=false;audio.sync(t,false,shots);clearInput();ui();}
    }
    if(advanceFrame||dt===0)draw(t);
    requestAnimationFrame(tick);
  }
  resize();addEventListener('resize',()=>{resize();draw(t);});
  draw(0);
  window.vane={get state(){return {t,running,lateral,lift,sound:audio.enabled,manual,
    shots:shots.filter(s=>s.t<=t).length,hits:shots.filter(s=>s.target>=0&&s.arrival<=t).length,
    breaks:shots.filter(s=>s.terminal&&s.arrival<=t).length,position:craft.position.toArray(),
    cameraDistance:cam.position.distanceTo(craft.position)};}};
  if(film){
    window.vane.shotTimes=demo.map(({t,arrival,target,terminal})=>({t,arrival,target,terminal}));
    window.vane.visibleWords=()=>pulses.titles.children.filter(word=>word.visible&&word.material.opacity>.1)
      .map(word=>word.position.clone().project(cam).toArray());
    window.vane.wingtip=time=>bendPoint(V(0,0,0),4.90,-.10,.54,joints(time,1,pose(time).roll)).toArray();
    const base64=bytes=>{
      let raw='';for(let i=0;i<bytes.length;i+=16384)raw+=String.fromCharCode(...bytes.subarray(i,i+16384));
      return btoa(raw);
    };
    window.vane.frame=time=>{
      t=time;const [early,late]=shutterTimes(time);draw(early,1);draw(late,2);
      return canvas.toDataURL('image/jpeg',.94).split(',')[1];
    };
    window.vane.pcm=()=>{
      const [left,right]=filmMix(demo), data=new Int16Array(left.length*2);
      for(let i=0;i<left.length;i++){data[2*i]=clamp(left[i],-1,1)*32767;data[2*i+1]=clamp(right[i],-1,1)*32767;}
      return {rate,data:base64(new Uint8Array(data.buffer))};
    };
  }else requestAnimationFrame(tick);
}
try{start();}catch(e){document.querySelector('#error').textContent='无法启动飞行。请用启用 WebGL 2 的浏览器打开。';throw e;}
