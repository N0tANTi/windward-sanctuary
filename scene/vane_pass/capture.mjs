import {dependencies,out} from './build.mjs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {writeFile,rename,rm} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import assert from 'node:assert/strict';

const {chromium}=dependencies('playwright-core');
const browser=await chromium.launch({channel:'msedge',args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
const dest=name=>path.join(out,name),url=pathToFileURL(dest('index.html')).href;
const fps=60,seconds=40,frames=fps*seconds;
const errors=[];
const context=await browser.newContext({offline:true,viewport:{width:1920,height:1080},deviceScaleFactor:1});
context.on('page',page=>{
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
});
const clean=()=>assert.deepEqual(errors,[]);
let encoder,finished;
const raw=dest('score.'+process.pid+'.pcm'),partial=dest('film.'+process.pid+'.mp4');
try{
  const page=await context.newPage();
  await page.goto(url+'#film');await page.waitForFunction(()=>window.vane?.frame);
  const frame=async t=>{
    const b64=await page.evaluate(t=>window.vane.frame(t),t);clean();return Buffer.from(b64,'base64');
  };
  const shots=await page.evaluate(()=>window.vane.shotTimes);
  console.log('Shots',shots.length,'hits',shots.filter(s=>s.target>=0).length,'breaks',shots.filter(s=>s.terminal).length);
  const breaks=shots.filter(s=>s.terminal);
  assert.equal(shots.length,2);assert.equal(breaks.length,1);
  for(const hit of breaks){
    for(const offset of [-.04,.19,.46,.92]){
      const words=await page.evaluate(t=>{window.vane.frame(t);return window.vane.visibleWords();},hit.arrival+offset);
      assert.equal(words.length,offset>0&&offset<.8?1:0);
      assert(words.every(([x,y])=>Math.abs(x)<1&&Math.abs(y)<1));
    }
  }
  const phases=await page.evaluate(()=>Array.from({length:85},(_,i)=>{
    const t=1.3+i/60;return {t,y:window.vane.wingtip(t)[1]};
  }).sort((a,b)=>a.y-b.y));
  console.log('Wingtip vertical travel',phases.at(-1).y-phases[0].y);assert(phases.at(-1).y-phases[0].y>3);
  for(const [label,t] of [['wing-up',phases.at(-1).t],['wing-down',phases[0].t],['pulse',(shots[1].t+shots[1].arrival)/2],
    ['hit',breaks[0].arrival+.19],['flyby',7.2],['arch',5.05],['crest',10.3],['wheel',22.7],
    ['conveyor',26.3],['sweep',30.1],['finish',39.7],['daylight',.8],['front',13.7],['shower',19.85],['sunbreak',35.8],
    ['before-bolt',20.74],['lightning',20.96],['before-rift',29.67],['sun-wing',30.0],['sun-lake',30.28]]){
    await writeFile(dest(label+'.jpg'),await frame(t));
  }
  const opening=await frame(1.1),reveal=await frame(38.6);
  assert(!opening.equals(reveal));assert(opening.equals(await frame(1.1)));
  const rainSeek=await page.evaluate(async()=>{
    // Compare decoded pixels: tiny rounding differences at intersecting
    // translucent drops can change a JPEG block without moving the rain.
    async function pixels(){
      const jpeg=window.vane.frame(20.6),url='data:image/jpeg;base64,'+jpeg;
      const bitmap=await createImageBitmap(await (await fetch(url)).blob());
      const thumb=document.createElement('canvas');thumb.width=480;thumb.height=270;
      const ctx=thumb.getContext('2d');ctx.drawImage(bitmap,0,0,480,270);bitmap.close();
      return ctx.getImageData(0,0,480,270).data;
    }
    const a=await pixels();window.vane.frame(36.8);const b=await pixels();
    let total=0,peak=0;
    for(let i=0;i<a.length;i++){const delta=Math.abs(a[i]-b[i]);total+=delta;peak=Math.max(peak,delta);}
    return {mean:total/a.length,peak};
  });
  assert(rainSeek.mean<.01&&rainSeek.peak<=3);console.log('Rain seek pixel delta',rainSeek);clean();
  if(process.argv.includes('--movie')){
    const pcm=await page.evaluate(()=>window.vane.pcm());
    await writeFile(raw,Buffer.from(pcm.data,'base64'));
    encoder=spawn(process.env.FFMPEG_PATH||'ffmpeg',['-hide_banner','-loglevel','error','-y',
      '-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0','-f','s16le','-ar',String(pcm.rate),
      '-ac','2','-i',raw,'-vf','scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p',
      '-c:v','libx264','-crf','19','-maxrate','18M','-bufsize','28M','-g','120','-preset','fast',
      '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
      '-c:a','aac','-b:a','192k','-movflags','+faststart',partial],{stdio:['pipe','ignore','inherit']});
    finished=once(encoder,'close');finished.catch(()=>{});encoder.stdin.on('error',()=>{});
    await once(encoder,'spawn');
    for(let i=0;i<frames;i++){
      const jpeg=await frame(i/fps);
      await new Promise((resolve,reject)=>encoder.stdin.write(jpeg,e=>e?reject(e):resolve()));
      if((i+1)%300===0)console.log((i+1)+'/'+frames);
    }
    encoder.stdin.end();const [code]=await finished;assert.equal(code,0);await rename(partial,dest('cloudrift.mp4'));
  }
  if(!process.argv.includes('--stills')){
    await page.goto(url);await page.waitForFunction(()=>window.vane?.state.t>.1);
    await page.keyboard.down('ArrowRight');await page.keyboard.down('KeyW');
    await page.waitForFunction(()=>window.vane.state.lateral>.6&&window.vane.state.lift>.4);
    await page.keyboard.up('ArrowRight');await page.keyboard.up('KeyW');
    await page.keyboard.press('Space');const stopped=await page.evaluate(()=>window.vane.state);
    assert.equal(stopped.running,false);await page.waitForTimeout(180);
    assert.equal(await page.evaluate(()=>window.vane.state.t),stopped.t);
    await page.locator('#audio').click();await page.waitForFunction(()=>window.vane.state.sound);
    await page.locator('#pause').click();await page.waitForFunction(t=>window.vane.state.t>t+.12,stopped.t);
    await page.keyboard.press('KeyR');await page.waitForFunction(()=>window.vane.state.t<1&&window.vane.state.lateral===0&&window.vane.state.lift===0);
    await page.waitForFunction(()=>window.vane.state.t>6.35);
    await page.keyboard.down('KeyJ');await page.waitForFunction(()=>window.vane.state.manual&&window.vane.state.breaks>=1);await page.keyboard.up('KeyJ');
    const completed=await page.evaluate(()=>window.vane.state.shots);
    await page.waitForFunction(()=>window.vane.state.t===40&&!window.vane.state.running,null,{timeout:65000});
    assert.equal(await page.evaluate(()=>window.vane.state.shots),completed);
    await page.locator('#pause').click();await page.waitForFunction(()=>window.vane.state.running&&window.vane.state.t<2);
    await page.setViewportSize({width:740,height:400});
    await page.waitForFunction(()=>window.vane.state.t>8.55&&window.vane.state.cameraDistance>40);
    await page.mouse.move(300,210);await page.mouse.down();await page.mouse.move(210,120);
    await page.waitForFunction(()=>window.vane.state.lateral<-.4&&window.vane.state.lift>.3&&window.vane.state.cameraDistance<24);
    await page.mouse.up();await page.locator('#fire').click();
    assert(await page.evaluate(()=>window.vane.state.shots>=1));await page.keyboard.press('KeyM');await page.waitForFunction(()=>!window.vane.state.sound);
    clean();console.log('Offline flight, manual pulses and hits, steering, lift, drag, sound, pause, finish and restart passed.');
  }
} finally {
  if(encoder&&encoder.exitCode===null)encoder.kill();
  if(finished)await finished.catch(()=>{});
  await browser.close();await rm(raw,{force:true});await rm(partial,{force:true});
}
