// Layered procedural Web Audio foley (inspired by PlinkFX multi-layer synthesis):
// zero-latency transients (<3 ms onset), surface-aware footsteps, rotation-locked
// brass windlass mechanics, and shared sunlit-canyon ambience.
function courierFoley(ctx,sfxOut,feetOut=sfxOut){
  const sr=ctx.sampleRate, noise=ctx.createBuffer(1,sr*2,sr), random=seed(653);
  const samples=noise.getChannelData(0);
  for(let n=0;n<samples.length;n++) samples[n]=random()*2-1;
  let stepSeq=0;

  function envNode(node,t,attack,hold,decay,amp,pan,dest){
    const gain=ctx.createGain(), sp=ctx.createStereoPanner();
    const a=Math.max(.0012,attack), peak=Math.max(.00005,amp);
    gain.gain.setValueAtTime(.00001,t);
    gain.gain.linearRampToValueAtTime(peak,t+a);
    if(hold>0) gain.gain.setValueAtTime(peak,t+a+hold);
    gain.gain.exponentialRampToValueAtTime(.00001,t+a+hold+decay);
    sp.pan.value=limit(pan,-1,1);
    node.connect(gain);gain.connect(sp);sp.connect(dest);
  }
  function tone(t,f0,f1,attack,decay,amp,pan=0,type='sine',dest=sfxOut){
    const osc=ctx.createOscillator();
    osc.type=type;
    osc.frequency.setValueAtTime(f0,t);
    if(f1!==f0) osc.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+attack+decay);
    envNode(osc,t,attack,0,decay,amp,pan,dest);
    osc.start(t);osc.stop(t+attack+decay+.008);
  }
  function noiseBurst(t,attack,decay,amp,f0,f1,q=1.2,pan=0,filterType='bandpass',dest=sfxOut,offset=0){
    const src=ctx.createBufferSource(), flt=ctx.createBiquadFilter();
    src.buffer=noise;src.loop=true;
    flt.type=filterType;flt.Q.value=q;
    flt.frequency.setValueAtTime(f0,t);
    if(f1!==f0) flt.frequency.exponentialRampToValueAtTime(Math.max(40,f1),t+attack+decay);
    src.connect(flt);
    envNode(flt,t,attack,0,decay,amp,pan,dest);
    src.start(t,offset%1.5);src.stop(t+attack+decay+.008);
  }

  // Zero-latency surface-aware footsteps (peak at 2.5–5 ms for sub-frame A/V sync).
  function footstep(t,surface='stone',foot=0,weight=1,landing=false){
    const seq=stepSeq++;
    const jitter=1+(((seq*37+foot*13)%7)-3)*.018;
    const pan=landing?0:(foot?1:-1)*.09;
    const w=(landing?1.35:1)*limit(weight,.35,1.25);
    const off=((seq*19+foot*7)%23)*.061;

    if(surface==='bridge'){
      // Hollow timber-and-bronze bridge deck: unmistakable warm resonant plank body
      tone(t,(landing?136:152)*jitter,56,.0016,landing?.088:.058,.155*w,pan,'triangle',feetOut);
      // Dual hollow deck cavity modes
      noiseBurst(t,.0015,landing?.072:.048,.165*w,265*jitter,225,4.8,pan,'bandpass',feetOut,off);
      noiseBurst(t,.0018,landing?.055:.038,.095*w,440*jitter,370,4.2,pan,'bandpass',feetOut,off+.23);
      // Warm sole contact tap (darker than sandstone)
      noiseBurst(t,.0015,landing?.044:.028,.120*w,1580*jitter,780,1.2,pan,'bandpass',feetOut,off+.41);
    } else if(surface==='slab'){
      // Elevated carved sandstone + brass-rimmed floating pedestal: crisp, bright, slightly ringing
      tone(t,(landing?188:205)*jitter,86,.0014,landing?.052:.034,.125*w,pan,'triangle',feetOut);
      // Crisp stone-on-stone tap
      noiseBurst(t,.0012,landing?.038:.024,.185*w,2950*jitter,1550,1.9,pan,'bandpass',feetOut,off);
      noiseBurst(t,.0018,landing?.034:.020,.080*w,5200*jitter,2800,1.4,pan,'bandpass',feetOut,off+.19);
      // Subtle in-key brass-rim overtone ring (D5 / A5)
      tone(t,784*jitter,782*jitter,.002,landing?.125:.072,(landing?.022:.013)*w,pan,'sine',feetOut);
      tone(t,1175*jitter,1172*jitter,.002,landing?.095:.055,(landing?.012:.007)*w,pan,'sine',feetOut);
    } else {
      // Sunlit sandstone bluff: grounded heel thud + dry fine sandy grit
      tone(t,(landing?152:168)*jitter,58,.0015,landing?.064:.040,.135*w,pan,'triangle',feetOut);
      noiseBurst(t,.0014,landing?.050:.030,.185*w,2150*jitter,880,1.35,pan,'bandpass',feetOut,off);
      noiseBurst(t,.0020,landing?.042:.024,.095*w,3900*jitter,1950,1.15,pan,'bandpass',feetOut,off+.31);
    }
  }

  // Brass & hardwood clockwork pawl click (distinctly metallic/mechanical, never footstep-like).
  function brassPawl(t,strength=1,pan=-.12,pitch=1){
    tone(t,390*pitch,185*pitch,.0015,.036,.078*strength,pan,'triangle',sfxOut);
    tone(t,1040*pitch,990*pitch,.0012,.042,.046*strength,pan,'sine',sfxOut);
    tone(t,2240*pitch,2120*pitch,.0010,.028,.024*strength,pan,'sine',sfxOut);
    noiseBurst(t,.0010,.022,.135*strength,3600*pitch,1850,2.4,pan,'bandpass',sfxOut,t*.73);
  }

  // First gate handwheel & rising sun-fan windlass synced to smooth(s.lift) over 2.65 s.
  function windlass(t){
    const dur=2.65;
    // Continuous warm heavy stone-fan counterweight & brass chain slide (immediate engagement!)
    noiseBurst(t,.045,dur-.06,.085,175,285,1.1,-.14,'bandpass',sfxOut,.12);
    noiseBurst(t+.03,.12,dur-.16,.038,880,1260,2.2,-.10,'bandpass',sfxOut,.64);
    const hum=ctx.createOscillator();
    hum.type='triangle';
    hum.frequency.setValueAtTime(74,t);
    hum.frequency.linearRampToValueAtTime(106,t+dur*.52);
    hum.frequency.linearRampToValueAtTime(84,t+dur);
    envNode(hum,t,.09,dur-.38,.29,.036,-.14,sfxOut);
    hum.start(t);hum.stop(t+dur+.01);

    // 11 brass ratchet pawls placed along smooth(u) = k/11 to mirror the visual ease-in / ease-out
    // of the 6-spoke wheel rotation and rising alabaster sun-fan!
    const detents=11;
    for(let k=0;k<detents;k++){
      const target=(k+.15)/detents;
      // Invert smoothstep 3u^2 - 2u^3 = target via 5 Newton steps
      let u=target;
      for(let it=0;it<5;it++){
        const f=u*u*(3-2*u)-target, df=Math.max(.08,6*u*(1-u));
        u=limit(u-f/df,0,1);
      }
      const at=t+u*(dur-.14);
      const speed=.55+.45*Math.sin(Math.PI*u);
      const pitch=.94+.13*u+((k%2)?.025:-.015);
      brassPawl(at,.78*speed,-.13,pitch);
    }
  }

  // Realistic 3-beat heron wing-flaps with subtle outward stereo flight drift.
  function heronWings(t,weight=1){
    for(const [i,[dt,lvl,f0,f1,pan]] of [
      [0,1.0,620,1750,.28],[.135,.78,680,1900,.22],[.28,.54,740,2050,.14]
    ].entries()){
      noiseBurst(t+dt,.020,.095,.095*lvl*weight,f0,f1,1.3,pan,'bandpass',sfxOut,.17*i);
      tone(t+dt,.001+112,72,.015,.075,.022*lvl*weight,pan,'sine',sfxOut);
    }
  }

  return (kind,t,surface='stone',foot=0,weight=1)=>{
    switch(kind){
      case 'step': footstep(t,surface,foot,weight,false);break;
      case 'land': footstep(t,surface,foot,1,true);break;
      case 'jump':
        // Zero-latency push-off + light cloak/scarf air lift
        tone(t,162,92,.0015,.046,.082,-.04,'triangle',feetOut);
        noiseBurst(t,.0015,.032,.110,2350,1150,1.5,-.04,'bandpass',feetOut,.21);
        noiseBurst(t+.012,.024,.105,.072,480,1650,1.1,-.04,'bandpass',sfxOut,.53);
        break;
      case 'ratchet': windlass(t);break;
      case 'wing': heronWings(t,weight);break;
      case 'lock':
        // Heavy sun-fan stone seating + bronze bolt latch + warm brass chime
        tone(t,128,42,.002,.19,.20,0,'triangle',sfxOut);
        noiseBurst(t,.002,.085,.16,520,160,1.0,0,'bandpass',sfxOut,.44);
        brassPawl(t+.018,1.15,.04,1.08);
        tone(t+.022,293.66,292,.003,.36,.042,.05,'sine',sfxOut);
        break;
      case 'turn':
        // Crisp 3-click brass armillary mirror rotation + faint optical glass hum
        brassPawl(t,1.0,.08,1.16);
        brassPawl(t+.105,.86,.09,1.22);
        brassPawl(t+.215,.72,.10,1.28);
        noiseBurst(t+.01,.028,.24,.085,680,1080,1.8,.09,'bandpass',sfxOut,.35);
        tone(t+.04,1174.66,1318.5,.035,.19,.018,.10,'sine',sfxOut);
        break;
      case 'align':
        // Radiant in-key D-major crystalline optical chime + 3 rising stone pedestal surges
        for(const [dt,hz,amp,pan] of [
          [0,587.33,.075,.06],[.075,739.99,.068,.12],[.15,880,.064,.16],[.23,1174.66,.052,.20],[.32,1479.98,.032,.14]
        ]){
          tone(t+dt,hz,hz,.006,.88,amp,pan,'sine',sfxOut);
          tone(t+dt,hz*2,hz*2,.004,.38,amp*.28,pan,'sine',sfxOut);
        }
        // Subtle watery emergence rumble as the 3 carved stone pedestals rise from the estuary
        for(const [i,dt] of [0.16,0.46,0.78].entries()){
          noiseBurst(t+dt,.09,.48,.055,210+i*40,420+i*50,1.4,.12+i*.06,'bandpass',sfxOut,.22*i);
          tone(t+dt,86+i*8,108+i*10,.08,.36,.024,.12+i*.06,'sine',sfxOut);
        }
        break;
      case 'splash':
        tone(t,140,44,.002,.26,.19,0,'sine',sfxOut);
        noiseBurst(t,.004,.38,.26,1250,340,.9,0,'bandpass',sfxOut,.15);
        noiseBurst(t+.02,.012,.30,.18,4400,1350,1.1,-.28,'bandpass',sfxOut,.48);
        noiseBurst(t+.055,.018,.28,.14,3200,980,1.2,.30,'bandpass',sfxOut,.82);
        for(const [dt,hz,pan] of [[.14,620,-.30],[.21,880,.26],[.29,710,-.14],[.36,1040,.18]]){
          tone(t+dt,hz,hz*1.46,.004,.068,.032,pan,'sine',sfxOut);
        }
        break;
      case 'return':
        // Gentle golden light recall shimmer synced to respawn particles
        for(const [dt,hz,amp] of [[0,739.99,.042],[.06,880,.038],[.13,1174.66,.032]]){
          tone(t+dt,hz,hz,.005,.32,amp,-.06,'sine',sfxOut);
        }
        break;
      case 'home':
        // Majestic Sun Tower beacon ignition: warm bronze sun-gong + radiant D-major bloom
        tone(t,146.83,146.5,.015,1.45,.11,0,'sine',sfxOut);
        tone(t,293.66,293.4,.012,1.25,.085,0,'triangle',sfxOut);
        for(const [dt,hz,amp,pan] of [
          [.04,587.33,.065,-.10],[.14,739.99,.058,.08],[.24,880,.054,-.06],[.35,1174.66,.048,.10],[.46,1318.5,.034,0]
        ]){
          tone(t+dt,hz,hz,.012,1.15,amp,pan,'sine',sfxOut);
          tone(t+dt,hz*2,hz*2,.008,.55,amp*.22,pan,'sine',sfxOut);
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

function makeReverb(ctx,duration,decayPower,lpAlpha,seedNum) {
  const len = Math.round(ctx.sampleRate * duration), buf = ctx.createBuffer(2, len, ctx.sampleRate);
  const rand = seed(seedNum);
  for (let ch = 0; ch < 2; ch++) {
    const out = buf.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const u = i / len;
      const env = Math.pow(1 - u, decayPower) * Math.min(1, i / (ctx.sampleRate * .010));
      lp = lp * lpAlpha + (rand() * 2 - 1) * (1 - lpAlpha);
      out[i] = lp * env;
    }
  }
  const conv = ctx.createConvolver();
  conv.buffer = buf;
  return conv;
}

function soundstage(ctx,buffers) {
  const clean=!buffers.sole1;
  const mix=ctx.createGain();mix.gain.value=clean?1.85:1.12;
  // Soft ceiling protects against coincident impacts while keeping normal signals linear.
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
    // Spacious 1.05s canyon reverb for mechanical & musical SFX
    const sfxWet=ctx.createGain();sfxWet.gain.value=.22;
    const canyonRev=makeReverb(ctx,1.05,2.7,.68,917);
    sfxBus.connect(canyonRev);canyonRev.connect(sfxWet);sfxWet.connect(mix);
    // Tight 0.19s outdoor stone reflection for footsteps (decays cleanly before stationary holds)
    const footWet=ctx.createGain();footWet.gain.value=.16;
    const stoneRev=makeReverb(ctx,.19,3.2,.58,409);
    feetBus.connect(stoneRev);stoneRev.connect(footWet);footWet.connect(mix);
  }

  const foley=courierFoley(ctx,clean?mix:sfxBus,clean?mix:feetBus);
  let bed,footfalls=0;

  function startBed(t,position){
    bed=ctx.createBufferSource();bed.buffer=buffers.bed;
    bed.loop=true;bed.loopStart=0;bed.loopEnd=buffers.bed.duration;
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
  function playSample(key,t,gainVal=1,rate=1,pan=0){
    if(!buffers[key]) return;
    const voice=ctx.createBufferSource(),gNode=ctx.createGain(),sp=ctx.createStereoPanner();
    voice.buffer=buffers[key];voice.playbackRate.value=rate;
    gNode.gain.value=gainVal;sp.pan.value=pan;
    voice.connect(gNode);gNode.connect(sp);sp.connect(sfxBus);
    voice.start(t);
  }

  function effect(kind,t,surface='stone',foot=footfalls++%2,weight=1){
    if(clean){
      const hold={ratchet:2.35,lock:.16,align:.32,splash:.36,home:.50}[kind];
      if(hold) duckMusic(t,.76,hold,.28);
      foley(kind,t,surface,foot,weight);
      if(kind==='ratchet'){foley('wing',t+.20,surface,0,1);foley('wing',t+.84,surface,0,.76);}
      else if(kind==='align'){foley('wing',t+.55,surface,0,.86);}
      return;
    }
    if(kind==='step' || kind==='land' || kind==='jump' || kind==='lock' || kind==='turn' || kind==='splash' || kind==='return'){
      if(kind==='splash') duckMusic(t,.80,.42,.35);
      foley(kind,t,surface,foot,weight);
      return;
    }
    if(kind==='ratchet'){
      duckMusic(t,.80,2.50,.45);
      foley('ratchet',t,surface,foot,weight);
      // Synced to the two shore herons launching at gateAt + 0.20s and + 0.84s
      foley('wing',t+.20,surface,0,1);
      foley('wing',t+.84,surface,0,.78);
      return;
    }
    if(kind==='align'){
      duckMusic(t,.84,1.05,.40);
      foley('align',t,surface,foot,weight);
      // Blend reference optical chime sparkle softly behind our in-key harmonic bloom
      playSample('align',t,.62,1,.10);
      // Third shore heron launches at alignedAt + 0.55s
      foley('wing',t+.55,surface,0,.88);
      return;
    }
    if(kind==='home'){
      foley('home',t,surface,foot,weight);
      return;
    }
    foley(kind,t,surface,foot,weight);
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
