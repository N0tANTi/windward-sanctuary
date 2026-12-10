import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const require=createRequire(new URL('../cloud_pass/package.json',import.meta.url));
const {chromium}=require('playwright-core');
const browser=await chromium.launch({channel:'msedge',args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
try{
  const sound=process.argv.includes('--sound');
  for(const file of process.argv.slice(2).filter(v=>v!=='--sound')){
    const page=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1});
    await page.context().setOffline(true);
    await page.goto(pathToFileURL(resolve(file)).href);
    if(file.toLowerCase().endsWith('.mp4')){
      const quality=await page.evaluate(async()=>{
        // A browser media document may autoplay before Playwright gets control.
        // Start a fresh element so even the first decoded frames are counted.
        const original=document.querySelector('video'),url=original.currentSrc||location.href;
        original.pause();original.autoplay=false;original.replaceChildren();
        original.removeAttribute('src');original.load();
        const video=document.createElement('video');video.muted=true;video.playsInline=true;
        video.style.cssText='display:block;width:100vw;height:100vh;object-fit:contain';
        original.replaceWith(video);
        const start=video.getVideoPlaybackQuality();
        const end=new Promise((done,fail)=>{
          const timeout=setTimeout(()=>fail(new Error('Video playback timed out')),65000);
          video.onended=()=>{clearTimeout(timeout);done();};
          video.onerror=()=>{clearTimeout(timeout);fail(new Error('Video decoder reported an error'));};
        });
        video.src=url;await video.play();await end;
        const q=video.getVideoPlaybackQuality();
        return {seconds:video.currentTime,frames:q.totalVideoFrames-start.totalVideoFrames,
          dropped:q.droppedVideoFrames-start.droppedVideoFrames};
      });
      console.log(file,JSON.stringify(quality));await page.close();continue;
    }
    await page.waitForFunction(()=>window.vane?.state.t>.25);
    const measuring=page.evaluate(()=>new Promise(done=>{
      const frames=[],start=performance.now();let last;
      function tick(now){
        if(last!==undefined&&now-start>1000)frames.push(now-last);
        last=now;
        if(now-start<7000){requestAnimationFrame(tick);return;}
        frames.sort((a,b)=>a-b);
        const q=f=>Number(frames[Math.floor((frames.length-1)*f)].toFixed(2));
        done({callbacks:frames.length,medianMs:q(.5),p95Ms:q(.95),maxMs:q(1),over34ms:frames.filter(x=>x>34).length,
          drawingBuffer:[document.querySelector('canvas').width,document.querySelector('canvas').height]});
      }
      requestAnimationFrame(tick);
    }));
    if(sound){await page.waitForTimeout(2100);await page.keyboard.press('KeyM');await page.waitForFunction(()=>window.vane.state.sound);}
    console.log(file,JSON.stringify(await measuring));await page.close();
  }
}finally{await browser.close();}
