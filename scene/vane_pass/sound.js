import {seeded,ease} from './ink.js';
import {duration,wingPhase} from './course.js';

export const rate=48000;
let master;
export function soundtrack(){
  if(master)return master;
  const n=duration*rate, left=new Float32Array(n),right=new Float32Array(n);
  const r=seeded(42887);
  const hz=m=>440*2**((m-69)/12),tau=Math.PI*2;
  function note(start,secs,midi,amp,pan,voice) {
    const f=hz(midi),offset=Math.round(start*rate),count=Math.min(Math.round(secs*rate),n-offset);
    const l=Math.sqrt((1-pan)/2),rr=Math.sqrt((1+pan)/2);
    for(let j=0;j<count;j++){
      const t=j/rate,ph=tau*f*t,fade=ease(0,.025,t)*ease(0,.16,secs-t);
      let v;
      if(voice==='reed'){
        const vibrato=.11*Math.sin(tau*4.6*t)*ease(.08,.35,t);
        v=(Math.sin(ph+vibrato)+.18*Math.sin(ph*2+vibrato)+.09*Math.sin(ph*3))*
          ease(0,.16,t)*ease(0,.23,secs-t)*(.91+.09*Math.sin(3.1*t));
      }else if(voice==='drum'){
        v=Math.sin(tau*50*t+10*(1-Math.exp(-t*24)))*Math.exp(-t*8);
      }else{
        v=Math.sin(ph)*Math.exp(-t*2.7)+.43*Math.sin(ph*2.01)*Math.exp(-t*4.8)+
          .22*Math.sin(ph*3.97)*Math.exp(-t*6.8);
      }
      v*=fade*amp;left[offset+j]+=v*l;right[offset+j]+=v*rr;
    }
  }
  const beat=.417,progression=[[50,57,62,65],[46,53,58,65],[48,55,60,64],[53,60,65,69],[50,57,62,69]];
  const form=[0,1,2,3,4,1,3,2,0,3,1,4];
  for(let i=0;i<94;i++){
    const chord=progression[form[Math.floor(i/8)]],t=.13+i*beat;
    note(t,1.45,chord[[0,2,1,3,1,2,0,3][i%8]],i%4===0?.135:.087,i%2?.3:-.35,'pluck');
    if(i%4===0||i%8===5)note(t,.66,0,.14,0,'drum');
    if(i>=43&&i<80&&i%2===0)note(t+beat*.50,.58,chord[2]+12,.045,.47,'pluck');
    if(i%8===0)note(t,2.5,chord[0]-12,.075,-.13,'reed');
  }
  for(const [t,secs,midi] of [[.9,1.05,69],[2.25,.55,67],[2.94,1.2,65],[4.76,.71,64],[5.63,1.21,62],
    [7.38,.78,65],[8.48,1.23,67],[10.05,.63,69],[10.92,.73,72],[11.82,1.04,74],[13.10,1.60,69]]){
    note(t,secs,midi,.123,-.10,'reed');
  }
  for(const t of [6.63,7.02,11.96,12.24])note(t,1.9,t<10?81:86,.067,.6,'pluck');
  for(const [t,secs,pitch] of [[15.4,1.4,65],[17.2,.76,67],[18.4,1.8,72],[20.7,.92,69],[22.0,1.6,67],
    [24.3,1.05,65],[25.7,.63,69],[26.8,1.8,72],[29.0,1.15,74],[30.6,.74,72],[31.7,1.5,69],
    [33.5,.84,67],[34.55,.65,65],[35.6,1.37,64],[37.4,2.16,62]])note(t,secs,pitch,.117,-.10,'reed');
  let lo=0,mid=0,loR=0,midR=0;
  for(let i=0;i<n;i++){
    const t=i/rate,swish=Math.max(0,-Math.cos(wingPhase(t)))**4;
    const air=.20+.20*swish+.12*Math.sin(t*.81)**2+.26*Math.exp(-((t-9.05)**2)/.56);
    const a=r()*2-1,b=r()*2-1;
    lo+=.012*(a-lo);mid+=.12*(a-mid);loR+=.012*(b-loR);midR+=.12*(b-midR);
    const env=ease(0,.16,t)*ease(0,.58,duration-t);
    const delay=i>10656?i-10656:0;
    left[i]=env*(left[i]+(mid-lo)*air+.12*right[delay]);
    right[i]=env*(right[i]+(midR-loR)*air+.12*left[delay]);
  }
  return master=[left,right];
}
const cues=new Map();
function cue(kind){
  if(cues.has(kind))return cues.get(kind);
  const secs=kind==='pulse'?.22:kind==='shield'?.36:.62;
  const wave=new Float32Array(Math.ceil(secs*rate)),r=seeded(735),tau=2*Math.PI;
  let phase=0,noise=0;
  for(let i=0;i<wave.length;i++){
    const t=i/rate,f=t/secs;
    const hz=kind==='pulse'?190+700*Math.exp(-17*t):kind==='shield'?610+1300*f:92+380*Math.exp(-11*t);
    phase+=tau*hz/rate;noise+=.21*((r()*2-1)-noise);
    const tone=Math.sin(phase+.57*Math.sin(phase*1.49))+(kind==='shield'?.47*Math.sin(phase*2.62):0);
    wave[i]=(.22*tone+.31*noise*(kind==='break'?2:.62))*ease(0,.006,t)*(1-f)**2;
  }
  cues.set(kind,wave);return wave;
}
function events(shots){
  const notes=[];
  for(const s of shots){
    notes.push({t:s.t,kind:'pulse',pan:s.side*.36});
    if(s.target>=0)notes.push({t:s.arrival,kind:s.terminal?'break':'shield',pan:-s.side*.19});
  }
  return notes;
}
export function filmMix(shots){
  const channels=soundtrack().map(c=>c.slice());
  for(const {t,kind,pan} of events(shots)){
    const offset=Math.round(t*rate),wave=cue(kind);
    for(let ch=0;ch<2;ch++){
      const vol=Math.sqrt((1+(ch===0?-pan:pan))*.5);
      for(let i=0;i<wave.length&&offset+i<channels[ch].length;i++)channels[ch][offset+i]+=vol*wave[i];
    }
  }
  return channels;
}
export function makeAudio(prepare){
  let context,buffer,source,gain,active=false,clockStart=0,ready;
  const voices=new Set(),sounds=new Map();
  function hush(){
    for(const v of voices){v.stop();v.disconnect();}
    voices.clear();
  }
  function plan(time,shots){
    hush();
    if(!active||!source)return;
    for(const {t,kind,pan} of events(shots)){
      const clip=sounds.get(kind),skip=Math.max(0,time-t);
      if(skip>=clip.duration)continue;
      const v=context.createBufferSource(),balance=context.createStereoPanner();
      v.buffer=clip;balance.pan.value=pan;v.connect(balance).connect(gain);voices.add(v);
      v.onended=()=>{voices.delete(v);v.disconnect();balance.disconnect();};
      v.start(Math.max(context.currentTime,clockStart+t),skip);
    }
  }
  function sync(t,playing,shots){
    if(source){source.stop();source.disconnect();source=null;}hush();
    if(!active||!playing||t>=duration)return;
    clockStart=context.currentTime-t;
    source=context.createBufferSource();source.buffer=buffer;source.connect(gain);source.start(0,t);plan(t,shots);
  }
  return {get enabled(){return active;},sync,plan,async toggle(){
    if(!context){
      context=new AudioContext();gain=context.createGain();gain.gain.value=.84;gain.connect(context.destination);
      ready=prepare().then(channels=>{
        buffer=context.createBuffer(2,duration*rate,rate);channels.forEach((v,i)=>buffer.copyToChannel(v,i));
        for(const kind of ['pulse','shield','break']){
          const v=cue(kind),b=context.createBuffer(1,v.length,rate);b.copyToChannel(v,0);sounds.set(kind,b);
        }
      });
    }
    await Promise.all([context.resume(),ready]);active=!active;
  }};
}
