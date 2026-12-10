import * as T from 'three';
import {continent} from './land.js';
import {turtle} from './turtle.js';
import {water,cosmos,caldera} from './atmosphere.js';
import {flock,mist,frameCamera} from './flight.js';

const canvas=document.querySelector('canvas');
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:false});
renderer.outputColorSpace=T.SRGBColorSpace;
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,16/9,.07,1200);
scene.fog=new T.FogExp2(0x849e94,.023);
const world=new T.Group();scene.add(world);
scene.add(new T.HemisphereLight(0xd9e9fa,0x90745a,1.62));
const key=new T.DirectionalLight(0xffe2aa,2.44);key.position.set(42,59,-47);
key.castShadow=true;key.shadow.mapSize.set(2048,2048);
Object.assign(key.shadow.camera,{left:-54,right:54,top:58,bottom:-58,near:1,far:184});
key.shadow.bias=-.00045;key.shadow.normalBias=.16;scene.add(key);
const fill=new T.DirectionalLight(0x9bd3e4,1.03);fill.position.set(-40,25,18);scene.add(fill);
const swim=turtle(world);continent(world);caldera(world);
const current=water(world),fly=flock(world),cloud=mist(world),sky=cosmos(scene);
const duration=10,manual=new URLSearchParams(location.search).has('capture');
let width=0,height=0;
function render(t) {
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(width!==w||height!==h){
    width=w;height=h;renderer.setSize(w,h,false);camera.aspect=w/h;
  }
  scene.fog.density=.0007+.020*(1-T.MathUtils.smoothstep(t,2.8,4.0));
  frameCamera(camera,t);swim(t);current(t);fly(t);cloud(t);sky(t,camera);
  renderer.render(scene,camera);
}
const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');
window.worldTurtle={duration,render,gpu:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'WebGL2'};
render(0);
if(!manual){
  const toggle=document.querySelector('#play'),audio=document.querySelector('audio'),sound=document.querySelector('#sound'),seek=document.querySelector('input');
  let t=0,playing=true,enabled=false,last=performance.now();
  function play(chosen){
    playing=chosen;toggle.textContent=playing?'暂停':'播放';
    if(playing&&enabled){audio.currentTime=t;audio.play().catch(()=>{});}else audio.pause();
  }
  toggle.onclick=()=>{if(t>=duration)t=0;play(!playing);};
  seek.oninput=()=>{t=Number(seek.value);audio.currentTime=Math.min(t,9.999);render(t);};
  sound.onclick=()=>{enabled=!enabled;sound.textContent=enabled?'关闭声音':'开启声音';play(playing);};
  document.addEventListener('keydown',event=>{
    if(event.code==='Space'&&event.target.tagName!=='BUTTON'&&event.target.tagName!=='INPUT'){event.preventDefault();toggle.click();}
  });
  function loop(now) {
    if(playing){
      t=enabled&&!audio.paused?audio.currentTime:Math.min(duration,t+(now-last)/1000);
      if(t>=duration-.004||enabled&&audio.ended){t=duration;play(false);}
      seek.value=t;render(t);
    }else if(canvas.clientWidth!==width||canvas.clientHeight!==height)render(t);
    last=now;requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
