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
  function step(t,landing,weight=1){
    const side=(footfalls++%2?1:-1)*.12,pitch=.94+random()*.12;
    knock(t,(landing?174:141)*pitch,74,landing?.17:.085,(landing?.19:.105)*weight,side,'triangle');
    brush(t+.011,landing?.16:.083,(landing?.31:.18)*weight,1950*pitch,590,side);
    brush(t+.041,landing?.12:.061,(landing?.095:.065)*weight,3300,1250,side);
  }
  function gear(t,weight,pan){
    knock(t,360,171,.072,.11*weight,pan,'triangle');
    brush(t,.067,.34*weight,2900,940,pan,.003);
    knock(t+.013,1120,1080,.064,.038*weight,pan);
  }
  function windlass(t){
    // The drive is continuous while the span rises. Reserve the single
    // metallic latch for the actual end of travel (the separate lock event).
    brush(t,2.64,.15,540,790,-.22,.47);
    brush(t+.09,2.48,.048,1650,1010,-.22,.55);
    const drive=ctx.createOscillator();
    drive.type='triangle';
    drive.frequency.setValueAtTime(83,t);
    drive.frequency.linearRampToValueAtTime(115,t+.67);
    drive.frequency.linearRampToValueAtTime(96,t+2.63);
    envelope(drive,t,.37,2.64,.043,-.22);
    drive.start(t);drive.stop(t+2.64);
  }
  return (kind,t,weight=1)=>{
    switch(kind){
      case 'step': step(t,false,weight);break;
      case 'land': step(t,true);break;
      case 'jump':
        brush(t,.13,.18,780,2600,-.08);
        knock(t,155,100,.071,.082,-.06,'triangle');break;
      case 'ratchet': windlass(t);break;
      case 'wing': brush(t,.38,.065*weight,2200,4100,.44,.095);break;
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
function canyonReverb(ctx) {
  const len = Math.round(ctx.sampleRate * 1.15), buf = ctx.createBuffer(2, len, ctx.sampleRate);
  const rand = seed(917);
  for (let ch = 0; ch < 2; ch++) {
    const out = buf.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const u = i / len;
      const env = Math.pow(1 - u, 2.7) * Math.min(1, i / (ctx.sampleRate * .014));
      lp = lp * .68 + (rand() * 2 - 1) * .32;
      out[i] = lp * env;
    }
  }
  const conv = ctx.createConvolver();
  conv.buffer = buf;
  return conv;
}
function soundstage(ctx,buffers) {
  const clean=!buffers.sole1;
  const mix=ctx.createGain();mix.gain.value=clean?2.15:1.08;
  // Soft ceiling protects against coincident impacts while leaving normal signals linear.
  const ceiling=ctx.createWaveShaper();
  ceiling.curve=Float32Array.from({length:2049},(_,i)=>{
    const x=i/1024-1,a=Math.abs(x);
    return a<=.82?x:Math.sign(x)*(.82+.14*Math.tanh((a-.82)/.14));
  });
  mix.connect(ceiling);ceiling.connect(ctx.destination);
  const music=ctx.createGain();music.connect(mix);
  const sfxBus=ctx.createGain();sfxBus.connect(mix);
  const feetBus=ctx.createGain();feetBus.connect(mix);
  if(!clean){
    const wet=ctx.createGain();wet.gain.value=.21;
    const rev=canyonReverb(ctx);
    sfxBus.connect(rev);rev.connect(wet);wet.connect(mix);
    const footSend=ctx.createGain();footSend.gain.value=.23;
    feetBus.connect(footSend);footSend.connect(rev);
  }
  const synth=courierFoley(ctx,clean?mix:sfxBus);
  let bed,footfalls=0;
  function startBed(t,position){
    bed=ctx.createBufferSource();bed.buffer=buffers.bed;
    bed.loop=true;bed.loopStart=clean?0:1;bed.loopEnd=buffers.bed.duration;
    const fade=ctx.createGain();fade.gain.setValueAtTime(0,t);
    fade.gain.linearRampToValueAtTime(1,t+.28);
    bed.connect(fade);fade.connect(music);
    const loop=bed.loopEnd-bed.loopStart;
    bed.start(t,position<bed.loopEnd?position:bed.loopStart+(position-bed.loopStart)%loop);
  }
  function duckMusic(t,level,hold,release=.34){
    music.gain.cancelAndHoldAtTime(t);
    music.gain.linearRampToValueAtTime(level,t+.055);
    music.gain.setValueAtTime(level,t+hold);
    music.gain.linearRampToValueAtTime(1,t+hold+release);
  }
  function playSample(key,t,gainVal=1,rate=1,pan=0,lpHz=0,footContact=false){
    if(!buffers[key]) return;
    const voice=ctx.createBufferSource(),gNode=ctx.createGain(),sp=ctx.createStereoPanner();
    voice.buffer=buffers[key];voice.playbackRate.value=rate;
    gNode.gain.value=gainVal;sp.pan.value=pan;
    if(footContact){
      // Keep the heel transient. The sampled scrape ~40–55 ms later should
      // read as the tail of this contact instead of a second strike.
      gNode.gain.setValueAtTime(gainVal,t+.014);
      gNode.gain.exponentialRampToValueAtTime(gainVal*.28,t+.033);
    }
    if(lpHz>0){
      const flt=ctx.createBiquadFilter();flt.type='lowpass';flt.frequency.value=lpHz;flt.Q.value=.65;
      voice.connect(flt);flt.connect(gNode);
    } else {
      voice.connect(gNode);
    }
    gNode.connect(sp);sp.connect(footContact?feetBus:sfxBus);
    voice.start(t);
  }
  function surfaceBody(surface,t,pan,landing,weight=1){
    const scale=(landing?1.45:1)*weight;
    if(surface==='bridge'){
      // Subtle hollow timber-and-bronze bridge deck thump & cavity resonance
      const osc=ctx.createOscillator(),og=ctx.createGain(),sp=ctx.createStereoPanner();
      osc.type='triangle';
      osc.frequency.setValueAtTime(landing?142:168,t);
      osc.frequency.exponentialRampToValueAtTime(landing?78:96,t+(landing?.11:.072));
      og.gain.setValueAtTime(.0001,t);
      og.gain.linearRampToValueAtTime(.034*scale,t+.006);
      og.gain.exponentialRampToValueAtTime(.0001,t+(landing?.115:.078));
      sp.pan.value=pan;osc.connect(og);og.connect(sp);sp.connect(feetBus);
      osc.start(t);osc.stop(t+(landing?.12:.082));
      const res=ctx.createOscillator(),rg=ctx.createGain();
      res.type='sine';res.frequency.setValueAtTime(310,t);res.frequency.exponentialRampToValueAtTime(245,t+.065);
      rg.gain.setValueAtTime(.0001,t);rg.gain.linearRampToValueAtTime(.014*scale,t+.005);
      rg.gain.exponentialRampToValueAtTime(.0001,t+.068);
      res.connect(rg);rg.connect(sp);res.start(t);res.stop(t+.072);
    } else if(surface==='slab'){
      // Crisp carved-stone & delicate brass-rim resonance on elevated stepping stones
      for(const [hz,amp,dur] of [[784,.014*scale,landing?.17:.095],[1175,.009*scale,landing?.14:.075]]){
        const osc=ctx.createOscillator(),og=ctx.createGain(),sp=ctx.createStereoPanner();
        osc.type='sine';osc.frequency.setValueAtTime(hz,t);
        og.gain.setValueAtTime(.0001,t);og.gain.linearRampToValueAtTime(amp,t+.004);
        og.gain.exponentialRampToValueAtTime(.0001,t+dur);
        sp.pan.value=pan;osc.connect(og);og.connect(sp);sp.connect(feetBus);
        osc.start(t);osc.stop(t+dur+.005);
      }
    }
  }
  function effect(kind,t,surface='stone',foot=footfalls%2,weight=1){
    if(clean){
      const hold={ratchet:1.94,lock:.16,align:.28,splash:.36,home:.46}[kind];
      if(hold) duckMusic(t,.73,hold,.28);
      synth(kind,t,weight);return;
    }
    if(kind==='splash'){
      duckMusic(t,.82,.42,.35);
      // Warm low plunge + crisp spray grains + subtle upward bubble drops
      const plunge=ctx.createOscillator(),pg=ctx.createGain();
      plunge.type='sine';plunge.frequency.setValueAtTime(132,t);
      plunge.frequency.exponentialRampToValueAtTime(46,t+.28);
      pg.gain.setValueAtTime(.0001,t);pg.gain.linearRampToValueAtTime(.14,t+.012);
      pg.gain.exponentialRampToValueAtTime(.0001,t+.30);
      plunge.connect(pg);pg.connect(sfxBus);plunge.start(t);plunge.stop(t+.31);
      for(const [sample,offset,duration,delay,rate,cutoff,gain,pan] of [
        ['land',0,.22,0,.72,1320,1.05,0],['ratchet',.52,.24,.025,1.28,3400,.72,-.18],
        ['sole2',0,.12,.16,.86,2100,.52,.22]]){
        const grain=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),env=ctx.createGain(),sp=ctx.createStereoPanner();
        grain.buffer=buffers[sample];grain.playbackRate.value=rate;filter.type='lowpass';sp.pan.value=pan;
        const at=t+delay,end=at+duration/rate;
        filter.frequency.setValueAtTime(cutoff,at);filter.frequency.exponentialRampToValueAtTime(cutoff*.30,end);
        env.gain.setValueAtTime(0,at);env.gain.linearRampToValueAtTime(gain,at+.010);
        env.gain.exponentialRampToValueAtTime(.002,end);
        grain.connect(filter);filter.connect(env);env.connect(sp);sp.connect(sfxBus);grain.start(at,offset,duration);
      }
      for(const [dt,hz,pan] of [[.16,640,-.25],[.25,880,.22],[.34,720,-.10]]){
        const b=ctx.createOscillator(),bg=ctx.createGain(),sp=ctx.createStereoPanner();
        b.type='sine';b.frequency.setValueAtTime(hz,t+dt);b.frequency.exponentialRampToValueAtTime(hz*1.42,t+dt+.07);
        bg.gain.setValueAtTime(.0001,t+dt);bg.gain.linearRampToValueAtTime(.026,t+dt+.008);
        bg.gain.exponentialRampToValueAtTime(.0001,t+dt+.075);
        sp.pan.value=pan;b.connect(bg);bg.connect(sp);sp.connect(sfxBus);b.start(t+dt);b.stop(t+dt+.08);
      }
      return;
    }
    if(kind==='step'){
      const key=foot?'sole2':'sole1';
      const pan=(foot?1:-1)*.08;
      const baseRate=[.965,1.035,1.015,.98][footfalls++%4];
      const rateMult=surface==='bridge'?.88:(surface==='slab'?1.13:1.0);
      const gainVal=surface==='bridge'?1.23:(surface==='slab'?1.14:1.32);
      const lpHz=surface==='bridge'?3200:(surface==='slab'?5500:4700);
      playSample(key,t,gainVal*weight,baseRate*rateMult,pan,lpHz,true);
      surfaceBody(surface,t,pan,false,weight);
      return;
    }
    if(kind==='land'){
      const rateMult=surface==='bridge'?.88:(surface==='slab'?1.12:1.0);
      const lpHz=surface==='bridge'?1850:(surface==='slab'?4600:2600);
      playSample('land',t,1.32,rateMult,0,lpHz,true);
      surfaceBody(surface,t,0,true);
      return;
    }
    if(kind==='ratchet'){
      duckMusic(t,.84,2.45,.45);
      synth('ratchet',t);
      // Synced to the two shore herons launching at gateAt + 0.20s and + 0.84s
      synth('wing',t+.20,1);
      synth('wing',t+.84,.76);
      return;
    }
    if(kind==='align'){
      duckMusic(t,.88,.95,.40);
      playSample('align',t,1.15,1,.10);
      // Third shore heron launches at alignedAt + 0.55s
      synth('wing',t+.55,.87);
      return;
    }
    if(kind==='home'){
      playSample('home',t,1.18,1,0);
      return;
    }
    const gains={lock:1.05,turn:.92,jump:.88,land:.96,return:.95};
    const pans={lock:.04,turn:.08,jump:-.04,land:0,return:-.06};
    playSample(kind,t,gains[kind]??1,1,pans[kind]??0);
  }
  return {startBed,effect,mix,stop:()=>{if(bed)bed.stop();}};
}
async function filmSound(events,duration) {
  const sr=48000,context=new OfflineAudioContext(2,Math.round(duration*sr),sr);
  const stage=soundstage(context,await loadAudio(context));
  stage.startBed(0,0);
  for(const e of events) if(e.t<duration) stage.effect(e.kind,e.t,e.surface,e.foot,e.weight);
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
