import * as T from 'three';
import {V,clamp,mix,ease} from './ink.js';
import {duration,pose} from './course.js';
import {landscape} from './canyon.js';
import {kite,wake} from './kite.js';
import {sky} from './sky.js';
import {contourPass} from './contour.js';
import {makeAudio,soundtrack,rate} from './sound.js';

function start(){
  const canvas=document.querySelector('#view'), film=location.hash==='#film';
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(55,1,.16,1450);
  const contour=contourPass(renderer,cam);
  const sun=new T.DirectionalLight(0xffffff,1);
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-91,right:91,top:91,bottom:-91,near:1,far:365});
  sun.shadow.bias=-.00028;sun.shadow.normalBias=.046;
  sun.shadow.camera.updateProjectionMatrix();scene.add(sun,sun.target);
  const land=landscape(), craft=kite(), stream=[wake(),wake()];
  scene.add(sky(),land,craft,...stream.map(v=>v.mesh));
  const audio=makeAudio(),keys=new Set(),history=[];
  const btnPlay=document.querySelector('#pause'),btnSound=document.querySelector('#audio');
  let t=0,lateral=0,lift=0,steer=0,climb=0,running=true,old,uiUntil=performance.now()+3100,pointer=null;
  let touchX=0,touchY=0;
  if(matchMedia('(pointer:coarse)').matches)document.querySelector('#guide').textContent='拖动画面调整航迹';
  function resize(){
    renderer.setPixelRatio(film?1:Math.min(devicePixelRatio,1.75));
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
  function draw(time) {
    const a=pose(time,lateral,lift,steer);
    craft.position.set(a.x,a.y,a.z);craft.rotation.set(a.pitch,a.yaw,a.roll,'YXZ');
    craft.userData.animate(time);
    const reveal=ease(9.65,13.65,time);
    const lag=pose(time-.19,lateral*.69,lift*.75);
    const back=V(0,0,7.75+4.3*reveal).applyAxisAngle(V(0,1,0),lag.yaw);
    cam.position.set(lag.x+back.x,lag.y+3.78+1.95*reveal,lag.z+back.z);
    const lead=pose(time+.24,lateral*.47,lift*.68);
    cam.up.set(-Math.sin(a.roll*.15),1,0);
    cam.fov=(cam.aspect<1?76:55)+7*reveal;cam.updateProjectionMatrix();
    cam.lookAt(lead.x+reveal*1.4,lead.y+1.83+2.7*reveal,lead.z);
    const focus=V(a.x,a.y-1,a.z-36);
    sun.target.position.copy(focus);sun.position.copy(focus).add(V(-.66,.91,.42).multiplyScalar(155));
    stream.forEach((w,i)=>w.update(time,i?1:-1,past));
    land.userData.animate(time);
    const gateGust=ease(5.8,6.5,time)*(1-ease(6.9,7.55,time));
    const rimGust=ease(9.8,10.65,time)*(1-ease(10.95,11.7,time));
    contour.draw(scene,Math.max(gateGust,rimGust*.75));
    document.body.classList.toggle('cruise',time>2.6&&time<duration);
    document.body.classList.toggle('quiet',running&&performance.now()>uiUntil);
  }
  function ui(){
    btnPlay.textContent=!running&&t>=duration?'再飞一次':running?'暂停':'继续';
    btnSound.textContent=audio.enabled?'关声音':'开声音';btnSound.setAttribute('aria-pressed',String(audio.enabled));
    document.body.classList.remove('quiet');uiUntil=performance.now()+2400;
  }
  function clearInput(){keys.clear();pointer=null;touchX=touchY=0;}
  function restart(){
    t=lateral=lift=steer=climb=0;running=true;old=undefined;history.length=0;clearInput();
    audio.sync(0,true);ui();draw(0);
  }
  function pause(){if(t>=duration){restart();return;}running=!running;old=undefined;clearInput();audio.sync(t,running);ui();}
  async function sound(){await audio.toggle();audio.sync(t,running);ui();}
  btnSound.onclick=sound;btnPlay.onclick=pause;document.querySelector('#reset').onclick=restart;
  const moves=['KeyA','KeyD','KeyW','KeyS','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'];
  addEventListener('keydown',e=>{
    if(moves.includes(e.code)){e.preventDefault();keys.add(e.code);}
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
    if(e.pointerId===pointer.id){touchX=clamp((e.clientX-pointer.x)/70,-1,1);touchY=clamp((pointer.y-e.clientY)/70,-1,1);}
  };
  canvas.onlostpointercapture=()=>{pointer=null;touchX=touchY=0;};
  const pressed=(a,b)=>Number(keys.has(a)||keys.has(b));
  function tick(now){
    const advanceFrame=running;
    const dt=old===undefined?0:Math.min((now-old)/1000,.1);old=now;
    if(running){
      t=Math.min(t+dt,duration);
      const dx=touchX+pressed('ArrowRight','KeyD')-pressed('ArrowLeft','KeyA');
      const dy=touchY+pressed('ArrowUp','KeyW')-pressed('ArrowDown','KeyS');
      steer=mix(steer,clamp(dx,-1,1),1-Math.exp(-dt*6));climb=mix(climb,clamp(dy,-1,1),1-Math.exp(-dt*6));
      lateral=clamp(lateral+steer*dt*5.8,-4.4,4.4);lift=clamp(lift+climb*dt*3.7,-1.5,3.6);
      history.push({t,x:lateral,y:lift,lean:steer});while(history.length>2&&history[1].t<t-1.4)history.shift();
      if(t>=duration){running=false;audio.sync(t,false);clearInput();ui();}
    }
    if(advanceFrame||dt===0)draw(t);
    requestAnimationFrame(tick);
  }
  resize();addEventListener('resize',()=>{resize();draw(t);});
  draw(0);
  window.vane={get state(){return {t,running,lateral,lift,sound:audio.enabled,position:craft.position.toArray()};}};
  if(film){
    const base64=bytes=>{
      let raw='';for(let i=0;i<bytes.length;i+=16384)raw+=String.fromCharCode(...bytes.subarray(i,i+16384));
      return btoa(raw);
    };
    window.vane.frame=time=>{t=time;draw(time);return canvas.toDataURL('image/jpeg',.96).split(',')[1];};
    window.vane.pcm=()=>{
      const [left,right]=soundtrack(), data=new Int16Array(left.length*2);
      for(let i=0;i<left.length;i++){data[2*i]=clamp(left[i],-1,1)*32767;data[2*i+1]=clamp(right[i],-1,1)*32767;}
      return {rate,data:base64(new Uint8Array(data.buffer))};
    };
  }else requestAnimationFrame(tick);
}
try{start();}catch(e){document.querySelector('#error').textContent='无法启动飞行。请用启用 WebGL 2 的浏览器打开。';throw e;}
