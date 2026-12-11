import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {writeFile,rename,rm} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import {out,deps,build} from './build.mjs';
await build();
const stills=process.argv.includes('--stills'),rate=60,frames=915;
const width=stills?432:720,height=width*16/9;
const browser=await deps('playwright-core').chromium.launch({channel:'msedge',args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
const dest=n=>path.join(out,n),pageURL=pathToFileURL(dest('index.html')).href;
const errors=[],external=[];
const partial=dest('tideway.'+process.pid+'.partial.mp4');
let encoder,closed;
try{
  const context=await browser.newContext({offline:true,viewport:{width,height},deviceScaleFactor:1});
  context.on('page',page=>{
    page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    page.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url());});
  });
  const page=await context.newPage();await page.goto(pageURL+'?capture');
  if(errors.length)throw Error(errors.join('\n'));
  await page.waitForFunction(()=>window.tideway);
  const frame=async t=>{
    const data=await page.evaluate(t=>{tideway.render(t);return document.querySelector('canvas').toDataURL('image/jpeg',.958).split(',')[1];},t);
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);return Buffer.from(data,'base64');
  };
  if(stills){
    const {focus,...framing}=await page.evaluate(()=>tideway.checkFraming());
    console.log('Rider visibility and contact', {...framing,blocked:framing.blocked.slice(0,12)});
    assert(framing.maxX<.84&&framing.maxY<.90&&!framing.blocked.length,'Rider is cropped or hidden by scenery');
    assert(framing.headAboveWater>0&&framing.groundError<.001&&framing.maxRelease>.28,'Head visibility or deck contact failed');
    assert(framing.minKnee>.20,'A knee crossed the deck during compression');
    for(const hit of framing.landings){
      assert(hit.deepestRail<-.04&&hit.clearRail>.025,'Both rails flattened against the water');
      assert(hit.railTime<hit.hipTime&&hit.hipTime>.12&&hit.hipTime<.37,'Landing compression is out of sequence');
      assert(hit.lowestHip+.15<Math.min(hit.approachHip,hit.exitHip),'Rider did not absorb the landing and extend');
    }
    assert(Math.max(...framing.turnDepth)<-.04,'The banks did not alternate through the linked turns');
    await writeFile(dest('focus.json'),JSON.stringify(focus));
    for(const t of [0,.85,1.98,3.72,5.41,6.62,7.92,8.65,9.8,10.5,11.86,13.05,14.7,15.22])await writeFile(dest('view-'+t.toFixed(2)+'.jpg'),await frame(t));
    const at=5.41;
    await page.evaluate(()=>tideway.setGrade(false));await writeFile(dest('ungraded.jpg'),await frame(at));
    await page.evaluate(()=>tideway.setGrade(true));await writeFile(dest('graded.jpg'),await frame(at));
    const diff=await page.evaluate(()=>{
      const canvas=document.querySelector('canvas'),gl=canvas.getContext('webgl2');
      function read(t){
        tideway.render(t);const pixels=new Uint8Array(canvas.width*canvas.height*4);
        gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);return pixels;
      }
      const a=read(7.92);read(14.70);const b=read(7.92);
      let max=0,changed=0,sum=0;
      for(let i=0;i<a.length;i++){const d=Math.abs(a[i]-b[i]);max=Math.max(max,d);changed+=Number(d>0);sum+=d;}
      return {max,changed,mean:sum/a.length};
    });
    console.log('Out-of-order framebuffer channel differences',diff);
    assert(diff.max<=2&&diff.mean<.005,'out-of-order render differed');
    const reflected=await page.evaluate(()=>tideway.reflectionCoverage());
    assert(reflected>12,'The camera did not capture the rider or dolphins in the reflection');
    console.log('Rider and dolphin mask in reflection pass at 7.92 s:',reflected,'pixels');
    await page.goto(pageURL);await page.locator('#play').click({force:true});
    await page.waitForFunction(()=>document.querySelector('audio').currentTime>.12);
    await page.locator('#play').click({force:true});await page.locator('#time').fill('5.41');
    await page.locator('#mute').click({force:true});
    await page.locator('#grade').click({force:true});assert.equal(await page.locator('#grade').getAttribute('aria-pressed'),'false');
    await page.locator('#grade').click({force:true});assert.equal(await page.locator('#grade').getAttribute('aria-pressed'),'true');
    assert(await page.evaluate(()=>{const a=document.querySelector('audio');return a.paused&&a.muted&&Math.abs(a.currentTime-5.41)<.03;}));
    assert.deepEqual([...external,...errors],[]);console.log('Offline playback, seek, mute and deterministic frame verified');
  }else{
    encoder=spawn(process.env.FFMPEG_PATH||'ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',String(rate),'-c:v','mjpeg','-i','pipe:0','-i',dest('tideway.wav'),
      '-map','0:v','-map','1:a','-vf','scale=out_color_matrix=bt709:out_range=tv','-c:v','libx264','-preset','fast','-crf','16','-pix_fmt','yuv420p',
      '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','192k','-movflags','+faststart',partial],{stdio:['pipe','ignore','inherit']});
    closed=once(encoder,'close');encoder.stdin.on('error',()=>{});await once(encoder,'spawn');
    for(let i=0;i<frames;i++){const jpg=await frame(i/rate);await new Promise((ok,bad)=>encoder.stdin.write(jpg,e=>e?bad(e):ok()));if(i%120===119)console.log(i+1,'/',frames);}
    encoder.stdin.end();const [code]=await closed;assert.equal(code,0);await rename(partial,dest('tideway.mp4'));
  }
}finally{
  if(encoder&&encoder.exitCode===null)encoder.kill();if(closed)await closed.catch(()=>{});await rm(partial,{force:true});await browser.close();
}
