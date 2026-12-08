// Both the playable scene and the film schedule the same original score.
const postSound=(()=>{
  const measure=3.30, level=1.65, tune=[0,7,12,9,7,4,2,9,14,12,7,4,5,12,16,14,9,7,4,11,14,11,7,2];
  function instruments(ctx){
    const bus=ctx.createGain();bus.gain.value=level;bus.connect(ctx.destination);
    function tone(t,d,hz,volume,type="sine",attack=.025,detune=0){
      const o=ctx.createOscillator(),v=ctx.createGain();
      o.type=type;o.frequency.value=hz;o.detune.value=detune;
      v.gain.setValueAtTime(.00001,t);v.gain.exponentialRampToValueAtTime(volume,t+attack);
      v.gain.exponentialRampToValueAtTime(.00001,t+d);o.connect(v);v.connect(bus);o.start(t);o.stop(t+d+.03);
    }
    function beat(i,start){
      const t=start+i*measure/6,k=i%24,root=60;
      const hz=n=>440*2**((n-69)/12);
      if(i%6===0){
        const note=[48,50,53,52][Math.floor(i/6)%4];
        for(const add of [0,7])tone(t,3.65,hz(note+add),.055,"sine",.54);
      }
      if(![4,8,16,22].includes(k)){
        tone(t,1.62,hz(root+tune[k]),i%3===0?.115:.073,"sine",.014);
        tone(t,1.02,hz(root+tune[k]+12),.024,"triangle",.011);
        tone(t+.18,1.18,hz(root+tune[k]),.018,"sine",.035);
      }
    }
    function fx(type,t){
      if(type==="step"){tone(t,.10,86,.010,"triangle",.018);return}
      if(type==="jump"||type==="land"){tone(t,.15,type==="land"?96:190,.016,"sine");return}
      const notes={turn:[430,545],align:[548,690,823],deliver:[460,550,690,825],water:[135,98,70]}[type]||[];
      notes.forEach((n,i)=>tone(t+i*.106,.62,n,type==="water"?.027:.067,"sine",.018));
    }
    return {bus,beat,fx};
  }
  let ctx,kit,start=0,i=0,muted=false;
  return {
    unlock(){if(!ctx){ctx=new AudioContext();kit=instruments(ctx);start=ctx.currentTime+.05}
      if(ctx.state==="suspended")ctx.resume().catch(()=>{})},
    tick(){if(!ctx||ctx.state!=="running")return;
      while(start+i*measure/6<ctx.currentTime+.18){if(start+i*measure/6>=ctx.currentTime-.04)kit.beat(i,start);i++}},
    mute(){muted=!muted;if(kit)kit.bus.gain.setTargetAtTime(muted?0:level,ctx.currentTime,.04);return muted},
    fx(type){if(kit&&ctx.state==="running")kit.fx(type,ctx.currentTime+.006)},
    async pcm(seconds,events){
      const rate=44100,offline=new OfflineAudioContext(1,Math.ceil(seconds*rate),rate),inst=instruments(offline);
      for(let k=0;k*measure/6<seconds;k++)inst.beat(k,.03);
      for(const e of events)inst.fx(e.type,e.t);
      const buf=(await offline.startRendering()).getChannelData(0),bytes=new Uint8Array(buf.length*2),dv=new DataView(bytes.buffer);
      for(let j=0;j<buf.length;j++){const f=Math.min(1,(buf.length-j)/(rate*.75));dv.setInt16(j*2,Math.round(Math.max(-1,Math.min(1,buf[j]*f))*32767),true)}
      let bin="";for(let j=0;j<bytes.length;j+=16384)bin+=String.fromCharCode(...bytes.subarray(j,j+16384));return btoa(bin);
    },
  };
})();
