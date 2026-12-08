// Eight four-beat bars at 80 BPM. The score contains instruments only.
const scoreBeat=.75, scoreBar=4*scoreBeat, scoreSeconds=8*scoreBar;
const harborChords=[
  [50,57,62,66,69], [47,54,59,62,66], [43,55,59,62,69], [45,52,57,62,64],
  [54,57,62,66,69], [43,55,59,62,67], [45,55,61,64,69], [50,57,62,66,69]
];
// [beat, pitch, length in beats]. Rests leave the machinery and water space.
const harborMelody=[
  [[1,69,.78],[2,74,1.5]], [[.5,73,.44],[1,71,1.35],[3,66,.65]],
  [[0,67,1.4],[2,69,.64],[2.9,71,.72]], [[.55,69,1.5]],
  [[0,74,.9],[1.4,76,.48],[2,78,1.38]], [[.5,74,1.45]],
  [[1,71,.72],[2.1,73,1.28]], [[0,74,2.5]]
];
async function composeScore(){
  const rate=48000, lead=scoreBar;
  const ctx=new OfflineAudioContext(2,(scoreSeconds+lead)*rate,rate);
  const bus=ctx.createGain();bus.connect(ctx.destination);
  // Two quiet wall reflections give the plucks a space without a long wash.
  for(const [ms,level,side] of [[.101,.115,.55],[.167,.072,-.6]]){
    const delay=ctx.createDelay(),gain=ctx.createGain(),pan=ctx.createStereoPanner();
    delay.delayTime.value=ms;gain.gain.value=level;pan.pan.value=side;
    bus.connect(delay);delay.connect(gain);gain.connect(pan);pan.connect(ctx.destination);
  }
  function wave(partials){
    return ctx.createPeriodicWave(new Float32Array(partials.length),Float32Array.from(partials));
  }
  const harp=wave([0,1,.32,.19,.075,.047,.018,.015]);
  const felt=wave([0,1,.24,.075,.045]);
  const reed=wave([0,1,.19,.26,.042,.048]);
  const string=wave([0,1,.28,.16,.07,.035]);
  function note(at,pitch,voice,pan,levels,bend=0){
    const osc=ctx.createOscillator(),gain=ctx.createGain(),sp=ctx.createStereoPanner();
    const hz=440*2**((pitch-69)/12),end=levels[levels.length-1][0];
    osc.setPeriodicWave(voice);osc.frequency.setValueAtTime(hz,at);
    if(bend){
      osc.detune.setValueAtTime(bend,at);osc.detune.linearRampToValueAtTime(0,at+.11);
    }
    gain.gain.setValueAtTime(.00001,at);
    for(const [dt,level] of levels)gain.gain.exponentialRampToValueAtTime(level,at+dt);
    sp.pan.value=pan;osc.connect(gain);gain.connect(sp);sp.connect(bus);
    osc.start(at);osc.stop(at+end+.006);
  }
  // Print the previous bar as a pickup so the loop starts with its natural tail.
  for(let bar=-1;bar<8;bar++){
    const i=(bar+8)%8,t=(bar+1)*scoreBar,chord=harborChords[i];
    note(t,chord[0]-12,felt,0,[[.045,.076],[.32,.055],[2.3,.012],[2.96,.00001]]);
    for(const [degree,pan] of [[2,-.32],[3,.32]]){
      note(t+.055,chord[degree],string,pan,[[.41,.030],[1.04,.042],[2.5,.029],[3.18,.00001]]);
    }
    const pattern=i%2===0?[[0,1,.093],[.72,3,.066],[1.52,4,.057],[3.05,2,.054]]:
                           [[0,2,.083],[1.45,1,.064],[2.52,3,.058]];
    for(const [beat,degree,amp] of pattern){
      const at=t+scoreBeat*beat+.013,pan=degree%2?-.24:.18;
      note(at,chord[degree],harp,pan,[[.008,amp],[.17,amp*.43],[.73,amp*.11],[1.6,.00001]],3);
      note(at,chord[degree]+12,felt,pan,[[.006,amp*.25],[.20,.00001]]);
    }
    for(const [beat,pitch,beats] of harborMelody[i]){
      const length=beats*scoreBeat;
      note(t+beat*scoreBeat,pitch,reed,.12,
        [[.074,.055],[.16,.083],[length*.86,.057],[length+.13,.00001]],-9);
    }
  }
  const take=await ctx.startRendering(),loop=ctx.createBuffer(2,scoreSeconds*rate,rate);
  for(let ch=0;ch<2;ch++)loop.copyToChannel(take.getChannelData(ch).subarray(lead*rate),ch);
  return loop;
}
