// Dry event sounds have their own bus. No recordings are used by the clean mix.
function courierFoley(ctx,output){
  const noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),random=seed(653);
  const samples=noise.getChannelData(0);
  for(let n=0;n<samples.length;n++)samples[n]=random()*2-1;
  let footfalls=0;
  function envelope(node,t,attack,duration,amp,pan){
    const gain=ctx.createGain(),sp=ctx.createStereoPanner();
    gain.gain.setValueAtTime(.00001,t);
    gain.gain.exponentialRampToValueAtTime(amp,t+attack);
    gain.gain.exponentialRampToValueAtTime(amp*.18,t+attack+(duration-attack)*.42);
    gain.gain.exponentialRampToValueAtTime(.00001,t+duration);
    sp.pan.value=pan;node.connect(gain);gain.connect(sp);sp.connect(output);
  }
  function knock(t,from,to,duration,amp,pan=0,type='sine'){
    const osc=ctx.createOscillator();osc.type=type;
    osc.frequency.setValueAtTime(from,t);osc.frequency.exponentialRampToValueAtTime(to,t+duration);
    envelope(osc,t,.005,duration,amp,pan);osc.start(t);osc.stop(t+duration);
  }
  function brush(t,duration,amp,from,to,pan=0,attack=.009){
    const src=ctx.createBufferSource(),bp=ctx.createBiquadFilter();
    src.buffer=noise;src.loop=true;bp.type='bandpass';bp.Q.value=.76;
    bp.frequency.setValueAtTime(from,t);bp.frequency.exponentialRampToValueAtTime(to,t+duration);
    src.connect(bp);envelope(bp,t,attack,duration,amp,pan);
    src.start(t,random()*.83);src.stop(t+duration);
  }
  function step(t,landing){
    const side=(footfalls++%2?1:-1)*.12,pitch=.94+random()*.12;
    knock(t,(landing?174:141)*pitch,74,landing?.17:.085,landing?.19:.105,side,'triangle');
    brush(t+.011,landing?.16:.083,landing?.31:.18,1950*pitch,590,side);
    brush(t+.041,landing?.12:.061,landing?.095:.065,3300,1250,side);
  }
  function gear(t,weight,pan){
    knock(t,360,171,.072,.11*weight,pan,'triangle');
    brush(t,.067,.34*weight,2900,940,pan,.003);
    knock(t+.013,1120,1080,.064,.038*weight,pan);
  }
  return (kind,t)=>{
    switch(kind){
      case 'step': step(t,false);break;
      case 'land': step(t,true);break;
      case 'jump':
        brush(t,.13,.18,780,2600,-.08);
        knock(t,155,100,.071,.082,-.06,'triangle');break;
      case 'ratchet':
        for(let j=0;j<12;j++){
          const at=t+.04+j*.208+.018*Math.sin(j*1.8);
          gear(at,.67+.21*Math.cos(j*1.1),-.10);
          if(j%3===0)brush(at+.025,.31,.15,610,330,-.16,.038);
        }
        break;
      case 'lock':
        knock(t,176,59,.23,.24,0,'triangle');gear(t+.025,1,.06);break;
      case 'turn':
        brush(t,.25,.26,1040,520,.12,.026);gear(t+.08,.82,.12);gear(t+.215,.64,.12);break;
      case 'align':
        knock(t+.08,880,880,.57,.072,.18);
        knock(t+.21,1320,1320,.68,.044,-.17);break;
      case 'splash':
        knock(t,136,43,.34,.16);
        brush(t,.44,.42,1120,340,0,.014);
        brush(t+.032,.34,.32,4800,1380,-.30,.026);
        brush(t+.084,.32,.23,3200,950,.38,.034);
        for(const [dt,hz,pan] of [[.18,780,-.4],[.24,1050,.3],[.32,690,.15]]){
          knock(t+dt,hz,hz*1.47,.072,.044,pan);
        }
        break;
      case 'return': knock(t,370,440,.24,.044);break;
      case 'home':
        for(const [i,hz] of [587.33,739.99,880].entries()){
          knock(t+i*.18,hz,hz,.98-i*.06,.085-i*.014,i*.17-.16);
          knock(t+i*.18,hz*2.01,hz*2,.37,.021);
        }
        break;
    }
  };
}
let decodedReference,composedBed;
function loadAudio(ctx){
  if(!referenceAudio){
    return composedBed??=composeScore().then(bed=>({bed}));
  }
  if(!decodedReference) decodedReference=Promise.all(Object.entries(referenceAudio).map(async ([key,base64])=>{
    const bytes=Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
    return [key,await ctx.decodeAudioData(bytes.buffer)];
  })).then(entries=>Object.fromEntries(entries));
  return decodedReference;
}
function soundstage(ctx,buffers) {
  const clean=!buffers.sole1;
  const mix=ctx.createGain();mix.gain.value=clean?2.15:1;
  if(clean){
    // Protect against coincident impacts in live play, leaving quiet signals linear.
    const ceiling=ctx.createWaveShaper();
    ceiling.curve=Float32Array.from({length:2049},(_,i)=>{
      const x=i/1024-1,a=Math.abs(x);
      return a<=.78?x:Math.sign(x)*(.78+.16*Math.tanh((a-.78)/.16));
    });
    mix.connect(ceiling);ceiling.connect(ctx.destination);
  }else mix.connect(ctx.destination);
  const music=ctx.createGain();music.connect(mix);
  const synth=clean?courierFoley(ctx,mix):null;
  let bed,footfalls=0;
  function startBed(t,position){
    bed=ctx.createBufferSource();bed.buffer=buffers.bed;
    bed.loop=true;bed.loopStart=clean?0:1;bed.loopEnd=buffers.bed.duration;
    const fade=ctx.createGain();fade.gain.setValueAtTime(0,t);
    fade.gain.linearRampToValueAtTime(1,t+.22);
    bed.connect(fade);fade.connect(music);
    const loop=bed.loopEnd-bed.loopStart;
    bed.start(t,position<bed.loopEnd?position:bed.loopStart+(position-bed.loopStart)%loop);
  }
  function effect(kind,t){
    if(clean){
      const hold={ratchet:1.94,lock:.16,align:.28,splash:.36,home:.46}[kind];
      if(hold){
        music.gain.cancelAndHoldAtTime(t);
        music.gain.linearRampToValueAtTime(.73,t+.055);
        music.gain.setValueAtTime(.73,t+hold);
        music.gain.linearRampToValueAtTime(1,t+hold+.28);
      }
      synth(kind,t);return;
    }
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
  const stage=soundstage(context,await loadAudio(context));
  stage.startBed(0,0);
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
