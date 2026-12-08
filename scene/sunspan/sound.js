// The live and offline mixes schedule the same oscillators and field recording
// substitute: filtered, seeded noise for wind and sand.
function soundstage(ctx,buffers) {
  if(buffers) return referenceStage(ctx,buffers);
  const mix=ctx.createGain();mix.gain.value=2.9;mix.connect(ctx.destination);
  const echo=ctx.createDelay();echo.delayTime.value=.29;
  const tail=ctx.createGain();tail.gain.value=.17;echo.connect(tail);tail.connect(mix);
  const noise=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate),data=noise.getChannelData(0),r=seed(653);
  for(let i=0;i<data.length;i++) data[i]=r()*2-1;
  function tone(t,note,dur,amp,shape='sine',attack=.012,pan=0,wet=true) {
    const osc=ctx.createOscillator(),vol=ctx.createGain(),sp=ctx.createStereoPanner();
    osc.type=shape;osc.frequency.value=440*2**((note-69)/12);
    vol.gain.setValueAtTime(.00001,t);vol.gain.exponentialRampToValueAtTime(amp,t+attack);
    vol.gain.exponentialRampToValueAtTime(.00001,t+dur);
    sp.pan.value=pan;osc.connect(vol);vol.connect(sp);sp.connect(mix);if(wet)sp.connect(echo);
    osc.start(t);osc.stop(t+dur+.01);
  }
  function rustle(t,dur,amp,f,pan,attack=.015) {
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),vol=ctx.createGain(),sp=ctx.createStereoPanner();
    source.buffer=noise;source.loop=true;filter.type='bandpass';filter.frequency.value=f;filter.Q.value=.75;
    vol.gain.setValueAtTime(.00001,t);vol.gain.exponentialRampToValueAtTime(amp,t+attack);
    vol.gain.exponentialRampToValueAtTime(.00001,t+dur);sp.pan.value=pan;
    source.connect(filter);filter.connect(vol);vol.connect(sp);sp.connect(mix);
    source.start(t,(t*.73)%3);source.stop(t+dur);
  }
  function bell(t,note,pan,amp=.13) {
    tone(t,note,1.8,amp,'sine',.011,pan);
    tone(t,note+19,1.06,amp*.35,'sine',.008,pan);
    tone(t,note+28,.34,amp*.16,'sine',.006,pan);
  }
  function bar(i,t) {
    const progression=[[50,57,64],[46,53,62],[53,60,67],[48,55,62],[50,57,65],[46,53,60],[48,55,64],[50,57,62]];
    const notes=progression[i%8],melody=[74,69,72,67,77,74,72,69][i%8];
    notes.forEach((n,j)=>tone(t+j*.041,n,3.65,.045-j*.006,'sine',.63,j*.45-.45,false));
    tone(t+.28,melody,1.64,.065,'triangle',.18,.19);
    bell(t+1.4,notes[2]+12,-.31,.052);
    if(i%2===0) bell(t+2.13,notes[1]+12,.37,.048);
    rustle(t,4.2,.09,690+i%3*170,i%2?.52:-.52,.81);
  }
  function effect(kind,t) {
    if(kind==='step' || kind==='land'){
      rustle(t,kind==='land'?.15:.084,kind==='land'?.18:.087,kind==='land'?750:1300,-.12);
    } else if(kind==='ratchet'){
      rustle(t,2.55,.26,530,0,.27);
      for(let i=0;i<13;i++)tone(t+i*.17,57-i%3,.075,.07,'triangle',.008,i%2?.18:-.18);
    } else if(kind==='turn'){bell(t,65,-.16,.10);}
    else if(kind==='lock'){tone(t,40,.46,.22,'triangle');bell(t+.08,69,.12,.085);}
    else if(kind==='align' || kind==='home'){
      const chord=kind==='home'?[62,69,74,78]:[64,69,76];
      chord.forEach((n,i)=>bell(t+i*.16,n,i*.20-.28,.12));
    } else if(kind==='jump') {rustle(t,.17,.09,1800,.18);}
    else if(kind==='splash') {rustle(t,.43,.24,1590,0,.013);tone(t,42,.19,.09,'sine');}
    else if(kind==='return') {tone(t,48,.48,.07,'sine');}
  }
  return {bar,effect,mix};
}
let decodedReference;
function decodeReference(ctx){
  if(!referenceAudio) return Promise.resolve(null);
  if(!decodedReference) decodedReference=Promise.all(Object.entries(referenceAudio).map(async ([key,base64])=>{
    const bytes=Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
    return [key,await ctx.decodeAudioData(bytes.buffer)];
  })).then(entries=>Object.fromEntries(entries));
  return decodedReference;
}
function referenceStage(ctx,buffers) {
  const mix=ctx.createGain();mix.gain.value=1;mix.connect(ctx.destination);
  let bed,footfalls=0;
  function startBed(t,position){
    bed=ctx.createBufferSource();bed.buffer=buffers.bed;
    bed.loop=true;bed.loopStart=1;bed.loopEnd=buffers.bed.duration;
    const fade=ctx.createGain();fade.gain.setValueAtTime(0,t);
    fade.gain.linearRampToValueAtTime(1,t+.22);
    bed.connect(fade);fade.connect(mix);
    bed.start(t,position<bed.loopEnd?position:1+(position-1)%(bed.loopEnd-1));
  }
  function effect(kind,t){
    if(kind==='splash'){
      // Quick, low impact followed by two lighter sprays, using grains
      // from the same local foley pack as the footsteps and mechanism.
      for(const [sample,offset,duration,delay,rate,cutoff,gain] of [
        ['land',0,.23,0,.74,1350,1.2],['ratchet',.52,.25,.025,1.26,3600,.95],
        ['sole2',0,.12,.18,.87,2050,.64]]){
        const grain=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),env=ctx.createGain();
        grain.buffer=buffers[sample];grain.playbackRate.value=rate;filter.type='lowpass';
        const at=t+delay,end=at+duration/rate;
        filter.frequency.setValueAtTime(cutoff,at);filter.frequency.exponentialRampToValueAtTime(cutoff*.31,end);
        env.gain.setValueAtTime(0,at);env.gain.linearRampToValueAtTime(gain,at+.009);
        env.gain.exponentialRampToValueAtTime(.002,end);
        grain.connect(filter);filter.connect(env);env.connect(mix);grain.start(at,offset,duration);
      }
      return;
    }
    let key=kind,rate=1;
    if(kind==='step'){
      key=footfalls%2?'sole2':'sole1';
      rate=[.97,1.035,1.015,.98][footfalls++%4];
    }
    const voice=ctx.createBufferSource();
    voice.buffer=buffers[key];voice.playbackRate.value=rate;
    voice.connect(mix);voice.start(t);
  }
  return {startBed,effect,mix,stop:()=>{if(bed)bed.stop();}};
}
async function filmSound(events,duration) {
  const sr=48000,context=new OfflineAudioContext(2,Math.round(duration*sr),sr);
  const stage=soundstage(context,await decodeReference(context));
  if(stage.startBed) stage.startBed(0,0);
  else for(let i=0;i*3.08<duration-1.5;i++) stage.bar(i,i*3.08);
  for(const e of events) if(e.t<duration) stage.effect(e.kind,e.t);
  stage.mix.gain.setValueAtTime(stage.mix.gain.value,duration-1.25);
  stage.mix.gain.linearRampToValueAtTime(0,duration-.008);
  const buffer=await context.startRendering(),len=buffer.length;
  const pcm=new Int16Array(len*2);
  for(let ch=0;ch<2;ch++){
    const data=buffer.getChannelData(ch);
    for(let i=0;i<len;i++) pcm[i*2+ch]=Math.round(limit(data[i],-1,1)*32767);
  }
  const bytes=new Uint8Array(pcm.buffer),blocks=[];
  for(let i=0;i<bytes.length;i+=8192) blocks.push(String.fromCharCode(...bytes.subarray(i,i+8192)));
  return btoa(blocks.join(''));
}
