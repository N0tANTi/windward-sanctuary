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
const canvas=document.querySelector('canvas');
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:location.search.includes('capture'),powerPreference:'high-performance'});
const scene=new T.Scene(),cam=new T.PerspectiveCamera(55,9/16,.14,650);
const flags=city(scene);harbor(scene);bakeSun(renderer,scene);
const effects=new T.Group();scene.add(effects);
const {sky,surface}=ocean(scene),rider=courier(scene),pods=companions(scene,effects),wake=spray(effects);
const optics=waterOptics(renderer,scene,surface,effects,sky);
const finishFrame=finish(renderer);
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
  const r=ride(t);optics.draw(cam,sea(r.x,r.z,t));finishFrame.draw(scene,cam,t);
}
function updatePlay(){play.textContent=audio.paused?'播放':'暂停';}
function toggle(){if(audio.paused){if(audio.ended||audio.currentTime>=duration-.02)audio.currentTime=0;audio.play().catch(()=>updatePlay());}else audio.pause();}
play.onclick=toggle;canvas.onclick=toggle;
mute.onclick=()=>{audio.muted=!audio.muted;mute.textContent=audio.muted?'开声音':'静音';};
audio.onplay=audio.onpause=audio.onended=updatePlay;
scrub.max=duration;scrub.oninput=()=>{audio.currentTime=Number(scrub.value);render(audio.currentTime);};
document.addEventListener('keydown',e=>{if(e.code==='Space'&&e.target!==scrub&&e.target.tagName!=='BUTTON'){e.preventDefault();toggle();}});
resize();render(0);window.addEventListener('resize',()=>{resize();render(audio.currentTime);});
function checkFraming(){
  const caster=new T.Raycaster(),arch=scene.getObjectByName('passage'),court=scene.getObjectByName('court'),
    shore=scene.getObjectByName('headlands'),delta=new T.Vector3();
  arch.geometry.computeBoundingBox();
  let maxX=0,maxY=0,blocked=[];
  for(let i=0;i<915;i++){
    const t=i/60,r=ride(t);cameraAt(T,cam,t);cam.updateMatrixWorld();
    for(const height of [.23,1.5]){
      const point=new T.Vector3(r.x,r.y+height,r.z),ndc=point.clone().project(cam);
      maxX=Math.max(maxX,Math.abs(ndc.x));maxY=Math.max(maxY,Math.abs(ndc.y));
      delta.copy(point).sub(cam.position);caster.far=delta.length()-.12;caster.set(cam.position,delta.normalize());
      if(caster.intersectObjects(t<11?[shore]:[arch,court,shore],false).length)blocked.push(t);
    }
  }
  return {maxX,maxY,blocked};
}
window.tideway={render,duration,checkFraming,reflectionCoverage:optics.reflectionCoverage};
if(!location.search.includes('capture')){
  let prev=-1;
  function tick(){const t=audio.currentTime;if(t!==prev){render(t);scrub.value=t;prev=t;}requestAnimationFrame(tick);}
  requestAnimationFrame(tick);
}else document.querySelector('nav').hidden=true;
