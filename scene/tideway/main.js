import * as T from 'three';
import {duration,cameraAt,ride,sea} from './course.js';
import {clock} from './material.js';
import {ocean} from './ocean.js';
import {city} from './city.js';
import {courier,companions} from './travellers.js';
import {spray} from './spray.js';
import {bakeSun} from './sun.js';
import {finish} from './finish.js';
import {harbor} from './harbor.js';
import {waterOptics} from './optics.js';
import {checkMotion} from './motion-check.js';
const canvas=document.querySelector('canvas');
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:location.search.includes('capture'),powerPreference:'high-performance'});
const scene=new T.Scene(),cam=new T.PerspectiveCamera(55,9/16,.14,650);
const flags=city(scene);harbor(scene);bakeSun(renderer,scene);
const staticMeshes=scene.children.filter(o=>o.isMesh);
const effects=new T.Group();scene.add(effects);
const {sky,surface}=ocean(scene),rider=courier(scene),pods=companions(scene,effects),wake=spray(effects);
const optics=waterOptics(renderer,scene,surface,effects,sky);
const finishFrame=finish(renderer);
const shutterCamera=cam.clone(),shift=new T.Vector3(),gradeButton=document.querySelector('#grade');
let graded=true;
const audio=document.querySelector('audio'),play=document.querySelector('#play'),mute=document.querySelector('#mute'),scrub=document.querySelector('#time');
function resize(){
  const b=canvas.getBoundingClientRect(),scale=Math.min(2,devicePixelRatio,1440/b.height);
  renderer.setPixelRatio(scale);renderer.setSize(Math.round(b.width),Math.round(b.height),false);
  finishFrame.resize(canvas.width,canvas.height);
  optics.resize(canvas.width,canvas.height);
  cam.aspect=b.width/b.height;
}
function render(t){
  clock.value=t;cameraAt(T,cam,t);flags(t);rider(t);pods(t,canvas.height);wake(t,cam,canvas.height);
  const r=ride(t),earlier=t-.0095,old=ride(earlier);
  shutterCamera.aspect=cam.aspect;cameraAt(T,shutterCamera,earlier);shutterCamera.updateMatrixWorld();
  shift.set(r.x-old.x,r.y-old.y,r.z-old.z);
  optics.draw(cam,sea(r.x,r.z,t));finishFrame.draw(scene,cam,shutterCamera,shift,t,graded);
}
function setGrade(value){
  graded=value;gradeButton.setAttribute('aria-pressed',String(value));gradeButton.textContent=value?'调色开':'调色关';
}
gradeButton.onclick=()=>{setGrade(!graded);render(audio.currentTime);};
function updatePlay(){play.textContent=audio.paused?'播放':'暂停';}
function toggle(){if(audio.paused){if(audio.ended||audio.currentTime>=duration-.02)audio.currentTime=0;audio.play().catch(()=>updatePlay());}else audio.pause();}
play.onclick=toggle;canvas.onclick=toggle;
mute.onclick=()=>{audio.muted=!audio.muted;mute.textContent=audio.muted?'开声音':'静音';};
audio.onplay=audio.onpause=audio.onended=updatePlay;
scrub.max=duration;scrub.oninput=()=>{audio.currentTime=Number(scrub.value);render(audio.currentTime);};
document.addEventListener('keydown',e=>{if(e.code==='Space'&&e.target!==scrub&&e.target.tagName!=='BUTTON'){e.preventDefault();toggle();}});
resize();render(0);window.addEventListener('resize',()=>{resize();render(audio.currentTime);});
const checkFraming=()=>checkMotion(cam,staticMeshes,rider);
window.tideway={render,duration,setGrade,checkFraming,reflectionCoverage:optics.reflectionCoverage};
if(!location.search.includes('capture')){
  let prev=-1;
  function tick(){const t=audio.currentTime;if(t!==prev){render(t);scrub.value=t;prev=t;}requestAnimationFrame(tick);}
  requestAnimationFrame(tick);
}else document.querySelector('nav').hidden=true;
