import * as T from 'three';
import {continent,riverX,waterY} from './land.js';
import {optics} from './optics.js';
import {nursery} from './nursery.js';
import {bellyContinent} from './belly-land.js';
import {bellyCamera,valleyScale,valleyLift} from './belly-camera.js';
import {voyageCamera,onTransect,filmTime,station} from './voyage-camera.js';
import {ENTER,EXIT,DURATION} from './voyage-timing.mjs';
import {transect} from './transect.js';
import {turtle} from './turtle.js';
import {water,cosmos,caldera} from './atmosphere.js';
import {flock,mist,frameCamera} from './flight.js';

const canvas=document.querySelector('canvas');
const renderer=new T.WebGLRenderer({canvas,antialias:!__NURSERY__,powerPreference:'high-performance',preserveDrawingBuffer:false});
renderer.outputColorSpace=T.SRGBColorSpace;
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.13;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,16/9,.07,1200);
scene.fog=new T.FogExp2(0x849e94,.023);
const world=new T.Group();scene.add(world);
// A dim sky and two broad light sources give worn keratin a directional reflection.
const lighting=new Float32Array(192*96*4);
const warm=new T.Vector3(-.52,.57,-.63).normalize(),cool=new T.Vector3(.75,.43,.51).normalize(),dir=new T.Vector3();
for(let y=0;y<96;y++)for(let x=0;x<192;x++){
  const lat=(y/95-.5)*Math.PI,lon=(x/192-.5)*2*Math.PI;
  dir.set(Math.cos(lon)*Math.cos(lat),Math.sin(lat),Math.sin(lon)*Math.cos(lat));
  const sunlight=7*Math.pow(Math.max(0,dir.dot(warm)),32),bounce=2.2*Math.pow(Math.max(0,dir.dot(cool)),14);
  const sky=.07+.14*Math.max(0,dir.y),i=(y*192+x)*4;
  lighting.set([sky*.80+sunlight+bounce*.53,sky*.88+sunlight*.70+bounce*.75,sky+sunlight*.44+bounce,1],i);
}
const hdri=new T.DataTexture(lighting,192,96,T.RGBAFormat,T.FloatType);hdri.mapping=T.EquirectangularReflectionMapping;hdri.needsUpdate=true;
const envFilter=new T.PMREMGenerator(renderer),reflection=envFilter.fromEquirectangular(hdri);
scene.environment=reflection.texture;scene.environmentIntensity=.42;envFilter.dispose();hdri.dispose();
scene.add(new T.HemisphereLight(0xc0d6f6,0x63534c,1.04));
const key=new T.DirectionalLight(0xffdfac,3.1);key.position.set(-36,47,-45);
key.castShadow=true;key.shadow.mapSize.set(3072,3072);
Object.assign(key.shadow.camera,{left:-57,right:57,top:66,bottom:-64,near:1,far:180});
if(__NURSERY__)Object.assign(key.shadow.camera,{left:-102,right:102,top:110,bottom:-110,far:265});
key.shadow.bias=-.00028;key.shadow.normalBias=.080;scene.add(key);
const fill=new T.DirectionalLight(0xa5c7fa,1.08);fill.position.set(38,19,17);scene.add(fill);
const valley=new T.Group(),aerial=new T.Group();world.add(valley,aerial);
const pose=__VOYAGE__?voyageCamera:__NURSERY__?bellyCamera:frameCamera;
const swim=__NURSERY__?nursery(world):turtle(world);
if(__NURSERY__){
  valley.scale.copy(valleyScale);valley.position.y=valleyLift;
  bellyContinent(aerial);aerial.visible=false;
}
continent(valley);const eruption=caldera(valley);
const landscape=new T.Group();landscape.visible=false;scene.add(landscape);
const weather=__VOYAGE__?transect(landscape):null;
const sky=cosmos(scene);
const probes=[7,-29].map(z=>{
  const map=new T.WebGLCubeRenderTarget(192,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
  const probe=new T.CubeCamera(.12,1100,map);
  probe.position.set(riverX(z),waterY(z)+.42,z);
  valley.localToWorld(probe.position);sky(0,camera);probe.update(renderer,scene);return map.texture;
});
const birdSpace=new T.Group();world.add(birdSpace);birdSpace.scale.copy(valley.scale);birdSpace.position.copy(valley.position);
const current=water(valley,...probes),fly=flock(birdSpace),cloud=mist(valley);
const expose=optics(renderer,scene,camera);
const duration=__VOYAGE__?DURATION:10,manual=new URLSearchParams(location.search).has('capture');
let width=0,height=0,shadowPhase=-1,lastTime=0;
function render(t) {
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(width!==w||height!==h){
    width=w;height=h;renderer.setSize(w,h,false);camera.aspect=w/h;
  }
  const local=__VOYAGE__?filmTime(t):t,travelling=__VOYAGE__&&onTransect(t);
  const wide=__NURSERY__&&local>=5.3,phase=travelling?2:wide?1:0;
  world.visible=!travelling;landscape.visible=travelling;
  valley.visible=!wide;aerial.visible=wide;
  pose(camera,t);swim(t,local);
  let air=1-T.MathUtils.smoothstep(local,2.4,4.1);
  if(travelling){
    const s=station(t),ice=T.MathUtils.smoothstep(s,127,156),fire=T.MathUtils.smoothstep(s,190,218);
    scene.fog.color.set(0xbba393).lerp(new T.Color(0x819caf),ice).lerp(new T.Color(0x918284),fire);
    scene.fog.density=.0083-.0022*ice+.0012*fire;air=.85-.55*ice;
    weather(t,h);
  }else{
    scene.fog.color.set(0x758995);scene.fog.density=.00085+.014*(1-T.MathUtils.smoothstep(local,2.8,4.0));
    fly(local,t);if(!wide){current(t);cloud(local);eruption(t,h);}
  }
  sky(t,camera,air,travelling);
  const shotStart=__VOYAGE__?(t>=EXIT?EXIT:t>=ENTER?ENTER:0):0;
  const changed=__NURSERY__&&phase!==shadowPhase;
  if(changed){
    if(__VOYAGE__){
      key.position.set(-36,47,-45);key.target.position.set(0,0,0);
      if(travelling){key.position.set(-74,108,-183);key.target.position.set(0,0,-144);}
      key.target.updateMatrixWorld();
      const span=travelling?188:105;
      Object.assign(key.shadow.camera,{left:-span,right:span,top:span,bottom:-span,far:travelling?390:265});
      key.shadow.camera.updateProjectionMatrix();
    }
    // Initialize the switched terrain and depth pass before sampling the shutter.
    renderer.shadowMap.needsUpdate=true;shadowPhase=phase;
  }
  if(changed||(__VOYAGE__&&(t<lastTime||t-lastTime>1)))expose(w,h,t,pose,shotStart);
  expose(w,h,t,pose,shotStart);lastTime=t;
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
  seek.oninput=()=>{t=Number(seek.value);audio.currentTime=Math.min(t,duration-.001);render(t);};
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
