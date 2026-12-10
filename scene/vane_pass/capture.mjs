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
  for(const [label,t] of [['approach',1.1],['arch',5.65],['underpass',7.05],['climb',10.85],['basin',14.65]]){
    await writeFile(dest(label+'.jpg'),await frame(t));
  }
  const opening=await frame(1.1),reveal=await frame(14.6);
  assert(!opening.equals(reveal));assert(opening.equals(await frame(1.1)));
  if(process.argv.includes('--movie')){
    const pcm=await page.evaluate(()=>window.vane.pcm());
    await writeFile(raw,Buffer.from(pcm.data,'base64'));
    encoder=spawn(process.env.FFMPEG_PATH||'ffmpeg',['-hide_banner','-loglevel','error','-y',
      '-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','pipe:0','-f','s16le','-ar',String(pcm.rate),
      '-ac','2','-i',raw,'-c:v','libx264','-crf','17','-preset','fast','-pix_fmt','yuv420p',
      '-c:a','aac','-b:a','192k','-movflags','+faststart',partial],{stdio:['pipe','ignore','inherit']});
    finished=once(encoder,'close');finished.catch(()=>{});encoder.stdin.on('error',()=>{});
    await once(encoder,'spawn');
    for(let i=0;i<450;i++){
      const jpeg=await frame(i/30);
      await new Promise((resolve,reject)=>encoder.stdin.write(jpeg,e=>e?reject(e):resolve()));
      if((i+1)%90===0)console.log((i+1)+'/450');
    }
    encoder.stdin.end();const [code]=await finished;assert.equal(code,0);await rename(partial,dest('vane-pass.mp4'));
  }
  await page.goto(url);await page.waitForFunction(()=>window.vane?.state.t>.1);
  await page.keyboard.down('ArrowRight');await page.keyboard.down('KeyW');
  await page.waitForFunction(()=>window.vane.state.lateral>.6&&window.vane.state.lift>.4);
  await page.keyboard.up('ArrowRight');await page.keyboard.up('KeyW');
  await page.keyboard.press('Space');const stopped=await page.evaluate(()=>window.vane.state);
  assert.equal(stopped.running,false);await page.waitForTimeout(180);
  assert.equal(await page.evaluate(()=>window.vane.state.t),stopped.t);
  await page.locator('#audio').click();assert.equal(await page.evaluate(()=>window.vane.state.sound),true);
  await page.locator('#pause').click();await page.waitForFunction(t=>window.vane.state.t>t+.12,stopped.t);
  await page.keyboard.press('KeyR');await page.waitForFunction(()=>window.vane.state.t<1&&window.vane.state.lateral===0&&window.vane.state.lift===0);
  await page.waitForFunction(()=>window.vane.state.t===15&&!window.vane.state.running,null,{timeout:50000});
  await page.locator('#pause').click();await page.waitForFunction(()=>window.vane.state.running&&window.vane.state.t<2);
  await page.setViewportSize({width:740,height:400});
  await page.mouse.move(300,210);await page.mouse.down();await page.mouse.move(210,120);
  await page.waitForFunction(()=>window.vane.state.lateral<-.4&&window.vane.state.lift>.3);
  await page.mouse.up();await page.keyboard.press('KeyM');assert.equal(await page.evaluate(()=>window.vane.state.sound),false);
  clean();console.log('Offline flight, steering, lift, drag, sound, pause, finish and restart passed.');
} finally {
  if(encoder&&encoder.exitCode===null)encoder.kill();
  if(finished)await finished.catch(()=>{});
  await browser.close();await rm(raw,{force:true});await rm(partial,{force:true});
}
