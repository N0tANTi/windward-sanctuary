import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {writeFile,rename,rm} from 'node:fs/promises';
import {existsSync,statSync} from 'node:fs';
import {spawn,spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {output,pagePath,require3d} from './build.mjs';

const {chromium}=require3d('playwright-core');
const preview=process.argv.includes('--stills'),width=preview?960:1920,height=width*9/16;
const browser=await chromium.launch({
  ...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'msedge'}),headless:true,
  args:['--enable-gpu','--ignore-gpu-blocklist','--disable-background-timer-throttling',
    ...(process.platform==='win32'?['--use-angle=d3d11']:[])]
});
const errors=[],external=[];
let encoder,closed;
const partial=path.join(output,'world-turtle.'+process.pid+'.partial.mp4');
try{
  const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,offline:true});
  const page=await context.newPage();
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  page.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url());});
  await page.goto(pathToFileURL(pagePath).href+'?capture',{timeout:120000});
  await page.waitForFunction(()=>window.worldTurtle,undefined,{timeout:120000});
  console.log(await page.evaluate(()=>worldTurtle.gpu));
  async function picture(t,type='image/jpeg'){
    const encoded=await page.evaluate(([time,type])=>{
      worldTurtle.render(time);
      return document.querySelector('canvas').toDataURL(type,.946).split(',')[1];
    },[t,type]);
    if(errors.length||external.length)throw Error([...errors,...external].join('\n'));
    return Buffer.from(encoded,'base64');
  }
  if(preview){
    let eyeFrame;
    for(const t of [0,1.45,2.8,3.65,4.35,5.2,5.80,6.57,7.65,8.7,9.98]){
      const frame=await picture(t);
      if(t===5.8)eyeFrame=frame;
      await writeFile(path.join(output,'still-'+t.toFixed(2)+'.jpg'),frame);
    }
    if(!eyeFrame.equals(await picture(5.8)))throw Error('Eye exposure changed after seeking back from the wide shot.');
    const playback=await context.newPage();
    await playback.goto(pathToFileURL(pagePath).href);
    await playback.locator('#play').click({force:true});
    await playback.locator('input').fill('5.78');
    await playback.locator('#sound').click({force:true});await playback.locator('#play').click({force:true});
    await playback.waitForFunction(()=>{const a=document.querySelector('audio');return !a.paused&&a.currentTime>5.78;});
    console.log('Offline playback, seeking and sound controls passed.');
  }else{
    const candidates=process.platform==='win32'?spawnSync('where.exe',['ffmpeg'],{encoding:'utf8'}).stdout.trim().split(/\r?\n/):[];
    const ffmpeg=process.env.FFMPEG_PATH||candidates.find(f=>existsSync(f)&&statSync(f).size>0)||'ffmpeg';
    encoder=spawn(ffmpeg,['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','60','-vcodec','mjpeg','-i','pipe:0',
      '-i',path.join(output,'score.wav'),'-c:v','libx264','-preset','fast','-crf','17','-pix_fmt','yuv420p',
      '-vf','scale=out_color_matrix=bt709:out_range=tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
      '-c:a','aac','-b:a','192k','-movflags','+faststart',partial],{stdio:['pipe','ignore','inherit']});
    closed=once(encoder,'close');encoder.stdin.on('error',()=>{});
    await once(encoder,'spawn');
    for(let i=0;i<600;i++){
      const jpeg=await picture(i/60);
      await new Promise((ok,bad)=>encoder.stdin.write(jpeg,e=>e?bad(e):ok()));
      if(i%60===59)console.log((i+1)+' / 600');
    }
    encoder.stdin.end();const [code]=await closed;
    if(code!==0)throw Error('FFmpeg exited with '+code);
    await rename(partial,path.join(output,'world-turtle.mp4'));
  }
}finally{
  if(encoder&&encoder.exitCode===null)encoder.kill();
  if(closed)await closed.catch(()=>{});
  await rm(partial,{force:true});await browser.close();
}
